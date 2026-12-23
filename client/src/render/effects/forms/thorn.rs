//! The bough. Leaves, thorns, petals and fur: things that grow, tear and
//! fall, with only a little light on them.
use super::{super::brush::*, Cast};
use glam::{Vec3, Vec3Swizzles, vec3};
use std::f32::consts::TAU;

const BARK: Vec3 = vec3(0.17, 0.3, 0.1);
const WOOD: Vec3 = vec3(0.24, 0.17, 0.09);
const GREEN: Vec3 = vec3(0.24, 0.52, 0.13);
const FRESH: Vec3 = vec3(0.5, 0.74, 0.2);
const ROSE: Vec3 = vec3(0.95, 0.42, 0.58);

/// A living cord with thorns, along any curve.
fn cord(b: &mut Brush, f: impl Fn(f32) -> Vec3, head: f32, w: f32, c: Vec3, k: f32) {
    let steps = 22;
    let mut last = f(0.);
    for i in 1..=steps {
        let u = i as f32 / steps as f32 * head;
        let to = f(u);
        let thick = w * (1.15 - u) * k;
        let reach = (to - last) * 0.12;
        b.strip(last - reach, to + reach, thick, thick * 0.94, BARK, false);
        // A lit edge gives it a round back.
        let side = (to - last).cross(b.forward).normalize_or_zero() * thick * 0.42;
        b.strip(
            last + side,
            to + side,
            thick * 0.26,
            thick * 0.24,
            GREEN * 1.2,
            false,
        );
        let out = (b.up * (hash(i) - 0.35) + b.right * (hash(i + 7) - 0.5)).normalize();
        if i % 2 == 0 {
            b.petal(to, out, (0.17 * k, 0.03), WOOD * 1.6, k, 1.7);
        } else if i % 3 == 0 {
            b.petal(
                to,
                out + (to - last).normalize_or_zero(),
                (0.3 * k, 0.09),
                GREEN,
                k,
                0.8,
            );
        }
        last = to;
    }
    b.gleam(f((head - 0.25).max(0.)), f(head), w * 0.7, c, k * 0.5);
}
pub fn lash(b: &mut Brush, s: &Cast) {
    let t = s.t / 0.55;
    if t >= 1.6 {
        return;
    }
    let k = fade((t - 0.55) * 1.6);
    let reach = rush(t * 3.);
    let crack = (b.right * 0.8 + b.up * 0.7) * (1. - rush(t * 2.4)) * 1.7;
    let path =
        |u: f32| s.at(u * reach) + crack * (u * 5.).sin() * u - Vec3::Y * 0.25 * pulse(u) * k;
    if k > 0. {
        cord(b, path, 1., 0.075, s.c, k);
    }
    let t = s.t - 0.09;
    let way = (b.right * 0.9 - b.up * 0.42).normalize();
    b.cut(s.body, way, 1.1, 0.12, s.heart.lerp(s.c, 0.3), t / 0.36);
    b.grind(s.body, way, 0.7, t / 0.4, 5);
    b.drops(s.body, way, 0.8, t / 0.5, 6);
    b.scatter(s.body, 1.05, [GREEN, FRESH], t / 0.85, 13);
}
/// Roots come up, close and pull.
pub fn strangle(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.35;
    if t >= 1. {
        return;
    }
    let grow = rush(t * 2.8);
    let k = fade((t - 0.62) * 2.6);
    for i in 0..4 {
        let turn = i as f32 * TAU / 4.;
        let path = |u: f32| {
            let r = 0.98 - 0.52 * (u * 1.5).min(1.);
            s.foot + radial(turn + u * 5.4) * r + Vec3::Y * (u * 1.95 - 0.1)
        };
        cord(b, path, grow, 0.095, s.c, k);
    }
    for i in 0..11 {
        let d = radial(i as f32 * TAU / 11.);
        let root = b.t.point((s.foot + d * (1.25 + 0.5 * hash(i))).xz()) - Vec3::Y * 0.05;
        let high = (0.7 + 0.55 * hash(i + 2)) * pulse(t.powf(0.45));
        let lean = Vec3::Y - d * 0.75;
        b.petal(root, lean, (high * 1.25, 0.1), WOOD, k, 1.9);
        b.petal(
            root + b.right * 0.02,
            lean,
            (high * 1.15, 0.035),
            BARK * 2.,
            k,
            1.9,
        );
    }
    b.kick(s.foot, 1.25, s.t / 0.8, 9);
    b.crack(s.foot, 1.5 * grow, s.c * 0.6, 0.5 * k, 3);
    b.scatter(s.body, 0.95, [GREEN, FRESH], (t - 0.12) * 1.2, 11);
}
pub fn lily(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.3;
    if t >= 1. {
        return;
    }
    let f = pulse(t.sqrt());
    if s.hand.distance(s.body) > 1.6 {
        let path = |u: f32| s.at(u) + Vec3::Y * 1.1 * pulse(u);
        b.trail(path, t * 4. - 0.5, (t * 4.).min(1.), 0.1, s.c);
    }
    // The flower opens around the feet, three rows of petals deep.
    let open = rush(t * 2.4);
    let close = fade((t - 0.7) * 3.3);
    for row in 0..3 {
        let n = 7 + row * 2;
        for i in 0..n {
            let a = (i as f32 + row as f32 * 0.5) * TAU / n as f32 + t * 0.4;
            let lean = 0.35 + 0.85 * open * (0.45 + 0.4 * row as f32);
            let way = radial(a) * lean + Vec3::Y * (1.15 - 0.34 * row as f32);
            let long = (0.62 + 0.14 * row as f32) * open * close.sqrt();
            let c = s.c.lerp(FOAM, 0.32 - 0.13 * row as f32) * 0.95;
            let root = s.foot + radial(a) * 0.16 + Vec3::Y * 0.06;
            b.petal(root, way, (long, 0.17), c, close * 0.95, 0.75);
        }
    }
    for i in 0..5 {
        let a = i as f32 * TAU / 5. + 0.5;
        b.petal(
            s.foot + Vec3::Y * 0.05,
            radial(a) + Vec3::Y * 0.16,
            (1.05 * open, 0.2),
            GREEN,
            close,
            0.9,
        );
    }
    b.flare(s.foot + Vec3::Y * 0.5, 1.1 * f, s.c * f * 0.6);
    b.flare(s.body, 0.9 * f, s.c * f * 0.35);
    b.motes(s.foot, 0.75, 2.1, s.heart * f, t, 13);
    if s.r > 0. {
        petal_rain(b, s.foot, 2.8, s.c, t, 26);
        b.shock(s.foot, s.r * 0.5 * rush(t), s.c * fade(t) * 0.5);
    }
}
fn petal_rain(b: &mut Brush, foot: Vec3, r: f32, c: Vec3, t: f32, n: usize) {
    for i in 0..n {
        let u = (t * 1.1 + hash(i + 3)).fract();
        let sway = radial(u * 5. + i as f32) * 0.35;
        let d = radial(i as f32 * 2.39996) * r * hash(i + 11).sqrt();
        let p = foot + d + sway + Vec3::Y * 3.1 * (1. - u);
        let k = pulse(u).sqrt() * pulse(t.sqrt());
        let c = c.lerp(FOAM, 0.45 * hash(i + 6)) * 0.95;
        let lean = radial(u * 8. + i as f32) + Vec3::Y * (u * 11. + i as f32).sin();
        b.petal(p, lean, (0.22, 0.075), c, k, 0.8);
    }
}
/// The wood answers. Something with teeth steps out of the leaves.
pub fn wolfcall(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.35;
    if t >= 1. {
        return;
    }
    let f = pulse(t.sqrt());
    let at = b.t.point((s.feet + b.right * 1.25).xz());
    for i in 0..34 {
        // A small whirlwind of leaves that thins out from below.
        let u = hash(i + 2);
        let a = i as f32 * 2.39996 + t * (9. - 4. * u);
        let r = (0.4 + 0.75 * u) * (0.65 + 0.7 * rush(t));
        let p = at + radial(a) * r + Vec3::Y * (0.1 + 1.9 * u * rush(t * 1.7));
        let c = [GREEN, FRESH, s.c * 0.55][i % 3];
        let lean = radial(a + 1.6) + Vec3::Y * 0.5 * (t * 13. + i as f32).sin();
        b.petal(p, lean, (0.24, 0.075), c, f * 1.4, 0.8);
    }
    for i in 0..9 {
        let u = (t * 1.5 + hash(i)).fract();
        let p = at + radial(i as f32 * 2.4 + t * 6.) * (0.85 - 0.4 * u) + Vec3::Y * (0.2 + u);
        b.puff(p, 0.55 * f, s.c * f * 0.5, i);
    }
    let eyes = at + Vec3::Y * 0.95;
    for side in [-1., 1.] {
        let p = eyes + b.right * side * 0.13;
        b.gleam(
            p - b.right * 0.1,
            p + b.right * 0.1 + b.up * side * 0.03,
            0.05,
            s.heart,
            pulse(t * 1.6),
        );
    }
    b.kick(at, 0.95, s.t / 0.8, 7);
}
/// One long sickle stroke, then everything ripe comes loose.
pub fn harvest(b: &mut Brush, s: &Cast) {
    let t = s.t / 0.5;
    let k = fade((t - 0.5) * 1.3);
    let out = (s.t * 14.).min(1.);
    if k > 0. {
        let (x, y) = (b.right * 1.6 + b.up * 0.45, b.up * 0.95 - b.right * 0.25);
        b.slash(s.body, x, y, 0.42, s.c * k * out, 2.7, -4.4 * rush(t * 1.9));
        let (x, y) = (x * 0.86, y * 0.86);
        b.slash(
            s.body,
            x,
            y,
            0.22,
            s.heart * k * out,
            2.6,
            -4.2 * rush(t * 2.1),
        );
    }
    let t = s.t - 0.1;
    if t <= 0. {
        return;
    }
    let way = (b.right * -0.9 + b.up * 0.3).normalize();
    b.cut(s.body, way, 1.35, 0.14, s.heart, t / 0.36);
    b.drops(s.body, way, 1.1, t / 0.55, 10);
    let red = s.c.lerp(ROSE, 0.4);
    b.scatter(
        s.body,
        1.5 + s.r * 0.18,
        [red, ROSE.lerp(FOAM, 0.25)],
        t / 0.95,
        27,
    );
    b.scatter(s.body, 1.15, [GREEN, FRESH], t / 0.8, 9);
    b.kick(s.foot, 0.85, t / 0.7, 6);
    if s.r > 0. {
        b.shock(s.foot, s.r * rush(t * 1.7), s.c * fade(t) * 0.7);
        for i in 0..14 {
            let d = radial(i as f32 * 2.39996) * s.r * hash(i).sqrt() * rush(t * 2.);
            let p = b.t.point((s.foot + d).xz()) + Vec3::Y * 0.4;
            b.haze(p, 0.8, s.c * 0.22, i, 0.7 * fade(t));
        }
    }
}
pub fn briarbed(b: &mut Brush, s: &Cast) {
    let path = |u: f32| s.hand.lerp(s.foot, u) + Vec3::Y * 1.6 * pulse(u);
    b.trail(path, s.t * 5. - 0.6, (s.t * 5.).min(1.), 0.12, s.c);
    let t = s.t - 0.12;
    if t <= 0. {
        return;
    }
    let k = fade((t - 0.65) * 2.5);
    for i in 0..30 {
        let d = radial(i as f32 * 2.39996) * s.r * (0.1 + 0.85 * hash(i + 5)).sqrt();
        let p = b.t.point((s.foot + d).xz()) - Vec3::Y * 0.04;
        let grow = rush(t * 4. - d.length() * 0.22);
        let lean = Vec3::Y + radial(i as f32 * 1.9) * 0.65;
        let long = (0.75 + 0.75 * hash(i + 8)) * grow;
        b.petal(p, lean, (long, 0.085), BARK, k * 1.5, 1.8);
        b.petal(
            p,
            lean + radial(i as f32) * 0.5,
            (long * 0.6, 0.05),
            WOOD * 1.4,
            k * 1.5,
            1.8,
        );
    }
    b.kick(s.foot, s.r * 0.55, t / 0.9, 13);
    b.scatter(s.foot + Vec3::Y * 0.4, 1.7, [GREEN, FRESH], t, 17);
}
/// A swing on a vine, from where the hero stood to where they land.
pub fn vines(b: &mut Brush, s: &Cast) {
    let k = fade((s.t - 0.2) * 1.7);
    let over = Vec3::Y * 2.7;
    let path = |u: f32| s.feet.lerp(s.foot, u) + Vec3::Y * 1.3 + over * pulse(u);
    let head = (s.t * 6.).min(1.);
    if k > 0. {
        cord(b, path, head, 0.06, s.c, k);
    }
    let t = s.t - 0.15;
    if t > 0. {
        b.kick(s.foot, 1.4, t / 0.8, 9);
        b.scatter(s.foot + Vec3::Y * 0.4, 1.5, [GREEN, FRESH], t, 23);
        b.shock(s.foot, 2.8 * rush(t * 2.), s.c * fade(t * 1.5) * 0.5);
    }
}
pub fn grove(b: &mut Brush, s: &Cast) {
    let k = fade(s.t);
    b.shock(s.foot, s.r * rush(s.t * 1.7), s.c * k * 0.6);
    for i in 0..24 {
        let d = radial(i as f32 * 2.39996) * s.r * (0.1 + 0.85 * hash(i + 5)).sqrt();
        let p = b.t.point((s.foot + d).xz());
        let rise = rush(s.t * 3. - d.length() * 0.25) * fade((s.t - 0.8) * 2.);
        if rise <= 0. {
            continue;
        }
        let c = if i % 3 == 0 {
            ROSE
        } else {
            FRESH.lerp(FOAM, 0.4)
        };
        b.blossom(p, 0.45 + 0.35 * hash(i), rise, c, i as f32);
    }
    b.scatter(s.foot + Vec3::Y * 0.6, 1.9, [ROSE, FRESH], s.t, 21);
    b.motes(s.foot, s.r * 0.8, 2., s.heart * k, s.t, 17);
}
pub fn petals(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.2;
    if t >= 1. {
        return;
    }
    let f = pulse(t.sqrt());
    let r = s.r.max(2.4);
    b.pillar(s.feet, 4., 0.7 * f, s.c * f * 0.3);
    let soft = if s.spell.tint == crate::content::Tint::Leaf {
        FRESH
    } else {
        s.c
    };
    petal_rain(b, s.feet, r.min(7.), soft, t, 60);
    for i in 0..22 {
        // Some of it is caught by the wind around the caster.
        let u = hash(i + 4);
        let a = i as f32 * 2.39996 + t * 5.;
        let p = s.feet + radial(a) * (0.8 + 0.5 * u) + Vec3::Y * (0.2 + 2. * u);
        let c = if i % 2 == 0 { GREEN } else { soft };
        b.petal(p, radial(a + 1.6) + Vec3::Y * 0.3, (0.26, 0.085), c, f, 0.8);
    }
    b.motes(s.feet, 1.4, 2.6, s.heart * f, t, 17);
    b.shock(s.feet, r * rush(t), s.c * fade(t) * 0.5);
}
/// Three parallel cuts, and the leap that brought them.
pub fn claws(b: &mut Brush, s: &Cast) {
    let path = |u: f32| s.feet.lerp(s.foot, u) + Vec3::Y * (0.6 + 1.3 * pulse(u));
    b.trail(path, s.t * 5. - 0.7, (s.t * 5.).min(1.), 0.3, s.c * 0.7);
    let t = s.t - 0.1;
    if t <= 0. {
        return;
    }
    let way = (b.right * 0.55 - b.up * 0.84).normalize();
    let aside = way.cross(b.forward).normalize();
    for i in 0..4 {
        let n = i as f32 - 1.5;
        let at = s.body + aside * n * 0.27 + way * (0.08 * n * n - 0.1);
        let c = FOAM.lerp(s.c, 0.55);
        b.cut(
            at,
            way,
            1. - 0.1 * n.abs(),
            0.1,
            c,
            (t - 0.018 * i as f32) / 0.4,
        );
    }
    b.drops(s.body, way, 1.15, t / 0.55, 14);
    b.scatter(s.body, 1.2, [GREEN, FRESH], t / 0.85, 13);
    b.kick(s.foot, 1.05, t / 0.7, 8);
}
/// You hear it in your ribs.
pub fn howl(b: &mut Brush, s: &Cast) {
    let t = s.t;
    let mouth = s.feet + Vec3::Y * 1.8;
    let reach = s.r.max(5.);
    for i in 0..4 {
        let u = t * 1.35 - i as f32 * 0.15;
        if (0.0..1.).contains(&u) {
            // The voice itself: broken rings that leave the mouth and widen.
            let r = 0.3 + 0.42 * reach * rush(u);
            let c = s.c.lerp(FOAM, 0.35) * fade(u);
            let lift = Vec3::Y * 0.5 * u;
            for j in 0..3 {
                let spin = j as f32 * TAU / 3. + i as f32 * 0.7 + u;
                b.slash(mouth + lift, Vec3::X * r, Vec3::Z * r, 0.12, c, spin, 1.5);
            }
            b.shock(s.feet, reach * 0.85 * rush(u), s.c * fade(u) * 0.35);
        }
    }
    let k = fade(t);
    for i in 0..32 {
        let a = i as f32 * 2.39996;
        let r = 0.6 + reach * 0.5 * rush(t * 1.3) * (0.4 + 0.6 * hash(i));
        let p = s.feet + radial(a + 0.5 * t) * r + Vec3::Y * (0.2 + 1.5 * hash(i + 3) * pulse(t));
        let lean = radial(a) + Vec3::Y * 0.4 * (t * 15. + i as f32).sin();
        b.petal(p, lean, (0.26, 0.08), [GREEN, FRESH][i % 2], k, 0.8);
    }
    b.kick(s.feet, 1.3, t / 0.85, 9);
}

/// Wasps. They leave the hand in a stream and stay around their victim, or
/// look for the neighbours if there is ground to cover.
pub fn swarm(b: &mut Brush, s: &Cast) {
    let up = Vec3::Y;
    for i in 0..17 {
        // Nobody flies in line.
        let lag = 0.16 * hash(i + 3);
        let u = ((s.t - lag) / s.spell.flight.max(0.2)).clamp(0., 1.);
        if s.t < lag {
            continue;
        }
        let bow = b.right * (hash(i) - 0.5) * 2.4 + b.up * (0.2 + hash(i + 8)) * 0.9;
        if u < 1. {
            b.insect(s.at(u) + bow * pulse(u) - up, i, 0.16, 1.);
            continue;
        }
        let t = s.after() - lag;
        let k = fade((t - 0.75) * 2.4);
        let out = if s.r > 0. && i % 4 != 0 {
            let d = radial(i as f32 * 2.39996) * s.r * hash(i + 5).sqrt() * rush(t * 1.7);
            b.t.point((s.foot + d).xz()) - s.foot
        } else {
            Vec3::ZERO
        };
        b.insect(s.foot + out + up * 0.15, i, 0.62, k);
    }
    let t = s.after();
    if t > 0. {
        b.flare(s.body, 1.1 * fade(t * 4.), s.c * 0.6);
        b.scatter(s.body, 0.8, [s.c, s.heart], t / 0.6, 7);
    }
}
/// Old roots break the paving open, look around and go back to sleep.
pub fn roots(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.5;
    if t >= 1. {
        return;
    }
    let up = rush(t * 3.6) * fade((t - 0.6) * 2.5);
    let wide = 0.8 + 0.22 * s.r.min(6.);
    for i in 0..9 {
        let a = i as f32 * TAU / 9. + hash(i) * 0.5;
        let size = (0.7 + 0.6 * hash(i + 4)) * up;
        let (d, side) = (radial(a), radial(a + TAU / 4.) * (hash(i + 2) - 0.5));
        let foot = b.t.point((s.foot + d * wide * 0.5).xz());
        let path = |u: f32| {
            foot + d * wide * u * (1.2 - 0.5 * u) * size
                + side * pulse(u) * size
                + Vec3::Y * (size * 1.5 * (u * 2.5).sin() - 0.1)
        };
        for j in 0..7 {
            let (u, v) = (j as f32 / 7., (j + 1) as f32 / 7.);
            let thick = |u: f32| 0.13 * (1.08 - u) * up;
            let shade = 0.75 + 0.4 * hash(i * 7 + j);
            b.strip(path(u), path(v), thick(u), thick(v), WOOD * shade, false);
        }
        let tip = path(1.);
        for turn in [-0.7, 0.9] {
            let lean = d * turn + Vec3::Y * 0.6;
            b.petal(tip, lean, (0.32 * up, 0.1 * up), GREEN.lerp(FRESH, hash(i)), up, 0.8);
        }
    }
    b.kick(s.foot, wide, s.t / 0.9, 13);
    b.shock(s.foot, wide * 2.4 * rush(t * 2.), s.c * fade(t * 1.4) * 0.55);
    b.scatter(s.foot + Vec3::Y * 0.5, 1.7, [GREEN, FRESH], t, 23);
    b.motes(s.foot, wide, 2.1, s.heart * fade(t) * 0.6, s.t, 9);
}
/// A flower the size of a cartwheel opens under somebody and shuts.
pub fn maw(b: &mut Brush, s: &Cast) {
    let t = s.t / 0.95;
    if t >= 1. {
        return;
    }
    let open = rush(s.t * 14.);
    let shut = rush((s.t - 0.13) * 9.);
    let k = fade((t - 0.62) * 2.7);
    for i in 0..9 {
        let a = i as f32 * TAU / 9. + 0.17;
        let d = radial(a);
        let root = s.foot + d * (0.24 + 0.62 * open) + Vec3::Y * 0.12;
        let way = (d * 0.95 + Vec3::Y * 0.42).lerp(Vec3::Y - d * 0.62, shut);
        let size = 1.65 * open * k;
        let red = s.c.lerp(PINK, 0.35 * hash(i)) * (0.62 + 0.3 * hash(i + 3));
        b.petal(root, way, (size, 0.33 * open), red, 1., 1.);
        b.petal(root + d * 0.03, way, (size * 0.72, 0.13), red * 0.5, 1., 1.);
        // Teeth along the edge.
        let tip = root + way.normalize_or(Vec3::Y) * size * 0.93;
        b.petal(tip, way - d * 0.9, (0.24 * k, 0.045), FOAM, 1., 1.);
    }
    let t = s.t - 0.2;
    if t > 0. {
        b.flare(s.body, 1.7 * fade(t * 4.), s.heart);
        b.drops(s.body, Vec3::Y, 1.2, t / 0.6, 13);
        b.scatter(s.body, 1.7, [s.c, ROSE], t / 0.7, 19);
        b.kick(s.foot, 0.9, t / 0.6, 5);
    }
}
/// Flowers come from all sides, bow, and open together.
pub fn bouquet(b: &mut Brush, s: &Cast) {
    let t = s.t / 1.4;
    if t >= 1. {
        return;
    }
    let near = rush(s.t * 3.2);
    let k = fade((t - 0.66) * 3.);
    for i in 0..14 {
        let ring = (i % 2) as f32;
        let turn = i as f32 * TAU / 14. + (1. - near) * 2.4;
        let r = 0.62 + 0.45 * ring + 3.4 * (1. - near);
        let p = b.t.point((s.foot + radial(turn) * r).xz());
        let c = [s.c, ROSE, SUN.lerp(FOAM, 0.4), FOAM][i % 4];
        let rise = Vec3::Y * 0.9 * pulse(near);
        b.blossom(p + rise, 0.5 + 0.2 * hash(i), near * k, c, i as f32);
    }
    let t = s.t - 0.32;
    if t > 0. {
        b.scatter(s.body, 2.1, [s.c, FRESH], t / 1.05, 31);
        b.pillar(s.foot, 3., 0.7 * fade(t * 1.3), s.c * fade(t * 1.3) * 0.7);
        b.flare(s.body, 1.6 * fade(t * 3.), s.heart);
        b.shock(s.foot, 2.6 * rush(t * 2.), s.c * fade(t * 1.2) * 0.6);
    }
}

/// Green medicine. It smells of rain and climbs around whoever needs it.
pub fn balm(b: &mut Brush, s: &Cast) {
    let far = s.hand.distance(s.body) > 1.6;
    let trip = if far { 0.18 } else { 0. };
    if s.t < trip + 0.25 && far {
        let path = |u: f32| s.at(u) + Vec3::Y * 0.8 * pulse(u);
        let u = (s.t / trip).min(1.);
        b.trail(path, u - 0.6, u, 0.1, s.c * fade((s.t - trip) * 4.));
        for i in 0..4 {
            let p = path((u - 0.09 * i as f32).max(0.));
            let lean = radial(s.t * 9. + i as f32 * 1.6);
            b.petal(p, lean, (0.2, 0.07), GREEN.lerp(FRESH, hash(i)), 1. - u, 0.8);
        }
    }
    let t = (s.t - trip) / 1.15;
    if !(0.0..1.).contains(&t) {
        return;
    }
    let f = pulse(t.sqrt());
    for i in 0..21 {
        // Three strands of leaves wind upwards.
        let u = (t * 1.5 - 0.05 * (i / 3) as f32).clamp(0., 1.);
        let turn = (i % 3) as f32 * TAU / 3. + u * 5.2;
        let k = pulse(u);
        let p = s.foot + radial(turn) * (0.78 - 0.3 * u) + Vec3::Y * (0.1 + 1.95 * u);
        let lean = radial(turn + 1.7) + Vec3::Y * 0.9;
        let tint = if i % 4 == 0 {
            s.c.lerp(FOAM, 0.3)
        } else {
            GREEN.lerp(FRESH, hash(i))
        };
        b.petal(p, lean, (0.27 * k, 0.085), tint, k, 0.9);
    }
    for i in 0..5 {
        let d = radial(i as f32 * 2.39996 + t) * 0.5;
        b.puff(s.foot + d + Vec3::Y * (0.3 + 1.1 * t), 0.75, s.c * f * 0.2, i);
    }
    b.flare(s.body, 0.95 * f, s.c * f * 0.4);
    b.motes(s.foot, 0.75, 2.1, s.heart * f, t, 13);
}
