//! Everything the realm announces, drawn from the hand to the last spark.
use super::{
    brush::*,
    forms::{self, Cast},
};
use crate::{
    content::{Ability, Act, Rules},
    game::Effect,
    net::replication::{n, s},
};
use glam::{Vec3, Vec3Swizzles, vec2, vec3};
use std::f32::consts::{PI, TAU};

impl Brush<'_> {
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
    /// Light gathers in the hand. Steel gathers nothing: a blade is swung.
    fn charge(&mut self, spell: &Ability, at: Vec3, feet: Vec3, u: f32, slow: bool) {
        let (c, heart) = (spell.tint.light(), spell.tint.heart());
        let draw = spell.act == Act::Shot;
        if !slow && (draw || matches!(spell.c, 0 | 4)) {
            return;
        }
        let radius = if draw { 0.17 } else { 0.32 } * if slow { 1.35 } else { 1. };
        let heat = u * u;
        self.flare(at, radius * (0.6 + 1.5 * heat), c * (0.25 + 0.75 * heat));
        self.flare(at, radius * 0.6 * u, heart * heat);
        let n = if slow { 16 } else { 8 };
        for i in 0..n {
            // Sparks drawn in from all sides, quicker as the spell ripens.
            let clock = if slow {
                self.time * (1.1 + 0.9 * u)
            } else {
                1.6 * u
            };
            let v = (clock + hash(i + 5)).fract();
            let d = radial(i as f32 * 2.39996 + v * 1.6) + self.up * (hash(i) - 0.45) * 1.5;
            let far = |v: f32| at + d * radius * 3.4 * (1. - v).powf(1.4);
            let k = pulse(v) * (0.35 + 0.65 * u);
            self.gleam(far((v - 0.13).max(0.)), far(v), 0.028, c.lerp(heart, v), k);
        }
        if !slow {
            return;
        }
        match spell.c {
            0 => self.embers(feet, 0.8, 2., c, heart, (self.time * 0.9).fract(), 12),
            2 => {
                for i in 0..12 {
                    let v = (self.time * 0.7 + hash(i)).fract();
                    let a = i as f32 * 2.39996 + self.time * 2.6;
                    let p = feet + radial(a) * (1.05 - 0.4 * v) + Vec3::Y * 1.9 * v;
                    let leaf = vec3(0.3, 0.56, 0.16);
                    self.petal(
                        p,
                        radial(a + 1.5) + Vec3::Y * 0.4,
                        (0.22, 0.07),
                        leaf,
                        pulse(v),
                        0.8,
                    );
                }
            }
            _ => self.motes(feet, 1., 2., heart * (0.45 + 0.55 * u), self.time * 0.9, 11),
        }
    }
    /// A boon shines in the light of the spell that grants it.
    fn boon(&self, rules: &Rules, buff: &str) -> Vec3 {
        let spell = rules.arsenal.iter().find(|a| a.key == buff);
        spell.map_or(SILVER, |a| a.tint.light())
    }
    pub(super) fn event(&mut self, rules: &Rules, fx: &Effect) {
        let delay = fx.delay;
        let t = fx.age - delay;
        let m = &fx.data;
        let kind = s(&m["type"]);
        let spell = rules
            .ability(n(&m["k"]) as usize)
            .filter(|_| m["k"].is_u64());
        let feet = self.t.point(fx.from) + Vec3::Y * n(&m["sourceLift"]);
        let foot = fx.end(self.t);
        let hand = fx.start(self.t);
        let body = foot + Vec3::Y * 1.03;
        if t < 0. {
            if let (Some(spell), "cast" | "begin") = (spell, kind) {
                let slow = kind == "begin";
                self.charge(spell, hand, feet, fx.age / delay, slow);
            }
            return;
        }
        // A blow lands on the near side of a body, not somewhere inside it.
        let harms = spell.is_some_and(|s| matches!(s.act, Act::Strike | Act::Finish | Act::Shot));
        let body = if harms && hand.distance(body) > 1.1 || kind == "echo" {
            let from = feet + Vec3::Y * 1.3;
            body + (from - body).normalize_or_zero() * 0.42 - self.forward * 0.16
        } else {
            body
        };
        let c = spell.map_or(SKY, |s| s.tint.light());
        let heart = spell.map_or(FOAM, |s| s.tint.heart());
        let k = fade(t);
        let cast = |spell| Cast {
            spell,
            t,
            hand,
            feet,
            foot,
            body,
            edge: fx.edge,
            r: n(&m["radius"]),
            spent: (n(&m["spent"]) / 5.).min(1.),
            c,
            heart,
        };
        match kind {
            "cast" | "tick" => {
                let Some(spell) = spell else { return };
                // The beats of a volley are drawn by its field.
                if let Some(draw) = forms::find(&spell.form) {
                    draw(self, &cast(spell))
                }
            }
            "field" if t < 1. => {
                if let Some(spell) = spell {
                    self.eruption(spell, foot, n(&m["radius"]), t)
                }
            }
            "comet" if t < 1. => {
                let light = MOON.lerp(PINK, 0.3);
                let r = n(&m["radius"]).max(3.);
                self.burst(foot + Vec3::Y * 0.7, foot, r * 0.62, light, SILVER, t);
                self.pillar(foot, 7., 0.8 * fade(t * 1.8), light * fade(t * 1.5));
                self.crack(
                    foot,
                    r * 1.05 * rush(t * 6.),
                    light,
                    fade((t - 0.15) / 0.85),
                    11,
                );
                self.kick(foot, r * 0.62, t, 15);
                self.shock(foot, r * 1.15 * rush(t * 2.2), light * fade(t * 1.5) * 0.7);
                for i in 0..17 {
                    let d = radial(i as f32 * 2.39996) + Vec3::Y * (0.5 + hash(i));
                    let p = foot + d * r * 0.55 * rush(t) - Vec3::Y * t * t * 2.2;
                    self.plume(
                        p,
                        d + radial(t * 6. + i as f32) * t,
                        (0.42, 0.075),
                        SILVER,
                        k,
                        1.,
                    );
                    if i % 2 == 0 {
                        self.puff(p, 0.5 * k, light * k, i);
                    }
                }
            }
            "evade" if t < 0.9 => {
                // They leaned out of the way. The air shows where.
                let k = pulse((t / 0.9).sqrt());
                for i in 0..6 {
                    let at = foot + Vec3::Y * (0.4 + 0.26 * i as f32);
                    let off = self.right * (0.2 + 0.7 * rush(t * 2.));
                    self.gleam(at - off * 0.4, at + off, 0.045, SILVER, k * 0.6);
                }
                self.dust(foot, 1.2 * rush(t * 1.8), 0.5 * k, 2);
            }
            "echo" if t < 0.7 => {
                let late = (t - 0.14).max(0.);
                if t > 0.14 {
                    let way = (self.up * 0.5 - self.right).normalize();
                    let steel = FOAM.lerp(c, 0.35);
                    self.cut(body, way, 0.95, 0.09, steel, late / 0.32);
                    self.grind(body, way, 0.8, late / 0.4, 8);
                    self.drops(body, way, 0.7, late / 0.45, 5);
                }
            }
            "dive" if t < 0.75 => {
                let k = fade(t * 1.35);
                let start = body + vec3(0.9, 5.2, 0.6);
                let path = |u: f32| start.lerp(body, u);
                let u = (t * 4.).min(1.);
                let friend = fx.friendly;
                let light = if friend { SKY.lerp(LEAF, 0.35) } else { SKY };
                self.trail(path, u - 0.6, u, 0.2 * k, light * k);
                let way = body - start;
                forms::hawk(
                    self,
                    path(u),
                    way,
                    0.7 * k,
                    light,
                    (t * 21.).sin() * 0.5 - 0.4,
                );
                let t = t - 0.22;
                if t > 0. && !friend {
                    let way = (self.right * 0.5 - self.up).normalize();
                    self.cut(body, way, 0.75, 0.08, FOAM.lerp(light, 0.4), t / 0.35);
                    self.grind(body, way, 0.8, t / 0.4, 8);
                }
                self.burst(body, foot, 0.6, light, FOAM, t * 1.9);
            }
            "arc" if t < 0.6 => {
                let soft = spell.is_some_and(|s| matches!(s.act, Act::Raise | Act::Ward));
                let kite = spell.is_some_and(|s| s.form == "kite");
                let u = t / 0.6;
                if soft || kite {
                    let path = |v: f32| hand.lerp(body, v) + Vec3::Y * 0.8 * pulse(v);
                    self.trail(path, u * 1.7 - 0.6, (u * 1.7).min(1.), 0.11, c);
                    self.flare(path((u * 1.7).min(1.)), 0.4 * fade(u), heart);
                    self.motes(foot, 0.6, 1.8, heart * pulse(u), u, 7);
                } else {
                    let flicker = (t * 23.) as usize;
                    let w = 0.055 * fade(u);
                    self.arc(hand, body, c * fade(u), w, 0.46, 0.72, flicker);
                    self.sparks(body, c, 1., t * 1.8, 7)
                }
            }
            "storm" if t < 0.8 => {
                self.storm(body, t);
                self.burst(body, foot, 1.05, SKY, FOAM, t * 1.5);
            }
            "heal" if t < 0.75 => {
                let u = t / 0.75;
                self.motes(foot, 0.55, 1.9, LEAF * pulse(u), u, 8);
                self.flare(body, 0.9 * pulse(u), LEAF * 0.35);
            }
            "aura" if t < 0.7 => {
                // A talent answers: warm sparks climb the body, nothing more.
                let c = self.boon(rules, s(&m["buff"]));
                self.embers(foot, 0.46, 2., c, c.lerp(FOAM, 0.6), t / 0.7, 13);
                self.flare(body, 0.7, c * pulse(t / 0.7) * 0.25);
            }
            "bloom" if t < 1. => {
                for i in 0..34 {
                    let drop = Vec3::Y * (hash(i + 4) + 2.4 - t * 3.);
                    let at = body + radial(i as f32 * 2.4) * hash(i) * 6. + drop;
                    let c = if i % 3 == 0 { heart } else { c };
                    let lean = radial(t * 6. + i as f32) + Vec3::Y * (t * 8. + i as f32).sin();
                    self.petal(at, lean, (0.22, 0.075), c * 0.9, k, 0.8);
                }
                self.motes(foot, 3.2, 2.2, c * k, t, 12);
            }
            "home" if t < 1.4 => {
                let k = fade(t * 0.71);
                for i in 0..7 {
                    let r = 0.6 + 0.08 * i as f32;
                    let at = foot + Vec3::Y * (0.15 + 0.3 * i as f32 + t * 0.6);
                    let spin = t * 9. + i as f32 * 1.7;
                    self.slash(at, Vec3::X * r, Vec3::Z * r, 0.16, SKY * k * 0.8, spin, 2.7);
                }
                self.dust(foot, 1.7 * rush(t), 0.5 * k, 3);
                self.motes(foot, 0.7, 2.4, FOAM * k, t, 13);
            }
            "level" if t < 1.6 => {
                let k = fade(t / 1.6);
                let heart = vec3(1., 0.88, 0.56);
                self.pillar(foot, 7.5, 1.05 * k, SUN * k);
                self.pillar(foot, 7.5, 0.3 * k, heart * k);
                self.shock(foot, 4.4 * rush(t), SUN * k);
                self.kick(foot, 1.5, t / 0.9, 9);
                for i in 0..2 {
                    let turn = i as f32 * PI + t * 3.;
                    let coil = |u: f32| {
                        foot + radial(turn + u * 7.) * (1.05 - 0.5 * u) + Vec3::Y * 3.6 * u
                    };
                    let head = rush(t);
                    self.trail(coil, (head - 0.6).max(0.), head, 0.11, SUN * k);
                }
                self.embers(foot, 1.5, 4., SUN, heart, t / 1.6, 40);
            }
            "death" if t < 1. => {
                self.kick(foot, 0.9, t, 7);
                let pale = vec3(0.7, 0.8, 0.9) * k * 0.4;
                self.puff(body + Vec3::Y * t, 0.8, pale, 3);
                self.motes(foot, 0.45, 2., SILVER * k * 0.8, t, 8);
            }
            "summon" if t < 1. => {
                let k = fade(t);
                match s(&m["kind"]) {
                    "wolf" | "kin" => {
                        // They were moonlight a moment ago.
                        self.pillar(foot, 3.6, 0.8 * k, SILVER.lerp(SKY, 0.5) * k);
                        self.motes(foot, 1., 2.2, SILVER * k, t, 15);
                        self.shock(foot, 2.4 * rush(t * 1.8), SKY * k * 0.6);
                    }
                    "hunter" => {
                        self.scatter(foot + Vec3::Y * 0.7, 1.8, [LEAF * 0.6, SUN * 0.7], t, 21);
                        self.kick(foot, 0.9, t, 7);
                    }
                    "copy" => {
                        // Sheets of paper that fold themselves into a person.
                        for i in 0..21 {
                            let u = rush(t * 1.6);
                            let d = radial(i as f32 * 2.39996 + t * 5.) * 1.7 * (1. - u);
                            let at = foot + d + Vec3::Y * (0.2 + 1.7 * hash(i));
                            let lean = radial(t * 9. + i as f32) + Vec3::Y * hash(i + 4);
                            self.petal(at, lean, (0.3, 0.12), FOAM * 0.85, k, 1.);
                        }
                        self.flare(body, 1.1 * pulse(t), MOON * 0.7);
                    }
                    kind => {
                        // Roots let go of the ground. The older, the louder.
                        let size = match kind {
                            "sprout" => 0.75,
                            "elder" => 3.4,
                            _ => 1.7,
                        };
                        self.crack(foot, size * 1.2 * rush(t * 5.), LEAF, k * 0.6, 6);
                        self.kick(foot, size, t, 13);
                        let leaves = [LEAF * 0.55, vec3(0.62, 0.7, 0.2)];
                        self.scatter(foot + Vec3::Y * size, size * 1.3, leaves, t, 27);
                        for i in 0..9 {
                            let d = radial(i as f32 * TAU / 9.) * size * 0.7;
                            let root = foot + d;
                            let tip = root + d * 0.35 + Vec3::Y * size * 0.7 * pulse(t);
                            self.strip(root, tip, 0.08 * size.sqrt(), 0.01, vec3(0.24, 0.17, 0.09), false);
                        }
                    }
                }
            }
            "dismiss" if t < 0.9 => {
                let k = fade(t / 0.9);
                let (light, leaves) = match s(&m["kind"]) {
                    "copy" => (MOON, [FOAM * 0.85, SILVER * 0.7]),
                    "wolf" | "kin" => (SKY, [SKY * 0.6, SILVER * 0.6]),
                    _ => (LEAF, [LEAF * 0.5, vec3(0.55, 0.4, 0.16)]),
                };
                self.scatter(body, 1.1, leaves, t / 0.9, 19);
                self.motes(foot, 0.7, 2., light * k * 0.8, t, 9);
            }
            "whip" if t < 0.45 => {
                // A sprout’s thorny arm, much longer than it looks.
                let from = feet + Vec3::Y * 0.8;
                let reach = pulse((t / 0.45).powf(0.6));
                let side = self.right * 0.3;
                let lash = |u: f32| {
                    let snake = side * (u * 7. + t * 20.).sin() * u;
                    from.lerp(body, u * reach) + Vec3::Y * 0.7 * pulse(u) + snake
                };
                let cord: [Vec3; 11] = std::array::from_fn(|i| lash(i as f32 / 10.));
                for (i, pair) in cord.windows(2).enumerate() {
                    let w = 0.06 * (1.1 - i as f32 / 10.);
                    self.strip(pair[0], pair[1], w, w * 0.9, vec3(0.2, 0.33, 0.12), false);
                    self.gem(pair[1], self.up, 0.12, 0.025, vec3(0.6, 0.5, 0.32));
                }
                if t > 0.12 {
                    let way = (self.right * 0.8 - self.up * 0.4).normalize();
                    self.cut(body, way, 0.6, 0.06, LEAF.lerp(FOAM, 0.4), (t - 0.12) / 0.3);
                }
            }
            "stomp" if t < 0.8 => {
                let size = if s(&m["helper"]) == "elder" { 6. } else { 3.4 };
                let k = fade(t / 0.8);
                self.crack(feet, size * 0.9 * rush(t * 6.), LEAF * 0.7, k * 0.6, 12);
                self.kick(feet, size * 0.55, t / 0.8, 15);
                self.shock(feet, size * rush(t * 2.4), LEAF * k * 0.5);
                for i in 0..11 {
                    let d = radial(i as f32 * TAU / 11.) * size * 0.8 * rush(t * 3.);
                    let p = self.t.point((feet + d).xz());
                    let tip = p + Vec3::Y * 0.75 * pulse(t / 0.8) + d * 0.06;
                    self.strip(p, tip, 0.09, 0.008, vec3(0.24, 0.17, 0.09), false);
                }
            }
            "thread" if t < 0.5 => {
                let u = (t * 4.5).min(1.);
                let from = feet + Vec3::Y * 1.4;
                let bow = self.up * 0.3;
                let path = |u: f32| from.lerp(body, u) + bow * pulse(u);
                self.trail(path, u - 0.6, u, 0.08 * fade(t * 2.), MOON);
                forms::glint(self, path(u), 0.4, FOAM, fade(t * 2.));
                self.sparks(body, MOON, 0.6, (t - 0.2) * 3.3, 7);
            }
            "over" if t < 0.6 => {
                // Three points were full and one more came in.
                self.motes(foot, 0.5, 1.7, SUN * pulse(t / 0.6), t, 6);
            }
            "broken" if t < 0.7 => {
                // The word they were saying comes apart in the air.
                let k = fade(t / 0.7);
                let at = body + Vec3::Y * 0.75;
                self.flare(at, 1.1 * fade(t * 5.), FOAM);
                for i in 0..13 {
                    let d = (radial(i as f32 * 2.39996) + Vec3::Y * (hash(i) - 0.3)).normalize();
                    let p = at + d * 1.1 * rush(t * 2.4) - Vec3::Y * t * t * 1.6;
                    let lean = d + radial(t * 11. + i as f32);
                    self.plume(p, lean, (0.26 * k, 0.06), SKY.lerp(FOAM, hash(i + 3)), k, 1.);
                }
            }
            "rewind" if t < 0.9 => {
                // The way back, walked in one step.
                let k = fade(t / 0.9);
                let from = feet + Vec3::Y * 1.1;
                let path = |u: f32| from.lerp(body, u);
                let head = rush(t * 3.);
                self.trail(path, head - 0.8, head, 0.3 * k, MOON * k);
                for i in 0..6 {
                    let at = path(i as f32 / 5.);
                    self.shell(at, 0.45, 0.95, MOON, 0.6 * k * hash(i + 2), i);
                }
                let turn = [-t * 21., -t * 5.];
                let plane = (Vec3::X * 1.3, Vec3::Z * 1.3);
                forms::dial(self, foot + Vec3::Y * 0.12, plane, [MOON, FOAM], k, turn);
            }
            "blink" if t < 0.6 => {
                let k = fade(t / 0.6);
                self.shell(body, 1.2 * rush(t * 5.), 1.4 * rush(t * 5.), SKY, k, 3);
                self.sparks(body, SKY.lerp(FOAM, 0.4), 1.2, t * 1.7, 13);
            }
            "rage" if t < 1.1 => {
                let k = fade(t / 1.1);
                for i in 0..3 {
                    let u = t * 1.7 - 0.22 * i as f32;
                    if (0.0..1.).contains(&u) {
                        self.shock(foot, 3.6 * rush(u), BLUSH * fade(u) * 0.7);
                    }
                }
                for i in 0..11 {
                    let d = radial(i as f32 * 2.39996) * 0.7;
                    let p = foot + d + Vec3::Y * (0.3 + 2.1 * rush(t) * hash(i + 3));
                    self.puff(p, 0.5 * k, BLUSH.lerp(SUN, 0.25) * k, i);
                }
            }
            "fang" if t < 0.4 => {
                let k = fade(t / 0.4);
                // Two rows of teeth close on one bite.
                let shut = rush(t * 9.);
                for i in 0..10 {
                    let row = if i % 2 == 0 { 1. } else { -1. };
                    let x = (i as f32 / 2.).floor() / 4. * 2. - 1.;
                    let gap = row * (0.62 - 0.42 * shut - 0.14 * x * x);
                    let at = body + self.right * x * 0.42 + self.up * gap;
                    let size = (0.26 - 0.06 * x.abs(), 0.05);
                    self.plume(
                        at,
                        -self.up * row,
                        size,
                        FOAM.lerp(LEAF, 0.25),
                        k * 1.2,
                        1.7,
                    );
                }
                if t > 0.08 {
                    self.drops(body, -self.up * 0.3, 0.7, (t - 0.08) / 0.32, 6);
                }
            }
            "slam" if t < 0.62 => {
                let radius = n(&m["radius"]);
                if let Some(v) = m["fan"].as_array().filter(|v| v.len() == 2) {
                    self.sweep(
                        vec2(foot.x, foot.z),
                        vec2(n(&v[0]), n(&v[1])),
                        radius,
                        BLUSH * k,
                        (t * 1.6).sqrt(),
                        false,
                    );
                } else if let Some(axis) = m["axis"].as_array().filter(|v| v.len() == 2) {
                    self.rupture(
                        vec2(foot.x, foot.z),
                        vec2(n(&axis[0]), n(&axis[1])),
                        radius,
                        t * 1.61,
                    );
                } else {
                    let inner = n(&m["inner"]);
                    let wave = inner + (radius - inner) * (t * 1.6).sqrt();
                    if inner == 0. {
                        self.crack(foot, radius * rush(t * 5.), BLUSH, k * 0.8, 2);
                    }
                    self.kick(foot, wave.max(0.6) * 0.8, t * 1.61, 13);
                    if inner > 0. {
                        for i in 0..22 {
                            let d = radial(i as f32 * TAU / 22.);
                            let pos = foot + d * wave;
                            let at = self.t.point(vec2(pos.x, pos.z)) + Vec3::Y * 0.18;
                            self.gem(at, Vec3::Y, k * 0.73, k * 0.098, BLUSH);
                            self.flare(at, 0.97, BLUSH * k * 0.75)
                        }
                    } else {
                        self.sparks(foot, BLUSH, radius, t * 1.61, 21);
                    }
                    self.ring(foot, wave, k * 0.13, BLUSH * k, 1.);
                }
            }
            "hurt" | "hit" if t < 0.41 => {
                let crit = m["crit"] == true;
                let c = if crit { SUN } else { BLUSH };
                // The cast already drew its own impact. This only marks weight.
                if crit {
                    let k = fade(t / 0.2);
                    for i in 0..8 {
                        let a = i as f32 * TAU / 8. + 0.3;
                        let d = self.right * a.cos() + self.up * a.sin();
                        let r = 0.35 + 0.75 * rush(t * 7.);
                        self.gleam(body + d * r * 0.55, body + d * r * 1.35, 0.06, c, k);
                    }
                    self.flare(body, 1.15 * k, SUN * k);
                } else if kind == "hurt" {
                    self.grind(body, self.up * 0.3, 0.6, t / 0.35, 6);
                }
            }
            _ => {}
        }
    }
}
