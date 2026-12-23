use crate::assets::Assets;
use anyhow::{Result, ensure};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::{BTreeMap, HashMap, HashSet};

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
    pub weapon: String,
    pub color: String,
    pub intro: String,
}
/// What every ability is paid with.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Pool {
    Mana,
    Focus,
    Energy,
}
impl Pool {
    pub fn name(self) -> &'static str {
        match self {
            Pool::Mana => "mana",
            Pool::Focus => "Focus",
            Pool::Energy => "Energy",
        }
    }
}
/// How a path shows what it has gathered.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Gauge {
    /// One small picture for each.
    Pips,
    /// A bar that fills.
    Bar,
    /// A bar without an end. The number is what counts.
    Heat,
}
/// What a path builds with its small abilities and spends on its large ones.
#[derive(Debug, Deserialize)]
pub struct Resource {
    pub name: String,
    pub one: String,
    pub sheet: String,
    pub icon: usize,
    pub tint: Tint,
    pub note: String,
    pub style: Gauge,
    pub max: u32,
    /// The mark on the enemy that counts for it. Empty when it is ours.
    #[serde(default)]
    pub on: String,
}
/// Something a hero left on an enemy for everybody to see.
#[derive(Debug, Deserialize)]
pub struct Mark {
    pub key: String,
    pub name: String,
    pub sheet: String,
    pub icon: usize,
    pub note: String,
}
/// The light an ability is painted with.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Tint {
    Sun,
    Ember,
    Moon,
    Leaf,
    Pink,
    Pale,
    Blush,
    Sky,
    Rose,
    Violet,
    Lime,
}
/// How the body performs an ability.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Act {
    Strike,
    Ward,
    Raise,
    Leap,
    Finish,
    Shot,
    Channel,
}
/// One performance per ability in the game. Effect packets name it by index.
#[derive(Debug, Deserialize)]
pub struct Ability {
    pub key: String,
    pub c: usize,
    pub name: String,
    pub sheet: String,
    pub icon: usize,
    pub act: Act,
    pub form: String,
    pub tint: Tint,
    pub flight: f32,
    pub sound: String,
    /// What the body does. See actors/moves.rs.
    pub pose: String,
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
    /// How many heroes a quest is made for, the fewest and the most. One may
    /// always try alone.
    pub party: Option<[u32; 2]>,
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
    /// Radians per second about the local front axis.
    #[serde(default)]
    pub spin: f32,
    /// The portcullis of the vault that this one draws.
    #[serde(default)]
    pub gate: usize,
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
    /// What the hands do while nothing else needs them.
    #[serde(default)]
    pub stand: String,
}
#[derive(Deserialize)]
pub struct Specialization {
    pub name: String,
    pub role: String,
    pub note: String,
    pub sheet: String,
    pub icon: usize,
    pub pool: Pool,
    pub resource: Option<Resource>,
    /// Everything before this place in the book has a lesson. The rest comes
    /// from talents.
    pub lessons: usize,
    /// How many of those every path of the class shares.
    pub shared: usize,
    pub spells: Vec<Spell>,
    pub tree: Vec<Talent>,
    /// Where the path likes to have its abilities.
    pub bar: Vec<String>,
}
#[derive(Deserialize)]
pub struct Spell {
    pub id: usize,
    /// Place in the arsenal. Nobody performs what is always on.
    pub k: i32,
    pub key: String,
    pub name: String,
    pub sheet: String,
    pub icon: usize,
    pub words: String,
    pub text: String,
    pub cd: f32,
    pub cost: f32,
    pub cast: f32,
    pub channel: f32,
    pub range: f32,
    pub radius: f32,
    pub charges: u32,
    pub gain: f32,
    pub spend: f32,
    pub below: f32,
    pub mobile: f32,
    pub reflex: bool,
    pub hushproof: bool,
    pub all: bool,
    /// Always on. It has no key.
    pub passive: bool,
    /// Only outside a fight.
    pub calm: bool,
    /// Another lesson takes its place in this path.
    #[serde(default)]
    pub hidden: bool,
    /// "fade" asks for a hero nobody can see.
    pub needs: String,
    /// "bear" only works in that shape, "any" works in every shape.
    pub form: String,
    pub aim: String,
    pub level: u32,
    pub price: u32,
    /// The node that grants this spell. Lessons have none.
    pub talent: Option<usize>,
}
fn tidy(n: f32) -> String {
    let n = (n * 10.).round() / 10.;
    n.to_string()
}
/// Fill the numbered gaps of a sentence.
pub fn fill<T: AsRef<str>>(words: &str, values: &[T]) -> String {
    let mut out = words.to_owned();
    for (i, v) in values.iter().enumerate() {
        out = out.replace(&format!("{{{i}}}"), v.as_ref())
    }
    out
}
/// The numbers one hero casts with, after ranks, gear and talents.
#[derive(Deserialize, Clone, Debug, Default)]
pub struct Lesson(
    pub f32,
    pub f32,
    pub f32,
    pub f32,
    pub f32,
    pub f32,
    pub u32,
    pub f32,
    pub f32,
    pub Vec<String>,
);
impl Lesson {
    pub fn cd(&self) -> f32 {
        self.0
    }
    pub fn cost(&self) -> f32 {
        self.1
    }
    pub fn cast(&self) -> f32 {
        self.2
    }
    pub fn channel(&self) -> f32 {
        self.3
    }
    pub fn range(&self) -> f32 {
        self.4
    }
    pub fn radius(&self) -> f32 {
        self.5
    }
    pub fn charges(&self) -> u32 {
        self.6.max(1)
    }
    pub fn spend(&self) -> f32 {
        self.7
    }
}
impl Spell {
    /// The spell as printed, for heroes who do not know it yet.
    pub fn plain(&self) -> Lesson {
        Lesson(
            self.cd,
            self.cost,
            self.cast,
            self.channel,
            self.range,
            self.radius,
            self.charges,
            self.spend,
            self.below,
            vec![],
        )
    }
    pub fn describe(&self, own: Option<&Lesson>) -> String {
        match own {
            Some(own) if !own.9.is_empty() => fill(&self.words, &own.9),
            _ => self.text.clone(),
        }
    }
    pub fn reach(&self, own: &Lesson) -> String {
        let label = match self.aim.as_str() {
            "ground" => "Ground",
            "ally" => "Friend",
            "either" => "Friend or enemy",
            "fallen" => "Fallen friend",
            "self" => "Self",
            _ => "Enemy",
        };
        let mut text = label.to_owned();
        if own.range() > 0. {
            text += &format!("  ·  {} m", tidy(own.range()));
        }
        if own.radius() > 0. {
            text += &format!("  ·  {} m area", tidy(own.radius()));
        }
        text
    }
    /// Cost, cast time and recovery in one line, as on the tooltip. Mana is
    /// a share of what the hero has, and stays one until somebody is asked.
    pub fn terms(&self, own: &Lesson, path: &Specialization, most: f32) -> String {
        if self.passive {
            return "Always on".into();
        }
        let mut parts = vec![];
        if let Some(resource) = path.resource.as_ref().filter(|_| own.spend() > 0.) {
            parts.push(if self.all {
                format!("Spends all {}", resource.name)
            } else if own.spend() == 1. {
                format!("1 {}", resource.one)
            } else {
                format!("{} {}", tidy(own.spend()), resource.name)
            })
        }
        if own.cost() > 0. {
            parts.push(match path.pool {
                Pool::Mana if most > 0. => format!("{:.0} mana", own.cost() * most / 100.),
                Pool::Mana => format!("{}% mana", tidy(own.cost())),
                pool => format!("{} {}", tidy(own.cost()), pool.name()),
            })
        }
        parts.push(if own.channel() > 0. {
            format!("{}s channel", tidy(own.channel()))
        } else if own.cast() > 0. {
            format!("{}s cast", tidy(own.cast()))
        } else {
            "Instant".into()
        });
        if own.cd() >= 90. {
            parts.push(format!("{} min recovery", tidy(own.cd() / 60.)))
        } else if own.cd() > 0. {
            parts.push(format!("{}s recovery", tidy(own.cd())))
        }
        if own.charges() > 1 {
            parts.push(format!("{} charges", own.charges()))
        }
        parts.join("  ·  ")
    }
    /// When it can be pressed at all, for the last line of the tooltip.
    pub fn demand(&self) -> Option<&'static str> {
        match (self.form.as_str(), self.needs.as_str(), self.calm) {
            ("bear", ..) => Some("Only as a bear."),
            (_, "fade", _) => Some("Only while nobody can see you."),
            (.., true) => Some("Only outside a fight."),
            _ => None,
        }
    }
}
#[derive(Clone, Copy, PartialEq, Eq, Debug, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum NodeKind {
    Passive,
    Active,
    Choice,
}
/// One place in a talent tree. The class half is side 0, the
/// specialization half side 1. A row opens once enough points lie above it.
#[derive(Deserialize)]
pub struct Talent {
    pub id: usize,
    pub side: usize,
    pub x: usize,
    pub y: usize,
    pub gate: u32,
    pub max: u32,
    pub kind: NodeKind,
    pub spell: Option<usize>,
    #[serde(default)]
    pub options: Vec<Gift>,
    pub name: String,
    pub sheet: String,
    pub icon: usize,
    pub words: String,
    pub values: Vec<f32>,
}
#[derive(Deserialize)]
pub struct Gift {
    pub name: String,
    pub sheet: String,
    pub icon: usize,
    pub words: String,
    pub values: Vec<f32>,
}
pub fn grown(words: &str, values: &[f32], rank: u32) -> String {
    let values: Vec<_> = values
        .iter()
        .map(|v| tidy(v * rank.max(1) as f32))
        .collect();
    fill(words, &values)
}
impl Talent {
    pub fn spent(&self, ranks: &[u32]) -> u32 {
        let rank = ranks.get(self.id).copied().unwrap_or_default();
        if self.kind == NodeKind::Choice {
            rank.min(1)
        } else {
            rank
        }
    }
    pub fn filled(&self, ranks: &[u32]) -> bool {
        self.spent(ranks) >= self.max
    }
}
impl Specialization {
    pub fn invested(&self, ranks: &[u32], side: usize) -> u32 {
        let half = self.tree.iter().filter(|n| n.side == side);
        half.map(|n| n.spent(ranks)).sum()
    }
    /// Points missing above this row before its gate opens.
    pub fn missing(&self, ranks: &[u32], node: &Talent) -> u32 {
        let above = self
            .tree
            .iter()
            .filter(|n| n.side == node.side && n.y < node.y);
        node.gate
            .saturating_sub(above.map(|n| n.spent(ranks)).sum())
    }
    pub fn open(&self, ranks: &[u32], node: &Talent) -> bool {
        self.missing(ranks, node) == 0
    }
    pub fn spell(&self, key: &str) -> Option<&Spell> {
        self.spells.iter().find(|s| s.key == key)
    }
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
    pub presets: [Appearance; 10],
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
/// How a kind of animal spends the time between two walks.
#[derive(Clone, Copy, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum Habit {
    /// Eats and lies down to chew it all again.
    Graze,
    /// Eats standing up, with one ear open.
    Browse,
    Peck,
    Sit,
    Swim,
}
#[derive(Deserialize)]
pub struct Breed {
    pub family: u32,
    pub speed: f32,
    pub stay: f32,
    pub shy: f32,
    pub habit: Habit,
}
/// One animal of the scenery, on its own patch of ground.
#[derive(Deserialize)]
pub struct Stock {
    pub kind: String,
    pub x: f32,
    pub z: f32,
    pub roam: f32,
    pub size: f32,
    pub seed: u32,
    #[serde(default)]
    pub young: bool,
}
#[derive(Deserialize)]
pub struct Rules {
    pub paddock: Vec<StableHorse>,
    pub fauna: HashMap<String, Breed>,
    /// Shapes and helpers: family, size and height before that.
    pub wights: HashMap<String, (u32, f32, f32)>,
    /// The body that goes with a buff.
    pub shapes: HashMap<String, String>,
    /// The body and the name of every kind of helper.
    pub callers: HashMap<String, (String, String, String)>,
    pub flock: Vec<Stock>,
    pub lights: Vec<Lamp>,
    pub bell: [f32; 2],
    pub anvils: Vec<[f32; 2]>,
    pub styles: Styles,
    pub paths: Vec<Vec<Specialization>>,
    pub arsenal: Vec<Ability>,
    pub marks: Vec<Mark>,
    /// Keys in a row and keys in all.
    pub bars: [usize; 2],
    /// Class and specialization points available at each level.
    pub allowance: Vec<[u32; 2]>,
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
    /// Creatures that never start a fight themselves.
    pub neutral: HashSet<String>,
    pub rigs: HashMap<String, Rig>,
    pub pivots: HashMap<String, Vec<[f32; 3]>>,
    pub skins: HashMap<String, String>,
    pub waystones: Vec<Site>,
    pub vault: crate::terrain::vault::Plan,
    pub buffs: Value,
}
impl Rules {
    /// The skeleton and gait shared by a kind of animal.
    pub fn family(&self, kind: &str) -> u32 {
        self.beasts
            .get(kind)
            .map(|a| a.1)
            .or_else(|| self.fauna.get(kind).map(|a| a.family))
            .or_else(|| self.wights.get(kind).map(|a| a.0))
            .unwrap_or(12)
    }
    pub fn read(assets: &Assets) -> Result<Self> {
        let data: Self = serde_json::from_slice(&assets.get("rules")?)?;
        ensure!(
            data.version == env!("CARGO_PKG_VERSION"),
            "Game data has the wrong version"
        );
        ensure!(
            data.classes.len() == 5
                && data.paths.len() == data.classes.len()
                && data.bars == [crate::game::actions::SLOTS, crate::game::actions::KEYS]
                && data.paths.iter().flatten().all(|path| matches!(
                    path.role.as_str(),
                    "Healer" | "Tank" | "DPS"
                ) && path.tree.iter().enumerate().all(|(i, n)| i == n.id
                    && (n.kind == NodeKind::Choice) == (n.options.len() == 2)
                    && (n.kind == NodeKind::Active) == n.spell.is_some())
                    && path.bar.len() == data.bars[1]
                    && path.lessons < path.spells.len()
                    && path.spells.iter().enumerate().all(|(i, s)| i == s.id
                        && (i < path.lessons) == s.talent.is_none()
                        && s.level <= data.cap
                        && match usize::try_from(s.k) {
                            Ok(k) => data.arsenal.get(k).is_some_and(|a| a.key == s.key),
                            _ => s.passive,
                        })),
            "Incomplete spell or talent definitions"
        );
        ensure!(
            data.allowance.len() == data.cap as usize + 1,
            "Missing talent points"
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
    pub fn ability(&self, k: usize) -> Option<&Ability> {
        self.arsenal.get(k)
    }
    pub fn path(&self, class: usize, spec: usize) -> &Specialization {
        let paths = &self.paths[class];
        paths.get(spec).unwrap_or(&paths[0])
    }
    /// Which roles a class can play, the way its card names them.
    pub fn roles(&self, class: usize) -> String {
        let mut roles: Vec<&str> = vec![];
        for path in &self.paths[class] {
            if !roles.contains(&path.role.as_str()) {
                roles.push(&path.role)
            }
        }
        roles.join("   ·   ")
    }
    /// Something to walk up to and read, above the ground or below it.
    pub fn site(&self, id: &str) -> Option<&Site> {
        self.landmarks
            .iter()
            .chain(&self.vault.inscriptions)
            .find(|n| n.id == id)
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
