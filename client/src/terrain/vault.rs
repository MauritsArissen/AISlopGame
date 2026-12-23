//! The plan of Tollgrave, the vault below the Broken Choir. The realm walks
//! the same outlines, so the camera, the map and the hero agree on every wall.
use crate::content::Site;
use glam::{Vec2, Vec3, vec2};
use serde::Deserialize;
use std::sync::atomic::{AtomicU32, Ordering};

#[derive(Deserialize, Clone, Default)]
pub struct Plan {
    pub x: f32,
    pub z: f32,
    pub w: f32,
    pub d: f32,
    pub name: String,
    /// Where the way down opens in the world above.
    pub door: Vec2,
    #[cfg(test)]
    pub arrival: Vec2,
    pub exit: Vec2,
    pub spaces: Vec<Space>,
    pub gates: Vec<Gate>,
    /// Cracks in the vaulting that let the night in.
    #[serde(default)]
    pub openings: Vec<Opening>,
    pub wardens: Vec<Dweller>,
    pub packs: Vec<Dweller>,
    /// What the quests ask a hero to read down here.
    #[serde(default)]
    pub inscriptions: Vec<Site>,
}
#[derive(Deserialize, Clone)]
pub struct Space {
    pub id: String,
    /// Passages have no name.
    pub name: String,
    /// The warden who lives here.
    pub lair: String,
    top: f32,
    spring: f32,
    reach: f32,
    floor: Vec<f32>,
    run: Vec<f32>,
    pub shape: Vec<Vec2>,
}
/// Moonlight falls from a crack to the floor in one slanted shaft.
#[derive(Deserialize, Clone)]
pub struct Opening {
    pub from: Vec3,
    pub to: Vec3,
    pub r: f32,
}
#[derive(Deserialize, Clone)]
pub struct Gate {
    pub id: usize,
    pub x: f32,
    pub z: f32,
    w: f32,
    d: f32,
}
impl Gate {
    /// Both ends of the bars, from wall to wall.
    pub fn ends(&self) -> [Vec2; 2] {
        let half = if self.w > self.d {
            vec2(self.w, 0.)
        } else {
            vec2(0., self.d)
        } * 0.5;
        let at = vec2(self.x, self.z);
        [at - half, at + half]
    }
}
#[derive(Deserialize, Clone)]
pub struct Dweller {
    #[serde(rename = "type")]
    pub kind: String,
    pub x: f32,
    pub z: f32,
}

impl Space {
    /// Distance to the outline, negative on the floor.
    pub fn edge(&self, p: Vec2) -> f32 {
        let n = self.shape.len();
        (0..n)
            .map(|i| {
                let (a, b) = (self.shape[i], self.shape[(i + 1) % n]);
                let side = (b - a).normalize();
                (p.x - a.x) * side.y - (p.y - a.y) * side.x
            })
            .fold(f32::NEG_INFINITY, f32::max)
    }
    fn level(&self, p: Vec2) -> f32 {
        let &[ax, az, bx, bz] = self.run.as_slice() else {
            return self.floor[0];
        };
        let (a, b) = (vec2(ax, az), vec2(bx, bz));
        let k = ((p - a).dot(b - a) / a.distance_squared(b)).clamp(0., 1.);
        self.floor[0] + (self.floor[1] - self.floor[0]) * k
    }
    /// How far a spot is inside, for a camera that keeps off the stone. The
    /// mouth of a passage reaches into the hall, under the arch.
    fn depth(&self, p: Vec2) -> f32 {
        let &[ax, az, bx, bz] = self.run.as_slice() else {
            return -self.edge(p);
        };
        let (a, b) = (vec2(ax, az), vec2(bx, bz));
        let way = (b - a).normalize();
        let along = (p - a).dot(way);
        if along < -0.9 || along > a.distance(b) + 0.9 {
            return -1.;
        }
        let half = self
            .shape
            .iter()
            .map(|q| (*q - a).perp_dot(way).abs())
            .fold(0., f32::max);
        half - (p - a).perp_dot(way).abs()
    }
    /// The curve of the vaulting, `d` metres in from the wall.
    fn rise(&self, d: f32) -> f32 {
        let k = 1. - (d / self.reach).clamp(0., 1.);
        self.spring + (self.top - self.spring) * (1. - k * k).sqrt()
    }
}

impl Plan {
    pub fn contains(&self, p: Vec2) -> bool {
        (p.x - self.x).abs() * 2. <= self.w && (p.y - self.z).abs() * 2. <= self.d
    }
    pub fn hall(&self, p: Vec2) -> Option<&Space> {
        let halls = self.spaces.iter().filter(|s| !s.name.is_empty());
        halls
            .map(|s| (s.edge(p), s))
            .filter(|(d, _)| *d < 5.5)
            .min_by(|a, b| a.0.total_cmp(&b.0))
            .map(|(_, s)| s)
    }
    /// Height of the vaulting over a spot. Nothing overhead is solid rock.
    pub fn ceiling(&self, p: Vec2) -> Option<f32> {
        self.spaces
            .iter()
            .filter_map(|s| {
                let d = s.edge(p);
                (d < 0.4).then(|| s.level(p) + s.rise(-d))
            })
            .reduce(f32::max)
    }
}

#[derive(Default)]
pub struct Vault {
    plan: Plan,
    // Portcullises that stand closed in this party's copy, one bit each.
    shut: AtomicU32,
}
impl std::ops::Deref for Vault {
    type Target = Plan;
    fn deref(&self) -> &Plan {
        &self.plan
    }
}
impl Vault {
    pub fn new(plan: Plan) -> Self {
        Self {
            plan,
            shut: AtomicU32::new(0),
        }
    }
    /// A camera has to stay below the stone, inside the walls.
    pub fn blocks_camera(&self, p: Vec2, y: f32) -> bool {
        let open = |s: &Space| {
            let d = s.depth(p);
            d > 0.3 && y < s.level(p) + s.rise(d) - 0.42
        };
        self.contains(p) && !self.spaces.iter().any(open)
    }
    pub fn close(&self, mask: u32) {
        self.shut.store(mask, Ordering::Relaxed)
    }
    pub fn shut(&self) -> u32 {
        self.shut.load(Ordering::Relaxed)
    }
    /// Whether a closed portcullis stands on this spot.
    pub fn barred(&self, p: Vec2, r: f32) -> bool {
        let mask = self.shut();
        mask != 0
            && self.plan.gates.iter().any(|g| {
                mask >> g.id & 1 != 0
                    && (p.x - g.x).abs() < g.w * 0.5 + r
                    && (p.y - g.z).abs() < g.d * 0.5 + r
            })
    }
}
