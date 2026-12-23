//! Fire with weight to it. It rolls, it goes off, and it leaves soot.
use super::{super::brush::*, Cast, glint};
use crate::content::Act;
use glam::{Vec3, Vec3Swizzles, vec3};
use std::f32::consts::{PI, TAU};

const SOOT: Vec3 = vec3(0.09, 0.062, 0.058);
const COAL: Vec3 = vec3(0.17, 0.12, 0.11);

/// Tongues that leave a body in every direction and curl upwards.
fn tongues(b: &mut Brush, at: Vec3, r: f32, s: &Cast, t: f32, n: usize) {
    if !(0.0..1.).contains(&t) {
        return;
    }
    let k = fade(t);
    for i in 0..n {
        let d = (radial(i as f32 * 2.39996) + Vec3::Y * (hash(i + 3) * 1.5 - 0.4)).normalize();
        let fly = |t: f32| at + d * r * rush(t * 1.5) * (0.5 + 0.6 * hash(i)) + Vec3::Y * r * t * t * 0.7;
        let hot = s.c.lerp(s.heart, fade(t * 2.4));
        b.puff(fly(t), r * (0.24 + 0.3 * rush(t)) * (0.4 + 0.6 * k), hot * k, i);
        if i % 2 == 0 {
            let smoke = fly(t) + Vec3::Y * r * 0.35 * t;
            b.haze(smoke, r * (0.2 + 0.4 * t), SOOT, i + 7, pulse(t) * 0.6);
        }
    }
}
/// Clods and cinders thrown out of the ground.
fn rubble(b: &mut Brush, at: Vec3, r: f32, c: Vec3, t: f32, n: usize) {
    if !(0.0..1.).contains(&t) {
        return;
    }
    let k = fade(t);
    for i in 0..n {
        let d = radial(i as f32 * 2.39996) * (0.4 + 0.7 * hash(i)) + Vec3::Y * (0.7 + hash(i + 5));
        let p = at + d * r * rush(t * 1.2) - Vec3::Y * r * t * t * 1.9;
        b.petal(p, d + radial(t * 9. + i as f32), (0.17 * k, 0.055), COAL, k, 1.1);
        b.flare(p, 0.16 * k, c * k * 0.8);
    }
}
/// A ball that turns as it flies. The slow one is as tall as its caster.
pub fn fireball(b: &mut Brush, s: &Cast) {
    let great = s.spell.act == Act::Finish;
    let size = if great { 1.75 } else { 1. };
    let u = s.flown();
    let bow = b.up * if great { 0.75 } else { 0.32 };
    let path = |u: f32| s.at(u) + bow * pulse(u);
    if s.after() < 0.05 {
        b.trail(path, u - 0.75, u, 0.27 * size, s.c * 0.9);
        b.trail(path, u - 0.4, u, 0.12 * size, s.heart);
        let at = path(u);
        for i in 0..9 {
            // What it loses on the way: flame first, soot behind it.
            let v = u - i as f32 * 0.055;
            if v <= 0. {
                continue;
            }
            let k = 1. - i as f32 / 9.;
            let off = (b.right * (hash(i) - 0.5) + b.up * (hash(i + 9) - 0.3)) * 0.34 * size;
            b.puff(path(v) + off * (1. - k), 0.46 * size * k, s.c * k, i);
            if i > 3 {
                b.haze(path(v) + off * 1.5, 0.34 * size, SOOT, i, 0.45 * k);
            }
        }
        for i in 0..5 {
            let turn = i as f32 * TAU / 5. + s.t * 17.;
            let d = (b.right * turn.cos() + b.up * turn.sin()) * 0.15 * size;
            b.puff(at + d, 0.31 * size, s.c.lerp(s.heart, 0.55), i + 11);
        }
        b.flare(at, 0.85 * size, s.c);
        b.flare(at, 0.38 * size, s.heart);
    }
    let t = s.after() * if great { 1.05 } else { 1.5 };
    if t <= 0. {
        return;
    }
    b.burst(s.body, s.foot, 0.95 * size, s.c, s.heart, t);
    tongues(b, s.body, 0.95 * size, s, t, if great { 15 } else { 8 });
    b.embers(s.foot, 0.7 * size, 2.2 * size, s.c, s.heart, t, if great { 30 } else { 14 });
    if great {
        let hot = s.c.lerp(s.heart, fade(t * 3.));
        b.crack(s.foot, 2.5 * rush(t * 4.), hot, fade(t) * 0.9, 14);
        b.shock(s.foot, 3.1 * rush(t * 2.), s.c * fade(t * 1.4) * 0.7);
        b.kick(s.foot, 1.5, t / 0.9, 11);
        rubble(b, s.foot, 1.7, s.c, t, 13);
    }
}
/// A snap of the fingers. Aimed, it bites one body. Raised, it runs out over
/// the ground as a ring of small fires.
pub fn flash(b: &mut Brush, s: &Cast) {
    if s.spell.act != Act::Raise {
        let u = s.flown();
        if u < 1. {
            b.trail(|u| s.at(u), u - 0.8, u, 0.12, s.heart);
            glint(b, s.at(u), 0.5, s.heart, 1.);
        }
        let t = s.after() * 2.;
        if !(0.0..1.).contains(&t) {
            return;
        }
        let k = fade(t);
        glint(b, s.body, 1.5 * fade(t * 2.6), s.heart, k);
        b.flare(s.body, 1.7 * fade(t * 3.), s.heart);
        b.flare(s.body, 1.3 * k, s.c * k);
        for i in 0..10 {
            let a = i as f32 * TAU / 10. + 0.3;
            let d = b.right * a.cos() + b.up * a.sin();
            let far = 0.3 + 1.05 * rush(t * 3.) * (0.7 + 0.5 * hash(i));
            let size = (0.52 * k, 0.085 * k);
            b.plume(s.body + d * far, d, size, s.c.lerp(s.heart, k), k, 1.5);
        }
        tongues(b, s.body, 0.6, s, t, 6);
        b.embers(s.foot, 0.55, 2., s.c, s.heart, t, 11);
        return;
    }
    let t = s.t / 1.2;
    if t >= 1. {
        return;
    }
    let k = fade(t);
    let r = s.r.max(1.8);
    let front = r * rush(t * 1.7);
    b.flare(s.foot + Vec3::Y * 0.9, 1.9 * fade(t * 4.), s.heart);
    b.shock(s.foot, front, s.c * k * 0.6);
    let n = (r * 2.4).clamp(9., 26.) as usize;
    for i in 0..n {
        let turn = i as f32 * TAU / n as f32;
        let p = b.t.point((s.foot + radial(turn) * front * (0.9 + 0.1 * hash(i))).xz());
        let high = 0.45 + 0.55 * hash(i + 4);
        for j in 0..3 {
            let up = Vec3::Y * high * (0.2 + 0.38 * j as f32) * (0.5 + k);
            let hot = s.heart.lerp(s.c, j as f32 * 0.5) * k;
            b.puff(p + up, (0.46 - 0.11 * j as f32) * (0.35 + 0.65 * k), hot, i * 3 + j);
        }
        if i % 3 == 0 {
            b.flare(p + Vec3::Y * 0.4, 0.7 * k, s.c * k * 0.7);
        }
    }
    b.embers(s.foot, front * 0.8, 2.4, s.c, s.heart, t, 22);
}
/// Everything goes off at once. A blunt arrowhead brings its own arrow.
pub fn blast(b: &mut Brush, s: &Cast) {
    let blunt = s.spell.act == Act::Shot;
    let u = s.flown();
    if blunt && u < 1. {
        let (tail, head) = (s.at(u - 0.12), s.at(u));
        b.strip(tail, head, 0.022, 0.02, vec3(0.47, 0.264, 0.137), false);
        b.gem(head, s.way(), 0.17, 0.12, vec3(0.45, 0.47, 0.52));
        b.trail(|u| s.at(u), u - 0.5, u, 0.17, s.c * 0.8);
        return;
    }
    let t = s.after() * if blunt { 1.7 } else { 1.15 };
    if !(0.0..1.).contains(&t) {
        return;
    }
    let k = fade(t);
    let r = if blunt { 1.5 } else { s.r.max(2.5) * 0.62 };
    b.flare(s.body, r * 1.7 * fade(t * 3.5), s.heart);
    b.burst(s.body, s.foot, r * 0.75, s.c, s.heart, t);
    b.kick(s.foot, r * 0.7, t, 12);
    if blunt {
        // The blow comes out on the other side of them.
        let way = s.way();
        let side = way.cross(Vec3::Y).normalize_or(b.right);
        for i in 0..3 {
            let wide = (0.45 + 0.4 * i as f32) * rush(t * 3.);
            let at = s.body + way * (0.3 + 0.75 * i as f32) * rush(t * 2.);
            b.slash(at, side * wide, Vec3::Y * wide, 0.13, s.c * k * 0.8, i as f32, TAU);
        }
        return;
    }
    // One dark breath in, then out.
    b.shell(s.body, r * rush(t * 3.), r * rush(t * 3.), s.c, k * 0.55, 5);
    tongues(b, s.body, r, s, t, 17);
    rubble(b, s.foot, r, s.c, t, 15);
    b.crack(s.foot, r * 1.5 * rush(t * 5.), s.c.lerp(s.heart, fade(t * 3.)), k, 8);
    b.shock(s.foot, s.r.max(2.5) * rush(t * 1.9), s.c * k * 0.8);
    b.pillar(s.foot, 5., 0.7 * fade(t * 2.), s.c * fade(t * 2.));
}
/// A wall of heat rolls away from the open palm.
pub fn fan(b: &mut Brush, s: &Cast) {
    let t = s.t / 0.95;
    if t >= 1. {
        return;
    }
    let k = fade(t);
    let ahead = s.hand - s.feet;
    let ahead = vec3(ahead.x, 0., ahead.z).normalize_or(Vec3::Z);
    let facing = ahead.x.atan2(ahead.z);
    let r = s.r.max(4.);
    b.flare(s.hand, 1.5 * fade(t * 4.), s.heart);
    for row in 0..3 {
        let front = r * rush(t * 1.5 - 0.13 * row as f32);
        if front <= 0.05 {
            continue;
        }
        let n = 9 + row * 2;
        for i in 0..n {
            let turn = facing + ((i as f32 + 0.5) / n as f32 - 0.5) * PI * 0.86;
            let d = vec3(turn.sin(), 0., turn.cos());
            let near = front * (0.92 + 0.1 * hash(i + row * 11));
            let p = b.t.point((s.feet + d * near).xz());
            let roll = Vec3::Y * (0.35 + 0.55 * hash(i + row * 7) + 0.8 * t);
            let hot = s.heart.lerp(s.c, (0.35 * row as f32 + t).min(1.)) * k;
            b.puff(p + roll, (0.55 + 0.75 * t) * (0.4 + 0.6 * k), hot, i + row * 13);
            if row == 2 {
                b.haze(p + roll * 1.6, 0.7 + 0.8 * t, SOOT, i, pulse(t) * 0.55);
            }
            if row == 0 && i % 2 == 0 {
                // Dust is dragged along the ground underneath.
                let from = b.t.point((s.feet + d * near * 0.7).xz()) + Vec3::Y * 0.15;
                b.gleam(from, p + Vec3::Y * 0.2, 0.08, s.c, k * 0.7);
            }
        }
    }
    b.embers(s.feet + ahead * r * 0.5, r * 0.5, 2.5, s.c, s.heart, t, 26);
}
/// It takes its time to get there. Then it will not leave.
pub fn moth(b: &mut Brush, s: &Cast) {
    let u = s.flown();
    let (up, right) = (b.up, b.right * 0.3);
    let wander = |u: f32| {
        let bob = up * (0.55 * pulse(u) + 0.13 * (u * 21.).sin());
        s.at(u) + bob + right * (u * 13.).sin() * pulse(u)
    };
    if u < 1. {
        b.trail(wander, u - 0.5, u, 0.08, s.c);
        flutter(b, wander(u), 0.36, s.c, s.heart, s.t);
        return;
    }
    let t = s.after() / 1.2;
    if t < 1. {
        let turn = s.after() * 5.2;
        let at = s.body + radial(turn) * 0.85 + Vec3::Y * (0.35 + 0.18 * (turn * 1.7).sin());
        flutter(b, at, 0.36 * fade((t - 0.7) * 3.3), s.c, s.heart, s.t);
        b.embers(s.foot, 0.7, 1.8, s.c, s.heart, t, 12);
    }
}
/// Two pairs of glowing wings on a dark body.
pub fn flutter(b: &mut Brush, at: Vec3, size: f32, c: Vec3, heart: Vec3, time: f32) {
    if size <= 0.02 {
        return;
    }
    let beat = 0.35 + 0.65 * (time * 26.).sin().abs();
    for side in [-1., 1.] {
        let out = b.right * side * beat;
        b.plume(at, out + b.up * 0.75, (size * 1.25, size * 0.46), c, 1.1, 0.7);
        b.plume(at, out - b.up * 0.5, (size * 0.85, size * 0.36), c.lerp(heart, 0.5), 1., 0.7);
    }
    b.petal(at - b.up * size * 0.5, b.up, (size, size * 0.13), SOOT, 1., 1.);
    b.flare(at, size * 1.9, c * 0.55);
}
