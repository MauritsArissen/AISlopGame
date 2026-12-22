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
        40..=49 => vec3(1., 0.19, 0.44),
        50..=59 => vec3(0.13, 0.94, 0.77),
        60..=69 => vec3(1., 0.32, 0.05),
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
            46 | 56 | 66 => {
                for j in 0..if k == 46 { 19 } else { 10 } {
                    let dir = radial(j as f32 * 2.4);
                    let at = self.t.point((q + dir * r * (0.2 + hash(j) * 0.7)).xz());
                    if k == 46 {
                        for side in [-1., 1.] {
                            self.gem(
                                at + Vec3::Y * 0.14,
                                Vec3::Y + dir * side,
                                0.31 * f,
                                0.056 * f,
                                SILVER.lerp(c, 0.48),
                            )
                        }
                    } else if k == 56 {
                        let top = at + Vec3::Y * (0.25 + hash(j + 17)) * f + dir * 0.27;
                        self.strip(at, top, f * 0.19, 0.035 * f, c, true);
                        self.flare(top, 0.27 * f, FOAM);
                    } else {
                        let crack = self.t.point((q + dir * r * t).xz());
                        self.strip(
                            q + Vec3::Y * 0.09,
                            crack + Vec3::Y * 0.09,
                            0.07 * f,
                            0.013,
                            c,
                            true,
                        );
                        self.gem(
                            crack + Vec3::Y * f * 0.31,
                            dir * 0.47 + Vec3::Y,
                            f * 0.63,
                            f * 0.19,
                            SUN,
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
                40 | 41 | 49 => {
                    let size = if k == 40 { 0.72 } else { 1.19 };
                    for side in [-1., 1.] {
                        let dir = (self.right * side + self.up) * size;
                        self.looped(
                            b,
                            dir,
                            (self.right * side - self.up) * 0.22,
                            0.065 * f,
                            c.lerp(SILVER, t),
                            t * 4. - 3.,
                            PI,
                        );
                    }
                    if k == 49 {
                        self.bolt(b, a, t, c, Vec3::Y * 0.6, 0.07)
                    }
                }
                42 | 44 | 48 => {
                    for i in 0..9 {
                        let d = radial(i as f32 * 2.4 + t * 4.);
                        let p =
                            q + d * (1.12 - t * 0.67) + Vec3::Y * (0.29 + t * 1.35 + hash(i) * 0.5);
                        self.flare(p, f * 0.78, MOON * 0.31);
                        self.gem(
                            p,
                            d + Vec3::Y,
                            0.31 * f,
                            0.059 * f,
                            if k == 44 { SUN } else { c },
                        );
                    }
                    if k == 48 {
                        self.wing(b, f * 1.16, c, t * 2. - 1.)
                    }
                }
                43 | 62 => {
                    let end = a.lerp(b, (t * 4.).min(1.));
                    self.strip(a, end, 0.032 * f, 0.032 * f, c, true);
                    for i in 1..16 {
                        self.gem(
                            a.lerp(end, (i as f32 + t) / 16.),
                            end - a,
                            0.14 * f,
                            0.05 * f,
                            SILVER,
                        );
                    }
                }
                45 => {
                    for j in 0..5 {
                        let at = b
                            + radial(j as f32 * 1.257 + t * 4.5) * (2.2 - 1.6 * t)
                            + Vec3::Y * (1.1 - t * 1.3);
                        self.wing(at, 0.59 * f, MOON, (t * 22. + j as f32).sin())
                    }
                }
                47 | 50 | 52 | 53 | 57 | 59 => {
                    self.bolt(a, b, t, c, Vec3::Y * if k == 52 { 1.7 } else { 0.42 }, 0.12);
                    if k == 47 {
                        self.sparks(b, LEAF, 1.8, t, 11)
                    } else {
                        for side in [-1., 1.] {
                            self.bolt(
                                a,
                                b,
                                t,
                                FOAM,
                                self.right * side * 0.54 + Vec3::Y * 0.5,
                                0.043,
                            )
                        }
                        if k == 53 || k == 59 {
                            self.ring(q, t * 2.2, 0.09 * f, c, 1.)
                        }
                    }
                }
                51 | 54 | 55 | 58 => {
                    for i in 0..3 {
                        let h = (t + i as f32 / 3.).fract();
                        self.looped(
                            q + Vec3::Y * (h * 1.97 + 0.12),
                            Vec3::X * f,
                            Vec3::Z * f,
                            0.045 * f,
                            c.lerp(FOAM, h),
                            h * 6.,
                            TAU * 0.85,
                        );
                    }
                    self.gem(b, Vec3::Y, 0.24 * f, 0.21 * f, FOAM);
                    if k == 55 {
                        self.ring(q, 7. * t, 0.12 * f, c, 1.)
                    }
                }
                60 | 67 | 69 => {
                    self.sparks(b, c, if k == 69 { 3.8 } else { 2.1 }, t, 23);
                    self.ring(
                        q,
                        t.sqrt() * if k == 69 { 4. } else { 1.6 },
                        0.13 * f,
                        SUN,
                        1.,
                    );
                    if k == 67 {
                        self.flare(b, 1.2 * f, BLUSH)
                    }
                }
                61 | 63 | 64 | 65 | 68 => {
                    self.rune(q, 1.22, c * f, -t);
                    for i in 0..8 {
                        let d = radial(i as f32 * PI * 0.25 + t * 1.72);
                        let at = b + d * (1.25 - 0.42 * t);
                        self.gem(at, Vec3::Y, 0.82 * f, 0.26 * f, SUN.lerp(c, t));
                        self.flare(at, 0.38 * f, c * 0.73);
                    }
                    if matches!(k, 63 | 64 | 65) {
                        self.ring(q, t * 6., 0.13 * f, c, 1.)
                    }
                }
                24 | 28 | 32 | 36 | 46 | 56 | 66 => {
                    self.bolt(a, q + Vec3::Y * 0.25, t, c, Vec3::Y * 0.89, 0.081)
                }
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
