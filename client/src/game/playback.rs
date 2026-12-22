//! Draw remote characters between authoritative world snapshots. The local
//! hero bypasses this queue and uses the prediction driver every frame.
use super::movement::mix_angle;
use glam::Vec2;
use std::collections::VecDeque;

const BUFFER: f64 = 0.128;

#[derive(Default)]
pub(super) struct Playback {
    now: Option<f64>,
    latest: f64,
    rate: f64,
}

impl Playback {
    pub fn receive(&mut self, time: f64) {
        let now = self.now.get_or_insert(time - BUFFER);
        if time < self.latest || time - *now > 0.32 {
            *now = time - BUFFER;
        }
        // Adjust the speed gently instead of resetting the playhead on
        // every arrival. In particular a late packet must not rewind a pose.
        self.rate = 1. + ((time - *now - BUFFER) * 1.5).clamp(-0.09, 0.09);
        self.latest = time;
    }

    pub fn advance(&mut self, dt: f32) -> f64 {
        let now = self.now.get_or_insert(self.latest);
        *now = (*now + f64::from(dt) * self.rate).min(self.latest);
        *now
    }
}

#[derive(Clone, Copy, Default, Debug)]
pub(super) struct Sample {
    pub time: f64,
    pub pos: Vec2,
    pub angle: f32,
    pub lift: f32,
    pub floor: f32,
    pub vy: f32,
    pub air: f32,
    pub walking: bool,
    pub warp: u64,
}

impl Sample {
    pub fn at(pos: Vec2, angle: f32) -> Self {
        Self {
            pos,
            angle,
            ..Self::default()
        }
    }
    fn between(self, to: Self, time: f64) -> Self {
        let span = to.time - self.time;
        if time <= self.time {
            return self;
        }
        if span <= 0. || time >= to.time {
            return to;
        }
        let f = ((time - self.time) / span) as f32;
        let mut lift = self.lift + (to.lift - self.lift) * f;
        // Recreate the arc between two airborne samples using their slopes.
        // On landing keep the endpoint exact, even on a raised platform.
        if self.air > 0. && to.air > 0. && self.vy > to.vy {
            lift += 0.5 * (self.vy - to.vy) * span as f32 * f * (1. - f)
        }
        Self {
            time,
            pos: self.pos.lerp(to.pos, f),
            angle: mix_angle(self.angle, to.angle, f),
            air: if self.air > 0. {
                self.air + (to.air - self.air) * f
            } else if f > 0. && to.air > 0. {
                to.air + (1. - f) * span as f32
            } else {
                0.
            },
            lift,
            floor: self.floor + (to.floor - self.floor) * f,
            walking: self.pos.distance_squared(to.pos) > 0.0001 || (self.walking && to.walking),
            ..to
        }
    }
}

#[derive(Default)]
pub(super) struct Track(VecDeque<Sample>);
impl Track {
    pub fn record(&mut self, frame: Sample) -> bool {
        let snap = self.0.back().is_none_or(|last| {
            last.warp != frame.warp
                || frame.time < last.time
                || frame.time - last.time > 0.32
                || frame.pos.distance_squared(last.pos) > 24.
        });
        if snap {
            self.0.clear()
        } else if self.0.back().is_some_and(|last| last.time == frame.time) {
            self.0.pop_back();
        }
        while self.0.len() >= 5 {
            self.0.pop_front();
        }
        self.0.push_back(frame);
        snap
    }
    pub fn sample(&mut self, time: f64) -> Option<Sample> {
        while self.0.get(1).is_some_and(|next| time >= next.time) {
            self.0.pop_front();
        }
        let first = *self.0.front()?;
        Some(
            self.0
                .get(1)
                .map_or(first, |next| first.between(*next, time)),
        )
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn steady_speed_at_different_refresh_rates_with_arrival_jitter() {
        for fps in [30, 60, 144, 240] {
            let mut clock = Playback::default();
            let mut queue = Track::default();
            let mut prev = Vec2::ZERO;
            let mut next = 0;
            let dt = 1. / fps as f32;
            for frame in 0..3 * fps {
                let time = frame as f64 / fps as f64;
                let stamp = next as f64 * 0.1;
                if time >= stamp + [0., 0.008, -0.009, 0.004][next % 4] {
                    clock.receive(stamp);
                    queue.record(Sample {
                        time: stamp,
                        pos: Vec2::X * (stamp as f32 * 5.7),
                        walking: true,
                        ..Default::default()
                    });
                    next += 1;
                }
                let pose = queue.sample(clock.advance(dt)).unwrap();
                if time > 0.4 {
                    let speed = (pose.pos.x - prev.x) / dt;
                    assert!((speed - 5.7).abs() < 0.45, "{fps} Hz {speed} m/s at {time}");
                }
                prev = pose.pos;
            }
        }
    }
    #[test]
    fn interpolate_airborne_arc_and_short_turn_then_snap_on_warp() {
        let mut q = Track::default();
        q.record(Sample {
            angle: 3.1,
            air: 0.425,
            lift: 1.4365,
            vy: 1.04,
            ..Default::default()
        });
        q.record(Sample {
            time: 0.1,
            angle: -3.1,
            air: 0.325,
            lift: 1.4365,
            vy: -1.04,
            ..Default::default()
        });
        let pose = q.sample(0.05).unwrap();
        assert!((pose.angle - std::f32::consts::PI).abs() < 0.001);
        assert!((pose.lift - 1.4625).abs() < 0.001);
        assert!(q.record(Sample {
            time: 0.2,
            warp: 1,
            pos: Vec2::X,
            ..Default::default()
        }));
        assert_eq!(q.sample(0.12).unwrap().pos, Vec2::X);
        assert_eq!(q.sample(99.).unwrap().pos, Vec2::X);
    }
}
