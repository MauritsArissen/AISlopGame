use super::{Game, Role};
use crate::{
    content::{Lesson, NodeKind, Rules, Spell},
    net::replication::{Hero, Offer},
};
use glam::Vec2;
use serde_json::json;

#[derive(Clone, Copy, Debug)]
pub struct Reticle {
    pub at: Vec2,
    pub radius: f32,
    pub valid: bool,
}
/// Twelve keys belong to the player. The reins and the hearthstone follow.
pub const SLOTS: usize = 12;
// One manual input can wait through the end of a cast or its recovery.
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
    /// A lesson is learned from a teacher, a talent grants the rest.
    pub fn knows(&self, spell: &Spell) -> bool {
        match spell.talent {
            Some(node) => self.talents.get(node).is_some_and(|rank| *rank > 0),
            None => self.learned.contains(&spell.id),
        }
    }
    pub fn rank(&self, spell: &Spell) -> usize {
        if !self.knows(spell) {
            0
        } else if spell.talent.is_some() {
            let grown = spell.ranks.iter().filter(|step| step.level <= self.level);
            grown.count().max(1)
        } else {
            self.ranks[spell.id].clamp(1, 4)
        }
    }
    pub fn lesson(&self, spell: &Spell) -> Lesson {
        self.book
            .get(spell.id)
            .cloned()
            .unwrap_or_else(|| spell.plain())
    }
    pub fn bound_spell(&self, r: &Rules, key: usize) -> Option<usize> {
        let id = self
            .bar
            .get(key)?
            .strip_prefix("s:")?
            .parse::<usize>()
            .ok()?;
        let spell = self.path(r).spells.get(id)?;
        self.knows(spell).then_some(id)
    }
    /// Points left for the class half and the specialization half.
    pub fn points(&self, r: &Rules) -> [u32; 2] {
        let path = self.path(r);
        let allowed = r.allowance[(self.level as usize).min(r.allowance.len() - 1)];
        std::array::from_fn(|side| allowed[side].saturating_sub(path.invested(&self.talents, side)))
    }
    pub fn available_points(&self, r: &Rules) -> u32 {
        self.points(r).iter().sum()
    }
    pub fn offer(&self, id: usize) -> Option<Offer> {
        self.offers.get(&id).copied()
    }
    pub fn price(&self, spell: &Spell) -> f32 {
        self.offer(spell.id)
            .map_or_else(|| self.lesson(spell).cost(), |o| o.0)
    }
    pub fn spends(&self, spell: &Spell) -> u32 {
        self.offer(spell.id)
            .map_or_else(|| self.lesson(spell).spend(), |o| o.1)
    }
    pub fn stock(&self, spell: &Spell) -> u32 {
        let used = self.used.get(spell.id).copied().unwrap_or_default();
        self.lesson(spell).charges().saturating_sub(used)
    }
    /// Seconds until the spell itself has recovered.
    pub fn recovery(&self, spell: &Spell) -> f32 {
        if self.offer(spell.id).is_some_and(|o| o.3) || self.stock(spell) > 0 {
            0.
        } else {
            self.cd.get(spell.id).copied().unwrap_or_default()
        }
    }
    pub fn silenced(&self, spell: &Spell) -> bool {
        self.buffs.contains_key("silence") && spell.id != 0 && !spell.hushproof
    }
    /// Needs a pause in the walk: it has a cast time and nothing waives it.
    pub fn planted(&self, spell: &Spell) -> bool {
        let own = self.lesson(spell);
        let offer = self.offer(spell.id).unwrap_or_default();
        own.cast().max(own.channel()) > 0. && spell.mobile <= 0. && !offer.2 && !offer.5
    }
    /// Some effect asks for exactly this key right now.
    pub fn lit(&self, r: &Rules, spell: &Spell) -> bool {
        self.offer(spell.id).is_some_and(|o| o.2 || o.3)
            || self.buffs.keys().any(|id| {
                r.buffs[id]["lights"]
                    .as_array()
                    .is_some_and(|keys| keys.iter().any(|key| key == &spell.key))
            })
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
    /// Let go of the spell in our hands. The realm refunds the recovery.
    pub fn stop_cast(&mut self) {
        self.cancel_cast();
        if self.snapshot.me.casting.is_some() {
            self.send(json!({"t":"stopCast"}));
        }
    }
    fn walking(&self) -> bool {
        self.controls.axis != Vec2::ZERO || self.driver.air > 0.
    }
    // Seconds until the realm will listen to this spell.
    fn wait(&self, spell: &Spell) -> f32 {
        let p = &self.snapshot.me;
        let hands = if spell.reflex {
            0.
        } else {
            let casting = p.casting.map_or(0., |c| c.left(self.realm_seconds()));
            p.gcd.max(casting)
        };
        hands.max(p.recovery(spell))
    }
    fn fire(&mut self, id: usize, point: Option<Vec2>) {
        self.next_cast = self.time + 0.22;
        if let Some(at) = point {
            self.send(json!({"t":"cast","slot":id,"x":at.x,"z":at.y}));
        } else {
            self.send(json!({"t":"cast","slot":id,"target":self.view.target}));
        }
    }
    fn request_cast(&mut self, spell: &Spell, point: Option<Vec2>) {
        let left = self.wait(spell);
        if left > self.elapsed.min(0.12) + BUFFER {
            self.notify("error", "Still recovering.");
            return;
        }
        if left > 0. {
            self.queued = Some(PendingCast {
                id: spell.id,
                point,
                target: self.view.target.clone(),
                warp: self.snapshot.me.warp,
                expires: self.time + BUFFER + 0.24,
            });
            self.toast = None;
        } else {
            self.fire(spell.id, point)
        }
        self.cancel_aim();
    }
    pub(super) fn ready_cast(&mut self, r: &Rules) {
        let Some(q) = &self.queued else { return };
        let p = &self.snapshot.me;
        let spell = &p.path(r).spells[q.id];
        if self.time > q.expires
            || self.view.target != q.target
            || p.warp != q.warp
            || !p.alive()
            || !p.knows(spell)
            || p.silenced(spell)
            || !self.online
            || (spell.aim == "enemy" && !self.has_enemy())
        {
            self.queued = None;
            return;
        }
        if self.wait(spell) <= 0. {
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
        if let Some(id) = self.snapshot.me.bound_spell(r, key) {
            return self.spell(r, id, false);
        }
        self.cancel_cast();
        let p = &self.snapshot.me;
        if key >= SLOTS {
            self.send(json!({"t":if key==SLOTS{"mount"}else{"hearth"}}))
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
    // The realm checks everything again. These answers only save a round trip.
    fn objection(&self, r: &Rules, spell: &Spell) -> Option<String> {
        let p = &self.snapshot.me;
        let own = p.lesson(spell);
        let resource = &r.classes[p.c].resource.name;
        if p.level < spell.level {
            Some(format!("{} unlocks at level {}.", spell.name, spell.level))
        } else if !p.knows(spell) {
            Some(if spell.talent.is_some() {
                format!("Choose {} in your talents first (N).", spell.name)
            } else {
                "Learn this from your class trainer in Bellhaven. Open K to locate them.".into()
            })
        } else if p.silenced(spell) {
            Some("Hushed. Use your basic attack.".into())
        } else if spell.aim == "enemy" && !self.has_enemy() {
            Some("Select a living enemy first.".into())
        } else if p.energy < p.price(spell) {
            Some("Not enough mana.".into())
        } else if p.charge < p.spends(spell) || spell.all && p.charge == 0 && p.spends(spell) > 0 {
            Some(format!("Not enough {resource}."))
        } else if spell.below > 0.
            && spell.aim == "enemy"
            && !p.offer(spell.id).is_some_and(|o| o.4)
            && self
                .selected()
                .is_some_and(|a| a.hp > a.max_hp * own.8 / 100.)
        {
            Some(format!("Only on a foe below {:.0}% health.", own.8))
        } else if self.wait(spell) > self.elapsed.min(0.12) + BUFFER {
            Some(
                if p.casting.is_some() && !spell.reflex {
                    "Already casting."
                } else {
                    "Still recovering."
                }
                .into(),
            )
        } else if p.planted(spell) && self.walking() {
            Some("Stand still to cast that.".into())
        } else {
            None
        }
    }
    pub fn spell(&mut self, r: &Rules, id: usize, repeat: bool) {
        if !self.online || !self.snapshot.me.alive() {
            return;
        }
        self.cancel_cast();
        self.next_cast = self.time + 0.22;
        let Some(spell) = self.snapshot.me.path(r).spells.get(id) else {
            return;
        };
        if let Some(message) = self.objection(r, spell) {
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
        self.request_cast(spell, None);
    }
    pub fn confirm_ground(&mut self, r: &Rules) {
        let Some(id) = self.view.aiming else { return };
        if let Some(reticle) = self.view.reticle.filter(|q| q.valid) {
            self.request_cast(&self.snapshot.me.path(r).spells[id], Some(reticle.at))
        } else {
            self.notify("error", "Choose visible ground within range.")
        }
    }
    /// Repeat the basic attack only when the realm would accept it.
    pub(super) fn may_repeat(&self, r: &Rules, id: usize) -> bool {
        let p = &self.snapshot.me;
        let spell = &p.path(r).spells[id];
        self.time >= self.next_cast
            && p.alive()
            && self.wait(spell) <= 0.
            && !(p.planted(spell) && self.walking())
    }
    /// Take a talent, or change the answer of a choice.
    pub fn take_talent(&mut self, r: &Rules, node: usize, option: Option<u32>) {
        let p = &self.snapshot.me;
        let talent = &p.path(r).tree[node];
        if talent.kind == NodeKind::Choice {
            self.send(json!({"t":"talent","id":node,"option":option.unwrap_or(1),"spec":p.spec}))
        } else {
            self.send(json!({"t":"talent","id":node,"spec":p.spec}))
        }
        self.sound.push("talent".into());
    }
}
