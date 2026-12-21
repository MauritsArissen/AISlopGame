use super::pose::*;
use glam::Mat4;
use std::f32::consts::PI;

pub fn gait(kind: &str, m: Motion) -> Pose {
    let horse = kind == "horse";
    let boar = matches!(kind, "boar" | "alpha");
    let Motion {
        t, phase, speed, ..
    } = m;
    let attack = (m.cast * PI).sin();
    let mut b = [Mat4::IDENTITY; 24];
    let bob = 0.042 * (phase * 2.).sin() * speed;
    b[0] = tr(0., 0.808 + bob, 0.) * rx(0.037 * (t * 2.).sin() + speed * 0.05 * phase.cos());
    b[1] =
        b[0] * tr(
            0.,
            if horse { 0.761 } else { 0.239 },
            if horse { 0.808 } else { 0.722 },
        ) * ry(0.146 * (t * 1.6).sin())
            * rx(if horse {
                0.69
            } else if boar {
                0.436
            } else {
                0.186
            } + 0.139 * (t * 2.7).sin()
                + attack * 0.64);
    for i in 0..4 {
        let leg = 2 + i * 2;
        let back = i >= 2;
        let a = phase + if i == 0 || i == 3 { 0. } else { PI };
        let cycle = a.sin() * speed;
        b[leg] =
            b[0] * tr(
                if i % 2 == 1 { 0.164 } else { -0.164 },
                -0.004,
                if back { -0.511 } else { 0.416 },
            ) * rx(cycle * 0.61);
        b[leg + 1] = b[leg]
            * tr(0., -0.376, if back { 0.098 } else { -0.065 })
            * rx(-cycle * 0.31 + a.cos().max(0.) * 0.85 * speed);
    }
    b[10] = b[0]
        * tr(0., 0.176, -0.689)
        * ry(0.281 * (t * 5.7).sin())
        * rx(0.18 * (t * 2.94).sin() + speed * 0.362);
    b
}
