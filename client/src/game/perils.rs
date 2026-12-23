//! What a danger on the floor of the vault means for this hero, from the very
//! numbers the realm judges it by.
use super::Game;
use crate::net::replication::{Hazard, Peril, Reach};
use glam::{Vec2, vec2};
use std::f32::consts::TAU;

/// The one thing to do next, for the bar above the keys.
pub struct Alarm<'a> {
    pub title: &'a str,
    pub advice: &'static str,
    /// Seconds until it happens, or none for what is happening already.
    pub left: f32,
    pub share: f32,
    /// You are doing it right.
    pub fine: bool,
}

impl Hazard {
    /// Seconds since it woke. Negative while it only warns.
    pub fn age(&self, now: f64) -> f32 {
        (now - self.from) as f32
    }
    pub fn left(&self, now: f64) -> f32 {
        ((self.until - now) as f32).max(0.)
    }
    /// How far its clock has run, from the first warning to the end.
    pub fn share(&self, now: f64) -> f32 {
        let span = (self.until - self.from).max(0.01) as f32;
        (self.age(now) / span).clamp(0., 1.)
    }
    pub fn at(&self) -> Vec2 {
        vec2(self.x, self.z)
    }
    pub fn way(&self) -> Vec2 {
        vec2(self.dx, self.dz)
    }
    /// Where a rolling bell is.
    pub fn front(&self, now: f64) -> Vec2 {
        self.at() + self.way() * self.speed * self.age(now).max(0.)
    }
    /// The way one of the turning arms points.
    pub fn arm(&self, i: usize, now: f64) -> Vec2 {
        let turn = self.turn + self.spin * self.age(now).max(0.);
        let a = turn + i as f32 * TAU / self.arms.max(1) as f32;
        vec2(a.sin(), a.cos())
    }
    pub fn far(&self) -> f32 {
        match self.reach {
            Reach::Span([_, far]) | Reach::Far(far) => far,
        }
    }
}

impl Game {
    /// Where somebody in our party stands right now, on our own screen.
    pub fn standing(&self, id: &str) -> Option<Vec2> {
        if id == self.snapshot.me.id {
            return Some(self.driver.pos);
        }
        let a = self.actors.all.get(id)?;
        (a.hp > 0.).then_some(a.pos)
    }
    /// The middle of a mark, which may follow somebody.
    pub fn middle(&self, h: &Hazard) -> Vec2 {
        self.standing(&h.target).unwrap_or_else(|| h.at())
    }
    fn company(&self) -> impl Iterator<Item = Vec2> + '_ {
        let own = &self.snapshot.me.id;
        let ids = self.snapshot.users.keys().filter(move |id| *id != own);
        ids.filter_map(|id| self.standing(id))
    }
    fn alarm<'a>(&self, h: &'a Hazard, now: f64) -> Option<Alarm<'a>> {
        let me = self.driver.pos;
        let own = &self.snapshot.me.id;
        let middle = self.middle(h);
        let d = me.distance(middle);
        let (age, left) = (h.age(now), h.left(now));
        let (advice, left, fine) = match h.kind {
            Peril::Pool => (d < h.radius && age > -0.8).then_some(("Move out", 0., false))?,
            Peril::Ring => {
                let eta = (d - h.radius) / h.speed - age;
                let comes = d / h.speed < (h.until - h.from) as f32;
                if !comes || !(-0.12..2.4).contains(&eta) {
                    return None;
                }
                let jumped = self.driver.air > 0.;
                match eta {
                    _ if jumped && eta < 0.5 => ("Over it", eta.max(0.), true),
                    ..0.36 => ("Jump now", eta.max(0.), false),
                    _ => ("Jump as it arrives", eta, false),
                }
            }
            Peril::Arms => {
                if d > h.far() || d < 0.4 {
                    return None;
                }
                let mine = (me - middle).to_angle();
                let wide = (h.radius / d).min(1.).asin();
                let eta = (0..h.arms)
                    .map(|i| {
                        // Angles on the map turn the other way round.
                        let gap = (h.arm(i, now).to_angle() - mine) * h.spin.signum();
                        let gap = gap.rem_euclid(TAU);
                        let behind = TAU - gap < wide;
                        if behind { 0. } else { (gap - wide).max(0.) }
                    })
                    .fold(f32::INFINITY, f32::min)
                    / h.spin.abs().max(0.01)
                    + (-age).max(0.);
                (eta < 1.7).then_some(("Keep ahead of the beam", eta, false))?
            }
            Peril::Roll => {
                let delta = me - h.at();
                let along = delta.dot(h.way());
                let aside = delta.perp_dot(h.way()).abs();
                let eta = (along - h.radius) / h.speed - age;
                let ends = (h.until - h.from) as f32 * h.speed + h.radius;
                let hits = aside < h.radius + 0.35 && along < ends;
                (hits && (-0.3..2.6).contains(&eta)).then_some(("Sidestep", eta.max(0.), false))?
            }
            Peril::Blast => (d < h.radius + 0.2).then_some(("Move out", left, false))?,
            Peril::Share => {
                if h.target == *own {
                    let all = self.company().filter(|p| p.distance(me) < h.radius).count();
                    ("Stand with the others", left, all > 0)
                } else if d < h.radius {
                    ("Stay in the circle", left, true)
                } else {
                    ("Get in the circle", left, false)
                }
            }
            Peril::Spread => {
                if h.target == *own {
                    let near = self.company().any(|p| p.distance(me) < h.radius);
                    ("Keep away from the others", left, !near)
                } else if d < h.radius {
                    ("Move away", left, false)
                } else {
                    return None;
                }
            }
            Peril::Mound => {
                if d < h.radius {
                    ("Hold it down", left, true)
                } else if self.company().any(|p| p.distance(middle) < h.radius) {
                    return None;
                } else {
                    ("Stand on a mound", left, false)
                }
            }
            Peril::Tether => {
                if h.target != *own && h.other != *own {
                    return None;
                }
                ("Run apart", left, false)
            }
        };
        Some(Alarm {
            title: &h.title,
            advice,
            left,
            share: h.share(now),
            fine,
        })
    }
    /// The most pressing danger below ground. What is already handled waits.
    pub fn peril(&self) -> Option<Alarm<'_>> {
        let now = self.realm_seconds();
        let all = self.snapshot.me.hazards.iter();
        // Standing on one mound is an answer to all of them.
        let held = self
            .snapshot
            .me
            .hazards
            .iter()
            .any(|h| h.kind == Peril::Mound && self.driver.pos.distance(h.at()) < h.radius);
        all.filter_map(|h| Some((h, self.alarm(h, now)?)))
            .filter(|(h, a)| !(held && h.kind == Peril::Mound && !a.fine))
            .map(|(_, a)| a)
            .min_by(|a, b| a.fine.cmp(&b.fine).then(a.left.total_cmp(&b.left)))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::net::Endpoint;
    use serde_json::{Value, json};

    /// One danger around the origin, at second 100 of the realm.
    fn told(kind: &str, at: Vec2, more: Value) -> Option<(String, f32, bool)> {
        let mut g = Game::new(Endpoint::Local(1));
        let mut h = json!({"id":1,"kind":kind,"x":0,"z":0,"radius":2,
            "from":100,"until":104,"title":"Test"});
        for (key, value) in more.as_object().unwrap() {
            h[key] = value.clone();
        }
        g.snapshot.seconds = 100.;
        g.snapshot.me.id = "me".into();
        g.driver.pos = at;
        g.snapshot.me.hazards = vec![serde_json::from_value(h).unwrap()];
        g.peril().map(|a| (a.advice.to_owned(), a.left, a.fine))
    }
    fn advice(kind: &str, at: Vec2, more: Value) -> String {
        told(kind, at, more).map_or(String::new(), |a| a.0)
    }

    #[test]
    fn advice_follows_the_shape_the_realm_judges() {
        let near = vec2(1., 0.);
        let away = vec2(6., 0.);
        for kind in ["pool", "blast"] {
            assert_eq!(advice(kind, near, json!({})), "Move out");
            assert_eq!(advice(kind, away, json!({})), "");
        }
        assert_eq!(told("mound", near, json!({})).unwrap().2, true);
        assert_eq!(advice("mound", away, json!({})), "Stand on a mound");
        // A wave of seven metres a second.
        let ring = json!({"radius":0.6,"speed":7});
        assert_eq!(advice("ring", vec2(2., 0.), ring.clone()), "Jump now");
        let (text, left, _) = told("ring", vec2(0., 9.), ring.clone()).unwrap();
        assert_eq!(text, "Jump as it arrives");
        assert!((left - 1.2).abs() < 0.01, "{left}");
        assert_eq!(advice("ring", vec2(0., 40.), ring), "");
        let roll = json!({"radius":1.5,"speed":8,"dx":1,"dz":0});
        assert_eq!(advice("roll", vec2(8., 0.4), roll.clone()), "Sidestep");
        assert_eq!(advice("roll", vec2(8., 3.), roll.clone()), "");
        assert_eq!(advice("roll", vec2(-4., 0.), roll), "");
        for (target, other, want) in [("me", "you", "Run apart"), ("a", "b", "")] {
            let marks = json!({"target":target,"other":other,"reach":15});
            assert_eq!(advice("tether", near, marks), want);
        }
        assert_eq!(
            told("spread", near, json!({"target":"me"})).unwrap().2,
            true
        );
        let mine = told("share", near, json!({"target":"me"})).unwrap();
        assert_eq!((mine.0.as_str(), mine.2), ("Stand with the others", false));
    }

    #[test]
    fn a_turning_beam_warns_whoever_it_is_coming_for() {
        for spin in [0.5f32, -0.5] {
            let arms =
                |turn: f32| json!({"radius":0.95,"arms":1,"turn":turn,"spin":spin,"reach":[0,20]});
            // The beam points south at first. It reaches this hero half a
            // radian later, less the half of its width.
            let coming = vec2((spin.signum() * 0.5).sin(), 0.5f32.cos()) * 10.;
            let (_, left, _) = told("arms", coming, arms(0.)).unwrap();
            assert!((left - 0.81).abs() < 0.02, "{left}");
            // It has just gone by here, and there is nothing ahead of it.
            let passed = vec2((-spin.signum() * 0.5).sin(), 0.5f32.cos()) * 10.;
            assert!(told("arms", passed, arms(0.)).is_none());
            assert_eq!(told("arms", vec2(0., 10.), arms(0.)).unwrap().1, 0.);
            assert!(told("arms", vec2(0., 25.), arms(0.)).is_none());
        }
    }
}
