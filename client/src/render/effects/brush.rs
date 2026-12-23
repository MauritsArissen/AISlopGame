use super::super::{camera::Camera, mesh::Geometry};
use crate::{content::Tint, terrain::Terrain};
use glam::{Vec2, Vec3, Vec3Swizzles, vec2, vec3};
use std::f32::consts::{PI, TAU};

pub const SUN: Vec3 = vec3(1., 0.61, 0.12);
pub const BLUSH: Vec3 = vec3(1., 0.26, 0.09);
pub const MOON: Vec3 = vec3(0.52, 0.24, 0.99);
pub const SILVER: Vec3 = vec3(0.63, 0.81, 1.);
pub const LEAF: Vec3 = vec3(0.16, 0.95, 0.38);
pub const PINK: Vec3 = vec3(1., 0.39, 0.61);
pub const SKY: Vec3 = vec3(0.1, 0.69, 1.);
pub const FOAM: Vec3 = vec3(0.89, 0.98, 1.);
impl Tint {
    pub fn light(self) -> Vec3 {
        match self {
            Tint::Sun => SUN,
            Tint::Ember => vec3(1., 0.31, 0.055),
            Tint::Moon => MOON,
            Tint::Leaf => LEAF,
            Tint::Pink => PINK,
            Tint::Pale => vec3(0.52, 0.8, 1.),
            Tint::Blush => vec3(1., 0.15, 0.17),
            Tint::Sky => SKY,
            Tint::Rose => vec3(1., 0.19, 0.44),
            Tint::Violet => vec3(0.42, 0.2, 1.),
            Tint::Lime => vec3(0.55, 0.92, 0.09),
        }
    }
    /// The heart of the same light, close to white.
    pub fn heart(self) -> Vec3 {
        match self {
            Tint::Sun => vec3(1., 0.88, 0.56),
            Tint::Ember => vec3(1., 0.74, 0.3),
            Tint::Moon => vec3(0.81, 0.76, 1.),
            Tint::Leaf => vec3(0.86, 1., 0.57),
            Tint::Pink => vec3(1., 0.85, 0.88),
            Tint::Pale => FOAM,
            Tint::Blush => vec3(1., 0.67, 0.52),
            Tint::Sky => vec3(0.79, 0.97, 1.),
            Tint::Rose => vec3(1., 0.77, 0.83),
            Tint::Violet => vec3(0.9, 0.82, 1.),
            Tint::Lime => vec3(0.95, 1., 0.6),
        }
    }
}
/// Rise and fall once.
pub fn pulse(x: f32) -> f32 {
    (x.clamp(0., 1.) * PI).sin().max(0.)
}
pub fn fade(x: f32) -> f32 {
    (1. - x).clamp(0., 1.)
}
/// Leave fast, arrive softly.
pub fn rush(x: f32) -> f32 {
    1. - (1. - x.clamp(0., 1.)).powi(3)
}
pub fn radial(a: f32) -> Vec3 {
    vec3(a.cos(), 0., a.sin())
}
pub fn hash(i: usize) -> f32 {
    let x = (i as u32).wrapping_mul(0x9e3779b9);
    let a = (x ^ (x >> 15)).wrapping_mul(0xa6c97193);
    ((a ^ (a >> 16)) >> 8) as f32 / 16_777_216.
}
fn cross(p: Vec3, axis: Vec3) -> Vec3 {
    let v = p.cross(axis);
    if v.length_squared() < 1e-6 {
        Vec3::X
    } else {
        v.normalize()
    }
}
pub struct Brush<'a> {
    pub solid: &'a mut Geometry,
    pub light: &'a mut Geometry,
    pub t: &'a Terrain,
    pub right: Vec3,
    pub up: Vec3,
    pub forward: Vec3,
    pub time: f32,
}
impl<'a> Brush<'a> {
    pub fn new(
        solid: &'a mut Geometry,
        light: &'a mut Geometry,
        t: &'a Terrain,
        c: &Camera,
    ) -> Self {
        Self {
            solid,
            light,
            t,
            right: c.right.truncate().normalize(),
            up: c.up.truncate().normalize(),
            forward: c.forward.truncate(),
            time: c.params[0],
        }
    }
    pub fn flare(&mut self, at: Vec3, size: f32, c: Vec3) {
        let x = self.right * size;
        let y = self.up * size;
        self.light.quad(
            [at - x - y, at + x - y, at + x + y, at - x + y],
            c.to_array(),
            -6.,
        );
    }
    pub fn strip(&mut self, a: Vec3, b: Vec3, w: f32, z: f32, c: Vec3, glow: bool) {
        let d = cross(self.forward, b - a);
        let u = d * w;
        let v = d * z;
        let points = [a - u, a + u, b + v, b - v];
        if glow {
            self.light.quad(points, c.to_array(), -7.)
        } else {
            self.solid.quad(points, c.to_array(), -21.)
        }
    }
    pub fn arc(&mut self, a: Vec3, b: Vec3, c: Vec3, w: f32, bend: f32, gap: f32, seed: usize) {
        // The stroke wanders inside its card, so the card is wide.
        let k = c.max_element().min(1.);
        if k < 0.02 {
            return;
        }
        let c = c / k;
        let over = (Vec3::Y * bend + self.up * (hash(seed) - 0.5) * gap) * 0.7;
        let middle = a.lerp(b, 0.5) + over;
        let wide = (gap * 0.55 + w * 5.).clamp(0.16, 1.1);
        let strength = k * (0.55 + w * 7.).min(1.35);
        if bend.abs() * 4. > a.distance(b) * 0.3 {
            self.bolt(a, middle, wide * 0.7, c, strength, seed);
            self.bolt(middle, b, wide * 0.7, c, strength, seed + 1);
        } else {
            self.bolt(a, b, wide, c, strength, seed);
        }
    }
    pub fn gem(&mut self, at: Vec3, dir: Vec3, length: f32, width: f32, c: Vec3) {
        let axis = dir.normalize_or_zero();
        let end = at + axis * length;
        let base = at - axis * length * 0.72;
        let u = cross(axis, self.forward) * width;
        let v = self.forward * width * 0.68;
        self.solid.quad(
            [base, at - u, end, at - v],
            c.lerp(FOAM, 0.31).to_array(),
            -7.,
        );
        self.solid
            .quad([base, at - v, end, at + u], (c * 0.81).to_array(), -7.);
        self.strip(at - u, end, 0.007, 0.002, c * 0.55, true);
    }
    pub fn sparks(&mut self, at: Vec3, c: Vec3, r: f32, f: f32, n: usize) {
        if f >= 1. {
            return;
        }
        let k = (1. - f).powf(1.7);
        for i in 0..n {
            let h = hash(i + 33);
            let d = (radial(i as f32 * 2.3999) + Vec3::Y * (h * 1.9 - 0.65)).normalize();
            let pos =
                at + (d * (0.14 + f * (0.57 + hash(i + 4)) * 1.2) - Vec3::Y * f * f * 0.88) * r;
            let tint = c.lerp(FOAM, h * 0.38);
            self.strip(
                pos,
                pos - d * (0.19 * k * r),
                0.032 * k,
                0.,
                tint * 0.91,
                true,
            );
            self.flare(pos, (0.086 + 0.221 * h) * k, tint * 0.61);
        }
    }
    pub fn ring(&mut self, p: Vec3, radius: f32, width: f32, c: Vec3, fraction: f32) {
        // The line is opaque. It fades by growing thin, never by going dark.
        let strength = c.max_element().min(1.);
        if strength < 0.05 {
            return;
        }
        let (c, width) = (c / strength, width * strength);
        let segments = (radius * 14.).ceil().clamp(37., 95.) as usize;
        let outside = radius + width * 0.5;
        let inside = (radius - width * 0.5).max(0.001);
        let mut prev = [p; 2];
        for i in 0..=segments {
            let a = TAU * fraction * i as f32 / segments as f32;
            let d = vec2(a.cos(), a.sin());
            let start = self.t.point(p.xz() + d * inside) + Vec3::Y * 0.075;
            let end = self.t.point(p.xz() + d * outside) + Vec3::Y * 0.075;
            if i > 0 {
                let tint = c.to_array();
                self.solid.quad([prev[0], prev[1], end, start], tint, -21.);
                self.light
                    .quad([prev[0], prev[1], end, start], (c * 0.24).to_array(), -7.);
            }
            prev = [start, end];
        }
    }
    pub fn wing(&mut self, p: Vec3, span: f32, c: Vec3, phase: f32) {
        // Three rows of soft feathers of light on a bent arm.
        let k = c.max_element().min(1.);
        if k < 0.03 || span < 0.02 {
            return;
        }
        let c = c / k;
        for s in [-1., 1.] {
            let right = self.right * s;
            let shoulder = p + right * span * 0.1;
            let elbow = shoulder + (right * 0.34 + self.up * (0.34 + 0.3 * phase)) * span;
            let wrist = elbow + (right * 0.4 + self.up * (0.1 + 0.34 * phase)) * span;
            let arm = |u: f32| {
                if u < 0.5 {
                    shoulder.lerp(elbow, u * 2.)
                } else {
                    elbow.lerp(wrist, u * 2. - 1.)
                }
            };
            for (row, (count, long, wide)) in [(11, 0.98, 0.085), (9, 0.62, 0.075), (7, 0.34, 0.07)]
                .into_iter()
                .enumerate()
            {
                for i in 0..count {
                    let u = i as f32 / (count - 1) as f32;
                    // Straight down at the body, straight out at the wrist.
                    let fan = u.powf(1.5);
                    let way =
                        right * (0.12 + 1.02 * fan) + self.up * (-1. + (1.15 + 0.32 * phase) * fan);
                    let length = span * long * (0.5 + 0.5 * u.powf(0.7));
                    let tint = c.lerp(FOAM, 0.12 + 0.24 * row as f32);
                    let glow = k * (0.3 + 0.09 * row as f32);
                    self.plume(arm(u), way, (length, span * wide), tint, glow, 0.62);
                }
            }
            self.gleam(shoulder, elbow, span * 0.045, c, k * 0.55);
            self.gleam(elbow, wrist, span * 0.04, c, k * 0.55);
        }
    }
    /// A flat drawing laid over the ground, following every slope.
    fn decal(&mut self, p: Vec3, r: f32, theta: f32, c: Vec3, tex: f32) {
        self.flat(false, p, r, theta, c, tex, Vec3::X)
    }
    #[allow(clippy::too_many_arguments)]
    fn flat(&mut self, solid: bool, p: Vec3, r: f32, theta: f32, c: Vec3, tex: f32, extra: Vec3) {
        if r <= 0.01 || c.max_element() <= 0.004 {
            return;
        }
        let n = (r * 1.2).ceil().clamp(2., 9.) as u32;
        let raise = p.y - self.t.point(p.xz()).y + 0.09;
        let (sin, cos) = theta.sin_cos();
        let sheet = if solid {
            &mut *self.solid
        } else {
            &mut *self.light
        };
        let first = sheet.v.len() as u32;
        for i in 0..=n {
            for j in 0..=n {
                let d = vec2(i as f32, j as f32) * (2. / n as f32) - Vec2::ONE;
                let at = self.t.point(p.xz() + d * r) + Vec3::Y * raise;
                let uv = [
                    (d.x * cos - d.y * sin) * 0.5 + 0.5,
                    (d.x * sin + d.y * cos) * 0.5 + 0.5,
                ];
                sheet.vertex(at, extra, uv, c.to_array(), tex);
            }
        }
        for i in 0..n {
            for j in 0..n {
                let k = first + i * (n + 1) + j;
                sheet
                    .idx
                    .extend([k, k + 1, k + n + 2, k, k + n + 2, k + n + 1]);
            }
        }
    }
    /// The seal of a school on the ground.
    pub fn seal(&mut self, p: Vec3, r: f32, school: usize, c: Vec3, theta: f32) {
        self.decal(p, r, theta, c, -40. - school.min(4) as f32)
    }
    /// A pressure wave with its front at this radius.
    pub fn shock(&mut self, p: Vec3, r: f32, c: Vec3) {
        self.decal(p, r * 1.05, r * 0.31, c, -45.)
    }
    fn billow(&mut self, at: Vec3, size: f32, c: Vec3, seed: usize, tex: f32, power: f32) {
        let turn = seed as f32 * 1.7;
        let x = (self.right * turn.cos() + self.up * turn.sin()) * size;
        let y = (self.up * turn.cos() - self.right * turn.sin()) * size;
        let points = [at - x - y, at + x - y, at + x + y, at + y - x];
        let base = (seed % 16) as f32;
        let sheet = if tex == -49. {
            &mut *self.solid
        } else {
            &mut *self.light
        };
        let j = sheet.v.len() as u32;
        for (p, uv) in points
            .into_iter()
            .zip([[0.01, 0.], [0.99, 0.], [0.99, 1.], [0.01, 1.]])
        {
            let uv = [base + uv[0], uv[1]];
            sheet.vertex(p, vec3(power, 0., 0.), uv, c.to_array(), tex);
        }
        sheet.idx.extend([j, j + 1, j + 2, j, j + 2, j + 3]);
    }
    /// A tongue of flame or glowing vapour.
    pub fn puff(&mut self, at: Vec3, size: f32, c: Vec3, seed: usize) {
        if size > 0.01 && c.max_element() > 0.004 {
            self.billow(at, size, c, seed, -46., 1.)
        }
    }
    /// Smoke that darkens what is behind it.
    pub fn smoke(&mut self, at: Vec3, size: f32, c: Vec3, seed: usize) {
        self.haze(at, size, c, seed, 1.)
    }
    /// Smoke that can thin out without shrinking.
    pub fn haze(&mut self, at: Vec3, size: f32, c: Vec3, seed: usize, k: f32) {
        if size > 0.01 && k > 0.01 {
            self.billow(at, size, c, seed, -49., k.min(1.))
        }
    }
    fn card(&mut self, solid: bool, p: [Vec3; 4], c: Vec3, tex: f32, extra: Vec3) {
        let sheet = if solid {
            &mut *self.solid
        } else {
            &mut *self.light
        };
        let j = sheet.v.len() as u32;
        for (p, uv) in p.into_iter().zip([[0., 0.], [1., 0.], [1., 1.], [0., 1.]]) {
            sheet.vertex(p, extra, uv, c.to_array(), tex);
        }
        sheet.idx.extend([j, j + 1, j + 2, j, j + 2, j + 3]);
    }
    /// A shell of force around a body.
    pub fn shell(&mut self, at: Vec3, wide: f32, high: f32, c: Vec3, k: f32, seed: usize) {
        if k <= 0.01 || wide <= 0.02 {
            return;
        }
        let (x, y) = (self.right * wide, self.up * high);
        let points = [at - x - y, at + x - y, at + x + y, at - x + y];
        self.card(false, points, c, -51., vec3(k, hash(seed), 0.));
    }
    /// A leaf, petal, feather or splinter from `at` along `way`. Fullness
    /// moves the widest point: below one towards the tip, above one back.
    pub fn petal(&mut self, at: Vec3, way: Vec3, size: (f32, f32), c: Vec3, k: f32, full: f32) {
        if k <= 0.01 || size.0 <= 0.005 {
            return;
        }
        let side = cross(self.forward, way) * size.1;
        let end = at + way.normalize_or(Vec3::Y) * size.0;
        let points = [at - side, at + side, end + side, end - side];
        self.card(true, points, c, -52., vec3(k.min(1.), full, 0.42));
    }
    /// The same shape made of light.
    pub fn plume(&mut self, at: Vec3, way: Vec3, size: (f32, f32), c: Vec3, k: f32, full: f32) {
        if k <= 0.01 || size.0 <= 0.005 {
            return;
        }
        let side = cross(self.forward, way) * size.1;
        let end = at + way.normalize_or(Vec3::Y) * size.0;
        let points = [at - side, at + side, end + side, end - side];
        self.card(false, points, c, -57., vec3(k, full, 0.));
    }
    /// A bright line, thickest in the middle.
    pub fn gleam(&mut self, a: Vec3, b: Vec3, w: f32, c: Vec3, k: f32) {
        if k <= 0.01 || a.distance_squared(b) < 1e-5 {
            return;
        }
        let side = cross(self.forward, b - a) * w;
        self.card(
            false,
            [a - side, a + side, b + side, b - side],
            c,
            -56.,
            vec3(k, 0., 0.),
        );
    }
    /// Fissures in the ground around a blow.
    pub fn crack(&mut self, p: Vec3, r: f32, c: Vec3, k: f32, seed: usize) {
        if k > 0.01 {
            self.flat(false, p, r, 0., c, -53., vec3(k, hash(seed + 17), 0.))
        }
    }
    /// A ring of dust with its front near this radius.
    pub fn dust(&mut self, p: Vec3, r: f32, k: f32, seed: usize) {
        if k > 0.01 {
            let c = vec3(0.47, 0.4, 0.31);
            self.flat(true, p, r, 0., c, -54., vec3(k, hash(seed + 5), 0.))
        }
    }
    /// One stroke of lightning.
    pub fn bolt(&mut self, a: Vec3, b: Vec3, w: f32, c: Vec3, k: f32, seed: usize) {
        let length = a.distance(b);
        if k <= 0.01 || length < 0.05 {
            return;
        }
        let side = cross(self.forward, b - a) * w;
        let extra = vec3(k, hash(seed + 91) * 8., 0.);
        let j = self.light.v.len() as u32;
        for (p, uv) in [
            (a - side, [0., 0.]),
            (a + side, [1., 0.]),
            (b + side, [1., length]),
            (b - side, [0., length]),
        ] {
            self.light.vertex(p, extra, uv, c.to_array(), -55.);
        }
        self.light.idx.extend([j, j + 1, j + 2, j, j + 2, j + 3]);
    }
    /// What an edge leaves behind in the air where it bit: a line that shoots
    /// across, hangs for a moment and thins out. `t` runs from zero to one.
    pub fn cut(&mut self, at: Vec3, way: Vec3, half: f32, w: f32, c: Vec3, t: f32) {
        if !(0.0..1.).contains(&t) {
            return;
        }
        let head = rush(t * 4.5);
        let tail = rush((t - 0.3) * 1.6);
        let (a, b) = (
            at - way * half * (1. - 1.7 * tail),
            at + way * half * (2. * head - 1.),
        );
        let k = fade((t - 0.35) * 1.55);
        self.gleam(a, b, w * (0.35 + 0.65 * k), c, 0.4 + 0.6 * k);
        if t < 0.35 {
            self.flare(at, half * 0.62, c * fade(t / 0.35) * 0.8);
        }
    }
    /// Steel on something hard: short hot streaks that fall and die.
    pub fn grind(&mut self, at: Vec3, way: Vec3, r: f32, t: f32, n: usize) {
        if !(0.0..1.).contains(&t) {
            return;
        }
        let k = fade(t);
        for i in 0..n {
            let spread = self.right * (hash(i + 3) - 0.5)
                + self.up * (hash(i + 13) - 0.35)
                + self.forward * (hash(i + 29) - 0.5) * 0.6;
            let d = way * (0.35 + 0.9 * hash(i + 41)) + spread * 1.5;
            let fly = |t: f32| at + (d * rush(t) * 1.15 - Vec3::Y * t * t * 0.95) * r;
            let c = vec3(1., 0.52 + 0.3 * k, 0.16 + 0.42 * k * k);
            let life = fade(t * (1. + 0.9 * hash(i + 7)));
            self.gleam(
                fly((t - 0.1).max(0.)),
                fly(t),
                0.03 * r * (0.4 + life),
                c,
                life,
            );
        }
    }
    /// Dark drops thrown by a cut. Few, small and gone at once.
    pub fn drops(&mut self, at: Vec3, way: Vec3, r: f32, t: f32, n: usize) {
        if !(0.0..1.).contains(&t) {
            return;
        }
        for i in 0..n {
            let d = way * (0.5 + hash(i + 19))
                + self.right * (hash(i + 2) - 0.5) * 0.9
                + self.up * (hash(i + 23) - 0.25) * 0.9;
            let fly = |t: f32| at + (d * rush(t) - Vec3::Y * t * t * 1.5) * r;
            let (a, b) = (fly(t), fly(t + 0.07));
            let size = 0.036 * (0.6 + hash(i + 31)) * fade(t * 1.1) * r.sqrt();
            self.petal(
                a,
                b - a,
                (0.05 + size * 3., size),
                vec3(0.42, 0.02, 0.035),
                0.9,
                1.5,
            );
        }
    }
    /// Earth kicked up from the ground: a ring of dust, clouds and clods.
    pub fn kick(&mut self, p: Vec3, r: f32, t: f32, n: usize) {
        if !(0.0..1.).contains(&t) {
            return;
        }
        let k = fade(t);
        self.dust(p, r * (0.45 + 0.75 * rush(t * 1.4)), 0.75 * k, n);
        let earth = vec3(0.46, 0.39, 0.31);
        for i in 0..n {
            let d = radial(i as f32 * 2.39996 + n as f32) * r * (0.35 + 0.5 * hash(i + 3));
            let at = self.t.point((p + d * rush(t * 1.5)).xz())
                + Vec3::Y * (0.12 + 0.35 * r * rush(t) * hash(i + 6));
            self.haze(at, r * (0.2 + 0.32 * rush(t)), earth, i, 0.62 * k * k);
            let fly = d * (0.4 + rush(t)) + Vec3::Y * (3.4 * t * (1.05 - t)) * r.sqrt() * hash(i);
            self.petal(
                p + fly,
                radial(t * 11. + i as f32) + Vec3::Y * 0.4,
                (0.09 * k, 0.03),
                vec3(0.26, 0.21, 0.17),
                k,
                1.,
            );
        }
    }
    /// Glowing cinders carried up and away.
    pub fn embers(&mut self, p: Vec3, r: f32, high: f32, c: Vec3, heart: Vec3, t: f32, n: usize) {
        for i in 0..n {
            let u = t * (0.75 + 0.6 * hash(i + 71)) - 0.18 * hash(i + 9);
            if !(0.0..1.).contains(&u) {
                continue;
            }
            let turn = i as f32 * 2.39996 + u * (1.6 + 2. * hash(i + 3));
            let way = |u: f32| {
                p + radial(turn) * r * (0.25 + 0.75 * hash(i + 23)) * (0.55 + 0.7 * u)
                    + Vec3::Y * high * u * (0.4 + 0.6 * hash(i + 37))
                    + self.right * (u * 9. + i as f32).sin() * 0.07
            };
            let k = pulse(u.powf(0.6));
            let (a, b) = (way((u - 0.035).max(0.)), way(u + 0.01));
            let c = heart.lerp(c, u);
            self.gleam(a, b, 0.021 + 0.018 * hash(i), c, k);
            self.flare(b, 0.065 * k, c * 0.6);
        }
    }
    /// Leaves or petals scattered from one point and sinking to the ground.
    pub fn scatter(&mut self, at: Vec3, r: f32, c: [Vec3; 2], t: f32, n: usize) {
        if !(0.0..1.).contains(&t) {
            return;
        }
        let k = fade(t * t);
        for i in 0..n {
            let d = radial(i as f32 * 2.39996) * (0.45 + 0.75 * hash(i + 5))
                + Vec3::Y * (0.25 + 0.95 * hash(i));
            let sway = radial(t * 6. + i as f32) * 0.16 * t;
            let p = at + (d * rush(t * 1.25) - Vec3::Y * t * t * 1.15 + sway) * r;
            let lean = radial(t * 8. * (hash(i + 8) - 0.3) + i as f32)
                + Vec3::Y * ((t * 9. + i as f32 * 1.7).sin() * 0.8);
            let size = (0.15 + 0.1 * hash(i + 12)) * (0.6 + 0.4 * k);
            let shade = 0.72 + 0.45 * hash(i + 44);
            self.petal(p, lean, (size, size * 0.3), c[i % 2] * shade, k, 0.8);
        }
    }
    /// One continuous band through these points, each with a half width and
    /// a colour. It always turns its face to the camera.
    pub fn ribbon(&mut self, path: &[(Vec3, f32, Vec3)], tex: f32) {
        if path.len() < 2 {
            return;
        }
        let first = self.light.v.len() as u32;
        let mut along = 0.;
        for (i, &(at, w, c)) in path.iter().enumerate() {
            let next = path[(i + 1).min(path.len() - 1)].0;
            let prev = path[i.saturating_sub(1)].0;
            if i > 0 {
                along += at.distance(prev)
            }
            let side = cross(self.forward, next - prev) * w;
            for (x, p) in [(0., at - side), (1., at + side)] {
                self.light
                    .vertex(p, -self.forward, [x, along], c.to_array(), tex);
            }
        }
        for i in 0..path.len() as u32 - 1 {
            let k = first + i * 2;
            self.light.idx.extend([k, k + 1, k + 3, k, k + 3, k + 2]);
        }
    }
    /// A ribbon along a curve, narrow at the tail and widest near the head.
    pub fn trail(&mut self, f: impl Fn(f32) -> Vec3, tail: f32, head: f32, w: f32, c: Vec3) {
        if head - tail < 0.004 {
            return;
        }
        let path: Vec<_> = (0..=16)
            .map(|i| {
                let u = i as f32 / 16.;
                let taper = u.powf(1.3) * (1. - u.powi(9) * 0.7);
                (f(tail + (head - tail) * u), w * taper, c * u)
            })
            .collect();
        self.ribbon(&path, -48.);
    }
    pub fn beam(&mut self, a: Vec3, b: Vec3, w: f32, c: Vec3) {
        self.ribbon(&[(a, w, c), (b, w, c)], -48.)
    }
    /// A column of light that thins out towards the sky.
    pub fn pillar(&mut self, p: Vec3, height: f32, w: f32, c: Vec3) {
        let path: [_; 5] = std::array::from_fn(|i| {
            let u = i as f32 / 4.;
            let c = c * (1. - u) * (u * 5. + 0.35).min(1.);
            (p + Vec3::Y * height * u, w * (1. - u * 0.24), c)
        });
        self.ribbon(&path, -48.)
    }
    /// The path of an edge around `at`. `u` and `v` span the outer circle.
    pub fn slash(&mut self, at: Vec3, u: Vec3, v: Vec3, w: f32, c: Vec3, start: f32, span: f32) {
        let count = (span.abs() * 7.).clamp(9., 44.) as u32;
        let first = self.light.v.len() as u32;
        for i in 0..=count {
            let f = i as f32 / count as f32;
            let a = start + span * f;
            let d = u * a.cos() + v * a.sin();
            let inner = 1. - w * (0.12 + 0.88 * pulse(f.powf(1.5)));
            for (x, k) in [(0., inner), (1., 1.)] {
                self.light
                    .vertex(at + d * k, -self.forward, [x, f], c.to_array(), -47.);
            }
        }
        for i in 0..count {
            let k = first + i * 2;
            self.light.idx.extend([k, k + 1, k + 3, k, k + 3, k + 2]);
        }
    }
    /// The air a blade has just passed through: base and tip of the edge from
    /// the oldest moment to the newest, each with its strength.
    pub fn wake(&mut self, path: &[(Vec3, Vec3, f32)], c: Vec3) {
        if path.len() < 2 {
            return;
        }
        let first = self.light.v.len() as u32;
        let last = (path.len() - 1) as f32;
        for (i, &(base, tip, k)) in path.iter().enumerate() {
            let along = i as f32 / last;
            for (x, p) in [(0., base), (1., tip)] {
                self.light
                    .vertex(p, -self.forward, [x, along], (c * k).to_array(), -50.);
            }
        }
        for i in 0..path.len() as u32 - 1 {
            let k = first + i * 2;
            self.light.idx.extend([k, k + 1, k + 3, k, k + 3, k + 2]);
        }
    }
    /// Lights rising in a loose column.
    pub fn motes(&mut self, p: Vec3, r: f32, height: f32, c: Vec3, t: f32, n: usize) {
        for i in 0..n {
            let u = (t * (0.7 + 0.5 * hash(i + 71)) + hash(i + 9)).fract();
            let d = radial(i as f32 * 2.39996 + t * 1.3) * r * (0.35 + 0.65 * hash(i + 23));
            let at = p + d * (1. - 0.3 * u) + Vec3::Y * (0.1 + u * height);
            let k = pulse(u);
            self.flare(at, 0.07 + 0.11 * k, c * k);
            self.flare(at, 0.034 * k, FOAM * k);
        }
    }
    /// The moment something lands: light, fire and a wave over the ground.
    pub fn burst(&mut self, at: Vec3, ground: Vec3, r: f32, c: Vec3, heart: Vec3, t: f32) {
        if !(0.0..1.).contains(&t) {
            return;
        }
        let k = fade(t * 2.4);
        self.flare(at, r * (0.7 + 0.8 * t), heart * k * k);
        self.flare(at, r * 1.5, c * k * 0.4);
        for i in 0..5 {
            let d = radial(i as f32 * 1.05 + 0.4) * 0.8 + Vec3::Y * (hash(i + 61) * 1.3 - 0.15);
            let at = at + d * r * 0.62 * rush(t * 1.7);
            let heat = c.lerp(heart, fade(t * 3.)) * fade(t * 1.6);
            self.puff(at, r * (0.3 + 0.42 * rush(t)), heat, i + 3);
        }
        self.dust(ground, r * (0.6 + 1.1 * rush(t)), 0.4 * fade(t), 3);
        for i in 0..11 {
            let d = (radial(i as f32 * 2.39996) + Vec3::Y * (hash(i + 33) * 1.8 - 0.5)).normalize();
            let fly =
                |t: f32| at + (d * rush(t) * (0.6 + 0.7 * hash(i)) - Vec3::Y * t * t * 0.7) * r;
            let life = fade(t * (1.1 + 0.7 * hash(i + 4)));
            self.gleam(
                fly((t - 0.12).max(0.)),
                fly(t),
                0.032 * r.sqrt(),
                c.lerp(heart, life),
                life,
            );
        }
    }
}
