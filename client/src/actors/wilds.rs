//! Native poses for the creatures of the three outer provinces. Pivots
//! are the exact rest positions extracted by the art compiler.
use super::pose::*;
use glam::{Mat4, Vec3, vec3};
use std::f32::consts::{PI, TAU};
type Points = [Vec3; JOINTS];
fn at(p: Vec3) -> Mat4 {
    Mat4::from_translation(p)
}
fn link(b: &Pose, p: &Points, parent: usize, child: usize) -> Mat4 {
    b[parent] * at(p[child] - p[parent])
}
pub fn pose(family: u32, points: &[[f32; 3]], mut m: Motion) -> Pose {
    let mut pivots = [Vec3::ZERO; JOINTS];
    for (x, y) in pivots.iter_mut().zip(points) {
        *x = Vec3::from_array(*y)
    }
    if m.portrait {
        m.speed = 0.;
        m.windup = 0.;
        m.cast = 0.;
        m.fighting = false;
    }
    let mut b = [Mat4::IDENTITY; JOINTS];
    let strike = (PI * m.cast).sin().max(0.);
    match family {
        20 | 21 | 25 => quadruped(&mut b, &pivots, m, family, strike),
        22 => bird(&mut b, &pivots, m, strike),
        23 => scarab(&mut b, &pivots, m, strike),
        24 => snake(&mut b, &pivots, m, strike),
        _ => {}
    }
    b
}
// A planted paw travels at terrain speed for the stance portion. The
// shoulders can rock above it without driving the feet into the ground.
fn stride(phase: f32, distance: f32, duty: f32) -> (f32, f32) {
    let u = (phase / TAU).rem_euclid(1.);
    let amplitude = distance * duty;
    if u < duty {
        return (amplitude * 0.5 - distance * u, 0.);
    }
    let k = (u - duty) / (1. - duty);
    let wave = (PI * k).sin();
    ((smooth(0., 1., k) - 0.5) * amplitude, wave * wave)
}
fn quadruped(b: &mut Pose, p: &Points, m: Motion, f: u32, strike: f32) {
    let deer = f == 20;
    let otter = f == 25;
    let s = m.speed;
    let h = m.windup;
    let gait = m.phase;
    let spring = (gait * 2. - 0.74).cos();
    let breath = (2.18 * m.t).sin();
    let dip = if deer { 0.12 } else { 0.073 };
    let bounce = if deer {
        0.055
    } else if otter {
        0.021
    } else {
        0.031
    };
    let lunge = if deer { 0.201 } else { 0.228 };
    let lean = if deer { 0.185 } else { 0.242 };
    b[0] = at(p[0]
        + vec3(
            0.,
            0.008 * breath - dip * h + (spring - 0.541) * s * bounce + strike * bounce,
            strike * lunge - 0.056 * h,
        ))
        * rx(-lean * h + strike * 0.124 + 0.079 * gait.sin() * s)
        * rz(0.046 * s * gait.cos());
    b[17] = link(b, p, 0, 17)
        * rx(
            (if deer { 0.871 } else { 0.161 }) * h + 0.207 * strike - 0.077 * s * spring
                + 0.022 * breath,
        );
    let glance = (m.t * 1.271 + 0.77 * (2.37 * m.t).sin()).sin();
    b[1] = link(b, p, 17, 1)
        * ry((0.193 - 0.09 * s) * glance * (1. - h))
        * rx(
            0.022 * breath + 0.034 * s * spring + (if deer { 0.36 } else { -0.277 }) * h
                - 0.244 * strike,
        );
    for j in 18..=19 {
        let side = if j == 18 { 1. } else { -1. };
        let flick = (m.t * 2. + side).cos().max(0.).powi(19);
        b[j] = link(b, p, 1, j)
            * rz(-side * (0.092 * breath - 0.41 * flick))
            * rx(-0.541 * h - 0.269 * strike);
    }
    let wag = (if deer {
        0.153
    } else if otter {
        0.299
    } else {
        0.388
    }) + 0.178 * s;
    for j in 14..=16 {
        let k = (j - 14) as f32;
        let t = m.t * 2.844 - 0.822 * k;
        b[j] = link(b, p, if j == 14 { 0 } else { j - 1 }, j)
            * ry(wag * (t.sin() + 0.34 * s * (gait - k).sin()))
            * rx(if otter {
                0.019 + 0.013 * (t + k).cos()
            } else {
                0.109 * (t + 0.029).cos() + 0.079 * h
            });
    }
    for i in 0..4 {
        let j = 2 + 3 * i;
        let offset = [0., 0.5, 0.5, 0.][i] + if i >= 2 { 0.119 * m.slow } else { 0. };
        let (reach, lift) = stride(
            gait + offset * TAU,
            m.pace.max(1.11),
            0.315 + 0.106 * m.slow,
        );
        let fore = i < 2;
        let origin = link(b, p, 0, j).w_axis.truncate();
        let lower = p[j + 1] - p[j];
        let foot = p[j + 2] - p[j + 1];
        let floor = m.hooves[i].clamp(-0.153, 0.135);
        let lift_height = if deer {
            0.226
        } else if otter {
            0.081
        } else {
            0.129
        };
        let goal = p[j + 2]
            + vec3(0., floor + s * lift * lift_height, reach * s)
            + if fore {
                vec3(0., strike * lift_height * 0.82, strike * 0.308)
            } else {
                Vec3::Z * strike * 0.086
            };
        let mut delta = goal - origin;
        delta.x = 0.;
        let (l, r) = (lower.length(), foot.length());
        let stretch = (delta.length() / (l + r - 0.001)).clamp(1., 1.16);
        let d = (delta.length() / stretch).clamp((l - r).abs() + 0.001, l + r - 0.001);
        let theta = |a: Vec3| (-a.z).atan2(-a.y);
        let bend = |x: f32, y: f32| {
            ((x * x + d * d - y * y) / (2. * x * d))
                .clamp(-1., 1.)
                .acos()
        };
        let angle = theta(delta);
        b[j] = at(origin) * rx(angle + bend(l, r) - theta(lower)) * scale(stretch);
        b[j + 1] = at(b[j].transform_point3(lower))
            * rx(angle - bend(r, l) - theta(foot))
            * scale(stretch);
        b[j + 2] = at(b[j + 1].transform_point3(foot)) * rx(0.65 * s * lift);
    }
}
fn bird(b: &mut Pose, p: &Points, m: Motion, strike: f32) {
    let s = m.speed;
    let run = m.phase;
    let time = m.t;
    let sway = (run * 2.).sin() * s;
    let unfurl = if m.portrait {
        0.789
    } else if m.fighting {
        0.504
    } else {
        0.168 + 0.129 * (time * 0.91).cos()
    };
    let show = (unfurl + 0.565 * m.windup + 0.462 * strike - 0.161 * s).clamp(0., 1.);
    b[0] = at(p[0]
        + vec3(
            0.,
            s * 0.033 * (2. * run).cos() - 0.115 * m.windup,
            0.199 * strike,
        ))
        * rx(0.073 * sway + 0.163 * strike)
        * rz(0.074 * run.sin() * s);
    b[2] = link(b, p, 0, 2)
        * rx(0.031 * (time * 2.11).sin() - 0.27 * m.windup + strike * 1.161 - 0.239 * sway);
    b[1] = link(b, p, 2, 1) * rx(0.139 * sway - 0.691 * strike) * ry(0.177 * (time * 2.433).sin());
    b[3] = link(b, p, 0, 3) * rx(-1.782 + show * 1.394);
    for i in 0..2 {
        let side = i as f32 * 2. - 1.;
        let phase = run + i as f32 * PI;
        let lift = (0.5 - phase.cos() * 0.5) * s;
        let swing = 0.871 * s * phase.sin();
        b[4 + i * 2] = link(b, p, 0, 4 + i * 2) * rz(-0.064 * s * run.sin()) * rx(swing);
        b[5 + i * 2] = link(b, p, 4 + i * 2, 5 + i * 2) * rx(-0.641 * swing + 0.435 * lift);
        let flutter = (time * 14.).cos();
        let open = 0.118 + 0.224 * s + 0.84 * m.windup + (1.251 + 0.227 * flutter) * strike;
        b[8 + i] =
            link(b, p, 0, 8 + i) * ry(-side * open) * rz(side * (0.93 * open + 0.428 * strike));
    }
    for i in 0..13 {
        let side = (i as f32 - 6.) / 6.;
        let ripple = 0.023 * (time * 4.74 + i as f32 * 0.65).sin();
        b[10 + i] = b[3]
            * rz(side * (0.248 + 1.092 * show) + ripple)
            * rx(-0.066 * side.abs() + ripple * 1.63);
    }
}
fn scarab(b: &mut Pose, p: &Points, m: Motion, strike: f32) {
    let h = m.windup;
    let s = m.speed;
    let step = m.phase;
    let t = m.t;
    let body = vec3(
        0.,
        0.035 * s * (2. * step).sin() + 0.013 * (t * 2.39).sin() - 0.126 * h,
        0.343 * strike,
    );
    b[0] = at(p[0] + body) * rx(0.103 * h - 0.108 * strike) * rz(s * 0.047 * step.sin());
    b[1] = link(b, p, 0, 1) * rx(-0.027 + 0.459 * h - 0.682 * strike);
    for j in 0..6 {
        let side = if j % 2 == 0 { -1. } else { 1. };
        let k = 2 + 3 * j;
        // Alternating tripods support the shell while the other feet
        // travel in a single arc, releasing the leading claws first.
        let phase = step + if [0, 3, 4].contains(&j) { 0. } else { PI };
        let (reach, lift) = stride(phase, 1.14, 0.467);
        let rise = 0.36 * lift * s + if j < 2 { strike * 0.863 } else { 0. };
        b[k] = link(b, p, 0, k) * ry(-side * reach * s * 1.78) * rz(side * (rise - h * 0.222));
        b[k + 1] = link(b, p, k, k + 1) * rz(-side * rise * 0.67);
        b[k + 2] = link(b, p, k + 1, k + 2) * rz(-side * rise * 0.325);
    }
    for i in 0..2 {
        let side = if i == 0 { -1. } else { 1. };
        let flare = h * 0.853 + strike * (0.788 + 0.176 * (t * 21.).sin());
        b[20 + i] = link(b, p, 0, 20 + i) * rz(side * flare) * rx(flare * 0.59);
        b[22 + i] = link(b, p, 1, 22 + i) * ry(side * (0.092 + 0.79 * h - 0.368 * strike));
        b[24 + i] = link(b, p, 1, 24 + i) * rx(0.203 * (t * 4. + side).sin() - 0.5 * h);
    }
}
fn snake(b: &mut Pose, p: &Points, m: Motion, strike: f32) {
    let (s, t, h) = (m.speed, m.t, m.windup);
    let wave = (t * 2.294).sin();
    b[0] = at(p[0] + Vec3::X * (m.phase.sin() * 0.122 * s));
    for k in 2..16 {
        let j = (k - 1) as f32;
        let phase = m.phase - j * 0.579;
        let wiggle = 0.026 * (j * 0.572 + t * 1.643).sin() * j / 14.;
        let x = p[k].x * (1. - s) + 0.24 * s * phase.sin() + wiggle;
        b[k] = at(vec3(x, p[k].y, p[k].z)) * ry(-0.327 * s * phase.cos());
    }
    b[16] = link(b, p, 0, 16)
        * rz(0.167 * wave - 0.153 * s * m.phase.sin())
        * rx(-0.452 * h + 0.946 * strike);
    b[17] =
        link(b, p, 16, 17) * rz(0.133 * (t * 2.294 - 1.).sin()) * rx(-0.109 * h + 0.592 * strike);
    b[18] = link(b, p, 17, 18) * ry(-0.234 * wave) * rx(0.327 * h - 0.659 * strike);
    b[1] = link(b, p, 18, 1) * rz(-0.218 * wave) * rx(-0.016 + 0.172 * h - 0.583 * strike);
    b[19] = link(b, p, 1, 19) * rx(0.779 * h + 0.53 * strike);
    b[20] = link(b, p, 19, 20)
        * ry(0.212 * (t * 29.).sin())
        * Mat4::from_scale(vec3(1., 1., 0.067 + 0.93 * (t * 6.37).sin().max(0.)));
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn provincial_creatures_survive_the_gait_and_attack_cycle() {
        let r = crate::content::Rules::read(&crate::assets::Assets::bundled().unwrap()).unwrap();
        for (id, points) in &r.pivots {
            let family = r.beasts[id].1;
            for k in 0..=96 {
                let u = k as f32 / 96.;
                let m = Motion {
                    t: u * 7.,
                    speed: u,
                    phase: TAU * u,
                    cast: u,
                    windup: 1. - u,
                    ..Default::default()
                };
                let b = pose(family, points, m);
                assert!(
                    b[..points.len()]
                        .iter()
                        .all(|q| q.is_finite() && q.determinant() > 0.05),
                    "{id} {k}"
                );
            }
        }
    }
}
