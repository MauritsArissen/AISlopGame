use super::{super::brush::*, Cast};
use glam::{Vec3, Vec3Swizzles, vec3};
use std::f32::consts::TAU;

const BARK: Vec3 = vec3(0.17, 0.34, 0.12);
/// A living cord with thorns, along any curve.
fn cord(b: &mut Brush, f: impl Fn(f32) -> Vec3, head: f32, w: f32, c: Vec3, k: f32) {
    let steps = 18;
    let mut last = f(0.);
    for i in 1..=steps {
        let u = i as f32 / steps as f32 * head;
        let to = f(u);
        let thick = w * (1.15 - u) * k;
        b.strip(last, to, thick, thick * 0.94, BARK, false);
        b.strip(last, to, thick * 0.3, thick * 0.3, c * k, true);
        if i % 3 == 0 {
            let side = (b.up * (hash(i) - 0.3) + b.right * (hash(i + 7) - 0.5)).normalize();
            b.gem(to, side, 0.17 * k, 0.042 * k, c);
        }
        last = to;
    }
}
pub fn lash(b: &mut Brush, s: &Cast) {
    let t = s.t / 0.55;
    if t >= 1.4 {
        return;
    }
    let k = fade((t - 0.55) * 1.6);
    let reach = rush(t * 2.6);
    let crack = (b.right * 0.8 + b.up * 0.7) * (1. - rush(t * 2.)) * 1.7;
    let path = |u: f32| s.at(u * reach) + crack * (u * 5.).sin() * u + b_droop(u) * k;
    cord(b, path, 1., 0.085, s.c, k);
    b.trail(path, 0.35, 1., 0.18 * k, s.c * k);
    let (x, y) = ((b.right + b.up * 0.5) * 1.15, (b.up - b.right * 0.4) * 0.7);
    b.slash(s.body, x, y, 0.4, s.c * k, -1.2, 3.3 * rush(t * 2.));
    b.burst(s.body, s.foot, 0.85, s.c, s.heart, (s.t - 0.1) * 1.8);
    leaves(b, s.body, s.c, s.t * 1.4, 7);
}
fn b_droop(u: f32) -> Vec3 {
    Vec3::Y * -0.25 * pulse(u)
}
fn leaves(b: &mut Brush, at: Vec3, c: Vec3, t: f32, n: usize) {
    if t >= 1. {
        return;
    }
    let k = fade(t);
    for i in 0..n {
        let d = radial(i as f32 * 2.39996) + Vec3::Y * (0.3 + hash(i));
        let p = at + d * 1.5 * rush(t) - Vec3::Y * t * t * 1.3;
        let c = if i % 4 == 0 { PINK } else { c };
        b.gem(
            p,
            radial(t * 7. + i as f32) + Vec3::Y * 0.4,
            0.19 * k,
            0.075 * k,
            c,
        );
    }
}
pub fn strangle(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.3;
    if t >= 1. {
        return;
    }
    let grow = rush(t * 2.6);
    let k = fade((t - 0.6) * 2.5);
    for i in 0..4 {
        let turn = i as f32 * TAU / 4.;
        let path = |u: f32| {
            let r = 0.95 - 0.5 * (u * 1.5).min(1.);
            s.foot + radial(turn + u * 5.4) * r + Vec3::Y * (u * 1.95)
        };
        cord(b, path, grow, 0.095, s.c, k);
        b.flare(path(grow), 0.4, s.c * k);
    }
    for i in 0..9 {
        let d = radial(i as f32 * TAU / 9.);
        let root = b.t.point((s.foot + d * 1.7).xz());
        let tip = root - d * 0.75 * grow + Vec3::Y * (0.55 + 0.4 * hash(i)) * pulse(t.sqrt());
        b.strip(root, tip, 0.1 * k, 0.004, BARK, false);
        b.strip(root, tip, 0.035 * k, 0.004, s.c * k, true);
    }
    b.seal(s.foot, 1.9 * grow, 2, s.c * k, t);
    b.shock(s.foot, 2.3 * rush(t * 2.), s.c * fade(t * 1.3));
    leaves(b, s.body, s.c, t, 9);
}
pub fn lily(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.25;
    if t >= 1. {
        return;
    }
    let f = pulse(t.sqrt());
    if s.hand.distance(s.body) > 1.6 {
        let path = |u: f32| s.at(u) + Vec3::Y * 1.1 * pulse(u);
        b.trail(path, t * 4. - 0.5, (t * 4.).min(1.), 0.09, s.c);
    }
    b.lily(s.foot, s.t * 0.85, s.c);
    b.seal(s.foot, (1.5 + s.r * 0.06) * f, 2, LEAF * f, t * 0.8);
    b.pillar(s.foot, 2.5, 0.55 * f, s.c * f * 0.55);
    b.motes(s.foot, 0.9, 2., s.heart * f, t, 11);
    if s.r > 0. {
        b.shock(s.foot, s.r * 0.55 * rush(t), s.c * fade(t));
        petal_rain(b, s.foot, 2.8, s.c, t, 15);
    }
}
fn petal_rain(b: &mut Brush, foot: Vec3, r: f32, c: Vec3, t: f32, n: usize) {
    for i in 0..n {
        let u = (t * 1.1 + hash(i + 3)) % 1.;
        let sway = radial(u * 5. + i as f32) * 0.35;
        let d = radial(i as f32 * 2.39996) * r * hash(i + 11).sqrt();
        let p = foot + d + sway + Vec3::Y * 3. * (1. - u);
        let k = pulse(u) * pulse(t.sqrt());
        let c = if i % 3 == 0 { FOAM } else { c };
        b.gem(
            p,
            radial(u * 8. + i as f32) + Vec3::Y * 0.3,
            0.15 * k,
            0.07 * k,
            c,
        );
    }
}
/// The wood answers: a paw print of light and leaves running in a circle.
pub fn wolfcall(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.35;
    if t >= 1. {
        return;
    }
    let f = pulse(t.sqrt());
    let at = b.t.point((s.feet + b.right * 1.25).xz());
    b.seal(at, 1.7 * f, 2, s.c * f, -t * 1.5);
    b.pillar(at, 3.4, 0.8 * f, s.c * f * 0.7);
    for i in 0..9 {
        let u = (t * 1.5 + hash(i)) % 1.;
        let p = at + radial(i as f32 * 2.4 + t * 6.) * (1.2 - 0.7 * u) + Vec3::Y * (0.2 + u);
        b.puff(p, 0.6 * f, s.c.lerp(FOAM, 0.35) * f, i);
    }
    let print = at + Vec3::Y * 1.75;
    let pad = |b: &mut Brush, x: f32, y: f32, r: f32| {
        let p = print + b.right * x * f + b.up * y * f;
        b.flare(p, r * 2.1 * f, s.heart * f);
        b.gem(p, b.up, r * f, r * 0.8 * f, s.heart);
    };
    pad(b, 0., -0.16, 0.24);
    for (x, y) in [(-0.34, 0.12), (-0.13, 0.33), (0.13, 0.33), (0.34, 0.12)] {
        pad(b, x, y, 0.12);
    }
    leaves(b, at + Vec3::Y * 0.7, s.c, t, 11);
    b.shock(at, 2.7 * rush(t * 1.6), s.c * fade(t));
}
/// One long sickle stroke, then everything ripe comes loose.
pub fn harvest(b: &mut Brush, s: &Cast) {
    let t = s.t / 0.5;
    let k = fade((t - 0.5) * 1.3);
    if k > 0. {
        let (x, y) = (b.right * 1.75 + b.up * 0.5, b.up * 1.15 - b.right * 0.3);
        b.slash(s.body, x, y, 0.5, s.c * k, 2.7, -4.4 * rush(t * 1.7));
        b.slash(
            s.body,
            x * 0.74,
            y * 0.74,
            0.5,
            s.heart * k,
            2.5,
            -4. * rush(t * 1.9),
        );
    }
    let t = s.t - 0.14;
    if t <= 0. {
        return;
    }
    b.burst(s.body, s.foot, 1.25, s.c, s.heart, t * 1.5);
    let spread = 2.1 + s.r * 0.25;
    for i in 0..15 {
        let k = fade(t);
        let d = radial(i as f32 * 2.39996) + Vec3::Y * (0.5 + hash(i));
        let p = s.body + d * spread * rush(t) * (0.4 + 0.6 * hash(i + 5)) - Vec3::Y * t * t * 2.;
        b.gem(
            p,
            radial(t * 9. + i as f32),
            0.2 * k,
            0.085 * k,
            s.c.lerp(PINK, hash(i + 2)),
        );
    }
    if s.r > 0. {
        b.seal(s.foot, s.r * rush(t * 2.), 2, s.c * fade(t), t);
        b.shock(s.foot, s.r * rush(t * 1.7), s.c * fade(t));
    }
}
pub fn briarbed(b: &mut Brush, s: &Cast) {
    let k = fade(s.t);
    let path = |u: f32| s.hand.lerp(s.foot, u) + Vec3::Y * 1.6 * pulse(u);
    b.trail(path, s.t * 5. - 0.6, (s.t * 5.).min(1.), 0.12, s.c);
    b.seal(s.foot, s.r * rush(s.t * 2.2), 2, s.heart * k, s.t);
    b.shock(s.foot, s.r * 1.08 * rush(s.t * 1.8), s.c * k);
    b.vines(s.foot, s.r, (s.t * 0.8).min(1.));
}
/// A swing on a vine, from where the hero stood to where they land.
pub fn vines(b: &mut Brush, s: &Cast) {
    let k = fade(s.t * 1.25);
    let over = Vec3::Y * 2.7;
    let path = |u: f32| s.feet.lerp(s.foot, u) + Vec3::Y * 1.3 + over * pulse(u);
    let head = (s.t * 6.).min(1.);
    cord(b, path, head, 0.1, s.c, k);
    b.trail(path, 0., head, 0.26 * k, s.c * k);
    let t = s.t - 0.15;
    if t > 0. {
        b.seal(s.foot, 2.2 * rush(t * 3.), 2, s.c * fade(t * 1.3), t);
        b.shock(s.foot, 3. * rush(t * 2.), s.c * fade(t * 1.3));
        leaves(b, s.foot + Vec3::Y * 0.5, s.c, t * 1.2, 15);
    }
}
pub fn grove(b: &mut Brush, s: &Cast) {
    let k = fade(s.t);
    b.seal(s.foot, s.r * rush(s.t * 2.), 2, s.heart * k, -s.t);
    b.shock(s.foot, s.r * rush(s.t * 1.7), s.c * k);
    for i in 0..17 {
        let d = radial(i as f32 * 2.39996) * s.r * (0.15 + 0.78 * hash(i + 5)).sqrt();
        let p = b.t.point((s.foot + d).xz());
        let rise = rush(s.t * 3. - d.length() * 0.25) * fade((s.t - 0.8) * 2.);
        let c = if i % 3 == 0 { PINK } else { s.heart };
        b.blossom(p, 0.65, rise, c, i as f32);
    }
    petal_rain(b, s.foot, s.r * 0.8, PINK, s.t.min(1.), 13);
}
pub fn petals(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.2;
    if t >= 1. {
        return;
    }
    let f = pulse(t.sqrt());
    let r = s.r.max(2.4);
    b.seal(s.feet, r.min(6.) * rush(t * 2.), 2, s.c * f, t * 0.6);
    b.pillar(s.feet, 4., 0.9 * f, s.c * f * 0.55);
    petal_rain(b, s.feet, r.min(7.), s.c, t, 34);
    b.motes(s.feet, 1.4, 2.6, s.heart * f, t, 13);
    b.shock(s.feet, r * rush(t), s.c * fade(t) * 0.7);
}
/// Three parallel cuts, and the leap that brought them.
pub fn claws(b: &mut Brush, s: &Cast) {
    let k = fade((s.t - 0.2) * 2.);
    let path = |u: f32| s.feet.lerp(s.foot, u) + Vec3::Y * (0.6 + 1.3 * pulse(u));
    b.trail(path, s.t * 5. - 0.7, (s.t * 5.).min(1.), 0.34, s.c);
    let t = s.t - 0.12;
    if t <= 0. {
        return;
    }
    for i in 0..3 {
        let shift = (b.right * 0.75 - b.up * 0.5) * (i as f32 - 1.) * 0.42;
        let (x, y) = (b.right * 0.95 + b.up * 1.25, b.up * 0.4 - b.right * 0.34);
        let at = s.body + shift;
        let c = s.c.lerp(s.heart, 0.35) * k;
        b.slash(at, x, y, 0.32, c, 0.3, 2.6 * rush(t * 6. - i as f32 * 0.3));
    }
    b.burst(s.body, s.foot, 1.15, s.c, s.heart, t * 1.6);
    leaves(b, s.body, s.c, t * 1.3, 9);
}
pub fn howl(b: &mut Brush, s: &Cast) {
    let t = s.t;
    let mouth = s.feet + Vec3::Y * 1.75;
    for i in 0..4 {
        let u = t * 1.2 - i as f32 * 0.12;
        if !(0.0..1.).contains(&u) {
            continue;
        }
        let r = 0.3 + 2.5 * rush(u);
        let c = s.c * fade(u);
        let (x, y) = (b.right * r, b.up * r * 0.8);
        for side in [0., std::f32::consts::PI] {
            b.slash(mouth, x, y, 0.13, c, side - 0.75, 1.5);
        }
        b.shock(s.feet, (s.r.max(5.) * 0.8) * rush(u), c * 0.8);
    }
    let k = fade(t);
    for i in 0..9 {
        let a = i as f32 * TAU / 9.;
        let p = s.feet + radial(a + t) * (0.8 + 1.7 * rush(t)) + Vec3::Y * (0.3 + 0.9 * t);
        b.puff(p, 0.62 * k, s.c * k, i);
    }
    b.seal(s.feet, 2.4 * rush(t * 2.5), s.school(), s.c * k, t);
    b.flare(mouth, 1.2 * k, s.c * k);
}
