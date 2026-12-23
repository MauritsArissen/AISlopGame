use super::{
    movement::Driver,
    playback::{Playback, Sample, Track},
};
use crate::{
    actors::{Look, combat, moves, pose::Motion},
    content::{Ability, Act, Rules},
    net::replication::{Casting, Snapshot},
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
    pub companion: Option<Box<super::company::Companion>>,
    pub pos: Vec2,
    history: Track,
    pub y: f32,
    pub lift: f32,
    pub angle: f32,
    /// Where a player looks. The legs may be running another way.
    heading: f32,
    lean: f32,
    home_angle: f32,
    itinerant: bool,
    pub local_guide: bool,
    pub workplace: usize,
    pub reachable: bool,
    pub hp: f32,
    pub max_hp: f32,
    pub level: u32,
    pub energy: f32,
    pub max_mana: f32,
    pub moving: bool,
    /// Seconds since the last blow or spell.
    idle: f32,
    /// The weapon stays out until it is put away by hand.
    drawn: bool,
    pub motion: Motion,
    pub lootable: bool,
    pub flash: f32,
    pub impact: f32,
    pub collapse: f32,
    pub fall: f32,
    pub barrier: f32,
    /// Nobody but friends can see them.
    pub unseen: bool,
    pub casting: Option<Casting>,
    /// Phase at which the gesture waits for a slow spell. Zero when free.
    pub brace: f32,
    /// Seconds until the latest spell leaves the hand.
    pub launch: f32,
    /// The light of the ability in hand, for the trail behind the blade.
    pub tint: Option<crate::content::Tint>,
    /// Blows so far. The next one comes from another side.
    pub(super) swings: usize,
    relax: bool,
    pub(super) cues: super::cues::Cues,
    stamp: u64,
}
impl Actor {
    /// Start, hold or let go of the gesture that belongs to an ability.
    pub fn perform(&mut self, spell: &Ability, begin: bool) -> f32 {
        let stance = self.look.as_ref().map_or(0, Look::stance);
        let held = std::mem::take(&mut self.brace);
        self.motion.spell = combat::slot(spell.act, stance);
        self.swings = self.swings.wrapping_add(1);
        self.motion.gesture = moves::find(&spell.pose, stance, self.swings);
        let own = (self.motion.gesture > 0).then(|| moves::get(self.motion.gesture));
        self.tint = Some(spell.tint);
        self.relax = false;
        if begin || held == 0. {
            self.motion.cast = 1.
        }
        if begin || spell.act == Act::Channel {
            self.brace = own.map_or_else(|| combat::brace(spell.act, stance), |m| m.hold)
        }
        let from = if begin { 0. } else { held };
        self.launch = own.map_or_else(
            || combat::launch(spell.act, stance, from),
            |m| m.span * (m.release - from).max(0.03),
        );
        from
    }
    fn gesture(&mut self, dt: f32) {
        let volley = self.casting.is_some_and(|c| c.3)
            && self.look.as_ref().is_some_and(|l| l.stance() == 3);
        let step = dt / combat::span(&self.motion) * if volley { 0.51 } else { 1. };
        let v = &mut self.motion;
        if self.relax {
            // A broken spell sinks back instead of being thrown.
            v.cast += step * 1.4;
            if v.cast >= 1. {
                v.cast = 0.;
                self.relax = false;
            }
            return;
        }
        v.cast = (v.cast - step).max(0.);
        if self.brace == 0. {
            return;
        }
        if volley {
            // An arrow every half second for as long as the volley lasts.
            if v.cast < 0.42 {
                v.cast = 0.84
            }
        } else {
            v.cast = v.cast.max(1. - self.brace)
        }
    }
    /// Draw the weapon, or put it away before the few seconds are over.
    pub fn sheathe(&mut self) {
        self.drawn = self.motion.sheathed > 0.5;
        self.idle = 9.;
    }
    /// Turn the hips along the path of a player who strafes or backs up.
    fn stride(&mut self, from: Vec2, dt: f32) {
        let moved = self.pos - from;
        let mut goal = 0.;
        let mut back = 0.;
        if self.moving && dt > 0. && moved.length() > dt * 0.4 {
            let d = moved.x.atan2(moved.y) - self.heading;
            let mut d = d.sin().atan2(d.cos());
            if d.abs() > 1.75 {
                back = 1.;
                d -= d.signum() * std::f32::consts::PI;
            }
            goal = d.clamp(-1.18, 1.18);
        }
        let v = &mut self.motion;
        self.lean += (goal - self.lean) * (1. - (-dt * 11.).exp());
        v.back += (back - v.back) * (1. - (-dt * 14.).exp());
        v.twist = if v.mounted { 0. } else { -self.lean };
        self.angle = self.heading + self.lean;
    }
    /// Weapons come out for a fight and go on the back a few seconds after.
    fn arm(&mut self, dt: f32) {
        if self.role != Role::Player {
            return;
        }
        let v = &mut self.motion;
        let busy = v.fighting || v.cast > 0. || self.casting.is_some();
        self.idle = if busy { 0. } else { self.idle + dt };
        let goal = (self.idle > 4.5 && !self.drawn) as u8 as f32;
        v.sheathed += (goal - v.sheathed).clamp(-dt / 0.26, dt / 0.45);
    }
    fn display(&mut self, frame: Sample, terrain: &Terrain) {
        self.pos = frame.pos;
        self.angle = frame.angle;
        self.heading = frame.angle;
        self.lift = if frame.air > 0. || frame.lift > 0. {
            (frame.floor + frame.lift - terrain.sample(frame.pos, true)).max(0.)
        } else {
            0.
        };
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
                    3.05
                } else if let Some(wight) = r.wights.get(&a.kind) {
                    wight.1 * wight.2
                } else if a.beast(r) {
                    (match a.kind.as_str() {
                        "doe" => 2.17,
                        "roe" | "memoria" | "stag" | "hart" => 2.514,
                        "fisher" | "lutra" => 1.262,
                        "marten" => 1.358,
                        "vixen" | "silverfox" | "mayor" => 1.551,
                        "dung" | "lapis" | "bailiff" | "silkback" => 1.397,
                        "lancer" | "plume" | "sunbird" | "pretender" => 2.354,
                        "krait" | "vine" | "mirage" | "ouro" => 1.864,
                        "moth" | "couture" | "lanternfly" => 2.26,
                        "reeve" | "gander" => 2.03,
                        "crab" | "hermit" | "fiddler" => 1.19,
                        "rime" | "thorn" | "orchard" | "ram" | "flue" | "copperhorn" => 2.01,
                        "tunnelrat" | "foreman" => 1.83,
                        "gill" | "deepgill" | "brinejaw" => 1.66,
                        "cairn" | "clinker" | "colossus" => 1.99,
                        "cutpurse" | "howler" | "tatterqueen" | "ogre" | "mireogre"
                        | "frostogre" | "ogrelord" | "squire" | "oarsman" | "halfgone"
                        | "rootkin" | "frostbark" | "grandfather" => 2.27,
                        "mourner" | "acolyte" | "verger" | "bearer" => 2.24,
                        "digger" => 1.27,
                        "wick" => 1.52,
                        "votive" => 1.78,
                        "tallow" => 2.72,
                        "sexton" => 2.42,
                        "unrung" => 2.8,
                        kind => match r.beasts.get(kind).map_or(12, |b| b.1) {
                            27 => 1.25,
                            28 | 29 => 1.62,
                            30 => 1.94,
                            31 => 0.98,
                            32 => 2.31,
                            _ => 1.68,
                        },
                    }) * a.size(r)
                } else {
                    let h = match a.kind.as_str() {
                        "" => 2.32,
                        "cantor" | "king" | "index" | "wickless" | "queen" | "redmast" => 2.681,
                        "guard" | "weaver" | "choir" | "echo" | "shade" => 2.478,
                        _ => 2.32,
                    };
                    h * a.size(r)
                }
            }
            None => match self.role {
                Role::Resource(_) => 1.,
                _ => 2.68,
            },
        }
    }
    pub fn can_interact(&self, in_combat: bool) -> bool {
        self.lootable
            || self.role.interactable() && !(in_combat && matches!(self.role, Role::Resource(_)))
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
            companion: None,
            pos,
            history: Track::default(),
            y: terrain.sample(pos, true),
            lift: 0.,
            angle,
            heading: angle,
            lean: 0.,
            home_angle: angle,
            itinerant: false,
            local_guide: false,
            workplace: 0,
            reachable: false,
            hp: 0.,
            max_hp: 0.,
            level: 1,
            energy: 0.,
            max_mana: 1.,
            moving: false,
            idle: 9.,
            drawn: false,
            motion: Motion {
                sheathed: (role == Role::Player) as u8 as f32,
                t: id.bytes().fold(0., |s, b| s + (b as f32) * 0.491) % 29.,
                ..Default::default()
            },
            lootable: false,
            flash: 0.,
            impact: 0.,
            collapse: 0.,
            fall: 0.,
            barrier: 0.,
            unseen: false,
            casting: None,
            brace: 0.,
            launch: 0.,
            tint: None,
            swings: 0,
            relax: false,
            cues: Default::default(),
            stamp: 0,
        });
        a.stamp = self.stamp;
        if matches!(role, Role::Player | Role::Foe | Role::Pet) && a.history.record(sample) {
            a.display(sample, terrain);
            a.y = terrain.sample(pos, true);
        }
        a.look = look;
        if matches!(role, Role::Resource(_)) && terrain.at(pos).floor() < -0.48 {
            a.y = -0.48
        }
        a
    }
    pub fn sync(&mut self, s: &Snapshot, r: &Rules, t: &Terrain) {
        self.stamp += 1;
        let time = s.seconds;
        self.playback.receive(time);
        let p = s.me.pos();
        let copy = s.me.delve.as_ref().map_or(0, |d| d.id);
        for v in s.users.values() {
            // Another party walks the same halls, but in a copy of its own.
            if v.delve != copy && v.id != s.me.id {
                continue;
            }
            let shape = v.buffs.keys().find_map(|id| r.shapes.get(id));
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
                    floor: t.sample(v.pos(), true),
                    vy: v.vy,
                    air: v.jump,
                    walking: v.walk,
                    warp: v.warp,
                },
                Some(match shape {
                    Some(kind) => Look {
                        kind: kind.clone(),
                        ..v.look()
                    },
                    None => v.look(),
                }),
            );
            // Another body walks on other legs.
            (a.motion.pace, a.motion.span) = match shape {
                Some(kind) => (
                    crate::actors::pace(r.family(kind)),
                    crate::actors::bulk(kind, r),
                ),
                None => (0., 0.),
            };
            a.unseen = v.buffs.keys().any(|id| r.buffs[id]["fade"] == true);
            a.hp = v.hp;
            a.max_hp = v.max_hp;
            a.level = v.level;
            a.energy = v.energy;
            a.max_mana = v.max_mana.max(1.);
            a.barrier = v.barrier;
            a.motion.mounted = v.mounted;
            let channel = a.casting.is_some_and(|c| c.3);
            a.casting = v.casting;
            match v.casting.and_then(|c| r.ability(c.0)) {
                // They were already casting when they came into view.
                Some(spell) if a.brace == 0. && a.motion.cast == 0. => {
                    a.perform(spell, true);
                }
                None if a.brace > 0. => {
                    a.brace = 0.;
                    a.relax = !channel;
                }
                _ => {}
            }
            // Do not put companions in the actor map. They share the owner’s
            // visibility and cannot acquire a target or absorb an attack.
            if v.hp <= 0. || v.companion.is_empty() || v.pos().distance_squared(p) > 38. * 38. {
                a.companion = None;
            } else if a.companion.as_ref().is_none_or(|f| f.id != v.companion) {
                a.companion = r.guilds.iter().find(|o| o.friend == v.companion).map(|o| {
                    Box::new(super::company::Companion::new(
                        o, r, t, a.pos, a.angle, v.mounted, a.motion.t,
                    ))
                });
            }
            a.motion.fighting = v.combat;
            a.motion.work = v.work.and_then(|(i, duration, start)| {
                let node = r
                    .nodes
                    .get(i)
                    .or_else(|| r.npcs.get(i.checked_sub(r.nodes.len())?))?;
                Some(crate::actors::trades::Activity::new(
                    node,
                    duration,
                    (time - start) as f32,
                ))
            });
            for h in &v.helpers {
                let Some((kind, name, _)) = r.callers.get(&h.1) else {
                    continue;
                };
                let look = if kind.is_empty() {
                    v.look()
                } else {
                    Look::creature(kind)
                };
                let b = self.update(
                    t,
                    &h.0,
                    &format!("{}’s {name}", v.name),
                    Role::Pet,
                    Sample {
                        time,
                        walking: h.7 > 0,
                        ..Sample::at(h.pos(), h.4)
                    },
                    Some(look),
                );
                b.hp = h.5;
                b.max_hp = h.6;
                b.level = v.level;
                if !kind.is_empty() {
                    b.motion.pace = crate::actors::pace(r.family(kind));
                    b.motion.span = crate::actors::bulk(kind, r);
                }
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
            a.lootable = e.hp <= 0. && s.me.loot.contains_key(&e.id);
            a.max_hp = info.3 as f32;
            if let Some(d) = &s.me.delve {
                let part = if e.kind == "votive" && d.size > 3 {
                    2. / 3.
                } else {
                    1.
                };
                a.max_hp = (a.max_hp * d.health * part).round().max(e.hp);
            }
            a.level = info.2;
            a.motion.fighting = !e.victim.is_empty();
            a.motion.pace = crate::actors::pace(info.1);
            a.motion.span = a.look.as_ref().map_or(1., |a| a.size(r));
        }
        for (id, x, z, angle, walking) in &s.post {
            let Some(n) = r.couriers.iter().chain(&r.walkers).find(|n| &n.id == id) else {
                continue;
            };
            let sample = Sample {
                time,
                walking: *walking,
                ..Sample::at(vec2(*x, *z), *angle)
            };
            let a = self.update(t, id, &n.name, Role::Npc, sample, Some(Look::npc(n)));
            a.itinerant = true;
            a.local_guide = !n.directions.is_empty();
            a.motion.span = 1.075;
            if a.history.record(sample) {
                a.display(sample, t);
                a.y = t.sample(a.pos, true);
            }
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
            )
            .workplace = n.room;
        }
        for (sites, role) in [
            (&r.landmarks, Role::Landmark),
            (&r.vault.inscriptions, Role::Landmark),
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
        let mut best = f32::INFINITY;
        let mut near = None;
        let lift = d.visible_lift(t);
        for a in self.all.values_mut() {
            let previous = a.pos;
            // Keep the keyboard hint, targeted use, click and ongoing
            // conversations on the same side of each wall as the player.
            a.reachable = false;
            if a.id == s.me.id {
                a.pos = d.pos;
                a.heading = d.angle;
                a.motion.jump = d.air;
                a.motion.land = d.land_weight;
                a.lift = d.visible_lift(t);
                a.moving = d.moving();
            } else if a.role == Role::Npc && !a.itinerant {
                // A glance precedes the turn. Keep passers-by outside the
                // conversation radius from spinning a whole street around.
                let to = d.pos - a.pos;
                let range = to.length();
                a.reachable = range <= 5.1 && t.sight(d.pos, lift, a.pos);
                let focus = if !a.reachable {
                    0.
                } else if range < 3.65 {
                    1.
                } else if range > 5.1 {
                    0.
                } else {
                    a.motion.attention.round()
                };
                a.motion.attention += (focus - a.motion.attention) * (1. - (-dt * 5.2).exp());
                let follow = a.motion.attention;
                let angle = if range < 0.44 {
                    a.angle
                } else {
                    to.x.atan2(to.y)
                };
                let target = if focus > 0. { angle } else { a.home_angle };
                let delta = super::movement::mix_angle(a.angle, target, 1.) - a.angle;
                let step = if focus > 0. { 2.15 } else { 1.25 };
                let slack = if focus > 0. { 0.18 } else { 0. };
                let turn = (delta - delta.clamp(-slack, slack)) * (1. - (-dt * 3.4).exp());
                a.angle =
                    (a.angle + turn.clamp(-step * dt, step * dt)).rem_euclid(std::f32::consts::TAU);
                let glance = (super::movement::mix_angle(a.angle, angle, 1.) - a.angle)
                    .clamp(-0.88, 0.88)
                    * follow;
                a.motion.gaze += (glance - a.motion.gaze) * factor;
            } else if let Some(frame) = a.history.sample(playhead) {
                a.motion.land = (a.motion.land - dt * 5.7).max(0.);
                a.display(frame, t);
            }
            if a.role == Role::Player {
                a.stride(previous, dt);
                if a.motion.pace > 0. {
                    // Four legs do not strafe. The whole body turns.
                    a.motion.twist = 0.;
                }
            }
            if a.look.is_some() {
                let v = &mut a.motion;
                let prep = if let Some(cast) = s.foes.get(&a.id).and_then(|e| e.cast.as_ref()) {
                    0.53 + 0.47 * cast.progress(0.)
                } else {
                    0.
                };
                v.windup += (prep - v.windup) * factor;
                v.t += dt;
                if let Some(task) = &mut v.work {
                    task.elapsed = (task.elapsed + dt).min(task.duration);
                }
                v.advance(
                    a.pos.distance(previous),
                    dt,
                    a.moving,
                    v.pace > 0.,
                );
                if matches!(a.role, Role::Player | Role::Npc) {
                    let lateral = vec2(a.angle.cos(), -a.angle.sin()) * 0.17;
                    for (i, p) in [a.pos - lateral, a.pos + lateral].iter().enumerate() {
                        let ground = if v.jump > 0. {
                            0.
                        } else if a.lift > 0. {
                            t.roof(*p)
                                .filter(|r| a.y + a.lift >= r.bottom)
                                .map_or(0., |r| (r.top - a.y - a.lift).clamp(-0.117, 0.117))
                        } else {
                            (t.sample(*p, true) - t.sample(a.pos, true)).clamp(-0.117, 0.117)
                        };
                        v.ground[i] += (ground - v.ground[i]) * factor;
                    }
                }
                if v.mounted || v.pace > 0. || a.role == Role::Foe {
                    let (sn, cs) = a.angle.sin_cos();
                    let k = if v.mounted {
                        crate::actors::HORSE_SCALE
                    } else {
                        v.span.max(0.01)
                    };
                    let floor = t.sample(a.pos, true);
                    for i in 0..4 {
                        let x = if i % 2 == 0 { -0.17 } else { 0.17 };
                        let z = if i >= 2 { -0.56 } else { 0.41 };
                        let p = a.pos + vec2(x * cs + z * sn, z * cs - x * sn) * k;
                        let ground = if v.jump > 0. {
                            0.
                        } else if a.lift > 0. {
                            t.roof(p)
                                .filter(|r| a.y + a.lift >= r.bottom)
                                .map_or(0., |r| ((r.top - a.y - a.lift) / k).clamp(-0.23, 0.23))
                        } else {
                            ((t.sample(p, true) - floor) / k).clamp(-0.23, 0.23)
                        };
                        v.hooves[i] += (ground - v.hooves[i]) * factor;
                    }
                }
                if let Some(friend) = &mut a.companion {
                    friend.follow(t, a.pos, a.angle, v.mounted, dt, a.lift);
                }
                let warden = super::cues::follow(a, s, dt);
                a.gesture(dt);
                a.arm(dt);
                a.flash = (a.flash - (dt - a.impact).max(0.) * 3.2).max(0.);
                a.impact = (a.impact - dt).max(0.);
                a.collapse = (a.collapse - dt).max(0.);
                a.fall = (a.fall
                    + if !a.active() && a.collapse == 0. {
                        // Something that size takes its time.
                        dt * if warden { 0.42 } else { 1.7 }
                    } else {
                        -dt * 3.
                    })
                .clamp(0., 1.);
                a.y = t.sample(a.pos, true);
            }
            if a.can_interact(s.me.combat > 0.) {
                let distance = a.pos.distance(d.pos);
                // A passing neighbour shouldn't steal the F prompt from
                // the shopkeeper, quest giver or fishing pool in front of you.
                let score = distance
                    + if a.lootable {
                        0.
                    } else if a.local_guide {
                        10.
                    } else {
                        5.
                    };
                if a.role != Role::Npc || a.itinerant {
                    a.reachable = distance <= 5.1 && t.sight(d.pos, lift, a.pos);
                }
                let reach = if a.local_guide { 2.85 } else { 4.75 };
                if distance <= reach && score < best && a.reachable {
                    best = score;
                    near = Some(a.id.clone())
                }
            }
        }
        self.near = near;
    }
}
