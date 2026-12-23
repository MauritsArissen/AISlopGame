//! The staff and the hours. Cold light with depth to it: glass, dust and
//! dark, and one clock face at most.
use super::{super::brush::*, Cast, glint};
use glam::{Vec3, Vec3Swizzles, vec3};
use std::f32::consts::{PI, TAU};

const VOID: Vec3 = vec3(0.03, 0.015, 0.07);

fn arch(u: f32) -> Vec3 {
    Vec3::Y * 0.42 * pulse(u)
}
/// Splinters of a star, thrown out and still turning.
fn shards(b: &mut Brush, at: Vec3, r: f32, c: [Vec3; 2], t: f32, n: usize) {
    if !(0.0..1.).contains(&t) {
        return;
    }
    let k = fade(t);
    for i in 0..n {
        let d = (radial(i as f32 * 2.39996) + Vec3::Y * (hash(i + 2) * 1.7 - 0.45)).normalize();
        let fly = 0.15 + (0.6 + 0.7 * hash(i + 5)) * rush(t * 1.3);
        let p = at + (d * fly - Vec3::Y * t * t * 0.55) * r;
        let lean = d + radial(t * 7. + i as f32) * t * 1.4;
        let size = (0.32 * k.sqrt() * r.sqrt(), 0.05 * r.sqrt());
        b.plume(p, lean, size, c[i % 2], k, 1.);
    }
}
pub fn bolt(b: &mut Brush, s: &Cast) {
    let u = s.flown();
    let bow = b.up * 0.48 + b.right * 0.2;
    let path = |u: f32| s.at(u) + bow * pulse(u);
    if s.after() < 0.08 {
        b.trail(path, u - 0.7, u, 0.2, s.c);
        b.trail(path, u - 0.36, u, 0.07, s.heart);
        let at = path(u);
        glint(b, at, 0.62 + 0.1 * (s.t * 50.).sin(), s.heart, 1.);
        b.flare(at, 0.8, s.c);
        b.flare(at, 0.34, FOAM);
        for i in 0..9 {
            let v = u - i as f32 * 0.06;
            if v > 0. {
                let off = (b.right * (hash(i) - 0.5) + b.up * (hash(i + 9) - 0.5)) * 0.4;
                let k = 1. - i as f32 / 9.;
                b.flare(path(v) + off, 0.12 * k, s.heart * k);
            }
        }
    }
    let t = s.after() * 1.7;
    b.burst(s.body, s.foot, 0.95, s.c, s.heart, t);
    shards(b, s.body, 0.95, [s.heart, s.c], t, 13);
}
/// A clock face of light: twelve strokes, a rim that is still being drawn
/// and two hands. `a` and `z` span the plane it stands or lies in.
pub fn dial(b: &mut Brush, at: Vec3, (a, z): (Vec3, Vec3), c: [Vec3; 2], k: f32, turn: [f32; 2]) {
    for i in 0..12 {
        let (y, x) = (i as f32 * TAU / 12.).sin_cos();
        let d = a * x + z * y;
        let (from, w) = if i % 3 == 0 {
            (0.74, 0.05)
        } else {
            (0.85, 0.028)
        };
        b.gleam(at + d * from, at + d * 0.96, w, c[1], k * 0.8);
    }
    b.slash(at, a, z, 0.07, c[0] * k, turn[0] * 0.3, 5.6);
    b.slash(
        at,
        a * 0.68,
        z * 0.68,
        0.05,
        c[0] * k * 0.6,
        -turn[0] * 0.5,
        4.4,
    );
    for (turn, reach, w) in [(turn[0], 0.8, 0.055), (turn[1], 0.52, 0.08)] {
        let (y, x) = turn.sin_cos();
        let hand = (a * x + z * y) * reach;
        b.gleam(at - hand * 0.15, at + hand, w, c[1], k);
    }
    b.flare(at, 0.2, c[1] * k);
}
/// The mark of the moon, pressed on the enemy.
pub fn sigil(b: &mut Brush, s: &Cast) {
    let u = s.flown();
    if u < 1. {
        b.trail(|u| s.at(u) + arch(u), u - 0.6, u, 0.13, s.c);
        b.flare(s.at(u) + arch(u), 0.6, s.c);
        b.flare(s.at(u) + arch(u), 0.24, s.heart);
    }
    let t = s.after() / 1.;
    if !(0.0..1.).contains(&t) {
        return;
    }
    let f = pulse(t.powf(0.6));
    let at = s.body + Vec3::Y * 0.15 - b.forward * 0.4;
    let (x, y) = (b.right * 0.78, b.up * 0.78);
    b.slash(at, x, y, 0.55, s.c * f, 1.1, 4.4 * rush(t * 2.4));
    b.flare(at, 1.1 * f, s.c * 0.5);
    shards(b, s.body, 0.7, [s.c, s.heart], (t - 0.12) * 1.5, 9);
}
/// What has happened runs back into the hands it came from.
pub fn unwind(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.2;
    if t >= 1. {
        return;
    }
    let f = pulse(t.powf(0.7));
    if s.hand.distance(s.body) > 1.6 {
        let path = |u: f32| s.at(u) + Vec3::Y * 0.9 * pulse(u);
        b.trail(path, t * 3.4 - 0.5, (t * 3.4).min(1.), 0.1, s.c);
    }
    let center = s.body + b.forward * 0.42;
    let (right, up) = (b.right, b.up);
    let radius = 1.12 * rush(t * 4.);
    // Backwards, and quickly.
    let turn = [1.57 + t * 15., 1.57 + t * 3.4];
    dial(
        b,
        center,
        (right * radius, up * radius),
        [s.c, s.heart],
        f * 0.8,
        turn,
    );
    for i in 0..3 {
        // Threads wind down from the crown to the heels.
        let turn = i as f32 * TAU / 3. - s.t * 5.;
        let coil =
            |u: f32| s.foot + radial(turn - u * 5.) * (0.35 + 0.42 * u) + Vec3::Y * (2.2 - 2.1 * u);
        let head = (t * 1.5).min(1.);
        b.trail(
            coil,
            (head - 0.6).max(0.),
            head,
            0.06,
            s.c.lerp(s.heart, 0.4) * fade(t),
        );
    }
    b.flare(s.body, 1. * f, s.c * f * 0.4);
    b.motes(s.foot, 0.8, 2.1, s.heart * f, 90. - t, 13);
}
pub fn comet(b: &mut Brush, s: &Cast) {
    let u = s.flown();
    let arc = Vec3::Y * 1.5 + b.right * 0.6;
    let path = |u: f32| s.at(u) + arc * pulse(u);
    let warm = s.c.lerp(PINK, 0.4);
    if s.after() < 0.1 {
        b.trail(path, u - 0.85, u, 0.5, s.c);
        b.trail(path, u - 0.45, u, 0.2, s.heart);
        let at = path(u);
        b.flare(at, 1.5, s.c);
        b.flare(at, 0.6, FOAM);
        for i in 0..5 {
            // A lump of ice, not a dot.
            let d = radial(i as f32 * 2.4 + s.t * 9.) * 0.12 + b.up * (hash(i) - 0.5) * 0.2;
            b.petal(
                at + d - s.way() * 0.2,
                s.way() + d,
                (0.52, 0.16),
                s.heart,
                1.,
                0.8,
            );
        }
        for i in 0..11 {
            let v = u - i as f32 * 0.06;
            if v > 0. {
                let off = radial(i as f32 * 2.4) * 0.03 * i as f32;
                b.puff(
                    path(v) + off,
                    0.48 - i as f32 * 0.03,
                    warm * (1. - i as f32 * 0.07),
                    i,
                );
            }
        }
    }
    let t = s.after();
    if t > 0. {
        b.burst(s.body, s.foot, 1.75, warm, s.heart, t * 1.25);
        b.crack(s.foot, 2.3 * rush(t * 6.), s.c, fade((t - 0.1) / 0.95), 6);
        b.kick(s.foot, 1.4, t / 0.85, 9);
        shards(b, s.body, 1.7, [s.heart, warm], t * 1.15, 21);
        b.shock(s.foot, 2.6 * rush(t * 2.2), s.c * fade(t * 1.7) * 0.7);
    }
}
/// A silver stitch from one body to the other.
pub fn thread(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.1;
    if t >= 1. {
        return;
    }
    let f = pulse(t.sqrt());
    let head = (t * 3.).min(1.);
    let (right, up) = (b.right, b.up);
    let path = |u: f32| {
        let a = u * 19.;
        s.at(u) + (right * a.cos() + up * a.sin()) * 0.15 * pulse(u) + up * 0.4 * pulse(u)
    };
    b.trail(path, (t * 3. - 1.4).max(0.), head, 0.07, s.heart);
    if head < 1. {
        let way = (path(head) - path(head - 0.03)).normalize_or(Vec3::Y);
        b.petal(path(head) - way * 0.2, way, (0.44, 0.03), FOAM, 1., 1.);
        b.gleam(
            path(head) - way * 0.3,
            path(head) + way * 0.3,
            0.035,
            s.heart,
            1.,
        );
    }
    for i in 0..4 {
        let k = rush(t * 4.5 - i as f32 * 0.55) * fade(t);
        if k <= 0. {
            continue;
        }
        let at = s.foot + Vec3::Y * (0.45 + 0.4 * i as f32);
        let tilt = Vec3::Y * 0.13 * if i % 2 == 0 { 1. } else { -1. };
        let (u, v) = (Vec3::X * 0.52 + tilt, Vec3::Z * 0.52);
        b.slash(
            at,
            u,
            v,
            0.12,
            s.c.lerp(s.heart, 0.5) * k,
            t * 6. + i as f32 * 1.9,
            4.9 * k,
        );
    }
    b.flare(s.body, 0.9 * f, s.c * f * 0.4);
    b.motes(s.foot, 0.7, 1.9, s.heart * f, t, 11);
}
/// Time itself, seen from the front. It stands behind the caster and turns.
pub fn clock(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.35;
    if t >= 1. {
        return;
    }
    let f = pulse(t.powf(0.6));
    let great = s.spell.key == "longnight";
    let center = s.foot + Vec3::Y * 1.45 + b.forward * 0.55;
    let radius = if great { 1.85 } else { 1.35 } * rush(t * 3.5);
    for i in 0..13 {
        let a = i as f32 * 2.39996 + t * 2.;
        let d = (b.right * a.cos() + b.up * a.sin()) * radius * (0.35 + 0.6 * hash(i));
        let c = VOID.lerp(s.c * 0.2, hash(i + 4));
        b.haze(
            center + d + b.forward * 0.2,
            0.7 * radius.sqrt(),
            c,
            i,
            f * 0.8,
        );
    }
    let plane = (b.right * radius, b.up * radius);
    dial(
        b,
        center,
        plane,
        [s.c, s.heart],
        f,
        [1.57 - t * 17., 1.57 - t * 2.9],
    );
    b.flare(center, radius * 1.2, s.c * f * 0.35);
    let n = if great { 25 } else { 15 };
    b.motes(s.foot, 1.1, 2.6, s.heart * f, t * 1.3, n);
    if great {
        b.shock(s.foot, 4. * rush(t * 1.4), s.c * fade(t));
        b.dust(s.foot, 3. * rush(t * 1.5), 0.5 * fade(t), 4);
    }
}
/// The place closes behind you like water and opens somewhere else.
pub fn blink(b: &mut Brush, s: &Cast) {
    let t = s.t / 0.95;
    if t >= 1. {
        return;
    }
    let up = Vec3::Y * 1.1;
    let shut = fade(s.t / 0.3);
    b.shell(s.feet + up, 1.15 * shut, 1.35 * shut, s.c, shut * 1.4, 2);
    for i in 0..14 {
        let d = radial(i as f32 * 2.39996) + Vec3::Y * (hash(i) * 2.2 - 1.);
        let p = s.feet + up;
        b.gleam(p + d * 1.4 * shut, p + d * 0.7 * shut, 0.045, s.heart, shut);
    }
    let path = |u: f32| s.feet.lerp(s.foot, u) + up + Vec3::Y * 0.25 * pulse(u);
    let k = fade(t * 1.8);
    b.trail(path, 0., rush(t * 7.), 0.32 * k, s.c * k);
    b.trail(path, 0.4, rush(t * 7.), 0.1 * k, s.heart * k);
    let open = rush(t * 4.);
    let k = fade(t);
    b.shell(s.foot + up, 1.25 * open, 1.45 * open, s.c, k * 1.1, 5);
    glint(b, s.foot + up, 1.5 * open, s.heart, fade(t * 3.4));
    shards(b, s.foot + up, 1.25, [s.heart, s.c], t, 17);
    b.motes(s.foot, 0.9, 2.2, s.heart * k, t, 11);
}
/// The sky darkens before it falls.
pub fn starfall(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.35;
    if t >= 1. {
        return;
    }
    let f = pulse(t.sqrt());
    let sky = s.foot + Vec3::Y * 6.6;
    let path = |u: f32| s.hand.lerp(sky, u) + arch(u);
    b.trail(path, t * 4. - 0.6, (t * 4.).min(1.), 0.24, s.c);
    for i in 0..15 {
        let d = radial(i as f32 * 2.39996 + t) * s.r * 0.62 * hash(i + 3).sqrt();
        b.haze(sky + d, 1.7, VOID.lerp(s.c * 0.16, hash(i)), i, f * 0.9);
        b.puff(sky + d * 0.8, 0.9 * f, s.c * f * 0.4, i);
    }
    for i in 0..11 {
        let d = radial(i as f32 * 2.39996) * s.r * 0.7 * hash(i + 9).sqrt();
        let k = pulse((t * 2.2 - hash(i) * 0.8).clamp(0., 1.));
        glint(b, sky + d - Vec3::Y * 0.2, 0.5 * k, s.heart, k);
    }
    b.shock(s.foot, s.r * rush(t * 2.), s.c * f * 0.6);
}
pub fn chorus(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.2;
    if t >= 1. {
        return;
    }
    for i in 0..3 {
        let u = t * 1.5 - 0.2 * i as f32;
        if (0.0..1.).contains(&u) {
            let r = 0.8 + 3. * rush(u);
            let at = s.foot + Vec3::Y * 1.1;
            b.shell(at, r, r * 0.8, s.c.lerp(s.heart, 0.3), 0.26 * fade(u), i);
        }
    }
    for i in 0..18 {
        let a = i as f32 * TAU / 18. + t * 2.;
        let r = 0.5 + 3. * rush(t);
        let wave = (a * 3. + t * 9.).sin() * 0.3;
        let p = s.foot + radial(a) * r + Vec3::Y * (1.1 + wave);
        b.plume(
            p,
            Vec3::Y + radial(a) * 0.3,
            (0.32, 0.05),
            s.heart,
            fade(t),
            1.,
        );
        b.flare(p, 0.32 * fade(t), s.c);
    }
    unwind(b, s);
}
/// A bubble in which the blow has not happened yet.
pub fn ripple(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.3;
    if t >= 1. {
        return;
    }
    let f = pulse(t.powf(0.5));
    let at = s.foot + Vec3::Y * 1.08;
    let r = 1.1 * rush(t * 3.6);
    b.shell(at, r, r * 1.2, s.c, f, 1);
    let (x, y) = (b.right * r * 1.02, b.up * r * 1.22);
    b.slash(at, x, y, 0.14, s.heart * f, t * 3., 2.6);
    b.slash(at, x, y, 0.14, s.c * f, t * 3. + PI, 2.);
    for i in 0..9 {
        // Dust that has stopped in the middle of falling.
        let d = radial(i as f32 * 2.39996) * 0.75 * hash(i).sqrt();
        let p = s.foot + d + Vec3::Y * (0.25 + 1.7 * hash(i + 5));
        b.flare(p, 0.1 * f, s.heart * f);
    }
    for i in 0..2 {
        let u = t * 1.5 - 0.3 * i as f32;
        if (0.0..1.).contains(&u) {
            b.shock(s.foot, 2. * rush(u), s.c * fade(u) * f * 0.7);
        }
    }
}
/// Light falls in and does not come back.
pub fn horizon(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.4;
    if t >= 1. {
        return;
    }
    let f = pulse(t.powf(0.5));
    let at = s.body + Vec3::Y * 0.45;
    let tilt = b.up * 0.3 - b.forward * 0.55;
    for i in 0..6 {
        let r = (0.95 + 0.4 * i as f32) * f;
        let c = s.c.lerp(PINK, i as f32 * 0.13).lerp(FOAM, 0.25 * hash(i)) * f;
        let spin = -t * (19. - 2.4 * i as f32) + i as f32 * 1.7;
        b.slash(
            at,
            b.right * r,
            tilt * r * 1.5,
            0.34,
            c * (1.1 - 0.1 * i as f32),
            spin,
            -4.6,
        );
    }
    for i in 0..9 {
        b.haze(at, 0.8 * f, VOID * 0.4, i, 1.);
    }
    b.shell(at, 0.62 * f, 0.62 * f, s.heart, f * 1.3, 3);
    for i in 0..30 {
        let u = (t * 1.9 + hash(i)).fract();
        let d = radial(i as f32 * 2.39996 - u * 3.) * s.r * (1. - u) * 0.85;
        let p = s.foot + d + Vec3::Y * (0.15 + 1.2 * u);
        b.gleam(
            p,
            p.lerp(at, 0.2),
            0.05 * u + 0.012,
            s.c.lerp(s.heart, u),
            pulse(u) * f,
        );
    }
    b.dust(s.foot, s.r * (1.15 - rush(t * 1.3)) + 0.3, 0.8 * f, 5);
}
pub fn well(b: &mut Brush, s: &Cast) {
    let k = fade(s.t);
    b.shock(s.foot, s.r * rush(s.t * 1.7), s.c * k);
    b.pillar(s.foot, 4.2, s.r * 0.22 * k, s.c * k * 0.5);
    let at = s.foot + Vec3::Y * 0.2;
    let r = s.r * rush(s.t * 2.4);
    b.shell(at, r, r * 0.55, s.c, 0.3 * k, 2);
    b.motes(s.foot, s.r * 0.8, 2.6, s.heart * k, s.t, 21);
}
/// One beat of a steady stream. The realm sends the next before it ends.
pub fn beam(b: &mut Brush, s: &Cast) {
    let k = fade((s.t - 0.36) * 4.);
    if k <= 0. {
        return;
    }
    let (right, up) = (b.right, b.up);
    b.beam(s.hand, s.body, 0.36 * k, s.c * k);
    b.beam(s.hand, s.body, 0.13 * k, s.heart * k);
    let length = s.hand.distance(s.body);
    for i in 0..3 {
        let turn = i as f32 * TAU / 3. + b.time * 11.;
        let path: Vec<_> = (0..=26)
            .map(|j| {
                let u = j as f32 / 26.;
                let a = turn - u * length * 1.5;
                let off = (right * a.cos() + up * a.sin()) * 0.28 * pulse(u).sqrt();
                (s.at(u) + off, 0.055 * k, s.heart.lerp(PINK, 0.4) * k)
            })
            .collect();
        b.ribbon(&path, -48.);
    }
    b.flare(s.hand, 0.9, s.c * k);
    b.flare(s.hand, 0.4, FOAM * k);
    b.flare(s.body, 1.2 + 0.25 * (b.time * 31.).sin(), s.c * k);
    for i in 0..4 {
        let a = b.time * 7. + i as f32 * 1.57;
        let d = (right * a.cos() + up * a.sin()) * 0.4;
        b.puff(s.body + d, 0.55 * k, s.c.lerp(PINK, 0.3) * k, i);
    }
    b.grind(s.body, -s.way(), 1., s.t * 2.2, 9);
}
/// The mark on the sky. The stone itself hangs over the field it will hit.
pub fn meteor(b: &mut Brush, s: &Cast) {
    let k = pulse(s.t);
    let sky = s.foot + vec3(3.4, 11.5, -2.1);
    let path = |u: f32| s.hand.lerp(sky, u);
    b.trail(path, s.t * 5. - 0.5, (s.t * 5.).min(1.), 0.22, s.c);
    b.shock(s.foot, s.r * rush(s.t * 2.), s.c * k * 0.6);
    b.dust(s.foot, s.r * 0.8, 0.4 * k, 3);
    b.flare(sky, 2.4 * k, s.c);
    let near = b.t.point(s.foot.xz()) + Vec3::Y * 0.2;
    b.motes(near, s.r * 0.8, 1.6, s.heart * k, 90. - s.t, 15);
}
