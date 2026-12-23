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
        if let Some([u, v, length, width]) = field.line {
            self.seam(at, vec3(u, 0., v), (length, width), [c, heart], k);
            return;
        }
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
            "mine" => self.jaws(at, r.min(1.5), 0., heart, k),
            "vial" => {
                // What was in the flask is still eating the ground.
                self.crack(at, r * 0.9, c, 0.7 * k, 6);
                for i in 0..17 {
                    let p = spot(i, 0.9);
                    let u = (time * (0.6 + 0.5 * hash(i)) + hash(i + 40)).fract();
                    let size = 0.1 + 0.16 * hash(i + 8);
                    // Bubbles swell, stand for a moment and pop.
                    if u < 0.8 {
                        let grown = size * (u / 0.8).sqrt() * k;
                        self.shell(p + Vec3::Y * grown, grown, grown, c, 1.2, i);
                    } else {
                        self.sparks(p + Vec3::Y * size, c, size * 3., (u - 0.8) * 5., 4);
                    }
                    if i % 3 == 0 {
                        self.puff(p + Vec3::Y * (0.3 + u), 0.5 * pulse(u), c * 0.35, i);
                    }
                }
            }
            "standard" => self.banner(at, c, heart, k),
            "bar" => {
                // A keg, and a ring of bottles that wait to be picked up.
                let oak = vec3(0.36, 0.21, 0.11);
                let top = at + Vec3::Y * 0.85 * k;
                self.strip(at, top, 0.34 * k, 0.34 * k, oak, false);
                for i in 0..3 {
                    let hoop = at + Vec3::Y * (0.14 + 0.29 * i as f32) * k - self.forward * 0.02;
                    let half = self.right * 0.36 * k;
                    self.strip(hoop - half, hoop + half, 0.03, 0.03, SUN * 0.55, false);
                }
                let brews = [vec3(1., 0.36, 0.1), SKY, vec3(0.6, 0.6, 0.7), LEAF, PINK, SUN];
                for (i, brew) in brews.into_iter().enumerate() {
                    let turn = radial(i as f32 * TAU / 6. + time * 0.35);
                    let bob = Vec3::Y * (0.75 + 0.08 * (time * 2. + i as f32).sin());
                    let p = at + turn * r.min(2.2) * 0.62 + bob;
                    self.petal(p, Vec3::Y, (0.34 * k, 0.1), brew * 0.8, k, 1.8);
                    self.petal(p + Vec3::Y * 0.26, Vec3::Y, (0.13 * k, 0.03), oak * 1.5, k, 1.);
                    self.flare(p + Vec3::Y * 0.12, 0.42, brew * 0.5 * k);
                }
                self.motes(at, r * 0.6, 1.5, heart, time * 0.3, 8);
            }
            "nest" => {
                for i in 0..34 {
                    // Woven twigs, each lying over the last one.
                    let a = i as f32 * TAU / 34.;
                    let row = (i % 3) as f32;
                    let from = at + radial(a) * (r * 0.86 + 0.09 * row) + Vec3::Y * (0.1 + 0.13 * row);
                    let to = at + radial(a + 0.34) * (r * 0.93 - 0.07 * row) + Vec3::Y * (0.2 + 0.1 * row);
                    let twig = vec3(0.33, 0.23, 0.13) * (0.75 + 0.5 * hash(i));
                    self.strip(from, to, 0.045 * k, 0.012 * k, twig, false);
                    if i % 4 == 0 {
                        self.petal(to, radial(a + 1.2) + Vec3::Y * 0.6, (0.24, 0.07), LEAF * 0.5, k, 0.8);
                    }
                }
                self.motes(at, r * 0.7, 1.7, c, time * 0.25, 7);
            }
            "horizon" => {
                // A door with somewhere else behind it.
                let mid = at + Vec3::Y * 1.35;
                let (x, y) = (self.right * 0.82 * k, self.up * 1.28 * k);
                self.haze(mid, 1.5 * k, vec3(0.05, 0.09, 0.17), 3, 0.9 * k);
                self.haze(mid + self.up * 0.5, 1.1 * k, vec3(0.05, 0.09, 0.17), 4, 0.8 * k);
                for i in 0..4 {
                    let shrink = 1. - 0.19 * i as f32;
                    let light = c.lerp(heart, 0.25 * i as f32);
                    let spin = time * (1.4 + 0.7 * i as f32) + i as f32 * 1.9;
                    self.slash(mid, x * shrink, y * shrink, 0.13, light, spin, 4.4);
                }
                for i in 0..9 {
                    // Whatever is loose drifts towards the door.
                    let u = (time * 0.5 + hash(i)).fract();
                    let d = radial(i as f32 * 2.39996) * 1.9 * (1. - u);
                    self.flare(mid + d * vec3(1., 0., 1.) + self.up * d.x * 0.5, 0.12, heart * pulse(u));
                }
            }
            "roots" => self.fallen(at, r, [c, heart], k),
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
                let shut = rush(t * 9.);
                self.jaws(q, r.min(1.5), shut, SILVER, fade((t - 0.55) * 2.2));
                self.kick(q, 1.4, t, 11);
                self.grind(q + Vec3::Y * 0.8, Vec3::Y, 1.6, t / 0.6, 19);
                self.drops(q + Vec3::Y * 0.9, Vec3::Y * 0.6, 1., t / 0.5, 8);
            }
            "vial" => {
                self.sparks(q + Vec3::Y * 0.3, c, r * 0.5, t * 1.3, 13);
                for i in 0..5 {
                    let d = radial(i as f32 * 2.39996) * r * 0.5 * hash(i + 2);
                    self.puff(q + d + Vec3::Y * (0.3 + t), 0.7 * f, c * 0.5, i);
                }
            }
            "roots" | "nest" => self.motes(q, r * 0.6, 1.2, heart * f * 0.6, t, 6),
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
    /// Torn ground: one long rift from end to end, with light standing in it.
    fn seam(&mut self, at: Vec3, way: Vec3, size: (f32, f32), c: [Vec3; 2], k: f32) {
        let (length, width) = size;
        let side = vec3(way.z, 0., -way.x);
        let ground = |b: &Self, u: f32, v: f32| {
            let p = at + way * (u - 0.5) * length + side * v;
            b.t.point(p.xz()) + Vec3::Y * 0.09
        };
        let steps = (length * 1.1) as usize;
        let jag = |i: usize| (hash(i * 7 + 3) - 0.5) * width * 0.34;
        for i in 0..steps {
            let (u, v) = (i as f32 / steps as f32, (i + 1) as f32 / steps as f32);
            // Narrow at both ends.
            let open = width * 0.2 * pulse((u + v) * 0.5).sqrt() * k;
            let (a, z) = (ground(self, u, jag(i)), ground(self, v, jag(i + 1)));
            self.strip(a, z, open, open, vec3(0.03, 0.015, 0.07), false);
            for s in [-1., 1.] {
                let edge = side * open * s;
                self.gleam(a + edge, z + edge, 0.09, c[1], 0.9 * k);
            }
            let clock = (self.time * 0.8 + hash(i + 5)).fract();
            let rise = Vec3::Y * 1.5 * clock;
            let mid = a.lerp(z, 0.5);
            self.puff(mid + rise, 0.6 * pulse(clock) * k, c[0], i);
            if i % 2 == 0 {
                self.pillar(mid, 1.5 + hash(i), 0.24 * k, c[0] * 0.55);
            }
            for s in [-1., 1.] {
                // The width it really has, drawn thin.
                let (a, z) = (ground(self, u, s * width * 0.5), ground(self, v, s * width * 0.5));
                self.gleam(a, z, 0.045, c[0], 0.55 * k);
            }
        }
    }
    /// Two rows of iron teeth. `shut` runs from lying open to closed.
    fn jaws(&mut self, at: Vec3, r: f32, shut: f32, c: Vec3, k: f32) {
        if k <= 0.01 {
            return;
        }
        let iron = vec3(0.3, 0.31, 0.36);
        for side in [-1., 1.] {
            let bow = |i: usize| {
                let a = (i as f32 / 9. - 0.5) * 2.9;
                let flat = Vec3::X * side * a.cos() * r * 0.72;
                let raised = Vec3::Y * a.cos() * r * 0.72 + Vec3::X * side * 0.08;
                at + Vec3::Y * 0.1 + Vec3::Z * a.sin() * r * 0.72 + flat.lerp(raised, shut)
            };
            for i in 0..9 {
                let (a, z) = (bow(i), bow(i + 1));
                self.strip(a, z, 0.045 * k, 0.045 * k, iron, false);
                let up = Vec3::Y.lerp(Vec3::X * -side, shut);
                self.gem(a.lerp(z, 0.5), up, 0.3 * k, 0.055 * k, iron.lerp(SILVER, 0.5));
            }
        }
        self.gem(at + Vec3::Y * 0.12, Vec3::Y, 0.1, 0.17 * k, iron);
        let wink = (self.time * 1.7).sin().max(0.).powi(12);
        self.flare(at + Vec3::Y * 0.3, 0.6 * wink * k, c);
    }
    /// A banner that stays planted as long as it works.
    fn banner(&mut self, at: Vec3, c: Vec3, heart: Vec3, k: f32) {
        let wood = vec3(0.45, 0.29, 0.14);
        let top = at + Vec3::Y * 3.1;
        self.strip(at, top, 0.045 * k, 0.032 * k, wood, false);
        self.gem(top, Vec3::Y, 0.34 * k, 0.1 * k, heart);
        let bar = top - Vec3::Y * 0.17;
        let half = self.right * 0.68 * k;
        self.strip(bar - half, bar + half, 0.034 * k, 0.034 * k, wood, false);
        let (right, away, time) = (self.right, self.forward, self.time);
        for i in 0..5 {
            // Five broad strips of cloth, the outer ones longest.
            let u = (i as f32 - 2.) * 0.25;
            let long = 1.25 + 0.17 * (i as f32 - 2.).abs();
            let hang = |v: f32| {
                bar + right * u * k - Vec3::Y * long * v * k - away * 0.03
                    + away * (time * 4.2 - v * 4.4 + u * 4.).sin() * 0.14 * v
            };
            for j in 0..6 {
                let (a, z) = (j as f32 / 6., (j + 1) as f32 / 6.);
                let fold = 0.72 + 0.28 * (time * 4.2 - a * 4.4 + u * 4.).cos();
                let cloth = if i % 2 == 0 {
                    vec3(0.7, 0.64, 0.5)
                } else {
                    c * 0.5
                };
                self.strip(hang(a), hang(z), 0.13 * k, 0.13 * k, cloth * fold, false);
            }
        }
        self.flare(bar - Vec3::Y * 0.6, 1.3, c * 0.22);
        self.motes(at, 1.2, 2.4, heart * 0.7, time * 0.4, 8);
    }
    /// A dead tree that feeds everything around it.
    fn fallen(&mut self, at: Vec3, r: f32, c: [Vec3; 2], k: f32) {
        let time = self.time;
        let half = vec3(0.94, 0., 0.34) * r.min(3.4) * 0.62;
        let rise = Vec3::Y * 0.3 * k;
        let (a, z) = (self.t.point((at - half).xz()) + rise, self.t.point((at + half).xz()) + rise);
        let bark = vec3(0.27, 0.18, 0.11);
        self.strip(a, z, 0.36 * k, 0.27 * k, bark, false);
        for i in 0..5 {
            let line = self.up * (i as f32 - 2.) * 0.11 * k - self.forward * 0.02;
            self.strip(a + line, z + line * 0.8, 0.02, 0.012, bark * (0.6 + 0.2 * i as f32), false);
        }
        self.gem(a, self.forward, 0.05, 0.3 * k, vec3(0.62, 0.46, 0.27));
        for i in 0..11 {
            let u = (i as f32 + 0.5) / 11.;
            let p = a.lerp(z, u) + Vec3::Y * (0.24 + 0.06 * hash(i)) * k;
            if i % 3 == 0 {
                self.blossom(p, 0.3 + 0.2 * hash(i), k, c[1], i as f32 + time * 0.2);
            } else {
                let lean = radial(i as f32 * 2.4) * 0.6 + Vec3::Y;
                self.petal(p, lean, (0.3 * k, 0.085), LEAF * (0.4 + 0.25 * hash(i)), k, 0.8);
            }
        }
        for i in 0..14 {
            let d = radial(i as f32 * 2.39996) * r * 0.9 * hash(i + 5).sqrt();
            let p = self.t.point((at + d).xz());
            self.petal(p, radial(i as f32) * 0.5 + Vec3::Y, (0.3 * k, 0.05), LEAF * 0.45, k, 0.9);
        }
        self.motes(at, r * 0.9, 1.6, c[0], time * 0.4, 13);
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
