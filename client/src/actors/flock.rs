//! Livestock, pets and the shy animals of the wood. Nobody fights or herds
//! them, so the realm never mentions them. Every client works out the same
//! walk from the realm clock, and only shies away from the people it sees.
use super::{pose::Motion, wilds};
use crate::{
    content::{Breed, Habit, Stock},
    terrain::Terrain,
};
use glam::{Vec2, vec2};
use std::f32::consts::{PI, TAU};

pub struct Moment {
    pub at: Vec2,
    pub yaw: f32,
    pub motion: Motion,
}
fn chance(seed: u32, step: i64, salt: u32) -> f32 {
    let mut n = seed
        .wrapping_mul(0x9e37_79b9)
        .wrapping_add((step as u32).wrapping_mul(0x85eb_ca6b))
        .wrapping_add(salt.wrapping_mul(0xc2b2_ae35));
    n = (n ^ (n >> 15)).wrapping_mul(0x2c1b_3c6d);
    n = (n ^ (n >> 12)).wrapping_mul(0x297a_2d39);
    (n ^ (n >> 15)) as f32 / u32::MAX as f32
}
fn ease(a: f32, b: f32, x: f32) -> f32 {
    let t = ((x - a) / (b - a)).clamp(0., 1.);
    t * t * (3. - 2. * t)
}
fn turn(from: f32, to: f32, k: f32) -> f32 {
    from + ((to - from + PI).rem_euclid(TAU) - PI) * k
}
impl Stock {
    /// Where this animal has decided to stand next.
    fn spot(&self, step: i64) -> Vec2 {
        // Alternate sides of the patch, so that every walk goes somewhere.
        let a = chance(self.seed, step, 1) * 2.2 + step.rem_euclid(2) as f32 * PI;
        let r = self.roam * (0.45 + 0.55 * chance(self.seed, step, 2));
        vec2(self.x + a.sin() * r, self.z + a.cos() * r)
    }
    pub fn moment(&self, breed: &Breed, seconds: f64, people: &[Vec2], t: &Terrain) -> Moment {
        let pace = breed.speed * if self.young { 0.8 } else { 1. };
        let cycle = 2. * self.roam / pace + breed.stay * (0.8 + 0.7 * chance(self.seed, 0, 3));
        let clock = seconds + f64::from(chance(self.seed, 0, 4) * cycle);
        let step = (clock / f64::from(cycle)).floor();
        let u = (clock - step * f64::from(cycle)) as f32;
        let step = step as i64;
        let [before, from, to] = [step - 2, step - 1, step].map(|n| self.spot(n));
        let way = to - from;
        let length = way.length().max(0.001);
        // Ease off at both ends. The feet follow the distance, not the clock.
        let walk = length / pace + 0.8;
        let k = (u / walk).clamp(0., 1.);
        let ramp = 0.4 / walk;
        let gone = if k < ramp {
            k * k / (2. * ramp)
        } else if k > 1. - ramp {
            1. - ramp - (1. - k) * (1. - k) / (2. * ramp)
        } else {
            k - ramp / 2.
        } / (1. - ramp);
        let speed = (k / ramp).min((1. - k) / ramp).clamp(0., 1.);
        let old = (from - before).to_angle();
        let new = way.to_angle();
        let heading = turn(old, new, ease(0., 0.9, u));
        // Angles run from +x towards +z. A model at rest looks along +z.
        let mut yaw = PI / 2. - heading;
        let mut at = from + way * gone;
        let stride = wilds::pace(breed.family) * self.size;
        let mut m = Motion {
            t: (seconds.rem_euclid(3600.)) as f32 + 9.7 * chance(self.seed, 0, 5),
            phase: (gone * length / stride * TAU).rem_euclid(TAU),
            speed,
            slow: 1.,
            pace: wilds::pace(breed.family),
            ..Default::default()
        };
        // What it does with the time that is left.
        let idle = ease(walk + 0.2, walk + 1.4, u) * (1. - ease(cycle - 1.3, cycle - 0.2, u));
        let mood = chance(self.seed, step, 6);
        let glance = {
            let w = (u * 0.23 + 3. * mood).fract();
            1. - ease(0.62, 0.7, w) * (1. - ease(0.9, 0.98, w))
        };
        match breed.habit {
            Habit::Graze if mood > 0.76 && !self.young => m.rest = idle,
            Habit::Graze | Habit::Browse => m.feed = idle * glance,
            Habit::Peck => m.feed = idle * glance,
            Habit::Sit => m.rest = if mood > 0.3 { idle } else { 0. },
            Habit::Swim => m.feed = 0.,
        }
        // Step aside for whoever comes too close, and look up at them first.
        let near = people
            .iter()
            .map(|p| (p.distance(at), *p))
            .min_by(|a, b| a.0.total_cmp(&b.0));
        if let Some((d, who)) = near {
            let room = breed.shy * (0.6 + 0.4 * self.size);
            let alert = 1. - ease(room, room * 2.4, d);
            let away = (at - who).normalize_or(Vec2::Y);
            let flee = 1. - ease(room * 0.35, room, d);
            let push = away * (room - d).max(0.);
            at += push;
            m.feed *= 1. - alert;
            m.rest *= 1. - ease(0.05, 0.5, flee);
            m.attention = alert * (1. - m.speed * 0.4);
            if flee > 0. {
                let run = push.length() / stride * TAU;
                m.phase += run;
                m.speed = m.speed.max((flee * 1.6).min(1.));
                yaw = turn(yaw, PI / 2. - away.to_angle(), ease(0., 0.7, flee));
            }
            let toward = PI / 2. - (who - at).to_angle();
            m.gaze = (toward - yaw + PI).rem_euclid(TAU) - PI;
            if m.gaze.abs() > 2.2 {
                m.attention *= 0.3;
            }
        }
        if breed.habit != Habit::Swim {
            let base = t.sample(at, true);
            let (s, c) = yaw.sin_cos();
            for (i, hoof) in m.hooves.iter_mut().enumerate() {
                let side = if i % 2 == 0 { -0.17 } else { 0.17 } * self.size;
                let z = if i < 2 { 0.33 } else { -0.5 } * self.size;
                let p = at + vec2(c * side + s * z, c * z - s * side);
                *hoof = ((t.sample(p, true) - base) / self.size).clamp(-0.17, 0.15);
            }
            if breed.family == 34 {
                m.hooves = [0.; 4];
            }
        }
        Moment { at, yaw, motion: m }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{assets::Assets, content::Rules};

    #[test]
    fn animals_keep_to_their_patch_and_never_jump() {
        let assets = Assets::bundled().unwrap();
        let rules = Rules::read(&assets).unwrap();
        let t = Terrain::load(&assets, &rules).unwrap();
        let mut resting = 0;
        for beast in rules.flock.iter().step_by(23) {
            let breed = &rules.fauna[&beast.kind];
            assert!(rules.pivots.contains_key(&beast.kind));
            let home = vec2(beast.x, beast.z);
            let mut last = beast.moment(breed, 5000., &[], &t);
            for i in 1..900 {
                let now = beast.moment(breed, 5000. + f64::from(i) * 0.1, &[], &t);
                assert!(now.at.distance(home) <= beast.roam + 0.01, "{}", beast.kind);
                // A little over walking pace, while it makes up for the start.
                let step = now.at.distance(last.at);
                assert!(step < breed.speed * 0.17, "{} {step}", beast.kind);
                let turned = (now.yaw - last.yaw + PI).rem_euclid(TAU) - PI;
                assert!(turned.abs() < 0.62, "{} {turned}", beast.kind);
                assert!(now.motion.feed * now.motion.speed < 0.2);
                resting += usize::from(now.motion.rest > 0.9);
                last = now;
            }
        }
        assert!(resting > 100);
    }

    #[test]
    fn livestock_steps_aside_for_a_stranger() {
        let assets = Assets::bundled().unwrap();
        let rules = Rules::read(&assets).unwrap();
        let t = Terrain::load(&assets, &rules).unwrap();
        let hen = rules.flock.iter().find(|a| a.kind == "hen").unwrap();
        let breed = &rules.fauna["hen"];
        let calm = hen.moment(breed, 900., &[], &t);
        let who = calm.at + vec2(0.3, 0.);
        let shy = hen.moment(breed, 900., &[who], &t);
        assert!(shy.at.distance(who) > breed.shy * 0.75);
        assert!(shy.motion.speed > 0.8 && shy.motion.feed < 0.01);
        // Nobody minds a passer-by on the far side of the yard.
        let far = hen.moment(breed, 900., &[calm.at + vec2(9., 0.)], &t);
        assert_eq!(far.at, calm.at);
    }
}
