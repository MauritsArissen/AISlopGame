use crate::assets::Assets;
use anyhow::{Result, ensure};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::{BTreeMap, HashMap};

pub type Gear = BTreeMap<String, String>;
pub type Bag = BTreeMap<String, u32>;
pub type Recipe = (String, u32, Bag, u32);
pub type Objective = (String, String, u32);
pub type Beast = (String, u32, u32, u32, u32, u32, String);
pub type Zone = (String, f32, f32, String);
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Class {
    pub name: String,
    pub role: String,
    pub weapon: String,
    pub color: String,
    pub intro: String,
}
#[derive(Debug, Default, Deserialize)]
#[serde(default)]
pub struct Item {
    pub name: String,
    pub icon: usize,
    pub material: bool,
    pub junk: bool,
    pub quest: bool,
    pub set: String,
    pub q: usize,
    pub price: u32,
    pub slot: String,
    pub c: Option<usize>,
    pub level: u32,
    pub strength: u32,
    pub agility: u32,
    pub intellect: u32,
    pub armor: u32,
    pub hp: u32,
    pub slots: u32,
    pub note: String,
    pub heal: f32,
    pub food: bool,
    pub focus: u32,
    pub mount: bool,
    pub tool: String,
    pub commission: String,
    pub sheet: String,
    pub buff: String,
}
#[derive(Deserialize, Debug)]
pub struct Search {
    pub site: String,
    pub requires: Option<String>,
}
#[derive(Deserialize, Debug)]
pub struct Quest {
    pub id: String,
    pub title: String,
    pub chain: String,
    pub from: String,
    pub to: String,
    pub pre: Option<String>,
    pub story: String,
    pub objectives: Vec<Objective>,
    pub suggested: u32,
    pub labels: Vec<String>,
    pub xp: u32,
    pub coin: u32,
    pub gift: String,
    pub end: String,
}
#[derive(Deserialize, Debug, Clone, Default)]
#[serde(default)]
pub struct Site {
    pub id: String,
    pub name: String,
    pub role: String,
    pub say: String,
    pub face: usize,
    pub c: usize,
    pub x: f32,
    pub z: f32,
    pub angle: Option<f32>,
    pub shop: Vec<String>,
    pub order: String,
    pub directions: Vec<String>,
    pub stops: Vec<[f32; 2]>,
    pub station: String,
    pub town: String,
    pub room: usize,
    pub guild: String,
    pub mirror: bool,
    pub trade: String,
    pub bank: Option<[f32; 2]>,
    pub trainer: Option<usize>,
    pub outpost: String,
    pub region: usize,
    pub kind: String,
    #[serde(rename = "type")]
    pub species: String,
    pub boss: bool,
}
impl Site {
    pub fn approach(&self) -> glam::Vec2 {
        self.bank
            .map(glam::Vec2::from_array)
            .unwrap_or_else(|| self.pos())
    }
    pub fn pos(&self) -> glam::Vec2 {
        glam::vec2(self.x, self.z)
    }
}
#[derive(Deserialize, Clone, Copy)]
pub struct Platform {
    pub x: f32,
    pub z: f32,
    pub w: f32,
    pub d: f32,
    pub y: f32,
    pub dx: f32,
    pub dz: f32,
}
impl Platform {
    pub fn level(&self, p: glam::Vec2) -> Option<f32> {
        let u = p.x - self.x;
        let v = p.y - self.z;
        (u.abs() <= self.w * 0.5 && v.abs() <= self.d * 0.5)
            .then_some(self.y + u * self.dx + v * self.dz)
    }
}
#[derive(Deserialize, Clone, Copy)]
pub struct Room {
    pub axis: glam::Vec2,
    pub door: f32,
    pub id: usize,
    pub x: f32,
    pub z: f32,
    pub w: f32,
    pub d: f32,
    pub ceiling: f32,
}
impl Room {
    pub fn contains(self, point: glam::Vec2) -> bool {
        let delta = self.axis.rotate(point - glam::vec2(self.x, self.z));
        delta.x.abs() * 2. < self.w && delta.y.abs() * 2. < self.d
    }
}
#[derive(Deserialize)]
pub struct Building {
    #[serde(default)]
    pub scale: Option<f32>,
    #[serde(default)]
    pub room: usize,
    #[serde(default)]
    pub wall: [f32; 2],
    pub name: String,
    pub kind: String,
    pub x: f32,
    pub y: f32,
    pub z: f32,
    pub yaw: f32,
}
fn straight() -> glam::Vec2 {
    glam::Vec2::X
}
#[derive(Deserialize)]
pub struct Block {
    #[serde(default = "straight")]
    pub axis: glam::Vec2,
    #[serde(default)]
    pub room: usize,
    pub cutaway: bool,
    pub x: f32,
    pub z: f32,
    pub w: f32,
    pub d: f32,
    pub base: f32,
    pub h: f32,
}
#[derive(Deserialize)]
pub struct Scatter {
    pub x: f32,
    pub z: f32,
    pub s: f32,
    pub yaw: f32,
    #[serde(default)]
    pub pine: bool,
    #[serde(default)]
    pub variant: u32,
}
#[derive(Deserialize)]
pub struct Rig {
    pub width: f32,
    pub stature: f32,
    #[serde(default)]
    pub fine: bool,
    #[serde(default)]
    pub job: String,
    #[serde(default)]
    pub carry: String,
}
#[derive(Deserialize)]
pub struct Specialization {
    pub name: String,
    pub role: String,
    pub note: String,
    pub spells: Vec<Spell>,
    pub tree: Vec<Talent>,
}
#[derive(Deserialize)]
pub struct SpellRank {
    pub text: String,
    pub level: u32,
    pub price: u32,
    pub label: String,
    pub benefit: String,
    pub tempo: f32,
}
#[derive(Deserialize)]
pub struct Spell {
    pub ranks: [SpellRank; 4],
    pub id: usize,
    pub name: String,
    pub text: String,
    pub cd: f32,
    pub cost: u32,
    pub range: f32,
    pub radius: f32,
    pub aim: String,
    pub level: u32,
}
impl Spell {
    pub fn target(&self) -> String {
        let label = match self.aim.as_str() {
            "ground" => "Ground",
            "ally" => "Ally",
            "self" => "Self",
            _ => "Enemy",
        };
        let reach = if self.range > 0. {
            format!(" · {} m", self.range)
        } else {
            String::new()
        };
        let area = if self.radius > 0. {
            format!(" · {} m area", self.radius)
        } else {
            String::new()
        };
        format!("{label}{reach}{area}")
    }
    pub fn rank(&self, rank: usize) -> &SpellRank {
        &self.ranks[rank.clamp(1, 4) - 1]
    }
    pub fn title(&self, rank: usize) -> String {
        format!("{}  {}", self.name, self.rank(rank).label)
    }
    pub fn cooldown(&self, p: &crate::net::replication::Hero) -> f32 {
        let quick = if p.spec == 1 {
            matches!(self.id, 2 | 3)
        } else {
            matches!(self.id, 7 | 8)
        };
        let haste = if quick {
            1. - 0.06 * p.talents[5] as f32
        } else {
            1.
        };
        self.cd * self.rank(p.rank(self.id)).tempo * haste
    }
}
#[derive(Deserialize)]
pub struct Talent {
    pub name: String,
    pub text: String,
    pub max: u32,
    pub parent: Option<usize>,
    pub required: u32,
}
#[derive(Deserialize)]
pub struct Guild {
    pub trade: String,
    pub npc: String,
    pub fee: u32,
    pub tool: String,
    pub find: String,
    pub product: String,
    pub friend: String,
    pub species: String,
}
#[derive(Deserialize)]
pub struct Barding {
    pub id: String,
    pub seals: usize,
}
#[derive(Copy, Clone, Debug, Serialize, Deserialize, PartialEq, Eq, Hash, Default)]
pub struct Appearance {
    pub cut: usize,
    pub beard: usize,
    pub marks: usize,
    pub skin: usize,
    pub hair: usize,
    pub iris: usize,
    pub hide: bool,
}
impl Appearance {
    pub fn valid(&self, s: &Styles) -> bool {
        self.cut < s.cuts.len()
            && self.beard < s.beards.len()
            && self.marks < s.marks.len()
            && self.skin < s.skin.len()
            && self.hair < s.hair.len()
            && self.iris < s.iris.len()
    }
}
#[derive(Clone, Deserialize)]
pub struct Styles {
    pub cuts: Vec<String>,
    pub beards: Vec<String>,
    pub marks: Vec<String>,
    pub skin: Vec<(String, u32)>,
    pub hair: Vec<(String, u32)>,
    pub iris: Vec<(String, u32)>,
    pub fee: u32,
    pub presets: [Appearance; 14],
    pub shaved: usize,
}
#[derive(Deserialize)]
pub struct Lamp {
    pub pos: [f32; 3],
    pub reach: f32,
    pub tone: [f32; 3],
    pub pulse: f32,
    pub room: usize,
}
#[derive(Deserialize, Clone, Copy, Debug, Default)]
pub struct Bounds {
    pub west: i32,
    pub north: i32,
    pub east: i32,
    pub south: i32,
}
impl Bounds {
    pub fn origin(self) -> glam::Vec2 {
        glam::vec2(self.west as f32, self.north as f32)
    }
    pub fn end(self) -> glam::Vec2 {
        glam::vec2(self.east as f32, self.south as f32)
    }
    pub fn span(self) -> glam::Vec2 {
        self.end() - self.origin()
    }
    pub fn stride(self) -> i32 {
        self.east - self.west + 1
    }
    pub fn count(self) -> usize {
        (self.stride() * (self.south - self.north + 1)) as usize
    }
    pub fn contains(self, p: glam::Vec2) -> bool {
        p.cmpge(self.origin()).all() && p.cmple(self.end()).all()
    }
}
#[derive(Deserialize, Clone, Copy, Debug)]
pub struct Bridge {
    pub x: f32,
    pub z: f32,
    pub dx: f32,
    pub dz: f32,
    pub half: f32,
    #[serde(rename = "halfWidth")]
    pub half_width: f32,
    pub rise: f32,
    pub base: f32,
    pub stone: bool,
}
impl Bridge {
    pub fn deck(self, p: glam::Vec2) -> Option<f32> {
        let delta = p - glam::vec2(self.x, self.z);
        let direction = glam::vec2(self.dx, self.dz);
        let d = delta.dot(direction);
        if d.abs() >= self.half || direction.perp_dot(delta).abs() >= self.half_width {
            return None;
        }
        let k = (d / self.half * std::f32::consts::FRAC_PI_2).cos();
        Some(self.base + self.rise * if self.stone { k * k } else { k })
    }
}
#[derive(Deserialize)]
pub struct StableHorse {
    pub mesh: String,
    pub x: f32,
    pub z: f32,
    pub yaw: f32,
    pub size: f32,
}
#[derive(Deserialize)]
pub struct Rules {
    pub paddock: Vec<StableHorse>,
    pub lights: Vec<Lamp>,
    pub bell: [f32; 2],
    pub anvils: Vec<[f32; 2]>,
    pub styles: Styles,
    pub paths: Vec<[Specialization; 2]>,
    pub version: String,
    pub actor_fields: Vec<String>,
    pub classes: Vec<Class>,
    pub cap: u32,
    pub xp: Vec<u32>,
    pub slots: Vec<String>,
    pub colors: Vec<String>,
    pub qualities: Vec<String>,
    pub items: BTreeMap<String, Item>,
    pub trades: BTreeMap<String, String>,
    pub guilds: Vec<Guild>,
    pub barding: Vec<Barding>,
    pub bonuses: BTreeMap<String, [u32; 3]>,
    pub recipes: BTreeMap<String, Recipe>,
    pub quests: BTreeMap<String, Quest>,
    pub quest_drops: HashMap<String, String>,
    pub searches: HashMap<String, Search>,
    pub guaranteed_drops: HashMap<String, Vec<String>>,
    pub chance_drops: HashMap<String, Vec<String>>,
    pub bounds: Bounds,
    pub regions: Vec<Zone>,
    pub bridges: Vec<Bridge>,
    pub platforms: Vec<Platform>,
    pub deep_water: f32,
    pub water: f32,
    pub grades: Vec<String>,
    pub zones: Vec<Zone>,
    pub districts: Vec<(String, f32, f32, f32, usize)>,
    pub buildings: Vec<Building>,
    pub venues: Vec<String>,
    pub arrival: [f32; 2],
    pub rooms: Vec<Room>,
    pub roofs: Vec<crate::terrain::roofs::Roof>,
    pub blocks: Vec<Block>,
    pub trees: Vec<Scatter>,
    pub rocks: Vec<Scatter>,
    pub npcs: Vec<Site>,
    pub couriers: Vec<Site>,
    pub walkers: Vec<Site>,
    pub nodes: Vec<Site>,
    pub landmarks: Vec<Site>,
    pub spawns: Vec<Site>,
    pub camps: Vec<Site>,
    pub beasts: HashMap<String, Beast>,
    pub rigs: HashMap<String, Rig>,
    pub pivots: HashMap<String, Vec<[f32; 3]>>,
    pub skins: HashMap<String, String>,
    pub waystones: Vec<Site>,
    pub buffs: Value,
}
impl Rules {
    pub fn read(assets: &Assets) -> Result<Self> {
        let data: Self = serde_json::from_slice(&assets.get("rules")?)?;
        ensure!(
            data.version == env!("CARGO_PKG_VERSION"),
            "Game data has the wrong version"
        );
        ensure!(
            data.classes.len() == 7
                && data.paths.len() == data.classes.len()
                && data.paths.iter().flatten().all(|path| matches!(
                    path.role.as_str(),
                    "Healer" | "Tank" | "DPS"
                ) && path.tree.len() == 9
                    && path.spells.len() == 10
                    && path.spells.iter().enumerate().all(|(i, s)| i == s.id
                        && s.ranks[0].level == s.level
                        && s.ranks.last().unwrap().level <= data.cap
                        && s.ranks.windows(2).all(|pair| pair[0].level < pair[1].level))),
            "Incomplete spell or talent definitions"
        );
        ensure!(
            data.styles.shaved < data.styles.cuts.len()
                && data.styles.presets.iter().all(|p| p.valid(&data.styles)),
            "Invalid character presets"
        );
        Ok(data)
    }
    // Only equipment changes in a preview. Class, talents and active
    // food or tonic effects cancel when comparing the two loadouts.
    pub fn outfit(&self, gear: &Gear) -> [u32; 6] {
        let mut values = [0; 6];
        let mut counts = BTreeMap::<&str, usize>::new();
        for (slot, id) in gear {
            let Some(it) = self.items.get(id).filter(|it| &it.slot == slot) else {
                continue;
            };
            for (i, v) in [
                it.hp,
                it.strength,
                it.armor,
                it.slots,
                it.agility,
                it.intellect,
            ]
            .into_iter()
            .enumerate()
            {
                values[i] += v;
            }
            if !it.set.is_empty() {
                *counts.entry(&it.set).or_default() += 1;
            }
        }
        for (key, n) in counts {
            for (i, v) in self.bonuses[key].iter().take(n / 2).enumerate() {
                values[i] += v;
                if i == 1 {
                    values[5] += v;
                }
            }
        }
        values
    }
    pub fn npc(&self, id: &str) -> Option<&Site> {
        self.npcs
            .iter()
            .chain(&self.couriers)
            .chain(&self.walkers)
            .find(|n| n.id == id)
    }
    pub fn skin<'a>(&'a self, kind: &'a str) -> &'a str {
        self.skins.get(kind).map(String::as_str).unwrap_or(kind)
    }
}
