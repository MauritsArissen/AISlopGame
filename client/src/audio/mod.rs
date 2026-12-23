mod mixer;
mod spells;
use crate::{
    assets::Assets,
    content::{Act, Gear},
    game::{
        Game, Mode,
        clock::{DAY, HOUR, STROKE, strokes},
    },
    net::replication::{n, s},
    terrain::Terrain,
};
use anyhow::Result;
use glam::{Vec2, vec2};
use mixer::{Clip, Command, Faders, Hit, Mixer};
use std::{
    collections::HashMap,
    sync::{
        Arc,
        mpsc::{SyncSender, sync_channel},
    },
};

fn files(assets: &Assets) -> Result<Vec<(String, &'static [u8])>> {
    let mut files = Vec::new();
    for name in assets
        .names()
        .filter(|n| n.starts_with("audio/") && n.ends_with(".ogg"))
    {
        files.push((name[6..name.len() - 4].to_string(), assets.keep(name)?))
    }
    files.sort_by_key(|(name, _)| {
        if name == "music/lantern-road" {
            0
        } else if name.starts_with("effects/") || name.starts_with("cues/") {
            1
        } else if name.starts_with("ambience/") {
            3
        } else if name.starts_with("music/") {
            4
        } else {
            2
        }
    });
    Ok(files)
}
pub fn audit(assets: &Assets) -> Result<()> {
    mixer::audit(files(assets)?)
}

fn contact(previous: f32, phase: f32, mounted: bool) -> bool {
    phase < previous
        || (!mounted && previous < std::f32::consts::PI && phase >= std::f32::consts::PI)
}

#[derive(Default)]
struct Movement {
    mounted: bool,
    air: bool,
    alive: bool,
    left: bool,
    phase: f32,
    harvest: Option<(f64, u8)>,
    gear: Gear,
}
fn strike_due(last: &mut Option<i64>, seconds: f64) -> bool {
    let shifted = seconds - 0.49;
    let hour = (shifted / HOUR).floor() as i64;
    let old = last.replace(hour);
    // At noon the count starts again.
    old.is_some_and(|previous| (previous + 1 - hour).rem_euclid(24) == 0)
        && shifted.rem_euclid(HOUR) < 0.48
}

pub struct Audio {
    _stream: rodio::OutputStream,
    tx: SyncSender<Command>,
    seed: u32,
    when: HashMap<&'static str, f32>,
    movement: Movement,
    initial: bool,
    now: f32,
    active: bool,
    update: f32,
    foley: f32,
    last_toll: Option<i64>,
    battle: f32,
    theme: usize,
}
impl Audio {
    pub fn start(assets: &Assets) -> Result<Self> {
        anyhow::ensure!(
            std::env::var_os("EVERCHIME_TEST_SILENT").is_none(),
            "Silent test"
        );
        let (_stream, handle) = rodio::OutputStream::try_default()?;
        let (tx, rx) = sync_channel(256);
        handle.play_raw(Mixer::new(rx))?;
        let incoming = files(assets)?;
        let loader = tx.clone();
        std::thread::Builder::new()
            .name("Everchime score".into())
            .spawn(move || {
                for (name, bytes) in incoming {
                    if let Ok(clip) = Clip::decode(bytes)
                        && loader.send(Command::Load(name, Arc::new(clip))).is_err()
                    {
                        break;
                    }
                }
            })?;
        Ok(Self {
            _stream,
            tx,
            seed: 0xfee1,
            when: HashMap::new(),
            movement: Default::default(),
            initial: false,
            now: 0.,
            active: false,
            update: 0.,
            foley: 7.,
            last_toll: None,
            battle: 0.,
            theme: 0,
        })
    }
    fn random(&mut self) -> f32 {
        self.seed = self.seed.wrapping_mul(1664525).wrapping_add(1013904223);
        (self.seed >> 8) as f32 / 16_777_216.
    }
    fn gate(&mut self, name: &'static str, time: f32) -> bool {
        let next = self.when.entry(name).or_default();
        if *next > self.now {
            return false;
        }
        *next = self.now + time;
        true
    }
    fn play(&mut self, key: &str, bus: usize, volume: f32, pan: f32, delay: f32, speed: f32) {
        if volume < 0.009 || !self.active {
            return;
        }
        let _ = self.tx.try_send(Command::Play(Hit {
            sound: key.into(),
            pan: pan.clamp(-1., 1.),
            speed,
            volume,
            bus,
            delay,
        }));
    }
    fn one(&mut self, key: &str, vol: f32, pan: f32) {
        let speed = 0.974 + 0.052 * self.random();
        self.play(key, 3, vol, pan, 0., speed);
    }
    fn take(&mut self, base: &str, first: usize, len: usize, vol: f32, pan: f32) {
        let index = first + (self.random() * len as f32) as usize;
        self.one(&format!("{base}{index}"), vol, pan);
    }
    fn interface(&mut self, id: &str) {
        if !self.active {
            return;
        }
        let (path, vol) = match id {
            "quest" | "invite" | "revive" | "level" | "accepted" if self.gate("quest", 0.26) => {
                (format!("cues/{id}"), 1.03)
            }
            "loot" if self.gate("loot", 0.27) => ("effects/handleSmallLeather2".into(), 0.93),
            "talent" => ("effects/metalLatch".into(), 0.72),
            "drink" => ("foley/sip".into(), 0.86),
            "forge" => ("foley/anvil-2".into(), 0.77),
            "water" => ("foley/splash".into(), 0.85),
            "coin" | "shop" if self.gate("coins", 0.19) => ("effects/handleCoins".into(), 1.1),
            "open" if self.gate("book", 0.12) => {
                self.play("effects/bookFlip2", 4, 0.84, 0.05, 0.091, 1.);
                ("effects/bookOpen".into(), 0.9)
            }
            "close" if self.gate("close", 0.16) => ("effects/bookClose".into(), 0.41),
            "bag" => ("effects/clothBelt".into(), 0.79),
            "click" if self.gate("click", 0.09) => ("effects/metalClick".into(), 0.59),
            _ => return,
        };
        self.play(&path, 4, vol, 0., 0., 1.)
    }
    fn location(g: &Game, at: Vec2, own: bool) -> (f32, f32) {
        let d = at - g.driver.pos;
        let range = d.length();
        let volume = if own {
            1.
        } else {
            0.73 * (1. - range / 33.).clamp(0., 1.).powf(1.5)
        };
        let pan = (d.x * g.view.yaw.cos() - d.y * g.view.yaw.sin()) / range.max(3.)
            * if own { 0.49 } else { 0.9 };
        (volume, pan)
    }
    fn background(&mut self, g: &Game, t: &Terrain, r: &crate::content::Rules) {
        let me = &g.snapshot.me;
        let world = g.mode == Mode::World;
        let pos = if world { g.driver.pos } else { vec2(0., 13.) };
        let zone = t.at(pos).zone();
        let forest = matches!(zone, 1 | 6 | 11 | 14 | 15);
        let below = world && t.vault.contains(pos);
        let dark = below || matches!(zone, 4 | 8 | 12 | 17 | 19);
        let night = ((g.clock.noon() * std::f64::consts::TAU / DAY).cos() * -1.6 - 0.39)
            .clamp(0., 1.) as f32;
        let mut open_water = 0u32;
        let mut nearest = 25f32;
        for x in -5..=5 {
            for z in -5..=5 {
                let d = vec2(x as f32, z as f32) * 4.;
                let floor = t.at(pos + d).floor();
                if floor < t.deep_water {
                    open_water += 1;
                }
                if floor < r.water {
                    nearest = nearest.min(d.length())
                }
            }
        }
        let water = if below {
            0.
        } else {
            (1. - nearest / 23.).clamp(0., 1.)
        };
        let tide = water * ((open_water as f32 - 24.) / 32.).clamp(0., 1.);
        let river = water - tide;
        let anvil = r
            .anvils
            .iter()
            .copied()
            .map(Vec2::from_array)
            .min_by(|a, b| a.distance_squared(pos).total_cmp(&b.distance_squared(pos)))
            .unwrap_or(Vec2::splat(f32::INFINITY));
        let forge = (1. - anvil.distance(pos) / 14.).clamp(0., 1.);
        let inside =
            below || world && t.interior(pos, t.sample(pos, true) + g.driver.visible_lift(t)) != 0;
        let outside_gain = if inside { 0.37 } else { 1. };
        if world && me.combat > 0. {
            self.battle = self.now + 4.1
        }
        let battle = self.battle > self.now && world;
        self.theme = if battle {
            3
        } else if dark || matches!(zone, 2 | 16) {
            2
        } else if zone == 0 {
            0
        } else {
            1
        };
        let mut state = Faders {
            volume: g.options.sound,
            beds: [0.; 11],
        };
        if !self.active {
            state.volume[0] = 0.
        }
        state.beds[self.theme] = if world && !me.alive() { 0.3 } else { 0.95 };
        state.beds[4..].copy_from_slice(&[
            if dark {
                0.06
            } else if forest {
                0.86
            } else {
                0.55
            } * (1. - night)
                * (1. - tide),
            if dark { 0.77 } else { 0.36 },
            night * if forest { 0.92 } else { 0.62 },
            river * 0.94,
            tide * 0.91,
            if dark { 0.5 } else { 0. },
            forge * 0.73,
        ]);
        for volume in &mut state.beds[4..10] {
            *volume *= outside_gain;
        }
        let _ = self.tx.try_send(Command::Adjust(state));
        if self.now > self.foley {
            self.foley = self.now + 8. + self.random() * 14.;
            let pan = self.random() * 1.5 - 0.75;
            if tide > 0.2 {
                self.play("foley/gull", 2, tide * 0.37, pan, 0., 1.)
            } else if dark {
                self.play("foley/wraith", 2, 0.26, pan, 0., 0.89)
            } else if forest || night > 0.5 {
                self.play(
                    if night > 0.5 {
                        "foley/owl"
                    } else {
                        "foley/howl"
                    },
                    2,
                    0.33,
                    pan,
                    0.,
                    1.,
                )
            } else if forge > 0.14 && world {
                let (_, pan) = Self::location(g, anvil, false);
                for i in 0..3 {
                    self.play(
                        &format!("foley/anvil-{}", i + 1),
                        2,
                        0.46 * forge,
                        pan,
                        i as f32 * 0.93,
                        1.,
                    )
                }
            }
        }
        // The clapper first reaches the lip about half a second into
        // each swing. Never queue a backlog after loading or losing focus.
        let seconds = g.clock.noon();
        if !world || !self.active {
            self.last_toll = None;
        } else if strike_due(&mut self.last_toll, seconds) {
            let at = Vec2::from_array(r.bell);
            let gain = (1. - at.distance(pos) / 93.).clamp(0., 1.).powf(1.34);
            if gain > 0.015 {
                let (_, pan) = Self::location(g, at, false);
                for i in 0..strokes(seconds) {
                    self.play(
                        "magic/toll",
                        2,
                        0.419 * gain * outside_gain,
                        pan * 0.78,
                        (f64::from(i) * STROKE) as f32,
                        0.913,
                    );
                }
            }
        }
    }
    fn movement(&mut self, g: &Game, t: &Terrain) {
        let p = &g.snapshot.me;
        let started = self.initial;
        self.initial = true;
        if started && self.movement.mounted != p.mounted {
            self.one("effects/clothBelt", 0.83, 0.);
            self.one(
                if p.mounted {
                    "foley/neigh"
                } else {
                    "foley/snort"
                },
                0.5,
                0.1,
            );
        }
        if started && !self.movement.alive && p.alive() {
            self.interface("revive")
        }
        self.movement.mounted = p.mounted;
        self.movement.alive = p.alive();
        if p.gear != self.movement.gear {
            self.movement.gear = p.gear.clone();
            if started {
                self.one("effects/metalLatch", 0.64, -0.05);
                self.take("effects/beltHandle", 1, 2, 0.52, 0.05)
            }
        }
        if !p.alive() {
            return;
        }
        let motion = g
            .actors
            .all
            .get(&p.id)
            .map(|a| a.motion)
            .unwrap_or_default();
        if let (Some(task), Some(work)) = (&p.gather, motion.work) {
            let contacts = work.contacts();
            let last = self
                .movement
                .harvest
                .filter(|(i, _)| *i == task.start)
                .map_or(0, |(_, n)| n);
            self.movement.harvest = Some((task.start, last.max(contacts)));
            if contacts > last {
                match task.trade.as_str() {
                    "Mining" | "Smithing" => {
                        self.take("foley/anvil-", 1, 4, 0.735, 0.11);
                        if task.trade == "Mining" {
                            self.take("effects/impactMining_00", 0, 3, 0.395, -0.05)
                        }
                    }
                    "Fishing" => self.take("foley/puddle-", 1, 4, 0.734, 0.096),
                    "Herbalism" => self.take("foley/leaves-", 1, 4, 0.628, 0.138),
                    "Woodcutting" => {
                        self.take("effects/impactWood_heavy_00", 0, 2, 0.77, -0.114);
                        self.take("foley/leaves-", 1, 4, 0.293, 0.149)
                    }
                    "Excavation" => self.take("foley/grass-", 1, 4, 0.47, -0.03),
                    "Leatherworking" => self.take("foley/leather-", 1, 4, 0.623, 0.043),
                    "Tailoring" => self.take("effects/cloth", 1, 3, 0.432, 0.072),
                    "Alchemy" => {
                        self.take("effects/impactGlass_light_00", 0, 2, 0.345, -0.1);
                        self.take("foley/drop-", 1, 4, 0.64, 0.04);
                    }
                    "Jewelcrafting" => {
                        self.take("effects/impactGlass_light_00", 0, 2, 0.22, -0.129)
                    }
                    "Woodworking" => self.take("effects/impactWood_light_00", 0, 2, 0.382, 0.074),
                    "Cooking" => {
                        if contacts == 1 {
                            self.one("effects/metalPot1", 0.38, 0.)
                        } else {
                            self.one("effects/knifeSlice2", 0.321, 0.076)
                        }
                    }
                    _ => {}
                }
            }
        } else {
            self.movement.harvest = None
        }
        let jump = g.driver.air > 0.;
        if jump && !self.movement.air {
            self.take("effects/cloth", 1, 3, 0.47, 0.)
        }
        let landed = self.movement.air && !jump;
        self.movement.air = jump;
        // One hoof recording contains a full gait cycle. Shoes hit twice
        // per cycle. The rig also supplies the timing at a walk or in mud.
        let previous = std::mem::replace(&mut self.movement.phase, motion.phase);
        if jump {
            return;
        }
        let strike = contact(previous, motion.phase, p.mounted);
        if landed || (strike && g.driver.moving() && motion.speed > 0.13) {
            let pan = if self.movement.left { -0.096 } else { 0.096 };
            self.movement.left = !self.movement.left;
            let c = t.at(g.driver.pos);
            let gain = if landed {
                0.92
            } else {
                0.57 - 0.18 * motion.slow
            };
            let wet = !c.bridge() && c.floor() < -0.14;
            if p.mounted {
                self.take("foley/hoof", 1, 4, 0.74 - 0.125 * motion.slow, pan)
            }
            if !p.mounted || wet {
                if c.bridge() {
                    self.take("effects/footstep_wood_00", 0, 5, gain, pan)
                } else if wet {
                    self.take(
                        if c.floor() < -0.48 {
                            "foley/splash-run-"
                        } else {
                            "foley/puddle-"
                        },
                        1,
                        4,
                        gain,
                        pan,
                    )
                } else if c.paving > 90 && c.dirt > 120 {
                    self.take("effects/footstep0", 0, 4, gain * 0.76, pan)
                } else if c.crag > 130 || c.dirt > 120 || t.vault.contains(g.driver.pos) {
                    self.take("effects/footstep_concrete_00", 0, 5, gain * 0.6, pan)
                } else {
                    self.take(
                        match c.zone() {
                            1 | 6 | 12 | 15 => "foley/leaves-",
                            5 => "foley/mud-",
                            _ => "foley/grass-",
                        },
                        1,
                        4,
                        gain,
                        pan,
                    )
                }
            }
            if landed {
                self.take("effects/impactSoft_heavy_00", 0, 2, 0.43, 0.)
            } else if self.random() < 0.54 {
                self.take(
                    if p.c == 0 {
                        "foley/chain-"
                    } else {
                        "foley/leather-"
                    },
                    1,
                    4,
                    0.16,
                    -pan,
                )
            }
        }
    }
    fn combat(&mut self, g: &Game, r: &crate::content::Rules) {
        for fx in g.effects.iter().rev().take_while(|fx| fx.age == 0.) {
            let m = &fx.data;
            let kind = s(&m["type"]);
            let (a, b) = (s(&m["a"]), s(&m["b"]));
            let own = a == g.snapshot.me.id || b == g.snapshot.me.id;
            let (gain, pan) = Self::location(
                g,
                if matches!(kind, "cast" | "begin") {
                    fx.from
                } else {
                    fx.to
                },
                own,
            );
            if gain < 0.015 {
                continue;
            }
            match kind {
                "cast" => {
                    let Some(spell) = r.ability(n(&m["k"]) as usize) else {
                        continue;
                    };
                    if spell.act == Act::Shot {
                        self.take("foley/leather-", 1, 4, 0.31 * gain, pan);
                    }
                    let pitch = 0.974 + 0.052 * self.random();
                    for voice in spells::chord(&spell.sound).unwrap_or_default() {
                        let spells::Voice(clip, strength, wait, speed) = *voice;
                        let level = gain * strength * 1.08;
                        self.play(clip, 3, level, pan, fx.delay + wait, speed * pitch)
                    }
                }
                // A slow spell hums its own first note until it is ready.
                "begin" => {
                    let spell = r.ability(n(&m["k"]) as usize);
                    if spell.is_some_and(|s| s.act == Act::Shot) {
                        self.take("foley/leather-", 1, 4, 0.4 * gain, pan);
                    }
                    let chord = spell.and_then(|s| spells::chord(&s.sound));
                    if let Some(voice) = chord.and_then(|c| c.first()) {
                        self.play(voice.0, 3, gain * 0.24, pan, 0., 0.74)
                    }
                }
                "tick" if self.gate("tick", 0.4) => {
                    let form = r.ability(n(&m["k"]) as usize).map(|s| s.form.as_str());
                    let (name, k) = match form {
                        Some("wrap") => ("foley/swoosh", 0.3),
                        Some("rampart") => ("magic/dawn", 0.24),
                        Some("petals") => ("magic/heal", 0.34),
                        Some("arrow") => ("magic/skyneedle", 0.4),
                        _ => ("magic/thread", 0.42),
                    };
                    self.play(name, 3, gain * k, pan, 0., 0.86)
                }
                "comet" => self.play("foley/slam", 3, gain * 0.83, pan, 0., 0.84),
                "evade" => self.one("foley/swoosh", gain * 0.75, pan),
                "field" if self.gate("field", 0.31) => {
                    let form = r.ability(n(&m["k"]) as usize).map(|s| s.form.as_str());
                    let name = match form {
                        Some("halo" | "kiln") => "magic/defiance",
                        Some("grove" | "whirl") => "magic/heal",
                        Some("briarbed") => "magic/roots",
                        Some("arrowrain") => "magic/skyneedle",
                        Some("mine") => "foley/chain-2",
                        Some("roots" | "nest" | "smoke") => "foley/leaves-1",
                        Some("standard" | "bar") => "magic/dawn",
                        Some("vial") => "foley/puddle-1",
                        _ => "magic/storm",
                    };
                    self.play(name, 3, gain * 0.37, pan, 0., 1.1)
                }
                "dive" if self.gate("hawk", 0.31) => self.one("foley/swoosh", gain * 0.65, pan),
                "echo" if self.gate("echo", 0.19) => {
                    self.play("magic/thread", 3, gain * 0.5, -pan, 0.16, 1.14)
                }
                "hit" if self.gate("hit", 0.062) => {
                    let crit = m["crit"] == true;
                    let name = if crit { "heavy" } else { "medium" };
                    let index = (self.random() * 2.) as u8;
                    self.play(
                        &format!("effects/impactPunch_{name}_00{index}"),
                        3,
                        gain * if crit { 0.68 } else { 0.45 },
                        pan,
                        fx.delay,
                        1.,
                    );
                    if crit {
                        self.play(
                            "effects/impactMetal_medium_000",
                            3,
                            gain * 0.48,
                            pan,
                            fx.delay + 0.006,
                            1.,
                        )
                    }
                }
                "hurt" if self.gate("hurt", 0.094) => {
                    if n(&m["n"]) > 0. {
                        self.take("effects/impactPunch_heavy_00", 0, 3, gain * 0.57, pan)
                    } else {
                        self.one("foley/ring", gain * 0.68, pan)
                    }
                }
                "death" if self.gate("fall", 0.172) => self.play(
                    "effects/dropLeather",
                    3,
                    gain * 0.51,
                    pan,
                    fx.delay + 0.28,
                    0.67,
                ),
                "heal" if self.gate("heal", 0.74) => {
                    self.play("magic/heal", 3, gain * 0.38, pan, fx.delay, 1.)
                }
                "arc" if self.gate("arc", 0.054) => self.take("foley/ice-", 1, 3, gain * 0.59, pan),
                "slam" if self.gate("slam", 0.2) => self.one("foley/slam", gain * 0.91, pan),
                "storm" if self.gate("storm", 0.26) => self.one("magic/storm", gain * 0.73, pan),
                "summon" => {
                    let (name, speed) = match s(&m["kind"]) {
                        "wolf" | "hunter" => ("foley/howl", 1.),
                        "kin" => ("foley/roar", 1.1),
                        "copy" => ("magic/afterimage", 1.1),
                        "sprout" => ("foley/leaves-2", 1.2),
                        "elder" => ("magic/roots", 0.62),
                        _ => ("magic/roots", 0.86),
                    };
                    self.play(name, 3, gain * 0.62, pan, 0., speed)
                }
                "dismiss" if self.gate("dismiss", 0.4) => {
                    self.one("foley/leaves-3", gain * 0.4, pan)
                }
                "fang" if self.gate("fang", 0.24) => self.one("magic/fang", gain * 0.4, pan),
                "whip" if self.gate("whip", 0.19) => {
                    self.play("foley/swoosh", 3, gain * 0.3, pan, 0., 1.5)
                }
                "stomp" if self.gate("stomp", 0.3) => {
                    self.play("foley/slam", 3, gain * 0.62, pan, 0., 0.78)
                }
                "thread" if self.gate("thread", 0.3) => {
                    self.play("magic/thread", 3, gain * 0.36, pan, 0., 1.2)
                }
                "broken" => self.play("magic/prism", 3, gain * 0.66, pan, 0., 1.36),
                "rewind" => self.play("magic/afterimage", 3, gain * 0.8, pan, 0., 0.74),
                "blink" => self.play("magic/afterimage", 3, gain * 0.7, pan, 0., 1.2),
                "bloom" if self.gate("bloom", 0.2) => {
                    self.play("magic/lily", 3, gain * 0.6, pan, 0., 1.1)
                }
                "rage" => self.play("foley/roar", 3, gain * 0.7, pan, 0., 0.9),
                "home" if own => self.interface("revive"),
                _ => {}
            }
            let ending = kind == "death";
            // Everything that goes for us says so first.
            let warns = matches!(kind, "aggro" | "flee");
            if !(ending || warns || kind == "hurt" && self.random() < 0.44) {
                continue;
            }
            let Some(foe) = g.snapshot.foes.get(if ending { b } else { a }) else {
                continue;
            };
            let (gate, rest) = match kind {
                "death" => ("death", 0.23),
                _ if warns => ("warning", 0.9),
                _ => ("creature", 2.44),
            };
            if !self.gate(gate, rest) {
                continue;
            }
            let family = r.beasts.get(&foe.kind).map_or(12, |a| a.1);
            let (calls, last, tone) = voice(r.skin(&foe.kind), family);
            let id = if ending {
                last
            } else {
                calls[(self.random() * calls.len() as f32) as usize % calls.len()]
            };
            // A bigger chest rings lower. No two calls match exactly.
            let size = crate::actors::bulk(&foe.kind, r);
            let pitch = tone * (1.08 / size).powf(0.55) * (0.95 + 0.1 * self.random());
            self.play(
                &format!("foley/{id}"),
                3,
                gain * if ending { 0.63 } else { 0.46 },
                pan,
                fx.delay,
                pitch.clamp(0.5, 1.9),
            );
        }
    }
    /// A pig grunts over its trough and a cow blows through its nose.
    fn livestock(&mut self, g: &Game, r: &crate::content::Rules) {
        if !self.gate("livestock", 5.5) {
            return;
        }
        let near = r.flock.iter().filter_map(|beast| {
            let (clip, tone) = match beast.kind.as_str() {
                "pig" | "spotpig" => (["boar1", "boar2"], 1.24),
                "cow" | "fawncow" | "ox" => (["snort", "snort"], 0.72),
                "buck" => (["snort", "snort"], 1.05),
                _ => return None,
            };
            let at = Vec2::new(beast.x, beast.z);
            let d = at.distance(g.driver.pos);
            (d < 13.).then_some((d, at, clip, tone * if beast.young { 1.35 } else { 1. }))
        });
        let Some((_, at, clip, tone)) = near.min_by(|a, b| a.0.total_cmp(&b.0)) else {
            return;
        };
        if self.random() < 0.55 {
            return;
        }
        let (gain, pan) = Self::location(g, at, false);
        let id = clip[usize::from(self.random() < 0.5)];
        let speed = tone * (0.94 + 0.12 * self.random());
        self.play(&format!("foley/{id}"), 2, gain * 0.3, pan, 0., speed);
    }
    pub fn tick(
        &mut self,
        g: &Game,
        t: &Terrain,
        r: &crate::content::Rules,
        dt: f32,
        focused: bool,
    ) {
        self.now += dt;
        let active = focused && !g.options.mute;
        if active != self.active || self.now >= self.update {
            self.active = active;
            self.update = self.now + 0.06;
            self.background(g, t, r)
        }
        if !active {
            return;
        }
        if g.mode == Mode::World {
            self.movement(g, t);
            self.combat(g, r);
            self.livestock(g, r);
        } else {
            self.initial = false
        }
        for id in &g.sound {
            self.interface(id)
        }
    }
}

// What a creature says when it bites, its last word and the pitch of both.
fn voice(skin: &str, family: u32) -> (&'static [&'static str], &'static str, f32) {
    match (skin, family) {
        ("boar" | "alpha", _) => (&["boar1", "boar2"], "squeal", 1.),
        ("wolf" | "dire", _) => (&["snarl1", "snarl2"], "beast", 1.),
        ("shade" | "cantor", _) => (&["wraith"], "wraith", 1.),
        ("squire" | "oarsman" | "halfgone" | "rootkin" | "frostbark" | "grandfather", _) => {
            (&["wraith"], "wraith", 0.8)
        }
        // Whoever was buried with the bell sings rather than growls.
        ("mourner" | "acolyte" | "votive", _) => (&["wraith"], "wraith", 1.12),
        ("wick" | "digger", _) => (&["squeal"], "squeal", 1.7),
        ("verger" | "bearer" | "sexton", _) => (&["boar1", "beast"], "roar", 0.74),
        ("tallow", _) => (&["wraith", "roar"], "roar", 0.62),
        ("unrung", _) => (&["roar"], "roar", 0.5),
        ("tollhound", _) => (&["snarl1", "snarl2"], "beast", 0.86),
        ("tunnelrat" | "foreman", _) => (&["boar1", "squeal"], "squeal", 1.55),
        ("cutpurse" | "howler" | "tatterqueen", _) => (&["snarl1", "snarl2"], "beast", 1.18),
        ("gill" | "deepgill" | "brinejaw", _) => (&["boar2", "snarl2"], "squeal", 1.3),
        ("ogre" | "mireogre" | "frostogre" | "ogrelord", _) => (&["boar1", "beast"], "roar", 0.86),
        (_, 27) => (&["snarl2"], "squeal", 1.72),
        (_, 28 | 30) => (&["beast", "roar"], "beast", 0.95),
        (_, 29) => (&["snarl1", "snarl2", "beast"], "beast", 1.12),
        (_, 31) => (&["snarl1"], "roar", 0.78),
        _ => (&["roar"], "roar", 1.),
    }
}
#[cfg(test)]
mod tests {
    #[test]
    fn clock_does_not_repeat_a_strike_on_login_or_after_a_stall() {
        let mut old = None;
        for (now, ring) in [
            (0.8, false),
            (3600.45, false),
            (3600.53, true),
            (3600.55, false),
            (7201.3, false),
            (14400.6, false),
            (18000.62, true),
            (86399.9, false),
            (0.4, false),
            (0.52, true),
            (0.6, false),
        ] {
            assert_eq!(super::strike_due(&mut old, now), ring, "{now}");
        }
    }

    #[test]
    fn footsteps_follow_motion_phase_without_retriggering_on_still_frames() {
        for hz in [30, 60, 144] {
            for mounted in [true, false] {
                let n = hz * 3;
                let mut count = 0;
                let mut previous = 0.;
                for i in 1..=n {
                    let phase = ((i * 5) % n) as f32 * std::f32::consts::TAU / n as f32;
                    if super::contact(previous, phase, mounted) {
                        count += 1;
                    }
                    assert!(!super::contact(phase, phase, mounted));
                    previous = phase;
                }
                assert_eq!(count, if mounted { 5 } else { 10 });
            }
        }
    }
}
