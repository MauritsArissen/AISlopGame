//! A fixed 48 kHz stereo mix. Vorbis decoding happens on a loader thread.
//! The audio callback never reads files, opens devices or blocks on the game.
use anyhow::{Result, ensure};
use rodio::{Decoder, Source};
use std::{
    collections::HashMap,
    io::Cursor,
    sync::{Arc, mpsc::Receiver},
    time::Duration,
};

const RATE: u32 = 48_000;
pub const BEDS: [&str; 11] = [
    "music/lantern-road",
    "music/above-the-ferry",
    "music/unstruck-bell",
    "music/break-the-silence",
    "ambience/birds",
    "ambience/wind",
    "ambience/crickets",
    "ambience/stream",
    "ambience/waves",
    "ambience/storm",
    "foley/forge",
];

pub struct Clip {
    pcm: Vec<[i16; 2]>,
    rate: u32,
}
impl Clip {
    pub fn decode(bytes: &'static [u8]) -> Result<Self> {
        let mut stream = Decoder::new_vorbis(Cursor::new(bytes))?;
        let rate = stream.sample_rate();
        let channels = stream.channels();
        ensure!(
            matches!(channels, 1 | 2) && rate >= 8000,
            "Unsupported audio format"
        );
        let mut pcm = Vec::new();
        while let Some(left) = stream.next() {
            let right = if channels == 1 {
                left
            } else {
                stream.next().unwrap_or(left)
            };
            pcm.push([left, right])
        }
        ensure!(pcm.len() > 8, "Empty recording");
        Ok(Self { pcm, rate })
    }
    fn sample(&self, pos: f64) -> [f32; 2] {
        let i = pos as usize;
        let blend = (pos - i as f64) as f32;
        let a = self.pcm[i];
        let b = self.pcm[i + 1];
        let interp = |i: usize| {
            let low = a[i] as f32;
            (low + blend * (b[i] as f32 - low)) * (1. / 32768.)
        };
        [interp(0), interp(1)]
    }
}
#[derive(Clone, Copy, Default)]
pub struct Faders {
    pub volume: [f32; 5],
    pub beds: [f32; 11],
}
pub struct Hit {
    pub sound: String,
    pub pan: f32,
    pub speed: f32,
    pub volume: f32,
    pub bus: usize,
    pub delay: f32,
}
pub enum Command {
    Load(String, Arc<Clip>),
    Adjust(Faders),
    Play(Hit),
}
struct Voice {
    clip: Arc<Clip>,
    cursor: f64,
    step: f64,
    left: f32,
    right: f32,
    bus: usize,
    delay: u32,
}
struct Bed {
    clip: Arc<Clip>,
    cursor: f64,
    step: f64,
    gain: f32,
    slot: usize,
}
pub struct Mixer {
    rx: Receiver<Command>,
    clips: HashMap<String, Arc<Clip>>,
    beds: Vec<Bed>,
    voices: Vec<Voice>,
    faders: Faders,
    volume: [f32; 5],
    right: Option<f32>,
    limiter: f32,
    samples: u64,
}
impl Mixer {
    pub fn new(rx: Receiver<Command>) -> Self {
        Self {
            rx,
            clips: HashMap::with_capacity(211),
            beds: Vec::with_capacity(BEDS.len()),
            voices: Vec::with_capacity(48),
            faders: Default::default(),
            volume: [0.; 5],
            right: None,
            limiter: 1.,
            samples: 0,
        }
    }
    fn receive(&mut self) {
        for _ in 0..96 {
            let Ok(command) = self.rx.try_recv() else {
                break;
            };
            match command {
                Command::Load(id, clip) => {
                    if let Some(slot) = BEDS.iter().position(|v| *v == id) {
                        self.beds.push(Bed {
                            step: clip.rate as f64 / RATE as f64,
                            clip,
                            cursor: 0.,
                            slot,
                            gain: 0.,
                        });
                    } else {
                        self.clips.insert(id, clip);
                    }
                }
                Command::Adjust(value) => self.faders = value,
                Command::Play(hit) => {
                    let Some(clip) = self.clips.get(&hit.sound) else {
                        continue;
                    };
                    let left = (1. - hit.pan).sqrt() * hit.volume;
                    let right = (1. + hit.pan).sqrt() * hit.volume;
                    let step = (clip.rate as f64 / RATE as f64) * hit.speed as f64;
                    let delay = (hit.delay * RATE as f32) as u32;
                    if self.voices.len() == 48 {
                        if let Some(i) = self
                            .voices
                            .iter()
                            .position(|v| v.left + v.right < left + right)
                        {
                            self.voices.swap_remove(i);
                        } else {
                            continue;
                        }
                    }
                    self.voices.push(Voice {
                        clip: clip.clone(),
                        cursor: 0.,
                        step,
                        left,
                        right,
                        bus: hit.bus,
                        delay,
                    });
                }
            }
        }
    }
    fn frame(&mut self) -> [f32; 2] {
        if self.samples.is_multiple_of(128) {
            self.receive()
        }
        self.samples += 1;
        for i in 0..5 {
            self.volume[i] += (self.faders.volume[i] - self.volume[i]) * 0.0016;
            if self.volume[i] < 1e-6 {
                self.volume[i] = 0.
            }
        }
        let (mut l, mut r) = (0., 0.);
        for bed in &mut self.beds {
            let desired = self.faders.beds[bed.slot];
            if desired == 0. && bed.gain < 0.0001 {
                continue;
            }
            let music = bed.slot < 4;
            // Ease each layer independently so a nearby shore can be heard through town.
            let k = if music { 0.000027 } else { 0.000057 };
            bed.gain += (desired - bed.gain) * k;
            let volume = bed.gain * self.volume[if music { 1 } else { 2 }];
            let end = (bed.clip.pcm.len() - 1) as f64;
            let crossover = (end * 0.1).min(bed.clip.rate as f64 * 0.045);
            let mut b = bed.clip.sample(bed.cursor);
            if bed.cursor > end - crossover {
                let next = bed.cursor - (end - crossover);
                let mix = (next / crossover) as f32;
                let a = bed.clip.sample(next);
                for j in 0..2 {
                    b[j] += (a[j] - b[j]) * mix
                }
            }
            l += b[0] * volume;
            r += b[1] * volume;
            bed.cursor += bed.step;
            if bed.cursor >= end {
                bed.cursor -= end - crossover
            }
        }
        self.voices.retain_mut(|v| {
            if v.delay > 0 {
                v.delay -= 1;
                return true;
            }
            let [a, b] = v.clip.sample(v.cursor);
            let vol = self.volume[v.bus];
            l += a * v.left * vol;
            r += b * v.right * vol;
            v.cursor += v.step;
            v.cursor < ((v.clip.pcm.len() - 1) as f64)
        });
        let master = self.volume[0];
        let peak = l.abs().max(r.abs()) * master;
        // Link stereo channels and release gradually to avoid pumping on impacts.
        self.limiter = (self.limiter + (1. - self.limiter) * 0.000161).min(0.94 / peak.max(0.001));
        let scale = master * self.limiter;
        [l * scale, r * scale]
    }
}
impl Iterator for Mixer {
    type Item = f32;
    fn next(&mut self) -> Option<f32> {
        if let Some(r) = self.right.take() {
            return Some(r);
        }
        let [l, r] = self.frame();
        self.right = Some(r);
        Some(l)
    }
}
impl Source for Mixer {
    fn current_frame_len(&self) -> Option<usize> {
        None
    }
    fn channels(&self) -> u16 {
        2
    }
    fn sample_rate(&self) -> u32 {
        RATE
    }
    fn total_duration(&self) -> Option<Duration> {
        None
    }
}

pub fn audit(files: Vec<(String, &'static [u8])>) -> Result<()> {
    use Command::*;
    use std::sync::mpsc::sync_channel;
    let count = files.len();
    let (tx, rx) = sync_channel(count + 512);
    let mut mix = Mixer::new(rx);
    let mut seconds = 0.;
    for (id, source) in files {
        let clip = Clip::decode(source).map_err(|e| anyhow::anyhow!("{id} {e}"))?;
        ensure!(
            clip.pcm
                .iter()
                .any(|a| a[0].unsigned_abs() > 96 || a[1].unsigned_abs() > 96),
            "Inaudible clip {id}"
        );
        seconds += clip.pcm.len() as f64 / clip.rate as f64;
        tx.send(Load(id, Arc::new(clip)))?;
    }
    while mix.clips.len() + mix.beds.len() < count {
        mix.receive()
    }
    ensure!(mix.beds.len() == 11);
    let mut magic: Vec<_> = mix.clips.keys().cloned().collect();
    magic.retain(|name| name.starts_with("magic/"));
    magic.sort();
    ensure!(magic.len() >= 20, "Missing spell recordings");
    tx.send(Adjust(Faders {
        volume: [1.; 5],
        beds: [1.; 11],
    }))?;
    for i in 0..64 {
        tx.send(Play(Hit {
            sound: magic[i % magic.len()].clone(),
            pan: (i as f32 / 64.) - 0.5,
            speed: 1.,
            volume: 1.,
            bus: 3,
            delay: 0.03,
        }))?;
    }
    let mut peak = 0f32;
    for v in (&mut mix).take(4 * RATE as usize) {
        ensure!(v.is_finite() && v.abs() < 0.941, "Out of range sample");
        peak = peak.max(v.abs());
    }
    ensure!(peak > 0.3);
    tx.send(Adjust(Faders::default()))?;
    let muted = (&mut mix)
        .skip((RATE / 2) as usize)
        .take(RATE as usize)
        .all(|s| s == 0.);
    ensure!(muted, "Mute did not converge");
    println!(
        "{count} Vorbis recordings, {seconds:.1}s, 11 looping layers, peak {peak:.3}, mute passed. No output device."
    );
    Ok(())
}
