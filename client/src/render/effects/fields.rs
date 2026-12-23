//! Ground that keeps working after the cast. The realm lists every active
//! area in its snapshot, so rejoining never hides where it is safe to stand.
use super::brush::*;
use crate::{
    content::{Ability, Rules},
    net::replication::Field,
};
use glam::{Vec3, Vec3Swizzles, vec2, vec3};
use std::f32::consts::TAU;

impl Brush<'_> {
    pub(super) fn field(&mut self, rules: &Rules, field: &Field, left: f32, own: bool) {
        let Some(spell) = rules.ability(field.kind).filter(|_| left > 0.) else {
            return;
        };
        let at = self.t.point(vec2(field.x, field.z));
        let r = field.radius;
        let age = (field.span - left).max(0.);
        // Swell when it opens, sink when it closes. Others' fields are dimmer.
        let k = rush(age * 2.6) * fade(1. - left * 1.8) * if own { 1. } else { 0.66 };
        let c = spell.tint.light() * k;
        let heart = spell.tint.heart() * k;
        let time = self.time;
        self.ring(at, r, 0.05, c, 1.);
        self.ring(
            at,
            r - 0.1,
            0.05,
            heart,
            (left / field.span.max(0.1)).min(1.),
        );
        let spot = |i: usize, reach: f32| {
            let d = radial(i as f32 * 2.39996) * r * reach * (0.18 + 0.78 * hash(i + 5)).sqrt();
            self.t.point((at + d).xz())
        };
        match spell.form.as_str() {
            "halo" => {
                self.crack(at, r * 0.9, heart, 0.34 * k, 4);
                self.seal(at, r * 0.97, 0, c * 0.2, time * 0.11);
                for i in 0..13 {
                    let p = spot(i, 0.95);
                    let u = (time * 0.8 + hash(i + 40)).fract();
                    let heat = c.lerp(heart, 0.4 * fade(u)) * pulse(u);
                    self.puff(p + Vec3::Y * (0.12 + u * 0.7), 0.32 + 0.2 * u, heat, i);
                }
                self.motes(at, r * 0.9, 1.9, c, time * 0.4, 14);
            }
            "kiln" => {
                self.crack(at, r * 0.98, c, k * (0.8 + 0.2 * (time * 3.).sin()), 9);
                for i in 0..19 {
                    let p = spot(i, 0.93);
                    let u = (time * (0.9 + hash(i) * 0.4) + hash(i + 40)).fract();
                    let heat = c.lerp(heart, 0.6 * fade(u * 1.6)) * pulse(u.sqrt());
                    self.puff(p + Vec3::Y * (0.2 + u * 1.25), 0.4 + 0.42 * u, heat, i);
                    if i % 5 == 0 {
                        let soot = vec3(0.11, 0.075, 0.07);
                        self.smoke(p + Vec3::Y * (1. + u * 1.7), 0.46 * pulse(u) * k, soot, i);
                    }
                    if i % 3 == 0 {
                        let crack = self.t.point((p + radial(i as f32 * 1.7) * 0.9).xz());
                        let up = Vec3::Y * 0.1;
                        self.strip(p + up, crack + up, 0.075, 0.012, heart * 0.8, true);
                    }
                }
                self.motes(at, r * 0.8, 2.6, heart, time * 0.7, 16);
            }
            "starfall" => {
                let sky = at + Vec3::Y * 6.6;
                for i in 0..11 {
                    let d = radial(i as f32 * 2.39996 + time * 0.2) * r * 0.6 * hash(i + 3).sqrt();
                    let night = vec3(0.03, 0.015, 0.07).lerp(c * 0.16, hash(i));
                    self.haze(sky + d, 1.6, night, i, 0.85 * k);
                    self.puff(sky + d * 0.8, 0.7 * k, c * 0.3, i);
                }
                for i in 0..9 {
                    let u = (time * 1.25 + hash(i + 3)).fract();
                    let round = (time * 1.25 + hash(i + 3)) as usize;
                    let end = spot(i + round * 9, 0.93);
                    let start = end + vec3(1.5, 6.4, -0.8);
                    let p = |u: f32| start.lerp(end, u.clamp(0., 1.));
                    let head = u * 1.5;
                    if head < 1. {
                        self.trail(p, head - 0.45, head, 0.085, c);
                        self.flare(p(head), 0.24, heart);
                    } else {
                        let t = (head - 1.) * 2.;
                        self.sparks(end + Vec3::Y * 0.12, c, 0.8, t, 5);
                        self.flare(end + Vec3::Y * 0.2, 0.7 * fade(t), c);
                    }
                }
            }
            "well" => {
                let plane = (Vec3::X * r * 0.9, Vec3::Z * r * 0.9);
                let turn = [time * 2.6, time * 0.52];
                super::forms::dial(self, at + Vec3::Y * 0.16, plane, [c, heart], 0.7 * k, turn);
                self.motes(at, r * 0.85, 1.7, heart, -time * 0.35 + 90., 17);
            }
            "meteor" => {
                // It hangs over the ground until the field runs out.
                let fall = rush(1. - (left * 2.4).min(1.));
                let source = at + vec3(3.4, 11.5, -2.1);
                let p = source.lerp(at + Vec3::Y * 0.5, fall);
                self.crack(at, r * 0.9 * (1. - 0.5 * fade(age)), c, 0.8 * k, 3);
                self.flare(p, 1.9, c);
                self.flare(p, 0.9, heart);
                for i in 0..5 {
                    let back = p + (source - at).normalize() * (0.35 + i as f32 * 0.42);
                    self.puff(back, 0.85 - i as f32 * 0.1, c.lerp(PINK * k, 0.35), i);
                }
            }
            "briarbed" => {
                for i in 0..23 {
                    let p = spot(i, 0.95);
                    let sway = radial(i as f32 * 1.9 + time * 0.3) * 0.18;
                    let tip = p + Vec3::Y * (0.42 + 0.4 * hash(i + 6)) * k + sway;
                    let bark = vec3(0.16, 0.3, 0.12);
                    self.strip(p, tip, 0.085 * k, 0.006, bark, false);
                    let mid = p.lerp(tip, 0.55);
                    let leaf = vec3(0.27, 0.5, 0.16);
                    self.petal(
                        mid,
                        sway * 3. + Vec3::Y * 0.4,
                        (0.24 * k, 0.06),
                        leaf,
                        k,
                        0.8,
                    );
                    if i % 4 == 0 {
                        self.flare(tip, 0.3, c * 0.5)
                    }
                }
            }
            "grove" => {
                for i in 0..13 {
                    let p = spot(i, 0.92);
                    let bloom = if i % 3 == 0 { PINK * k } else { heart };
                    self.blossom(p, 0.3 + 0.24 * hash(i + 8), k, bloom, i as f32 + time * 0.2);
                }
                self.motes(at, r * 0.9, 1.6, heart, time * 0.42, 15);
            }
            "whirl" => {
                self.dust(at, r, 0.4 * k, 6);
                for i in 0..8 {
                    let level = i as f32 / 8.;
                    let reach = r * (0.5 + 0.42 * level);
                    let base = at + Vec3::Y * (0.3 + 1.5 * level);
                    let spin = time * (1.9 - level * 0.6) + i as f32 * 2.1;
                    let (u, v) = (Vec3::X * reach, Vec3::Z * reach);
                    self.slash(base, u, v, 0.09, c * 0.8, spin, 2.2);
                }
                self.motes(at, r * 0.8, 2.2, heart, time * 0.6, 13);
            }
            "arrowrain" => {
                for i in 0..13 {
                    let clock = time * 1.9 + hash(i + 3);
                    let end = spot(i + clock as usize * 13, 0.93);
                    self.falling_arrow(end, clock.fract(), c, heart);
                }
            }
            "mine" => {
                let seed = at + Vec3::Y * (0.62 + 0.1 * (time * 3.).sin());
                for i in 0..5 {
                    let d = radial(i as f32 * TAU / 5. + time * 1.7) * 0.26;
                    self.gem(seed + d, d + Vec3::Y * 0.5, 0.24, 0.07, heart);
                }
                self.flare(seed, 0.85 + 0.12 * (time * 9.).sin(), c * 0.8);
                for i in 0..3 {
                    let end = at + radial(i as f32 * TAU / 3. + time * 0.27) * 1.1;
                    let seed_at = i + (time * 19.) as usize;
                    self.arc(seed, end, c, 0.016, 0.08, 0.25, seed_at)
                }
            }
            "caltrops" => {
                for i in 0..29 {
                    let p = spot(i, 0.95);
                    let turn = radial(i as f32 * 1.7);
                    let glint = (time * 2.1 + i as f32 * 1.3).sin().max(0.).powi(9);
                    self.gem(
                        p + Vec3::Y * 0.09,
                        turn + Vec3::Y * 0.8,
                        0.19,
                        0.05,
                        SILVER.lerp(c, 0.35),
                    );
                    self.flare(p + Vec3::Y * 0.2, 0.34 * glint, heart);
                }
            }
            "smoke" => {
                for i in 0..25 {
                    let d = radial(i as f32 * 2.39996 + time * 0.13);
                    let reach = r * (0.24 + 0.68 * hash(i + 2));
                    let bob = (time * 0.7 + i as f32).sin() * 0.16;
                    let p = self.t.point((at + d * reach).xz());
                    let p = p + Vec3::Y * (0.5 + 1.1 * hash(i + 12) + bob);
                    let dark = vec3(0.13, 0.1, 0.19).lerp(vec3(0.27, 0.22, 0.36), hash(i));
                    self.smoke(p, (0.95 + 0.5 * hash(i + 31)) * k, dark, i);
                }
                self.motes(at, r * 0.8, 1.7, c, time * 0.3, 9);
            }
            _ => {
                self.seal(at, r * 0.97, spell.c, c * 0.5, time * 0.12);
            }
        }
    }
    /// One beat of a lasting area.
    pub(super) fn eruption(&mut self, spell: &Ability, q: Vec3, r: f32, t: f32) {
        let f = pulse(t);
        let c = spell.tint.light();
        let heart = spell.tint.heart();
        self.shock(q, r * rush(t * 1.3), c * fade(t * 1.4) * 0.72);
        match spell.form.as_str() {
            "halo" => {
                for i in 0..12 {
                    let d = radial(i as f32 * TAU / 12. + 0.2);
                    let p = self.t.point((q + d * r * 0.86).xz());
                    self.pillar(p, 1.5 * f, 0.17 * f, c * f);
                }
            }
            "kiln" => {
                for i in 0..9 {
                    let d = radial(i as f32 * 2.39996) * r * (0.25 + 0.6 * hash(i));
                    let p = self.t.point((q + d).xz());
                    let rise = Vec3::Y * (0.3 + 1.4 * rush(t));
                    self.puff(p + rise, 0.9 * f, c.lerp(heart, fade(t * 2.)), i + 7);
                    self.pillar(p, 2.3 * f, 0.26 * f, c * fade(t));
                }
            }
            "starfall" => {
                self.sparks(q + Vec3::Y * 0.4, c, r * 0.6, t, 19);
                self.flare(q + Vec3::Y * 0.5, 2.3 * fade(t * 2.), c * 0.7);
            }
            "briarbed" => {
                for i in 0..15 {
                    let d = radial(i as f32 * 2.39996) * r * (0.2 + 0.72 * hash(i + 4));
                    let p = self.t.point((q + d).xz());
                    let tip = p + Vec3::Y * (0.8 + 0.7 * hash(i)) * f + d * 0.05;
                    self.strip(p, tip, 0.12 * f, 0.004, vec3(0.2, 0.41, 0.14), false);
                    self.strip(p, tip, 0.045 * f, 0.004, c * f, true);
                }
            }
            "mine" => {
                self.burst(q + Vec3::Y * 0.7, q, 2.1, c, heart, t);
                self.storm(q + Vec3::Y * 0.22, t);
                for i in 0..9 {
                    let d = radial(i as f32 * TAU / 9.) * r;
                    let end = self.t.point((q + d).xz()) + Vec3::Y * 0.2;
                    let flicker = i * 11 + (t * 29.) as usize;
                    let from = q + Vec3::Y * 0.9;
                    self.arc(from, end, c * f, 0.045 * f, 0.47, 0.7, flicker);
                }
                for i in 0..13 {
                    let d = radial(i as f32 * 2.39996) + Vec3::Y * (0.4 + hash(i));
                    let p = q + d * (0.4 + 3.1 * rush(t)) - Vec3::Y * t * t * 2.;
                    self.plume(p, d, (0.42 * fade(t), 0.06), heart, fade(t), 1.);
                }
            }
            "arrowrain" => {
                for i in 0..7 {
                    let d = radial(i as f32 * 2.39996 + 1.) * r * (0.2 + 0.7 * hash(i + 9));
                    let p = self.t.point((q + d).xz());
                    self.sparks(p, c, 0.8, t * 1.5, 5);
                }
            }
            _ => self.motes(q, r * 0.85, 1.5, heart * f, t * 1.4, 12),
        }
    }
    pub(super) fn falling_arrow(&mut self, end: Vec3, u: f32, c: Vec3, heart: Vec3) {
        let slope = vec3(-0.8, 6.8, 0.5);
        let head = u * 1.9;
        if head < 1. {
            let at = end + slope * (1. - head);
            self.strip(
                at + slope * 0.13,
                at,
                0.013,
                0.01,
                vec3(0.5, 0.3, 0.16),
                false,
            );
            self.gem(at, -slope, 0.12, 0.04, heart);
            self.trail(|s| end + slope * (1.35 - s), head, head + 0.34, 0.05, c);
        } else {
            let sink = fade((head - 1.) * 1.15);
            self.strip(
                end + slope * 0.13,
                end,
                0.014 * sink,
                0.01 * sink,
                vec3(0.5, 0.3, 0.16),
                false,
            );
            self.sparks(end, c, 0.7, (head - 1.) * 1.8, 5);
        }
    }
    /// A small open flower on a stem.
    pub(super) fn blossom(&mut self, p: Vec3, h: f32, k: f32, c: Vec3, turn: f32) {
        let tip = p + Vec3::Y * h * k + radial(turn) * 0.06;
        self.strip(p, tip, 0.017, 0.011, vec3(0.2, 0.45, 0.16), false);
        for i in 0..5 {
            let petal = radial(i as f32 * TAU / 5. + turn) + Vec3::Y * 0.52;
            self.petal(tip, petal, (0.2 * k, 0.07 * k), c, k, 0.8);
        }
        self.flare(tip, 0.26 * k, c * 0.5);
    }
}
