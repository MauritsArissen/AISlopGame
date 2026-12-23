use super::{super::brush::*, Cast};
use glam::{Vec3, Vec3Swizzles, vec3};
use std::f32::consts::TAU;

/// A real arrow with a wake behind it.
fn shaft(b: &mut Brush, s: &Cast, to: Vec3, w: f32) {
    let u = s.flown();
    if u >= 1. {
        return;
    }
    let height = (to - s.hand).length().min(9.) * 0.024;
    let path = |u: f32| s.hand.lerp(to, u) + Vec3::Y * height * pulse(u);
    let head = path(u);
    let way = (path(u + 0.02) - path(u - 0.02)).normalize_or_zero();
    let tail = head - way * 0.92;
    b.strip(tail, head, 0.012, 0.009, vec3(0.47, 0.264, 0.137), false);
    b.strip(tail, tail + way * 0.167, 0.038, 0.012, SILVER, false);
    b.gem(head, way, 0.13, 0.043, s.heart);
    b.trail(path, u - 0.7, u, w, s.c);
    b.flare(head, 0.3 + w, s.c);
    for i in 0..2 {
        let spin = |v: f32| {
            let a = v * 26. + i as f32 * 3.14;
            path(v) + (b_side(way) * a.cos() + Vec3::Y * a.sin()) * 0.11
        };
        b.trail(spin, u - 0.45, u, w * 0.35, s.heart);
    }
}
fn b_side(way: Vec3) -> Vec3 {
    way.cross(Vec3::Y).normalize_or_zero()
}
pub fn arrow(b: &mut Brush, s: &Cast) {
    shaft(b, s, s.body, 0.085);
    b.burst(s.body, s.foot, 0.78, s.c, s.heart, s.after() * 1.9);
}
/// Drawn to the ear. It goes in one side and out the other.
pub fn pierce(b: &mut Brush, s: &Cast) {
    shaft(b, s, s.body, 0.24);
    let t = s.after();
    if t < 0. {
        return;
    }
    let k = fade(t * 2.1);
    let way = s.way();
    let beyond = s.body + way * 2.6 * rush(t * 4.);
    b.beam(s.hand, beyond, 0.22 * k, s.c * k);
    b.beam(s.hand, beyond, 0.07 * k, s.heart * k);
    let side = b_side(way);
    for i in 0..3 {
        let at = s.body + way * (0.75 * i as f32 - 0.3);
        let r = (0.45 + 0.25 * i as f32) * rush(t * 3.);
        b.looped(at, side * r, Vec3::Y * r, 0.045 * k, s.c * k, 0., TAU);
    }
    let flicker = (t * 27.) as usize;
    b.arc(s.hand, s.body, s.c * k, 0.05 * k, 0.2, 0.55, flicker);
    b.burst(s.body, s.foot, 1.5, s.c, s.heart, t * 1.4);
    b.storm(s.foot, t * 1.1);
}
/// A paper kite with two silk tails.
pub fn kite(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.1;
    if t >= 1.15 {
        return;
    }
    let u = (t * 1.5).min(1.);
    let far = s.hand.distance(s.body).min(12.);
    let path = |u: f32| s.at(u) + Vec3::Y * ((1. + far * 0.08) * pulse(u) + 0.75 * u);
    let k = fade((t - 0.85) * 3.4) * rush(t * 6.);
    one_kite(b, path, u, 0.62 * k, s.c, s.heart, t * 25.);
    b.trail(path, u - 0.5, u, 0.12, s.c * k);
    let t = t - 0.62;
    if t > 0. {
        b.seal(s.foot, 1.3 * rush(t * 4.), 3, s.c * fade(t * 1.9), t * 3.);
        b.pillar(s.foot, 2.8, 0.55 * fade(t * 1.9), s.c * fade(t * 1.9) * 0.7);
        b.motes(s.foot, 0.8, 2.1, s.heart * fade(t * 1.8), t * 1.6, 11);
    }
}
fn one_kite(
    b: &mut Brush,
    path: impl Fn(f32) -> Vec3,
    u: f32,
    span: f32,
    c: Vec3,
    heart: Vec3,
    beat: f32,
) {
    if span < 0.02 {
        return;
    }
    let at = path(u);
    let (right, up) = (b.right * span, b.up * span);
    let bank = beat.sin() * 0.18;
    let (nose, tail) = (at + up * 0.9 + right * bank, at - up * 1.15 - right * bank);
    let (left, side) = (at - right * 0.8 + up * 0.2, at + right * 0.8 + up * 0.2);
    b.solid
        .quad([nose, left, tail, at], (c * 0.9).to_array(), -21.);
    b.solid.quad(
        [nose, at, tail, side],
        (c.lerp(heart, 0.65)).to_array(),
        -21.,
    );
    b.strip(nose, tail, 0.014, 0.014, heart, false);
    b.strip(left, side, 0.014, 0.014, heart, false);
    b.flare(at, span * 1.6, c * 0.5);
    for side in [-1., 1.] {
        let mut prev = tail;
        for j in 1..=12 {
            let v = j as f32 / 12.;
            let wave = (beat - 7. * v).sin() * 0.3;
            let to = path((u - v * 0.26).max(0.)) - up * (1.15 + v * 1.1)
                + right * side * v * (0.42 + wave);
            let c = if side > 0. { c } else { heart };
            b.strip(
                prev,
                to,
                0.05 * span * (1.3 - v),
                0.045 * span * (1.2 - v),
                c,
                false,
            );
            prev = to;
        }
    }
}
pub fn fork(b: &mut Brush, s: &Cast) {
    shaft(b, s, s.body, 0.13);
    let t = s.after();
    if !(0.0..1.).contains(&t) {
        return;
    }
    let k = fade(t * 2.);
    let flicker = (t * 23.) as usize;
    b.arc(s.hand, s.body, s.c * k, 0.07 * k, 0.31, 0.67, flicker);
    b.arc(s.hand, s.body, s.heart * k, 0.03 * k, 0.1, 0.9, flicker + 5);
    for i in 0..4 {
        let d = radial(i as f32 * TAU / 4. + 0.5) * 1.5 + Vec3::Y * (hash(i) - 0.3);
        b.arc(
            s.body,
            s.body + d,
            s.c * k,
            0.035 * k,
            0.1,
            0.5,
            i * 9 + flicker,
        );
    }
    b.burst(s.body, s.foot, 1.15, s.c, s.heart, t * 1.6);
}
/// Ribbons of wind wrap around a friend.
pub fn gale(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.2;
    if t >= 1. {
        return;
    }
    let f = pulse(t.sqrt());
    if s.hand.distance(s.body) > 1.6 {
        b.trail(
            |u| s.at(u) + Vec3::Y * 0.7 * pulse(u),
            t * 4. - 0.6,
            (t * 4.).min(1.),
            0.14,
            s.c,
        );
    }
    for i in 0..5 {
        let h = 0.2 + 0.42 * i as f32;
        let r = 0.62 + 0.13 * i as f32;
        let at = s.foot + Vec3::Y * (h + t * 0.4);
        let spin = t * (9. - i as f32) + i as f32 * 1.9;
        let c = s.c.lerp(s.heart, hash(i + 3) * 0.7) * f;
        b.slash(at, Vec3::X * r, Vec3::Z * r, 0.2, c, spin, 3.4);
    }
    b.seal(s.foot, 1.4 * f, 3, s.c * f, t * 3.);
    b.shock(s.foot, 2.3 * rush(t * 1.6), s.c * fade(t));
    feathers(b, s.foot, 0.95, t, f, 9);
}
fn feathers(b: &mut Brush, foot: Vec3, r: f32, t: f32, k: f32, n: usize) {
    for i in 0..n {
        let u = (t * 1.2 + hash(i)) % 1.;
        let d = radial(i as f32 * 2.39996 + u * 4.) * r * (0.7 + 0.6 * hash(i + 4));
        let p = foot + d + Vec3::Y * (2.6 * (1. - u) + 0.2);
        let lean = radial(u * 6. + i as f32) + Vec3::Y * 0.3;
        b.strip(
            p,
            p + lean * 0.27 * k,
            0.004,
            0.05 * k * pulse(u),
            FOAM,
            false,
        );
    }
}
pub fn wing(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.15;
    if t >= 1. {
        return;
    }
    let f = pulse(t.sqrt());
    let leap = s.feet.distance(s.foot) > 1.;
    let harms = s.hand.distance(s.body) > 1.6 && !leap;
    let bird = if harms {
        s.at(rush(t * 1.4)) + Vec3::Y * (2.6 * pulse(t) + 0.6)
    } else {
        s.foot + Vec3::Y * (1.5 + 0.7 * t) + b.forward * 0.25
    };
    b.wing(bird, 1.75 * f, s.c, (t * 13.).sin() * 0.8);
    b.wing(bird, 1.05 * f, s.heart, (t * 13. + 0.4).sin() * 0.8);
    if leap {
        let path = |u: f32| s.feet.lerp(s.foot, u) + Vec3::Y * (0.8 + pulse(u));
        b.trail(path, 0., (t * 5.).min(1.), 0.36 * fade(t), s.c * fade(t));
        b.shock(s.feet, 2.6 * rush(t * 2.), s.c * fade(t));
    }
    b.shock(s.foot, (1.8 + s.r * 0.15) * rush(t * 1.7), s.c * fade(t));
    feathers(b, s.foot, 1.5, t, f, 15);
}
pub fn snare(b: &mut Brush, s: &Cast) {
    shaft(b, s, s.foot + Vec3::Y * 0.2, 0.13);
    let t = s.after() / 1.1;
    if !(0.0..1.).contains(&t) {
        return;
    }
    let k = fade(t);
    let r = s.r * rush(t * 3.);
    b.seal(s.foot, r, 3, s.c * k, t);
    b.shock(s.foot, s.r * 1.1 * rush(t * 2.), s.c * k);
    let flicker = (t * 21.) as usize;
    for i in 0..8 {
        let a = i as f32 * TAU / 8.;
        let out = b.t.point((s.foot + radial(a) * r).xz()) + Vec3::Y * 0.16;
        let next = b.t.point((s.foot + radial(a + TAU / 8.) * r).xz()) + Vec3::Y * 0.16;
        let hub = s.foot + Vec3::Y * 0.2;
        b.arc(hub, out, s.c * k, 0.032 * k, 0.2, 0.35, i * 5 + flicker);
        b.arc(
            out,
            next,
            s.heart * k,
            0.022 * k,
            0.12,
            0.3,
            i * 7 + flicker,
        );
        b.gem(out, Vec3::Y, 0.3 * k, 0.08 * k, s.heart);
    }
    b.burst(s.foot + Vec3::Y * 0.4, s.foot, 1.2, s.c, s.heart, t * 1.6);
}
pub fn compass(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.3;
    if t >= 1. {
        return;
    }
    let f = pulse(t.sqrt());
    b.seal(s.foot, 3.6 * rush(t * 2.4), 3, s.heart * f, t * 0.9);
    b.emblem(s.foot + Vec3::Y * 2.75, 0.95 * f, 3, s.c * f, -t * 2.);
    b.shock(s.foot, s.r * 0.6 * rush(t * 1.4), s.c * fade(t));
    for i in 0..8 {
        let a = i as f32 * TAU / 8. + t * 0.9;
        let path = |u: f32| {
            let d = radial(a + u * 1.1) * (0.6 + 3.6 * u);
            s.foot + d + Vec3::Y * (0.5 + 0.9 * pulse(u))
        };
        let head = rush(t * 1.5);
        b.trail(path, head - 0.5, head, 0.15, s.c * fade(t));
    }
    b.pillar(s.foot, 3.2, 0.7 * f, s.c * f * 0.6);
    b.motes(s.foot, 1.6, 2.2, s.heart * f, t, 15);
}
/// The blow passes through the picture the hero left behind.
pub fn evade(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.1;
    if t >= 1. {
        return;
    }
    let f = pulse(t.sqrt());
    for side in [-1., 1.] {
        let shift = b.right * side * (0.25 + 0.75 * rush(t));
        for i in 0..5 {
            let at = s.foot + shift + Vec3::Y * (0.35 + 0.4 * i as f32);
            b.puff(at, 0.5 * f, s.c * f * 0.7, i + 5);
        }
        b.wing(
            s.foot + Vec3::Y * 1.5 + shift * 0.5,
            0.95 * f,
            s.c,
            side * t,
        );
    }
    b.seal(s.foot, 1.35 * f, 3, s.c * f, -t * 2.);
    b.shock(s.foot, 2.1 * rush(t * 1.6), s.c * fade(t));
    feathers(b, s.foot, 1.1, t, f, 13);
}
pub fn arrowrain(b: &mut Brush, s: &Cast) {
    let k = fade(s.t);
    let sky = s.foot + Vec3::Y * 8.;
    for i in 0..3 {
        let off = b.right * (i as f32 - 1.) * 0.9;
        let path = |u: f32| s.hand.lerp(sky + off, u);
        let u = s.t * 3.5 - i as f32 * 0.13;
        b.trail(path, u - 0.4, u.min(1.), 0.08, s.c);
    }
    b.seal(s.foot, s.r * rush(s.t * 2.4), 3, s.heart * k, s.t);
    b.shock(s.foot, s.r * rush(s.t * 1.8), s.c * k);
}
pub fn whirl(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.3;
    if t >= 1. {
        return;
    }
    let f = pulse(t.sqrt());
    for i in 0..9 {
        let h = i as f32 / 8.;
        let r = s.r * (0.25 + 0.55 * h) * rush(t * 2.);
        let at = s.foot + Vec3::Y * (0.2 + 3.2 * h);
        let spin = t * (13. - 5. * h) + i as f32 * 2.3;
        let c = s.c.lerp(s.heart, hash(i)) * f * (1. - 0.6 * h);
        b.slash(at, Vec3::X * r, Vec3::Z * r, 0.24, c, spin, 3.1);
    }
    b.seal(s.foot, s.r * rush(t * 2.4), 3, s.c * f, t * 2.);
    b.shock(s.foot, s.r * rush(t * 1.8), s.c * fade(t));
}
pub fn tempest(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.5;
    if t >= 1. {
        return;
    }
    let f = pulse(t.sqrt());
    let cloud = s.feet + Vec3::Y * 5.4;
    for i in 0..11 {
        let d = radial(i as f32 * 2.39996 + t) * 2.4 * hash(i + 2).sqrt();
        let dark = vec3(0.1, 0.15, 0.24);
        b.smoke(cloud + d, 1.7 * f, dark, i);
        b.puff(cloud + d * 0.8, 1.1 * f, s.c * f * 0.5, i + 4);
    }
    let flicker = (t * 26.) as usize;
    for i in 0..5 {
        let d = radial(i as f32 * TAU / 5. + (flicker / 3) as f32);
        let ground = b.t.point((s.feet + d * 2.1).xz());
        b.arc(
            cloud + d * 0.7,
            ground,
            s.c * f,
            0.06 * f,
            0.,
            0.9,
            flicker + i * 7,
        );
    }
    b.arc(
        cloud,
        s.feet + Vec3::Y * 2.,
        s.heart * f,
        0.1 * f,
        0.,
        0.7,
        flicker,
    );
    b.wing(
        s.feet + Vec3::Y * 1.6 + b.forward * 0.3,
        1.8 * f,
        s.c,
        (t * 12.).sin() * 0.7,
    );
    b.seal(s.feet, 3. * rush(t * 2.5), 3, s.heart * f, t * 3.);
    b.shock(s.feet, 4.2 * rush(t * 1.5), s.c * fade(t));
}
pub fn kites(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.55;
    if t >= 1. {
        return;
    }
    let f = pulse(t.sqrt());
    for i in 0..11 {
        let turn = i as f32 * TAU / 11.;
        let path = |u: f32| {
            let r = 0.7 + (3.4 + 1.8 * hash(i)) * rush(u);
            let rise = 0.8 + (2.6 + 1.4 * hash(i + 5)) * u;
            s.feet + radial(turn + u * 2.6) * r + Vec3::Y * rise
        };
        let c = [s.c, PINK, SUN, LEAF][i % 4];
        one_kite(b, path, t, 0.55 * f, c, FOAM, t * 24. + i as f32);
    }
    b.seal(s.feet, 4. * rush(t * 2.), 3, s.c * f, t);
    b.shock(s.feet, 9. * rush(t * 1.3), s.c * fade(t));
    b.pillar(s.feet, 6., 0.9 * f, s.c * f * 0.6);
}
/// A wall of air, away from the hero.
pub fn gust(b: &mut Brush, s: &Cast) {
    let k = fade(s.t * 1.3);
    b.shock(s.feet, s.r * rush(s.t * 2.), s.c * k);
    b.shock(s.feet, s.r * 0.7 * rush(s.t * 2.2), s.heart * k);
    for i in 0..19 {
        let a = i as f32 * TAU / 19. + 0.2 * hash(i);
        let lift = Vec3::Y * (0.35 + 1.3 * hash(i + 3));
        let path = |u: f32| s.feet + radial(a + 0.35 * u) * s.r * u + lift;
        let head = rush(s.t * 2.2 - hash(i) * 0.15);
        b.trail(
            path,
            head - 0.42,
            head,
            0.13,
            s.c.lerp(s.heart, hash(i + 8)) * k,
        );
    }
    for i in 0..9 {
        let d = radial(i as f32 * TAU / 9.) * s.r * 0.75 * rush(s.t * 2.);
        let p = b.t.point((s.feet + d).xz()) + Vec3::Y * 0.3;
        b.puff(p, 0.9 * k, FOAM * 0.35 * k, i);
    }
    b.seal(s.feet, 1.9 * rush(s.t * 3.), 3, s.c * k, s.t * 4.);
}
pub fn mine(b: &mut Brush, s: &Cast) {
    let seed = s.foot + Vec3::Y * 0.5;
    shaft(b, s, seed, 0.13);
    let t = s.after();
    if t > 0. {
        let k = fade(t * 1.5);
        b.flare(seed, 1.4 * k, s.c * k);
        b.seal(s.foot, 2.4 * rush(t * 3.), 3, s.heart * k, t * 2.);
        b.shock(s.foot, s.r * rush(t * 2.), s.c * k * 0.7);
        b.sparks(seed, s.c, 1.1, t * 1.5, 11);
    }
}
