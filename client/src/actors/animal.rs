//! Horse, ram and pack animal skeletons. A diagonal trot or a four-beat
//! gallop supplies the stride. Ankle goals stay independent of shoulder roll.
use super::pose::*;
use glam::{Mat4, vec3};
use std::f32::consts::{PI, TAU};

pub const HORSE_SCALE: f32 = 1.148;
pub const RIDE_STRIDE: f32 = 4.23;
pub const TROT_STRIDE: f32 = 2.18;
pub const HUNT_STRIDE: f32 = 2.14;

fn back(m: Motion, horse: bool) -> Mat4 {
    let bob = if horse {
        0.037 * (m.phase - 0.91).sin() * (1. - m.slow)
            - 0.025 * (2. * m.phase - 1.42).cos() * m.slow
    } else {
        -0.039 * (m.phase * 2. - 1.03).cos()
    };
    let slope = (m.hooves[2] + m.hooves[3] - m.hooves[0] - m.hooves[1]) * 0.47;
    let cast = if horse { 0. } else { (PI * m.cast).sin() };
    let leap = smooth(0., 0.19, m.jump) * (1. - smooth(0.47, 0.75, m.jump));
    let spring = 0.046 * (m.land * PI).sin();
    tr(
        0.,
        (if horse { 0.969 } else { 0.808 }) + (bob - 0.041) * m.speed - 0.054 * m.windup
            + 0.014 * cast
            - spring,
        0.126 * cast,
    ) * rx(
        slope + 0.013 * (m.t * 2.).sin() + m.speed * 0.047 * m.phase.cos() - 0.068 * m.windup
            + 0.053 * cast
            + leap * (m.jump - 0.37) * 0.63,
    ) * rz(0.018 * m.speed * m.phase.sin())
}
pub fn saddle(m: Motion) -> Mat4 {
    scale(HORSE_SCALE) * back(m, true) * tr(0., 0.382, -0.082) * scale(1. / HORSE_SCALE)
}

pub fn reins(mount: &mut Pose, rider: &Pose) {
    for i in 0..2 {
        let s = i as f32 * 2. - 1.;
        let grip = rider[5 + i * 3].transform_point3(vec3(0., -0.071, 0.029)) / HORSE_SCALE;
        let bend = mount[0].transform_point3(vec3(0.269 * s, 0.421, 0.603));
        let bit = mount[1].transform_point3(vec3(0.157 * s, -0.127, 0.426));
        for (j, (from, to)) in [(grip, bend), (bend, bit)].into_iter().enumerate() {
            mount[20 + i * 2 + j] =
                frame(from, to) * Mat4::from_scale(vec3(1., from.distance(to), 1.));
        }
    }
}

// The planted part moves back by exactly the distance travelled. The return
// follows a cubic with matching take-off and landing velocities.
fn track(phase: f32, horse: bool, trot: f32) -> (f32, f32, f32) {
    let contact = if horse { 0.173 + 0.261 * trot } else { 0.301 };
    let stride = if horse {
        (RIDE_STRIDE + (TROT_STRIDE - RIDE_STRIDE) * trot) / HORSE_SCALE
    } else {
        HUNT_STRIDE
    };
    let t = (phase / TAU).rem_euclid(1.);
    let start = stride * contact * 0.5;
    if t < contact {
        return (start - t * stride, 0., 0.);
    }
    let u = (t - contact) / (1. - contact);
    let sweep = u * (1. - u);
    let along =
        start * (2. * smooth(0., 1., u) - 1.) - stride * sweep * (1. - 2. * u) * (1. - contact);
    let lift = (PI * u).sin().max(0.).powf(1.38);
    let pitch = lift * (1. - u * 1.35);
    (
        along,
        lift * if horse { 0.271 - 0.122 * trot } else { 0.178 },
        pitch * (1. - 0.3 * trot),
    )
}

fn step(b: &mut Pose, m: Motion, i: usize, horse: bool) {
    let leg = 2 + i * 2;
    let rear = i >= 2;
    let sign = if rear { -1.0_f32 } else { 1. };
    let hip = vec3(
        if i % 2 == 1 { 0.164 } else { -0.164 },
        -0.004,
        if rear { -0.511 } else { 0.416 },
    );
    let hinge = vec3(
        0.,
        if horse { -0.447 } else { -0.376 },
        if rear { 0.098 } else { -0.065 },
    );
    let ankle = vec3(
        0.,
        if horse { -0.424 } else { -0.334 },
        if rear { -0.145 } else { 0.053 },
    );
    let trot = if horse { m.slow } else { 0. };
    let offset = if horse {
        let run = [0.199, 0.038, 0.689, 0.54][i];
        let walk = [0.25, -0.25, 0.75, 0.25][i];
        run + (walk - run) * trot
    } else {
        [0., 0.5, 0.5, 0.][i]
    };
    let (fore, lift, pitch) = track(m.phase + offset * TAU, horse, trot);
    let spring = smooth(0., 0.18, m.jump) * (1. - smooth(0.47, 0.75, m.jump));
    let origin = b[0].transform_point3(hip);
    let reach = (1. - spring) * m.speed;
    let floor = m.hooves[i] * (1. - spring);
    let y = 0.088 + floor + lift * reach + spring * if rear { 0.139 } else { 0.361 };
    let z = hip.z + hinge.z + ankle.z + fore * reach + spring * if rear { -0.242 } else { 0.286 };
    let delta = vec3(0., y - origin.y, z - origin.z);
    let l = hinge.length();
    let r = ankle.length();
    let stretch = (delta.length() / (l + r - 0.001)).clamp(1., 1.124);
    let d = (delta.length() / stretch).clamp(0.142, l + r - 0.0001);
    let phi = (-delta.z).atan2(-delta.y);
    let bend = ((l * l + d * d - r * r) / (2. * l * d))
        .clamp(-1., 1.)
        .acos();
    let a = phi + sign * bend - (-hinge.z).atan2(-hinge.y);
    let h = Mat4::from_translation(origin) * rx(a) * scale(stretch);
    let knee = h.transform_point3(hinge);
    let k = phi
        - sign
            * ((r * r + d * d - l * l) / (2. * r * d))
                .clamp(-1., 1.)
                .acos()
        - (-ankle.z).atan2(-ankle.y);
    let lower = Mat4::from_translation(knee) * rx(k) * scale(stretch);
    b[leg] = h;
    b[leg + 1] = lower;
    b[16 + i] = Mat4::from_translation(lower.transform_point3(ankle))
        * rx(pitch * reach + spring * if rear { 0.42 } else { 1.15 });
}
pub fn gait(kind: &str, m: Motion) -> Pose {
    match kind {
        "gander" | "reeve" => return super::wildlife::goose(m),
        "crab" | "hermit" | "fiddler" => return super::wildlife::crab(m, kind),
        "moth" | "couture" | "lanternfly" => return super::wildlife::moth(m),
        _ => {}
    }
    let horse = kind == "horse";
    let boar = matches!(kind, "boar" | "alpha");
    let ram = matches!(kind, "ram" | "copperhorn" | "flue");
    let Motion {
        t, phase, speed, ..
    } = m;
    let attack = (m.cast * PI).sin();
    let idle = if m.portrait { 0.29 } else { 1. - speed * 0.57 };
    let mut b = [Mat4::IDENTITY; JOINTS];
    b[0] = back(m, horse);
    let yaw = (if horse { 0.041 } else { 0.129 }) * (t * 1.6).sin() * idle;
    let nod = if horse {
        0.69
    } else if boar {
        0.258
    } else {
        0.123
    };
    b[1] =
        b[0] * tr(
            0.,
            if horse {
                0.761
            } else if boar {
                0.203
            } else {
                0.239
            },
            if horse { 0.808 } else { 0.722 } + attack * 0.087 - m.windup * 0.051,
        ) * ry(yaw)
            * rz(0.064 * (t * 1.18).sin() * idle)
            * rx(nod
                + (if horse { 0.045 } else { 0.084 }) * (t * 2.7).sin() * idle
                + speed * 0.062 * (phase * 2.).sin()
                + attack * if boar || ram { -0.36 } else { 0.53 }
                + m.windup * if boar || ram { 0.39 } else { -0.336 });
    for i in 0..4 {
        step(&mut b, m, i, horse);
    }
    let wag = (t * 4.21).sin();
    b[10] =
        b[0] * tr(0., 0.176, -0.689) * ry(0.208 * wag) * rx(0.11 * (t * 2.91).sin() + speed * 0.26);
    if horse {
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
        b[11] = b[1]
            * tr(0., -0.064, 0.037)
            * rx(0.026 * ((t * 2.181).sin() + 0.55 * (t * 3.73).sin() + 1.55) * (1. - speed))
            * tr(0., 0.064, -0.037);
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
    } else if !ram {
        let open =
            0.026 + (t * 3.1).sin() * 0.023 + 0.13 * m.windup + 0.271 * attack + 0.073 * speed;
        b[11] = b[1]
            * tr(0., -0.094, 0.164)
            * rx(open * if boar { 0.51 } else { 1. })
            * tr(0., 0.094, -0.164);
        for i in 0..2 {
            let side = 2. * i as f32 - 1.;
            let flick = (t * 1.89 + side * 0.82).sin().max(0.).powi(19);
            b[12 + i] = b[1]
                * tr(side * 0.131, 0.142, -0.047)
                * rx(-0.15 - attack * 0.64 - speed * 0.18)
                * rz(-side * (0.187 * flick + m.windup * 0.31));
        }
        b[14] = b[10]
            * tr(0., -0.082, -0.298)
            * ry(0.179 * (t * 4.21 - 0.68).sin())
            * rx(-0.024 + speed * 0.107);
        b[15] = b[14]
            * tr(0., -0.027, -0.297)
            * ry(0.214 * (t * 4.21 - 1.11).sin())
            * rx(-0.064 + 0.141 * (t * 2.7 - 0.58).sin());
    }
    b
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn stable_paws_through_plant_and_flight() {
        for horse in [false, true] {
            let contact = if horse { 0.173 } else { 0.301 };
            let stride = if horse {
                RIDE_STRIDE / HORSE_SCALE
            } else {
                HUNT_STRIDE
            };
            let start = track(0., horse, 0.).0;
            for k in 0..121 {
                let u = k as f32 / 120.;
                let (d, lift, _) = track(u * TAU, horse, 0.);
                if u < contact {
                    assert!((d + u * stride - start).abs() < 0.0001);
                    assert_eq!(lift, 0.);
                }
                let m = Motion {
                    speed: 1.,
                    phase: u * TAU,
                    ..Default::default()
                };
                let p = gait(if horse { "horse" } else { "dire" }, m);
                for foot in &p[16..20] {
                    let at = foot.transform_point3(glam::Vec3::ZERO);
                    assert!(at.y >= 0.086 && at.y < 0.44, "{horse} {k} {at:?}");
                }
            }
        }
    }
}
