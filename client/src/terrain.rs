//! Bilinear height lookups for the camera, feet and client prediction.
//! Collision still resolves on the realm. Both use the same exported footprints.
use crate::{assets::Assets, content::Rules};
use anyhow::{Result, ensure};
use glam::{Vec2, Vec3, vec2, vec3};
use std::collections::HashMap;

#[repr(C)]
#[derive(Clone, Copy, Debug, bytemuck::Pod, bytemuck::Zeroable)]
pub struct Cell {
    pub floor: f32,
    pub walk: f32,
    pub dirt: u8,
    pub paving: u8,
    pub crag: u8,
    pub region: u8,
}
impl Cell {
    pub fn zone(&self) -> usize {
        (self.region & 127) as usize
    }
    pub fn bridge(&self) -> bool {
        self.region & 128 != 0
    }
}
#[derive(Clone, Copy)]
struct Obstacle {
    center: Vec2,
    half: Vec2,
    roof: f32,
    low: bool,
    cutaway: bool,
}
pub struct Terrain {
    pub radius: i32,
    pub limit: f32,
    pub cells: Vec<Cell>,
    grid: HashMap<(i32, i32), Vec<Obstacle>>,
}
impl Terrain {
    pub fn load(a: &Assets, r: &Rules) -> Result<Self> {
        let bytes = a.get("terrain")?;
        ensure!(
            bytes.len() == ((r.radius * 2 + 1).pow(2) * 12) as usize,
            "Terrain size mismatch"
        );
        let mut grid: HashMap<_, Vec<_>> = HashMap::new();
        for b in &r.blocks {
            let o = Obstacle {
                center: vec2(b.x, b.z),
                half: vec2(b.w, b.d) * 0.5,
                roof: b.base + b.h,
                low: b.h <= 1.55,
                cutaway: b.cutaway,
            };
            let a = ((o.center - o.half - Vec2::ONE) / 8.).floor().as_ivec2();
            let z = ((o.center + o.half + Vec2::ONE) / 8.).floor().as_ivec2();
            for x in a.x..=z.x {
                for y in a.y..=z.y {
                    grid.entry((x, y)).or_default().push(o)
                }
            }
        }
        Ok(Self {
            radius: r.radius,
            limit: r.limit,
            grid,
            cells: bytes
                .as_chunks::<12>()
                .0
                .iter()
                .map(|sample| bytemuck::pod_read_unaligned(sample))
                .collect(),
        })
    }
    pub fn cell(&self, x: i32, z: i32) -> Cell {
        let r = self.radius;
        let idx = (z.clamp(-r, r) + r) * (r * 2 + 1) + x.clamp(-r, r) + r;
        self.cells[idx as usize]
    }
    pub fn at(&self, p: Vec2) -> Cell {
        self.cell(p.x.round() as i32, p.y.round() as i32)
    }
    pub fn sample(&self, p: Vec2, walk: bool) -> f32 {
        let base = p.floor();
        let (x, z) = (base.x as i32, base.y as i32);
        let h = |x, z| {
            let c = self.cell(x, z);
            if walk { c.walk } else { c.floor }
        };
        let uv = p - base;
        let row = |z| h(x, z) * (1. - uv.x) + h(x + 1, z) * uv.x;
        row(z) * (1. - uv.y) + row(z + 1) * uv.y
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
            .any(|o| at_y < o.roof && (p - o.center).abs().cmplt(o.half + Vec2::splat(r)).all())
    }
    // Advisory preview for ground spells. The server independently checks
    // the precise intersection with terrain and each obstacle on cast.
    pub fn sight(&self, from: Vec2, lift: f32, to: Vec2) -> bool {
        let n = (from.distance(to) / 0.12).ceil().max(1.) as u32;
        let y0 = self.sample(from, true) + lift + 1.34;
        let y1 = self.sample(to, true) + 1.34;
        for i in 0..=n {
            let k = i as f32 / n as f32;
            let p = from.lerp(to, k);
            let y = y0 + (y1 - y0) * k;
            if self.sample(p, true) > y - 0.06 || self.blocked(p, 0., y - 0.03) {
                return false;
            }
        }
        true
    }
    pub fn blocks_camera(&self, p: Vec2, at_y: f32) -> bool {
        self.bucket(p).iter().any(|o| {
            !o.cutaway
                && at_y < o.roof
                && (p - o.center).abs().cmplt(o.half + Vec2::splat(0.37)).all()
        })
    }
    pub fn support(&self, p: Vec2, floor: f32) -> f32 {
        self.bucket(p)
            .iter()
            .filter(|o| o.low && (p - o.center).abs().cmplt(o.half + Vec2::splat(0.37)).all())
            .fold(floor, |top, o| top.max(o.roof))
    }
    fn stops_player(&self, p: Vec2, feet: f32) -> bool {
        self.bucket(p).iter().any(|o| {
            (!o.low || feet + 0.015 < o.roof)
                && (p - o.center).abs().cmplt(o.half + Vec2::splat(0.37)).all()
        })
    }
    pub fn step(&self, p: &mut Vec2, delta: Vec2, feet: f32) {
        let steps = (delta.length() / 0.28).ceil().max(1.);
        for _ in 0..steps as usize {
            let q = (*p + delta / steps).clamp(Vec2::splat(-self.limit), Vec2::splat(self.limit));
            if !self.stops_player(vec2(q.x, p.y), feet) {
                p.x = q.x
            }
            if !self.stops_player(vec2(p.x, q.y), feet) {
                p.y = q.y
            }
        }
    }
}

#[cfg(test)]
impl Terrain {
    pub(crate) fn level_ground() -> Self {
        Self {
            radius: 24,
            limit: 23.,
            cells: vec![bytemuck::Zeroable::zeroed(); 49 * 49],
            grid: HashMap::new(),
        }
    }
}
