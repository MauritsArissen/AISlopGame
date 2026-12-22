use super::{Game, Role};
use crate::{content::Rules, net::replication::Hero};
use glam::Vec2;
use serde_json::json;

#[derive(Clone, Copy, Debug)]
pub struct Reticle {
    pub at: Vec2,
    pub radius: f32,
    pub valid: bool,
}
// One manual input can wait through the last 240 ms of recovery.
// Never redirect it if a player switches targets or the server warps them.
const BUFFER: f32 = 0.24;
pub(super) struct PendingCast {
    id: usize,
    point: Option<Vec2>,
    target: Option<String>,
    warp: u64,
    expires: f32,
}

impl Hero {
    pub fn path<'a>(&self, r: &'a Rules) -> &'a crate::content::Specialization {
        &r.paths[self.c][self.spec.min(1)]
    }
    pub fn rank(&self, id: usize) -> usize {
        if self.learned.contains(&id) {
            self.ranks[id].clamp(1, 4)
        } else {
            0
        }
    }
    pub fn bound_spell(&self, key: usize) -> Option<usize> {
        let id = self
            .bar
            .get(key)?
            .strip_prefix("s:")?
            .parse::<usize>()
            .ok()?;
        (id < 10 && self.learned.contains(&id)).then_some(id)
    }
    pub fn available_points(&self) -> u32 {
        self.level
            .saturating_sub(1 + self.talents.iter().sum::<u32>())
    }
    pub fn cooldown(&self, id: usize) -> f32 {
        if id == 5 {
            if self.anchor.is_some() {
                0.
            } else {
                self.special
            }
        } else {
            self.cd.get(id).copied().unwrap_or_default()
        }
    }
    pub fn silenced(&self, id: usize) -> bool {
        self.buffs.contains_key("silence") && id != 0 && !(matches!(self.c, 2 | 5) && id == 7)
    }
    pub fn free(&self, id: usize) -> bool {
        id == 5 && self.anchor.is_some()
            || self.c == 3 && id == 1 && self.buffs.contains_key("quiver")
    }
}
impl Game {
    pub fn cancel_aim(&mut self) {
        self.view.aiming = None;
        self.view.reticle = None;
    }
    pub fn queued_spell(&self) -> Option<usize> {
        self.queued.as_ref().map(|q| q.id)
    }
    pub fn cancel_cast(&mut self) {
        self.queued = None;
        self.cancel_aim();
    }
    fn fire(&mut self, id: usize, point: Option<Vec2>) {
        self.next_cast = self.time + 0.22;
        if let Some(at) = point {
            self.send(json!({"t":"cast","slot":id,"x":at.x,"z":at.y}));
        } else {
            self.send(json!({"t":"cast","slot":id,"target":self.view.target}));
        }
    }
    fn request_cast(&mut self, id: usize, point: Option<Vec2>) {
        let p = &self.snapshot.me;
        let left = p.gcd.max(p.cooldown(id));
        if left > self.elapsed.min(0.12) + BUFFER {
            self.notify("error", "Still recovering.");
            return;
        }
        if left > 0. {
            self.queued = Some(PendingCast {
                id,
                point,
                target: self.view.target.clone(),
                warp: p.warp,
                expires: self.time + BUFFER + 0.24,
            });
            self.toast = None;
        } else {
            self.fire(id, point)
        }
        self.cancel_aim();
    }
    pub(super) fn ready_cast(&mut self, r: &Rules) {
        let Some(q) = &self.queued else { return };
        let p = &self.snapshot.me;
        if self.time > q.expires
            || self.view.target != q.target
            || p.warp != q.warp
            || !p.alive()
            || !p.learned.contains(&q.id)
            || p.silenced(q.id)
            || !self.online
            || (p.path(r).spells[q.id].aim == "enemy" && !self.has_enemy())
        {
            self.queued = None;
            return;
        }
        if p.gcd <= 0. && p.cooldown(q.id) <= 0. {
            let Some(q) = self.queued.take() else { return };
            self.fire(q.id, q.point);
        }
    }
    pub fn has_enemy(&self) -> bool {
        self.selected()
            .is_some_and(|a| a.role == Role::Foe && a.active() && a.hp > 0.)
    }
    pub fn hotkey(&mut self, r: &Rules, key: usize) {
        if !self.online || !self.snapshot.me.alive() {
            return;
        }
        if let Some(id) = self.snapshot.me.bound_spell(key) {
            return self.spell(r, id, false);
        }
        self.cancel_cast();
        let p = &self.snapshot.me;
        if key == 9 || key == 10 {
            self.send(json!({"t":if key==9{"mount"}else{"hearth"}}))
        } else if let Some(id) = p.bar.get(key).and_then(|v| v.strip_prefix("i:")) {
            if p.count(id) == 0 {
                return self.notify("error", "None in your bags.");
            }
            self.send(json!({"t":"use","id":id}));
        } else {
            self.notify(
                "info",
                "Drag a spell from K or an item from B to this slot.",
            )
        }
    }
    pub fn spell(&mut self, r: &Rules, id: usize, repeat: bool) {
        if !self.online || !self.snapshot.me.alive() {
            return;
        }
        self.cancel_cast();
        self.next_cast = self.time + 0.22;
        let p = &self.snapshot.me;
        let Some(spell) = p.path(r).spells.get(id) else {
            return;
        };
        let problem = if p.level < spell.level {
            Some(format!("{} unlocks at level {}.", spell.name, spell.level))
        } else if !p.learned.contains(&id) {
            Some("Learn this from your class trainer in Bellhaven. Open K to locate them.".into())
        } else if p.silenced(id) {
            Some("Hushed. Use your basic attack.".into())
        } else if spell.aim == "enemy" && !self.has_enemy() {
            Some("Select a living enemy first.".into())
        } else if p.energy < spell.cost as f32 && !p.free(id) {
            Some("Not enough mana.".into())
        } else if p.cooldown(id) > self.elapsed.min(0.12) + BUFFER {
            Some("Still recovering.".into())
        } else {
            None
        };
        if let Some(message) = problem {
            if !repeat {
                self.notify("error", &message)
            }
            return;
        }
        if spell.aim == "ground" {
            if !repeat {
                self.view.aiming = Some(id);
                self.toast = None;
            }
            return;
        }
        self.request_cast(id, None);
    }
    pub fn confirm_ground(&mut self) {
        let Some(id) = self.view.aiming else { return };
        if let Some(reticle) = self.view.reticle.filter(|q| q.valid) {
            self.request_cast(id, Some(reticle.at))
        } else {
            self.notify("error", "Choose visible ground within range.")
        }
    }
}
