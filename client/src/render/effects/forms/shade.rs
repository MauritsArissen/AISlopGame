use super::{super::brush::*, Cast};
use glam::{Vec3, Vec3Swizzles, vec3};
use std::f32::consts::{PI, TAU};

const NIGHT: Vec3 = vec3(0.1, 0.075, 0.15);
/// A handful of drops thrown out by a cut.
fn spray(b: &mut Brush, at: Vec3, c: Vec3, t: f32, n: usize) {
    if !(0.0..1.).contains(&t) {
        return;
    }
    let k = fade(t);
    for i in 0..n {
        let d = b.right * (hash(i) - 0.35) * 1.9 + b.up * (hash(i + 7) - 0.2) * 1.3;
        let p = at + d * rush(t) - Vec3::Y * t * t * 1.4;
        b.strip(p, p - d * 0.2 * k, 0.034 * k, 0., c, true);
        b.flare(p, 0.13 * k, c);
    }
}
pub fn slash(b: &mut Brush, s: &Cast) {
    let t = s.t / 0.42;
    let k = fade((t - 0.45) * 1.5);
    let leap = s.feet.distance(s.foot) > 3. && s.hand.distance(s.body) < 4.;
    if leap {
        let path = |u: f32| s.feet.lerp(s.foot, u) + Vec3::Y * 0.9;
        b.trail(
            path,
            0.,
            (s.t * 8.).min(1.),
            0.4 * fade(s.t * 2.),
            s.c * fade(s.t * 2.),
        );
        for i in 0..7 {
            let p = s.feet + Vec3::Y * (0.3 + 0.25 * i as f32) + radial(i as f32 * 2.4) * 0.3;
            b.smoke(p, 0.7 * pulse(s.t * 1.2), NIGHT, i);
        }
    }
    if k > 0. {
        let (x, y) = (b.right * 1.05 + b.up * 0.42, b.up * 0.72 - b.right * 0.22);
        b.slash(s.body, x, y, 0.46, s.c * k, 2.5, -3.9 * rush(t * 2.));
        b.slash(
            s.body,
            x * 0.72,
            y * 0.72,
            0.5,
            s.heart * k,
            2.3,
            -3.4 * rush(t * 2.2),
        );
    }
    b.burst(s.body, s.foot, 0.75, s.c, s.heart, (s.t - 0.07) * 2.);
    spray(b, s.body, s.c, (s.t - 0.07) * 1.8, 9);
}
/// The spender. More keys, longer blades.
pub fn cross(b: &mut Brush, s: &Cast) {
    let size = 1.05 + 0.75 * s.spent;
    let k = fade((s.t - 0.2) * 1.9);
    for (i, side) in [-1., 1.].into_iter().enumerate() {
        let t = s.t - i as f32 * 0.075;
        if t <= 0. || k <= 0. {
            continue;
        }
        let axis = (b.right * side + b.up * 0.92) * size;
        let bulge = (b.right * -side + b.up) * size * 0.3;
        let sweep = 2.75 * rush(t * 7.);
        b.slash(s.body, axis, bulge, 0.36, s.c * k, 0.2, sweep);
        b.slash(
            s.body,
            axis * 0.84,
            bulge * 0.7,
            0.4,
            s.heart * k,
            0.25,
            sweep,
        );
        b.ray(
            s.body - axis * 0.9,
            s.body + axis * 0.9,
            0.05 * k * k,
            s.heart * k,
        );
    }
    let t = s.t - 0.13;
    if t > 0. {
        b.burst(s.body, s.foot, size, s.c, s.heart, t * 1.5);
        spray(b, s.body, s.c, t * 1.4, (9. + 12. * s.spent) as usize);
        if s.spent > 0.9 {
            b.emblem(s.body, 1.5 * rush(t * 3.), 4, s.c * fade(t * 1.4), t);
        }
    }
}
/// Two knives crossed in front of the body.
pub fn parry(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.05;
    if t >= 1. {
        return;
    }
    let f = pulse(t.sqrt());
    let at = s.feet + Vec3::Y * 1.16 - b.forward * 0.56;
    for side in [-1., 1.] {
        let dx = b.right * side;
        let turn = 1. - rush(t * 3.);
        let axis = (dx * (0.62 + turn) + b.up * 0.8).normalize();
        let (pommel, tip) = (at - axis * 0.55 * f, at + axis * 1.05 * f);
        b.strip(pommel, at + axis * 0.55, 0.05 * f, 0.085 * f, SILVER, false);
        b.strip(at + axis * 0.55, tip, 0.085 * f, 0.002, SILVER, false);
        b.beam(pommel, tip, 0.1 * f, s.c * f);
        let guard = axis.cross(b.forward) * 0.2 * f;
        let hilt = at - axis * 0.22 * f;
        b.strip(
            hilt - guard,
            hilt + guard,
            0.04 * f,
            0.04 * f,
            s.heart,
            false,
        );
        b.slash(
            at,
            dx * 1.15,
            b.up * 1.15,
            0.3,
            s.c * f,
            -1.2,
            2.6 * rush(t * 3.),
        );
    }
    b.flare(at, 1.1 * f, s.c * 0.7);
    b.seal(s.feet, 1.5 * f, 4, s.c * f, t);
    b.shock(s.feet, 2.2 * rush(t * 1.7), s.c * fade(t));
    b.sparks(at, s.heart, 1.2, t, 14);
}
pub fn hook(b: &mut Brush, s: &Cast) {
    let out = s.flown();
    let back = fade((s.after() - 0.06) * 3.2);
    let reach = if out < 1. { out } else { back };
    if reach > 0.02 {
        let way = s.way();
        let tip = s.at(reach);
        let links = (s.hand.distance(tip) / 0.24).clamp(2., 52.) as usize;
        for i in 0..links {
            let u = (i as f32 + 0.4) / links as f32 * reach;
            let across = if i % 2 == 0 { b.up } else { b.right };
            let wave = b.up * (u * 21. + s.t * 30.).sin() * 0.07 * fade(out);
            b.looped(
                s.at(u) + wave,
                way * 0.15,
                across * 0.075,
                0.022,
                SILVER * 0.8,
                0.,
                TAU,
            );
        }
        b.beam(s.hand, tip, 0.08, s.c * 0.7);
        b.looped(
            tip + way * 0.1,
            way * 0.3,
            b.up * 0.3,
            0.05,
            s.heart,
            -0.6,
            PI * 1.25,
        );
        b.gem(tip - b.up * 0.28, -way + b.up, 0.24, 0.05, s.heart);
        b.flare(tip, 0.6, s.c);
    }
    b.burst(s.body, s.foot, 0.95, s.c, s.heart, s.after() * 1.8);
    spray(b, s.body, s.c, s.after() * 1.6, 9);
}
/// Every crow on the roofs at once.
pub fn crows(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.05;
    if t >= 1. {
        return;
    }
    let k = pulse(t.sqrt());
    for i in 0..15 {
        let turn = i as f32 * TAU / 15. * 2.;
        let r = 0.5 + s.r * 0.95 * rush(t) * (0.55 + 0.45 * hash(i));
        let at = s.feet + radial(turn + t * 3.6) * r + Vec3::Y * (0.5 + 1.7 * hash(i + 6) + t);
        crow(b, at, 0.62 * k, t * 31. + i as f32 * 1.7);
        if i % 2 == 0 {
            let back = radial(turn + t * 3.6 - 0.35) * r;
            let from = s.feet + back + Vec3::Y * (at.y - s.feet.y);
            b.beam(from, at, 0.09 * k, s.c * k);
        }
    }
    for i in 0..9 {
        let d = radial(i as f32 * 2.39996) * 1.3 * rush(t);
        b.smoke(s.feet + d + Vec3::Y * 0.8, 1. * k, NIGHT, i);
    }
    b.seal(s.feet, s.r * 0.72 * rush(t * 2.), 4, s.c * k, -t);
    b.shock(s.feet, s.r * 1.05 * rush(t * 1.6), s.c * fade(t));
}
fn crow(b: &mut Brush, at: Vec3, span: f32, beat: f32) {
    let flap = beat.sin();
    let ink = vec3(0.035, 0.028, 0.06);
    for side in [-1., 1.] {
        let x = b.right * side * span;
        let elbow = at + x * 0.55 + b.up * span * (0.2 + 0.35 * flap);
        let tip = at + x * 1.15 + b.up * span * 0.55 * flap - b.forward * 0.05;
        let hem = at + x * 0.6 - b.up * span * 0.22;
        b.solid.quad([at, elbow, tip, hem], ink.to_array(), -21.);
    }
    b.strip(
        at + b.up * span * 0.3,
        at - b.up * span * 0.42,
        0.1 * span,
        0.03 * span,
        ink,
        false,
    );
    b.flare(at + b.up * span * 0.27, 0.08 * span, vec3(1., 0.3, 0.3));
}
pub fn shroud(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.3;
    if t >= 1. {
        return;
    }
    let f = pulse(t.sqrt());
    for i in 0..13 {
        let a = i as f32 * TAU / 13. + t * 3.;
        let d = radial(a) * (1.25 - 0.6 * rush(t));
        let at = s.feet + d + Vec3::Y * (0.25 + 1.8 * hash(i + 3));
        b.smoke(at, 0.85 * f, NIGHT.lerp(s.c * 0.3, 0.3 * hash(i)), i);
    }
    for i in 0..3 {
        let r = 1.1 - 0.12 * i as f32;
        let at = s.feet + Vec3::Y * (0.45 + 0.65 * i as f32);
        let spin = t * 7. + i as f32 * 2.1;
        b.slash(at, Vec3::X * r, Vec3::Z * r, 0.25, s.c * f, spin, 3.6);
    }
    let mask = s.feet + Vec3::Y * 2.55;
    b.emblem(mask, 0.72 * f, 4, s.heart * f, (t * 4.).sin() * 0.15);
    b.flare(mask, 1.1 * f, s.c * 0.5);
    b.seal(s.feet, 1.9 * f, 4, s.c * f, -t);
    b.shock(s.feet, 2.5 * rush(t * 1.5), s.c * fade(t));
}
pub fn caltrops(b: &mut Brush, s: &Cast) {
    let u = s.flown();
    let k = fade(s.after().max(0.) * 1.1);
    for i in 0..19 {
        let d = radial(i as f32 * 2.39996) * s.r * (0.12 + 0.8 * hash(i + 5)).sqrt();
        let end = b.t.point((s.foot + d).xz()) + Vec3::Y * 0.1;
        let at = s.hand.lerp(end, u) + Vec3::Y * 1.4 * pulse(u);
        let bounce = Vec3::Y * 0.5 * pulse(s.after() * 3.5);
        let turn = radial(s.t * 11. + i as f32) + Vec3::Y * 0.7;
        b.gem(at + bounce, turn, 0.2, 0.05, SILVER.lerp(s.c, 0.3));
        if u < 1. {
            b.flare(at, 0.2, s.c)
        }
    }
    let t = s.after();
    if t > 0. {
        b.seal(s.foot, s.r * rush(t * 3.), 4, s.c * k, t * 0.6);
        b.shock(s.foot, s.r * rush(t * 2.), s.c * k);
    }
}
pub fn smoke(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.4;
    if t >= 1. {
        return;
    }
    let k = pulse(t.sqrt());
    for i in 0..27 {
        let d = radial(i as f32 * 2.39996) * s.r * hash(i + 4).sqrt() * rush(t * 1.7);
        let p = b.t.point((s.feet + d).xz()) + Vec3::Y * (0.35 + 1.5 * hash(i + 9) * rush(t));
        b.smoke(p, (0.7 + 0.8 * t) * k, NIGHT * (1. + hash(i)), i);
    }
    b.flare(s.feet + Vec3::Y * 0.4, 2. * fade(t * 4.), s.c);
    b.shock(s.feet, s.r * rush(t * 1.9), s.c * fade(t));
    b.seal(s.feet, s.r * 0.6 * rush(t * 2.), 4, s.c * k, t);
}
