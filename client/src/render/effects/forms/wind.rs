//! The bow. Real arrows, moving air, feathers, paper and weather.
use super::{super::brush::*, Cast, glint};
use glam::{Vec3, Vec3Swizzles, vec3};
use std::f32::consts::TAU;

const DOWN: Vec3 = vec3(0.82, 0.87, 0.92);

/// A real arrow with a thin wake behind it.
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
    b.strip(tail, head, 0.013, 0.011, vec3(0.47, 0.264, 0.137), false);
    for side in [-1., 1.] {
        let lean = -way + b.up * side * 0.35;
        b.petal(tail + way * 0.24, lean, (0.24, 0.045), DOWN, 1., 0.8);
    }
    b.petal(
        head - way * 0.04,
        way,
        (0.2, 0.045),
        vec3(0.62, 0.68, 0.76),
        1.,
        1.4,
    );
    b.gleam(
        tail - way * 1.9,
        head,
        0.05 + w * 0.3,
        s.c.lerp(FOAM, 0.35),
        0.9,
    );
    b.trail(path, u - 0.6, u, w, s.c * 0.8);
}
fn aside(way: Vec3) -> Vec3 {
    way.cross(Vec3::Y).normalize_or(Vec3::X)
}
/// It stands in what it hit for a moment, still shivering.
fn stuck(b: &mut Brush, at: Vec3, way: Vec3, t: f32) {
    let k = fade((t - 0.45) * 4.);
    if t < 0. || k <= 0. {
        return;
    }
    let shiver = aside(way) * (t * 90.).sin() * 0.05 * fade(t * 4.);
    let tail = at - way * 0.62 + shiver;
    b.strip(
        tail,
        at,
        0.013 * k,
        0.013 * k,
        vec3(0.47, 0.264, 0.137),
        false,
    );
    for side in [-1., 1.] {
        b.petal(
            tail + way * 0.2,
            -way + b.up * side * 0.35,
            (0.22, 0.042),
            DOWN,
            k,
            0.8,
        );
    }
}
/// Bands of moving air around a point, each at its own height and speed.
fn gusts(b: &mut Brush, foot: Vec3, r: f32, c: [Vec3; 2], t: f32, n: usize) {
    if !(0.0..1.).contains(&t) {
        return;
    }
    let f = pulse(t.powf(0.6));
    for i in 0..n {
        let h = 0.15 + 1.9 * (i as f32 + 0.5) / n as f32;
        let r = r * (0.85 + 0.35 * hash(i + 3));
        let at = foot + Vec3::Y * (h + 0.35 * t);
        let tilt = Vec3::Y * 0.14 * (hash(i + 6) - 0.5);
        let spin = t * (11. - 4. * hash(i)) + i as f32 * 1.9;
        let c = c[0].lerp(c[1], hash(i + 9)) * f * 0.75;
        b.slash(
            at,
            Vec3::X * r + tilt,
            Vec3::Z * r - tilt,
            0.13,
            c,
            spin,
            2.6,
        );
    }
}
fn feathers(b: &mut Brush, foot: Vec3, r: f32, t: f32, k: f32, n: usize) {
    for i in 0..n {
        let u = (t * 0.9 + hash(i)).fract();
        let d = radial(i as f32 * 2.39996 + u * 4.) * r * (0.5 + 0.8 * hash(i + 4));
        let p = foot + d + Vec3::Y * (2.5 * (1. - u) + 0.1);
        let lean = radial(u * 6. + i as f32) + Vec3::Y * 0.5 * (u * 9. + i as f32).sin();
        let c = DOWN * (0.8 + 0.3 * hash(i + 7));
        b.petal(p, lean, (0.3, 0.055), c, k * pulse(u) * 1.4, 0.75);
    }
}
pub fn arrow(b: &mut Brush, s: &Cast) {
    shaft(b, s, s.body, 0.06);
    let t = s.after();
    if t >= 0. {
        let way = s.way();
        stuck(b, s.body + way * 0.12, way, t);
        glint(b, s.body, 0.85 * rush(t * 9.), s.heart, fade(t / 0.2));
        b.grind(s.body, -way * 0.6, 0.8, t / 0.4, 9);
        b.drops(s.body, way * 0.6, 0.7, t / 0.45, 5);
        for i in 0..5 {
            let a = i as f32 * TAU / 5. + 0.4;
            let d = b.right * a.cos() + b.up * a.sin();
            let u = rush(t * 5.);
            b.gleam(
                s.body + d * 0.2,
                s.body + d * (0.25 + 0.5 * u),
                0.035,
                s.c,
                fade(t * 4.),
            );
        }
    }
}
/// Drawn to the ear. It goes in one side and out the other.
pub fn pierce(b: &mut Brush, s: &Cast) {
    shaft(b, s, s.body, 0.2);
    let t = s.after();
    if t < 0. {
        return;
    }
    let k = fade(t * 2.3);
    let way = s.way();
    let beyond = s.body + way * 2.8 * rush(t * 6.);
    b.gleam(
        s.hand.lerp(beyond, 0.12 + 0.75 * rush(t * 2.)),
        beyond,
        0.16 * k,
        s.c.lerp(FOAM, 0.35),
        k,
    );
    let side = aside(way);
    for i in 0..3 {
        // Air punched open behind it.
        let at = s.body + way * (0.8 * i as f32 - 0.2);
        let r = (0.35 + 0.2 * i as f32) * (0.4 + 0.9 * rush(t * 4. - i as f32 * 0.2));
        b.slash(at, side * r, Vec3::Y * r, 0.3, s.c * k * 0.8, i as f32, TAU);
    }
    let flicker = (t * 27.) as usize;
    b.arc(s.hand, s.body, s.c * k, 0.05 * k, 0.2, 0.55, flicker);
    b.grind(s.body, way * 1.4, 1.3, t / 0.5, 17);
    b.drops(s.body, way * 1.4, 1.1, t / 0.5, 8);
    b.burst(s.body, s.foot, 1.05, s.c, s.heart, t * 1.6);
    if s.spell.key == "thunderhead" {
        b.storm(s.foot, t * 1.1);
        b.crack(s.foot, 1.7 * rush(t * 7.), s.c, fade(t / 0.7), 8);
        b.kick(s.foot, 1.1, t / 0.75, 7);
    }
}
pub fn fork(b: &mut Brush, s: &Cast) {
    shaft(b, s, s.body, 0.12);
    let t = s.after();
    if !(0.0..1.).contains(&t) {
        return;
    }
    let k = fade(t * 2.);
    let flicker = (t * 23.) as usize;
    b.arc(s.hand, s.body, s.c * k, 0.08 * k, 0.31, 0.8, flicker);
    b.arc(s.hand, s.body, s.heart * k, 0.03 * k, 0.1, 1.1, flicker + 5);
    for i in 0..5 {
        let d = radial(i as f32 * TAU / 5. + 0.5) * 1.6 + Vec3::Y * (hash(i) - 0.6);
        b.arc(
            s.body,
            s.body + d,
            s.c * k,
            0.03 * k,
            0.05,
            0.6,
            i * 9 + flicker,
        );
    }
    b.grind(s.body, Vec3::Y * 0.4, 1.1, t / 0.55, 15);
    b.burst(s.body, s.foot, 1., s.c, s.heart, t * 1.7);
}
/// Ribbons of wind wrap around a friend.
pub fn gale(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.2;
    if t >= 1. {
        return;
    }
    if s.hand.distance(s.body) > 1.6 {
        for i in 0..3 {
            let off = i as f32 * 0.07;
            let bow = b.right * (i as f32 - 1.) * 0.5;
            let path = |u: f32| s.at(u) + (Vec3::Y * 0.7 + bow) * pulse(u);
            b.trail(path, t * 4. - 0.6 - off, (t * 4. - off).min(1.), 0.09, s.c);
        }
    }
    gusts(b, s.foot, 0.78, [s.c, s.heart], t, 8);
    b.dust(s.foot, 1.5 * rush(t * 1.6), 0.45 * fade(t), 5);
    feathers(b, s.foot, 0.85, t, pulse(t.sqrt()), 9);
}
/// A hawk of moving air. It comes down on an enemy or lands on the wrist.
pub fn wing(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.2;
    if t >= 1. {
        return;
    }
    let f = pulse(t.powf(0.5));
    let harms = s.hand.distance(s.body) > 1.6;
    let path = |u: f32| {
        if harms {
            s.at(u) + Vec3::Y * (2.9 * pulse(u.sqrt()) + 0.3 * (1. - u))
        } else {
            let a = 1.2 + u * 5.;
            s.foot + radial(a) * 1.25 * (1. - 0.4 * u) + Vec3::Y * (1.2 + 1.7 * u)
        }
    };
    let u = if harms { rush(t * 1.7) } else { t };
    let at = path(u);
    hawk(
        b,
        at,
        path(u + 0.03) - path(u - 0.03),
        0.95 * f,
        s.c,
        (t * 26.).sin(),
    );
    b.trail(path, u - 0.35, u, 0.2 * f, s.c * f * 0.7);
    if harms && t > 0.42 {
        let t = (t - 0.42) / 0.58;
        for i in 0..3 {
            let way = (b.right * 0.4 - b.up).normalize();
            let at = s.body + b.right * (i as f32 - 1.) * 0.24;
            b.cut(at, way, 0.7, 0.075, FOAM.lerp(s.c, 0.5), t * 1.7);
        }
        b.arc(
            s.body + Vec3::Y * 5.,
            s.body,
            s.c * fade(t * 2.),
            0.07,
            0.,
            1.,
            (t * 20.) as usize,
        );
        b.burst(s.body, s.foot, 0.85, s.c, s.heart, t);
    }
    feathers(b, if harms { s.foot } else { s.feet }, 1.1, t, f, 13);
    b.dust(s.feet, 1.5 * rush(t * 1.7), 0.45 * fade(t), 3);
}
pub fn hawk(b: &mut Brush, at: Vec3, way: Vec3, size: f32, c: Vec3, beat: f32) {
    if size < 0.05 {
        return;
    }
    let flat = way - b.forward * way.dot(b.forward);
    let nose = flat.normalize_or(b.up) * 0.55 + b.up * 0.2;
    b.wing(at, size, c, beat * 0.75);
    b.petal(
        at - nose * 0.42 * size,
        nose,
        (0.85 * size, 0.13 * size),
        c.lerp(DOWN, 0.55),
        1.,
        0.6,
    );
    for i in 0..3 {
        let fan = -nose + b.right * (i as f32 - 1.) * 0.3;
        b.petal(
            at - nose * 0.3 * size,
            fan,
            (0.5 * size, 0.075 * size),
            c.lerp(DOWN, 0.4),
            0.9,
            0.6,
        );
    }
    b.flare(at, 0.6 * size, c * 0.35);
}
/// Over backwards and away. Only the dust shows where they stood.
pub fn tumble(b: &mut Brush, s: &Cast) {
    let k = fade(s.t / 0.4);
    let path = |u: f32| s.feet.lerp(s.foot, u) + Vec3::Y * (0.7 + 1.1 * pulse(u));
    b.trail(path, 0., rush(s.t * 5.), 0.22 * k, s.c * k * 0.8);
    for i in 0..5 {
        let off = b.right * (hash(i) - 0.5) * 0.8 + Vec3::Y * (hash(i + 4) - 0.4) * 0.9;
        let head = rush(s.t * 5.5);
        let a = (head - 0.45 - 0.2 * hash(i + 8)).max(0.);
        b.gleam(path(a) + off, path(head) + off, 0.04, s.heart, k * 0.7);
    }
    b.kick(s.feet, 1.1, s.t / 0.75, 8);
    b.kick(s.foot, 0.75, (s.t - 0.3) / 0.6, 5);
    feathers(b, s.feet, 0.9, s.t, fade(s.t), 11);
}
pub fn snare(b: &mut Brush, s: &Cast) {
    shaft(b, s, s.foot + Vec3::Y * 0.2, 0.12);
    let t = s.after() / 1.1;
    if !(0.0..1.).contains(&t) {
        return;
    }
    let k = fade(t);
    let r = s.r * rush(t * 3.);
    b.shock(s.foot, s.r * 1.1 * rush(t * 2.), s.c * k * 0.7);
    b.kick(s.foot, 1.1, t, 7);
    let flicker = (t * 21.) as usize;
    let hub = s.foot + Vec3::Y * 0.35;
    for i in 0..9 {
        let a = i as f32 * TAU / 9.;
        let ground = b.t;
        let rim = |a: f32| ground.point((s.foot + radial(a) * r).xz()) + Vec3::Y * 0.16;
        let (out, next) = (rim(a), rim(a + TAU / 9.));
        b.arc(hub, out, s.c * k, 0.03 * k, 0.12, 0.4, i * 5 + flicker);
        b.arc(
            out,
            next,
            s.heart * k * 0.8,
            0.02 * k,
            0.06,
            0.35,
            i * 7 + flicker,
        );
    }
    let fog = vec3(0.5, 0.6, 0.72);
    for i in 0..14 {
        let d = radial(i as f32 * 2.39996) * r * hash(i + 3).sqrt();
        let p = b.t.point((s.foot + d).xz()) + Vec3::Y * 0.4;
        b.haze(p, 0.85, fog, i, 0.6 * k);
    }
    b.grind(hub, Vec3::Y, 1.2, t * 1.8, 13);
}
/// The wind turns, everywhere at once.
pub fn compass(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.3;
    if t >= 1. {
        return;
    }
    let f = pulse(t.sqrt());
    for i in 0..14 {
        let a = i as f32 * TAU / 14. + t * 0.9;
        let lift = 0.35 + 1.3 * hash(i + 2);
        let path = |u: f32| {
            s.foot + radial(a + u * 1.6) * (0.5 + 3.8 * u) + Vec3::Y * (lift + 0.7 * pulse(u))
        };
        let head = rush(t * 1.4 + 0.1 * hash(i));
        b.trail(
            path,
            head - 0.5,
            head,
            0.12,
            s.c.lerp(s.heart, hash(i)) * fade(t),
        );
    }
    gusts(b, s.foot, 0.85, [s.c, s.heart], t, 7);
    b.dust(s.foot, 3.6 * rush(t * 1.4), 0.55 * fade(t), 7);
    feathers(b, s.foot, 2.2, t, f, 17);
    b.motes(s.foot, 1.6, 2.2, s.heart * f, t, 15);
}
/// The blow passes through the picture the hero left behind.
pub fn evade(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.1;
    if t >= 1. {
        return;
    }
    let f = pulse(t.powf(0.6));
    for side in [-1., 1.] {
        for i in 0..7 {
            let u = i as f32 / 6.;
            let shift = b.right * side * (0.15 + (0.75 + 0.3 * u) * rush(t));
            let at = s.foot + shift + Vec3::Y * (0.25 + 1.6 * u);
            b.puff(at, 0.42 * f, s.c * f * 0.6, i + 5);
            let way = b.right * side;
            b.gleam(at - way * 0.8 * rush(t * 2.), at, 0.04, s.heart, f * 0.55);
        }
    }
    gusts(b, s.foot, 0.95, [s.c, s.heart], t, 5);
    feathers(b, s.foot, 1.2, t, f, 21);
    b.dust(s.foot, 1.8 * rush(t * 1.5), 0.5 * fade(t), 6);
}
pub fn arrowrain(b: &mut Brush, s: &Cast) {
    let sky = s.foot + Vec3::Y * 8.;
    for i in 0..5 {
        let off = b.right * (i as f32 - 2.) * 0.7 + Vec3::Y * hash(i);
        let path = |u: f32| s.hand.lerp(sky + off, u);
        let u = s.t * 3.5 - i as f32 * 0.1;
        if (0.0..1.2).contains(&u) {
            let (p, q) = (path(u - 0.1), path(u));
            b.strip(p, q, 0.012, 0.01, vec3(0.47, 0.264, 0.137), false);
            b.trail(path, u - 0.4, u.min(1.), 0.06, s.c);
        }
    }
    b.dust(s.foot, s.r * rush(s.t * 1.8), 0.5 * fade(s.t), 3);
}
pub fn whirl(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.3;
    if t >= 1. {
        return;
    }
    let f = pulse(t.sqrt());
    for i in 0..13 {
        let h = i as f32 / 12.;
        let r = s.r * (0.18 + 0.62 * h * h + 0.1 * hash(i)) * rush(t * 2.);
        let at = s.foot + Vec3::Y * (0.15 + 3.6 * h);
        let spin = t * (15. - 6. * h) + i as f32 * 2.3;
        let c = s.c.lerp(s.heart, hash(i)) * f * (0.9 - 0.6 * h);
        b.slash(at, Vec3::X * r, Vec3::Z * r, 0.16, c, spin, 3.4);
    }
    for i in 0..12 {
        let u = (t * 1.6 + hash(i)).fract();
        let d = radial(i as f32 * 2.4 + u * 9.) * s.r * (0.2 + 0.6 * u);
        let p = s.foot + d + Vec3::Y * (0.2 + 2.4 * u);
        b.haze(p, 0.5, vec3(0.52, 0.5, 0.46), i, 0.5 * f * pulse(u));
    }
    b.dust(s.foot, s.r * rush(t * 1.8), 0.7 * fade(t), 9);
    feathers(b, s.foot, s.r * 0.6, t, f, 13);
}
/// A wall of air, away from the hero.
pub fn gust(b: &mut Brush, s: &Cast) {
    let k = fade(s.t * 1.3);
    let front = s.r * rush(s.t * 2.);
    b.shock(s.feet, front, s.heart * k * 0.45);
    b.dust(s.feet, front * 1.05, 0.95 * k, 4);
    for i in 0..26 {
        let a = i as f32 * TAU / 26. + 0.2 * hash(i);
        let lift = Vec3::Y * (0.2 + 1.5 * hash(i + 3));
        let path = |u: f32| s.feet + radial(a + 0.35 * u) * s.r * u + lift;
        let head = rush(s.t * 2.2 - hash(i) * 0.15);
        let c = s.c.lerp(s.heart, 0.4 + 0.6 * hash(i + 8)) * k * 0.7;
        b.trail(path, head - 0.4, head, 0.1, c);
        let p = b.t.point((s.feet + radial(a) * front).xz()) + Vec3::Y * 0.3;
        b.haze(p, 0.75, vec3(0.55, 0.51, 0.44), i, 0.7 * k);
    }
    b.kick(s.feet, 1.2, s.t / 0.7, 9);
}
/// An iron trap, thrown so that it lands open.
pub fn mine(b: &mut Brush, s: &Cast) {
    let u = (s.t * 3.2).min(1.);
    let path = |u: f32| s.hand.lerp(s.foot + Vec3::Y * 0.1, u) + Vec3::Y * 0.9 * pulse(u);
    let iron = vec3(0.3, 0.31, 0.36);
    if u < 1. {
        let at = path(u);
        for side in [0., TAU / 2.] {
            let turn = s.t * 11. + side;
            let d = b.right * turn.cos() + b.up * turn.sin();
            let e = b.right * (turn + 1.1).cos() + b.up * (turn + 1.1).sin();
            b.strip(at + d * 0.34, at + e * 0.34, 0.045, 0.045, iron, false);
            b.gem(at + d * 0.34, -d, 0.2, 0.05, iron * 1.6);
        }
        return;
    }
    let t = s.t - 0.31;
    b.kick(s.foot, 0.8, t / 0.7, 5);
    b.grind(s.foot + Vec3::Y * 0.2, Vec3::Y, 0.8, t / 0.5, 9);
    glint(b, s.foot + Vec3::Y * 0.4, 0.9 * rush(t * 7.), s.heart, fade(t * 3.));
}
/// Twigs and grass drop into place around the feet.
pub fn nest(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.1;
    if t >= 1. {
        return;
    }
    let k = fade((t - 0.6) * 2.5);
    for i in 0..26 {
        let a = i as f32 * 2.39996;
        let u = (t * 2.6 - 0.9 * hash(i)).clamp(0., 1.);
        let end = s.feet + radial(a) * s.r.max(2.) * 0.88 + Vec3::Y * 0.2;
        let at = end + Vec3::Y * 2.7 * (1. - u) * (1. - u);
        let lean = radial(a + 1.6 + (1. - u) * 5.) * 0.42;
        b.strip(at - lean, at + lean, 0.045 * k * u, 0.012, vec3(0.33, 0.23, 0.13), false);
    }
    b.scatter(s.feet + Vec3::Y * 1.2, 2., [s.c * 0.6, s.heart * 0.6], t, 17);
    b.kick(s.feet, 1.1, (t - 0.3) / 0.7, 7);
}

/// A sheet of paper that folds itself on the way over.
pub fn crane(b: &mut Brush, s: &Cast) {
    let u = s.flown();
    let path = |u: f32| s.at(u) + Vec3::Y * (0.9 * pulse(u) + 0.35 * u);
    let k = rush(s.t * 5.) * fade((s.after() - 0.55) * 2.4);
    if k > 0. {
        // Once it is there it circles the one it is meant for.
        let turn = s.after().max(0.) * 4.;
        let round = radial(turn) * 0.8 * rush(s.after() * 3.);
        let at = path(u) + round + Vec3::Y * 0.5 * rush(s.after() * 2.);
        let way = if u < 1. { s.way() } else { radial(turn + TAU / 4.) };
        origami(b, at, way, 0.62 * k, (s.t * 15.).sin());
        b.trail(path, u - 0.45, u, 0.07, s.c * k * fade(s.after() * 3.));
    }
    let t = s.after() / 1.1;
    if t > 0. {
        for i in 0..11 {
            // Loose sheets close around the target.
            let near = 1.5 - 0.9 * rush(t * 1.4);
            let d = radial(i as f32 * 2.39996 + t * 4.) * near;
            let at = s.foot + d + Vec3::Y * (0.3 + 1.5 * hash(i));
            let lean = radial(t * 8. + i as f32) + Vec3::Y * hash(i + 4);
            b.petal(at, lean, (0.24, 0.1), FOAM * 0.9, fade(t), 1.);
        }
        b.flare(s.body, 1.1 * fade(t * 2.), s.c * 0.5);
        b.motes(s.foot, 0.7, 2., s.heart * fade(t), t, 9);
    }
}
fn origami(b: &mut Brush, at: Vec3, way: Vec3, size: f32, beat: f32) {
    if size < 0.03 {
        return;
    }
    let (up, side) = (b.up * size, b.right * size);
    let flat = way - b.forward * way.dot(b.forward);
    let nose = (flat.normalize_or_zero() * 0.8 + b.right * 0.3).normalize() * size;
    let paper = vec3(0.95, 0.93, 0.86);
    for (turn, shade) in [(-1., 0.72), (1., 1.)] {
        let tip = at + side * turn * 0.95 + up * (0.35 + 0.6 * beat);
        let fold = at + side * turn * 0.4 + up * (0.3 + 0.22 * beat);
        let (front, back) = (at + nose * 0.3, at - nose * 0.3);
        b.solid.quad([front, fold, tip, at], (paper * shade).to_array(), -21.);
        let dark = paper * shade * 0.78;
        b.solid.quad([back, fold, tip, at], dark.to_array(), -21.);
    }
    let neck = at + nose * 0.75 + up * 0.5;
    b.strip(at, neck, 0.13 * size, 0.05 * size, paper * 0.9, false);
    b.strip(neck, neck + nose * 0.3 - up * 0.16, 0.06 * size, 0.004, paper, false);
    b.strip(at, at - nose * 0.95 + up * 0.42, 0.15 * size, 0.006, paper * 0.82, false);
    b.flare(at, size * 1.3, FOAM * 0.25);
}
