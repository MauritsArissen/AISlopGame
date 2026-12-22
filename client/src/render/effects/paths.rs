//! Alternate lessons keep their parent weapon wind-up but need a readable
//! arrival. A healer shot should look friendly before it reaches its patient.
use super::brush::*;
use glam::{Vec3, vec3};
use std::f32::consts::{PI, TAU};

impl Brush<'_> {
    pub(super) fn path_cast(
        &mut self,
        k: usize,
        source: Vec3,
        feet: Vec3,
        dest: Vec3,
        t: f32,
        rank: usize,
    ) {
        if !(0.0..1.0).contains(&t) {
            return;
        }
        let f = (PI * t).sin();
        let size = f.sqrt();
        let fade = 1. - t;
        let y = Vec3::Y;
        let q = dest + y * 1.03;
        let (right, up) = (self.right, self.up);
        match k {
            1 => {
                // Facets unfold about a shared rim on the off hand.
                let at = q - self.forward * 0.52;
                let axis = |a: f32| right * a.sin() + up * a.cos();
                let radius = size * (0.66 + 0.12 * t);
                for i in 0..12 {
                    let a = i as f32 * TAU / 12. + t;
                    let d = axis(a);
                    let tip = at + d * radius * (if i % 2 == 0 { 1.36 } else { 1. });
                    let u = at + axis(a - 0.16) * radius * 0.7;
                    let v = at + axis(a + 0.16) * radius * 0.7;
                    self.strip(u, tip, 0.07 * f, 0.002, SUN * 0.91, false);
                    self.strip(v, tip, 0.05 * f, 0.003, BLUSH * 0.75, true);
                    self.ray(at + d * radius * 0.48, tip, 0.014 * size, SUN * fade);
                }
                self.looped(
                    at,
                    self.right * radius,
                    self.up * radius,
                    0.024 * size,
                    SUN * f,
                    0.,
                    TAU,
                );
                self.flare(at, 1.3 * f, SUN * 0.62);
            }
            6 => {
                // Clock hands unwind into the patient. The stars travel in
                // the opposite direction to the expanding Prism Break.
                let center = q - self.forward * 0.26;
                let radius = 1.28 * (1. - t * t);
                let dial = |a: f32| right * a.sin() + up * a.cos();
                for i in 0..12 {
                    let angle = i as f32 * TAU / 12. - t * 1.5;
                    let dir = dial(angle);
                    let c = if i % 3 == 0 { FOAM } else { MOON };
                    self.gem(center + dir * radius, dir, size * 0.12, size * 0.054, c);
                    if i % 3 == 0 {
                        self.looped(
                            center,
                            self.right * radius,
                            self.up * radius,
                            0.028 * size,
                            MOON * f,
                            angle + 0.17,
                            1.19,
                        );
                    }
                }
                for rate in [-9.7, -2.35] {
                    self.ray(
                        center,
                        center + dial(t * rate) * radius * 0.85,
                        0.024 * f,
                        SILVER * f,
                    )
                }
                self.bolt(source, q, t, MOON, self.up * 0.91, 0.036);
                self.flare(center, 1.46 * t * f, SILVER * 0.87);
            }
            11 => {
                self.bolt(source, q, t, LEAF, self.right * 0.41, 0.044);
                for i in 0..3 {
                    let mut a = dest;
                    for j in 1..=24 {
                        let s = j as f32 / 24.;
                        let h = (t * 2.7).min(1.) * s;
                        let d = radial(i as f32 * TAU / 3. + h * 6.4 - t);
                        let b = dest + d * (0.54 + 0.14 * (s * 9.).sin()) * size + y * (h * 1.88);
                        let c = LEAF.lerp(PINK, h * h);
                        self.strip(a, b, 0.06 * f, 0.052 * f, c * 0.62, false);
                        if j % 4 == 0 {
                            self.gem(b, d + y * 0.71, 0.2 * f, 0.057 * f, PINK)
                        }
                        self.strip(a, b, 0.03 * f, 0.021 * f, c * f, true);
                        a = b
                    }
                    self.flare(a, 0.46 * size, PINK * f)
                }
            }
            16 => {
                // A ceramic kite with two fluttering silk tails. The arc
                // stays legible when casting at zero range on the wearer.
                let travel = (t * 1.32).min(1.);
                let h = 1.51 + (q - source).length().min(12.) * 0.08;
                let flight = |s: f32| source.lerp(q, s) + y * (h * (PI * s).sin() + 0.26 * s);
                let at = flight(travel);
                let tint = SKY.lerp(LEAF, 0.42);
                let span = 0.61 * size;
                let theta = t * 25.;
                self.wing(at, span, tint, theta.sin() * 0.8);
                self.gem(at, self.up, span * 0.44, span * 0.23, FOAM);
                self.flare(at, 0.61 * size, tint * 0.78);
                for side in [-1., 1.] {
                    let mut prev = at;
                    for j in 1..=13 {
                        let u = j as f32 / 13.;
                        let a = flight((travel - u * 0.30).max(0.))
                            + self.right
                                * (side * span * u * (0.77 + 0.29 * (theta - 8. * u).sin()))
                            - y * u * span * (0.5 + 0.47 * u);
                        self.strip(
                            prev,
                            a,
                            0.043 * size,
                            0.038 * size,
                            if side > 0. { tint } else { FOAM },
                            false,
                        );
                        self.strip(prev, a, 0.024 * size, 0.018 * size, tint * size, true);
                        prev = a;
                    }
                }
                if travel >= 0.87 {
                    self.lily(dest, (t - 0.65) * 2.65, tint)
                }
            }
            41 => {
                let at = feet + y * 1.14 - self.forward * 0.56;
                for side in [-1., 1.] {
                    let dx = self.right * side;
                    let axis = dx * (0.78 - t * 0.48) + self.up * 0.77;
                    let across = (dx * 0.64 - self.up * 0.43) * size;
                    let pommel = at - axis * size * 0.5;
                    let tip = at + axis * size * 0.89;
                    self.strip(pommel, tip, 0.076 * size, 0.002, SILVER, false);
                    self.ray(pommel, tip, 0.026 * f, PINK * f);
                    self.ray(
                        pommel - across * 0.23,
                        pommel + across * 0.23,
                        0.031 * f,
                        PINK,
                    );
                    self.looped(
                        at,
                        dx * size * 0.77,
                        self.up * size * 0.86,
                        0.026 * f,
                        PINK * f,
                        -1.34,
                        2.7,
                    );
                }
                self.sparks(at, SILVER, 1.22, t, 14)
            }
            51 => {
                let axis = Vec3::new(q.x - source.x, 0., q.z - source.z).normalize_or_zero();
                let across = axis.cross(y);
                let forward = (t * 1.72).min(1.);
                let toe = source.lerp(q, forward) - y * 0.88;
                let teal = vec3(0.06, 0.82, 0.78);
                let mut last = None::<[Vec3; 5]>;
                for i in 0..=32 {
                    let s = (i as f32 - 16.) / 16.;
                    let crest = (1. - s * s).sqrt();
                    let pos = toe + across * s * (0.42 + 1.66 * forward) - axis * (0.38 * s * s);
                    let top = pos
                        + y * size
                            * (0.22
                                + crest
                                    * (1.36 + 0.12 * (9. * s + t * 7.).sin() + 0.045 * hash(i)));
                    let back = top.lerp(pos, 0.44) - axis * 0.49;
                    let curl = top + axis * (0.16 + 0.08 * crest) - y * 0.043;
                    let lip = curl + axis * 0.15 - y * size * (0.14 + 0.087 * hash(42 + i));
                    let strip = [pos, back, top, curl, lip];
                    if let Some(prev) = last {
                        for j in 0..4 {
                            let color = [SKY * 0.37, teal * 0.69, FOAM * 0.78, SKY * 0.84][j]
                                * (0.85 + 0.15 * hash(i / 3));
                            let corners = [prev[j], strip[j], strip[j + 1], prev[j + 1]];
                            self.solid.quad(corners, color.to_array(), -21.);
                        }
                        self.ray(prev[3], curl, 0.037 * size, FOAM * f);
                        if i % 2 == 0 {
                            let drop = curl + y * size * hash(i + 55) * 0.4 + axis * 0.18;
                            self.gem(drop, axis + y * 0.6, 0.069 * f, 0.032 * f, FOAM);
                            self.flare(lip, 0.25 * size, FOAM * f);
                        }
                    }
                    last = Some(strip);
                }
                if forward == 1. {
                    self.ring(dest, (t - 0.57) * 11., 0.17 * fade, teal * fade, 1.)
                }
            }
            61 => {
                let radius = t.sqrt() * 5.91;
                self.ring(feet, radius, 0.26 * fade, BLUSH * fade, 1.);
                for i in 0..(8 + rank) {
                    let d = radial(TAU * (i as f32 + 0.22) / (8 + rank) as f32);
                    let mut at = feet + y * 0.16;
                    for j in 1..=6 {
                        let h = j as f32 / 6.;
                        let pt =
                            feet + d * radius * h + d.cross(y) * (hash(53 * i + j) - 0.5) * 0.46;
                        let pt = self.t.point(glam::vec2(pt.x, pt.z)) + y * 0.16;
                        self.ray(at, pt, 0.061 * f, SUN.lerp(BLUSH, h) * fade);
                        if j == 5 {
                            self.gem(
                                pt + y * f * 0.28,
                                d * 0.27 + y,
                                0.65 * f,
                                0.12 * f,
                                vec3(0.23, 0.12, 0.16),
                            );
                            self.flare(pt, 1.19 * f, BLUSH * fade);
                        }
                        at = pt
                    }
                }
                self.sparks(feet + y * 0.21, SUN, 3.8, t, 31);
            }
            _ => {}
        }
    }
}
