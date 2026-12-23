//! The knives. Nothing here glows without a reason: steel, sparks, dust,
//! smoke, chain and glass.
use super::{super::brush::*, Cast};
use glam::{Vec3, Vec3Swizzles, vec3};
use std::f32::consts::TAU;

const NIGHT: Vec3 = vec3(0.1, 0.075, 0.15);
const IRON: Vec3 = vec3(0.4, 0.43, 0.5);

/// Four thin rays from one point of polished metal.
pub fn glint(b: &mut Brush, at: Vec3, r: f32, c: Vec3, k: f32) {
    let (x, y) = (b.right * r, b.up * r * 0.72);
    b.gleam(at - x, at + x, 0.05 * r.sqrt(), c, k);
    b.gleam(at - y, at + y, 0.045 * r.sqrt(), c, k);
    b.flare(at, r * 0.5, c * k * 0.8);
}
/// What a blade does to a body. It follows the real path of the edge, and a
/// point that was driven straight in leaves a star instead of a line.
pub fn strike(b: &mut Brush, s: &Cast, size: f32, t: f32) {
    if t < 0. {
        return;
    }
    let c = FOAM.lerp(s.c, 0.34);
    if s.stabbed() {
        let k = fade(t / 0.24);
        let way = s.way();
        glint(b, s.body, 0.95 * size * rush(t * 9.), c, k);
        b.gleam(
            s.body - way * 1.3,
            s.body + way * 0.8 * size,
            0.07 * size,
            c,
            k,
        );
        b.grind(s.body, -way * 0.8, 0.85 * size, t / 0.42, 10);
        b.drops(s.body, way * 0.5, 0.75 * size, t / 0.5, 7);
    } else {
        let way = s.stroke(b);
        b.cut(s.body, way, 1.02 * size, 0.095 * size, c, t / 0.34);
        b.grind(s.body, way, 0.9 * size, t / 0.44, 10);
        b.drops(s.body, way, 0.85 * size, t / 0.52, 7);
    }
}
pub fn slash(b: &mut Brush, s: &Cast) {
    strike(b, s, 1., s.t);
    b.kick(s.foot, 0.42, s.t / 0.55, 3);
}
/// Gone here, there behind them.
pub fn backstab(b: &mut Brush, s: &Cast) {
    let t = s.t;
    let gone = fade(t / 0.95);
    for i in 0..11 {
        let d = radial(i as f32 * 2.39996) * (0.2 + 0.5 * rush(t * 1.6));
        let p = s.feet + d + Vec3::Y * (0.15 + 1.6 * hash(i + 3) + 0.5 * t);
        b.haze(p, 0.45 + 0.4 * rush(t), NIGHT, i, 0.9 * gone);
    }
    let k = fade(t / 0.2);
    for i in 0..6 {
        let off = b.right * (hash(i) - 0.5) * 0.7 + Vec3::Y * (0.4 + 0.24 * i as f32);
        let (a, z) = (s.feet + off, s.foot + off);
        let head = a.lerp(z, rush(t * 9.));
        b.gleam(a.lerp(head, 0.35), head, 0.05, FOAM.lerp(s.c, 0.6), k * 0.7);
    }
    let c = FOAM.lerp(s.c, 0.3);
    for (i, side) in [-1., 1.].into_iter().enumerate() {
        let at = s.body + b.right * side * 0.2 + b.up * 0.12;
        let way = (b.right * -side * 0.32 - b.up).normalize();
        b.cut(at, way, 0.98, 0.1, c, (t - 0.02 * i as f32) / 0.34);
    }
    b.grind(s.body, -Vec3::Y, 1., t / 0.45, 13);
    b.drops(s.body, -Vec3::Y * 0.4, 1., t / 0.55, 10);
    b.kick(s.foot, 0.75, t / 0.6, 6);
}
/// Both knives through the middle. The more openings, the harder it bites.
pub fn cross(b: &mut Brush, s: &Cast) {
    let size = 1. + 0.5 * s.spent;
    let c = FOAM.lerp(s.c, 0.3);
    for (i, side) in [1., -1.].into_iter().enumerate() {
        let t = s.t - 0.045 * i as f32;
        let way = (b.right * side * 0.78 - b.up * 0.66).normalize();
        b.cut(s.body, way, 1.02 * size, 0.115 * size, c, t / 0.4);
        if s.spent > 0.7 {
            // The cut stays hot for a moment.
            let k = pulse((t / 0.75).clamp(0., 1.).sqrt()) * 0.55;
            let d = way * 0.8 * size;
            b.gleam(s.body - d, s.body + d, 0.055, s.c, k);
        }
        let n = (7. + 8. * s.spent) as usize;
        b.grind(s.body, way, size, t / 0.5, n);
        b.drops(s.body, way, size, t / 0.6, n);
    }
    b.flare(s.body, 1.1 * size, s.heart * fade(s.t / 0.12) * 0.8);
    b.kick(s.foot, 0.7 * size, s.t / 0.65, 5);
}
/// In low, out high, and it keeps running.
pub fn vein(b: &mut Brush, s: &Cast) {
    let size = 1. + 0.4 * s.spent;
    let way = (b.up + b.right * 0.36).normalize();
    let c = FOAM.lerp(s.c, 0.42);
    b.cut(
        s.body - b.up * 0.1,
        way,
        1.2 * size,
        0.11 * size,
        c,
        s.t / 0.36,
    );
    b.grind(s.body, way, 0.9 * size, s.t / 0.42, 8);
    for i in 0..3 {
        let t = (s.t - 0.05 * i as f32) / 0.6;
        let at = s.body + way * (i as f32 * 0.3 - 0.2);
        b.drops(at, way * 1.2, size, t, 6);
    }
    for i in 0..9 {
        let u = s.t * 1.7 - i as f32 * 0.13;
        if (0.0..1.).contains(&u) {
            let p = s.body
                + b.right * (hash(i) - 0.5) * 0.4
                + b.up * (0.25 - 1.2 * u * u) * (0.6 + hash(i + 4));
            let k = pulse(u);
            b.petal(p, Vec3::Y, (0.13, 0.022), vec3(0.4, 0.015, 0.03), k, 1.6);
        }
    }
}
/// Two points in, a red thread between them and the hand, and then out.
pub fn sever(b: &mut Brush, s: &Cast) {
    let c = FOAM.lerp(s.c, 0.3);
    let size = 1. + 0.35 * s.spent;
    let k = fade(s.t / 0.2);
    glint(b, s.body, 1.05 * rush(s.t * 9.), c, k);
    b.grind(s.body, -s.way(), 0.8, s.t / 0.35, 8);
    let rip = s.t - 0.2;
    if rip < 0.05 {
        let sag = |u: f32| s.at(u) - Vec3::Y * 0.12 * pulse(u);
        let red = s.c.lerp(s.heart, 0.2);
        for i in 0..6 {
            let u = |i: usize| i as f32 / 6.;
            b.gleam(sag(u(i) - 0.05), sag(u(i + 1) + 0.05), 0.022, red, 0.9);
        }
        return;
    }
    for side in [-1., 1.] {
        let way = (b.right * side + b.up * 0.16).normalize();
        let at = s.body + way * 0.55 * size;
        b.cut(at, way, 0.95 * size, 0.13 * size, c, (rip - 0.05) / 0.4);
        b.grind(s.body, way * 1.3, 1.1 * size, rip / 0.5, 13);
        b.drops(s.body, way * 1.3, 1.1 * size, rip / 0.6, 12);
    }
    b.flare(s.body, 1.5 * size, s.heart * fade(rip / 0.16));
    b.kick(s.foot, 0.95 * size, rip / 0.7, 7);
}
/// Steel meets steel in front of the chest.
pub fn guard(b: &mut Brush, s: &Cast) {
    let at = s.hand - Vec3::Y * 0.2;
    let c = FOAM.lerp(s.c, 0.25);
    glint(b, at, 1.05 * rush(s.t * 9.), c, fade(s.t / 0.3));
    b.grind(at, Vec3::Y * 0.6, 0.8, s.t / 0.55, 15);
    for side in [-1., 1.] {
        // Light runs along both edges.
        let way = (b.right * side * 0.55 + b.up * 0.84).normalize();
        let u = (s.t - 0.12) / 0.4;
        if (0.0..1.).contains(&u) {
            let p = at + way * (u * 0.62 - 0.28);
            b.gleam(p - way * 0.14, p + way * 0.14, 0.04, FOAM, pulse(u));
        }
    }
    b.kick(s.feet, 0.62, s.t / 0.6, 5);
}
/// Three cuts through the air, too quick to follow.
pub fn flurry(b: &mut Brush, s: &Cast) {
    let c = FOAM.lerp(s.c, 0.4);
    let at = s.feet + Vec3::Y * 1.25;
    let ways = [
        b.right * 0.8 - b.up * 0.6,
        -b.right * 0.85 - b.up * 0.4,
        b.right * 0.2 + b.up,
    ];
    for (i, way) in ways.into_iter().enumerate() {
        let t = (s.t - 0.17 * i as f32) / 0.3;
        let at = at + (s.hand - at).normalize_or_zero() * 0.75;
        b.cut(at, way.normalize(), 0.95, 0.07, c, t);
    }
    b.kick(s.feet, 0.6, s.t / 0.6, 5);
}
/// A real chain with a barbed head, out and back.
pub fn hook(b: &mut Brush, s: &Cast) {
    let out = s.flown();
    let back = fade((s.after() - 0.1) * 2.9);
    let reach = if out < 1. { rush(out) } else { back };
    if reach > 0.03 {
        let way = s.way();
        let up = b.up;
        let slack = |u: f32| {
            let wave = (u * 17. - s.t * 34.).sin() * 0.1 * fade(out) * u * (1. - u) * 4.;
            s.at(u * reach) + up * wave - Vec3::Y * 0.24 * pulse(u) * (1. - out)
        };
        let count = (s.hand.distance(s.at(reach)) / 0.135).clamp(3., 96.) as usize;
        for i in 0..count {
            let u = |k: f32| (i as f32 + k) / count as f32;
            let (p, q) = (slack(u(-0.12)), slack(u(1.12)));
            let side = (q - p).cross(b.forward).normalize_or_zero() * 0.032;
            if i % 2 == 0 {
                for side in [side, -side] {
                    b.strip(p + side, q + side, 0.013, 0.013, IRON, false);
                }
                b.strip(p - side, p + side, 0.013, 0.013, IRON * 0.8, false);
                b.strip(q - side, q + side, 0.013, 0.013, IRON * 1.2, false);
            } else {
                b.strip(p, q, 0.017, 0.017, IRON * 0.7, false);
            }
        }
        let tip = slack(1.);
        let iron = IRON * 1.3;
        b.strip(tip, tip + way * 0.2, 0.035, 0.04, iron, false);
        for side in [-1., 1.] {
            let bend = tip + way * 0.24 + up * side * 0.17;
            b.strip(tip + way * 0.17, bend, 0.04, 0.032, iron, false);
            b.petal(bend, -way * 0.8 + up * side, (0.2, 0.05), iron, 1., 1.4);
        }
        b.gleam(tip, tip + way * 0.3, 0.03, FOAM, 0.7);
        if s.after() > 0.1 {
            // Heels dragging over the ground.
            let p = b.t.point(tip.xz());
            b.dust(p, 0.7, 0.6 * back, 3);
            for i in 0..6 {
                let d = radial(i as f32 * 2.4) * 0.35 - way * 0.12 * i as f32;
                let p = p + d + Vec3::Y * 0.15;
                b.haze(p, 0.42, vec3(0.46, 0.39, 0.31), i, 0.5 * back);
            }
        }
    }
    strike(b, s, 1., s.after());
}
/// Every crow on the roofs at once, and the knives in between.
pub fn crows(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.05;
    if t >= 1. {
        return;
    }
    let quick = fade(s.t / 0.42);
    let c = FOAM.lerp(s.c, 0.3);
    for (i, r) in [1.35, s.r * 0.62, s.r * 0.95].into_iter().enumerate() {
        let at = s.feet + Vec3::Y * (1.05 - 0.22 * i as f32);
        let r = r * (0.65 + 0.35 * rush(s.t * 6.));
        let turn = -s.t * 19. + i as f32 * 2.1;
        b.slash(
            at,
            Vec3::X * r,
            Vec3::Z * r,
            0.2,
            c * quick * 0.8,
            turn,
            4.2,
        );
    }
    b.kick(s.feet, s.r * 0.62, s.t / 0.8, 11);
    let k = pulse(t.sqrt());
    for i in 0..17 {
        let turn = i as f32 * TAU / 17. * 2.;
        let r = 0.5 + s.r * 0.95 * rush(t) * (0.5 + 0.5 * hash(i));
        let at =
            s.feet + radial(turn - t * 3.4) * r + Vec3::Y * (0.5 + 1.6 * hash(i + 6) + 1.5 * t * t);
        crow(b, at, 0.5 * k.sqrt(), t * 33. + i as f32 * 1.7);
    }
    for i in 0..15 {
        let u = (t * 1.25 + hash(i)).fract();
        let d = radial(i as f32 * 2.39996 - t) * s.r * hash(i + 8).sqrt() * 0.9;
        let p = s.feet + d + Vec3::Y * 2.1 * (1. - u);
        let lean = radial(u * 7. + i as f32) + Vec3::Y * 0.2;
        b.petal(
            p,
            lean,
            (0.24, 0.045),
            vec3(0.05, 0.04, 0.08),
            pulse(u) * k,
            0.8,
        );
    }
}
fn crow(b: &mut Brush, at: Vec3, span: f32, beat: f32) {
    let flap = beat.sin();
    let ink = vec3(0.045, 0.038, 0.075);
    for side in [-1., 1.] {
        let x = b.right * side;
        let elbow = at + (x * 0.4 + b.up * (0.16 + 0.3 * flap)) * span;
        b.strip(at, elbow, 0.09 * span, 0.1 * span, ink, false);
        for i in 0..4 {
            let f = i as f32 / 3.;
            let way = x * (1. - 0.62 * f) + b.up * (0.5 * flap - 0.15 - 0.75 * f);
            let long = span * (0.72 - 0.22 * f);
            let root = elbow.lerp(at, f * 0.6);
            b.petal(root, way, (long, 0.12 * span), ink, 1., 0.7);
        }
    }
    let nose = (b.right * 0.5 + b.up * 0.2).normalize();
    b.petal(
        at - nose * 0.3 * span,
        nose,
        (0.75 * span, 0.12 * span),
        ink * 1.3,
        1.,
        0.6,
    );
}
/// The street sees a cloak fold, and then only smoke.
pub fn vanish(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.35;
    if t >= 1. {
        return;
    }
    let k = fade(t) * (s.t * 9.).min(1.);
    for i in 0..19 {
        let a = i as f32 * 2.39996 + t * 2.4;
        let d = radial(a) * (0.15 + 1.05 * rush(t * 1.5) * hash(i + 2).sqrt());
        let p = s.feet + d + Vec3::Y * (0.12 + 1.5 * hash(i + 3) * (0.5 + 0.7 * rush(t)));
        let ink = NIGHT.lerp(s.c * 0.25, 0.4 * hash(i));
        b.haze(p, 0.5 + 0.55 * rush(t), ink, i, k * 1.2);
    }
    // The hem of the cloak goes round once and closes.
    let close = fade(s.t / 0.5);
    for i in 0..12 {
        let a = i as f32 * TAU / 12. - s.t * 9.;
        let r = 0.35 + 0.75 * close;
        let p = s.feet + radial(a) * r + Vec3::Y * (0.35 + 0.5 * close);
        let way = radial(a - 1.9) + Vec3::Y * (0.9 - close);
        let dye = vec3(0.13, 0.05, 0.2) * (0.7 + 0.6 * hash(i));
        b.petal(p, way, (0.95 * close.sqrt(), 0.2), dye, close * 1.4, 0.8);
    }
    b.kick(s.feet, 0.8, s.t / 0.7, 5);
}
/// A coat of darkness that stays on.
pub fn wall(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.2;
    if t >= 1. {
        return;
    }
    let f = pulse(t.sqrt());
    for i in 0..18 {
        let u = (t * 1.1 + hash(i)).fract();
        let a = i as f32 * 2.39996 + t * 4.5;
        let p = s.feet + radial(a) * (0.95 - 0.35 * u) + Vec3::Y * (0.1 + 2. * u);
        let ink = NIGHT.lerp(s.c * 0.3, 0.35);
        b.haze(p, 0.52, ink, i, f * pulse(u) * 1.3);
    }
    let at = s.feet + Vec3::Y * 1.05;
    b.shell(at, 0.98, 1.24, s.c * 0.6, f * 0.3, 3);
}
/// One point of light runs along the blade and rings at its tip.
pub fn edge(b: &mut Brush, s: &Cast) {
    let c = FOAM.lerp(s.c, 0.35);
    let t = s.t / 0.55;
    if t < 1. {
        let r = 1.15 * pulse(t.sqrt());
        glint(b, s.hand, r, c, fade(t * t));
        let turn = t * 1.4 + 0.785;
        let d = (b.right * turn.cos() + b.up * turn.sin()) * r * 0.45;
        b.gleam(s.hand - d, s.hand + d, 0.03, s.c, fade(t));
    }
    let k = pulse((s.t / 1.1).clamp(0., 1.));
    for i in 0..7 {
        let a = i as f32 * TAU / 7. + s.t * 2.;
        let p = s.feet + radial(a) * 0.55 + Vec3::Y * 0.2;
        b.haze(p, 0.42, NIGHT, i, 0.7 * k);
    }
    b.embers(s.feet, 0.5, 1.9, s.c, s.heart, s.t / 1.1, 7);
}
pub fn caltrops(b: &mut Brush, s: &Cast) {
    let u = s.flown();
    let after = s.after().max(0.);
    let k = fade((after - 0.5) * 1.3);
    for i in 0..23 {
        let d = radial(i as f32 * 2.39996) * s.r * (0.12 + 0.8 * hash(i + 5)).sqrt();
        let end = b.t.point((s.foot + d).xz()) + Vec3::Y * 0.09;
        let at = s.hand.lerp(end, u) + Vec3::Y * 1.3 * pulse(u);
        let bounce = Vec3::Y * 0.42 * pulse(after * 3.8 - hash(i) * 0.3);
        let turn = radial(s.t * 13. * fade(after * 2.) + i as f32) + Vec3::Y * 0.5;
        let glass = vec3(0.5, 0.62, 0.72).lerp(s.c, 0.18);
        b.petal(at + bounce, turn, (0.26, 0.06), glass, k, 1.1);
        let ting = pulse((after - 0.06 - 0.3 * hash(i + 4)) * 6.);
        if ting > 0.05 {
            glint(b, end + Vec3::Y * 0.1, 0.34 * ting, FOAM, ting);
        }
    }
    if after > 0. {
        b.dust(s.foot, s.r * rush(after * 2.2), 0.45 * fade(after * 1.4), 7);
    }
}
/// Two blades struck together above the head. The whole street turns round.
pub fn clang(b: &mut Brush, s: &Cast) {
    let at = s.hand - Vec3::Y * 0.12;
    glint(
        b,
        at,
        1.5 * rush(s.t * 9.),
        FOAM.lerp(s.c, 0.2),
        fade(s.t / 0.32),
    );
    b.grind(at, Vec3::Y, 1.25, s.t / 0.7, 24);
    for i in 0..3 {
        let u = s.t * 1.5 - 0.17 * i as f32;
        if (0.0..1.).contains(&u) {
            let r = 0.3 + (1.6 + 0.35 * s.r) * rush(u);
            b.shell(at, r, r, s.c.lerp(FOAM, 0.5), 0.22 * fade(u), i);
        }
    }
    b.shock(
        s.feet,
        s.r * rush(s.t * 1.5),
        s.c.lerp(FOAM, 0.3) * fade(s.t * 1.3) * 0.5,
    );
    b.kick(s.feet, 1., s.t / 0.8, 7);
}
pub fn smoke(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.4;
    if t >= 1. {
        return;
    }
    for i in 0..9 {
        let d = radial(i as f32 * 2.4) + Vec3::Y * (0.4 + hash(i));
        let p = s.feet + d * 0.9 * rush(s.t * 2.) - Vec3::Y * s.t * s.t * 2.4 + Vec3::Y * 0.1;
        let k = fade(s.t * 1.8);
        b.petal(
            p,
            radial(s.t * 15. + i as f32),
            (0.13, 0.03),
            IRON * 1.4,
            k,
            1.,
        );
    }
    let k = pulse(t.powf(0.4));
    for i in 0..33 {
        let d = radial(i as f32 * 2.39996) * s.r * hash(i + 4).sqrt() * rush(t * 2.);
        let high = 0.3 + 1.7 * hash(i + 9) * rush(t * 1.3);
        let p = b.t.point((s.feet + d).xz()) + Vec3::Y * high;
        let ink = vec3(0.2, 0.17, 0.25).lerp(NIGHT, hash(i + 12));
        b.haze(p, 0.55 + 0.75 * rush(t), ink, i, k);
    }
    b.dust(s.feet, s.r * rush(t * 2.2), 0.6 * fade(t), 5);
    b.flare(s.feet + Vec3::Y * 0.2, 0.45 * fade(t * 8.), FOAM * 0.5);
}
/// A small bottle, end over end, and what was in it.
pub fn vial(b: &mut Brush, s: &Cast) {
    let u = s.flown();
    let path = |u: f32| s.at(u) + Vec3::Y * 0.75 * pulse(u);
    if u < 1. {
        let p = path(u);
        let turn = b.right * (s.t * 27.).cos() + b.up * (s.t * 27.).sin();
        b.petal(
            p - turn * 0.15,
            turn,
            (0.3, 0.075),
            s.c.lerp(FOAM, 0.2),
            1.,
            0.7,
        );
        b.strip(
            p + turn * 0.11,
            p + turn * 0.18,
            0.026,
            0.026,
            vec3(0.4, 0.26, 0.14),
            false,
        );
        b.trail(path, u - 0.35, u, 0.045, s.c * 0.7);
        return;
    }
    let t = s.after() / 0.95;
    if t >= 1. {
        return;
    }
    let k = fade(t);
    for i in 0..13 {
        let d = radial(i as f32 * 2.39996) * 0.9 + Vec3::Y * (0.3 + 0.9 * hash(i));
        let p = s.body + d * (0.75 * rush(t * 1.5)) - Vec3::Y * t * t * 1.6;
        b.petal(
            p,
            radial(t * 14. + i as f32) + Vec3::Y * 0.4,
            (0.15, 0.035),
            vec3(0.55, 0.72, 0.66),
            k,
            1.,
        );
        let drop = s.body + d * 0.95 * rush(t * 1.3) - Vec3::Y * t * t * 1.3;
        b.petal(drop, d - Vec3::Y * t * 2., (0.16, 0.05), s.c * 0.75, k, 1.4);
    }
    for i in 0..8 {
        let d = radial(i as f32 * 2.39996) * 0.55 * rush(t) + Vec3::Y * (0.75 * t + 0.4 * hash(i));
        b.haze(
            s.body + d - Vec3::Y * 0.3,
            0.35 + 0.55 * rush(t),
            s.c * 0.32,
            i,
            k * k,
        );
    }
    b.flare(s.body, 0.9 * fade(t * 5.), s.heart);
}
/// A pull from a small bottle. It is warm going down.
pub fn swig(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.15;
    if t >= 1. {
        return;
    }
    let f = pulse(t);
    b.flare(s.hand, 0.34 * fade(s.t * 3.), s.heart);
    let chest = s.feet + Vec3::Y * 1.15;
    b.flare(chest, 0.75 * f, s.c * f * 0.6);
    b.embers(s.feet, 0.5, 2.1, s.c, s.heart, t, 15);
    for i in 0..2 {
        let turn = i as f32 * TAU / 2.;
        let spiral = |u: f32| {
            s.feet + radial(turn + u * 5. + t * 2.) * (0.62 - 0.2 * u) + Vec3::Y * (0.1 + 1.9 * u)
        };
        let head = (t * 1.7).min(1.);
        b.trail(
            spiral,
            (head - 0.5).max(0.),
            head,
            0.05,
            s.c * fade(t) * 0.8,
        );
    }
}
/// Three notes on their way, and every eye on the one they reach.
pub fn whistle(b: &mut Brush, s: &Cast) {
    let c = FOAM.lerp(s.c, 0.45);
    for i in 0..4 {
        let u = s.t * 2.4 - i as f32 * 0.16;
        if !(0.0..1.).contains(&u) {
            continue;
        }
        let (at, r) = (s.at(u), 0.16 + 0.5 * u);
        let k = c * fade(u) * 0.9;
        for turn in [0., std::f32::consts::PI] {
            b.slash(at, b.right * r, b.up * r, 0.22, k, turn - 0.7, 1.4);
        }
    }
    let t = (s.t - 0.3) / 0.9;
    if (0.0..1.).contains(&t) {
        let r = 1.35 - 0.6 * rush(t * 3.);
        let k = pulse(t.sqrt());
        for i in 0..4 {
            let a = i as f32 * TAU / 4. + 0.785;
            let d = b.right * a.cos() + b.up * a.sin();
            b.gleam(
                s.body + d * r,
                s.body + d * (r + 0.36),
                0.05,
                s.c.lerp(FOAM, 0.3),
                k,
            );
        }
    }
}
