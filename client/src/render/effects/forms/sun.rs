//! The lance and the shield. Steel that has been left in the sun: every blow
//! throws embers, every guard is a shell of warm light.
use super::{super::brush::*, Cast, glint, strike};
use glam::{Vec3, Vec3Swizzles, vec3};
use std::f32::consts::{PI, TAU};

const SOOT: Vec3 = vec3(0.12, 0.085, 0.075);

pub fn lance(b: &mut Brush, s: &Cast) {
    let t = s.t - 0.03;
    strike(b, s, 1.1, t);
    if t <= 0. {
        return;
    }
    let way = s.stroke(b);
    for i in 0..5 {
        // Flame clings to the cut and lifts off it.
        let u = i as f32 / 4. - 0.5;
        let p = s.body + way * u * 1.5 + Vec3::Y * t * 0.9;
        b.puff(
            p,
            0.26 + 0.35 * t,
            s.c.lerp(s.heart, fade(t * 4.)) * fade(t * 2.6),
            i,
        );
    }
    b.embers(s.body - Vec3::Y * 0.4, 0.55, 1.4, s.c, s.heart, t * 1.5, 11);
    b.kick(s.foot, 0.5, t / 0.55, 4);
}
/// The shield comes up and the light breaks on it.
pub fn mirror(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.05;
    if t >= 1. {
        return;
    }
    let f = pulse(t.powf(0.45));
    let at = s.feet + Vec3::Y * 1.1;
    let front = at + (s.hand - at).normalize_or_zero() * 0.45;
    glint(b, front, 1.6 * rush(s.t * 7.), s.heart, fade(s.t / 0.35));
    b.shell(
        at,
        1.16 * rush(t * 5.),
        1.3 * rush(t * 5.),
        s.c,
        f * 1.15,
        4,
    );
    for i in 0..9 {
        let a = i as f32 * TAU / 9. + 0.2;
        let d = b.right * a.cos() + b.up * a.sin();
        let u = rush(s.t * 2.6);
        let k = fade(s.t * 2.2);
        b.gleam(
            front + d * (0.3 + 0.9 * u),
            front + d * (0.6 + 1.5 * u),
            0.05,
            s.c,
            k,
        );
    }
    b.embers(s.feet, 0.95, 2.2, s.c, s.heart, t, 14);
    b.kick(s.feet, 0.7, s.t / 0.65, 5);
}
/// Noon in one place. The light comes down with the lance.
pub fn sunfall(b: &mut Brush, s: &Cast) {
    let t = s.t;
    let k = fade(t / 0.5);
    let sky = s.foot + Vec3::Y * 7.;
    b.pillar(s.foot, 7., 0.34 + 0.75 * fade(t * 5.), s.c * k);
    b.gleam(sky, s.foot, 0.2 * k, s.heart, k);
    b.cut(s.body, -Vec3::Y, 1.4, 0.13, s.heart, t / 0.38);
    b.crack(s.foot, 2.2 * rush(t * 6.), s.c, fade((t - 0.15) / 1.1), 1);
    b.kick(s.foot, 1.35, t / 0.8, 9);
    b.grind(s.body, Vec3::Y * 0.6, 1.2, t / 0.5, 12);
    b.burst(s.body, s.foot, 1.05, s.c, s.heart, t * 1.6);
    b.embers(s.foot, 1.35, 3., s.c, s.heart, t * 1.1, 20);
}
/// A mending light. Every healer carries it in another colour.
pub fn bless(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.1;
    if t >= 1. {
        return;
    }
    let f = pulse(t.sqrt());
    if s.hand.distance(s.body) > 1.6 {
        let lift = Vec3::Y * 0.9;
        let path = |u: f32| s.at(u) + lift * pulse(u);
        b.trail(path, t * 3.6 - 0.5, (t * 3.6).min(1.), 0.1, s.c);
        b.flare(path((t * 3.6).min(1.)), 0.45 * fade(t * 3.), s.heart);
    }
    // It falls like light through a window, from above and to one side.
    let slant = s.foot + Vec3::Y * 3.8 + b.right * 1.1;
    b.beam(slant, s.foot, 0.55 * f, s.c * f * 0.5);
    b.beam(
        slant + b.right * 0.4,
        s.foot + b.right * 0.2,
        0.2 * f,
        s.heart * f * 0.4,
    );
    b.flare(s.body, 0.95 * f, s.c * f * 0.45);
    for i in 0..2 {
        let turn = i as f32 * PI + s.t * 1.5;
        let spiral = |u: f32| {
            let r = 0.7 - 0.26 * u;
            s.foot + radial(turn + u * 5.6) * r + Vec3::Y * (0.08 + u * 2.)
        };
        let head = (t * 1.7).min(1.);
        b.trail(
            spiral,
            (head - 0.6).max(0.),
            head,
            0.06,
            s.c.lerp(s.heart, 0.4) * fade(t),
        );
        b.flare(spiral(head), 0.2, s.heart * fade(t));
    }
    if s.school() == 2 {
        b.scatter(s.foot + Vec3::Y * 1.7, 0.75, [s.c * 0.6, PINK * 0.8], t, 9);
    }
    b.motes(s.foot, 0.72, 2.1, s.heart * f, t, 13);
}
const GOLD: Vec3 = vec3(0.72, 0.49, 0.17);
pub fn chain(b: &mut Brush, s: &Cast) {
    let reach = (s.t * 6.4).min(1.) * fade((s.t - 0.4) * 3.);
    if reach > 0.02 {
        let up = b.up;
        let slack = |u: f32| {
            let whip = (u * 15. - s.t * 31.).sin() * 0.1 * fade(s.t * 5.) * pulse(u);
            s.at(u * reach) + up * whip - Vec3::Y * pulse(u) * 0.16
        };
        let count = (s.hand.distance(s.at(reach)) / 0.17).clamp(3., 90.) as usize;
        let (right, forward) = (b.right, b.forward);
        for i in 0..count {
            let u = |k: f32| (i as f32 + k) / count as f32;
            let (p, q) = (slack(u(-0.13)), slack(u(1.13)));
            let side = (q - p).cross(forward).normalize_or(right) * 0.046;
            if i % 2 == 0 {
                for side in [side, -side] {
                    b.strip(p + side, q + side, 0.018, 0.018, GOLD, false);
                }
                b.strip(p - side, p + side, 0.018, 0.018, GOLD * 0.7, false);
                b.strip(q - side, q + side, 0.018, 0.018, GOLD * 1.3, false);
            } else {
                b.strip(p, q, 0.024, 0.024, GOLD * 0.65, false);
            }
        }
        // The oath runs along the links as heat.
        let run = (s.t * 4.).fract();
        b.gleam(slack((run - 0.22).max(0.)), slack(run), 0.09, s.c, 0.8);
    }
    let t = s.t - 0.15;
    if t > 0. {
        for i in 0..3 {
            // Three turns of it around the arms.
            let k = fade((t - 0.35) * 2.6);
            let at = s.body + Vec3::Y * (0.24 * i as f32 - 0.3);
            let (u, v) = (Vec3::X * 0.52, Vec3::Z * 0.52);
            b.slash(at, u, v, 0.16, s.c * k, t * 5. + i as f32 * 2., 4.8);
        }
        b.grind(s.body, -s.way(), 1., t / 0.45, 14);
        b.dust(
            b.t.point(s.at(reach.max(0.2)).xz()),
            0.9,
            0.5 * fade(t * 1.6),
            3,
        );
        b.kick(s.foot, 0.7, t / 0.6, 5);
    }
}
/// Straight through everything between here and there.
pub fn rush_in(b: &mut Brush, s: &Cast) {
    let t = s.t;
    let k = fade(t / 0.32);
    let head = rush(t * 7.);
    for i in 0..9 {
        let off = b.right * (hash(i) - 0.5) * 0.9 + Vec3::Y * (0.25 + 0.19 * i as f32);
        let (a, z) = (s.feet + off, s.feet.lerp(s.foot, head) + off);
        b.gleam(
            a.lerp(z, 0.3 + 0.4 * hash(i + 3)),
            z,
            0.055,
            s.c.lerp(FOAM, 0.4),
            k * 0.85,
        );
    }
    for i in 0..8 {
        let u = i as f32 / 7.;
        let p = b.t.point(s.feet.lerp(s.foot, u).xz());
        let t = (t - u * 0.12) / 0.95;
        if (0.0..1.).contains(&t) {
            let c = vec3(0.46, 0.39, 0.31);
            b.haze(
                p + Vec3::Y * (0.2 + 0.4 * t),
                0.4 + 0.5 * t,
                c,
                i,
                0.75 * fade(t),
            );
            b.puff(p + Vec3::Y * 0.2, 0.34 * fade(t), s.c * fade(t * 1.4), i);
        }
    }
    let t = t - 0.09;
    if t > 0. {
        glint(b, s.body, 1.5 * rush(t * 8.), s.heart, fade(t / 0.25));
        b.grind(s.body, s.way(), 1.35, t / 0.5, 17);
        b.crack(s.foot, 1.5 * rush(t * 6.), s.c, fade(t / 0.9), 5);
        b.kick(s.foot, 1.3, t / 0.8, 9);
        b.embers(s.foot, 0.9, 1.9, s.c, s.heart, t * 1.3, 13);
    }
}
/// A flame leaves the hand and stands guard over somebody else.
pub fn relay(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.2;
    if t >= 1. {
        return;
    }
    let path = |u: f32| s.at(u) + Vec3::Y * 0.85 * pulse(u);
    let head = (t * 4.).min(1.);
    if t < 0.4 {
        b.trail(path, head - 0.55, head, 0.2, s.c);
        for i in 0..5 {
            let u = head - i as f32 * 0.08;
            if u > 0. {
                let k = fade((t - 0.22) * 6.);
                b.puff(
                    path(u),
                    0.36 - 0.05 * i as f32,
                    s.c.lerp(s.heart, 0.4) * k,
                    i,
                );
            }
        }
    }
    let t = (t - 0.2) / 0.8;
    if t > 0. {
        let f = pulse(t.powf(0.5));
        b.shell(s.foot + Vec3::Y * 1.05, 1.02, 1.28, s.c, f, 6);
        for i in 0..9 {
            let a = i as f32 * TAU / 9. + t * 3.;
            let p = s.foot + radial(a) * 0.82 + Vec3::Y * (0.1 + 0.4 * f);
            b.puff(p, 0.36 * f, s.c.lerp(s.heart, 0.3) * f, i);
        }
        b.embers(s.foot, 0.8, 2.3, s.c, s.heart, t, 13);
    }
}
/// A splinter that breaks what the other was saying.
pub fn needle(b: &mut Brush, s: &Cast) {
    let u = s.flown();
    if s.after() < 0. {
        let p = s.at(u);
        b.trail(|u| s.at(u), u - 0.5, u, 0.06, s.c);
        b.petal(p - s.way() * 0.3, s.way(), (0.62, 0.05), s.heart, 1., 0.7);
        b.gleam(p - s.way() * 0.5, p + s.way() * 0.35, 0.05, s.heart, 1.);
        return;
    }
    let t = s.after() / 0.8;
    if t >= 1. {
        return;
    }
    let k = fade(t);
    let crown = s.body + Vec3::Y * 0.5;
    glint(b, crown, 1.2 * rush(t * 7.), s.heart, fade(t * 3.6));
    for i in 0..15 {
        let a = i as f32 * 2.39996;
        let d = b.right * a.cos() + b.up * a.sin() + b.forward * (hash(i) - 0.5);
        let p = crown + d * (0.12 + (0.55 + 0.6 * hash(i + 4)) * rush(t * 1.4)) - Vec3::Y * t * t;
        let lean = d + radial(t * 9. + i as f32) * t;
        b.petal(
            p,
            lean,
            (0.3 * k, 0.055),
            s.heart.lerp(s.c, hash(i + 6)),
            k,
            1.,
        );
        if i % 3 == 0 {
            b.gleam(p, p + d * 0.24, 0.035, s.c, k);
        }
    }
    b.grind(crown, s.way() * 0.4, 0.7, t * 1.2, 7);
}
pub fn halo(b: &mut Brush, s: &Cast) {
    let t = s.t;
    let k = fade(t / 1.1);
    let front = s.r * rush(t * 1.9);
    b.crack(s.feet, 1.5 * rush(t * 6.), s.heart, fade(t / 0.8), 9);
    b.shock(s.feet, front, s.c * k * 0.75);
    for i in 0..24 {
        let a = i as f32 * TAU / 24. + 0.1 * hash(i);
        let p = b.t.point((s.feet + radial(a) * front).xz());
        let c = s.c.lerp(s.heart, fade(t * 2.5)) * k;
        b.puff(p + Vec3::Y * (0.2 + 0.3 * t), 0.5 * k + 0.08, c, i);
    }
    b.kick(s.feet, 1., t / 0.7, 7);
    b.embers(s.feet, s.r * 0.75, 2.4, s.c, s.heart, t, 26);
}
/// The lance goes round once and the fire with it.
pub fn wheel(b: &mut Brush, s: &Cast) {
    let t = s.t / 0.75;
    if t >= 1.5 {
        return;
    }
    let k = fade((t - 0.4) * 1.3);
    let front = s.r * (0.35 + 0.65 * rush(t * 1.5));
    let turn = 1.6 + rush(t) * TAU;
    let at = s.feet + Vec3::Y * 0.8;
    let round = |r: f32| (Vec3::X * r, Vec3::Z * r);
    let (u, v) = round(front);
    b.slash(at, u, v, 0.3, s.c * k, turn - 4.4, 4.4);
    let (u, v) = round(front * 0.8);
    b.slash(
        at + Vec3::Y * 0.12,
        u,
        v,
        0.18,
        s.heart * k,
        turn - 3.2,
        3.2,
    );
    for i in 0..26 {
        let u = i as f32 / 25.;
        let d = radial(turn - 4.6 * (1. - u));
        let p = b.t.point((s.feet + d * front * 0.94).xz());
        let c = s.c.lerp(s.heart, u * 0.6) * k * (0.25 + 0.75 * u);
        b.puff(p + Vec3::Y * (0.25 + 0.25 * hash(i)), 0.62 * k, c, i);
        if i % 5 == 0 {
            b.haze(p + Vec3::Y * (0.7 + t), 0.6, SOOT, i, 0.45 * k);
        }
    }
    b.dust(s.feet, s.r * (0.4 + 0.75 * rush(t)), 0.7 * fade(t / 1.4), 8);
    b.embers(s.feet, s.r * 0.85, 1.9, s.c, s.heart, t * 0.8, 24);
}
/// A shell that closes over the body. What drifts along it tells the school.
pub fn ward(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.15;
    if t >= 1. {
        return;
    }
    let f = pulse(t.powf(0.45));
    let at = s.foot + Vec3::Y * 1.08;
    let close = 1. + 0.55 * fade(t * 5.);
    b.shell(at, 1.06 * close, 1.32 * close, s.c, f, s.school() * 3);
    for i in 0..14 {
        let a = i as f32 * 2.39996 + t * (3.2 - 1.4 * hash(i));
        let h = 0.15 + 1.9 * hash(i + 3);
        let r = (1. - (h / 1.08 - 1.).powi(2) * 0.5) * (1.02 + 0.9 * fade(t * 3.));
        let (p, along) = (s.foot + radial(a) * r + Vec3::Y * h, radial(a + 1.4));
        match s.school() {
            0 => {
                let c = s.c.lerp(s.heart, hash(i)) * f;
                b.puff(p, 0.2 * f, c, i);
                b.gleam(p, p + Vec3::Y * 0.42, 0.03, s.heart, f * 0.8);
            }
            2 => {
                let bark = if i % 3 == 0 {
                    vec3(0.36, 0.6, 0.2)
                } else {
                    vec3(0.3, 0.2, 0.11)
                };
                b.petal(p, along + Vec3::Y * 0.5, (0.42, 0.13), bark, f * 1.4, 1.);
            }
            _ => b.plume(
                p,
                along + Vec3::Y * 0.3,
                (0.4, 0.075),
                s.heart,
                f * 0.75,
                1.,
            ),
        }
    }
    b.shock(s.foot, 1.9 * rush(t * 2.), s.c * fade(t * 1.6) * 0.6);
    if s.school() == 0 {
        b.embers(s.foot, 0.95, 2.1, s.c, s.heart, t, 12);
    }
}
/// A bell of gold hangs in the air for as long as it rings.
pub fn toll(b: &mut Brush, s: &Cast) {
    let t = s.t;
    let k = fade((t - 0.6) * 2.4) * (t * 9.).min(1.);
    let swing = (t * 11.).sin() * 0.36 * fade(t * 0.8);
    let hang = s.feet + Vec3::Y * 3.9;
    let axis = -(Vec3::Y + b.right * swing).normalize();
    let across = (b.right - axis * b.right.dot(axis)).normalize();
    let depth = axis.cross(across);
    let profile = [
        (0., 0.05),
        (0.05, 0.2),
        (0.17, 0.31),
        (0.45, 0.36),
        (0.72, 0.44),
        (0.88, 0.56),
        (0.98, 0.7),
        (1.03, 0.69),
    ];
    if k > 0.02 {
        const SIDES: usize = 22;
        for w in profile.windows(2) {
            for i in 0..SIDES {
                let ring = |j: usize, (h, r): (f32, f32)| {
                    let a = j as f32 * TAU / SIDES as f32;
                    hang + (axis * h + (across * a.cos() + depth * a.sin()) * r) * 1.1 * k.sqrt()
                };
                let a = (i as f32 + 0.5) * TAU / SIDES as f32;
                let out = across * a.cos() + depth * a.sin();
                if out.dot(b.forward) > 0.12 {
                    continue;
                }
                // Lit from the upper left, with a hard highlight like brass.
                let lit = (-out.dot(b.right) * 0.55 - out.dot(b.forward) * 0.6).clamp(0., 1.);
                let band = if w[0].0 > 0.8 || w[0].0 == 0.17 {
                    1.25
                } else {
                    1.
                };
                let c = GOLD * (0.42 + 0.75 * lit) * band + s.heart * lit.powi(9) * 0.9;
                b.solid.quad(
                    [
                        ring(i, w[0]),
                        ring(i + 1, w[0]),
                        ring(i + 1, w[1]),
                        ring(i, w[1]),
                    ],
                    c.to_array(),
                    -21.,
                );
            }
        }
        let tongue = hang + axis * 1.12 + across * swing * 1.1;
        b.flare(tongue, 0.4 * k, s.c * k);
        b.flare(hang + axis * 0.6, 1.5, s.c * k * 0.35);
    }
    let mouth = hang + axis;
    for i in 0..3 {
        let u = t * 1.3 - i as f32 * 0.2;
        if (0.0..1.).contains(&u) {
            let r = 0.5 + 2.6 * rush(u);
            b.shell(mouth, r, r, s.c.lerp(s.heart, 0.3), 0.24 * fade(u), i);
            b.shock(s.feet, s.r * 1.05 * rush(u), s.c * fade(u) * 0.7);
        }
    }
    b.dust(s.feet, s.r * rush(t * 1.3), 0.6 * fade(t), 2);
    b.kick(s.feet, 1.1, t / 0.8, 7);
}
/// The last blow. It comes straight down and splits the ground.
pub fn impact(b: &mut Brush, s: &Cast) {
    let t = s.t;
    b.cut(
        s.body + Vec3::Y * 0.3,
        -Vec3::Y,
        2.1,
        0.2,
        s.heart,
        t / 0.45,
    );
    b.pillar(s.foot, 7.5, 0.4 + 0.9 * fade(t * 4.), s.c * fade(t / 0.6));
    b.crack(
        s.foot,
        3.2 * rush(t * 7.),
        s.c.lerp(s.heart, fade(t * 3.)),
        fade((t - 0.3) / 1.2),
        4,
    );
    b.kick(s.foot, 1.9, t / 0.95, 13);
    b.shock(s.foot, 3.4 * rush(t * 2.), s.c * fade(t * 1.6) * 0.8);
    b.grind(s.body, Vec3::Y, 1.6, t / 0.6, 20);
    b.burst(s.body, s.foot, 1.5, s.c, s.heart, t * 1.3);
    b.embers(s.foot, 1.9, 3.4, s.c, s.heart, t, 30);
    for i in 0..9 {
        // Stones thrown up along the fissures.
        let d = radial(i as f32 * TAU / 9. + 0.3) * (0.5 + 1.3 * rush(t)) * (0.6 + 0.5 * hash(i));
        let p = s.foot + d + Vec3::Y * (4.4 * t * (0.62 - t)).max(0.);
        let k = fade((t - 0.45) * 2.);
        b.petal(
            p,
            radial(t * 8. + i as f32) + Vec3::Y * 0.6,
            (0.3, 0.12),
            vec3(0.3, 0.25, 0.21),
            k,
            1.,
        );
    }
}
pub fn phoenix(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.5;
    if t >= 1. {
        return;
    }
    let f = pulse(t.powf(0.6));
    let back = s.feet + Vec3::Y * (1.45 + 0.6 * rush(t)) + b.forward * 0.3;
    b.wing(back, 2.1 * rush(t * 3.), s.c * f, (t * 8.).sin() * 0.5);
    for i in 0..20 {
        // Fire runs up around the hero and leaves their face in sight.
        let u = (t * 1.6 + hash(i)).fract();
        let d = radial(i as f32 * 2.39996 + t * 2.) * (1.15 - 0.35 * u);
        let p = s.feet + d + Vec3::Y * 2.3 * u;
        b.puff(
            p,
            0.45 * pulse(u),
            s.c.lerp(s.heart, fade(u * 2.)) * f * 0.7,
            i,
        );
    }
    b.pillar(s.feet, 6., 0.8 * f, s.c * f * 0.25);
    b.shock(s.feet, s.r * rush(t * 1.2), s.c * fade(t) * 0.7);
    b.crack(s.feet, 2.1 * rush(t * 5.), s.c, fade(t), 12);
    b.embers(s.feet, 1.7, 4., s.c, s.heart, t, 34);
}
pub fn zenith(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.55;
    if t >= 1. {
        return;
    }
    let f = pulse(t.powf(0.6));
    let sun = s.feet + Vec3::Y * (2.7 + 1.7 * rush(t * 1.7));
    b.flare(sun, 2.5 * f, s.c * 0.7);
    b.flare(sun, 1.05 * f, s.heart);
    b.flare(sun, 0.62 * f, FOAM);
    for i in 0..9 {
        // A ball of fire with a restless edge.
        let a = i as f32 * TAU / 9. + t * 2.6;
        let d = (b.right * a.cos() + b.up * a.sin()) * 0.44 * f;
        b.puff(sun + d, 0.62 * f, s.c.lerp(s.heart, 0.4) * f, i);
    }
    for i in 0..14 {
        let a = i as f32 * TAU / 14. + t * 0.7;
        let d = b.right * a.cos() + b.up * a.sin();
        let reach = (1.5 + 1.5 * hash(i)) * (0.8 + 0.2 * (t * 21. + i as f32).sin());
        b.gleam(sun + d * 0.5 * f, sun + d * reach * f, 0.085, s.c, f * 0.75);
    }
    b.pillar(s.feet, 4.6, 1.05 * f, s.c * f * 0.5);
    b.shock(s.feet, 3. * rush(t * 1.6), s.c * fade(t));
    b.embers(s.feet, 1.4, 3.6, s.c, s.heart, t, 26);
}
/// Three hoops of light drop over the head and draw tight.
pub fn bind(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.35;
    if t >= 1. {
        return;
    }
    let f = pulse(t.powf(0.5));
    b.pillar(s.foot, 5.2, 0.7 * f, s.c * f * 0.5);
    for i in 0..3 {
        let land = rush(t * 3.6 - i as f32 * 0.32);
        if land <= 0. {
            continue;
        }
        let at = s.foot + Vec3::Y * (0.4 + 0.58 * i as f32 + 2.7 * (1. - land));
        let r = 1.35 - 0.62 * land;
        let turn = t * if i % 2 == 0 { 7. } else { -7. };
        let (u, v) = (Vec3::X * r, Vec3::Z * r);
        for half in [0., PI] {
            b.slash(at, u, v, 0.2, s.c.lerp(s.heart, 0.35) * f, turn + half, PI);
        }
        if land > 0.98 {
            let p = at + radial(turn) * r;
            b.flare(p, 0.3 * f, s.heart * f);
        }
    }
    for i in 0..6 {
        let d = radial(i as f32 * TAU / 6. + 0.4) * 0.74;
        let p = s.foot + d;
        let high = 1.9 * rush(t * 2.6);
        b.gleam(p, p + Vec3::Y * high, 0.045, s.heart, f * 0.8);
    }
    b.shock(s.foot, 2.2 * rush(t * 2.), s.c * fade(t * 1.4) * 0.7);
    b.kick(s.foot, 0.7, (s.t - 0.2) / 0.6, 5);
}
/// The shield itself, thrown flat and spinning.
pub fn disc(b: &mut Brush, s: &Cast) {
    let u = s.flown();
    let back = fade(s.after() * 2.4);
    let at = if u < 1. { s.at(u) } else { s.at(rush(back)) };
    if s.after() < 0.42 {
        let spin = s.t * 31.;
        const N: usize = 18;
        for i in 0..N {
            let rim = |j: usize, r: f32| at + radial(j as f32 * TAU / N as f32) * r;
            let metal = |c: Vec3, a: f32| c * (0.7 + 0.45 * (a * 2. + spin).sin());
            let a = i as f32 * TAU / N as f32;
            let up = Vec3::Y * 0.07;
            b.solid.quad(
                [
                    rim(i, 0.36) + up,
                    rim(i + 1, 0.36) + up,
                    rim(i + 1, 0.5),
                    rim(i, 0.5),
                ],
                metal(GOLD * 1.2, a).to_array(),
                -21.,
            );
            b.solid.quad(
                [
                    at + up * 1.8,
                    at + up * 1.8,
                    rim(i + 1, 0.36) + up,
                    rim(i, 0.36) + up,
                ],
                metal(vec3(0.34, 0.33, 0.35), a).to_array(),
                -21.,
            );
        }
        let (x, z) = (Vec3::X * 0.68, Vec3::Z * 0.68);
        for i in 0..3 {
            b.slash(at, x, z, 0.3, s.c, -spin - i as f32 * TAU / 3., 1.7);
        }
        b.flare(at, 0.8, s.c * 0.5);
        if u < 1. {
            b.trail(|v| s.at(v), u - 0.5, u, 0.26, s.c);
        }
    }
    let t = s.after();
    if t > 0. {
        glint(b, s.body, 1.3 * rush(t * 8.), s.heart, fade(t / 0.24));
        b.grind(s.body, s.way(), 1.2, t / 0.5, 16);
        b.embers(s.body - Vec3::Y * 0.5, 0.6, 1.6, s.c, s.heart, t * 1.4, 11);
    }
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
    // Iron marches under blue, zeal under red and the bastion under white.
    let dye = if s.c.z > s.c.x {
        vec3(0.07, 0.16, 0.36)
    } else if s.c.y > 0.55 {
        vec3(0.7, 0.64, 0.5)
    } else {
        vec3(0.6, 0.085, 0.05)
    };
    const ACROSS: usize = 11;
    const DOWN: usize = 24;
    for i in 0..ACROSS {
        for j in 0..DOWN {
            let (u0, u1) = (i as f32 / ACROSS as f32, (i + 1) as f32 / ACROSS as f32);
            let (v0, v1) = (j as f32 / DOWN as f32, (j + 1) as f32 / DOWN as f32);
            let (u, v) = ((u0 + u1) * 0.5, (v0 + v1) * 0.5);
            let hem = !(0.09..=0.91).contains(&u) || !(0.05..=0.93).contains(&v);
            let dye = if hem { gold } else { dye };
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
    b.kick(foot, 0.9, (s.t - 0.24) / 0.7, 7);
    b.shock(s.feet, s.r * rush(t * 1.6), s.c * fade(t * 1.2) * 0.7);
    b.embers(foot, 1.1, 2.9, s.c, s.heart, t * 1.1, 17);
}
/// A lance of light, thrown from the shoulder.
pub fn javelin(b: &mut Brush, s: &Cast) {
    let (u, way) = (s.flown(), s.way());
    if s.after() < 0.12 {
        let tip = s.at(u) + way * 0.3;
        let k = fade(s.after().max(0.) * 8.);
        b.trail(|v| s.at(v), u - 0.8, u, 0.34, s.c * k);
        b.gleam(tip - way * 2.9, tip + way * 0.5, 0.17, s.heart, k * 1.3);
        b.petal(tip - way * 0.35, way, (0.95, 0.12), s.heart, k, 0.8);
        b.flare(tip, 1.2, s.c * k);
        for i in 0..9 {
            let p = tip - way * (0.4 + 0.34 * i as f32) + radial(i as f32 * 2.4) * 0.14;
            b.puff(p, 0.34 - 0.026 * i as f32, s.c.lerp(s.heart, 0.3) * k, i);
        }
    }
    let t = s.after();
    if t > 0. {
        // It goes on through and stands in the ground.
        let k = fade(t / 0.55);
        b.gleam(s.body - way * 1.8, s.foot + way * 0.5, 0.15 * k, s.heart, k);
        b.crack(s.foot, 2.7 * rush(t * 7.), s.c, fade((t - 0.2) / 1.1), 14);
        b.pillar(s.foot, 5.5, 0.75 * fade(t * 2.), s.c * fade(t * 1.7));
        b.kick(s.foot, 1.6, t / 0.9, 11);
        b.burst(s.body, s.foot, 1.7, s.c, s.heart, t * 1.25);
        b.embers(s.foot, 1.6, 3.2, s.c, s.heart, t * 1.1, 26);
    }
}
/// Somebody opens the door of a furnace in the sky.
pub fn kiln(b: &mut Brush, s: &Cast) {
    let lift = Vec3::Y * 2.4;
    let path = |u: f32| s.hand.lerp(s.foot, u) + lift * pulse(u);
    let u = s.t * 4.5;
    if u < 1.5 {
        b.trail(path, u - 0.6, u.min(1.), 0.2, s.c);
        for i in 0..6 {
            let v = u - i as f32 * 0.08;
            if (0.0..1.).contains(&v) {
                b.puff(path(v), 0.42 - 0.05 * i as f32, s.c.lerp(s.heart, 0.4), i);
                b.haze(path(v) + Vec3::Y * 0.2, 0.4, SOOT, i, 0.4);
            }
        }
    }
    let t = s.t - 0.2;
    if t <= 0. {
        return;
    }
    let k = fade(t);
    b.crack(
        s.foot,
        s.r * rush(t * 4.),
        s.c.lerp(s.heart, fade(t * 3.)),
        k,
        21,
    );
    b.kick(s.foot, s.r * 0.55, t / 0.9, 13);
    b.shock(s.foot, s.r * 1.05 * rush(t * 2.), s.c * k * 0.7);
    b.flare(s.foot + Vec3::Y * 0.6, 2.6 * fade(t * 4.), s.heart);
    for i in 0..18 {
        let d = radial(i as f32 * 2.39996) * s.r * (0.15 + 0.7 * hash(i)) * rush(t * 3.);
        let p = b.t.point((s.foot + d).xz());
        let rise = Vec3::Y * (0.3 + 2.4 * rush(t * 1.3) * hash(i + 5));
        b.puff(
            p + rise,
            0.55 + 0.7 * t,
            s.c.lerp(s.heart, fade(t * 2.)) * k,
            i,
        );
        b.haze(p + rise * 1.5, 0.55 + 0.7 * t, SOOT, i + 5, pulse(t) * 0.75);
    }
    b.embers(s.foot, s.r * 0.8, 3.5, s.c, s.heart, t, 30);
}

/// A wall of light, bent around those who stand behind it. Every beat of
/// the spell builds it again before the last one is gone.
pub fn rampart(b: &mut Brush, s: &Cast) {
    let t = s.t / 0.8;
    if t >= 1. {
        return;
    }
    let ahead = s.hand - s.feet;
    let facing = ahead.x.atan2(ahead.z);
    let k = fade((t - 0.6) * 2.5) * (0.4 + 0.6 * rush(s.t * 8.));
    let n = 11;
    for i in 0..n {
        let u = (i as f32 + 0.5) / n as f32 - 0.5;
        let d = |u: f32| radial(TAU / 4. - facing - u * PI * 0.78);
        let foot = b.t.point((s.feet + d(u) * 2.3).xz());
        let side = d(u + 0.045) - d(u - 0.045);
        let tall = (2.7 - 2.6 * u * u) * rush(s.t * 6. - u.abs() * 1.2);
        let warm = s.c.lerp(s.heart, 0.3 + 0.3 * hash(i));
        // Every stone is a tall leaf of light with a bright spine.
        b.plume(foot, Vec3::Y, (tall, 0.42), warm, 0.55 * k, 1.5);
        b.gleam(foot, foot + Vec3::Y * tall * 0.94, 0.05, s.heart, 0.8 * k);
        let brim = foot + Vec3::Y * tall * 0.52;
        b.gleam(brim - side, brim + side, 0.035, s.c, 0.7 * k);
        b.flare(foot + Vec3::Y * 0.1, 0.5, s.c * k * 0.5);
    }
    b.motes(s.feet, 2.2, 2.2, s.heart * k, s.t, 9);
}
