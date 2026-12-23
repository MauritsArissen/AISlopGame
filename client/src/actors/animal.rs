//! Suspended gallop and diagonal trot. The elbow, carpus and pastern
//! fold separately. A fixed ankle track leaves the rider free to follow
//! the saddle through the contact, push-off, suspension and landing.
use super::{limb, pose::*};
use glam::{Mat4, Vec3, vec3};
use std::f32::consts::{PI, TAU};

pub const HORSE_SCALE: f32 = 1.148;
pub const RIDE_STRIDE: f32 = 4.23;
pub const TROT_STRIDE: f32 = 2.18;
/// The sculpture was modelled with a foal's proportions. A grown horse has a
/// finer head and stands higher on the leg than its rest shape.
const SKULL: Vec3 = vec3(0.71, 0.74, 0.79);
const LEG: f32 = 1.13;
/// From the hip to the pastern when the horse stands square.
const DROP: f32 = 0.871 * LEG;

fn back(m: Motion) -> Mat4 {
    let bob = 0.044 * (m.phase - 0.91).sin() * (1. - m.slow)
        - 0.023 * (2. * m.phase - 1.42).cos() * m.slow;
    let slope = (m.hooves[2] + m.hooves[3] - m.hooves[0] - m.hooves[1]) * 0.47;
    let leap = smooth(0., 0.19, m.jump) * (1. - smooth(0.47, 0.75, m.jump));
    let spring = 0.046 * (m.land * PI).sin();
    tr(0., 0.098 + DROP + (bob - 0.031) * m.speed - spring, 0.)
        * rx(slope
            + 0.013 * (m.t * 2.).sin()
            + m.speed * 0.064 * m.phase.cos()
            + leap * (m.jump - 0.37) * 0.63)
        * rz(0.018 * m.speed * m.phase.sin())
}
pub fn saddle(m: Motion) -> Mat4 {
    scale(HORSE_SCALE) * back(m) * tr(0., 0.382, -0.082) * scale(1. / HORSE_SCALE)
}

/// Follow the pommel with a small delayed rise from the elbow. Keeping
/// the target in saddle space leaves room for the neck and crest when the
/// rider turns or leans during the gallop.
pub fn hold(m: Motion, side: f32) -> Vec3 {
    let bounce = 0.024 * m.speed * (m.phase - 0.779).sin();
    let give = 0.023 * m.speed * (m.phase - 1.144).sin();
    let jump = smooth(0., 0.19, m.jump) * (1. - smooth(0.47, 0.75, m.jump));
    let local = vec3(
        side * 0.193,
        0.557 + bounce + 0.049 * jump,
        0.191 + give + 0.042 * jump,
    );
    back(m).transform_point3(local) * HORSE_SCALE
}
pub fn reins(mount: &mut Pose, rider: &Pose) {
    for i in 0..2 {
        let s = i as f32 * 2. - 1.;
        let grip = rider[5 + i * 3].transform_point3(palm_center(i)) / HORSE_SCALE;
        let bend = mount[0].transform_point3(vec3(0.365 * s, 0.317, 0.502));
        let bit = mount[1].transform_point3(vec3(0.157 * s, -0.127, 0.426));
        for (j, (from, to)) in [(grip, bend), (bend, bit)].into_iter().enumerate() {
            mount[20 + i * 2 + j] =
                frame(from, to) * Mat4::from_scale(vec3(1., from.distance(to), 1.));
        }
    }
}

// The planted part moves back by exactly the distance travelled. The return
// follows a cubic with matching take-off and landing velocities.
fn contact(trot: f32) -> f32 {
    0.174 + 0.142 * trot
}
fn track(phase: f32, trot: f32) -> (f32, f32, f32) {
    let planted = contact(trot);
    let stride = (RIDE_STRIDE + (TROT_STRIDE - RIDE_STRIDE) * trot) / HORSE_SCALE;
    let t = (phase / TAU).rem_euclid(1.);
    let start = stride * planted * 0.5;
    if t < planted {
        return (start - t * stride, 0., 0.);
    }
    let u = (t - planted) / (1. - planted);
    let sweep = u * (1. - u);
    let lift = (PI * u).sin().max(0.).powf(1.47);
    // Keep the approach low, give the trailing hoof time to clear its
    // print, then stretch the trailing limbs into the next landing.
    let kick = stride * sweep * (1. - 2. * u) * (1. - planted) / (1. + 22. * sweep);
    let along = start * (2. * smooth(0., 1., u) - 1.) - kick;
    let pitch = lift * (1. - u * 1.35);
    (
        along,
        lift * (0.262 - 0.123 * trot),
        pitch * (1. - 0.3 * trot),
    )
}

fn step(b: &mut Pose, m: Motion, i: usize) {
    let leg = 2 + i * 2;
    let rear = i >= 2;
    let hip = vec3(
        if i % 2 == 1 { 0.164 } else { -0.164 },
        -0.004,
        if rear { -0.511 } else { 0.416 },
    );
    let elbow = vec3(0., -0.302, if rear { 0.098 } else { -0.065 });
    let knee = vec3(0., -0.274, if rear { -0.219 } else { 0.107 });
    let ankle = vec3(0., -0.295, if rear { 0.074 } else { -0.054 });
    let trot = m.slow;
    let run = [0.199, 0.038, 0.689, 0.54][i];
    let walk = [0.25, -0.25, 0.75, 0.25][i];
    let offset = run + (walk - run) * trot;
    let (fore, lift, pitch) = track(m.phase + offset * TAU, trot);
    let spring = smooth(0., 0.18, m.jump) * (1. - smooth(0.47, 0.75, m.jump));
    let origin = b[0].transform_point3(hip);
    let reach = (1. - spring) * m.speed;
    let floor = m.hooves[i] * (1. - spring);
    let y = 0.088 + floor + lift * reach + spring * if rear { 0.167 } else { 0.296 };
    let z = hip.z
        + elbow.z
        + knee.z
        + ankle.z
        + fore * reach
        + spring * if rear { -0.239 } else { 0.184 };
    let goal = vec3(hip.x, y, z);
    let [elbow, knee, ankle] = [elbow, knee, ankle].map(|bone| bone * LEG);
    let follow = goal.z - origin.z - elbow.z - knee.z - ankle.z;
    let compression = (y - origin.y + DROP).max(0.);
    let swing = if rear { 0.259 } else { 0.313 };
    let curl = if rear { 1. } else { -1. };
    let bend = vec3(
        0.,
        compression * (if rear { 0.307 } else { 0.393 }),
        swing * follow + curl * compression * 0.151,
    );
    let root = origin + elbow + bend;
    b[leg] = limb::span(origin, elbow / LEG, root - origin);
    let pole = if rear { Vec3::NEG_Z } else { Vec3::Z };
    let [mid, cannon] = limb::solve(
        knee,
        ankle,
        root,
        goal,
        pole,
        if rear { 0.507 } else { 0.584 },
    );
    b[24 + i] = mid * limb::longer(knee.normalize(), LEG);
    b[leg + 1] = cannon * limb::longer(ankle.normalize(), LEG);
    b[16 + i] = Mat4::from_translation(goal)
        * rx(pitch * reach + spring * if rear { 0.384 } else { 0.583 });
}
pub fn gait(m: Motion) -> Pose {
    horse(m, None)
}

/// The bell interrupts a mouthful. Each animal looks up after its own
/// delay, then noses along the grass. The four stance targets stay fixed.
pub fn graze(time: f32, hour: f32, second: bool) -> Pose {
    let (offset, cycle, delay, side) = if second {
        (7.18, 12.69, 0.73, 1.)
    } else {
        (1.37, 17.45, 0.19, -1.)
    };
    let t = time + offset;
    let elapsed = hour - delay;
    let startled = smooth(0., 0.89, elapsed) * (1. - smooth(2.94, 5.13, elapsed));
    let bite = (t + 0.48 * (t * 0.78).sin()).rem_euclid(cycle);
    let down = smooth(1.43, 3.94, bite) * (1. - smooth(cycle - 3.02, cycle - 1.17, bite));
    let mouthful = 0.978 + 0.014 * (4.39 * t).sin() + 0.008 * (t * 8.).cos();
    let dip = (0.069 + down * (mouthful - 0.069)) * (1. - startled);
    let turn = side * (0.24 * startled + 0.103 * (t * 0.92).sin()) + 0.052 * (t * 1.91).cos();
    horse(
        Motion {
            t,
            ..Default::default()
        },
        Some((dip, turn)),
    )
}

fn horse(m: Motion, feeding: Option<(f32, f32)>) -> Pose {
    let Motion {
        t, phase, speed, ..
    } = m;
    let idle = if m.portrait { 0.29 } else { 1. - speed * 0.57 };
    let mut b = [Mat4::IDENTITY; JOINTS];
    b[0] = back(m);
    let yaw = 0.041 * (t * 1.6).sin() * idle;
    b[1] = b[0]
        * tr(0., 0.761, 0.808)
        * ry(yaw)
        * rz(0.064 * (t * 1.18).sin() * idle)
        * rx(0.69 + 0.045 * (t * 2.7).sin() * idle + speed * 0.062 * (phase * 2.).sin());
    if let Some((dip, turn)) = feeding {
        // With the reins off, frames 20 and 21 bend the continuous crest.
        // Lean from the withers, flex the poll and counter-rotate the nose.
        b[20] = b[0]
            * tr(0., 0.135 - 0.165 * dip, 0.48 + 0.137 * dip)
            * ry(turn)
            * rx(1.65 * dip)
            * tr(0., -0.135, -0.48);
        b[21] =
            b[20] * tr(0., 0.514, 0.625 + 0.037 * dip) * rx(0.36 * dip) * tr(0., -0.514, -0.625);
        b[1] = b[21]
            * tr(0., 0.761, 0.808)
            * rx(0.69 - 1.38 * dip + 0.027 * (t * 2.67).sin())
            * rz(turn * 0.23);
    }
    b[1] *= Mat4::from_scale(SKULL);
    for i in 0..4 {
        step(&mut b, m, i);
    }
    // A quick pinna twitch is independent on each side. The poll
    // guides the cheeks while the lower lip moves about the jaw.
    for i in 0..2 {
        let side = i as f32 * 2. - 1.;
        let twitch = ((t * 1.376 + side * 1.12).sin().max(0.)).powi(19);
        b[12 + i] = b[1]
            * tr(side * 0.111, 0.217, -0.046)
            * rz(-side * (0.14 * twitch + 0.12 * speed))
            * rx(-0.31 * twitch - 0.18 * speed)
            * tr(-side * 0.111, -0.217, 0.046);
    }
    let jaw = if let Some((dip, _)) = feeding {
        (0.019 + 0.027 * dip) * (1. + (t * 7.24 + 0.58 * t.sin()).sin())
    } else {
        0.026 * ((t * 2.181).sin() + 0.55 * (t * 3.73).sin() + 1.55) * (1. - speed)
    };
    b[11] = b[1] * tr(0., -0.064, 0.037) * rx(jaw) * tr(0., 0.064, -0.037);
    let cycle = (t + 0.187 * (t * 1.54).sin()).rem_euclid(5.347);
    let blink = if m.portrait {
        1.
    } else {
        0.079 + 0.921 * smooth(0.009, 0.12, (cycle - 2.134).abs())
    };
    for eye in 28..=29 {
        b[eye] =
            b[1] * tr(0., 0.059, 0.) * Mat4::from_scale(vec3(1., blink, 1.)) * tr(0., -0.059, 0.);
    }
    // Follow-through travels down the tail one section at a time.
    let swish = (t * 1.31).sin().max(0.).powi(7);
    let lateral = |delay: f32| {
        0.121 * (t * 2.41 - delay).sin()
            + 0.412 * swish * (t * 5.31 - delay).sin()
            + speed * 0.128 * (phase - delay).sin()
    };
    b[10] = b[0]
        * tr(0., 0.176, -0.689)
        * rz(lateral(0.))
        * rx(speed * 0.379 + 0.04 * (t * 2.31).sin());
    b[14] = b[10]
        * tr(0., -0.19, -0.311)
        * rz(lateral(0.641))
        * rx(0.147 * speed * (phase - 0.51).sin())
        * tr(0., 0.19, 0.311);
    b[15] = b[14]
        * tr(0., -0.544, -0.363)
        * rz(lateral(1.092))
        * rx(0.164 * speed * (phase - 1.08).sin() + 0.129 * (t * 2.01).sin())
        * tr(0., 0.544, 0.363);

    b
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn pasture_bend_keeps_muzzle_above_grass_and_hooves_planted() {
        for second in [false, true] {
            let standing = graze(0., 0., second);
            let mut lowest = 2_f32;
            let mut last = None::<Vec3>;
            for i in 0..=3000 {
                let t = i as f32 / 30.;
                let pose = graze(t, t % 50., second);
                let nose = pose[1].transform_point3(vec3(0., -0.061, 0.625));
                lowest = lowest.min(nose.y);
                assert!(nose.y > 0.004 && nose.z > 0.74, "{t} {nose:?}");
                if let Some(from) = last {
                    assert!(from.distance(nose) < 0.133, "{t} {nose:?}");
                }
                last = Some(nose);
                for i in 16..20 {
                    assert_eq!(pose[i].w_axis, standing[i].w_axis);
                }
            }
            println!("lowest {lowest}");
            assert!(lowest < 0.079);
            assert!(graze(2., 2., second)[1].w_axis.y > 1.68);
        }
    }

    #[test]
    fn stable_hooves_through_plant_and_flight() {
        for trot in [0., 0.5, 1.] {
            let contact = contact(trot);
            let stride = (RIDE_STRIDE + (TROT_STRIDE - RIDE_STRIDE) * trot) / HORSE_SCALE;
            let start = track(0., trot).0;
            for k in 0..121 {
                let u = k as f32 / 120.;
                let (d, lift, _) = track(u * TAU, trot);
                if u < contact {
                    assert!((d + u * stride - start).abs() < 0.0001);
                    assert_eq!(lift, 0.);
                }
                let m = Motion {
                    speed: 1.,
                    slow: trot,
                    phase: u * TAU,
                    ..Default::default()
                };
                let p = gait(m);
                for foot in &p[16..20] {
                    let at = foot.transform_point3(glam::Vec3::ZERO);
                    assert!(at.y >= 0.086 && at.y < 0.44, "{trot} {k} {at:?}");
                }
            }
        }
    }
}
