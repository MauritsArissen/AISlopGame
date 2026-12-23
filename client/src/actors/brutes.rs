//! Upright opponents with their own proportions: ogres, packfolk, stone and
//! wood. The art compiler writes every pivot, so a long arm or a short leg
//! needs no numbers here. Joint 21 holds no skin. Its x names how they fight.
use super::{limb, pose::*, wilds};
use glam::{Mat4, Vec3, vec3};
use std::f32::consts::{PI, TAU};

const SLAM: i32 = 1;
const CLAWS: i32 = 2;
const THRUST: i32 = 3;

fn link(b: &Pose, p: &[Vec3; JOINTS], parent: usize, child: usize) -> Mat4 {
    b[parent] * Mat4::from_translation(p[child] - p[parent])
}
/// The angle of an arm away from the body in the sculpted rest pose.
fn spread(p: &[Vec3; JOINTS], shoulder: usize) -> f32 {
    let arm = p[shoulder + 2] - p[shoulder];
    arm.x.atan2(-arm.y)
}
pub(super) fn stand(b: &mut Pose, p: &[Vec3; JOINTS], m: Motion) {
    if let Some(kind) = super::wardens::style(p) {
        return super::wardens::perform(b, p, kind, m);
    }
    let style = p[21].x.round() as i32;
    let heavy = p[21].y;
    let (s, h, t) = (m.speed, m.windup, m.t);
    let breath = (t * 1.83).sin();
    let sway = (t * 0.61).sin();
    let step = m.phase;
    let run = s * (1. - 0.5 * m.slow);
    // `cast` falls from one to nothing. The blow lands early and the weight
    // takes the rest of the time to come back up.
    let after = 1. - m.cast;
    let drop = if m.cast > 0. {
        smooth(0., 0.2, after) * (1. - smooth(0.52, 1., after))
    } else {
        0.
    };
    let raise = h * (1. - drop);
    let sink = 0.035 * raise + 0.13 * drop;
    let twist = match style {
        SLAM => 0.,
        CLAWS => 0.34 * raise - 0.5 * drop,
        THRUST => 0.62 * raise - 0.46 * drop,
        _ => 0.42 * raise - 0.52 * drop,
    };
    let hips = p[0]
        + vec3(
            0.028 * sway * (1. - s) - 0.03 * s * step.sin(),
            0.006 * breath - sink + 0.035 * run * ((2. * step).cos() - 0.4),
            0.16 * drop - 0.1 * raise,
        );
    b[0] = Mat4::from_translation(hips)
        * ry(-0.13 * s * step.sin() - 0.35 * twist)
        * rz(0.03 * sway * (1. - s) + 0.055 * s * step.sin())
        * rx(0.09 * run + 0.1 * drop - 0.05 * raise);
    b[2] = link(b, p, 0, 2)
        * ry(0.24 * s * step.sin() + twist)
        * rz(-0.045 * sway * (1. - s) - 0.05 * s * step.sin())
        * rx(0.022 * breath + 0.08 * run - 0.3 * raise + 0.46 * drop);
    b[17] = link(b, p, 2, 17) * rx(-0.05 * run + 0.13 * raise - 0.24 * drop);
    let glance = (t * 0.93 + 0.8 * (t * 1.7).sin()).sin();
    let calm = (1. - h) * (1. - 0.6 * s) * if m.fighting { 0.3 } else { 1. };
    b[1] = link(b, p, 17, 1)
        * ry(0.3 * glance * calm - 0.6 * twist)
        * rz(0.05 * sway * calm)
        * rx(0.018 * breath - 0.05 * run + 0.1 * raise - 0.12 * drop);
    for j in 18..=19 {
        let side = if j == 18 { 1. } else { -1. };
        let flick = (t * 1.6 + side).cos().max(0.).powi(23);
        b[j] = link(b, p, 1, j)
            * rz(-side * (0.03 * breath - 0.35 * flick))
            * rx(-0.35 * h - 0.2 * drop);
    }
    b[20] = link(b, p, 1, 20) * rx(0.02 + 0.012 * breath + 0.05 * run + 0.34 * h + 0.3 * drop);

    for i in 0..2 {
        let side = i as f32 * 2. - 1.;
        let lead = i == 0;
        let j = 3 + 3 * i;
        let swing = side * s * step.sin();
        // Broad bodies carry their arms further from the ribs.
        let ajar = 0.11 + 0.17 * heavy;
        let armed = !matches!(style, SLAM | CLAWS);
        let (mut reach, mut open, mut bend, mut wrist) = if lead && armed {
            (-0.24 + 0.36 * swing, ajar + 0.05, 1.02 - 0.1 * swing, 0.)
        } else {
            (
                -0.06 + 0.52 * swing,
                ajar,
                0.42 + 0.3 * s - 0.24 * swing,
                0.06,
            )
        };
        reach += 0.016 * breath;
        let blend =
            |from: f32, up: f32, down: f32| from + (up - from) * raise + (down - from) * drop;
        match (style, lead) {
            (SLAM, _) => {
                reach = blend(reach, -2.72, -0.92);
                open = blend(open, 0.3, 0.13);
                bend = blend(bend, 0.78, 0.16);
            }
            (CLAWS, true) => {
                reach = blend(reach, -1.9, -1.12);
                open = blend(open, 0.95, -0.3);
                bend = blend(bend, 1.1, 0.5);
            }
            (CLAWS, false) => {
                reach = blend(reach, -1.25, -0.5);
                open = blend(open, 0.8, 0.5);
                bend = blend(bend, 1.2, 0.9);
            }
            (THRUST, true) => {
                reach = blend(reach, 0.42, -1.3);
                open = blend(open, 0.42, 0.06);
                bend = blend(bend, 1.72, 0.18);
                wrist = blend(wrist, 0.12, 1.0);
            }
            (_, true) => {
                reach = blend(reach, -2.5, -0.98);
                open = blend(open, 0.42, 0.02);
                bend = blend(bend, 1.22, 0.24);
                wrist = blend(wrist, 0.2, -0.32);
            }
            (_, false) => {
                reach = blend(reach, -0.95, 0.36);
                open = blend(open, 0.5, 0.55);
                bend = blend(bend, 0.75, 0.9);
            }
        }
        if m.portrait {
            reach = -0.12;
            open = ajar;
            bend = 0.4;
        }
        let rest = spread(p, j);
        b[j] = link(b, p, 2, j) * rx(reach) * rz(side * open) * rz(-rest);
        // The elbow is a hinge across the limb, wherever the arm rests.
        b[j + 1] = link(b, p, j, j + 1) * rz(rest) * rx(-bend) * rz(-rest);
        b[j + 2] = link(b, p, j + 1, j + 2) * rz(rest) * rx(wrist) * rz(-rest);

        let k = 9 + 3 * i;
        let (z, y) = stride_of(m, step + if lead { 0. } else { PI }, 1.);
        let floor = 0.5 * (m.hooves[i] + m.hooves[i + 2]);
        let brace = if lead { -0.09 } else { 0.13 } * (raise + drop);
        let lift = (0.1 + 0.05 * (1. - heavy)) * y * s;
        let goal = p[k + 2] + vec3(side * 0.03 * (raise + drop), floor + lift, z * s + brace);
        let start = link(b, p, 0, k).w_axis.truncate();
        let [thigh, shin] = limb::solve(
            p[k + 1] - p[k],
            p[k + 2] - p[k + 1],
            start,
            goal,
            vec3(side * 0.24, 0., 1.),
            0.5,
        );
        b[k] = thigh;
        b[k + 1] = shin;
        b[k + 2] = Mat4::from_translation(goal) * rx((2.6 * lift).min(0.5));
    }
    // Cloth and tails lag behind the hips that carry them.
    let lag = (step - 0.7).sin() * s;
    b[15] = link(b, p, 0, 15)
        * rx(-0.05 * run - 0.03 * breath - 0.16 * lag.abs() - 0.12 * drop)
        * rz(0.07 * lag);
    b[16] = link(b, p, 0, 16)
        * rx(0.16 * run + 0.03 * breath + 0.12 * lag.abs())
        * ry(0.12 * (t * 1.3).sin() + 0.16 * lag);
    for (n, j) in [22, 23].into_iter().enumerate() {
        let from = if j == 22 { 16 } else { 22 };
        let k = n as f32 + 1.;
        b[j] = link(b, p, from, j)
            * ry(0.17 * (t * 1.3 - 0.8 * k).sin() + 0.2 * s * (step - 0.7 - 0.7 * k).sin())
            * rx(0.05 * (t * 1.9 - k).cos());
    }
}
/// Two feet share the weight. Each is on the ground a little over half of
/// the time while walking and a little under half of it while running.
pub(super) fn stride_of(m: Motion, phase: f32, share: f32) -> (f32, f32) {
    wilds::pad(m, phase.rem_euclid(TAU), share, 0.44 + 0.14 * m.slow)
}
