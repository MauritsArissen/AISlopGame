use super::{super::brush::*, Cast};
use glam::{Vec3, vec3};
use std::f32::consts::{PI, TAU};

pub fn bolt(b: &mut Brush, s: &Cast) {
    let u = s.flown();
    let bow = b.up * 0.48 + b.right * 0.2;
    let path = |u: f32| s.at(u) + bow * pulse(u);
    if s.after() < 0.1 {
        b.trail(path, u - 0.62, u, 0.16, s.c);
        b.trail(path, u - 0.3, u, 0.055, s.heart);
        let at = path(u);
        for i in 0..4 {
            let a = i as f32 * PI / 4. + s.t * 9.;
            let d = (b.right * a.cos() + b.up * a.sin()) * if i % 2 == 0 { 0.44 } else { 0.24 };
            b.ray(at - d, at + d, 0.028, s.heart);
        }
        b.flare(at, 0.95, s.c);
        for i in 0..7 {
            let v = u - i as f32 * 0.07;
            if v > 0. {
                let off = (b.right * (hash(i) - 0.5) + b.up * (hash(i + 9) - 0.5)) * 0.5;
                b.flare(path(v) + off, 0.13, s.heart * (1. - i as f32 / 7.));
            }
        }
    }
    let t = s.after() * 1.6;
    b.burst(s.body, s.foot, 1., s.c, s.heart, t);
    if (0.0..1.).contains(&t) {
        b.emblem(s.body, 0.85 * rush(t * 2.), 1, s.c * fade(t), t);
    }
}
/// The mark of the moon, pressed on the enemy.
pub fn sigil(b: &mut Brush, s: &Cast) {
    let u = s.flown();
    if u < 1. {
        b.trail(|u| s.at(u) + b_up(u), u - 0.6, u, 0.11, s.c);
        b.flare(s.at(u) + b_up(u), 0.6, s.c);
    }
    let t = s.after() / 0.95;
    if !(0.0..1.).contains(&t) {
        return;
    }
    let f = pulse(t.sqrt());
    let at = s.body + Vec3::Y * 0.15 - b.forward * 0.4;
    let stamp = 1.9 - 0.95 * rush(t * 3.6);
    b.emblem(at, stamp, 1, s.heart * f, -t * 1.6);
    // A crescent closes around it.
    let (x, y) = (b.right, b.up);
    b.slash(
        at,
        x * 0.72,
        y * 0.72,
        0.55,
        s.c * f,
        1.1,
        4.4 * rush(t * 2.4),
    );
    b.flare(at, 1.3 * f, s.c * 0.7);
    b.sparks(s.body, s.c, 1.3, t, 13);
    b.shock(s.foot, 1.7 * rush(t * 1.7), s.c * fade(t));
}
fn b_up(u: f32) -> Vec3 {
    Vec3::Y * 0.42 * pulse(u)
}
/// Clock hands run backwards into the patient.
pub fn unwind(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.15;
    if t >= 1. {
        return;
    }
    let f = pulse(t);
    let size = f.sqrt();
    if s.hand.distance(s.body) > 1.6 {
        let path = |u: f32| s.at(u) + Vec3::Y * 0.9 * pulse(u);
        b.trail(path, t * 3.4 - 0.5, (t * 3.4).min(1.), 0.09, s.c);
    }
    let center = s.body - b.forward * 0.26;
    let radius = 1.45 * (1. - 0.6 * t * t);
    b.emblem(center, radius, 1, s.c * f, t * 2.6);
    let (right, up) = (b.right, b.up);
    let dial = |a: f32| right * a.sin() + up * a.cos();
    for i in 0..12 {
        let angle = i as f32 * TAU / 12. - t * 1.5;
        let c = if i % 3 == 0 { s.heart } else { s.c };
        let d = dial(angle);
        b.gem(center + d * radius, d, size * 0.13, size * 0.055, c);
    }
    for (rate, reach) in [(-9.7, 0.8), (-2.35, 0.55)] {
        let hand = dial(t * rate) * radius * reach;
        b.ray(center, center + hand, 0.026 * f, s.heart * f);
    }
    b.pillar(s.foot, 2.8, 0.6 * f, s.c * f * 0.6);
    b.seal(s.foot, 1.35 * size, 1, s.c * f, -t * 2.);
    b.motes(s.foot, 0.8, 2.1, s.heart * f, t, 11);
}
pub fn comet(b: &mut Brush, s: &Cast) {
    let u = s.flown();
    let arc = Vec3::Y * 1.5 + b.right * 0.6;
    let path = |u: f32| s.at(u) + arc * pulse(u);
    if s.after() < 0.12 {
        b.trail(path, u - 0.75, u, 0.42, s.c);
        b.trail(path, u - 0.4, u, 0.16, s.heart);
        b.flare(path(u), 1.5, s.c);
        b.gem(path(u), s.way(), 0.36, 0.23, s.heart);
        for i in 0..6 {
            let v = u - i as f32 * 0.09;
            if v > 0. {
                b.puff(path(v), 0.42 - i as f32 * 0.04, s.c.lerp(PINK, 0.4), i)
            }
        }
    }
    let t = s.after();
    if t > 0. {
        b.burst(s.body, s.foot, 2., s.c.lerp(PINK, 0.25), s.heart, t * 1.2);
        b.seal(s.foot, 2. * rush(t * 3.), 1, s.c * fade(t * 1.3), t);
    }
}
/// A silver stitch from one body to the other.
pub fn thread(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.1;
    if t >= 1. {
        return;
    }
    let f = pulse(t);
    let head = (t * 3.).min(1.);
    let (right, up) = (b.right, b.up);
    let path = |u: f32| {
        let a = u * 19.;
        s.at(u) + (right * a.cos() + up * a.sin()) * 0.17 * pulse(u) + up * 0.4 * pulse(u)
    };
    b.trail(path, (t * 3. - 1.4).max(0.), head, 0.05, s.heart);
    b.gem(path(head), s.way(), 0.32 * f, 0.03 * f, s.heart);
    for i in 0..5 {
        let h = 0.4 + 0.34 * i as f32;
        let k = rush(t * 4. - i as f32 * 0.5) * fade(t);
        let at = s.foot + Vec3::Y * h;
        let tilt = Vec3::Y * 0.14 * if i % 2 == 0 { 1. } else { -1. };
        let (u, v) = (Vec3::X * 0.55 + tilt, Vec3::Z * 0.55);
        b.looped(
            at,
            u,
            v,
            0.034 * k,
            s.c.lerp(s.heart, 0.5) * k,
            t * 4. + i as f32,
            TAU * 0.8,
        );
    }
    b.seal(s.foot, 1.1 * f, 1, s.c * f, t);
    b.motes(s.foot, 0.7, 1.9, s.heart * f, t, 9);
}
/// Time itself, seen from the front. Also the doorway of a short step.
pub fn clock(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.2;
    if t >= 1. {
        return;
    }
    let f = pulse(t.sqrt());
    let leap = s.feet.distance(s.foot) > 1.;
    if leap {
        let path = |u: f32| s.feet.lerp(s.foot, u) + Vec3::Y * (0.9 + 0.5 * pulse(u));
        let k = fade(t * 1.6);
        b.trail(path, 0., (t * 6.).min(1.), 0.5 * k, s.c * k);
        let gate = s.feet + Vec3::Y * 1.1;
        b.emblem(gate, 1.25 * fade(t * 1.3), 1, s.c * k, -t * 4.);
        b.sparks(gate, s.c, 1.5, t, 15);
    }
    let center = s.foot + Vec3::Y * 1.25 + b.forward * 0.35;
    let radius = if leap { 1.15 } else { 1.95 } * f;
    b.emblem(center, radius, 1, s.heart * f, -t * 0.9);
    let (right, up) = (b.right, b.up);
    for (rate, reach) in [(15., 0.78), (2.6, 0.5)] {
        let hand = (up * (t * rate).cos() + right * (t * rate).sin()) * radius * reach;
        b.ray(center, center + hand, 0.034 * f, s.heart * f);
    }
    b.seal(s.foot, radius * 1.15, 1, s.c * f, t);
    b.shock(s.foot, radius * 1.9 * rush(t * 1.5), s.c * fade(t));
    b.flare(center, radius * 1.4, s.c * 0.45);
    b.motes(s.foot, 1.1, 2.4, s.c * f, t * 1.3, 11);
}
pub fn starfall(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.3;
    if t >= 1. {
        return;
    }
    let f = pulse(t.sqrt());
    let sky = s.foot + Vec3::Y * 6.6;
    let path = |u: f32| s.hand.lerp(sky, u) + b_up(u);
    b.trail(path, t * 4. - 0.6, (t * 4.).min(1.), 0.2, s.c);
    b.emblem(sky, 2.4 * f, 1, s.heart * f, t * 1.4);
    b.flare(sky, 3.2 * f, s.c * 0.6);
    b.seal(s.foot, s.r * rush(t * 2.4), 1, s.c * f, -t);
    b.pillar(s.foot, 6.6, s.r * 0.35 * f, s.c * f * 0.45);
}
pub fn chorus(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.2;
    if t >= 1. {
        return;
    }
    let f = pulse(t);
    b.seal(s.foot, 2.1 * rush(t * 2.), 1, s.c * f, t);
    b.shock(s.foot, 5.2 * rush(t), s.c * fade(t) * 0.8);
    for i in 0..14 {
        let a = i as f32 * TAU / 14. + t * 2.;
        let r = 0.5 + 2.7 * rush(t);
        let wave = (a * 3. + t * 9.).sin() * 0.24;
        let at = s.foot + radial(a) * r + Vec3::Y * (1.2 + wave);
        b.gem(at, Vec3::Y, 0.24 * f, 0.09 * f, s.heart);
        b.flare(at, 0.5 * f, s.c);
        let next = s.foot + radial(a + TAU / 14.) * r;
        let wave = ((a + TAU / 14.) * 3. + t * 9.).sin() * 0.24;
        let to = next + Vec3::Y * (1.2 + wave);
        b.beam(at, to, 0.05 * f, s.c * f);
    }
    unwind(b, s);
}
/// A bubble in which the blow has not happened yet.
pub fn ripple(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.25;
    if t >= 1. {
        return;
    }
    let f = pulse(t.sqrt());
    let at = s.foot + Vec3::Y * 1.08;
    let r = 1.2 * rush(t * 3.);
    for i in 0..4 {
        let a = i as f32 * PI / 4. + t * 1.3;
        let u = radial(a) * r;
        b.looped(at, u, Vec3::Y * r, 0.026 * f, s.c * f, 0., TAU);
    }
    let (x, y) = (b.right * r, b.up * r);
    b.slash(at, x, y, 0.3, s.heart * f, t * 3., 3.6);
    b.slash(at, x, y, 0.22, s.c * f, t * 3. + PI, 2.8);
    b.looped(at, x, y, 0.045 * f, s.heart * f, 0., TAU);
    b.flare(at, r * 1.5, s.c * f * 0.4);
    for i in 0..3 {
        let u = (t * 1.8 + i as f32 / 3.) % 1.;
        b.shock(s.foot, 2.2 * u, s.c * fade(u) * f);
    }
    b.seal(s.foot, 1.5 * f, s.school(), s.c * f, t);
}
/// Light falls in and does not come back.
pub fn horizon(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.35;
    if t >= 1. {
        return;
    }
    let f = pulse(t.sqrt());
    let at = s.body + Vec3::Y * 0.35;
    for i in 0..5 {
        let dark = vec3(0.012, 0.004, 0.03);
        b.smoke(at, 0.95 * f, dark, i);
    }
    let tilt = b.up * 0.34 - b.forward * 0.5;
    for i in 0..4 {
        let r = (0.85 + 0.42 * i as f32) * f;
        let c = s.c.lerp(PINK, i as f32 * 0.17) * f;
        let spin = -t * (17. - 3. * i as f32) + i as f32 * 1.7;
        b.slash(at, b.right * r, tilt * r * 1.6, 0.42, c, spin, -4.1);
    }
    b.looped(
        at,
        b.right * 0.6 * f,
        b.up * 0.6 * f,
        0.05,
        s.heart * f,
        0.,
        TAU,
    );
    for i in 0..19 {
        let u = (t * 1.9 + hash(i)) % 1.;
        let d = radial(i as f32 * 2.39996 - u * 3.) * s.r * (1. - u) * 0.8;
        let p = s.foot + d + Vec3::Y * (0.2 + 1.2 * u);
        b.strip(p, p.lerp(at, 0.16), 0.006, 0.05 * u, s.c * u * f, true);
    }
    b.shock(s.foot, s.r * (1. - rush(t * 1.4)) + 0.4, s.c * f);
    b.seal(s.foot, s.r * 0.6 * f, 1, s.c * f, -t * 5.);
}
pub fn well(b: &mut Brush, s: &Cast) {
    let k = fade(s.t);
    b.seal(s.foot, s.r * rush(s.t * 2.), 1, s.heart * k, -s.t);
    b.shock(s.foot, s.r * rush(s.t * 1.7), s.c * k);
    b.pillar(s.foot, 4.2, s.r * 0.3 * k, s.c * k * 0.6);
    b.motes(s.foot, s.r * 0.8, 2.6, s.heart * k, s.t, 17);
}
/// One beat of a steady stream. The realm sends the next before it ends.
pub fn beam(b: &mut Brush, s: &Cast) {
    let k = fade((s.t - 0.36) * 4.);
    if k <= 0. {
        return;
    }
    let (right, up) = (b.right, b.up);
    b.beam(s.hand, s.body, 0.3 * k, s.c * k);
    b.beam(s.hand, s.body, 0.11 * k, s.heart * k);
    let length = s.hand.distance(s.body);
    for i in 0..2 {
        let turn = i as f32 * PI + b.time * 11.;
        let path: Vec<_> = (0..=26)
            .map(|j| {
                let u = j as f32 / 26.;
                let a = turn - u * length * 1.5;
                let off = (right * a.cos() + up * a.sin()) * 0.26 * pulse(u).sqrt();
                (s.at(u) + off, 0.05 * k, s.heart.lerp(PINK, 0.4) * k)
            })
            .collect();
        b.ribbon(&path, -48.);
    }
    b.emblem(s.hand, 0.5, 1, s.c * k, b.time * 3.);
    b.flare(s.hand, 0.8, s.c * k);
    b.flare(s.body, 1.3 + 0.25 * (b.time * 31.).sin(), s.c * k);
    b.sparks(s.body, s.c, 1.2, s.t * 1.8, 9);
}
pub fn meteor(b: &mut Brush, s: &Cast) {
    let k = pulse(s.t);
    let sky = s.foot + vec3(3.4, 11.5, -2.1);
    let path = |u: f32| s.hand.lerp(sky, u);
    b.trail(path, s.t * 5. - 0.5, (s.t * 5.).min(1.), 0.18, s.c);
    b.seal(s.foot, s.r * rush(s.t * 2.6), 1, s.heart * k, s.t);
    b.flare(sky, 2.4 * k, s.c);
}
