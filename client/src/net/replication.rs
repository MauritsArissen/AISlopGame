//! The reliable channel carries one baseline followed by field patches.
//! A fresh baseline replaces all caches, including during reconnect.
use crate::{
    actors::Look,
    content::{Appearance, Bag, Gear, Lesson, Rules},
};
use anyhow::{Context, Result, ensure};
use glam::{Vec2, vec2};
use serde::Deserialize;
use serde_json::{Value, json};
use std::collections::{BTreeMap, BTreeSet};

#[derive(Deserialize, Clone, Debug, Default)]
#[serde(default)]
pub struct HeroSummary {
    pub name: String,
    pub c: usize,
    pub spec: usize,
    pub style: usize,
    pub appearance: Option<Appearance>,
    pub level: u32,
    pub gear: Gear,
}
impl HeroSummary {
    pub fn look(&self) -> Look {
        Look {
            class: self.c,
            style: self.style,
            appearance: self.appearance,
            gear: self.gear.clone(),
            ..Default::default()
        }
    }
}
#[derive(Deserialize, Clone, Debug, Default)]
#[serde(default)]
pub struct Gathering {
    pub start: f64,
    pub verb: String,
    pub low: f32,
    pub high: f32,
    pub attempted: bool,
    pub perfect: bool,
    pub product: String,
    pub remaining: u32,
    pub trade: String,
    pub left: f32,
    pub duration: f32,
    pub index: usize,
}
/// Ability, seconds from start to finish, realm time at the start, channel.
#[derive(Deserialize, Clone, Copy, Debug, Default, PartialEq)]
pub struct Casting(pub usize, pub f32, pub f64, pub bool);
impl Casting {
    pub fn left(&self, now: f64) -> f32 {
        (self.2 + self.1 as f64 - now).max(0.) as f32
    }
    /// How full the bar is. A channel drains instead.
    pub fn progress(&self, now: f64) -> f32 {
        let left = (self.left(now) / self.1.max(0.01)).min(1.);
        if self.3 { left } else { 1. - left }
    }
}
/// What the moment changed about one spell: its price, whether it needs no
/// cast time, is ready at once, finds any foe, can be cast on the move and
/// how far it reaches.
#[derive(Deserialize, Clone, Copy, Debug, Default)]
pub struct Offer(
    pub f32,
    pub f32,
    pub bool,
    pub bool,
    pub bool,
    pub bool,
    pub f32,
);
/// The talents a hero left on a path they are not walking now.
#[derive(Deserialize, Clone, Debug, Default)]
#[serde(default)]
pub struct Build {
    pub talents: Vec<u32>,
}
#[derive(Deserialize, Clone, Debug, Default)]
pub struct Anchor {
    pub x: f32,
    pub z: f32,
}
#[derive(Deserialize, Clone, Debug, Default)]
#[serde(default, rename_all = "camelCase")]
pub struct Parcel {
    pub serial: u64,
    pub expires: f64,
    pub coins: u32,
    pub items: Bag,
    pub finds: Vec<String>,
}
/// How a danger on the floor of the vault moves and whom it hurts.
#[derive(Deserialize, Clone, Copy, Debug, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum Peril {
    Pool,
    Ring,
    Arms,
    Roll,
    Blast,
    Share,
    Spread,
    Mound,
    Tether,
}
#[derive(Deserialize, Clone, Copy, Debug)]
#[serde(untagged)]
pub enum Reach {
    Span([f32; 2]),
    Far(f32),
}
impl Default for Reach {
    fn default() -> Self {
        Self::Far(0.)
    }
}
/// A shape with a clock. Times are seconds of the realm.
#[derive(Deserialize, Clone, Debug)]
pub struct Hazard {
    pub id: u32,
    pub kind: Peril,
    pub x: f32,
    pub z: f32,
    pub radius: f32,
    pub from: f64,
    pub until: f64,
    #[serde(default)]
    pub speed: f32,
    #[serde(default)]
    pub reach: Reach,
    #[serde(default)]
    pub arms: usize,
    #[serde(default)]
    pub turn: f32,
    #[serde(default)]
    pub spin: f32,
    #[serde(default)]
    pub dx: f32,
    #[serde(default)]
    pub dz: f32,
    #[serde(default)]
    pub target: String,
    #[serde(default)]
    pub other: String,
    #[serde(default)]
    pub title: String,
}
/// Our party's own copy of the vault.
#[derive(Deserialize, Clone, Debug, Default)]
#[serde(default)]
pub struct Delve {
    pub id: u32,
    pub size: u32,
    /// How much more health everything has than in the bestiary.
    pub health: f32,
    /// Portcullises that stand closed, one bit each.
    pub gates: u32,
    pub fallen: Vec<String>,
    /// The warden who is awake.
    pub engaged: String,
}
#[derive(Deserialize, Clone, Debug, Default)]
#[serde(default, rename_all = "camelCase")]
pub struct Hero {
    pub delve: Option<Delve>,
    pub hazards: Vec<Hazard>,
    pub anchor: Option<Anchor>,
    pub casting: Option<Casting>,
    pub offers: BTreeMap<usize, Offer>,
    pub stacks: BTreeMap<String, f32>,
    pub book: Vec<Lesson>,
    pub used: Vec<u32>,
    pub pace: f32,
    pub waypoint: f32,
    pub id: String,
    pub name: String,
    pub c: usize,
    pub spec: usize,
    pub style: usize,
    pub appearance: Option<Appearance>,
    pub gear: Gear,
    pub x: f32,
    pub z: f32,
    pub angle: f32,
    pub dx: f32,
    pub dz: f32,
    pub seq: u64,
    pub warp: u64,
    pub hp: f32,
    pub max_hp: f32,
    pub energy: f32,
    pub max_mana: f32,
    pub level: u32,
    pub xp: u32,
    pub coins: u32,
    pub strength: u32,
    pub agility: u32,
    pub intellect: u32,
    pub physical: u32,
    pub spell_power: u32,
    pub healing_power: u32,
    pub crit: f32,
    pub armor: u32,
    pub capacity: usize,
    pub kills: u32,
    pub horse: bool,
    pub mounted: bool,
    pub companion: String,
    pub barding: String,
    pub inventory: Bag,
    pub bank: Bag,
    pub learned: Vec<usize>,
    pub builds: BTreeMap<String, Build>,
    /// Their old trade is gone. They may choose another one, once.
    pub crossroads: bool,
    pub loot: BTreeMap<String, Parcel>,
    pub talents: Vec<u32>,
    pub bar: Vec<String>,
    pub skills: Bag,
    pub tools: Gear,
    pub work_marks: Bag,
    pub deliveries: Bag,
    pub active: BTreeMap<String, Vec<u32>>,
    pub done: Vec<String>,
    pub attuned: Vec<String>,
    pub cd: Vec<f32>,
    pub gcd: f32,
    pub barrier: f32,
    pub guard: f32,
    pub charge: f32,
    pub max_charge: f32,
    pub jump: f32,
    pub lift: f32,
    pub vy: f32,
    pub combat: f32,
    pub dead: f32,
    pub food: f32,
    pub tonic: f32,
    pub fed: f32,
    pub rescue: f32,
    pub lodging: String,
    pub home: f32,
    pub gather: Option<Gathering>,
    pub buffs: BTreeMap<String, f32>,
    pub discovered: Vec<String>,
}
impl Hero {
    pub fn pos(&self) -> Vec2 {
        vec2(self.x, self.z)
    }
    pub fn look(&self) -> Look {
        Look {
            class: self.c,
            style: self.style,
            appearance: self.appearance,
            gear: self.gear.clone(),
            ..Default::default()
        }
    }
    pub fn count(&self, item: &str) -> u32 {
        *self.inventory.get(item).unwrap_or(&0)
    }
    pub fn alive(&self) -> bool {
        self.hp > 0.
    }
}
#[derive(Deserialize, Clone, Debug, Default)]
#[serde(default, rename_all = "camelCase")]
pub struct Peer {
    pub id: String,
    pub name: String,
    pub c: usize,
    pub spec: usize,
    pub style: usize,
    pub appearance: Option<Appearance>,
    pub gear: Gear,
    pub x: f32,
    pub z: f32,
    pub angle: f32,
    pub jump: f32,
    pub lift: f32,
    pub vy: f32,
    pub walk: bool,
    pub work: Option<(usize, f32, f64)>,
    pub warp: u64,
    pub combat: bool,
    pub hp: f32,
    pub max_hp: f32,
    pub energy: f32,
    pub max_mana: f32,
    pub level: u32,
    pub mounted: bool,
    pub companion: String,
    pub barding: String,
    pub barrier: f32,
    pub buffs: BTreeMap<String, f32>,
    pub fed: f32,
    pub casting: Option<Casting>,
    pub guard: f32,
    pub helpers: Vec<Helper>,
    /// The copy of the vault they are in, or zero for the world above.
    pub delve: u32,
}
impl Peer {
    pub fn pos(&self) -> Vec2 {
        vec2(self.x, self.z)
    }
    pub fn look(&self) -> Look {
        Look {
            class: self.c,
            style: self.style,
            appearance: self.appearance,
            gear: self.gear.clone(),
            ..Default::default()
        }
    }
}
/// Somebody or something that fights at a hero's side: who and what, where,
/// which way, health and how much it had, whether it walks and the seconds it
/// will stay. Zero stays for good.
#[derive(Deserialize, Clone, Debug, Default)]
pub struct Helper(
    pub String,
    pub String,
    pub f32,
    pub f32,
    pub f32,
    pub f32,
    pub f32,
    pub u8,
    pub f32,
);
impl Helper {
    pub fn pos(&self) -> Vec2 {
        vec2(self.2, self.3)
    }
}
/// A lingering wound or a mark: which one, the seconds left and how many.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Wound {
    /// Place in the arsenal, or in the list of marks.
    pub kind: usize,
    pub mark: bool,
    pub left: f32,
    pub n: f32,
}
impl Wound {
    fn list(v: &Value, marks: bool) -> Vec<Self> {
        let read = |row: &Value| {
            let k = row[0].as_i64().unwrap_or_default();
            Self {
                kind: if k < 0 { -1 - k } else { k } as usize,
                mark: marks || k < 0,
                left: n(&row[1]),
                n: n(&row[2]),
            }
        };
        list(v).iter().map(read).collect()
    }
    /// Its picture, its name and what it does.
    pub fn show<'a>(&self, rules: &'a Rules) -> Option<(&'a str, usize, &'a str, &'a str)> {
        if self.mark {
            let m = rules.marks.get(self.kind)?;
            Some((&m.sheet, m.icon, &m.name, &m.note))
        } else {
            let a = rules.ability(self.kind)?;
            Some((&a.sheet, a.icon, &a.name, "Yours. It keeps working until the time runs out."))
        }
    }
}
#[derive(Deserialize, Clone, Debug, Default)]
#[serde(default)]
pub struct Danger {
    pub x: f32,
    pub z: f32,
    pub left: f32,
    pub radius: f32,
    pub title: String,
    pub duration: f32,
    pub jumpable: bool,
    pub axis: Option<[f32; 2]>,
    pub fan: Option<[f32; 2]>,
    pub inner: f32,
    pub extra: Vec<[f32; 2]>,
}
impl Danger {
    pub fn origin(&self) -> Vec2 {
        vec2(self.x, self.z)
    }
    pub fn progress(&self, elapsed: f32) -> f32 {
        (1. - (self.left - elapsed) / self.duration.max(0.01)).clamp(0., 1.)
    }
    pub fn centers(&self) -> impl Iterator<Item = Vec2> + '_ {
        std::iter::once(self.origin()).chain(self.extra.iter().map(|p| Vec2::from(*p)))
    }
    // Warn if at least one footprint reaches the player without cover.
    // The realm resolves the actual hit, including a timed jump.
    pub fn threatened(&self, pos: Vec2, mut visible: impl FnMut(Vec2) -> bool) -> bool {
        if let Some(axis) = self.axis {
            let axis = Vec2::from(axis);
            let d = pos - self.origin();
            let along = d.dot(axis);
            return along >= 0.
                && along <= axis.length_squared()
                && d.perp_dot(axis).powi(2) < self.radius.powi(2) * axis.length_squared()
                && visible(self.origin());
        }
        if let Some(fan) = self.fan {
            let d = pos - self.origin();
            if d.dot(Vec2::from(fan)) < d.length() * 0.5 {
                return false;
            }
        }
        self.centers().any(|at| {
            let d2 = pos.distance_squared(at);
            d2 >= self.inner.powi(2) && d2 < self.radius.powi(2) && visible(at)
        })
    }
}
#[derive(Debug, Default, Clone)]
pub struct Foe {
    pub id: String,
    pub kind: String,
    pub pos: Vec2,
    pub angle: f32,
    pub hp: f32,
    pub walking: bool,
    pub victim: String,
    pub cast: Option<Danger>,
    pub rooted: bool,
    pub stunned: bool,
    /// Our own lingering spells on it.
    pub hexes: Vec<Wound>,
    /// What everybody can see on it, whoever put it there.
    pub marks: Vec<Wound>,
    pub slowed: bool,
    pub weakened: bool,
    /// Nothing can harm it for now.
    pub immune: bool,
    pub fleeing: bool,
    /// On its way back to where the fight began.
    pub evading: bool,
    /// Our own place on its list. Below a hundred it is the share of what
    /// would turn it around, from a hundred up it is after us and the rest
    /// is how safe that lead is.
    pub threat: Option<f32>,
}
pub fn s(v: &Value) -> &str {
    v.as_str().unwrap_or_default()
}
pub fn n(v: &Value) -> f32 {
    v.as_f64().unwrap_or(0.) as f32
}
fn list(v: &Value) -> &[Value] {
    v.as_array().map(Vec::as_slice).unwrap_or(&[])
}
impl Foe {
    fn read(v: &Value) -> Result<Self> {
        ensure!(list(v).len() >= 11, "Missing enemy fields");
        Ok(Self {
            id: s(&v[0]).into(),
            kind: s(&v[1]).into(),
            pos: vec2(n(&v[2]), n(&v[3])),
            angle: n(&v[4]),
            hp: n(&v[5]),
            walking: n(&v[6]) != 0.,
            victim: s(&v[7]).into(),
            cast: serde_json::from_value(v[8].clone())?,
            rooted: v[9] == true,
            stunned: v[10] == true,
            hexes: Wound::list(&v[11], false),
            marks: Wound::list(&v[14], true),
            slowed: n(&v[12]) as u32 & 1 != 0,
            weakened: n(&v[12]) as u32 & 2 != 0,
            immune: n(&v[12]) as u32 & 4 != 0,
            fleeing: n(&v[12]) as u32 & 8 != 0,
            evading: n(&v[12]) as u32 & 16 != 0,
            threat: v[13].as_f64().map(|n| n as f32),
        })
    }
}
#[derive(Deserialize, Clone)]
pub struct Field {
    pub x: f32,
    pub z: f32,
    pub kind: usize,
    pub owner: String,
    pub radius: f32,
    /// How long it lasts from beginning to end.
    pub span: f32,
    pub until: f32,
    /// A strip instead of a circle: which way it runs, how long and how wide.
    #[serde(default)]
    pub line: Option<[f32; 4]>,
}
#[derive(Default)]
pub struct Snapshot {
    pub fields: Vec<Field>,
    pub post: Vec<(String, f32, f32, f32, bool)>,
    pub me: Hero,
    pub users: BTreeMap<String, Peer>,
    pub foes: BTreeMap<String, Foe>,
    pub party: Vec<String>,
    pub depleted: BTreeSet<usize>,
    pub time: f32,
    pub seconds: f64,
    private: Value,
    peers: BTreeMap<String, Value>,
}
impl Snapshot {
    pub fn apply(&mut self, frame: &Value, rules: &Rules) -> Result<()> {
        if frame["t"] == "state" {
            *self = Self {
                private: json!({}),
                ..Default::default()
            }
        }
        ensure!(self.private.is_object(), "Missing full snapshot");
        self.seconds = frame["time"].as_f64().unwrap_or_default();
        self.time = self.seconds as f32;
        if let Some(fields) = frame["me"].as_object() {
            for (k, v) in fields {
                self.private[k] = v.clone()
            }
            self.me = serde_json::from_value(self.private.clone()).context("Reading hero data")?;
        }
        if let Some(v) = frame.get("depleted") {
            self.depleted = serde_json::from_value(v.clone())?
        }
        if let Some(v) = frame.get("fields") {
            self.fields = serde_json::from_value(v.clone())?
        }
        if let Some(v) = frame.get("post") {
            self.post = serde_json::from_value(v.clone()).context("Reading couriers")?;
        }
        if let Some(v) = frame.get("party") {
            self.party = serde_json::from_value(v.clone())?
        }
        for id in list(&frame["drop"]) {
            self.peers.remove(s(id));
            self.users.remove(s(id));
            self.foes.remove(s(id));
        }
        for delta in list(&frame["users"]) {
            let data = if delta.is_array() {
                let id = s(&delta[0]);
                let cache = self.peers.get_mut(id).context("Unknown peer in patch")?;
                let mask = delta[1].as_u64().context("Invalid field mask")?;
                let mut i = 2;
                for (bit, field) in rules.actor_fields.iter().enumerate() {
                    if mask & (1 << bit) != 0 {
                        cache[field] = delta.get(i).context("Incomplete peer patch")?.clone();
                        i += 1;
                    }
                }
                cache.clone()
            } else {
                self.peers.insert(s(&delta["id"]).to_owned(), delta.clone());
                delta.clone()
            };
            let p: Peer = serde_json::from_value(data).context("Reading party data")?;
            self.users.insert(p.id.clone(), p);
        }
        for row in list(&frame["monsters"]) {
            let foe = Foe::read(row)?;
            self.foes.insert(foe.id.clone(), foe);
        }
        Ok(())
    }
}

#[cfg(test)]
mod danger_tests {
    use super::*;
    #[test]
    fn fan_warns_only_inside_the_visible_locked_sector() {
        let c = Danger {
            fan: Some([0., 1.]),
            radius: 10.,
            ..Default::default()
        };
        assert!(c.threatened(vec2(5., 4.), |_| true));
        assert!(!c.threatened(vec2(5., 2.), |_| true));
        assert!(!c.threatened(vec2(0., -1.), |_| true));
        assert!(!c.threatened(vec2(0., 4.), |_| false));
        assert!(!c.threatened(vec2(0., 10.), |_| true));
    }
    #[test]
    fn warnings_match_lane_ring_volley_and_cover() {
        let c: Danger = serde_json::from_str(
            r#"{"x":3,"z":1,"duration":2,"left":1.5,"axis":[3,4],"radius":1.25,"jumpable":true}"#,
        )
        .unwrap();
        assert_eq!(c.progress(0.5), 0.5);
        assert!(c.threatened(vec2(5., 4.), |_| true));
        assert!(!c.threatened(vec2(6.1, 5.1), |_| true));
        assert!(!c.threatened(vec2(6.1, 1.1), |_| true));
        let ring = Danger {
            inner: 2.,
            radius: 8.,
            ..Default::default()
        };
        assert!(!ring.threatened(Vec2::ONE, |_| true));
        assert!(ring.threatened(vec2(4., 3.), |_| true));
        assert!(!ring.threatened(vec2(4., 3.), |_| false));
        let barrage = Danger {
            extra: vec![[4., 4.], [-4., 4.]],
            radius: 3.,
            ..Default::default()
        };
        assert!(barrage.threatened(vec2(-4., 5.), |_| true));
        assert!(!barrage.threatened(vec2(-4., 5.), |p| p.x >= 0.));
    }
}
