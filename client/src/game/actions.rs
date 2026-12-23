use super::{Game, Role};
use crate::{
    content::{Gauge, Lesson, NodeKind, Pool, Resource, Rules, Spell},
    net::replication::{Hero, Offer, s},
};
use glam::Vec2;
use serde_json::json;

#[derive(Clone, Copy, Debug)]
pub struct Reticle {
    pub at: Vec2,
    pub radius: f32,
    pub valid: bool,
}
/// Twelve keys stand in a row. The rows are the main bar, the one above it,
/// the one beside the screen and the bar of another shape.
pub const SLOTS: usize = 12;
pub const KEYS: usize = 4 * SLOTS;
const SHAPE: usize = 3 * SLOTS;
/// The reins and the hearthstone follow after everything a player can place.
pub const REINS: usize = KEYS;
pub const HEARTH: usize = KEYS + 1;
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
        r.path(self.c, self.spec)
    }
    /// A lesson is paid for and asks for a level. A talent grants the rest.
    pub fn knows(&self, spell: &Spell) -> bool {
        !spell.hidden
            && match spell.talent {
                Some(node) => self.talents.get(node).is_some_and(|rank| *rank > 0),
                None => self.level >= spell.level && self.learned.contains(&spell.id),
            }
    }
    pub fn lesson(&self, spell: &Spell) -> Lesson {
        self.book
            .get(spell.id)
            .cloned()
            .unwrap_or_else(|| spell.plain())
    }
    /// The body a buff has given us, such as "bear".
    pub fn shape<'a>(&self, r: &'a Rules) -> &'a str {
        let shapes = self.buffs.keys().map(|id| s(&r.buffs[id]["shape"]));
        shapes.into_iter().find(|v| !v.is_empty()).unwrap_or("")
    }
    /// Nobody can see us, whatever the trick is called.
    pub fn unseen(&self, r: &Rules) -> bool {
        self.buffs.keys().any(|id| r.buffs[id]["fade"] == true)
    }
    /// Another shape brings its own keys to the main bar.
    pub fn shifted(&self, r: &Rules) -> bool {
        let row = self.path(r).bar[SHAPE..].iter().chain(self.bar.iter().skip(SHAPE));
        (self.shape(r) == "bear" || self.buffs.contains_key("fade")) && !row.clone().all(String::is_empty)
    }
    /// The place on the bars behind one of the twelve keys of the main row.
    pub fn slot(&self, r: &Rules, key: usize) -> usize {
        if key < SLOTS && self.shifted(r) {
            SHAPE + key
        } else {
            key
        }
    }
    pub fn binding(&self, slot: usize) -> &str {
        self.bar.get(slot).map_or("", String::as_str)
    }
    pub fn bound_spell(&self, r: &Rules, slot: usize) -> Option<usize> {
        let id = self.binding(slot).strip_prefix("s:")?.parse::<usize>().ok()?;
        let spell = self.path(r).spells.get(id)?;
        self.knows(spell).then_some(id)
    }
    /// The blow that goes on by itself.
    pub fn basic(&self, r: &Rules) -> usize {
        let bite = (self.shape(r) == "bear").then(|| self.path(r).spell("bite"));
        bite.flatten().map_or(0, |s| s.id)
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
    pub fn price(&self, r: &Rules, spell: &Spell) -> f32 {
        let price = self
            .offer(spell.id)
            .map_or_else(|| self.lesson(spell).cost(), |o| o.0);
        // Mana is a share of the full bar.
        match self.path(r).pool {
            Pool::Mana => price * self.max_mana / 100.,
            _ => price,
        }
    }
    pub fn spends(&self, spell: &Spell) -> f32 {
        self.offer(spell.id)
            .map_or_else(|| self.lesson(spell).spend(), |o| o.1)
    }
    pub fn reach(&self, spell: &Spell) -> f32 {
        self.offer(spell.id)
            .map_or_else(|| self.lesson(spell).range(), |o| o.6)
    }
    /// Whether there is enough of what the spell asks for.
    pub fn affords(&self, r: &Rules, spell: &Spell) -> bool {
        self.energy + 0.001 >= self.price(r, spell) && !self.starved(spell)
    }
    fn starved(&self, spell: &Spell) -> bool {
        let spends = self.spends(spell);
        self.charge + 0.001 < if spell.all { spends.min(1.) } else { spends }
    }
    /// What keeps a spell from working here and now, before anybody looks at
    /// the target.
    pub fn refusal(&self, r: &Rules, spell: &Spell) -> Option<&'static str> {
        if spell.form == "bear" && self.shape(r) != "bear" {
            Some("Take Bear Form first.")
        } else if spell.needs == "fade" && !self.unseen(r) && !self.buffs.contains_key("lightsdown") {
            Some("You have to be hidden for that.")
        } else if spell.calm && self.combat > 0. {
            Some("Not during a fight.")
        } else {
            None
        }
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
    /// How much the path has gathered, on us or on whoever we are fighting.
    pub fn gathered(&self, r: &Rules, resource: &Resource) -> f32 {
        if resource.on.is_empty() {
            return self.snapshot.me.charge;
        }
        let foe = self.view.target.as_ref().and_then(|id| self.snapshot.foes.get(id));
        let name = |place: usize| r.marks.get(place).is_some_and(|m| m.key == resource.on);
        let own = foe.and_then(|f| f.hexes.iter().find(|h| h.mark && name(h.kind)));
        own.map_or(0., |h| h.n)
    }
    /// Whether it cannot hold any more. A fire has no such limit.
    pub fn brimming(&self, r: &Rules) -> Option<crate::content::Tint> {
        let resource = self.snapshot.me.path(r).resource.as_ref()?;
        let most = resource.max as f32 * if resource.style == Gauge::Bar { 0.8 } else { 1. };
        (resource.style != Gauge::Heat && self.gathered(r, resource) >= most).then_some(resource.tint)
    }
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
        if key >= REINS {
            self.send(json!({"t":if key==REINS{"mount"}else{"hearth"}}))
        } else if let Some(id) = p.binding(key).strip_prefix("i:") {
            if p.count(id) == 0 {
                return self.notify("error", "None in your bags.");
            }
            self.send(json!({"t":"use","id":id}));
        } else {
            self.notify(
                "info",
                "Drag a spell from P or an item from B to this key.",
            )
        }
    }
    // The realm checks everything again. These answers only save a round trip.
    fn objection(&self, r: &Rules, spell: &Spell) -> Option<String> {
        let p = &self.snapshot.me;
        let own = p.lesson(spell);
        let path = p.path(r);
        if p.level < spell.level {
            Some(format!("{} unlocks at level {}.", spell.name, spell.level))
        } else if !p.knows(spell) {
            Some(if spell.talent.is_some() {
                format!("Choose {} in your talents first (N).", spell.name)
            } else {
                "Learn this from your class trainer in Bellhaven. Open P to find them.".into()
            })
        } else if p.silenced(spell) {
            Some("Hushed. Use your basic attack.".into())
        } else if let Some(no) = p.refusal(r, spell) {
            Some(no.into())
        } else if spell.aim == "enemy" && !self.has_enemy() {
            Some("Select a living enemy first.".into())
        } else if p.energy + 0.001 < p.price(r, spell) {
            Some(format!("Not enough {}.", path.pool.name()))
        } else if p.starved(spell) {
            let name = path.resource.as_ref().map_or("", |v| v.name.as_str());
            Some(format!("Not enough {name}."))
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
            && p.affords(r, spell)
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
