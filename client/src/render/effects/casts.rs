use super::brush::*;
use crate::{
    game::Effect,
    net::replication::{n, s},
};
use glam::{Vec3, vec2, vec3};
use std::f32::consts::{PI, TAU};
fn pulse(x: f32) -> f32 {
    (x.clamp(0., 1.) * PI).sin().max(0.)
}
fn fade(x: f32) -> f32 {
    (1. - x).clamp(0., 1.)
}
impl Brush<'_> {
    pub(super) fn lily(&mut self, at: Vec3, t: f32, color: Vec3) {
        let k = pulse((t * 1.1).sqrt());
        for i in 0..10 {
            let angle = i as f32 * TAU / 10. + t;
            let d = radial(angle);
            let pos = at + Vec3::Y * (0.39 + t * 0.26);
            let rise = Vec3::Y * (0.34 + (i % 2) as f32 * 0.31);
            let middle = pos + (d * 0.44 + rise * 0.22) * k;
            let end = pos + (d * 0.69 + rise) * k;
            let c = if i % 2 == 0 {
                color
            } else {
                color.lerp(FOAM, 0.44)
            };
            self.strip(pos, middle, 0.015 * k, 0.14 * k, c, false);
            self.strip(middle, end, 0.14 * k, 0.006 * k, c, false);
            self.flare(end, 0.2 * k, c * 0.44);
        }
        self.flare(at + Vec3::Y * 0.65, k * 1.22, color * 0.76);
    }
    pub(super) fn vines(&mut self, origin: Vec3, r: f32, t: f32) {
        let k = pulse(t);
        for i in 0..8 {
            let angle = i as f32 * TAU / 8.;
            let root = origin + radial(angle) * r * (0.37 + hash(13 + i) * 0.51);
            let mut last = root;
            for j in 1..=13 {
                let f = j as f32 / 13.;
                let axis = angle + f * PI * 1.5;
                let end = root + (radial(axis) * 0.47 + Vec3::Y * f * (1.15 + hash(59 + i))) * k;
                self.strip(
                    last,
                    end,
                    (1.05 - f) * 0.082 * k,
                    (1.02 - f) * 0.082 * k,
                    vec3(0.15, 0.372, 0.11),
                    false,
                );
                self.strip(last, end, 0.014 * k, 0.007 * k, LEAF * 0.61, true);
                if j % 3 == 0 {
                    self.gem(
                        end,
                        radial(axis) + Vec3::Y * 0.43,
                        0.18 * k,
                        0.054 * k,
                        LEAF.lerp(SUN, 0.24),
                    )
                }
                last = end
            }
        }
    }
    pub(super) fn storm(&mut self, b: Vec3, t: f32) {
        if t > 0.43 {
            return;
        }
        let k = fade(t / 0.43);
        let u = (t * 28.).round() as usize;
        self.arc(
            b + vec3(-0.88, 12., 0.4),
            b,
            SKY * (k + 0.12),
            0.102 * k,
            0.,
            1.26,
            u,
        );
        self.flare(b, 1.3 * k, SKY * k);
        self.sparks(b, SILVER, 1.48, t * 2., 16)
    }
    pub(super) fn bolt(&mut self, a: Vec3, b: Vec3, t: f32, color: Vec3, dir: Vec3, thick: f32) {
        let k = (t / 0.235).min(1.);
        let pos = a.lerp(b, k) + dir * pulse(k);
        if k < 1. {
            let tail = (k - 0.42).max(0.);
            let start = a.lerp(b, tail) + dir * pulse(tail);
            self.strip(start, pos, 0.001, thick, color * 0.71, true);
            self.gem(pos, (b - a).normalize_or_zero(), 0.24, thick * 1.72, color);
            self.flare(pos, thick * 7., color * 0.81);
        } else {
            self.sparks(b, color, 1.34, (t - 0.235) * 1.62, 13);
            self.flare(b, 0.99 * fade((t - 0.235) * 3.), color * 0.59)
        }
    }
    fn charge(&mut self, at: Vec3, k: usize, u: f32) {
        let color = match k {
            0..=4 | 20 => SUN,
            5..=9 | 21 => MOON,
            10..=14 | 22 => LEAF,
            15..=19 | 23 => SKY,
            _ => super::arts::tint(k),
        };
        let draw = crate::actors::combat::shot(k);
        let radius = if draw { 0.146 } else { 0.337 };
        let heat = u * u;
        self.flare(at, radius * (0.39 + heat), color * heat);
        for i in 0..3 {
            let angle = i as f32 * TAU / 3. + 2.97 * u;
            let r = radius * (1. - 0.79 * u);
            let d = self.right * angle.cos() + self.up * angle.sin();
            self.gem(at + r * d, d, 0.053 * pulse(u), 0.018 * pulse(u), color);
            if !draw {
                self.looped(
                    at,
                    self.right * r,
                    self.up * r,
                    0.013 * pulse(u),
                    color * u,
                    angle - 0.94,
                    0.94,
                );
            }
        }
    }
    fn arrow(&mut self, a: Vec3, b: Vec3, t: f32) {
        let u = t / 0.235;
        if u >= 1. {
            return;
        }
        let height = (b - a).length().min(9.) * 0.024;
        let head = a.lerp(b, u) + Vec3::Y * height * pulse(u);
        let tangent = (b - a + Vec3::Y * height * PI * (u * PI).cos()).normalize_or_zero();
        let tail = head - tangent * 0.924;
        self.strip(tail, head, 0.012, 0.009, vec3(0.47, 0.264, 0.137), false);
        self.strip(tail, tail + tangent * 0.167, 0.038, 0.012, SILVER, false);
        self.gem(head, tangent, 0.111, 0.039, FOAM);
        self.ray(tail, head, 0.022, SKY * 0.6);
        self.flare(head, 0.219, SKY * 0.74);
    }
    pub fn event(&mut self, fx: &Effect) {
        let delay = fx.delay;
        let t = fx.age - delay;
        let m = &fx.data;
        let k = n(&m["k"]) as usize;
        let p = self.t.point(fx.from) + Vec3::Y * n(&m["sourceLift"]);
        let q = fx.end(self.t);
        let a = fx.start(self.t);
        if t < 0. {
            if s(&m["type"]) == "cast" {
                self.charge(a, k, fx.age / delay);
            }
            return;
        }
        let b = q + Vec3::Y * 1.03;
        if s(&m["type"]) == "cast" && m["spec"] == 1 && matches!(k, 1 | 6 | 11 | 16 | 41 | 51 | 61)
        {
            self.path_cast(k, a, p, q, t, (n(&m["rank"]) as usize).clamp(1, 4));
            return;
        }
        if s(&m["type"]) == "cast" && crate::actors::combat::shot(k) {
            let h = match k {
                17 | 19 | 36 => 0.25,
                37 | 39 => 1.18,
                _ => 1.03,
            };
            self.arrow(a, q + Vec3::Y * h, t);
        }
        let elapsed = fade(t);
        if (24..70).contains(&k) {
            self.art(fx, k, a, q);
            return;
        }
        match s(&m["type"]) {
            "cast" if t <= 1. => match k {
                0 => {
                    let d = (b - a).normalize_or_zero();
                    let s = a.lerp(b, (t * 4.8).min(1.));
                    if t < 0.24 {
                        self.ray(s - d * 1.91, s, 0.06, SUN);
                        self.gem(s, d, 0.37, 0.145, SUN);
                        self.flare(s, 0.74, SUN * 0.59)
                    }
                    if t >= 0.18 {
                        self.sparks(b, SUN, 1.61, (t - 0.18) * 1.66, 17)
                    }
                }
                1 | 20 => {
                    if k == 20 {
                        self.arc(a, b, SUN, 0.075 * elapsed, 1., 0.01, 2)
                    }
                    let center = b - self.forward * 0.53;
                    for j in 0..4 {
                        let f = j as f32 * PI * 0.5;
                        self.looped(
                            center,
                            self.right * 0.83,
                            self.up * 0.91,
                            elapsed * 0.032,
                            SUN * elapsed,
                            f + t,
                            1.41,
                        );
                    }
                    self.gem(center, self.up, 0.47 * elapsed, 0.247 * elapsed, SUN);
                    self.sparks(center, SUN, 1.21, t, 13)
                }
                2 => {
                    let d = (b - a).normalize_or_zero();
                    let size = (a.distance(b) / 0.31).clamp(3., 43.) as usize;
                    let amount = (t * 5.7).min(1.) * fade((t - 0.29) * 3.1);
                    if amount < 0.003 {
                        return;
                    }
                    for i in 0..size {
                        let f = (i as f32 + 0.41) / size as f32 * amount;
                        let mid = a.lerp(b, f) - Vec3::Y * pulse(f) * 0.26;
                        let aux = if i % 2 == 0 { self.up } else { self.right };
                        self.looped(mid, d * 0.213, aux * 0.107, 0.028, SUN * 0.89, 0., TAU)
                    }
                    self.sparks(a.lerp(b, amount), SUN, 1., t, 11)
                }
                3 | 4 => {
                    let count = if k == 3 { 3 } else { 1 };
                    for i in 0..count {
                        let cycle = t - i as f32 * 0.17;
                        if cycle > 0. {
                            self.ring(
                                p,
                                0.72 + cycle.sqrt() * 6.4,
                                0.171 * fade(cycle),
                                SUN.lerp(BLUSH, cycle),
                                1.,
                            )
                        }
                    }
                    if k == 4 {
                        self.wing(a, 1.41 * pulse(t).sqrt(), SUN, (t * 7.).sin())
                    }
                    self.sparks(a, SUN, 2.4, t, 26);
                }
                5 => self.bolt(a, b, t, MOON, self.up * 0.48, 0.08),
                6 => {
                    for i in 0..17 {
                        let d = radial(i as f32 * 2.4) + Vec3::Y * (hash(i + 44) * 1.38 - 0.52);
                        let dist = 2.1 * t.sqrt() * (0.45 + hash(i));
                        let at = b + d * dist - Vec3::Y * 0.45 * t * t;
                        let c = if i % 3 == 0 { SILVER } else { MOON };
                        self.gem(at, d, (0.32 + 0.23 * hash(i)) * elapsed, 0.129 * elapsed, c);
                        self.strip(b, at, 0.002, 0.03 * elapsed, c * elapsed * 0.63, true);
                        self.flare(at, 0.43 * elapsed, c * elapsed * 0.82)
                    }
                    self.ring(q, 0.24 + t * 3.4, 0.12 * elapsed, SILVER * elapsed, 1.);
                }
                7 | 9 | 21 => {
                    let center = if k == 7 { a } else { b };
                    if m["rewind"] == true {
                        self.arc(a, b, MOON * elapsed, 0.091, 1.4, 0.064, 1)
                    }
                    let radius = 1.28 * pulse(t).sqrt();
                    for i in 0..12 {
                        let phi = (i as f32) * TAU / 12. - t * 1.7;
                        let d = self.up * phi.sin() + self.right * phi.cos();
                        self.strip(
                            center + d * radius * 0.78,
                            center + d * radius,
                            0.02,
                            0.036,
                            SILVER * elapsed,
                            true,
                        );
                    }
                    self.looped(
                        center,
                        self.right * radius,
                        self.up * radius,
                        0.024,
                        MOON * elapsed,
                        0.,
                        TAU,
                    );
                    self.ray(
                        center,
                        center
                            + (self.up * (t * 16.).cos() + self.right * (t * 16.).sin())
                                * radius
                                * 0.75,
                        0.023,
                        MOON * elapsed,
                    );
                    self.sparks(center, SILVER, 1.87, t, 16)
                }
                8 => {
                    let extent = pulse(t).sqrt();
                    self.flare(b, 1.33 * extent, MOON * 0.4);
                    for i in 0..5 {
                        let mut last = b;
                        for j in 1..=15 {
                            let f = j as f32 / 15.;
                            let dir = radial(i as f32 * TAU / 5. - t * 5.3 + 2.9 * f);
                            let to = b + (dir * f * 4.71 + Vec3::Y * f * 0.51) * extent;
                            self.strip(
                                last,
                                to,
                                0.101 * (1. - f) * extent,
                                0.061 * (1. - f) * extent,
                                MOON.lerp(SILVER, 1. - f),
                                true,
                            );
                            last = to
                        }
                    }
                    self.gem(
                        b,
                        self.up,
                        0.63 * extent,
                        0.39 * extent,
                        vec3(0.19, 0.07, 0.38),
                    );
                }
                10 => {
                    let mut prior = a;
                    let end = (t * 5.8).min(1.);
                    for j in 1..=24 {
                        let k = j as f32 / 24. * end;
                        let ang = k * 14. + t * 9.;
                        let to = a.lerp(b, k)
                            + (self.up * ang.sin() + self.right * ang.cos()) * 0.32 * pulse(k);
                        self.strip(
                            prior,
                            to,
                            0.041 * elapsed,
                            0.042 * elapsed,
                            LEAF * elapsed,
                            true,
                        );
                        if j % 3 == 0 {
                            self.gem(
                                to,
                                self.up * ang.cos() + self.right * ang.sin(),
                                0.17 * elapsed,
                                0.052 * elapsed,
                                LEAF,
                            )
                        }
                        prior = to
                    }
                    self.sparks(b, LEAF, 1.48, t, 12);
                }
                11 | 22 => {
                    self.lily(q, t, if k == 22 { LEAF } else { PINK });
                    self.sparks(b, LEAF, 1.4, t, 17)
                }
                12 => {
                    self.rune(p, 1.49 * elapsed, LEAF, t * 1.8);
                    self.sparks(a, LEAF, 1.8, t, 23)
                }
                13 => self.vines(q, 4.6, t),
                14 => {
                    self.ring(p, 8. * t.sqrt(), 0.14 * elapsed, LEAF * elapsed, 1.);
                    self.lily(p, t, PINK);
                }
                15 if t >= 0.235 => {
                    self.sparks(b, SKY, 1.34, (t - 0.235) * 1.62, 13);
                    self.flare(b, 0.84 * fade((t - 0.235) * 3.), SKY * 0.54)
                }
                16 if t >= 0.235 => {
                    let t = t - 0.235;
                    self.arc(
                        a,
                        b,
                        SKY * elapsed,
                        0.059 * fade(t * 1.75),
                        0.31,
                        0.67,
                        (t * 17.) as usize,
                    );
                    self.sparks(b, SKY, 1.73, t, 22)
                }
                17 | 19 if t >= 0.235 => {
                    let t = t - 0.235;
                    let r = if k == 17 { 3.91 } else { 6.92 };
                    self.rune(q, r * pulse(t).sqrt(), SKY, t);
                    if k == 19 {
                        self.storm(b, t)
                    }
                }
                18 | 23 => {
                    let at = if k == 18 {
                        a + Vec3::Y * t
                    } else {
                        a.lerp(b, (t * 1.39).min(1.)) + Vec3::Y * pulse(t) * 3.5
                    };
                    self.wing(at, 1.09 * pulse(t).sqrt(), SKY, (t * 17.).sin());
                    self.sparks(at, SILVER, 1.13, t, 13)
                }
                _ => {}
            },
            "echo" => self.bolt(a, b, (t - 0.17).max(0.), SILVER, self.right * 0.71, 0.059),
            "dive" if t < 0.61 => {
                let at = b + vec3(0.69, 3.8, 0.47) * fade(t * 3.);
                self.wing(at, 0.69 * fade(t * 1.64), SKY, (t * 21.).sin());
                self.sparks(b, SKY, 1.16, t * 1.9, 12);
            }
            "arc" if t < 0.37 => self.arc(
                a,
                b,
                SKY,
                0.05 * fade(t * 2.7),
                0.46,
                0.72,
                (t * 23.) as usize,
            ),
            "storm" => self.storm(b, t),
            "heal" if t < 0.7 => self.sparks(b, LEAF, 1.14, t * 1.46, 11),
            "aura" if t < 0.6 => {
                self.ring(q, 0.39 + t * 1.21, 0.067 * elapsed, SILVER * elapsed, 1.)
            }
            "bloom" if t < 0.9 => {
                let c = if n(&m["kind"]) == 4. { SUN } else { PINK };
                for i in 0..20 {
                    let at = b
                        + radial(i as f32 * 2.4) * hash(i) * 6.
                        + Vec3::Y * (hash(i + 4) + 2.4 - t * 3.);
                    self.gem(
                        at,
                        radial(t * 6. + i as f32),
                        0.113 * elapsed,
                        0.056 * elapsed,
                        c,
                    );
                }
            }
            "home" if t < 1.4 => self.rune(q, 1.25, SKY * fade(t * 0.71), t),
            "death" if t < 1. => self.sparks(b, SUN, 1.07, t, 14),
            "fang" if t < 0.3 => self.sparks(b, LEAF, 0.79, t * 3.3, 6),
            "slam" if t < 0.62 => {
                let radius = n(&m["radius"]);
                if let Some(v) = m["fan"].as_array().filter(|v| v.len() == 2) {
                    self.sweep(
                        vec2(q.x, q.z),
                        vec2(n(&v[0]), n(&v[1])),
                        radius,
                        BLUSH * elapsed,
                        (t * 1.6).sqrt(),
                        false,
                    );
                } else if let Some(axis) = m["axis"].as_array().filter(|v| v.len() == 2) {
                    self.rupture(
                        vec2(q.x, q.z),
                        vec2(n(&axis[0]), n(&axis[1])),
                        radius,
                        t * 1.61,
                    );
                } else {
                    let inner = n(&m["inner"]);
                    let wave = inner + (radius - inner) * (t * 1.6).sqrt();
                    if inner > 0. {
                        for i in 0..22 {
                            let d = radial(i as f32 * TAU / 22.);
                            let pos = q + d * wave;
                            let at = self.t.point(vec2(pos.x, pos.z)) + Vec3::Y * 0.18;
                            self.gem(at, Vec3::Y, elapsed * 0.73, elapsed * 0.098, BLUSH);
                            self.flare(at, 0.97, BLUSH * elapsed * 0.75)
                        }
                    } else {
                        self.sparks(q, BLUSH, radius, t * 1.61, 21);
                    }
                    self.ring(q, wave, elapsed * 0.13, BLUSH * elapsed, 1.);
                }
            }
            "hurt" | "hit" if t < 0.41 => self.sparks(
                b,
                if m["crit"] == true { SUN } else { BLUSH },
                0.81,
                t * 2.43,
                6,
            ),
            _ => {}
        }
    }
}
