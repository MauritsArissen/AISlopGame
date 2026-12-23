//! Character joints use local -Y along a limb. Each wrist follows the
//! chosen action. A two-link inverse-kinematics solve keeps the elbow
//! pointing away from the torso through the entire motion.
use crate::content::Rig;
use glam::{Mat4, Quat, Vec3, vec3};
use std::f32::consts::PI;
pub const JOINTS: usize = 30;

/// Heroic proportions. Bodies, clothes, hair and armour are sculpted in one
/// bind pose. Scaling each bone about its own joint dresses them all alike.
pub struct Build {
    /// Length of a leg against the sculpted one.
    pub leg: f32,
    /// Girth of each part against the sculpted one.
    pub thigh: Vec3,
    pub shin: Vec3,
    pub boot: Vec3,
    pub hips: Vec3,
    pub chest: Vec3,
    pub arm: Vec3,
    pub forearm: Vec3,
    pub hand: f32,
    /// A face taller than it is wide.
    pub head: Vec3,
    /// Space between the collar and the jaw.
    pub neck: f32,
    /// From the breastbone to the ball of the shoulder.
    pub shoulder: f32,
    /// How far a free hand hangs in towards the thigh.
    pub tuck: f32,
}
const STRONG: Build = Build {
    leg: 1.23,
    thigh: vec3(0.93, 1., 0.96),
    shin: vec3(0.85, 1., 0.89),
    boot: vec3(0.95, 1., 0.99),
    hips: vec3(0.93, 1., 0.98),
    chest: vec3(0.94, 1.035, 1.),
    arm: vec3(0.83, 1., 0.88),
    forearm: vec3(0.86, 1., 0.87),
    hand: 1.,
    head: vec3(0.68, 0.71, 0.7),
    neck: 0.004,
    shoulder: 0.235,
    tuck: 0.052,
};
const FINE: Build = Build {
    leg: 1.14,
    thigh: vec3(1.02, 1., 1.03),
    shin: vec3(0.94, 1., 0.96),
    boot: vec3(0.99, 1., 0.99),
    hips: vec3(1.04, 1., 1.05),
    chest: vec3(1., 1., 1.06),
    arm: vec3(0.92, 1., 0.98),
    forearm: vec3(0.93, 1., 0.94),
    hand: 0.94,
    head: vec3(0.695, 0.705, 0.71),
    neck: -0.022,
    shoulder: 0.238,
    tuck: 0.022,
};
const FOE: Build = Build {
    thigh: vec3(1.24, 1., 1.2),
    shin: vec3(1.2, 1., 1.16),
    boot: vec3(1.2, 1., 1.12),
    hips: vec3(1.04, 1., 1.06),
    chest: vec3(1.08, 1., 1.14),
    arm: vec3(1.02, 1., 1.06),
    forearm: vec3(1.18, 1., 1.16),
    hand: 1.16,
    shoulder: 0.33,
    tuck: 0.,
    head: vec3(0.76, 0.78, 0.77),
    ..STRONG
};
/// The people of the towns share both bodies and carry the head closer to
/// the shoulders, above their collars and scarves.
const FOLK: Build = Build {
    neck: 0.001,
    ..STRONG
};
const FOLK_FINE: Build = Build {
    neck: -0.026,
    ..FINE
};
impl Build {
    pub fn of(rig: &Rig, foe: bool) -> &'static Build {
        if foe {
            &FOE
        } else if !rig.job.is_empty() && rig.fine {
            &FOLK_FINE
        } else if !rig.job.is_empty() {
            &FOLK
        } else if rig.fine {
            &FINE
        } else {
            &STRONG
        }
    }
}
pub type Pose = [Mat4; JOINTS];
pub fn tr(x: f32, y: f32, z: f32) -> Mat4 {
    Mat4::from_translation(vec3(x, y, z))
}
pub fn rx(a: f32) -> Mat4 {
    Mat4::from_rotation_x(a)
}
pub fn ry(a: f32) -> Mat4 {
    Mat4::from_rotation_y(a)
}
pub fn rz(a: f32) -> Mat4 {
    Mat4::from_rotation_z(a)
}
pub fn scale(a: f32) -> Mat4 {
    Mat4::from_scale(Vec3::splat(a))
}
pub fn smooth(a: f32, b: f32, x: f32) -> f32 {
    let k = ((x - a) / (b - a)).clamp(0., 1.);
    k * k * (3. - 2. * k)
}
pub(super) fn lerp(a: f32, b: f32, t: f32) -> f32 {
    a + (b - a) * t
}
pub(super) fn frame(start: Vec3, end: Vec3) -> Mat4 {
    let y = (start - end).normalize();
    let guide = if y.x.abs() > 0.985 { Vec3::Z } else { Vec3::X };
    let z = guide.cross(y).normalize();
    let x = y.cross(z);
    Mat4::from_cols(x.extend(0.), y.extend(0.), z.extend(0.), start.extend(1.))
}
// In wrist space the four knuckles follow +Z. This point is inside
// the grasp, where a handle or rein crosses the middle of the fist.
pub(super) fn palm_center(i: usize) -> Vec3 {
    vec3(if i == 0 { 0.036 } else { -0.036 }, -0.076, 0.008)
}
fn work_grasp(activity: super::trades::Activity, i: usize, lower: Mat4) -> Mat4 {
    // Limit deviation of the wrist as the thumb follows the tool.
    // The remaining angle comes from the way the shaft crosses the palm.
    let axis = activity.hand_axis(i);
    let local = lower.transpose().transform_vector3(axis);
    let yaw = local.x.atan2(local.z.max(0.38)) * 0.72;
    let pitch = -local.y.clamp(-1., 1.).asin() * 0.61;
    Mat4 {
        w_axis: Vec3::ZERO.extend(1.),
        ..lower
    } * ry(yaw)
        * rx(pitch)
}
fn reach(shoulder: Vec3, goal: Vec3, side: f32, open: f32) -> (Mat4, Mat4, Vec3) {
    let v = goal - shoulder;
    let axis = v.normalize_or_zero();
    let d = v.length().clamp(0.079, 0.588);
    let (upper, lower) = (0.304, 0.295);
    let along = (d * d + upper * upper - lower * lower) / (2. * d);
    // The elbow moves out to make room for a cross-body grip.
    let pole = vec3(
        side * (0.236 + open * 0.971),
        -0.39 - open * 0.294,
        -0.95 + open * 0.951,
    );
    let outward = (pole - axis * axis.dot(pole)).normalize_or_zero();
    let depth = (upper * upper - along * along).max(0.).sqrt();
    let elbow = shoulder + axis * along + outward * depth;
    let wrist = shoulder + axis * d;
    (frame(shoulder, elbow), frame(elbow, wrist), wrist)
}

#[derive(Default, Clone, Copy)]
pub struct Motion {
    pub t: f32,
    pub phase: f32,
    pub speed: f32,
    pub slow: f32,
    /// 1 while walking backwards.
    pub back: f32,
    /// How far the shoulders turn back to where the hero looks while the
    /// legs run sideways.
    pub twist: f32,
    pub ground: [f32; 2],
    pub hooves: [f32; 4],
    pub span: f32,
    pub pace: f32,
    /// How much longer the leaps of an animal get in a chase.
    pub haste: f32,
    pub windup: f32,
    pub attention: f32,
    pub gaze: f32,
    pub cast: f32,
    pub spell: usize,
    /// The move being made, out of actors/moves.rs. Zero for none.
    pub gesture: usize,
    pub bearing: Option<f32>,
    pub elevation: f32,
    pub jump: f32,
    pub land: f32,
    pub mounted: bool,
    pub fighting: bool,
    /// 0 holds the weapon ready, 1 carries it on the back.
    pub sheathed: f32,
    pub work: Option<super::trades::Activity>,
    pub portrait: bool,
    /// 1 with the muzzle in the grass.
    pub feed: f32,
    /// 1 when a pet sits down or a cow lies in the pasture.
    pub rest: f32,
    /// What a warden of the vault is doing.
    pub act: super::wardens::Act,
}
struct Action {
    unarmed: bool,
    class: usize,
    weight: f32,
    roll: f32,
    ride: f32,
    ready: f32,
    thrust: f32,
    pull: f32,
    air: f32,
    stride: f32,
    travel: f32,
    slot: usize,
    time: f32,
}
struct Hand {
    p: Vec3,
    pitch: f32,
    yaw: f32,
    tilt: f32,
}
impl Action {
    fn hand(&self, rig: &Rig, side: f32) -> Hand {
        let Self {
            unarmed,
            class,
            weight,
            roll,
            ride,
            ready,
            thrust,
            pull,
            air,
            stride,
            travel,
            slot,
            time: t,
        } = *self;
        let job = rig.job.as_str();
        let width = rig.width;
        let lead = side < 0.;
        let near = travel;
        let mut x = side * (0.425 * width + 0.014 * weight);
        let mut y = -0.099 + 0.018 * roll;
        let mut z = 0.072 - 0.035 * roll;
        let (mut pitch, mut yaw, mut tilt) = (0., 0., side * 0.09);
        let gesture = 0.5 + 0.5 * (t * 1.72).sin();
        if !rig.carry.is_empty() && lead {
            // The forearm absorbs the weight of the basket. Loose objects
            // swing a little behind the wrist and stay clear of the boot.
            let swing = (t * 2.12).sin() * 0.021 + stride * travel * 0.095;
            let raised = rig.carry == "lamp";
            return Hand {
                p: vec3(
                    -0.427 - width * 0.056,
                    (if raised { 0.239 } else { -0.006 }) + 0.013 * weight + swing.abs() * 0.146,
                    (if raised { 0.317 } else { 0.107 }) - swing,
                ),
                pitch: -swing * 0.81 + roll * 0.018,
                yaw: -0.035,
                tilt: 0.032 * (1. + travel * stride),
            };
        }
        if job == "courier" || !rig.carry.is_empty() {
            return Hand {
                p: vec3(
                    side * 0.363 * width,
                    -0.113 + 0.009 * weight + 0.034 * side * stride * travel,
                    0.091 + side * 0.234 * stride * travel,
                ),
                pitch: 0.19 * stride * travel * side,
                yaw: 0.,
                tilt: side * 0.071,
            };
        }
        if !job.is_empty() && class != 4 {
            match job {
                "keeper" | "captain" | "ferry" if lead => {
                    // The foot of the staff stands on the ground beside the boot.
                    x = -0.455 * width - 0.045;
                    y = 0.055;
                    z = 0.205;
                    pitch = -0.02;
                    tilt = 0.03;
                }
                "smith" if lead => {
                    // The hammer hangs at the full length of the arm.
                    x = -0.4 * width - 0.03;
                    y = -0.115;
                    z = 0.105;
                    pitch = 1.86 + 0.02 * roll;
                    tilt = 0.06;
                }
                "scholar" => {
                    x = if lead { -0.152 } else { 0.092 };
                    y = if lead {
                        0.235 + 0.012 * (t * 3.4).sin() * gesture
                    } else {
                        0.128
                    };
                    z = if lead {
                        0.352 + 0.009 * (t * 4.3).cos() * gesture
                    } else {
                        0.33
                    };
                    if lead {
                        yaw = 0.26;
                        pitch = 0.15;
                        tilt = 0.639
                    } else {
                        tilt = 0.
                    }
                }
                "vendor" if lead => {
                    x = -0.455 * width - 0.02;
                    y = 0.012 + 0.006 * roll;
                    z = 0.2;
                }
                "herbalist" if lead => {
                    x = -0.2;
                    y = 0.128 + 0.006 * roll;
                    z = 0.27;
                    tilt = -0.16;
                    pitch = 0.1;
                }
                "miller" if lead => {
                    x = -0.262;
                    y = 0.092 + 0.008 * roll;
                    z = 0.248;
                    tilt = 0.12;
                    pitch = -0.2;
                }
                _ => {}
            }
            return Hand {
                p: vec3(x, y + 0.006 * (t * 2.169).sin(), z),
                pitch,
                yaw,
                tilt,
            };
        }
        let mage = matches!(job, "spectre" | "cantor");
        if unarmed {
            x = side * (0.161 * width + 0.212 + 0.009 * roll);
            y = -0.125 + 0.01 * weight - 0.012 * side * weight;
            z = 0.082 + 0.014 * gesture;
            tilt = side * 0.04;
        } else if lead {
            x = -0.521 * width - 0.019 * roll;
            y = 0.079 + 0.013 * (t * 2.169).sin();
            z = 0.251 + 0.012 * weight;
            tilt = 0.126 + 0.026 * weight;
            pitch = -0.057 + 0.026 * roll;
            match class {
                1 => {
                    x -= 0.032;
                    y += 0.039;
                    z += 0.05;
                    tilt = 0.097
                }
                2 => {
                    z += 0.087;
                    pitch = 0.047;
                    tilt = 0.142
                }
                3 => {
                    x = -0.479;
                    y = 0.032;
                    z = 0.261;
                    pitch = 0.094;
                    tilt = -0.245;
                    yaw = -0.62
                }
                4 if mage => y += 0.157,
                _ => {}
            }
        } else {
            match class {
                0 => {
                    x = 0.407 * width;
                    y = 0.016;
                    z = 0.251;
                    tilt = -0.084;
                    yaw = 0.217
                }
                1 => {
                    x = 0.359;
                    y = 0.081 + 0.014 * weight;
                    z = 0.291;
                    tilt = -0.158;
                    pitch = 0.034
                }
                2 => {
                    x = 0.396;
                    y = -0.043 + 0.015 * weight;
                    z = 0.181
                }
                3 => {
                    x = 0.424;
                    y = -0.04;
                    z = 0.142;
                    tilt = 0.346
                }
                _ => {}
            }
        }
        if ride > 0. {
            return Hand {
                p: vec3(side * 0.149, 0.071, 0.407),
                pitch: 0.21,
                yaw: 0.,
                tilt: -side * 0.09,
            };
        }
        let drive = side * stride;
        if unarmed {
            // Elbows stay bent and close. The hand rises in front of the
            // chest on the way forward and passes the hip on the way back.
            x = lerp(x, side * (0.272 * width + 0.043 - 0.055 * drive), travel);
            y = lerp(y, -0.006 + 0.124 * drive + 0.03 * drive * drive, travel);
            z = lerp(z, 0.156 + 0.292 * drive, travel);
        } else {
            z += drive * if lead { 0.146 } else { 0.205 } * travel;
        }
        y += 0.099 * near + 0.05 * air + 0.06 * ready;
        x += side * (0.058 * air + 0.009 * travel);
        pitch += near * if lead { 0.43 } else { 0.19 } + 0.169 * travel * stride;
        if unarmed {
            let strength = if lead { thrust } else { thrust * 0.62 };
            x = lerp(x, side * 0.183, strength);
            y += (0.17 + 0.09 * side) * ready + 0.31 * strength + 0.22 * pull;
            z += 0.18 * ready + 0.44 * strength;
            yaw = side * (0.28 * ready + 0.5 * strength);
            pitch += strength * 1.14;
        } else if class == 5 {
            // Alternating leads. The free knife guards the ribs until the
            // finisher brings both wrists into the centre.
            let drive = if lead || matches!(slot, 1 | 5 | 9) {
                thrust
            } else {
                pull * 0.68
            };
            x = side * (0.432 * width - 0.09 * drive);
            y = 0.052 + ready * 0.117 + 0.211 * drive + 0.047 * pull;
            z = 0.253 + 0.339 * drive + side * 0.052 * stride * travel;
            // The elbow follows the point forward. Keep an oblique cutting
            // angle so the hilt cannot fold the hand back into the forearm.
            pitch = 0.612 + 0.338 * drive;
            tilt = -side * (0.30 + 0.54 * pull);
            yaw = -side * 0.21;
        } else if class == 7 {
            if lead {
                let raise = matches!(slot, 1 | 3..=5 | 8);
                x = -0.48 * width - 0.05 * pull;
                y = 0.096 + 0.379 * pull + if raise { 0.51 } else { 0.088 } * thrust;
                z = 0.265 + 0.213 * thrust + 0.065 * pull;
                pitch = 0.122 - 0.655 * pull + if raise { -0.21 } else { 1.465 } * thrust;
                tilt = 0.233 + 0.318 * pull;
            } else {
                x = 0.358 + 0.068 * pull;
                y = 0.037 + 0.12 * pull + 0.18 * thrust;
                z = 0.251 + 0.22 * pull;
            }
        } else if class == 3 {
            if lead {
                x = -0.462 * width - 0.029 * travel;
                y += 0.053;
                z += 0.069;
            } else if matches!(slot, 3 | 8) {
                x -= 0.207 * thrust;
                y += 0.51 * thrust;
                z += 0.193 * thrust;
            }
        } else if class == 0 || class == 4 && !mage {
            let block = matches!(slot, 1 | 8);
            let banner = matches!(slot, 3..=6);
            if lead {
                if block {
                    y += 0.12 * thrust;
                    z -= 0.098 * thrust;
                    tilt += 0.298 * thrust;
                } else if banner {
                    y += 0.647 * thrust;
                    z += 0.168 * thrust;
                    tilt += 0.326 * pull;
                    pitch -= 0.29 * thrust;
                } else {
                    // Withdraw the butt outside the elbow before driving
                    // the point forward along the line of the shoulder.
                    x -= 0.059 * pull + 0.082 * thrust;
                    y += 0.159 * pull + 0.198 * thrust;
                    z -= 0.108 * pull;
                    z += 0.215 * thrust;
                    pitch = lerp(pitch + 0.39 * ready + 0.677 * pull, 1.426, thrust);
                    yaw -= 0.358 * thrust;
                    tilt += 0.232 * pull;
                }
            } else {
                x -= if block { 0.193 } else { 0.036 } * thrust;
                y += 0.104 * ready + if block { 0.295 } else { 0.114 } * thrust;
                z += 0.086 * ready + if block { 0.228 } else { 0.064 } * thrust;
                yaw = lerp(
                    yaw - 0.306 * ready,
                    if block { -0.479 } else { -0.246 },
                    thrust,
                );
            }
        } else if class == 2 || class == 6 {
            let bloom = matches!(slot, 1 | 4 | 5 | 7 | 8);
            if lead {
                x += 0.101 * pull - 0.045 * thrust;
                y += 0.194 * pull + if bloom { 0.589 } else { 0.236 } * thrust;
                z += 0.157 * thrust;
                tilt += 0.636 * pull - if bloom { 0.07 } else { 0.193 } * thrust;
                pitch += if bloom { -0.162 } else { 0.963 } * thrust - 0.276 * pull;
            } else {
                x -= 0.165 * thrust;
                y += 0.17 * pull + if bloom { 0.411 } else { 0.273 } * thrust;
                z += 0.339 * thrust;
                pitch -= 0.683 * thrust;
                yaw += 0.621 * thrust;
            }
        } else if lead {
            let circle = matches!(slot, 2 | 4..=6 | 8 | 9);
            x += 0.049 * pull + 0.106 * thrust;
            y += 0.29 * pull + if circle { 0.567 } else { 0.263 } * thrust;
            z += 0.246 * thrust + 0.035 * pull;
            tilt += 0.387 * pull + 0.092 * thrust;
            pitch += if circle { -0.139 } else { 1.043 } * thrust - 0.428 * pull;
            yaw -= 0.236 * thrust;
        } else {
            x -= 0.136 * pull + 0.087 * thrust;
            y += 0.236 * pull + 0.14 * thrust + 0.067 * ready;
            z += 0.145 * thrust;
            tilt -= 0.268 * thrust;
            pitch -= 0.47 * pull + 0.197 * thrust;
        }
        Hand {
            p: vec3(x, y, z),
            pitch,
            yaw,
            tilt,
        }
    }
}

pub fn stance(model: &Rig, class: usize, m: Motion, unarmed: bool) -> Pose {
    let Motion {
        t,
        phase,
        speed,
        cast,
        jump,
        mounted,
        fighting,
        portrait,
        ..
    } = m;
    let job = model.job.as_str();
    let build = Build::of(model, class == 4);
    let caster = matches!(job, "spectre" | "cantor");
    let mut b = [Mat4::IDENTITY; JOINTS];
    let stride = (phase + 0.89).cos();
    let breath = (t * 2.169).sin();
    let idle = (t * 0.926).sin() * (1. - 0.65 * speed);
    let wave = stride * speed * if mounted { 0.17 } else { 1. - 0.42 * m.slow };
    let locomotion = speed * (1. - 0.61 * m.slow);
    let air = smooth(0., 0.22, jump) * (1. - smooth(0.48, 0.75, jump));
    let landing = (m.land * PI).sin();
    let progress = if cast > 0. { 1. - cast } else { 0. };
    let leisure = super::leisure::Leisure::of(model, m, unarmed && class != 4);
    let calm = leisure.share;
    let hip = leisure.weight * calm;
    let weight = (t * 0.86).sin() * (1. - calm);
    let roll = (t * 1.51).sin();
    let act = super::moves::frame(&m);
    let share = act.as_ref().map_or(0., |f| f.share);
    let archery = super::combat::Archery::new(m);
    let shooting = class == 3 && job.is_empty() && !unarmed && !mounted && m.work.is_none();
    let aim = if shooting {
        archery.raise
    } else {
        super::combat::ease(0.01, 0.29, 0.749, 0.998, progress)
    };
    let free = f32::from(act.is_none());
    let aim = aim * free;
    let release = super::combat::release(class, m.spell);
    let pull = super::combat::ease(0., 0.17, 0.196, release, progress)
        * if shooting { 1. - aim } else { 1. }
        * free;
    let thrust = super::combat::ease(0.171, release, 0.513, 0.98, progress) * free;
    let ready = if fighting { 0.76 } else { 0. };
    let ride = mounted as u8 as f32;
    let travel = if mounted {
        0.
    } else {
        speed * (1. - 0.84 * air)
    };
    let work = m.work.map(|task| task.lean()).unwrap_or_default();
    let job_turn = m.work.map(|task| task.turn()).unwrap_or_default();
    let gaze = m.gaze;
    let notice = m.attention;
    let look = if portrait || !model.carry.is_empty() {
        0.
    } else {
        match job {
            "scholar" if model.stand == "read" => 0.29,
            "herbalist" => 0.05,
            _ => 0.,
        }
    };
    let look = lerp(look, 0.041 + 0.026 * (t * 2.35).sin(), notice);
    let bob = -0.084 * m.windup + 0.004 * breath
        - 0.085 * landing
        - 0.024 * ready
        - 0.061 * pull
        - if class == 0 { 0.035 * thrust } else { 0. }
        - 0.074 * work
        - m.work.map(|task| task.crouch()).unwrap_or_default()
        + if caster {
            0.139 + 0.041 * (t * 2.9).sin()
        } else {
            0.
        };
    // The pelvis rides out over the standing leg and drops on the other side.
    let hips = super::stride::pelvis(m, model, build, weight, bob)
        * tr(0.047 * hip, 0.002 * calm, -0.006 * calm);
    // A blow carries the pelvis along. On the run the legs see to that.
    let hips = act.as_ref().map_or(hips, |f| {
        let still = 1. - 0.7 * travel;
        hips * tr(0., -f.crouch * share * still, f.push * share * still)
    });
    let yaw = if mounted {
        0.
    } else if !job.is_empty() {
        0.02
    } else if class == 3 {
        0.18
    } else if class == 0 {
        0.146
    } else {
        -0.067
    };
    // On the move the chest squares up with the way ahead.
    let yaw = yaw * (1. - 0.85 * travel) * (1. - share);
    let turn = match class {
        _ if act.is_some() => act.as_ref().map_or(0., |f| f.turn) * share,
        3 if shooting => 0.88 * aim - 0.084 * archery.recoil,
        0 if matches!(m.spell, 1 | 8) => -0.314 * thrust + 0.14 * pull,
        7 => 0.516 * thrust - 0.476 * pull,
        5 => 0.437 * thrust - 0.318 * pull,
        2 | 6 => -0.255 * pull + 0.451 * thrust,
        0 => 0.349 * thrust - 0.3 * pull,
        _ => 0.283 * thrust - 0.248 * pull,
    };
    b[0] = hips
        * ry(-0.074 * wave - 0.083 * idle + yaw * 0.61 + turn * 0.35 + job_turn * 0.44)
        * ry(-0.09 * hip)
        * rz(0.017 * wave + 0.026 * weight * (1. - speed) + 0.078 * hip)
        * Mat4::from_scale(build.hips);
    b[1] = hips
        * ry(0.068 * wave + 0.049 * idle + yaw + turn + 0.27 * gaze + job_turn + 0.5 * m.twist)
        * rx(0.204 * travel * (1. - 0.68 * m.slow) * (1. - 1.35 * m.back)
            + 0.016 * breath
            + 0.044 * ready
            + 0.421 * work
            + 0.107 * air
            + 0.12 * landing
            + 0.088 * thrust
            + act.as_ref().map_or(0., |f| f.lean) * share
            + 0.08 * look
            - 0.036 * calm)
        * rz(
            -0.008 * wave - 0.025 * weight * (1. - speed) + 0.047 * pull - 0.046 * hip
                + act.as_ref().map_or(0., |f| f.side) * share,
        );
    b[2] = b[1]
        * tr(0., 0.594 + build.neck + 0.006 * breath, 0.021)
        * ry(-0.068 * wave
            + 0.075 * (t * 0.718).sin()
            + if job.is_empty() || class == 4 {
                0.
            } else {
                0.21 * ((t * 0.42).sin() * 3.).tanh() * (1. - notice) + 0.73 * gaze
            }
            - job_turn * 0.627
            - turn * 0.87
            - yaw * 0.84
            + 0.42 * m.twist
            + 0.05 * hip)
        * rx(-0.142 * travel * (1. - 0.68 * m.slow)
            + 0.024 * idle
            + 0.157 * work
            + 0.07 * air
            + look
            + 0.045 * thrust
            + 0.022 * calm
            - (m.elevation + 0.182) * aim)
        * rz(0.027 * roll * (1. - 0.6 * calm) + (0.035 + 0.045 * leisure.nod) * hip)
        * Mat4::from_scale(build.head);
    let action = Action {
        unarmed,
        class,
        weight,
        roll,
        ride,
        ready,
        thrust,
        pull,
        air,
        stride,
        travel,
        slot: m.spell,
        time: t,
    };
    for i in 0..2 {
        let side = i as f32 * 2. - 1.;
        let arm = 3 + i * 3;

        let mut hand = action.hand(model, side);
        if let Some(activity) = m.work {
            hand.p = activity.wrist(i);
            hand.yaw = 0.;
            hand.pitch = 0.;
            hand.tilt = 0.;
        }
        if class == 4 && m.windup > 0. {
            let at = if i == 0 {
                vec3(-0.49, 0.706, 0.068)
            } else {
                vec3(0.369, 0.254, 0.48)
            };
            hand.p = hand.p.lerp(at, m.windup);
            hand.pitch -= 0.74 * m.windup;
            hand.tilt += 0.18 * side * m.windup;
        }
        // A relaxed hand passes close to the thigh on a walk. Keep the
        // more bent elbow for a sprint and hold the weapon upright.
        if !mounted && m.work.is_none() && m.slow > 0. && model.carry.is_empty() {
            let ease = m.slow * travel * (1. - aim);
            if unarmed || i == 1 && job.is_empty() && class > 1 && class != 5 {
                hand.p = hand.p.lerp(
                    vec3(
                        side * (0.061 * model.width + 0.333),
                        -0.121 + 0.031 * stride * side,
                        0.065 + side * 0.268 * stride,
                    ),
                    ease,
                );
                hand.pitch = lerp(hand.pitch, 0.21 * stride * side, ease);
            } else {
                hand.p.y -= ease * 0.062;
                hand.pitch -= ease * 0.226;
            }
        }
        // Reach over the shoulder to draw or put away.
        let over = (m.sheathed * PI).sin();
        if over > 0.01 && m.work.is_none() && !mounted && (i == 0 || matches!(class, 0 | 1 | 5)) {
            let at = vec3(side * 0.236, 0.561, -0.047);
            hand.p = hand.p.lerp(at, over * over);
        }
        // An empty hand hangs beside the thigh and swings out for a fight.
        let empty = unarmed || i == 1 && class != 0 && class != 5 && job.is_empty();
        if empty && !mounted && m.work.is_none() && model.carry.is_empty() {
            hand.p.x -= side * build.tuck * (1. - 0.6 * ready) * (1. - thrust) * (1. - pull);
        }
        // A hand without a tool finds a place of its own.
        let rest =
            (calm > 0. && !leisure.busy(model, i)).then(|| leisure.hand(model, build, side, m));
        if let Some(rest) = &rest {
            hand.p = hand.p.lerp(rest.wrist, calm);
        }
        let mut handle = ry(hand.yaw) * rz(hand.tilt) * rx(hand.pitch);
        let mut bow_grip = if shooting {
            archery.hands(i, b[1].inverse() * hips, &mut hand.p, &mut handle)
        } else {
            None
        };
        if let Some(f) = &act {
            // Moves are written in the space of the hips. Unwind the ribs so
            // the point still goes where the hero looks.
            let torso = b[1].inverse() * hips;
            hand.p = hand.p.lerp(torso.transform_point3(f.hands[i]), share);
            if f.blades[i] != Vec3::ZERO {
                let along = torso.transform_vector3(f.blades[i]).normalize_or(Vec3::Y);
                let held = Quat::from_rotation_arc(Vec3::Y, along);
                let held = if shooting {
                    held * Quat::from_mat4(&handle)
                } else {
                    held
                };
                handle = Mat4::from_quat(Quat::from_mat4(&handle).slerp(held, share));
                hand.yaw *= 1. - share;
                if shooting && i == 0 {
                    bow_grip = Some(handle * ry(1.43) * rx(-PI * 0.5));
                }
            }
        }
        let shaft = if !model.carry.is_empty() {
            i == 0
        } else if class == 4 {
            i == 0
        } else if job.is_empty() {
            !unarmed && (i == 0 || class <= 1 || class == 5)
        } else {
            i == 0 && leisure.busy(model, i) && job != "vendor"
        };
        let contact = if mounted {
            b[1].inverse()
                .transform_point3(super::animal::hold(m, side))
        } else {
            hand.p + vec3(0., -0.069, 0.029)
        };
        let mut grasp = if bow_grip.is_some() {
            bow_grip
        } else if m.work.is_some() {
            Some(rx(-1.039))
        } else if mounted {
            Some(ry(-side * 0.273) * rx(-1.175))
        } else if shaft {
            // Roll the grip around the shaft without bending the wrist
            // through the bow's whole aiming turn.
            Some(handle * ry(-0.493 * hand.yaw) * rx(-PI * 0.5))
        } else {
            None
        };
        if let Some(aligned) = grasp {
            // Pose the elbow relative to the wrist. The authored track
            // denotes the centre of the item in the closed hand.
            let offset = if m.work.is_some() {
                vec3(0., -0.069, 0.029)
            } else {
                vec3(0., -0.067, 0.044)
            };
            hand.p = (if mounted { contact } else { hand.p + offset })
                - aligned.transform_vector3(palm_center(i));
        }
        // The shoulder blade follows a forward reach and lifts when the
        // hand passes shoulder height. The wrist follows through the swing.
        let reach_forward = smooth(0.135, 0.63, hand.p.z);
        let rise = smooth(0.273, 0.815, hand.p.y);
        let shoulder = vec3(
            side * (build.shoulder * model.width - 0.021 * reach_forward),
            0.412 + 0.006 * breath + 0.046 * rise + 0.011 * side * wave - 0.009 * weight * side,
            0.048 * reach_forward + side * 0.024 * wave,
        );
        // Leave room for the wrist between the palm and biceps when
        // drawing the fist back for a strike.
        if m.work.is_none() && !mounted {
            let from = hand.p - shoulder;
            let enough = if unarmed || i == 1 && job.is_empty() {
                0.361
            } else {
                0.327
            };
            let extend = (enough - from.length()).max(0.);
            let guide = (from + vec3(side * 0.042, -0.073, 0.091)).normalize_or_zero();
            hand.p += guide * extend;
        }
        let spread = if mounted || unarmed && m.work.is_none() {
            0.
        } else {
            (1. - smooth(0.097, 0.367, side * hand.p.x)).max(if m.work.is_some() {
                0.483
            } else {
                0.
            })
        };
        let spread = rest.as_ref().map_or(spread, |r| lerp(spread, r.open, calm));
        let (mut upper, mut lower, mut wrist) = reach(shoulder, hand.p, side, spread);
        if let Some(activity) = m.work {
            // The centre of the tool stays fixed even for a precision
            // grip. Solve back from there to the wrist and elbow.
            for _ in 0..3 {
                let rotation = work_grasp(activity, i, lower);
                let goal = contact - rotation.transform_vector3(palm_center(i));
                (upper, lower, wrist) = reach(shoulder, goal, side, spread);
                grasp = Some(rotation);
            }
        }
        if mounted {
            for _ in 0..4 {
                let rotation = Mat4::from_quat(lower.to_scale_rotation_translation().1)
                    * ry(-0.233 * side)
                    * rx(0.162);
                let goal = contact - rotation.transform_vector3(palm_center(i));
                (upper, lower, wrist) = reach(shoulder, goal, side, spread);
                grasp = Some(rotation);
            }
        }
        b[arm] = b[1] * upper * Mat4::from_scale(build.arm);
        b[arm + 1] = b[1] * lower * Mat4::from_scale(build.forearm);
        let resting = (unarmed
            || class != 0 && i == 1 && job.is_empty()
            || rest.is_some()
            || job == "courier"
            || !model.carry.is_empty() && i == 1)
            && !mounted
            && m.work.is_none();
        let palm = if let Some(grasp) = grasp {
            Mat4::from_translation(wrist) * grasp
        } else if resting {
            let swing = (phase + 0.58).cos() * travel * side;
            let swivel = ry(side * (0.139 - 0.184 * ready))
                * rz(hand.tilt * 0.35)
                * rx(0.13 + 0.117 * swing);
            let aligned = lower * tr(0., -0.295, 0.) * swivel;
            let (_, rotation, _) = aligned.to_scale_rotation_translation();
            let neutral =
                glam::Quat::from_rotation_y(side * 0.374) * glam::Quat::from_rotation_x(-0.122);
            let mut turn = neutral.slerp(rotation, 0.49 + 0.43 * travel);
            if let Some(rest) = &rest {
                let (_, along, _) = lower.to_scale_rotation_translation();
                let (_, own, _) = rest.palm.to_scale_rotation_translation();
                turn = turn.slerp(along * own, calm);
            }
            Mat4::from_translation(wrist) * Mat4::from_quat(turn)
        } else {
            let turn = hand.yaw.clamp(-0.7, 0.7) * 0.46;
            Mat4::from_translation(wrist)
                * ry(turn)
                * rz(hand.tilt * 0.45)
                * rx(-0.11 + 0.33 * hand.pitch)
        };
        // A larger fist grows around whatever it holds.
        let center = palm_center(i);
        b[arm + 2] = b[1]
            * palm
            * Mat4::from_translation(center)
            * scale(build.hand)
            * Mat4::from_translation(-center);
        // Two flexion joints close the fingers progressively. A caster
        // opens the free hand on release and the rider holds the reins.
        let curl = if mounted || m.work.is_some() {
            0.98
        } else if shooting && i == 1 {
            0.39 + 0.56 * archery.raise - 0.78 * archery.recoil
        } else if shaft {
            1.
        } else if i == 1 && !unarmed && class != 0 && job.is_empty() {
            0.479 + 0.162 * travel - 0.387 * thrust.max(share)
        } else if let Some(rest) = &rest {
            rest.curl
        } else if resting {
            0.36 + 0.061 * roll + 0.331 * travel + 0.302 * ready
        } else if i == 1 && class != 0 {
            0.52 - 0.42 * thrust
        } else {
            1.
        };
        b[24 + i] = b[arm + 2]
            * tr(side * 0.017, -0.096, 0.)
            * rz(-side * curl * 0.81)
            * tr(-side * 0.017, 0.096, 0.);
        b[26 + i] = b[24 + i]
            * tr(side * 0.017, -0.133, 0.)
            * rz(-side * curl * 1.23)
            * tr(-side * 0.017, 0.133, 0.);
        b[28 + i] = b[arm + 2]
            * tr(-side * 0.046, -0.032, 0.056)
            * rz(-side * 0.09 * curl)
            * rx(0.536 * curl)
            * tr(side * 0.046, 0.032, -0.056);
        let grip = palm.transform_point3(palm_center(i));
        b[20 + i] = b[1] * Mat4::from_translation(grip) * handle;
        super::stride::Leg {
            travel,
            air,
            ready,
            landing,
            caster,
            step: act.as_ref().map_or(0., |f| f.step) * share,
            ease: {
                let (p, heel, toes) = leisure.foot(side, model.fine);
                (p, heel, toes, calm)
            },
        }
        .solve(&mut b, model, build, m, i);
    }
    // Keep the yoke against the shoulders while the hem trails behind.
    b[23] = b[1] * tr(0., 0.483, -0.099) * rx(0.027);
    b[15] = b[23]
        * tr(0., -0.404, -0.203)
        * rx(0.115
            + 0.322 * locomotion
            + 0.035 * (t * 2.).sin()
            + 0.061 * wave
            + ride * (0.984 - 0.241 * locomotion)
            + 0.127 * air
            - 0.317 * work)
        * ry(-0.096 * wave)
        * tr(0., 0.404, 0.203);
    b[16] = b[0] * rx(-0.025 - 0.39 * wave.abs() - ride * 0.96 - 0.139 * air) * rz(0.117 * wave);
    let blink = if portrait {
        1.
    } else {
        1. - 0.965
            * (1.
                - smooth(
                    0.011,
                    0.096,
                    ((t + 0.2 * (t * 0.61).sin()) % 4.761 - 3.49).abs(),
                ))
    };
    b[17] = b[2] * tr(0., 0.226, 0.) * Mat4::from_scale(vec3(1., blink, 1.)) * tr(0., -0.226, 0.);
    b[18] = b[2] * tr(0., 0.002 * roll + 0.004 * thrust, 0.);
    b[19] = b[2]
        * tr(0., 0.302, -0.194)
        * rx(0.04 * idle + 0.211 * travel + 0.09 * wave)
        * rz(0.043 * (t * 2.).sin() + 0.116 * wave)
        * tr(0., -0.302, 0.194);
    if shooting {
        archery.string(&mut b);
    }
    // Every joint that hangs from the ribs is placed. Fill the chest last.
    b[1] *= Mat4::from_scale(build.chest);
    if let Some(f) = act.filter(|f| f.spin != 0. || f.flip != 0. || f.hop > 0.) {
        let heart = 1.12 * model.stature;
        let whole = tr(0., f.hop * model.stature, 0.)
            * ry(f.spin)
            * tr(0., heart, 0.)
            * rx(f.flip)
            * tr(0., -heart, 0.);
        for joint in &mut b {
            *joint = whole * *joint;
        }
    }
    b
}
