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
    pub fn ray(&mut self, a: Vec3, b: Vec3, w: f32, c: Vec3) {
        self.strip(a, b, w * 1.3, w * 0.68, c * 0.81, true);
        self.strip(a, b, w * 0.41, w * 0.28, c.lerp(FOAM, 0.45) * 0.63, true);
        let s = cross(self.forward, b - a) * w * 4.;
        self.light
            .quad([a - s, a + s, b + s, b - s], (c * 0.29).to_array(), -23.);
    }
    pub fn arc(&mut self, a: Vec3, b: Vec3, c: Vec3, w: f32, bend: f32, gap: f32, seed: usize) {
        let num = (a.distance(b) * 2.1).round().clamp(7., 23.) as usize;
        let mut last = a;
        for i in 1..=num {
            let t = i as f32 / num as f32;
            let h = 4. * t * (1. - t);
            let jitter = (self.up * (hash(i + seed) - 0.58)
                + self.right * (hash(i * 37 + seed) - 0.46))
                * gap;
            let next = a.lerp(b, t) + (Vec3::Y * bend + jitter) * h;
            self.ray(last, next, w * (1. - t * 0.25), c);
            if gap > 0.4 && hash(i + seed * 3) > 0.71 {
                self.strip(
                    next,
                    next + jitter * 1.63 + (b - a) * 0.09,
                    w * 0.88,
                    0.,
                    c * 0.77,
                    true,
                )
            }
            last = next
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
    pub fn looped(&mut self, at: Vec3, u: Vec3, v: Vec3, w: f32, c: Vec3, start: f32, span: f32) {
        let count = ((span.abs() / TAU * 49.) as usize).max(5);
        let mut last = at + u * start.cos() + v * start.sin();
        for j in 1..=count {
            let theta = start + span * j as f32 / count as f32;
            let to = at + u * theta.cos() + v * theta.sin();
            self.strip(last, to, w, w, c, true);
            last = to;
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
        for s in [-1., 1.] {
            let right = self.right * s;
            let shoulder = p + right * span * 0.15;
            let elbow = shoulder + (right * 0.48 + self.up * (0.43 + 0.35 * phase)) * span;
            self.ray(p, elbow, span * 0.036, c * 0.72);
            for i in 0..8 {
                let f = i as f32 / 7.;
                let start = shoulder.lerp(elbow, 0.95 - 0.84 * f);
                let point = elbow
                    + (right * (0.62 - f * 0.55)
                        + self.up * (0.24 - f * 1.12 + phase * (0.5 - f * 0.3)))
                        * span;
                let tint = c.lerp(FOAM, 0.5 - f * 0.43);
                let mid = start.lerp(point, 0.47) + right * 0.114 * span;
                self.strip(start, mid, 0.029 * span, 0.098 * span, tint, false);
                self.strip(mid, point, 0.098 * span, 0., tint, false);
                self.strip(mid, point, 0.021 * span, 0., tint * 0.6, true);
            }
        }
    }
    /// A flat drawing laid over the ground, following every slope.
    fn decal(&mut self, p: Vec3, r: f32, theta: f32, c: Vec3, tex: f32) {
        if r <= 0.01 || c.max_element() <= 0.004 {
            return;
        }
        let n = (r * 1.2).ceil().clamp(2., 9.) as u32;
        let raise = p.y - self.t.point(p.xz()).y + 0.09;
        let (sin, cos) = theta.sin_cos();
        let first = self.light.v.len() as u32;
        for i in 0..=n {
            for j in 0..=n {
                let d = vec2(i as f32, j as f32) * (2. / n as f32) - Vec2::ONE;
                let at = self.t.point(p.xz() + d * r) + Vec3::Y * raise;
                let uv = [
                    (d.x * cos - d.y * sin) * 0.5 + 0.5,
                    (d.x * sin + d.y * cos) * 0.5 + 0.5,
                ];
                self.light.vertex(at, Vec3::Y, uv, c.to_array(), tex);
            }
        }
        for i in 0..n {
            for j in 0..n {
                let k = first + i * (n + 1) + j;
                self.light
                    .idx
                    .extend([k, k + 1, k + n + 2, k, k + n + 2, k + n + 1]);
            }
        }
    }
    /// The seal of a school on the ground.
    pub fn seal(&mut self, p: Vec3, r: f32, school: usize, c: Vec3, theta: f32) {
        self.decal(p, r, theta, c, -40. - school.min(4) as f32)
    }
    /// The same seal standing in the air, turned to the camera.
    pub fn emblem(&mut self, at: Vec3, r: f32, school: usize, c: Vec3, theta: f32) {
        let (x, y) = (
            self.right * theta.cos() + self.up * theta.sin(),
            self.up * theta.cos() - self.right * theta.sin(),
        );
        self.light.quad(
            [
                at + (-x - y) * r,
                at + (x - y) * r,
                at + (x + y) * r,
                at + (y - x) * r,
            ],
            c.to_array(),
            -40. - school.min(4) as f32,
        );
    }
    /// A pressure wave with its front at this radius.
    pub fn shock(&mut self, p: Vec3, r: f32, c: Vec3) {
        self.decal(p, r * 1.05, r * 0.31, c, -45.)
    }
    fn billow(&mut self, at: Vec3, size: f32, c: Vec3, seed: usize, tex: f32) {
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
            sheet.vertex(p, -self.forward, uv, c.to_array(), tex);
        }
        sheet.idx.extend([j, j + 1, j + 2, j, j + 2, j + 3]);
    }
    /// A tongue of flame or glowing vapour.
    pub fn puff(&mut self, at: Vec3, size: f32, c: Vec3, seed: usize) {
        if size > 0.01 && c.max_element() > 0.004 {
            self.billow(at, size, c, seed, -46.)
        }
    }
    /// Smoke that darkens what is behind it.
    pub fn smoke(&mut self, at: Vec3, size: f32, c: Vec3, seed: usize) {
        if size > 0.01 {
            self.billow(at, size, c, seed, -49.)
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
        self.flare(at, r * (0.9 + t), heart * k * k);
        self.flare(at, r * 1.9, c * k * 0.5);
        for i in 0..6 {
            let d = radial(i as f32 * 1.05 + 0.4) * 0.8 + Vec3::Y * (hash(i + 61) * 1.3 - 0.15);
            let at = at + d * r * 0.62 * rush(t * 1.7);
            let heat = c.lerp(heart, fade(t * 3.)) * fade(t * 1.6);
            self.puff(at, r * (0.36 + 0.55 * rush(t)), heat, i + 3);
        }
        self.shock(ground, r * 1.7 * rush(t * 1.25), c * fade(t * 1.25));
        self.sparks(at, c, r * 1.15, t * 1.3, 15);
    }
}
