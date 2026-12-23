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
use glam::{Vec3, vec2, vec3};
use std::f32::consts::{PI, TAU};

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
    /// Light gathers in the hand. A slow spell also opens a seal underfoot.
    fn charge(&mut self, spell: &Ability, at: Vec3, feet: Vec3, u: f32, slow: bool) {
        let (c, heart) = (spell.tint.light(), spell.tint.heart());
        let draw = spell.act == Act::Shot;
        let radius = if draw { 0.15 } else { 0.34 } * if slow { 1.35 } else { 1. };
        let heat = u * u;
        self.flare(at, radius * (0.45 + 1.3 * heat), c * heat);
        self.flare(at, radius * 0.55 * u, heart * heat);
        for i in 0..3 {
            let angle = i as f32 * TAU / 3. + if slow { self.time * 5. } else { 2.97 * u };
            let r = radius * (1. - 0.6 * u);
            let d = self.right * angle.cos() + self.up * angle.sin();
            let k = pulse(u.max(0.12)).max(if slow { 0.6 } else { 0. });
            self.gem(at + r * d, d, 0.06 * k, 0.02 * k, heart);
            if !draw {
                let (x, y) = (self.right * r, self.up * r);
                self.slash(at, x * 1.3, y * 1.3, 0.45, c * u, angle, 1.7);
            }
        }
        if !slow {
            return;
        }
        let open = rush(u * 5.);
        let k = 0.45 + 0.55 * u;
        self.seal(feet, 1.55 * open, spell.c, c * k, self.time * 0.8);
        self.motes(feet, 1.15, 1.9, heart * k, self.time * 0.9, 9);
        if spell.key == "solarlance" || draw {
            return;
        }
        self.emblem(at, radius * 1.25 * open, spell.c, c * k, -self.time * 1.6);
        for i in 0..8 {
            let v = (self.time * 1.35 + hash(i + 5)).fract();
            let d = radial(i as f32 * 2.39996) + self.up * (hash(i) - 0.4) * 1.4;
            let from = at + d * 1.1 * (1. - v);
            self.strip(
                from,
                from + d * 0.17 * (1. - v),
                0.004,
                0.02 * v,
                c * v,
                true,
            );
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
                self.pillar(foot, 7., 1.1 * fade(t * 1.4), light * fade(t * 1.3));
                self.seal(foot, r * rush(t * 2.6), 1, SILVER * fade(t * 1.2), t);
                for i in 0..9 {
                    let d = radial(i as f32 * 2.39996) + Vec3::Y * (0.5 + hash(i));
                    let p = foot + d * r * 0.55 * rush(t) - Vec3::Y * t * t * 2.2;
                    self.gem(p, d, 0.3 * k, 0.14 * k, SILVER);
                    self.puff(p, 0.5 * k, light * k, i);
                }
            }
            "evade" if t < 0.9 => {
                let k = pulse(t / 0.9);
                let at = foot + Vec3::Y * (1.2 + t * 0.6);
                self.wing(at, 1.05 * k, SILVER, t * 2. - 1.);
                self.shock(foot, 1.7 * rush(t * 1.5), SILVER * k * 0.7);
            }
            "echo" if t < 0.7 => {
                let late = (t - 0.14).max(0.);
                let (x, y) = (self.right * 1.05 - self.up * 0.42, self.up * 0.72);
                let k = fade(late * 1.8) * (late * 20.).min(1.);
                self.slash(body, x, y, 0.46, heart * k, 0.6, 3.6 * rush(late * 5.));
                self.sparks(body, c, 1.1, late * 1.6, 9);
            }
            "dive" if t < 0.75 => {
                let k = fade(t * 1.35);
                let start = body + vec3(0.9, 5.2, 0.6);
                let path = |u: f32| start.lerp(body, u);
                let u = (t * 4.).min(1.);
                let friend = fx.friendly;
                let light = if friend { SKY.lerp(LEAF, 0.35) } else { SKY };
                self.trail(path, u - 0.6, u, 0.24 * k, light * k);
                self.wing(path(u) + Vec3::Y * 0.2, 0.95 * k, light, (t * 21.).sin());
                self.burst(body, foot, 0.85, light, FOAM, (t - 0.22) * 1.9);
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
                let k = pulse(t / 0.7);
                let c = self.boon(rules, s(&m["buff"]));
                self.shock(foot, 1.35 * rush(t * 1.5), c * k * 0.6);
                self.motes(foot, 0.75, 2., c * k, t, 9);
            }
            "bloom" if t < 1. => {
                for i in 0..22 {
                    let drop = Vec3::Y * (hash(i + 4) + 2.4 - t * 3.);
                    let at = body + radial(i as f32 * 2.4) * hash(i) * 6. + drop;
                    let c = if i % 3 == 0 { heart } else { c };
                    self.gem(at, radial(t * 6. + i as f32), 0.13 * k, 0.06 * k, c);
                }
                self.motes(foot, 3.2, 2.2, c * k, t, 12);
            }
            "home" if t < 1.4 => {
                let k = fade(t * 0.71);
                self.seal(foot, 1.7 * rush(t * 2.), 3, SKY * k, t);
                self.pillar(foot, 4., 0.6 * k, SKY * k * 0.7);
            }
            "level" if t < 1.6 => {
                let k = fade(t / 1.6);
                self.pillar(foot, 7.5, 1.15 * k, SUN * k);
                self.seal(foot, 3. * rush(t * 1.8), 0, SUN * k, t * 0.8);
                self.shock(foot, 5. * rush(t), SUN * k);
                self.motes(foot, 1.5, 3.4, FOAM.lerp(SUN, 0.5) * k, t, 23);
            }
            "death" if t < 1. => {
                self.sparks(body, SUN, 1.07, t, 14);
                let pale = vec3(0.7, 0.8, 0.9) * k * 0.4;
                self.puff(body + Vec3::Y * t, 0.8, pale, 3);
            }
            "fang" if t < 0.4 => {
                let k = fade(t / 0.4);
                for side in [-1., 1.] {
                    let y = self.up * side;
                    let (x, y) = (self.right * 0.62, y * 0.45 * (0.4 + t * 1.6));
                    self.slash(body, x, y, 0.4, LEAF.lerp(FOAM, 0.3) * k, 0.3, 2.5);
                }
                self.sparks(body, LEAF, 0.8, t * 2.5, 6)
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
                self.sparks(
                    body,
                    c,
                    if crit { 1.2 } else { 0.75 },
                    t * 2.43,
                    if crit { 13 } else { 6 },
                );
                if crit {
                    self.flare(body, 1.3 * fade(t * 3.), SUN);
                }
            }
            _ => {}
        }
    }
}
