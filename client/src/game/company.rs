//! Cosmetic animals do not enter the targeting list, block a door or inherit
//! a combat pet's threat. Every viewer follows the same owner's movement
//! track and runs a short local walk cycle for the animal by their side.
use super::movement::mix_angle;
use crate::{
    actors::{Look, pose::Motion},
    content::{Guild, Rules},
    terrain::Terrain,
};
use glam::{Vec2, Vec3, vec2, vec3};
use std::collections::VecDeque;

pub struct Companion {
    pub id: String,
    pub look: Look,
    pub pos: Vec2,
    pub angle: f32,
    pub scale: f32,
    pub motion: Motion,
    pub mesh: String,
    pub floor: f32,
    y: f32,
    vy: f32,
    last: Vec2,
    route: VecDeque<Vec2>,
    delay: f32,
    velocity: f32,
    side: f32,
}

impl Companion {
    pub fn new(
        o: &Guild,
        r: &Rules,
        t: &Terrain,
        owner: Vec2,
        angle: f32,
        mounted: bool,
        seed: f32,
    ) -> Self {
        let look = Look::creature(&o.species);
        let size = match o.species.as_str() {
            "doe" | "ram" => 0.416,
            "plume" => 0.437,
            "moth" => 0.396,
            "lapis" | "crab" => 0.577,
            "fisher" => 0.609,
            "vine" => 0.491,
            "wolf" => 0.558,
            "gander" => 0.481,
            _ => 0.517,
        };
        let mut a = Self {
            id: o.friend.clone(),
            mesh: format!("friend/{}", o.friend),
            scale: size,
            angle,
            pos: owner,
            last: owner,
            floor: 0.,
            y: 0.,
            vy: 0.,
            route: VecDeque::new(),
            delay: 0.,
            velocity: 0.,
            side: 1.,
            motion: Motion {
                t: seed,
                pace: crate::actors::pace(r.beasts[&o.species].1),
                span: size,
                ..Default::default()
            },
            look,
        };
        a.settle(t, owner, angle, mounted, t.sample(owner, true));
        a
    }
    pub fn location(&self) -> Vec3 {
        let fly = if self.look.kind == "moth" {
            0.612 + 0.086 * (self.motion.t * 3.23).sin()
        } else {
            0.
        };
        vec3(self.pos.x, self.y + fly, self.pos.y)
    }
    fn settle(&mut self, t: &Terrain, owner: Vec2, angle: f32, mounted: bool, base: f32) {
        self.last = owner;
        self.pos = self.beside(t, owner, angle, mounted, base);
        self.angle = angle;
        self.route.clear();
        self.floor = t.support_below(self.pos, t.sample(self.pos, true), base);
        self.y = self.floor;
        self.vy = 0.;
        self.velocity = 0.;
        self.delay = 0.;
        self.motion.speed = 0.;
    }
    fn beside(&mut self, t: &Terrain, owner: Vec2, angle: f32, mounted: bool, base: f32) -> Vec2 {
        let (s, c) = angle.sin_cos();
        let mut best = owner;
        let mut score = 0.;
        // In tight turns take the unoccupied side. Never step down from
        // the deck of a bridge just to stay in formation.
        for side in [self.side, -self.side, 0.] {
            let target = owner + vec2(c, -s) * side * if mounted { 1.24 } else { 0.988 }
                - vec2(s, c)
                    * if side == 0. {
                        if mounted { 2.1 } else { 1.03 }
                    } else if mounted {
                        0.68
                    } else {
                        0.26
                    };
            let mut here = owner;
            t.step(&mut here, target - owner, base);
            let d = here.distance(owner);
            if (t.support_below(here, t.sample(here, true), base) - base).abs() > 0.72 {
                continue;
            }
            if d > score {
                best = here;
                score = d;
                if side != 0. {
                    self.side = side;
                }
            }
            if d > 0.79 {
                break;
            }
        }
        best
    }
    pub fn follow(
        &mut self,
        t: &Terrain,
        owner: Vec2,
        angle: f32,
        mounted: bool,
        dt: f32,
        lift: f32,
    ) {
        let ground = t.sample(owner, true);
        let roof = t.roof(owner).filter(|r| ground + lift >= r.top - 0.03);
        let base = roof.map_or(ground, |r| r.top);
        if self.last.distance_squared(owner) > 36.
            || self.pos.distance_squared(owner) > 144.
            || roof.is_some_and(|r| self.y < r.bottom - 0.03)
            || self.delay > 1.45
        {
            self.settle(t, owner, angle, mounted, base);
        }
        if dt <= 0. {
            return;
        }
        let dt = dt.min(0.12);
        self.motion.t += dt;
        if self.last.distance_squared(owner) > 0.28 * 0.28 {
            if self.route.len() >= 40 {
                self.route.pop_front();
            }
            self.route.push_back(self.last);
            self.last = owner;
        }
        let target = self.beside(t, owner, angle, mounted, base);
        let mut to = target - self.pos;
        let range = to.length();
        // Keep a short track of the owner's footsteps. Use it through
        // narrow doorframes and around corners if a direct line is blocked.
        if range > 0.03 {
            let mut test = self.pos;
            t.step(&mut test, to, self.y);
            if test.distance_squared(target) < 0.0064 {
                while self.route.len() > 2 {
                    self.route.pop_front();
                }
            } else {
                while self
                    .route
                    .front()
                    .is_some_and(|p| p.distance_squared(self.pos) < 0.11)
                {
                    self.route.pop_front();
                }
                if let Some(next) = self.route.front() {
                    to = *next - self.pos;
                }
            }
        }
        let d = to.length();
        let speed = ((d - 0.056).max(0.) * 4.7).min(if mounted { 13.9 } else { 9.25 });
        self.velocity += (speed - self.velocity) * (1. - (-dt * 13.).exp());
        let delta = to.normalize_or_zero() * (self.velocity * dt).min(d);
        let old = self.pos;
        self.y = t.step(&mut self.pos, delta, self.y);
        let moved = self.pos.distance(old);
        if d > 0.41 && moved < dt * 0.144 {
            self.delay += dt;
        } else {
            self.delay = 0.;
        }
        let heading = if moved > 0.001 && d > 0.092 {
            let v = self.pos - old;
            v.x.atan2(v.y)
        } else {
            angle
        };
        self.angle = mix_angle(
            self.angle,
            heading,
            1. - (-dt * if d > 0.15 { 13. } else { 3.4 }).exp(),
        );
        self.floor = t.sample(self.pos, true);
        self.floor = t.support_below(self.pos, self.floor, self.y);
        let support = self.floor;
        // Follow over low hedges and benches. Gravity is independent of
        // the rider's vertical animation.
        if self.delay > 0.15 && self.y <= support + 0.01 && self.vy <= 0. {
            self.vy = 7.25;
        }
        self.vy -= 20.8 * dt;
        self.y += self.vy * dt;
        if self.y < support {
            self.y = support;
            self.vy = 0.;
        }
        self.motion.advance(moved, dt, moved > dt * 0.072, true);
        let (s, c) = self.angle.sin_cos();
        for i in 0..4 {
            let x = if i % 2 == 0 { -0.16 } else { 0.16 };
            let z = if i >= 2 { -0.48 } else { 0.39 };
            let spot = self.pos + vec2(x * c + z * s, z * c - x * s) * self.scale;
            let step = ((t.support_below(spot, t.sample(spot, true), self.floor) - self.floor)
                / self.scale)
                .clamp(-0.16, 0.16);
            self.motion.hooves[i] += (step - self.motion.hooves[i]) * (1. - (-dt * 12.).exp());
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::assets::Assets;
    #[test]
    fn friends_walk_through_each_door_without_cutting_the_walls() {
        let assets = Assets::bundled().unwrap();
        let r = Rules::read(&assets).unwrap();
        let t = Terrain::load(&assets, &r).unwrap();
        for room in &r.rooms {
            let floor = r
                .buildings
                .iter()
                .find(|b| b.room == room.id && b.kind == "floor")
                .unwrap();
            let out = vec2(floor.yaw.sin(), floor.yaw.cos()).round();
            let mid = vec2(room.x, room.z) + out * vec2(room.w, room.d) * 0.5;
            let angle = floor.yaw + std::f32::consts::PI;
            let mut f = Companion::new(&r.guilds[3], &r, &t, mid + out * 1.6, angle, false, 1.);
            for i in 0..140 {
                let owner = mid + out * (1.6 - (i as f32 * 0.073).min(3.47));
                let prev = f.pos;
                f.follow(&t, owner, angle, false, 1. / 60., 0.);
                assert!(f.pos.distance(prev) < 0.17, "jump at door {}", room.id);
                assert!(
                    !t.blocked(f.pos, 0.30, f.y + 0.02),
                    "wall at door {}",
                    room.id
                );
            }
            assert!(room.contains(f.pos), "left outside {}", room.id);
        }
    }
    #[test]
    fn friends_share_the_rooftop_above_a_cottage() {
        let assets = Assets::bundled().unwrap();
        let r = Rules::read(&assets).unwrap();
        let t = Terrain::load(&assets, &r).unwrap();
        let owner = r
            .waystones
            .iter()
            .find(|s| s.id == "way_rose")
            .unwrap()
            .pos()
            + vec2(-36., 22.);
        let deck = t.roof(owner).unwrap();
        let mut f = Companion::new(&r.guilds[3], &r, &t, owner, 0., false, 1.);
        for _ in 0..60 {
            f.follow(
                &t,
                owner,
                0.,
                false,
                1. / 60.,
                deck.top - t.sample(owner, true),
            );
            assert!((f.y - t.roof(f.pos).unwrap().top).abs() < 0.03);
        }
    }
    #[test]
    fn friends_reach_rest_follow_turns_and_reset_on_warp() {
        let r = Rules::read(&Assets::bundled().unwrap()).unwrap();
        let t = Terrain::level_ground();
        for o in &r.guilds {
            let mut owner = Vec2::ZERO;
            let mut f = Companion::new(o, &r, &t, owner, 0., false, 1.);
            assert!(f.pos.distance(owner) > 0.8);
            for _ in 0..120 {
                owner.y += 0.083;
                f.follow(&t, owner, 0., false, 1. / 60., 0.);
                assert!(f.pos.distance(owner) < 2.);
            }
            assert!(f.motion.speed > 0.94);
            for _ in 0..150 {
                f.follow(&t, owner, 2.4, false, 1. / 60., 0.);
            }
            assert!(f.motion.speed < 0.01);
            assert!((0.82..1.24).contains(&f.pos.distance(owner)));
            owner = vec2(12., -17.);
            f.follow(&t, owner, 0., true, 0.016, 0.);
            assert!(f.pos.distance(owner) < 1.9);
            assert!(f.look.animate(&r, f.motion).iter().all(|m| m.is_finite()));
        }
    }
}
