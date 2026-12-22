use super::pose::*;
use glam::Mat4;
use std::f32::consts::PI;

pub fn goose(m: Motion) -> Pose {
    let Motion {
        phase, speed, t, ..
    } = m;
    let mut b = [Mat4::IDENTITY; super::pose::JOINTS];
    let strike = (PI * m.cast).sin();
    let roll = 0.132 * speed * phase.sin();
    let stretch = (t * 2.35).sin() * 0.03 - 0.427 * m.windup;
    b[0] = tr(
        -roll * 0.42,
        0.598 + speed * 0.052 * (2. * phase).cos() + stretch * 0.29,
        0.,
    ) * rz(roll)
        * rx(0.054 * phase.cos() * speed + strike * 0.173);
    b[2] = b[0] * tr(0., 0.086, 0.331) * rx(0.057 + stretch + strike * 0.94 + 0.14 * speed);
    b[1] = b[2]
        * tr(0., 0.797, 0.039)
        * rx(-stretch - strike * 0.93 - 0.114 * speed)
        * ry(0.216 * (t * 2.44).sin());
    for i in 0..2 {
        let s = i as f32 * 2. - 1.;
        let stride = phase + i as f32 * PI;
        let lift = (-stride.cos()).max(0.) * speed;
        let sweep = 0.82 * stride.sin() * speed;
        let open = 0.06 * (t * 2.4).sin()
            + 0.38 * speed
            + m.windup * 0.91
            + (1.08 + 0.39 * (t * 16.).cos()) * strike;
        b[3 + i] = b[0] * tr(0.29 * s, 0.066, 0.081) * ry(-s * open) * rz(0.7 * open * s);
        b[5 + i] = b[0] * tr(0.12 * s, -0.17 + lift * 0.086, 0.) * rz(-roll) * rx(sweep);
        b[7 + i] = b[5 + i] * tr(0., -0.373, -0.016) * rx(-sweep + 0.53 * lift);
    }
    b
}
pub fn moth(m: Motion) -> Pose {
    let mut b = [Mat4::IDENTITY; super::pose::JOINTS];
    let t = m.t;
    let strike = (m.cast * PI).sin();
    let flutter = t * (if m.portrait { 4.7 } else { 12.2 }) + m.phase * 0.34;
    let set = 0.12 * (t * 2.1).cos() - m.windup * 0.391;
    b[0] = tr(
        0.,
        1.32 + 0.114 * (t * 3.1).sin() + 0.029 * flutter.cos() - strike * 0.365 + 0.418 * m.windup,
        strike * 0.61,
    ) * rx(-0.299 + set + 0.43 * m.speed)
        * rz(set * 0.69);
    b[1] = b[0] * tr(0., 0.037, 0.262) * rx(0.252 - set) * ry(0.062 * (t * 3.3).sin());
    for i in 0..2 {
        let s = i as f32 * 2. - 1.;
        let fore = 0.422 + flutter.sin() * 0.68 + 0.39 * strike - 0.36 * m.windup;
        let hind = 0.451 + (flutter - 0.788).sin() * 0.54;
        b[2 + i] = b[0] * tr(s * 0.084, 0.094, 0.069) * ry(s * fore) * rz(s * (0.12 + fore * 0.16));
        b[4 + i] =
            b[0] * tr(s * 0.066, 0.072, -0.044) * ry(s * hind) * rz(s * (-0.21 + hind * 0.11));
        b[6 + i] = b[1] * tr(s * 0.075, 0.16, 0.) * rz(s * (0.19 * (t * 6.2).sin() + 0.07 * fore));
        b[8 + i] =
            b[0] * tr(s * 0.088, -0.092, 0.11) * rx((t * 3.1 + s).sin() * 0.29 + strike * 0.56);
    }
    b
}
pub fn crab(m: Motion, kind: &str) -> Pose {
    let mut b = [Mat4::IDENTITY; super::pose::JOINTS];
    let t = m.t;
    let strike = (m.cast * PI).sin();
    let cycle = m.phase * 2.;
    b[0] = tr(
        0.,
        0.45 + 0.023 * (t * 2.4).sin() + 0.028 * cycle.cos() * m.speed,
        0.228 * strike,
    ) * rz(0.065 * cycle.sin() * m.speed)
        * rx(0.076 * strike);
    b[1] = b[0] * tr(0., 0.137, 0.272) * ry((t * 3.).sin() * 0.132);
    for i in 0..2 {
        let side = i as f32 * 2. - 1.;
        let snap = if i == 0 { strike } else { strike * strike };
        let scissor = 0.131 * (t * 3.81 + side).sin() - 0.59 * m.windup;
        b[2 + i] = b[0] * tr(side * 0.342, 0., 0.238) * rx(scissor - snap * 0.58);
        b[4 + i] = b[2 + i]
            * tr(side * 0.29, 0.124, 0.207)
            * ry(-side * (0.41 - 0.26 * snap))
            * rx(-0.281 + snap * 0.47);
        let big = kind == "hermit" || kind == "fiddler" && i == 1;
        b[6 + i] = b[4 + i]
            * scale(if big { 1.18 } else { 0.91 })
            * tr(0., -0.077, 0.121)
            * rx(0.31 + scissor - 0.457 * snap + 0.989 * m.windup)
            * scale(if big { 1. / 1.18 } else { 1. / 0.91 });
        for j in 0..4 {
            let at = 8 + 2 * (j + 4 * i);
            let f = j as f32;
            let phase = cycle + f * 2.46 + PI * i as f32;
            let lift = phase.sin().max(0.) * m.speed;
            let reach = phase.cos() * m.speed;
            b[at] = b[0]
                * tr(side * 0.333, -0.036, 0.168 - f * 0.129)
                * ry(side * reach * 0.53)
                * rz(side * lift * 0.411);
            b[at + 1] =
                b[at] * tr(side * 0.35, -0.001, (0.19 - f * 0.123) * 1.1) * rz(-side * lift * 0.61);
        }
    }
    b
}
