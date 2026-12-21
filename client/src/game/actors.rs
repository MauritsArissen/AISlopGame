use super::{
    movement::Driver,
    playback::{Playback, Sample, Track},
};
use crate::{
    actors::{Look, pose::Motion},
    content::Rules,
    net::replication::Snapshot,
    terrain::Terrain,
};
use glam::{Vec2, Vec3, vec2, vec3};
use std::collections::BTreeMap;

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Role {
    Player,
    Npc,
    Pet,
    Foe,
    Resource(usize),
    Landmark,
    Waystone,
}
impl Role {
    pub fn interactable(self) -> bool {
        matches!(
            self,
            Self::Npc | Self::Resource(_) | Self::Landmark | Self::Waystone
        )
    }
}
pub struct Actor {
    pub id: String,
    pub name: String,
    pub role: Role,
    pub look: Option<Look>,
    pub pos: Vec2,
    history: Track,
    pub y: f32,
    pub lift: f32,
    pub angle: f32,
    pub hp: f32,
    pub max_hp: f32,
    pub level: u32,
    pub energy: f32,
    pub moving: bool,
    pub motion: Motion,
    pub flash: f32,
    pub fall: f32,
    pub barrier: f32,
    stamp: u64,
}
impl Actor {
    fn display(&mut self, frame: Sample) {
        self.pos = frame.pos;
        self.angle = frame.angle;
        self.lift = frame.lift;
        self.moving = frame.walking;
        if self.motion.jump > 0. && frame.air <= 0. {
            self.motion.land = 1.;
        }
        self.motion.jump = frame.air;
    }
    pub fn location(&self) -> Vec3 {
        vec3(self.pos.x, self.y + self.lift, self.pos.y)
    }
    pub fn height(&self, r: &Rules) -> f32 {
        match &self.look {
            Some(a) => {
                if self.motion.mounted {
                    2.94
                } else if a.beast(r) {
                    1.62 * a.size(r)
                } else {
                    2.32 * a.size(r)
                }
            }
            None => match self.role {
                Role::Resource(_) => 1.,
                _ => 2.68,
            },
        }
    }
    pub fn active(&self) -> bool {
        self.hp > 0. || self.role.interactable()
    }
}
#[derive(Default)]
pub struct Actors {
    pub all: BTreeMap<String, Actor>,
    stamp: u64,
    pub near: Option<String>,
    playback: Playback,
}
impl Actors {
    fn update(
        &mut self,
        terrain: &Terrain,
        id: &str,
        name: &str,
        role: Role,
        sample: Sample,
        look: Option<Look>,
    ) -> &mut Actor {
        let Sample { pos, angle, .. } = sample;
        let a = self.all.entry(id.to_owned()).or_insert_with(|| Actor {
            id: id.into(),
            name: name.into(),
            role,
            look: None,
            pos,
            history: Track::default(),
            y: terrain.sample(pos, true),
            lift: 0.,
            angle,
            hp: 0.,
            max_hp: 0.,
            level: 1,
            energy: 0.,
            moving: false,
            motion: Motion {
                t: id.bytes().fold(0., |s, b| s + (b as f32) * 0.491) % 29.,
                ..Default::default()
            },
            flash: 0.,
            fall: 0.,
            barrier: 0.,
            stamp: 0,
        });
        a.stamp = self.stamp;
        if matches!(role, Role::Player | Role::Foe | Role::Pet) && a.history.record(sample) {
            a.display(sample);
            a.y = terrain.sample(pos, true);
        }
        a.look = look;
        if matches!(role, Role::Resource(_)) && terrain.at(pos).floor < -0.48 {
            a.y = -0.48
        }
        a
    }
    pub fn sync(&mut self, s: &Snapshot, r: &Rules, t: &Terrain) {
        self.stamp += 1;
        let time = s.seconds;
        self.playback.receive(time);
        let p = s.me.pos();
        for v in s.users.values() {
            let a = self.update(
                t,
                &v.id,
                &v.name,
                Role::Player,
                Sample {
                    time,
                    pos: v.pos(),
                    angle: v.angle,
                    lift: v.lift,
                    vy: v.vy,
                    air: v.jump,
                    walking: v.walk,
                    warp: v.warp,
                },
                Some(v.look()),
            );
            a.hp = v.hp;
            a.max_hp = v.max_hp;
            a.level = v.level;
            a.energy = v.energy;
            a.barrier = v.barrier;
            a.motion.mounted = v.mounted;
            a.motion.fighting = v.combat;
            a.motion.working = v.id == s.me.id && s.me.gather.is_some();
            if let Some(pet) = &v.pet {
                let b = self.update(
                    t,
                    &pet.id,
                    &format!("{}’s echo", v.name),
                    Role::Pet,
                    Sample {
                        time,
                        walking: pet.walk,
                        ..Sample::at(vec2(pet.x, pet.z), pet.angle)
                    },
                    Some(Look::creature("spirit")),
                );
                b.hp = pet.hp;
            }
        }
        for e in s.foes.values() {
            let Some(info) = r.beasts.get(&e.kind) else {
                continue;
            };
            let a = self.update(
                t,
                &e.id,
                &info.0,
                Role::Foe,
                Sample {
                    time,
                    walking: e.walking,
                    ..Sample::at(e.pos, e.angle)
                },
                Some(Look::creature(&e.kind)),
            );
            a.hp = e.hp;
            a.max_hp = info.3 as f32;
            a.level = info.2;
            a.motion.fighting = !e.victim.is_empty();
        }
        for n in &r.npcs {
            if n.pos().distance_squared(p) > 55. * 55. {
                continue;
            }
            self.update(
                t,
                &n.id,
                &n.name,
                Role::Npc,
                Sample::at(n.pos(), n.angle.unwrap_or_else(|| (-n.x * 0.25).atan())),
                Some(Look::npc(n)),
            );
        }
        for (sites, role) in [
            (&r.landmarks, Role::Landmark),
            (&r.waystones, Role::Waystone),
        ] {
            for n in sites {
                if n.pos().distance_squared(p) > 55. * 55. {
                    continue;
                }
                self.update(t, &n.id, &n.name, role, Sample::at(n.pos(), 0.), None);
            }
        }
        for (i, n) in r.nodes.iter().enumerate() {
            if p.distance_squared(n.pos()) > 48. * 48. || s.depleted.contains(&i) {
                continue;
            }
            self.update(
                t,
                &format!("n{i}"),
                &r.items[&n.kind].name,
                Role::Resource(i),
                Sample::at(n.pos(), 0.),
                None,
            );
        }
        self.all.retain(|_, a| a.stamp == self.stamp);
    }
    pub fn tick(&mut self, s: &Snapshot, d: &Driver, t: &Terrain, dt: f32) {
        let factor = 1. - (-dt * 13.).exp();
        let playhead = self.playback.advance(dt);
        let mut best = 4.75;
        let mut near = None;
        for a in self.all.values_mut() {
            if a.id == s.me.id {
                a.pos = d.pos;
                a.angle = d.angle;
                a.motion.jump = d.air;
                a.motion.land = d.land_weight;
                a.lift = d.lift;
                a.moving = d.moving();
            } else if let Some(frame) = a.history.sample(playhead) {
                a.motion.land = (a.motion.land - dt * 5.7).max(0.);
                a.display(frame);
            }
            if a.look.is_some() {
                let v = &mut a.motion;
                v.t += dt;
                v.speed += (a.moving as u8 as f32 - v.speed) * factor;
                v.phase +=
                    dt * if v.mounted {
                        13.
                    } else if a.role == Role::Foe {
                        9.6
                    } else {
                        11.2
                    } * v.speed;
                v.cast = (v.cast - dt * 1.68).max(0.);
                a.flash = (a.flash - dt * 3.2).max(0.);
                a.fall = (a.fall + if !a.active() { dt * 1.7 } else { -dt * 3. }).clamp(0., 1.);
                a.y += (t.sample(a.pos, true) - a.y) * (1. - (-dt * 30.).exp());
            }
            if a.role.interactable() {
                let distance = a.pos.distance(d.pos);
                if distance < best {
                    best = distance;
                    near = Some(a.id.clone())
                }
            }
        }
        self.near = near;
    }
}
