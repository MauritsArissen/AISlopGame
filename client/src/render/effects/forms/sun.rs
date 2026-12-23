use super::{super::brush::*, Cast};
use glam::{Vec3, Vec3Swizzles, vec3};
use std::f32::consts::{PI, TAU};

pub fn lance(b: &mut Brush, s: &Cast) {
    let (u, way) = (s.flown(), s.way());
    let tip = s.at(rush(u)) + way * 0.35;
    if s.t < 0.36 {
        let k = fade(s.t / 0.36);
        b.beam(tip - way * 2.3, tip, 0.15 * k, s.c * k);
        b.gem(tip, way, 0.4 * k, 0.12 * k, s.heart);
        b.flare(tip, 0.85, s.c * k * 0.7);
        let (x, y) = (b.right, b.up);
        b.slash(tip, x * 0.6, y * 0.6, 0.5, s.c * k, s.t * 9., 3.);
    }
    b.burst(s.body, s.foot, 0.92, s.c, s.heart, s.after() * 1.8);
}
/// Facets unfold about a shared rim on the off hand.
pub fn mirror(b: &mut Brush, s: &Cast) {
    let t = s.t / 0.95;
    let f = pulse(t);
    let size = f.sqrt();
    let at = s.feet + Vec3::Y * 1.18 - b.forward * 0.52;
    let (right, up) = (b.right, b.up);
    let axis = |a: f32| right * a.sin() + up * a.cos();
    let radius = size * (0.78 + 0.16 * t);
    for i in 0..12 {
        let a = i as f32 * TAU / 12. + t * 0.8;
        let d = axis(a);
        let tip = at + d * radius * if i % 2 == 0 { 1.34 } else { 1. };
        let u = at + axis(a - 0.16) * radius * 0.7;
        let v = at + axis(a + 0.16) * radius * 0.7;
        b.strip(u, tip, 0.07 * f, 0.002, s.heart * 0.9, false);
        b.strip(v, tip, 0.05 * f, 0.003, s.c * 0.8, true);
    }
    b.emblem(at, radius * 1.05, s.school(), s.c * f, -t);
    b.flare(at, 1.7 * f, s.c * 0.5);
    b.seal(s.feet, 1.5 * size, s.school(), s.c * f, t);
    b.shock(s.feet, 2.4 * rush(t), s.c * fade(t));
}
pub fn sunfall(b: &mut Brush, s: &Cast) {
    let fall = (s.t / 0.17).min(1.);
    let sun = s.body + Vec3::Y * 5.2 * (1. - fall * fall);
    if s.t < 0.42 {
        let k = fade((s.t - 0.17) / 0.25);
        b.emblem(sun, 0.95, 0, s.c * k, s.t * 5.);
        b.flare(sun, 1.5, s.c * k);
        b.flare(sun, 0.7, s.heart * k);
        b.trail(
            |u| sun + Vec3::Y * 3.6 * (1. - u),
            0.,
            1.,
            0.52 * k,
            s.c * k,
        );
    }
    let t = s.t - 0.17;
    if t > 0. {
        b.pillar(s.foot, 5.5, 0.85 * fade(t * 1.7), s.c * fade(t * 1.5));
        b.seal(s.foot, 2.1, 0, s.c * pulse(t * 1.2 + 0.2), t);
        b.burst(s.body, s.foot, 1.75, s.c, s.heart, t * 1.25);
    }
}
/// A mending light. Every healer carries it in another colour.
pub fn bless(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.05;
    if t >= 1. {
        return;
    }
    let f = pulse(t);
    if s.hand.distance(s.body) > 1.6 {
        let lift = Vec3::Y * 0.9;
        let path = |u: f32| s.at(u) + lift * pulse(u);
        b.trail(path, t * 3.4 - 0.5, (t * 3.4).min(1.), 0.09, s.c);
    }
    b.seal(s.foot, 1.25 * f.sqrt(), s.school(), s.c * f, t * 1.4);
    b.pillar(s.foot, 2.9, 0.62 * f, s.c * f * 0.62);
    for i in 0..3 {
        let turn = i as f32 * TAU / 3.;
        let spiral = |u: f32| {
            let r = 0.72 - 0.24 * u;
            s.foot + radial(turn + u * 5.6 + t * 2.) * r + Vec3::Y * (0.1 + u * 2.)
        };
        let head = (t * 1.6).min(1.);
        b.trail(spiral, (head - 0.55).max(0.), head, 0.075, s.c * fade(t));
        b.flare(spiral(head), 0.26, s.heart * f);
    }
    b.motes(s.foot, 0.78, 2.1, s.heart * f, t, 13);
}
pub fn chain(b: &mut Brush, s: &Cast) {
    let reach = (s.t * 6.4).min(1.) * fade((s.t - 0.34) * 3.);
    if reach > 0.01 {
        let way = s.way();
        let links = (s.hand.distance(s.body) / 0.29).clamp(3., 48.) as usize;
        b.beam(s.hand, s.at(reach), 0.12, s.c * 0.7);
        for i in 0..links {
            let u = (i as f32 + 0.41) / links as f32 * reach;
            let sag = Vec3::Y * pulse(u) * 0.2;
            let across = if i % 2 == 0 { b.up } else { b.right };
            b.looped(
                s.at(u) - sag,
                way * 0.2,
                across * 0.105,
                0.03,
                s.heart * 0.8,
                0.,
                TAU,
            )
        }
        b.gem(s.at(reach), way, 0.42, 0.16, s.heart);
    }
    b.burst(s.body, s.foot, 1.05, s.c, s.heart, (s.t - 0.16) * 1.7);
}
/// A streak of fire over the ground the hero has just crossed.
pub fn rush_in(b: &mut Brush, s: &Cast) {
    let path = |u: f32| s.feet.lerp(s.foot, u) + Vec3::Y * (0.75 + 0.35 * pulse(u));
    let head = (s.t / 0.16).min(1.);
    let k = fade(s.t * 1.5);
    b.trail(path, 0., head, 0.62 * k, s.c * k);
    b.trail(path, 0.3, head, 0.2 * k, s.heart * k);
    for i in 0..11 {
        let u = i as f32 / 10.;
        if u > head {
            break;
        }
        let at = b.t.point(path(u).xz()) + Vec3::Y * (0.2 + s.t * 1.1);
        b.puff(at, 0.34 + 0.4 * s.t, s.c * fade(s.t * 1.7), i);
    }
    b.burst(s.body, s.foot, 1.3, s.c, s.heart, (s.t - 0.13) * 1.5);
}
/// A splinter that breaks what the other was saying.
pub fn needle(b: &mut Brush, s: &Cast) {
    let u = s.flown();
    if s.after() < 0.09 {
        b.trail(|u| s.at(u), u - 0.55, u, 0.07, s.c);
        b.gem(s.at(u), s.way(), 0.38, 0.055, s.heart);
        b.flare(s.at(u), 0.42, s.c);
    }
    let t = s.after() * 1.6;
    if !(0.0..1.).contains(&t) {
        return;
    }
    let k = fade(t);
    let crown = s.body + Vec3::Y * 0.55;
    // The broken circle of the other spell.
    for i in 0..7 {
        let a = i as f32 * TAU / 7. + 0.3;
        let push = (b.right * a.cos() + b.up * a.sin()) * rush(t) * 0.5;
        let (x, y) = (b.right * 0.5, b.up * 0.5);
        b.looped(crown + push, x, y, 0.035 * k, s.heart * k, a - 0.3, 0.6);
    }
    for side in [-1., 1.] {
        let d = (b.right * side + b.up).normalize() * (0.45 + 0.5 * rush(t));
        b.ray(crown - d, crown + d, 0.045 * k, s.c * k);
    }
    b.burst(s.body, s.foot, 0.75, s.c, s.heart, t);
}
pub fn halo(b: &mut Brush, s: &Cast) {
    let t = s.t;
    let k = fade(t);
    b.seal(s.feet, s.r * rush(t * 2.2), 0, s.heart * k, t * 0.7);
    b.shock(s.feet, s.r * 1.1 * rush(t * 1.8), s.c * k);
    b.pillar(s.feet, 4.2, 0.9 * k, s.c * k * 0.8);
    for i in 0..18 {
        let d = radial(i as f32 * TAU / 18.) * s.r * rush(t * 2.);
        let at = b.t.point((s.feet + d).xz()) + Vec3::Y * (0.2 + t * 0.8);
        b.puff(at, 0.55 * k + 0.1, s.c * k, i);
    }
}
pub fn wheel(b: &mut Brush, s: &Cast) {
    let t = s.t / 0.62;
    if t >= 1.3 {
        return;
    }
    let k = fade((t - 0.45) * 1.4);
    let at = s.feet + Vec3::Y * 0.85;
    let turn = -rush(t) * 8.;
    for (i, (reach, lift)) in [(1., 0.), (0.72, 0.18), (0.47, -0.15)]
        .into_iter()
        .enumerate()
    {
        let (u, v) = (Vec3::X * s.r * reach, Vec3::Z * s.r * reach);
        let c = s.c.lerp(s.heart, i as f32 * 0.35) * k;
        b.slash(
            at + Vec3::Y * lift,
            u,
            v,
            0.44,
            c,
            turn + 2.9 + i as f32,
            -4.6,
        );
    }
    b.shock(s.feet, s.r * 1.06 * rush(t), s.c * k);
    b.seal(
        s.feet,
        s.r * 0.6 * rush(t * 1.6),
        0,
        s.c * k * 0.8,
        turn * 0.3,
    );
    for i in 0..16 {
        let d = radial(turn + i as f32 * 0.2) * s.r * 0.88;
        let p = b.t.point((s.feet + d).xz()) + Vec3::Y * (0.6 + 0.3 * hash(i));
        b.puff(p, 0.5 * k, s.c * k * (i as f32 / 16.), i);
    }
}
/// Plates of light settle around the body.
pub fn ward(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.05;
    if t >= 1. {
        return;
    }
    let f = pulse(t.sqrt());
    let chest = s.foot + Vec3::Y * 1.12;
    for row in 0..3 {
        let h = row as f32 - 1.;
        let r = 0.98 - h.abs() * 0.24;
        for i in 0..6 {
            let a = (i as f32 + h * 0.5) * TAU / 6. + t * (1.1 + h * 0.4);
            let d = radial(a);
            let at = chest + d * r * (1.9 - 0.9 * rush(t * 2.4)) + Vec3::Y * h * 0.68;
            let side = d.cross(Vec3::Y);
            let up = Vec3::Y * 0.31 - d * h * 0.1;
            let c = s.c.lerp(s.heart, hash(i + row * 7)) * f;
            b.ribbon(
                &[(at - up, 0.05, c), (at, 0.27, c), (at + up, 0.05, c)],
                -23.,
            );
            b.looped(at, side * 0.23, up * 0.9, 0.014 * f, s.heart * f, 0.52, TAU);
        }
    }
    b.seal(s.foot, 1.6 * f, s.school(), s.c * f, -t);
    b.shock(s.foot, 2.2 * fade(t), s.c * f * 0.7);
    b.flare(chest, 1.8 * f, s.c * 0.4);
}
pub fn toll(b: &mut Brush, s: &Cast) {
    let t = s.t;
    let k = fade((t - 0.4) * 1.5);
    let swing = (t * 13.).sin() * 0.34 * fade(t);
    let hang = s.feet + Vec3::Y * 3.5;
    let axis = -(Vec3::Y + b.right * swing).normalize();
    let across = b.right - axis * b.right.dot(axis);
    // A bell in profile: crown, waist and lip.
    let shape = [
        (0., 0.1),
        (0.14, 0.26),
        (0.5, 0.34),
        (0.78, 0.44),
        (0.95, 0.62),
    ];
    for side in [-1., 1.] {
        for w in shape.windows(2) {
            let p = |(h, r): (f32, f32)| hang + axis * h + across * r * side;
            b.ray(p(w[0]), p(w[1]), 0.05 * k, s.heart * k);
        }
    }
    let (lip, depth) = (hang + axis * 0.95, b.forward * 0.17 + b.up * 0.05);
    b.looped(lip, across * 0.62, depth, 0.04 * k, s.heart * k, 0., TAU);
    b.gem(
        hang + axis * 1.02 + across * swing * 0.7,
        axis,
        0.16 * k,
        0.09 * k,
        s.heart,
    );
    b.flare(hang + axis * 0.55, 1.35, s.c * k * 0.62);
    for i in 0..3 {
        let u = t * 1.25 - i as f32 * 0.17;
        if u > 0. {
            b.shock(s.feet, s.r * 1.05 * rush(u), s.c * fade(u));
            let r = 0.7 + u * 2.6;
            let c = s.c * fade(u * 1.3);
            b.looped(hang + axis * 0.6, b.right * r, b.up * r, 0.035, c, 0., TAU);
        }
    }
    b.seal(
        s.feet,
        s.r * 0.55 * rush(t * 2.),
        s.school(),
        s.c * k * 0.8,
        t * 0.4,
    );
}
/// The last blow. It comes straight down and splits the ground.
pub fn impact(b: &mut Brush, s: &Cast) {
    let t = s.t;
    let k = fade((t - 0.12) * 2.);
    let axis = (b.up + b.right * 0.35).normalize();
    let across = axis.cross(b.forward);
    b.slash(s.body, axis * 2., across * 1.3, 0.42, s.c * k, -0.4, 2.9);
    b.slash(s.body, axis * 1.5, across, 0.5, s.heart * k, -0.2, 2.6);
    let t = t - 0.1;
    if t <= 0. {
        return;
    }
    b.pillar(s.foot, 6.4, 0.72 * fade(t * 1.6), s.c * fade(t * 1.4));
    b.burst(s.body, s.foot, 1.9, s.c, s.heart, t * 1.2);
    for i in 0..7 {
        let d = radial(i as f32 * TAU / 7. + 0.3);
        let mut from = s.foot + Vec3::Y * 0.1;
        for j in 1..=4 {
            let reach = j as f32 * 0.62 * rush(t * 3.);
            let skew = d.cross(Vec3::Y) * (hash(i * 9 + j) - 0.5) * 0.5;
            let to = b.t.point((s.foot + d * reach + skew).xz()) + Vec3::Y * 0.1;
            let w = 0.08 * (1. - j as f32 * 0.2);
            b.strip(
                from,
                to,
                w,
                w * 0.6,
                s.heart.lerp(s.c, j as f32 * 0.25) * fade(t * 1.2),
                true,
            );
            from = to;
        }
    }
}
pub fn phoenix(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.45;
    if t >= 1. {
        return;
    }
    let f = pulse(t.sqrt());
    let back = s.feet + Vec3::Y * (1.5 + 0.9 * rush(t)) + b.forward * 0.3;
    b.wing(back, 2.4 * f, s.c * 0.8, (t * 9.).sin() * 0.5);
    b.wing(
        back + Vec3::Y * 0.12,
        1.5 * f,
        s.heart * 0.8,
        (t * 9. + 0.5).sin() * 0.5,
    );
    // Embers lift off around the hero, who stays in plain sight.
    for i in 0..8 {
        let d = radial(i as f32 * 2.39996) * (0.9 + 1.1 * hash(i));
        let at = s.feet + d + Vec3::Y * (0.2 + 2.6 * ((t * 1.3 + hash(i + 7)) % 1.));
        b.puff(at, 0.42 * f, s.c * 0.34 * f, i);
    }
    b.motes(s.feet, 1.4, 3.2, s.heart * f, t * 1.4, 22);
    b.pillar(s.feet, 6., 0.9 * f, s.c * f * 0.3);
    b.seal(s.feet, 2.6 * rush(t * 2.), 0, s.c * f * 0.8, t);
    b.shock(s.feet, s.r * rush(t * 1.2), s.c * fade(t));
}
pub fn zenith(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.5;
    if t >= 1. {
        return;
    }
    let f = pulse(t.sqrt());
    let sun = s.feet + Vec3::Y * (2.6 + 1.9 * rush(t * 1.6));
    b.emblem(sun, 1.45 * f, 0, s.heart * f, t * 2.);
    b.flare(sun, 2.8 * f, s.c * 0.8);
    b.flare(sun, 1.1 * f, s.heart);
    for i in 0..12 {
        let a = i as f32 * TAU / 12. + t * 0.8;
        let d = b.right * a.cos() + b.up * a.sin();
        let reach = if i % 2 == 0 { 2.5 } else { 1.7 };
        b.beam(sun + d * 0.7, sun + d * reach * f, 0.13 * f, s.c * f * 0.6);
    }
    b.pillar(s.feet, 5., 1.25 * f, s.c * f * 0.7);
    b.seal(s.feet, 2.7 * f, 0, s.c * f, -t);
    b.motes(s.feet, 1.5, 3., s.heart * f, t * 1.4, 19);
}
pub fn bind(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.35;
    if t >= 1. {
        return;
    }
    let f = pulse(t.sqrt());
    b.pillar(s.foot, 5.6, 0.95 * f, s.c * f);
    b.seal(s.foot, 1.7 * f, s.school(), s.heart * f, t * 1.8);
    for i in 0..3 {
        let h = 0.35 + 0.72 * i as f32;
        let drop = 3. * (1. - rush(t * 3. - i as f32 * 0.24));
        let at = s.foot + Vec3::Y * (h + drop);
        let r = 0.86 - 0.08 * i as f32;
        let turn = t * if i % 2 == 0 { 3. } else { -3. };
        let (u, v) = (Vec3::X * r, Vec3::Z * r);
        b.looped(at, u, v, 0.055 * f, s.c * f, turn, TAU);
        for j in 0..6 {
            let d = radial(turn + j as f32 * TAU / 6.);
            b.gem(at + d * r, Vec3::Y, 0.21 * f, 0.075 * f, s.heart);
        }
    }
    b.shock(s.foot, 2.8 * rush(t * 1.7), s.c * fade(t));
}
/// A shield thrown flat and spinning.
pub fn disc(b: &mut Brush, s: &Cast) {
    let u = s.flown();
    let back = fade(s.after() * 2.4);
    let at = if u < 1. { s.at(u) } else { s.at(rush(back)) };
    if s.after() < 0.42 {
        let spin = s.t * 31.;
        let (x, z) = (Vec3::X * 0.52, Vec3::Z * 0.52);
        for i in 0..4 {
            let start = spin + i as f32 * PI / 2.;
            b.slash(at, x, z, 0.6, s.c, start, 1.4);
        }
        b.looped(at, x * 0.86, z * 0.86, 0.045, s.heart, 0., TAU);
        b.gem(at, Vec3::Y, 0.13, 0.17, s.heart);
        b.flare(at, 1.1, s.c * 0.7);
        if u < 1. {
            b.trail(|v| s.at(v), u - 0.5, u, 0.3, s.c)
        }
    }
    b.burst(s.body, s.foot, 1.05, s.c, s.heart, s.after() * 1.6);
}
pub fn standard(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.55;
    if t >= 1. {
        return;
    }
    let k = fade((t - 0.72) * 3.6);
    let fall = 1. - rush(t * 4.);
    let foot = b.t.point((s.feet + b.right * 0.95).xz()) + Vec3::Y * 4. * fall;
    let top = foot + Vec3::Y * 3.15;
    b.strip(
        foot,
        top,
        0.045 * k,
        0.032 * k,
        vec3(0.55, 0.36, 0.17),
        false,
    );
    b.gem(top, Vec3::Y, 0.36 * k, 0.1 * k, s.heart);
    // A swallow-tailed cloth hangs from a crossbar and swings in the wind.
    let bar = top - Vec3::Y * 0.17;
    let half = 0.62 * k;
    b.strip(
        bar - b.right * (half + 0.09),
        bar + b.right * (half + 0.09),
        0.034 * k,
        0.034 * k,
        vec3(0.55, 0.36, 0.17),
        false,
    );
    for side in [-1., 1.] {
        b.gem(
            bar + b.right * side * (half + 0.12),
            b.right,
            0.1 * k,
            0.05 * k,
            s.heart,
        );
    }
    let time = b.time;
    let (right, away) = (b.right, b.forward);
    let sway = |u: f32, v: f32| time * 4.2 - v * 4.4 + u * 2.1;
    let cloth = |u: f32, v: f32| {
        let tail = 1.62 - 0.36 * (1. - (2. * u - 1.).abs());
        bar + right * (u - 0.5) * 2. * half - Vec3::Y * (0.03 + tail * v * k) - away * 0.03
            + away * sway(u, v).sin() * 0.13 * v
            + right * (time * 2.7 - v * 2.).sin() * 0.05 * v
    };
    let gold = vec3(1., 0.74, 0.25);
    const ACROSS: usize = 11;
    const DOWN: usize = 24;
    for i in 0..ACROSS {
        for j in 0..DOWN {
            let (u0, u1) = (i as f32 / ACROSS as f32, (i + 1) as f32 / ACROSS as f32);
            let (v0, v1) = (j as f32 / DOWN as f32, (j + 1) as f32 / DOWN as f32);
            let (u, v) = ((u0 + u1) * 0.5, (v0 + v1) * 0.5);
            let hem = !(0.09..=0.91).contains(&u) || !(0.05..=0.93).contains(&v);
            let dye = if hem { gold } else { vec3(0.6, 0.085, 0.05) };
            let light = 0.72 + 0.3 * sway(u, v).cos() * v.sqrt();
            b.solid.quad(
                [cloth(u0, v0), cloth(u0, v1), cloth(u1, v1), cloth(u1, v0)],
                (dye * light).to_array(),
                -21.,
            );
        }
    }
    // The sun of the wardens is sewn on in one piece.
    let sewn = |r: f32, way: f32| {
        let (u, v) = (0.5 + r * way.cos() / 1.24, 0.43 + r * way.sin() / 1.5);
        cloth(u, v) - away * 0.03
    };
    for i in 0..16 {
        let turn = |n: f32| (i as f32 + n) * TAU / 16.;
        let heart = sewn(0., 0.);
        b.solid.quad(
            [
                heart,
                sewn(0.19, turn(0.)),
                sewn(0.19, turn(0.5)),
                sewn(0.19, turn(1.)),
            ],
            gold.to_array(),
            -21.,
        );
        let reach = if i % 2 == 0 { 0.44 } else { 0.35 };
        b.solid.quad(
            [
                sewn(0.235, turn(-0.3)),
                sewn(0.235, turn(0.3)),
                sewn(reach, turn(0.)),
                sewn(reach, turn(0.)),
            ],
            gold.to_array(),
            -21.,
        );
    }
    b.seal(foot, 1.5 * rush(t * 3.), 0, s.heart * k, t);
    b.shock(s.feet, s.r * rush(t * 1.7), s.c * fade(t * 1.3));
    b.ring(s.feet, s.r * rush(t * 1.7), 0.07 * k, s.c * k, 1.);
    b.pillar(foot, 5., 0.5 * fade(t * 1.4), s.c * fade(t));
}
pub fn javelin(b: &mut Brush, s: &Cast) {
    let (u, way) = (s.flown(), s.way());
    if s.after() < 0.16 {
        let tip = s.at(u) + way * 0.2;
        let k = fade(s.after().max(0.) * 6.);
        b.beam(tip - way * 3.4, tip, 0.3 * k, s.c * k);
        b.beam(tip - way * 2.5, tip + way * 0.3, 0.1 * k, s.heart * k);
        b.gem(tip, way, 0.75, 0.17, s.heart);
        b.flare(tip, 1.5, s.c * k);
        for i in 0..3 {
            let at = tip - way * (0.7 + i as f32 * 0.65);
            let (x, y) = (way.cross(Vec3::Y).normalize_or_zero(), Vec3::Y);
            let r = 0.26 + 0.17 * i as f32;
            b.looped(at, x * r, y * r, 0.03 * k, s.c * k, s.t * 20., TAU);
        }
    }
    let t = s.after();
    if t > 0. {
        b.pillar(s.foot, 5., 0.9 * fade(t * 1.8), s.c * fade(t * 1.5));
        b.seal(s.foot, 2.2, 0, s.c * fade(t * 1.4), t);
        b.burst(s.body, s.foot, 2.1, s.c, s.heart, t * 1.15);
    }
}
pub fn kiln(b: &mut Brush, s: &Cast) {
    let k = fade(s.t);
    let lift = Vec3::Y * 2.2;
    let path = |u: f32| s.hand.lerp(s.foot, u) + lift * pulse(u);
    let u = s.t * 4.5;
    b.trail(path, u - 0.6, u.min(1.), 0.16, s.c);
    let t = s.t - 0.18;
    if t <= 0. {
        return;
    }
    b.seal(s.foot, s.r * rush(t * 2.6), 0, s.c * k, -t);
    b.shock(s.foot, s.r * 1.1 * rush(t * 2.), s.c * k);
    for i in 0..14 {
        let d = radial(i as f32 * 2.39996) * s.r * (0.2 + 0.7 * hash(i));
        let p = b.t.point((s.foot + d).xz());
        let rise = Vec3::Y * (0.4 + 2.6 * rush(t * 1.3) * hash(i + 5));
        b.puff(
            p + rise,
            0.7 + 0.8 * t,
            s.c.lerp(s.heart, fade(t * 2.)) * k,
            i,
        );
        b.smoke(
            p + rise * 1.4,
            0.6 * pulse(t),
            vec3(0.12, 0.08, 0.075),
            i + 5,
        );
    }
}
