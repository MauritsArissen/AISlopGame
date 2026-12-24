//! Triangle, bridge and elevated walkway height lookups for the camera, feet and client prediction.
//! Collision still resolves on the realm. Both use the same exported footprints.
use crate::{
    assets::Assets,
    content::{Bounds, Bridge, Platform, Room, Rules},
};
use anyhow::{Result, ensure};
use glam::{Vec2, Vec3, vec2, vec3};
use std::collections::HashMap;
pub mod roofs;
pub mod trails;
pub mod vault;
pub const MAX_GRADE: f32 = 0.94;

#[repr(C)]
#[derive(Clone, Copy, Debug, bytemuck::Pod, bytemuck::Zeroable)]
pub struct Cell {
    elevation: i16,
    pub dirt: u8,
    pub paving: u8,
    pub crag: u8,
    pub region: u8,
}
impl Cell {
    pub fn floor(self) -> f32 {
        self.elevation as f32 / 128.
    }
    pub fn zone(&self) -> usize {
        (self.region & 63) as usize
    }
    pub fn near_platform(&self) -> bool {
        self.region & 64 != 0
    }
    pub fn bridge(&self) -> bool {
        self.region & 128 != 0
    }
}
#[derive(Clone, Copy)]
struct Obstacle {
    axis: Vec2,
    center: Vec2,
    half: Vec2,
    roof: f32,
    low: bool,
    cutaway: bool,
    room: usize,
}
impl Obstacle {
    fn contains(&self, p: Vec2, margin: f32) -> bool {
        self.axis
            .rotate(p - self.center)
            .abs()
            .cmplt(self.half + Vec2::splat(margin))
            .all()
    }
}
fn projected(half: Vec2, axis: Vec2) -> Vec2 {
    let a = axis.abs();
    vec2(a.dot(half), a.y * half.x + a.x * half.y)
}
/// Leaves fall where the crowns are, and pile up where crowns meet.
fn fallen(r: &Rules) -> Vec<u8> {
    let b = r.bounds;
    let mut out = vec![0u8; b.count()];
    for t in &r.trees {
        let reach = t.s * if t.pine { 2.9 } else { 3.7 };
        let (x0, x1) = ((t.x - reach).ceil() as i32, (t.x + reach) as i32);
        let (z0, z1) = ((t.z - reach).ceil() as i32, (t.z + reach) as i32);
        for z in z0.max(b.north)..=z1.min(b.south) {
            for x in x0.max(b.west)..=x1.min(b.east) {
                let d = vec2(x as f32 - t.x, z as f32 - t.z).length() / reach;
                let cell = &mut out[((z - b.north) * b.stride() + x - b.west) as usize];
                *cell = cell.saturating_add(((1. - d * d).max(0.) * 200.) as u8);
            }
        }
    }
    out
}
pub struct Terrain {
    pub bounds: Bounds,
    pub deep_water: f32,
    pub cells: Vec<Cell>,
    /// How deep the leaves lie under the trees, one byte per cell.
    litter: Vec<u8>,
    pub trails: trails::Chart,
    pub vault: vault::Vault,
    bridges: Vec<Bridge>,
    platforms: Vec<Platform>,
    rooms: Vec<Room>,
    covers: roofs::Covers,
    grid: HashMap<(i32, i32), Vec<Obstacle>>,
}
impl Terrain {
    pub fn load(a: &Assets, r: &Rules) -> Result<Self> {
        let bytes = a.get("terrain")?;
        ensure!(
            bytes.len() == r.bounds.count() * std::mem::size_of::<Cell>(),
            "Terrain size mismatch"
        );
        let mut grid: HashMap<_, Vec<_>> = HashMap::new();
        for b in &r.blocks {
            let o = Obstacle {
                center: vec2(b.x, b.z),
                axis: b.axis,
                half: vec2(b.w, b.d) * 0.5,
                roof: b.base + b.h,
                low: b.h <= 1.55,
                cutaway: b.cutaway,
                room: b.room,
            };
            let span = projected(o.half, o.axis);
            let a = ((o.center - span - Vec2::ONE) / 8.).floor().as_ivec2();
            let z = ((o.center + span + Vec2::ONE) / 8.).floor().as_ivec2();
            for x in a.x..=z.x {
                for y in a.y..=z.y {
                    grid.entry((x, y)).or_default().push(o)
                }
            }
        }
        Ok(Self {
            bounds: r.bounds,
            deep_water: r.deep_water,
            bridges: r.bridges.clone(),
            platforms: r.platforms.clone(),
            rooms: r.rooms.clone(),
            covers: roofs::Covers::new(&r.roofs),
            litter: fallen(r),
            trails: trails::Chart::load(a, r.bounds)?,
            vault: vault::Vault::new(r.vault.clone()),
            grid,
            cells: bytes
                .as_chunks::<6>()
                .0
                .iter()
                .map(|sample| bytemuck::pod_read_unaligned(sample))
                .collect(),
        })
    }
    fn index(&self, x: i32, z: i32) -> usize {
        let b = self.bounds;
        let row = z.clamp(b.north, b.south) - b.north;
        (row * b.stride() + x.clamp(b.west, b.east) - b.west) as usize
    }
    pub fn cell(&self, x: i32, z: i32) -> Cell {
        self.cells[self.index(x, z)]
    }
    /// Fallen leaves around a point, from bare to a full bed of them.
    pub fn litter(&self, x: i32, z: i32) -> f32 {
        self.litter[self.index(x, z)] as f32 / 255.
    }
    pub fn at(&self, p: Vec2) -> Cell {
        self.cell(p.x.round() as i32, p.y.round() as i32)
    }
    pub fn sample(&self, p: Vec2, walk: bool) -> f32 {
        let base = p.floor();
        let (x, z) = (base.x as i32, base.y as i32);
        let h = |x, z| self.cell(x, z).floor();
        // Platforms use an exact footprint and continuous stair pitch.
        // The extra cell around them only narrows the lookup.
        if walk
            && self.cell(x, z).near_platform()
            && let Some(y) = self.platforms.iter().find_map(|s| s.level(p))
        {
            return y;
        }
        // Never blend across the edge of a bridge. That would turn the
        // vertical side of its deck into a ramp for one entire grid cell.
        if walk
            && (self.cell(x, z).bridge()
                || self.cell(x + 1, z).bridge()
                || self.cell(x, z + 1).bridge()
                || self.cell(x + 1, z + 1).bridge())
        {
            if let Some(y) = self.bridges.iter().find_map(|s| s.deck(p)) {
                return y;
            }
        };
        let uv = p - base;
        h(x, z) * (1. - uv.max_element())
            + h(x + 1, z + 1) * uv.min_element()
            + if uv.x > uv.y {
                h(x + 1, z) * (uv.x - uv.y)
            } else {
                h(x, z + 1) * (uv.y - uv.x)
            }
    }
    pub fn steep(&self, p: Vec2) -> bool {
        let base = p.floor();
        let uv = p - base;
        let (x, z) = (base.x as i32, base.y as i32);
        let low = self.cell(x, z);
        let high = self.cell(x + 1, z + 1);
        let side = if uv.x > uv.y {
            self.cell(x + 1, z)
        } else {
            self.cell(x, z + 1)
        };
        if (low.near_platform() || low.bridge() || high.bridge() || side.bridge())
            && self.sample(p, true) != self.sample(p, false)
        {
            return false;
        }
        (side.floor() - low.floor()).powi(2) + (high.floor() - side.floor()).powi(2)
            > MAX_GRADE * MAX_GRADE
    }
    pub fn point(&self, p: Vec2) -> Vec3 {
        vec3(p.x, self.sample(p, true), p.y)
    }
    fn bucket(&self, p: Vec2) -> &[Obstacle] {
        let i = (p / 8.).floor().as_ivec2();
        self.grid
            .get(&(i.x, i.y))
            .map(Vec::as_slice)
            .unwrap_or_default()
    }
    pub fn blocked(&self, p: Vec2, r: f32, at_y: f32) -> bool {
        self.bucket(p)
            .iter()
            .any(|o| at_y < o.roof && o.contains(p, r))
    }
    // Advisory preview for ground spells. The server independently checks
    // the precise intersection with terrain and each obstacle on cast.
    pub fn sight(&self, from: Vec2, lift: f32, to: Vec2) -> bool {
        let y0 = self.sample(from, true) + lift + 1.34;
        let y1 = self.sample(to, true) + 1.34;
        let n = (from.distance(to) / 0.12)
            .max((y0 - y1).abs() / 0.4)
            .ceil()
            .max(1.) as u32;
        for i in 0..=n {
            let k = i as f32 / n as f32;
            let p = from.lerp(to, k);
            let y = y0 + (y1 - y0) * k;
            if self.sample(p, true) > y - 0.06
                || self.blocked(p, 0., y - 0.03)
                || self.vault.barred(p, 0.05)
                || self.roof_blocks(p, y, 0)
            {
                return false;
            }
        }
        true
    }
    // Nameplates and the interaction cursor should not reach through
    // hillside silhouettes or buildings. Use the same cutaways as the camera.
    pub fn room(&self, p: Vec2) -> usize {
        self.rooms
            .iter()
            .find(|r| r.contains(p))
            .map_or(0, |r| r.id)
    }
    pub fn ceiling(&self, room: usize) -> f32 {
        self.rooms[room - 1].ceiling
    }
    pub fn visible(&self, eye: Vec3, point: Vec3, interior: usize) -> bool {
        // Only look through a cut wall into the same building. A nameplate
        // across the street can still be occluded by the far wall.
        let interior =
            if interior != 0 && self.interior(vec2(point.x, point.z), point.y) == interior {
                interior
            } else {
                0
            };
        let n = (eye.distance(point) / 0.42).ceil() as u32;
        for i in 1..n {
            let at = eye.lerp(point, i as f32 / n as f32);
            let p = vec2(at.x, at.z);
            if self.sample(p, true) > at.y || self.blocks_camera(p, at.y, interior) {
                return false;
            }
        }
        true
    }
    pub fn blocks_camera(&self, p: Vec2, at_y: f32, interior: usize) -> bool {
        self.roof_blocks(p, at_y, interior)
            || self.vault.blocks_camera(p, at_y)
            || self.bucket(p).iter().any(|o| {
                !o.cutaway
                    && (interior == 0 || o.room != interior)
                    && at_y < o.roof
                    && o.contains(p, 0.15)
            })
    }
    #[cfg(test)]
    pub fn support(&self, p: Vec2, floor: f32) -> f32 {
        self.support_below(p, floor, floor)
    }
    pub fn support_below(&self, p: Vec2, floor: f32, feet: f32) -> f32 {
        let floor = self
            .roof(p)
            .filter(|r| feet >= r.bottom - 0.015)
            .map_or(floor, |r| floor.max(r.top));
        self.bucket(p)
            .iter()
            .filter(|o| (o.low || feet + 0.015 >= o.roof) && o.contains(p, 0.37))
            .fold(floor, |top, o| top.max(o.roof))
    }
    fn advance(&self, p: &mut Vec2, to: Vec2, feet: &mut f32) {
        if *p == to || self.blocked(to, 0.37, *feet + 0.015) {
            return;
        }
        // Somebody caught below a falling portcullis can still step out.
        if self.vault.barred(to, 0.37) && !self.vault.barred(*p, 0.37) {
            return;
        }
        let base = self.sample(*p, true);
        let next = self.sample(to, true);
        let distance = p.distance(to);
        if next <= self.deep_water && next < base {
            return;
        }
        if next > base.max(*feet) + 0.00001
            && (next > base + distance * MAX_GRADE + 0.00001 || self.steep((*p + to) * 0.5))
        {
            return;
        }
        if feet.is_finite()
            && let Some(b) = self.roof(to)
            && *feet >= b.bottom - 0.015
        {
            let follow = self.roof(*p).is_some_and(|a| {
                (a.top - *feet).abs() < 0.021 && (a.top - b.top).abs() <= distance * 1.85 + 0.015
            });
            if follow {
                *feet = b.top
            } else if *feet + 0.015 < b.top {
                return;
            }
        }
        *p = to
    }
    pub fn step(&self, p: &mut Vec2, delta: Vec2, mut feet: f32) -> f32 {
        let steps = (delta.length() / 0.28).ceil().max(1.);
        // Accumulating tiny f32 displacements far from the origin causes
        // centimetres of drift on a long deck. Rebase only a blocked axis.
        let mut origin = *p;
        for i in 1..=steps as usize {
            let advance = delta * (i as f32 / steps);
            let q = (origin + advance).clamp(self.bounds.origin(), self.bounds.end());
            self.advance(p, vec2(q.x, p.y), &mut feet);
            self.advance(p, vec2(p.x, q.y), &mut feet);
            if p.x != q.x {
                origin.x = p.x - advance.x;
            }
            if p.y != q.y {
                origin.y = p.y - advance.y;
            }
        }
        feet
    }
}

#[cfg(test)]
impl Terrain {
    pub(crate) fn level_ground() -> Self {
        Self {
            bounds: Bounds {
                west: -24,
                east: 24,
                north: -24,
                south: 24,
            },
            deep_water: -1.65,
            bridges: Vec::new(),
            platforms: Vec::new(),
            rooms: Vec::new(),
            covers: Default::default(),
            trails: Default::default(),
            vault: Default::default(),
            cells: vec![bytemuck::Zeroable::zeroed(); 49 * 49],
            litter: vec![0; 49 * 49],
            grid: HashMap::new(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn steep_triangle_cannot_be_climbed_by_strafing() {
        let mut t = Terrain::level_ground();
        for (i, c) in t.cells.iter_mut().enumerate() {
            c.elevation = (i % 49 + i / 49) as i16 * 101;
        }
        let mut p = Vec2::ZERO;
        assert!(t.steep(p));
        for _ in 0..15 {
            t.step(&mut p, Vec2::X * 0.25, f32::NEG_INFINITY);
            t.step(&mut p, Vec2::Y * 0.25, f32::NEG_INFINITY);
        }
        assert_eq!(p, Vec2::ZERO);
        t.step(&mut p, Vec2::splat(-0.15), f32::NEG_INFINITY);
        assert!(p.distance(Vec2::splat(-0.15)) < 0.001);
    }
    #[test]
    fn bellhaven_wall_sightlines_follow_the_angled_thresholds() {
        let a = Assets::bundled().unwrap();
        let r = Rules::read(&a).unwrap();
        let t = Terrain::load(&a, &r).unwrap();
        let mut count = 0;
        for room in &t.rooms {
            let at = vec2(room.x, room.z);
            // The West Ferry cottage also falls inside the town radius.
            // Only the named plots belong to the directory of angled houses.
            if r.venues[room.id - 1].is_empty() {
                continue;
            }
            count += 1;
            let forward = vec2(room.axis.y, room.axis.x);
            let approach = at + forward * (room.d * 0.5 + 1.6);
            let side = at + forward.perp() * (room.w * 0.5 + 1.);
            assert_eq!(t.room(at), room.id);
            assert_eq!(t.room(approach), 0);
            assert!(t.sight(approach, 0., at));
            assert!(!t.sight(side, 0., at));
            let mut p = approach;
            t.step(&mut p, at - approach, f32::NEG_INFINITY);
            assert!(
                p.distance(at) < 0.01,
                "Blocked on the way into room {}",
                room.id
            );
            t.step(&mut p, approach - at, f32::NEG_INFINITY);
            assert!(p.distance(approach) < 0.01);
        }
        assert_eq!(count, 20);
    }

    #[test]
    fn stairs_rise_smoothly_without_opening_the_sides_of_the_walkway() {
        let a = Assets::bundled().unwrap();
        let r = Rules::read(&a).unwrap();
        let t = Terrain::load(&a, &r).unwrap();
        // Five overlooks with stairs and the ramp, pier, gangway and
        // stepped-width hull in Bellhaven.
        assert_eq!(t.platforms.len(), 17);
        for s in &t.platforms {
            let gradient = vec2(s.dx, s.dz);
            let span = vec2(s.w, s.d);
            let p = vec2(s.x, s.z);
            assert!((t.sample(p, true) - s.y).abs() < 0.001);
            for j in -2..=2 {
                let v = p + span * j as f32 * 0.25;
                assert!((t.sample(v, true) - s.level(v).unwrap()).abs() < 0.001);
            }
            if gradient.length_squared() == 0. {
                continue;
            }
            let direction = gradient.normalize();
            let start = p - direction * (span * 0.5 + Vec2::ONE);
            let end = p + direction * (span * 0.5 + Vec2::ONE);
            let mut here = start;
            for goal in [end, start] {
                let delta = goal - here;
                t.step(&mut here, delta, f32::NEG_INFINITY);
                assert!(here.distance(goal) < 0.01, "Blocked on {p:?}");
            }
            if gradient.length() * span.max_element() < 1.46 {
                // A jump can clear the low ferry ramp from the side.
                continue;
            }
            let edge = p + direction.perp() * (span * 0.5 + Vec2::ONE);
            here = edge;
            let peak = t.sample(here, true) + 1.46;
            t.step(&mut here, p - edge, peak);
            assert!((here - p).length() > span.min_element() / 2.);
        }
    }

    #[test]
    fn walk_from_the_quays_to_the_wherry_and_back() {
        let a = Assets::bundled().unwrap();
        let r = Rules::read(&a).unwrap();
        let t = Terrain::load(&a, &r).unwrap();
        let path = [
            vec2(-27., -5.),
            vec2(-33.542, -5.),
            vec2(-33.542, -8.589),
            vec2(-38.125, -8.589),
            vec2(-38.125, -11.751),
        ];
        let mut here = path[0];
        for &goal in path.iter().skip(1).chain(path.iter().rev().skip(1)) {
            let delta = goal - here;
            t.step(&mut here, delta, f32::NEG_INFINITY);
            assert!(
                here.distance(goal) < 0.001,
                "Stopped at {here:?}, wanted {goal:?}"
            );
            let deck = if goal == path[0] { 0. } else { 0.125 };
            assert!((t.sample(here, true) - deck).abs() < 0.001);
        }
        let fish = vec2(-36.84, -5.);
        assert!(t.sample(fish, true) < r.water - 0.1);
        assert!(t.blocked(vec2(-36.946, -11.8125), 0.1, 0.125));
        for horse in &r.paddock {
            let at = vec2(horse.x, horse.z);
            assert!(t.blocked(at, 0.25, t.sample(at, true)));
        }
    }

    #[test]
    fn exported_bridges_have_open_decks_and_match_collision() {
        let assets = Assets::bundled().unwrap();
        let rules = Rules::read(&assets).unwrap();
        let t = Terrain::load(&assets, &rules).unwrap();
        assert_eq!(t.bridges.iter().filter(|b| b.stone).count(), 2);
        for b in &t.bridges {
            let (x, z) = (b.x, b.z);
            let at = vec2(x, z);
            let across = vec2(b.dx, b.dz);
            let side = across.perp();
            let reach = b.half + 2.;
            for dir in [-1., 1.] {
                let mut p = at - across * reach * dir;
                t.step(&mut p, across * 2. * reach * dir, f32::NEG_INFINITY);
                assert!(
                    p.distance(at + across * reach * dir) < 0.01,
                    "Blocked deck {x} {z} at {p:?}"
                );
                let mut p = at;
                let edge = at + side * dir * (b.half_width + 0.63);
                t.step(&mut p, edge - at, f32::NEG_INFINITY);
                assert!((b.half_width - 1.11..b.half_width - 0.37).contains(&p.distance(at)));
                let deck = t.sample(at, true);
                assert!((deck - b.base - b.rise).abs() < 0.01);
                assert!(t.support(at + side * dir * (b.half_width - 0.1), deck) > deck + 1.);
                let delta = edge - p;
                t.step(&mut p, delta, deck + 1.40);
                assert!(p.distance(edge) < 0.01);
                let delta = at - p;
                let jump = t.sample(p, true) + 1.46;
                t.step(&mut p, delta, jump);
                assert!(p.distance(at) > b.half_width);
            }
        }
    }

    #[test]
    fn the_vault_is_one_way_down_with_gates_and_a_stone_ceiling() {
        let a = Assets::bundled().unwrap();
        let r = Rules::read(&a).unwrap();
        let t = Terrain::load(&a, &r).unwrap();
        let v = &t.vault;
        assert!(v.contains(v.arrival) && v.contains(v.exit) && !v.contains(v.door));
        // From the stair, through the chandlery, the foundry and the garth,
        // along the rope walk to the bell.
        let route = [
            [0., 89.],
            [0., 81.],
            [0., 27.],
            [0., 16.],
            [-8., 8.],
            [-17., 6.],
            [-30., 6.],
            [-52., 6.],
            [-52., -16.],
            [-52., -26.],
            [-44., -40.],
            [-34., -48.],
            [-24., -48.],
            [12., -48.],
            [12., -66.],
            [12., -80.],
        ]
        .map(|p| vec2(v.x, v.z) + Vec2::from(p));
        let walk = || {
            let mut p = v.arrival;
            for goal in route {
                for _ in 0..600 {
                    let d = goal - p;
                    if d.length() < 0.2 {
                        break;
                    }
                    t.step(&mut p, d.clamp_length_max(0.25), f32::NEG_INFINITY);
                }
                if p.distance(goal) > 0.3 {
                    return Err(p);
                }
                // Hero, camera and vaulting, from the floor up.
                let floor = t.sample(p, true);
                let top = v.ceiling(p).expect("open to the sky");
                assert!(top > floor + 3.4, "Low ceiling at {p}");
                assert!(!v.blocks_camera(p, floor + 1.7), "No view at {p}");
                assert!(v.blocks_camera(p, top + 0.2), "Camera in the stone");
            }
            Ok(p)
        };
        assert_eq!(
            walk().map(|p| v.hall(p).unwrap().lair.clone()),
            Ok("unrung".into())
        );
        for gate in &v.gates {
            v.close(1 << gate.id);
            let [a, b] = gate.ends();
            let across = (b - a).perp().normalize() * 1.6;
            let at = vec2(gate.x, gate.z);
            assert!(v.barred(at, 0.), "Gate {}", gate.id);
            assert!(!t.sight(at - across, 0., at + across));
            assert!(walk().is_err(), "Gate {} can be walked around", gate.id);
            v.close(0);
            assert!(t.sight(at - across, 0., at + across));
        }
        for n in v.wardens.iter().chain(&v.packs) {
            let p = vec2(n.x, n.z);
            assert!(v.hall(p).is_some(), "{} is in the rock", n.kind);
            let mut q = p;
            t.step(&mut q, Vec2::X * 0.2, f32::NEG_INFINITY);
            assert!(q != p, "{} is stuck", n.kind);
        }
        let wild = vec2(v.x - v.w * 0.49, v.z - v.d * 0.49);
        assert!(v.blocks_camera(wild, t.sample(wild, true) + 1.7));
    }
}
