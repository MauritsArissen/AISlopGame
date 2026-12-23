//! Draw the ground coordinates the realm locked at the start of the cast.
//! Segmented bands follow hills, leaving the inside of a ring untouched.
use super::brush::*;
use crate::{net::replication::Danger, terrain::Terrain};
use glam::{Vec2, Vec3, vec2, vec3};
use std::f32::consts::TAU;

const DANGER: Vec3 = vec3(1., 0.086, 0.038);
pub(super) fn ground(t: &Terrain, at: Vec2, offset: f32) -> Vec3 {
    let p = t.point(at);
    vec3(p.x, p.y.max(-0.48) + offset, p.z)
}
impl Brush<'_> {
    pub(super) fn telegraph(&mut self, c: &Danger, elapsed: f32) {
        let progress = c.progress(elapsed);
        let edge = if c.jumpable {
            SUN
        } else {
            vec3(1., 0.381, 0.25)
        };
        if let Some(fan) = c.fan {
            self.sweep(c.origin(), fan.into(), c.radius, edge, progress, true);
        } else if let Some(axis) = c.axis {
            self.lane(c.origin(), axis.into(), c.radius, edge, progress);
        } else {
            for center in c.centers() {
                self.circle_warning(center, c.inner, c.radius, edge, progress)
            }
        }
    }

    // A frozen 120 degree sector. Both the warning and impact hug slopes.
    pub(super) fn sweep(
        &mut self,
        center: Vec2,
        dir: Vec2,
        r: f32,
        color: Vec3,
        k: f32,
        warning: bool,
    ) {
        let at =
            |i: usize| Vec2::from_angle(dir.y.atan2(dir.x) + (i as f32 / 24. - 0.5) * TAU / 3.);
        let steps = r.ceil() as usize;
        if warning {
            for i in [0, 24] {
                self.stripe(center, at(i) * r, 0.076, DANGER);
            }
        }
        for i in 0..24 {
            let a = at(i);
            let b = at(i + 1);
            if warning {
                for j in 0..steps {
                    let p = |v: Vec2, n| {
                        ground(self.t, center + v * (n as f32 * r / steps as f32), 0.053)
                    };
                    self.solid.quad(
                        [p(a, j), p(a, j + 1), p(b, j + 1), p(b, j)],
                        DANGER.to_array(),
                        -22.,
                    );
                }
                self.stripe(center + a * r, (b - a) * r, 0.084, DANGER);
            }
            self.stripe(center + a * r * k, (b - a) * r * k, 0.079, color);
            if i % 3 == 0 {
                let p = ground(self.t, center + a * r * k, 0.146);
                self.gem(
                    p,
                    Vec3::Y,
                    if warning { 0.16 } else { 0.69 * (1. - k) },
                    0.068,
                    color,
                );
                self.flare(p, 0.37, color * 0.49);
            }
        }
    }

    pub(super) fn circle_warning(
        &mut self,
        center: Vec2,
        inner: f32,
        radius: f32,
        edge: Vec3,
        k: f32,
    ) {
        let t = self.t;
        let origin = ground(t, center, 0.);
        let steps = ((radius - inner) / 1.31).ceil().max(1.) as usize;
        let span = (radius - inner) / steps as f32;
        for i in 0..steps {
            let lo = inner + i as f32 * span;
            let hi = lo + span;
            let mut last = [origin; 2];
            for j in 0..=40 {
                let a = TAU * j as f32 / 40.;
                let d = vec2(a.cos(), a.sin());
                let p = ground(t, center + d * lo, 0.047);
                let q = ground(t, center + d * hi, 0.047);
                if j > 0 {
                    self.solid
                        .quad([last[0], last[1], q, p], DANGER.to_array(), -22.)
                }
                last = [p, q]
            }
        }
        let wave = inner + (radius - inner) * k;
        self.ring(origin, radius, 0.145, DANGER, 1.);
        self.ring(origin, radius - 0.18, 0.059, edge, k);
        self.ring(origin, wave, 0.096, DANGER.lerp(edge, k), 1.);
        if inner > 0. {
            self.ring(origin, inner, 0.14, DANGER, 1.);
            self.ring(origin, inner + 0.16, 0.047, edge, 1.);
        }
        let markers = if radius > 6. {
            24
        } else if radius > 3. {
            16
        } else {
            10
        };
        for i in 0..markers {
            let a = TAU * i as f32 / markers as f32;
            let d = vec2(a.cos(), a.sin());
            let p = ground(t, center + d * (radius - 0.21), 0.139);
            self.gem(p, Vec3::Y, 0.119 + 0.122 * k, 0.053, DANGER);
            if i % 2 == 0 {
                self.flare(p, 0.47, edge * 0.39);
                if inner > 0. {
                    let at = ground(t, center + d * (inner + 0.235), 0.159);
                    self.gem(at, Vec3::Y, 0.168, 0.049, edge);
                    self.flare(at, 0.37, edge * 0.41)
                }
            }
        }
    }

    pub(super) fn stripe(&mut self, start: Vec2, delta: Vec2, width: f32, c: Vec3) {
        let perp = delta.normalize_or_zero().perp() * width;
        let steps = (delta.length() / 0.54).ceil().max(1.) as usize;
        let mut last = [Vec3::ZERO; 2];
        for i in 0..=steps {
            let at = start + delta * (i as f32 / steps as f32);
            let p = ground(self.t, at - perp, 0.094);
            let q = ground(self.t, at + perp, 0.094);
            if i > 0 {
                let corners = [last[0], last[1], q, p];
                self.solid.quad(corners, c.to_array(), -21.);
                self.light.quad(corners, (c * 0.38).to_array(), -7.)
            }
            last = [p, q]
        }
    }
    fn lane(&mut self, origin: Vec2, axis: Vec2, r: f32, edge: Vec3, k: f32) {
        let forward = axis.normalize_or_zero();
        let side = forward.perp();
        let extent = side * r;
        let steps = (axis.length() / 1.01).ceil().max(1.) as usize;
        for i in 0..steps {
            let a = origin + axis * (i as f32 / steps as f32);
            let b = origin + axis * ((i + 1) as f32 / steps as f32);
            for j in 0..4 {
                let lo = extent * (j as f32 * 0.5 - 1.);
                let hi = lo + extent * 0.5;
                let quad = [a + lo, a + hi, b + hi, b + lo].map(|p| ground(self.t, p, 0.048));
                self.solid.quad(quad, DANGER.to_array(), -22.)
            }
        }
        for end in [origin, origin + axis] {
            self.stripe(end - extent, 2. * extent, 0.071, DANGER);
        }
        for sign in [-1., 1.] {
            self.stripe(origin + extent * sign, axis, 0.072, DANGER);
            self.stripe(origin + side * (r - 0.2) * sign, axis, 0.024, edge);
        }
        let wave = origin + axis * k;
        self.stripe(wave - extent, 2. * extent, 0.069, edge);
        for i in 0..(axis.length() / 2.15).ceil() as i32 {
            let along = i as f32 * 2.15 + 0.41 + (self.time * 1.63).fract() * 2.15;
            if along + 0.61 >= axis.length() {
                break;
            }
            let arrow = origin + forward * along;
            for sign in [-1., 1.] {
                let arm = side * 0.67 * sign;
                self.stripe(arrow + arm, forward * 0.57 - arm, 0.054, edge);
                let at = ground(self.t, arrow + side * (r - 0.16) * sign, 0.186);
                self.gem(at, Vec3::Y, 0.14 + k * 0.12, 0.08, DANGER);
                self.flare(at, 0.49, edge * 0.41)
            }
        }
    }

    pub(super) fn rupture(&mut self, at: Vec2, axis: Vec2, r: f32, t: f32) {
        let k = 1. - t;
        let side = axis.normalize_or_zero().perp();
        let n = (axis.length() * 1.04).ceil() as usize;
        for j in 0..=n {
            let u = j as f32 / n.max(1) as f32;
            let v = hash(271 + j);
            let p = at + axis * u + side * (v - 0.5) * r * 1.7;
            let pos = ground(self.t, p, 0.08);
            self.gem(
                pos + Vec3::Y * 0.18,
                Vec3::Y,
                1.58 * k * v + 0.15,
                0.26 * k,
                SUN.lerp(BLUSH, u),
            );
            self.flare(pos, 1.31 * k, BLUSH * k);
        }
        for sign in [-1., 1.] {
            self.stripe(at + side * sign * r * t.sqrt(), axis, k * 0.125, SUN * k)
        }
    }
}
