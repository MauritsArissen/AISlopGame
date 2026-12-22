use super::brush::*;
use crate::{
    game::Effect,
    net::replication::{Field, n, s},
};
use glam::{Vec3, Vec3Swizzles, vec2, vec3};
use std::f32::consts::{PI, TAU};
pub(super) fn tint(k: usize) -> Vec3 {
    match k {
        24..=27 => SUN,
        28..=31 => MOON,
        32..=35 => LEAF,
        _ => SKY,
    }
}
impl Brush<'_> {
    // Active ground zones also come from the reliable snapshot. Rejoining
    // mid-cast must not erase a mine or hide where allies can stand to heal.
    pub fn field(&mut self, field: &Field, left: f32, own: bool) {
        if left <= 0. {
            return;
        }
        let at = self.t.point(vec2(field.x, field.z));
        let color = tint(field.kind) * if own { 1. } else { 0.72 };
        let r = field.radius;
        if field.kind == 31 {
            let impact = at + Vec3::Y * 1.1;
            let source = impact + vec3(3.2, 9., -1.6);
            let d = (left * 0.5).clamp(0., 1.);
            let pos = impact.lerp(source, d.powf(0.54));
            self.gem(pos, source - impact, 0.44, 0.31, PINK);
            self.flare(pos, 1.42, color);
            self.strip(
                pos,
                pos + (source - impact) * 0.43,
                0.28,
                0.,
                color * 0.89,
                true,
            );
            self.rune(at, 0.93, color, self.time * 1.7);
            return;
        }
        let total = match field.kind {
            28 => 3.,
            36 => 8.,
            _ => 4.,
        };
        self.ring(at, r, 0.046, color * 0.7, 1.);
        self.ring(
            at,
            r - 0.09,
            0.058,
            color.lerp(FOAM, 0.23),
            (left / total).min(1.),
        );
        if field.kind == 36 {
            self.rune(at, 0.61, SKY, self.time);
            let seed = at + Vec3::Y * (0.39 + 0.12 * (self.time * 3.).sin());
            self.gem(seed, Vec3::Y, 0.26, 0.14, SILVER);
            self.flare(seed, 0.7, SKY * 0.52);
            for j in 0..3 {
                let end = at + radial(j as f32 * TAU / 3. + self.time * 0.27);
                self.arc(
                    seed,
                    end,
                    SKY,
                    0.018,
                    0.08,
                    0.25,
                    j + (self.time * 19.) as usize,
                )
            }
        }
        for i in 0..10 {
            let dir = radial(i as f32 * TAU / 10. + self.time * 0.16);
            let p = self.t.point((at + dir * (r - 0.19)).xz()) + Vec3::Y * 0.13;
            self.gem(p, dir, 0.12, 0.052, color);
            self.flare(p, 0.35, color * 0.45);
        }
    }

    fn eruption(&mut self, k: usize, q: Vec3, r: f32, t: f32) {
        let f = (PI * t).sin().max(0.);
        let c = tint(k);
        self.ring(q, r * t.sqrt(), 0.098 * (1. - t), c, 1.);
        match k {
            24 => {
                let crown = q + Vec3::Y * (2.45 * f);
                self.ray(q, crown, 0.19 * f, SUN);
                self.flare(crown, 1.13 * f, SUN * 0.78);
                for i in 0..14 {
                    let angle = i as f32 * TAU / 14.;
                    let root = self
                        .t
                        .point((q + radial(angle) * r * (0.37 + hash(i) * 0.5)).xz());
                    let rise = Vec3::Y * f * (1.07 + hash(i + 44) * 1.62);
                    let middle = root + rise * 0.39 + radial(angle + 1.49) * 0.23;
                    let top = root + rise + radial(angle + 0.45) * 0.24;
                    self.strip(root, middle, 0.16 * f, 0.08 * f, BLUSH, true);
                    self.strip(middle, top, 0.08 * f, 0.003, SUN, true);
                    self.flare(middle, 0.57 * f, SUN * 0.47);
                }
            }
            28 => {
                let center = q + Vec3::Y * (0.6 + f * 0.54);
                self.flare(center, 1.72 * f, MOON * 0.77);
                for i in 0..5 {
                    let start = i as f32 * TAU / 5. + t * 2.7;
                    let mut last = center;
                    for j in 1..=16 {
                        let u = j as f32 / 16.;
                        let angle = start + u * 2.4;
                        let p = q + radial(angle) * u * r;
                        let pos = self.t.point(p.xz())
                            + Vec3::Y * ((0.6 + f * 0.54) * (1. - u) + 0.23 * u);
                        self.strip(
                            last,
                            pos,
                            f * (1.08 - u) * 0.11,
                            f * (1.01 - u) * 0.11,
                            MOON.lerp(PINK, u * 0.67),
                            true,
                        );
                        if j == 12 || j == 5 {
                            self.gem(pos, Vec3::Y, 0.21 * f, 0.089 * f, SILVER);
                            self.flare(pos, 0.51 * f, MOON)
                        }
                        last = pos
                    }
                }
            }
            32 => {
                self.lily(q, t, LEAF);
                for i in 0..9 {
                    let dir = radial(i as f32 * 2.4);
                    let at = self.t.point((q + dir * r * (0.48 + hash(i) * 0.45)).xz());
                    let tip = at + Vec3::Y * (0.14 + (0.89 + hash(i + 5)) * f);
                    self.strip(at, tip, 0.021 * f, 0.012 * f, LEAF, false);
                    self.flare(tip, 0.52 * f, LEAF * 0.69);
                    for j in 0..5 {
                        let petal = radial(j as f32 * TAU / 5. + t) + Vec3::Y * 0.56;
                        self.gem(
                            tip + petal * 0.105 * f,
                            petal,
                            0.136 * f,
                            0.059 * f,
                            if i % 3 == 0 { PINK } else { FOAM },
                        );
                    }
                }
            }
            36 => {
                self.storm(q + Vec3::Y * 0.22, t);
                for i in 0..9 {
                    let end =
                        self.t.point((q + radial(i as f32 * TAU / 9.) * r).xz()) + Vec3::Y * 0.2;
                    self.arc(
                        q + Vec3::Y * 1.1,
                        end,
                        SKY * f,
                        0.04 * f,
                        0.47,
                        0.7,
                        i * 11 + (t * 29.) as usize,
                    );
                }
            }
            _ => {}
        }
    }
    pub fn art(&mut self, fx: &Effect, k: usize, a: Vec3, q: Vec3) {
        let t = fx.age - fx.delay;
        if t >= 1. {
            return;
        }
        let m = &fx.data;
        let f = (PI * t).sin().max(0.);
        let b = q + Vec3::Y * 1.18;
        let c = tint(k);
        match s(&m["type"]) {
            "field" => self.eruption(k, q, n(&m["radius"]), t),
            "evade" => self.wing(b + Vec3::Y * t, 1.28 * f, SILVER, t * 2. - 1.),
            "comet" => {
                self.sparks(b, PINK, 2.7, t, 29);
                self.flare(b, 2.42 * (1. - t), MOON * (1. - t));
                self.ring(q, 2.6 * t.sqrt(), 0.164 * (1. - t), PINK, 1.)
            }
            "cast" => match k {
                24 | 28 | 32 | 36 => self.bolt(a, q + Vec3::Y * 0.25, t, c, Vec3::Y * 0.89, 0.081),
                25 | 29 | 37 => {
                    self.bolt(a, b, t, c, Vec3::Y * 0.22, 0.093);
                    if t < 0.44 {
                        for side in [-1., 1.] {
                            self.bolt(a, b, t, c.lerp(FOAM, 0.63), self.right * side * 0.43, 0.035)
                        }
                    }
                }
                26 | 30 | 34 => {
                    for i in 0..6 {
                        let d = radial(i as f32 * TAU / 6. + t * 2.9);
                        let at = b + d * (0.99 - 0.34 * t);
                        self.gem(at, Vec3::Y, 0.69 * f, 0.21 * f, c);
                        self.flare(at, 0.6 * f, c * 0.62);
                    }
                    self.rune(q, 1.25, c * f, t);
                    if k == 34 {
                        self.lily(q, t, SUN)
                    }
                }
                27 => {
                    let at = b + Vec3::Y * (6. * (1. - t * 3.).max(0.));
                    self.gem(at, Vec3::Y, 0.67 * f, 0.58 * f, SUN);
                    self.flare(at, 1.8 * f, BLUSH);
                    if t > 0.29 {
                        self.sparks(b, SUN, 2.9, (t - 0.29) * 1.4, 28)
                    }
                }
                31 => self.looped(b, self.right * f, self.up * f, 0.041, MOON, t * 3., TAU),
                33 => {
                    self.wing(b + Vec3::Y * t, 0.64 * f, SUN, (t * 21.).sin());
                    self.sparks(b, LEAF, 1.21, t, 16)
                }
                35 => {
                    self.vines(q, 1.43, t);
                    self.lily(q, t, vec3(1., 0.07, 0.19))
                }
                38 => self.wing(b, 1.51 * f, SKY, (t * 10.).sin()),
                39 => {
                    let d = (b - a).normalize_or_zero();
                    self.bolt(a, b, t, FOAM, Vec3::ZERO, 0.116);
                    self.arc(
                        a,
                        b + d * 1.21,
                        SKY * (1. - t),
                        0.047 * f,
                        0.,
                        0.49,
                        (t * 31.) as usize,
                    );
                }
                _ => {}
            },
            _ => {}
        }
    }
}
