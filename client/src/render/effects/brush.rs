use super::super::{camera::Camera, mesh::Geometry};
use crate::terrain::Terrain;
use glam::{Vec3, Vec3Swizzles, vec2, vec3};
use std::f32::consts::TAU;

pub const SUN: Vec3 = vec3(1., 0.61, 0.12);
pub const BLUSH: Vec3 = vec3(1., 0.26, 0.09);
pub const MOON: Vec3 = vec3(0.52, 0.24, 0.99);
pub const SILVER: Vec3 = vec3(0.63, 0.81, 1.);
pub const LEAF: Vec3 = vec3(0.16, 0.95, 0.38);
pub const PINK: Vec3 = vec3(1., 0.39, 0.61);
pub const SKY: Vec3 = vec3(0.1, 0.69, 1.);
pub const FOAM: Vec3 = vec3(0.89, 0.98, 1.);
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
    pub fn rune(&mut self, p: Vec3, r: f32, c: Vec3, theta: f32) {
        let mut prior = p;
        for j in 0..=10 {
            let d = radial(theta + TAU * j as f32 / 10.);
            let a = self
                .t
                .point((p + d * if j % 2 == 0 { r * 0.92 } else { r * 0.41 }).xz())
                + Vec3::Y * 0.09;
            if j > 0 {
                self.strip(prior, a, 0.023, 0.023, c * 0.71, true)
            }
            if j % 2 == 0 {
                self.gem(a + Vec3::Y * 0.113, Vec3::Y, 0.122, 0.047, c)
            }
            prior = a;
        }
        self.ring(p, r, 0.042, c, 1.);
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
}
