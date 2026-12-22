//! Native poses for the creatures of the three outer provinces. Pivots
//! are the exact rest positions extracted by the art compiler.
use super::{limb, pose::*};
use glam::{Mat4, Vec3, vec3};
use std::f32::consts::{PI, TAU};
pub fn pace(family: u32) -> f32 {
    match family {
        12 => 1.934,
        13 => 1.621,
        16 => 1.211,
        17 => 1.045,
        18 => 1.712,
        19 => 1.737,
        20 => 1.83,
        21 => 1.391,
        22 => 1.447,
        23 => 1.132,
        24 => 2.79,
        25 => 1.114,
        _ => 0.,
    }
}
pub(super) fn distance(m: Motion) -> f32 {
    m.pace.max(1.0) * (1. - 0.437 * m.slow)
}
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
        12 | 13 | 18 | 20 | 21 | 25 => quadruped(&mut b, &pivots, m, family, strike),
        16 => waterfowl(&mut b, &pivots, m, strike),
        17 => crustacean(&mut b, &pivots, m, strike),
        19 => silkmoth(&mut b, &pivots, m, strike),
        22 => bird(&mut b, &pivots, m, strike),
        23 => scarab(&mut b, &pivots, m, strike),
        24 => snake(&mut b, &pivots, m, strike),
        _ => {}
    }
    if matches!(family, 12 | 13 | 16 | 18 | 19 | 20 | 21 | 22 | 25) && points.len() >= 28 {
        let age = m.t + family as f32 * 0.347;
        let phase = (age + 0.18 * (age * 1.13).cos()).rem_euclid(5.613);
        let lid = if family == 19 || m.portrait || m.windup > 0.15 {
            1.
        } else {
            0.077 + 0.923 * smooth(0.008, 0.11, (phase - 2.807).abs())
        };
        for j in 26..=27 {
            b[j] = link(&b, &pivots, 1, j) * Mat4::from_scale(vec3(1., lid, 1.));
        }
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
    // Match ground velocity at both ends. Let the toes roll behind the
    // heel only briefly before pulling the foot through.
    let sweep = distance * (1. - duty) * k * (1. - k) * (2. * k - 1.);
    let roll = (1. - 12. * k * (1. - k)).max(0.).powi(2);
    (
        (smooth(0., 1., k) - 0.5) * amplitude + sweep * roll,
        wave * wave,
    )
}
fn quadruped(b: &mut Pose, p: &Points, m: Motion, f: u32, strike: f32) {
    let deer = f == 20;
    let wolf = f == 12;
    let lower = matches!(f, 13 | 18);
    let otter = f == 25;
    let s = m.speed;
    let h = m.windup;
    let gait = m.phase;
    let spring = (gait * 2. - 0.74).cos();
    let breath = (2.18 * m.t).sin();
    let (dip, bounce, lunge, lean) = match f {
        20 => (0.123, 0.049, 0.201, 0.121),
        12 => (0.064, 0.039, 0.222, 0.224),
        13 => (0.042, 0.026, 0.142, 0.064),
        18 => (0.071, 0.034, 0.177, 0.061),
        25 => (0.019, 0.014, 0.123, 0.049),
        _ => (0.04, 0.021, 0.154, 0.103),
    };
    let motion = s * (1. - 0.546 * m.slow);
    let pitch = spring * 0.017 * motion + (if otter { 0.037 } else { 0.066 }) * gait.sin() * motion;
    let angle = -lean * h + strike * (if otter { 0.041 } else { 0.089 }) + pitch;
    b[0] = at(p[0]
        + vec3(
            0.,
            0.007 * breath - dip * h + (spring - 0.381) * motion * bounce + strike * bounce,
            strike * lunge - 0.052 * h,
        ))
        * rx(angle)
        * rz(0.046 * s * gait.cos());
    b[17] = link(b, p, 0, 17)
        * rx((if deer {
            0.871
        } else if lower {
            0.424
        } else {
            0.161
        }) * h
            + (if f == 13 {
                -0.071
            } else if lower {
                -0.194
            } else {
                0.207
            }) * strike
            - 0.077 * s * spring
            + 0.022 * breath);
    let glance = (m.t * 1.271 + 0.77 * (2.37 * m.t).sin()).sin();
    b[1] = link(b, p, 17, 1)
        * ry((0.193 - 0.09 * s - 0.115 * strike) * glance * (1. - h))
        * rx(0.022 * breath
            + 0.034 * s * spring
            + (if deer {
                0.36
            } else if lower {
                0.284
            } else {
                -0.277
            }) * h
            - (if f == 13 { 0.181 } else { 0.244 }) * strike);
    for j in 18..=19 {
        let side = if j == 18 { 1. } else { -1. };
        let flick = (m.t * 2. + side).cos().max(0.).powi(19);
        b[j] = link(b, p, 1, j)
            * rz(-side * (0.092 * breath - 0.41 * flick))
            * rx(-0.541 * h - (if f == 13 { 0.069 } else { 0.269 }) * strike);
    }
    let wag = (if deer || lower {
        0.153
    } else if otter {
        0.299
    } else {
        0.388
    }) + 0.178 * s;
    for j in 14..=16 {
        let k = (j - 14) as f32;
        let t = m.t * 2.844 - 0.822 * k;
        // Lift the root of a long tail as the haunches compress. The
        // tip still trails the motion of the body by two beats.
        let lift = if j == 14 && (otter || wolf) {
            (0.057 - angle * 2.08 + dip * h * 2.1).max(0.) + motion * 0.067
        } else {
            0.
        };
        b[j] = link(b, p, if j == 14 { 0 } else { j - 1 }, j)
            * ry(wag * (t.sin() + 0.34 * s * (gait - k).sin()))
            * rx(lift
                + if otter {
                    0.057 + 0.048 * (t + k).cos()
                } else {
                    0.078 * (t + 0.029).cos() + 0.041 * h
                });
    }
    if wolf || f == 13 {
        let open = if wolf {
            0.015 + 0.096 * s + 0.13 * h + 0.142 * strike + 0.014 * breath
        } else {
            0.058 * h + 0.075 * strike
        };
        b[20] = link(b, p, 1, 20) * rx(open);
    }
    for i in 0..4 {
        let j = 2 + 3 * i;
        let fore = i < 2;
        let offset = [0., 0.5, 0.5, 0.][i] - if fore { 0. } else { 0.173 * m.slow };
        let (reach, lift) = stride(gait + offset * TAU, distance(m), 0.294 + 0.192 * m.slow);
        let start = link(b, p, 0, j).w_axis.truncate();
        let lift_height = match f {
            20 => 0.222,
            12 => 0.155,
            13 => 0.084,
            18 => 0.125,
            25 => 0.059,
            _ => 0.083,
        };
        let hock = p[j + 1] - p[j];
        let ankle = p[j + 2] - p[j + 1];
        let clearance = lift_height * s * lift * (1. - 0.42 * m.slow);
        let floor = m.hooves[i].clamp(-0.174, 0.159);
        let attack = if fore { lunge * 1.35 } else { lunge * 0.44 };
        let depth = if fore {
            lift_height * strike * 0.81
        } else {
            0.
        };
        let goal = p[j + 2] + vec3(0., floor + clearance + depth, reach * s + attack * strike);
        let [upper, lower] = limb::solve(hock, ankle, start, goal, Vec3::NEG_Z, 0.419);
        b[j] = upper;
        b[j + 1] = lower;
        let roll = if otter { 1.979 } else { 2.44 };
        b[j + 2] = at(goal) * rx(roll * clearance);
    }
}
// The last pair of segments in each crab leg converge on a point. Use
// the authored distance from the knee to that point for the footfall.
fn claw_tip(side: f32, index: usize) -> Vec3 {
    let spread = (index as f32 - 1.88) / 2.17;
    vec3(0.102 * side, -0.468, 0.068 * spread)
}
fn crustacean(b: &mut Pose, p: &Points, m: Motion, strike: f32) {
    let (t, h) = (m.t, m.windup);
    let wave = m.phase * 2.;
    let swing = m.speed * wave.sin();
    let breath = (t * 2.39).sin();
    b[0] = at(p[0]
        + vec3(
            swing * 0.026,
            breath * 0.014 + 0.021 * m.speed * wave.cos() - 0.032 * h,
            0.062 * strike,
        ))
        * rz(0.031 * swing)
        * rx(0.053 * strike);
    b[1] = link(b, p, 0, 1) * ry(0.077 * (t * 2.986).sin());
    for i in 0..2 {
        let side = i as f32 * 2. - 1.;
        let snap = if i == 0 { strike } else { strike * strike };
        let j = 2 + i;
        let open = 0.082 * (t * 3.221 + side).sin();
        b[j] = link(b, p, 0, j)
            * rx(open - 0.42 * h + 0.062 * snap)
            * ry(-side * (0.092 * snap - 0.112 * h));
        b[j + 2] = link(b, p, j, j + 2)
            * rx(-0.081 - 0.193 * h + 0.181 * snap)
            * ry(-side * (0.167 + 0.145 * snap))
            * rz(-side * 0.164 * breath);
        b[j + 4] = link(b, p, j + 2, j + 4) * rx(0.06 + open + 0.423 * h - 0.204 * snap);
        b[24 + i] = link(b, p, 1, 24 + i)
            * rz(0.123 * side * breath)
            * ry(0.21 * (t * 2.39 + 0.53 * side).sin())
            * rx(-0.242 * h + 0.124 * snap);

        // A travelling wave alternates across the carapace. Adjacent
        // feet are out of phase and travel at the speed of the terrain.
        for n in 0..4 {
            let at = 8 + 2 * (n + 4 * i);
            let phase = wave + n as f32 * 1.553 + i as f32 * PI;
            let (z, y) = stride(phase, 0.5 * distance(m), 0.453 + 0.077 * m.slow);
            let hip = link(b, p, 0, at).w_axis.truncate();
            let toe = claw_tip(side, n);
            let floor = m.hooves[if n < 2 { i + 2 } else { i }];
            let spread = 0.06 * m.speed * y;
            let goal =
                p[at + 1] + toe + vec3(side * spread, floor + 0.092 * y * m.speed, m.speed * z);
            let upper = p[at + 1] - p[at];
            // The broad shell leaves space at the edges. Sweep the knee
            // out as the supporting point comes up.
            let elbow = link(b, p, 0, at + 1).w_axis.truncate()
                + vec3(
                    side * 0.733 * spread,
                    0.39 * spread + 0.29 * floor,
                    m.speed * z * 0.311,
                );
            b[at] = limb::span(hip, upper, elbow - hip);
            b[at + 1] = limb::span(elbow, toe, goal - elbow);
        }
    }
}

fn silkmoth(b: &mut Pose, p: &Points, m: Motion, strike: f32) {
    let (t, h) = (m.t, m.windup);
    let amplitude = if m.portrait { 0.62 } else { 1. };
    let phase = t * (if m.portrait { 4.7 } else { 12.2 }) + m.phase * 0.34;
    let rise = (3.1 * t).sin();
    let bank = (t * 2.1).cos() * 0.122;
    let hover = amplitude * (0.095 * rise + 0.026 * phase.cos());
    b[0] = at(p[0]
        + vec3(
            0.,
            0.162 + hover + 0.193 * h - 0.128 * strike,
            0.577 * strike,
        ))
        * rx(-0.219 + 0.116 * rise + 0.322 * m.speed - 0.197 * h + 0.276 * strike)
        * rz(bank + 0.042 * phase.sin());
    b[1] = link(b, p, 0, 1) * rx(0.074 + 0.202 * h - 0.168 * strike) * ry((t * 3.3).sin() * 0.139);
    for i in 0..2 {
        let s = i as f32 * 2. - 1.;
        for pair in 0..2 {
            let j = 2 + 2 * pair + i;
            let lead = 1. - pair as f32 * 2.;
            let beat = phase + lead * 0.14;
            let spread = 0.354 + 0.504 * amplitude * beat.sin() + 0.23 * strike - 0.274 * h;
            b[j] = link(b, p, 0, j) * ry(s * spread) * rz(s * lead * (0.064 + 0.041 * spread));
            b[j + 8] = link(b, p, j, j + 8)
                * ry(-s * 0.437 * amplitude * beat.cos())
                * rz(lead * s * 0.036 * beat.sin())
                * rx(-0.104 * beat.cos());
        }
        let feather = 0.151 * (t * 6.2).sin() + 0.073 * phase.sin() + 0.142 * h;
        b[6 + i] = link(b, p, 1, 6 + i) * rz(s * feather) * rx(0.051 * rise);
        for pair in 0..3 {
            let j = 14 + pair * 2 + i;
            let sweep = (pair as f32 - 1.) * 0.079;
            let hang = (rise * 0.115 - 0.292 * strike) + sweep + 0.049 * (t * 6.2 + s).sin();
            b[j] = link(b, p, 0, j) * rx(hang) * rz(s * (0.064 * m.speed + 0.192 * h));
        }
    }
    b[20] = link(b, p, 0, 20) * ry(0.071 * (t * 3.46).cos()) * rx(0.125 * rise - 0.16 * h);
    b[21] = link(b, p, 20, 21) * rx(0.116 * (t * 3.1 - 0.82).sin());
}

fn waterfowl(b: &mut Pose, p: &Points, m: Motion, strike: f32) {
    let (t, speed, h) = (m.t, m.speed, m.windup);
    let breath = (t * 2.45).sin();
    // Waddle over the planted web, stretching the neck into a peck.
    let rock = (m.phase - 0.17).sin() * speed;
    b[0] = at(p[0]
        + vec3(
            -0.049 * rock,
            speed * 0.039 * (2. * m.phase).cos() + 0.009 * breath - h * 0.069,
            0.129 * strike - 0.022 * h,
        ))
        * rz(0.109 * rock)
        * rx(0.043 * m.phase.cos() * speed + strike * 0.143);
    let crane = 0.049 * breath - 0.367 * h + 0.718 * strike + 0.13 * speed;
    b[2] = link(b, p, 0, 2) * rx(crane) * rz(-0.116 * rock);
    b[12] = link(b, p, 2, 12) * rx(0.038 * (t * 2.45 - 0.88).sin() + 0.181 * h + 0.281 * strike);
    let turn = 0.171 * (t * 2.28).sin() * (1. - strike);
    b[1] = link(b, p, 12, 1)
        * rx(-0.877 * crane - 0.28 * strike + 0.048 * rock)
        * rz(0.065 * (t * 2.19).cos())
        * ry(turn);
    b[3] = link(b, p, 0, 3) * ry(-0.18 * rock + 0.058 * (t * 4.68).cos()) * rx(0.105 * breath);
    let honk = (t * 12.7).sin().max(0.) * (t * 1.52).cos().max(0.).powi(8);
    b[14] = link(b, p, 1, 14) * rx(0.083 * honk + 0.104 * h + 0.139 * strike);
    for i in 0..2 {
        let side = i as f32 * 2. - 1.;
        plant_bird(b, p, m, i, 0.359 + 0.178 * m.slow, 0.07 * strike, 0.094);
        let beat = t * 13.5;
        let open = 0.014
            + 0.028 * breath
            + 0.264 * speed
            + 0.912 * h
            + (0.984 + 0.284 * beat.cos()) * strike;
        b[8 + i] = link(b, p, 0, 8 + i) * ry(-side * open) * rz(side * (0.66 * open));
        b[10 + i] = link(b, p, 8 + i, 10 + i)
            * ry(-side * (open * 0.419 + 0.105 * strike * (beat - 1.6).cos()))
            * rx(0.043 * breath + 0.143 * open);
    }
}
fn plant_bird(
    b: &mut Pose,
    p: &Points,
    m: Motion,
    i: usize,
    contact: f32,
    advance: f32,
    raise: f32,
) {
    let j = 4 + 2 * i;
    let foot = 23 + i;
    let (reach, lift) = stride(m.phase + i as f32 * PI, distance(m), contact);
    let start = link(b, p, 0, j).w_axis.truncate();
    let height = raise * (1. - 0.41 * m.slow) * m.speed * lift;
    let goal = p[foot] + vec3(0., height + m.hooves[i], m.speed * reach + advance);
    let [hip, knee] = limb::solve(
        p[j + 1] - p[j],
        p[foot] - p[j + 1],
        start,
        goal,
        Vec3::NEG_Z,
        0.45,
    );
    b[j] = hip;
    b[j + 1] = knee;
    b[foot] = at(goal) * rx(height * 2.831);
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
        plant_bird(b, p, m, i, 0.359 + 0.167 * m.slow, 0.123 * strike, 0.119);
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
        let (reach, lift) = stride(phase, distance(m), 0.395 + 0.117 * m.slow);
        let start = link(b, p, 0, k).w_axis.truncate();
        let floor = (m.hooves[j % 2] * (6 - 3 * (j / 2)) as f32
            + m.hooves[j % 2 + 2] * (3 * (j / 2)) as f32)
            / 6.;
        let rise = 0.144 * s * lift * (1. - 0.41 * m.slow);
        let goal = p[k + 2]
            + vec3(0., floor + rise, s * reach)
            + if j < 2 {
                vec3(side * 0.082 * strike, strike * 0.198, strike * 0.478)
            } else {
                Vec3::Z * strike * 0.156
            };
        let pole = vec3(
            side * 0.59,
            1.,
            if j < 2 {
                0.176
            } else if j < 4 {
                0.
            } else {
                -0.176
            },
        );
        let [leg, claw] = limb::solve(
            p[k + 1] - p[k],
            p[k + 2] - p[k + 1],
            start,
            goal,
            pole,
            0.331,
        );
        b[k] = leg;
        b[k + 1] = claw;
        b[k + 2] = at(goal) * rz(-side * rise * 1.132);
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
    fn planted_feet_follow_distance_and_articulated_legs_return_to_ground() {
        for slow in [0., 0.35, 1.] {
            let m = Motion {
                slow,
                pace: pace(12),
                ..Default::default()
            };
            let length = distance(m);
            let coverage = 0.294 + 0.192 * slow;
            let (start, _) = stride(0., length, coverage);
            for k in 0..=96 {
                let u = k as f32 / 96.;
                let (z, y) = stride(TAU * u, length, coverage);
                assert!((0. ..=1.).contains(&y));
                if u <= coverage {
                    assert!(y < 0.0001 && (z + length * u - start).abs() < 0.0001);
                }
            }
            for t in [0., coverage, 1.] {
                let a = stride(TAU * t - 0.0001, length, coverage);
                let b = stride(TAU * t + 0.0001, length, coverage);
                assert!((a.0 - b.0).abs() < 0.001 && (a.1 - b.1).abs() < 0.001);
            }
        }
        let r = crate::content::Rules::read(&crate::assets::Assets::bundled().unwrap()).unwrap();
        for (id, p) in &r.pivots {
            let family = r.beasts.get(id).map_or(12, |a| a.1);
            let feet: &[usize] = match family {
                12 | 13 | 18 | 20 | 21 | 25 => &[4, 7, 10, 13],
                16 | 22 => &[23, 24],
                23 => &[4, 7, 10, 13, 16, 19],
                _ => continue,
            };
            for slow in [0., 1.] {
                for i in 0..=60 {
                    let t = i as f32 / 60.;
                    let base = Motion {
                        t: t * 7.,
                        phase: t * TAU,
                        slow,
                        pace: pace(family),
                        ..Default::default()
                    };
                    for motion in [
                        Motion { speed: 1., ..base },
                        Motion { cast: t, ..base },
                        Motion { windup: t, ..base },
                    ] {
                        let b = pose(family, p, motion);
                        for &j in feet {
                            let foot = b[j].w_axis.truncate();
                            let y = p[j][1];
                            assert!(
                                foot.y >= y - 0.001 && foot.y <= y + 0.25,
                                "{id} {i} {j} {foot:?}"
                            );
                            let parent = match family {
                                16 | 22 => 5 + 2 * (j - 23),
                                _ => j - 1,
                            };
                            let toe = b[parent].transform_point3(
                                Vec3::from_array(p[j]) - Vec3::from_array(p[parent]),
                            );
                            assert!(toe.distance(foot) < 0.001, "{id} {j} {foot:?} {toe:?}");
                        }
                    }
                }
            }
        }
    }
    #[test]
    fn eight_contacts_scuttle_without_crossing_the_ground() {
        let r = crate::content::Rules::read(&crate::assets::Assets::bundled().unwrap()).unwrap();
        for id in ["crab", "hermit", "fiddler"] {
            let hinges = &r.pivots[id];
            for k in 0..96 {
                let t = k as f32 / 96.;
                let m = Motion {
                    t: t * 6.,
                    phase: TAU * t,
                    pace: pace(17),
                    speed: 1.,
                    slow: t,
                    hooves: [0.046, -0.07, 0.029, -0.01],
                    ..Default::default()
                };
                let pose = pose(17, hinges, m);
                let mut planted = 0;
                for i in 0..2 {
                    let s = i as f32 * 2. - 1.;
                    for n in 0..4 {
                        let j = 8 + 2 * (4 * i + n);
                        let upper = Vec3::from_array(hinges[j + 1]) - Vec3::from_array(hinges[j]);
                        let knee = pose[j].transform_point3(upper);
                        assert!(knee.distance(pose[j + 1].w_axis.truncate()) < 0.0001);
                        let toe = pose[j + 1].transform_point3(claw_tip(s, n));
                        let y = toe.y - m.hooves[if n < 2 { i + 2 } else { i }];
                        assert!(
                            (0.0059..0.099).contains(&y),
                            "{id} leg {j} at {k} height {y}"
                        );
                        planted += usize::from(y < 0.0061);
                    }
                }
                assert!(planted >= 2);
            }
        }
    }

    #[test]
    fn provincial_creatures_survive_the_gait_and_attack_cycle() {
        let r = crate::content::Rules::read(&crate::assets::Assets::bundled().unwrap()).unwrap();
        for (id, points) in &r.pivots {
            let family = r.beasts.get(id).map_or(12, |a| a.1);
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
