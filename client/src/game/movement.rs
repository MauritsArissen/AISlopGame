//! Client-side prediction. Each accepted position is the origin of a replay
//! of every input that the realm has not processed yet. The camera and local
//! model share one interpolated point. No RTT extrapolation on key release.
use crate::{net::replication::Hero, terrain::Terrain};
use glam::{Vec2, vec2};
use serde::Deserialize;
use serde_json::{Value, json};
use std::collections::VecDeque;

#[derive(Default, Clone, Copy)]
pub struct Controls {
    /// Right and forward, seen from the character.
    pub axis: Vec2,
    pub turn: f32,
    /// The right button is down: the character looks where the camera looks.
    pub steer: bool,
    pub jump: bool,
    pub repeat: Option<usize>,
}
#[derive(Clone, Copy, Debug, Deserialize, Default)]
pub struct Sample {
    time: f32,
    seq: u64,
    warp: u64,
    x: f32,
    z: f32,
    angle: f32,
    lift: f32,
    vy: f32,
    jump: f32,
}
impl Sample {
    pub fn from_hero(p: &Hero, time: f32) -> Self {
        Self {
            time,
            seq: p.seq,
            warp: p.warp,
            x: p.x,
            z: p.z,
            angle: p.angle,
            lift: p.lift,
            vy: p.vy,
            jump: p.jump,
        }
    }
}
#[derive(Clone, Copy, Default)]
struct Slice {
    seq: u64,
    dt: f32,
    axis_time: Vec2,
    jump: bool,
    delta: Vec2,
    feet: Option<f32>,
}
impl Slice {
    fn payload(self) -> Value {
        let dir = (self.axis_time / self.dt.max(0.000001)).clamp_length_max(1.);
        json!([self.seq, self.dt, dir.x, dir.y, self.jump])
    }
    fn replay(self, t: &Terrain, pos: &mut Vec2) {
        if self.delta != Vec2::ZERO {
            t.step(pos, self.delta, self.feet.unwrap_or(f32::NEG_INFINITY));
        }
    }
}

#[derive(Default)]
pub struct Driver {
    pub seq: u64,
    was_walking: bool,
    send_clock: f32,
    warp: u64,
    initialized: bool,
    acknowledged: u64,
    sample_time: f32,
    pending: VecDeque<Slice>,
    partial: Slice,
    simulated: Vec2,
    offset: Vec2,
    pub pos: Vec2,
    pub angle: f32,
    pub air: f32,
    pub lift: f32,
    velocity: f32,
    /// Where the character looks. Travel, camera and turning start here.
    pub face: f32,
    /// The facing the realm heard last, and how long ago.
    told: f32,
    told_clock: f32,
    /// Set after a login or a warp, until the camera has caught up.
    pub fresh: bool,
    jump_seq: u64,
    landed_seq: u64,
    pub land_weight: f32,
}
pub fn mix_angle(from: f32, to: f32, t: f32) -> f32 {
    let d = to - from;
    from + d.sin().atan2(d.cos()) * t
}
fn speed(p: &Hero, t: &Terrain, at: Vec2) -> f32 {
    let base = if p.mounted { 10.2 } else { 5.7 };
    // The realm sums up talents, boons and chills in one number.
    let pace = if p.pace > 0. { p.pace } else { 1. };
    let water = if t.sample(at, true) < -0.48 { 0.62 } else { 1. };
    base * pace * water
}
/// Walking backwards, also diagonally. See shared/world.mjs.
pub const BACKPEDAL: f32 = 0.643;
const IMPULSE: f32 = 7.8;
const GRAVITY: f32 = 20.8;
const FLIGHT: f32 = 0.75;

impl Driver {
    pub fn sync(&mut self, s: Sample, t: &Terrain) {
        // A later datagram can arrive before an older reliable snapshot.
        // Never allow that snapshot to rewind the input history.
        if self.initialized
            && (s.warp < self.warp || s.time < self.sample_time || s.seq < self.acknowledged)
        {
            return;
        }
        self.sample_time = s.time;
        self.acknowledged = s.seq;
        self.seq = self.seq.max(s.seq);
        let actual = vec2(s.x, s.z);
        if !self.initialized || self.warp != s.warp {
            self.initialized = true;
            self.warp = s.warp;
            self.pos = actual;
            self.simulated = actual;
            self.offset = Vec2::ZERO;
            self.angle = s.angle;
            self.face = s.angle;
            self.told = s.angle;
            self.fresh = true;
            self.air = s.jump;
            self.velocity = s.vy;
            self.lift = s.lift;
            self.jump_seq = 0;
            self.landed_seq = 0;
            self.pending.clear();
            self.partial = Slice::default();
            self.was_walking = false;
            self.send_clock = 0.;
            return;
        }
        while self.pending.front().is_some_and(|step| step.seq <= s.seq) {
            self.pending.pop_front();
        }
        let altitude = t.sample(self.simulated, true) + self.lift;
        let mut predicted = actual;
        for step in &self.pending {
            step.replay(t, &mut predicted)
        }
        self.partial.replay(t, &mut predicted);
        let residual = self.pos - predicted;
        if residual.length_squared() > 9. {
            self.pos = predicted;
            self.offset = Vec2::ZERO;
        } else {
            self.offset = residual;
        }
        self.simulated = predicted;
        let floor = t.sample(predicted, true);
        if self.air > 0. || self.lift > 0. {
            self.lift = (altitude - floor).max(0.);
        }
        // Work at an anvil or a spell can turn a hero. Follow the realm only
        // when it says something other than what it was told.
        if !self.was_walking && self.pending.is_empty() {
            let d = s.angle - self.told;
            if d.sin().atan2(d.cos()).abs() > 0.03 {
                self.face = s.angle;
                self.told = s.angle;
            }
        }
        // Count on local flight between confirmations. A delayed pre-landing
        // packet must never lift the character off the ground a second time.
        if s.seq >= self.jump_seq {
            if s.jump <= 0. && self.air <= 0. {
                self.lift = if self.pending.is_empty() && self.partial.dt == 0. {
                    s.lift
                } else if self.lift > 0. || s.lift > 0. {
                    (t.support_below(predicted, floor, floor + self.lift) - floor).max(0.)
                } else {
                    0.
                };
                self.velocity = 0.;
            } else if s.jump > 0. && self.jump_seq != self.landed_seq {
                // Acknowledgements describe feet above *their own* terrain.
                // Reproject to today's world height before comparing. Two
                // positions a step apart can straddle a four-metre drop.
                let lag = ((s.vy - self.velocity) / GRAVITY).clamp(0., 0.35);
                let confirmed =
                    t.sample(actual, true) + s.lift + s.vy * lag - 0.5 * GRAVITY * lag * lag;
                if (altitude - confirmed).abs() > 0.85 {
                    self.lift = (confirmed - floor).max(0.);
                    self.velocity = s.vy - GRAVITY * lag;
                    self.air = (s.jump - lag).max(0.07);
                }
            }
        }
    }

    fn emit(&mut self, axis: Vec2, jump: bool) -> Option<Value> {
        let moving = axis.length_squared() > 0.0001;
        // Turning on the spot is worth ten messages a second.
        let turned = self.face - self.told;
        let turned = turned.sin().atan2(turned.cos()).abs();
        let turning = !moving && self.told_clock >= 0.1 && turned > 0.05;
        if turning {
        } else if moving == self.was_walking
            && !jump
            && (!moving || self.send_clock < 0.05 - 0.000001)
        {
            return None;
        }
        // Carry fractional frame time across sends so 30, 60 and 144 Hz
        // players produce evenly paced 20 Hz inputs, including at a turn.
        self.send_clock = if self.was_walking && moving && !jump {
            (self.send_clock - 0.05).clamp(0., 0.049)
        } else {
            0.
        };
        self.was_walking = moving;
        self.told = self.face;
        self.told_clock = 0.;
        self.seq += 1;
        self.partial.seq = self.seq;
        self.partial.jump = jump;
        self.pending.push_back(std::mem::take(&mut self.partial));
        if self.pending.len() > 80 {
            self.pending.pop_front();
        }
        // Bundle recent unacknowledged slices so a lost packet doesn't erase
        // horizontal travel. The realm checks sequence, speed and time budget.
        let steps = self
            .pending
            .iter()
            .skip(self.pending.len().saturating_sub(5))
            .map(|s| s.payload())
            .collect::<Vec<_>>();
        Some(json!({"t":"move","x":axis.x,"z":axis.y,"angle":self.face,
            "seq":self.seq,"jump":jump,"warp":self.warp,"steps":steps}))
    }
    fn vertical(&mut self, ground: f32, feet: f32, t: &Terrain, dt: f32) {
        self.land_weight = (self.land_weight - dt * 5.7).max(0.);
        let mut y = feet + self.velocity * dt - GRAVITY * dt * dt * 0.5;
        if self.velocity > 0.
            && let Some(roof) = t.roof(self.simulated)
            && feet < roof.bottom - 0.015
            && y > roof.bottom - 1.89
        {
            y = feet.max(roof.bottom - 1.89);
            self.velocity = 0.;
        }
        self.velocity -= GRAVITY * dt;
        let support = t.support_below(self.simulated, ground, feet);
        if y <= support + 0.0001 && self.velocity <= 0. {
            if self.air > 0. {
                self.landed_seq = self.jump_seq;
                self.land_weight = 1.;
            }
            self.air = 0.;
            self.velocity = 0.;
            self.lift = support - ground
        } else {
            self.air = (self.air - dt).max(0.07);
            self.lift = (y - ground).max(0.)
        }
    }
    pub fn step(&mut self, c: Controls, yaw: f32, dt: f32, p: &Hero, t: &Terrain) -> Option<Value> {
        self.told_clock += dt;
        if p.alive() {
            self.face = if c.steer {
                yaw + std::f32::consts::PI
            } else {
                self.face + c.turn * dt
            };
        }
        let (s, k) = self.face.sin_cos();
        let axis = if p.alive() {
            let limit = if c.axis.y < 0. { BACKPEDAL } else { 1. };
            vec2(c.axis.y * s - c.axis.x * k, c.axis.x * s + c.axis.y * k).clamp_length_max(limit)
        } else {
            Vec2::ZERO
        };
        let jump = c.jump
            && p.alive()
            && self.air <= 0.
            && self.velocity == 0.
            && p.jump <= 0.
            && (self.lift > 0. || !t.steep(self.simulated));
        if jump {
            self.air = FLIGHT;
            self.velocity = IMPULSE;
            self.jump_seq = self.seq + 1;
        }
        let walking = axis.length_squared() > 0.0001;
        let raised = self.air > 0. || self.lift > 0.;
        let previous = self.simulated;
        let mut feet = if raised {
            Some(t.sample(self.simulated, true) + self.lift)
        } else {
            None
        };
        if walking {
            let delta = axis * (speed(p, t, self.simulated) * dt);
            self.send_clock += dt;
            self.partial.dt += dt;
            self.partial.axis_time += axis * dt;
            self.partial.delta += delta;
            self.partial.feet = feet;
            let projected = t.step(
                &mut self.simulated,
                delta,
                feet.unwrap_or(f32::NEG_INFINITY),
            );
            if self.air <= 0. && feet.is_some() {
                feet = Some(projected)
            }
        }
        if walking && !raised {
            let altitude = t.sample(previous, true);
            if altitude - t.sample(self.simulated, true)
                > previous.distance(self.simulated) * crate::terrain::MAX_GRADE + 0.00001
            {
                feet = Some(altitude);
                self.air = 0.07;
            }
        }
        let cmd = self.emit(axis, jump);
        self.offset *= (-dt * 12.).exp();
        self.pos = self.simulated + self.offset;
        self.angle = mix_angle(self.angle, self.face, 1. - (-dt * 28.).exp());
        if let Some(y) = feet {
            self.vertical(t.sample(self.simulated, true), y, t, dt);
        } else {
            self.land_weight = (self.land_weight - dt * 5.7).max(0.)
        }
        cmd
    }
    pub fn visible_lift(&self, t: &Terrain) -> f32 {
        if self.air <= 0. && self.lift <= 0. {
            return 0.;
        }
        (self.lift + t.sample(self.simulated, true) - t.sample(self.pos, true)).max(0.)
    }
    // Vertical clearance at the current footprint. If the player changes
    // terrain during a jump the HUD re-evaluates this on the next frame.
    pub fn clears_low_attack(&self, seconds: f32) -> bool {
        self.air > 0.
            && self.lift + self.velocity * seconds - GRAVITY * seconds * seconds * 0.5 > 0.76
    }
    pub fn moving(&self) -> bool {
        self.was_walking
    }
}
#[cfg(test)]
mod tests;
