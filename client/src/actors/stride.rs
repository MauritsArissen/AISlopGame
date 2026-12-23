//! Heel strike, compression, push-off and recovery. Foot tracks are in
//! character space, independent of the twist in the pelvis. The planted
//! part of the track travels backwards at the pace of forward movement.
use super::{animal, pose::*};
use crate::content::Rig;
use glam::{Mat4, Vec3, vec3};
use std::f32::consts::TAU;

pub const STRIDE: f32 = 3.24;
/// The share of a running stride each foot spends on the ground.
const CONTACT: f32 = 0.25;
pub const WALK_STRIDE: f32 = 1.38;
/// Strides per second of a running animal before it starts to leap.
const BRISK: f32 = 2.5;

// Movement speed sets which gait to use. Distance, rather than a timer or
// a held key, controls contact phase. Pushing against a wall comes to rest.
impl Motion {
    /// Nothing runs by paddling faster and faster. Beyond a certain rate the
    /// feet of an animal spend less time down and its strides get longer.
    pub fn leap(&self, velocity: f32) -> f32 {
        let natural = self.pace.max(1.) * self.span.max(0.48);
        (velocity / natural / BRISK - 1.).clamp(0., 0.85)
    }
    pub fn advance(&mut self, delta: f32, dt: f32, moving: bool, animal: bool) {
        if dt <= 0. {
            return;
        }
        let distance = delta.min(dt * 15.);
        let velocity = distance / dt;
        let walk = if self.mounted {
            1. - smooth(4.1, 7.3, velocity)
        } else {
            1. - smooth(2.33, 3.8, velocity)
        };
        // Quick short steps backwards.
        let walk = walk.max(0.74 * self.back);
        let blend = 1. - (-dt * 13.).exp();
        let activity = if moving {
            smooth(0.055, 0.61, velocity)
        } else {
            0.
        };
        if activity > 0. && self.speed < 0.015 {
            self.slow = walk;
        }
        if activity > 0. {
            self.slow += (walk - self.slow) * blend;
        }
        self.speed += (activity - self.speed) * blend;
        let stride = if self.mounted {
            animal::RIDE_STRIDE + (animal::TROT_STRIDE - animal::RIDE_STRIDE) * self.slow
        } else if animal {
            if self.pace > 0. {
                self.haste += (self.leap(velocity) * activity - self.haste) * blend;
                super::wilds::distance(*self) * self.span.max(0.48)
            } else {
                STRIDE * self.span.max(0.82)
            }
        } else {
            (STRIDE + (WALK_STRIDE - STRIDE) * self.slow) * self.span.max(1.)
        };
        if moving {
            let way = if self.back > 0.5 { -1. } else { 1. };
            self.phase = (self.phase + way * distance * TAU / stride).rem_euclid(TAU);
        }
    }
}
pub fn pelvis(m: Motion, model: &Rig, build: &Build, weight: f32, bob: f32) -> Mat4 {
    if m.mounted {
        // Put the pelvis at a fixed distance above the saddle even for
        // short characters. The same transform drives the stirrups below.
        return animal::saddle(m) * tr(0., 0.138 * model.stature, 0.) * scale(model.stature);
    }
    let jog = m.speed * (1. - smooth(0., 0.13, m.jump));
    let compression = (m.phase * 2. - 1.65).cos();
    let walk = -0.039 - 0.031 * (2. * m.phase - 0.25).cos();
    let rise = ((-0.03 - 0.02 * compression) * (1. - m.slow) + walk * m.slow) * jog;
    let lean = 0.007 * (m.phase + 0.4).cos() * (1. - m.slow) - 0.022 * m.phase.sin() * m.slow;
    let sway = (-0.017 * weight) * (1. - jog) + lean * jog;
    // The sculpted leg measures 0.853 m from hip to ankle.
    let height = 1.022 + 0.853 * (build.leg - 1.);
    scale(model.stature) * tr(sway, height + bob + rise, 0.)
}

fn track(phase: f32) -> Vec3 {
    let k = (phase / TAU).rem_euclid(1.);
    let start = 0.36;
    // Components are ankle fore/aft, clearance and foot rotation.
    if k < CONTACT {
        let toe = smooth(0.14, CONTACT, k);
        let heel = 1. - smooth(0., 0.09, k);
        return vec3(
            start - STRIDE * k,
            0.095 * toe + 0.035 * heel,
            0.43 * toe - 0.23 * heel,
        );
    }
    // Cubic Hermite segments match the ground velocity on both sides.
    let knots = [
        (
            CONTACT,
            vec3(start - STRIDE * CONTACT, 0.095, 0.43),
            vec3(-STRIDE, 0., 0.),
        ),
        (0.44, vec3(-0.608, 0.359, 1.09), vec3(0., 0.7, 1.38)),
        (0.65, vec3(-0.137, 0.293, 0.64), vec3(3.66, -0.83, -4.1)),
        (0.89, vec3(0.468, 0.128, -0.156), vec3(0., -0.95, -1.47)),
        (1., vec3(start, 0.035, -0.23), vec3(-STRIDE, 0., 0.)),
    ];
    curve(k, &knots)
}

// The two feet share body weight at each heel strike. During the support
// interval the sole rolls over the heel, lies flat and pushes off the toe.
fn walking(phase: f32) -> Vec3 {
    let t = (phase / TAU).rem_euclid(1.);
    let start = 0.373;
    if t < 0.577 {
        let heel = 1. - smooth(0., 0.083, t);
        let toe = smooth(0.41, 0.577, t);
        return vec3(
            start - WALK_STRIDE * t,
            0.022 * heel + 0.087 * toe,
            -0.18 * heel + 0.369 * toe,
        );
    }
    curve(
        t,
        &[
            (
                0.577,
                vec3(start - WALK_STRIDE * 0.577, 0.087, 0.369),
                vec3(-WALK_STRIDE, 0., 0.),
            ),
            (0.638, vec3(-0.457, 0.131, 0.598), vec3(0., 0.51, 0.)),
            (
                0.782,
                vec3(-0.044, 0.116, 0.218),
                vec3(4.076, -0.49, -3.873),
            ),
            (0.951, vec3(0.408, 0.059, -0.253), vec3(0., -0.63, 0.)),
            (1., vec3(start, 0.022, -0.18), vec3(-WALK_STRIDE, 0., 0.)),
        ],
    )
}
fn curve(k: f32, knots: &[(f32, Vec3, Vec3)]) -> Vec3 {
    for pair in knots.windows(2) {
        let (a, p, v) = pair[0];
        let (b, q, w) = pair[1];
        if k <= b {
            let t = (k - a) / (b - a);
            return p.lerp(q, t * t * (3. - 2. * t))
                + (v * (1. - t) - w * t) * (t * (1. - t) * (b - a));
        }
    }
    Vec3::ZERO
}

pub struct Leg {
    pub travel: f32,
    pub air: f32,
    pub ready: f32,
    pub landing: f32,
    pub caster: bool,
    /// How far a blow sets the feet apart, the left one ahead.
    pub step: f32,
    /// Where a resident off duty puts this foot, its pitch, its turn and
    /// how much of that applies.
    pub ease: (Vec3, f32, f32, f32),
}
impl Leg {
    pub fn solve(&self, b: &mut Pose, model: &Rig, build: &Build, m: Motion, i: usize) {
        let side = 2. * i as f32 - 1.;
        let leg = 9 + i * 3;
        let hip = b[0].transform_point3(vec3(side * 0.117 * model.width, -0.052, 0.));
        let s = model.stature;
        let phase = m.phase + i as f32 * TAU * 0.5;
        let run = if m.slow > 0.999 {
            walking(phase)
        } else if m.slow < 0.001 {
            track(phase)
        } else {
            track(phase).lerp(walking(phase), m.slow)
        };
        let rest = vec3(
            side * (0.193 + 0.027 * self.ready - 0.03 * model.fine as u8 as f32),
            0.132 + m.ground[i] / s,
            -side * (0.086 + 0.114 * self.ready),
        );
        let (foot, heel, toes, calm) = self.ease;
        let rest = rest.lerp(foot + Vec3::Y * (0.132 + m.ground[i] / s), calm)
            + Vec3::Z * (side * self.step * if side * self.step > 0. { 0.62 } else { 0.5 });
        let stride = vec3(side * 0.128, 0.132 + run.y + m.ground[i] / s, run.x / s);
        let ankle = rest.lerp(stride, self.travel);
        let tucked = if i == 0 {
            vec3(-0.15, 0.277, -0.35)
        } else {
            vec3(0.181, 0.531, 0.22)
        };
        let mut goal = s * ankle.lerp(tucked, self.air);
        let mut pitch = run.z * self.travel + if i == 0 { 0.72 } else { 0.21 } * self.air;
        // The knee points where the toes point.
        let mut pole = vec3(
            side * (0.084 + 0.12 * self.ready) + (toes * 1.1) * calm,
            0.,
            1.,
        );
        pitch += heel * calm;
        let mut yaw = side * (0.16 - 0.103 * self.travel);
        yaw += (toes - yaw) * calm;
        if self.caster {
            goal += s * vec3(0., 0.145 + 0.031 * (m.t * 2. + side).sin(), -0.267);
            pitch += 0.49
        }
        if m.mounted {
            let saddle = animal::saddle(m);
            // The leather tread is 0.574 m below the seat in horse
            // space. Vary ankle height by boot depth so the soles meet it.
            let local = vec3(side * 0.431, -0.574, 0.083) * animal::HORSE_SCALE;
            goal = saddle.transform_point3(local + Vec3::Y * 0.128 * s);
            pitch = 0.018;
            yaw = side * 0.163;
            pole = saddle.transform_vector3(vec3(side * 0.948, 0., 1.));
        } else {
            let brace = m
                .work
                .map(|a| smooth(0.045, 0.282, a.crouch()))
                .unwrap_or(0.);
            pole.x += side * (self.landing * 0.11 + 0.726 * brace);
            goal.x += side * brace * 0.063;
        }
        let axis = (goal - hip).normalize_or_zero();
        let l = 0.429 * build.leg * s;
        let r = 0.424 * build.leg * s;
        let d = goal.distance(hip).clamp(0.08 * s, l + r - 0.0001 * s);
        let along = (d * d + l * l - r * r) / (2. * d);
        let bend = (pole - axis * axis.dot(pole)).normalize_or_zero();
        let knee = hip + axis * along + bend * (l * l - along * along).max(0.).sqrt();
        let end = hip + axis * d;
        let long = vec3(1., build.leg, 1.) * s;
        b[leg] = frame(hip, knee) * Mat4::from_scale(build.thigh * long);
        b[leg + 1] = frame(knee, end) * Mat4::from_scale(build.shin * long);
        let boot = if m.mounted {
            Mat4::from_quat(animal::saddle(m).to_scale_rotation_translation().1)
        } else {
            Mat4::IDENTITY
        };
        b[leg + 2] = Mat4::from_translation(end)
            * boot
            * ry(yaw)
            * rx(pitch)
            * Mat4::from_scale(build.boot * s);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn planted_track_and_loop_are_continuous() {
        for k in [0., 0.09, 0.14, CONTACT, 0.44, 0.65, 0.89, 1.] {
            assert!(track(k * TAU - 0.0001).distance(track(k * TAU + 0.0001)) < 0.001);
        }
        assert!(((track(0.).x - track(0.2 * TAU).x) - STRIDE * 0.2).abs() < 0.00001);
    }
    #[test]
    fn walking_transfers_weight_and_blocked_movement_returns_to_idle() {
        for u in [0., 0.083, 0.41, 0.577, 0.638, 0.782, 0.951, 1.] {
            assert!(walking(u * TAU - 0.0001).distance(walking(u * TAU + 0.0001)) < 0.001);
        }
        for i in 0..100 {
            let u = i as f32 / 100.;
            let a = walking(u * TAU);
            let b = walking((u + 0.5) * TAU);
            assert!(a.y.min(b.y) < 0.093 && a.y.min(b.y) >= 0.);
            if u < 0.577 {
                assert!((a.x + u * WALK_STRIDE - 0.373).abs() < 0.00001);
            }
        }
        for hz in [30., 60., 144.] {
            let mut m = Motion::default();
            for _ in 0..hz as usize {
                m.advance(1.57 / hz, 1. / hz, true, false)
            }
            assert!(m.slow > 0.97 && m.speed > 0.97);
            let stop = m.phase;
            for _ in 0..hz as usize {
                m.advance(0., 1. / hz, true, false)
            }
            assert!(m.speed < 0.001);
            assert_eq!(m.phase, stop);
            for _ in 0..hz as usize {
                m.advance(5.7 / hz, 1. / hz, true, false)
            }
            assert!(m.slow < 0.001 && m.speed > 0.97);
        }
    }
    #[test]
    fn all_rider_sizes_follow_the_saddle_and_touch_stirrups() {
        for stature in [0.94, 1., 1.08] {
            let rig = Rig {
                width: 0.87,
                stature,
                fine: false,
                job: String::new(),
                carry: String::new(),
                stand: String::new(),
            };
            for frame in 0..60 {
                let m = Motion {
                    mounted: true,
                    t: frame as f32 * 0.1,
                    phase: frame as f32 * TAU / 60.,
                    speed: 1.,
                    ..Default::default()
                };
                let b = stance(&rig, 0, m, true);
                let mut horse = animal::gait(m);
                animal::reins(&mut horse, &b);
                for i in 0..2 {
                    let hand = b[5 + i * 3].transform_point3(palm_center(i));
                    let side = i as f32 * 2. - 1.;
                    assert!(hand.distance(animal::hold(m, side)) < 0.001);
                    let high = horse[20 + i * 2];
                    let low = horse[21 + i * 2];
                    assert!(
                        high.transform_point3(Vec3::ZERO)
                            .distance(hand / animal::HORSE_SCALE)
                            < 0.001
                    );
                    assert!(
                        low.transform_point3(Vec3::ZERO)
                            .distance(high.transform_point3(-Vec3::Y))
                            < 0.001
                    );
                    let bit = horse[1].transform_point3(vec3(
                        0.157 * (i as f32 * 2. - 1.),
                        -0.127,
                        0.426,
                    ));
                    assert!(low.transform_point3(-Vec3::Y).distance(bit) < 0.001);
                }
                let saddle = animal::saddle(m);
                assert!(
                    b[0].transform_point3(Vec3::ZERO)
                        .distance(saddle.transform_point3(Vec3::Y * 0.138 * stature))
                        < 0.002
                );
                assert!(
                    b[11]
                        .transform_point3(vec3(-0.022, -0.128, 0.139))
                        .distance(
                            saddle
                                .transform_point3(vec3(-0.47, -0.574, 0.198) * animal::HORSE_SCALE)
                        )
                        < 0.026
                );
            }
        }
    }
}
