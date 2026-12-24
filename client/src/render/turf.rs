//! Meadows around the hero. A tile of grass is planted once when it comes
//! near and stays on the graphics card, which bends and thins every blade.
use super::{
    camera::Camera,
    gpu::Gpu,
    landscape::{
        TILE,
        ground::{Pigment, YARD},
    },
    visibility::{Bounds, Frustum},
};
use crate::{content::Rules, terrain::Terrain};
use bytemuck::{Pod, Zeroable};
use glam::{IVec2, Vec2, Vec3, Vec4Swizzles, ivec2, vec2, vec3};
use wgpu::*;

#[repr(C)]
#[derive(Clone, Copy, Pod, Zeroable)]
pub struct Clump {
    root: [f32; 3],
    /// Height, bearing, seed, order of disappearance.
    look: [u8; 4],
    biome: [i8; 4],
    /// Wear of a nearby path, slope along x and z, dryness.
    soil: [u8; 4],
}
const ATTRS: [VertexAttribute; 4] =
    vertex_attr_array![0=>Float32x3,1=>Unorm8x4,2=>Snorm8x4,3=>Unorm8x4];
pub fn layout() -> VertexBufferLayout<'static> {
    VertexBufferLayout {
        array_stride: size_of::<Clump>() as u64,
        step_mode: VertexStepMode::Instance,
        attributes: &ATTRS,
    }
}
const BLADES: u16 = 5;
/// Clumps planted in one square metre of open meadow.
const DENSITY: usize = 14;
const SIDE: i32 = 9;

struct Plot {
    tile: IVec2,
    clumps: Buffer,
    count: u32,
    middle: Vec3,
    rise: f32,
}
pub struct Turf {
    plots: Vec<Plot>,
    indices: Buffer,
    visible: Vec<(usize, u32)>,
    scratch: Vec<Clump>,
}

// Smooth value noise. Tall and short stretches follow each other every few
// metres, so a meadow never reads as a lawn.
pub(super) fn swells(p: Vec2) -> f32 {
    let cell = p.floor();
    let f = p - cell;
    let u = f * f * (3. - 2. * f);
    let at = |x: f32, y: f32| {
        let q = (cell + vec2(x, y)).as_ivec2();
        let mut n = (q.x as u32).wrapping_mul(0x9E37_79B1) ^ (q.y as u32).wrapping_mul(0x85EB_CA77);
        n = (n ^ (n >> 15)).wrapping_mul(0x2C1B_3C6D);
        (n ^ (n >> 12)) as f32 / u32::MAX as f32
    };
    let a = at(0., 0.) + (at(1., 0.) - at(0., 0.)) * u.x;
    let b = at(0., 1.) + (at(1., 1.) - at(0., 1.)) * u.x;
    a + (b - a) * u.y
}
fn plant(t: &Terrain, r: &Rules, tile: IVec2, out: &mut Vec<Clump>) {
    out.clear();
    let origin = t.bounds.origin().as_ivec2() + tile * TILE;
    let pigment = Pigment::new(t, origin);
    let mut seed = 0x6A09_E667u32
        ^ (origin.x as u32).wrapping_mul(2_792_511)
        ^ (origin.y as u32).wrapping_mul(190_483);
    let mut random = || {
        seed ^= seed << 13;
        seed ^= seed >> 17;
        seed ^= seed << 5;
        (seed >> 8) as f32 / 16_777_216.
    };
    let center = (origin + TILE / 2).as_vec2();
    let near_rooms = r.rooms.iter().any(|room| {
        (center - vec2(room.x, room.z)).length() < (room.w + room.d) * 0.5 + TILE as f32
    });
    for z in 0..TILE {
        for x in 0..TILE {
            let at = origin + ivec2(x, z);
            let corners = [(0, 0), (1, 0), (0, 1), (1, 1)].map(|(u, v)| t.cell(at.x + u, at.y + v));
            let zone = corners[0].zone();
            // Snow and cinders stay bare. In the desert only an oasis greens.
            if matches!(zone, 8 | 9 | 17)
                || corners.iter().any(|c| {
                    c.near_platform() || c.bridge() || c.dirt > 190 || c.floor() < r.water + 0.1
                })
                || zone == 16 && corners[0].floor() > 0.72
            {
                continue;
            }
            let h = corners.map(|c| c.floor());
            let grade = vec2(h[1] + h[3] - h[0] - h[2], h[2] + h[3] - h[0] - h[1]) * 0.5;
            let crag = corners.iter().map(|c| c.crag).max().unwrap() as f32 / 255.;
            if grade.length() > 1.05 || crag > 0.62 {
                continue;
            }
            let middle = at.as_vec2() + 0.5;
            let lowest = h.into_iter().fold(f32::MAX, f32::min) - 0.1;
            let guarded = t.blocked(middle, 1.3, lowest);
            for _ in 0..DENSITY {
                let f = vec2(random(), random());
                let (chance, order, stature) = (random(), random(), random());
                let p = at.as_vec2() + f;
                let blend = |v: [f32; 4]| {
                    let a = v[0] + (v[1] - v[0]) * f.x;
                    let b = v[2] + (v[3] - v[2]) * f.x;
                    a + (b - a) * f.y
                };
                let worn = blend(corners.map(|c| c.dirt as f32 / 255.));
                // The edge of a trail frays into single tufts.
                let room = 1.
                    - worn * 2.3
                    - crag * 1.2
                    - (grade.length() - 0.6).max(0.) * 1.6
                    - if zone == YARD { 0.46 } else { 0. };
                if chance > room {
                    continue;
                }
                let y = t.sample(p, false);
                let root = y - 0.015;
                if y < r.water + 0.07
                    || guarded && t.blocked(p, 0.16, root)
                    || near_rooms && t.room(p) != 0
                    || p.distance(vec2(0., 3.)) < 7.
                {
                    continue;
                }
                let swell = swells(p * 0.16) * 0.65 + swells(p * 0.61 + 37.) * 0.35;
                let shore = ((y - r.water) * 1.6).clamp(0.3, 1.);
                let wild: f32 = match zone {
                    6 | 13 => 1.3,
                    7 | 12 | 15 => 1.18,
                    0 | 14 => 0.8,
                    YARD => 0.66,
                    _ => 1.,
                };
                // Little light reaches the ground under a crown.
                let shade = t.litter(at.x, at.y);
                if order < shade * 0.62 {
                    continue;
                }
                let height = (0.1 + swell * swell * 0.95 + stature * 0.2)
                    * (1. - 0.45 * shade)
                    * wild
                    * shore
                    * (1. - 0.72 * worn);
                let biome = if zone == 16 {
                    glam::Vec4::Y
                } else {
                    pigment.sample(p - origin.as_vec2())
                };
                let byte = |v: f32| (v.clamp(0., 1.) * 255.).round() as u8;
                out.push(Clump {
                    root: [p.x, root, p.y],
                    look: [byte(height), byte(random()), byte(random()), byte(order)],
                    biome: biome
                        .to_array()
                        .map(|v| (v.clamp(-1., 1.) * 127.).round() as i8),
                    soil: [
                        byte(worn),
                        byte(grade.x * 0.5 + 0.5),
                        byte(grade.y * 0.5 + 0.5),
                        byte(swells(p * 0.045 + 11.)),
                    ],
                });
            }
        }
    }
    // The first to go comes last. A distant tile then draws a short prefix.
    out.sort_unstable_by_key(|c| c.look[3]);
}

impl Turf {
    pub fn new(g: &Gpu) -> Self {
        let indices: Vec<u16> = (0..BLADES)
            .flat_map(|b| [0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6].map(|i| b * 7 + i))
            .collect();
        let capacity = (TILE * TILE) as u64 * (DENSITY * size_of::<Clump>()) as u64;
        Self {
            plots: (0..SIDE * SIDE)
                .map(|_| Plot {
                    tile: IVec2::MIN,
                    clumps: g.data_buffer("Meadow", BufferUsages::VERTEX, capacity),
                    count: 0,
                    middle: Vec3::ZERO,
                    rise: 0.,
                })
                .collect(),
            indices: g.buffer(
                "Blades",
                BufferUsages::INDEX,
                bytemuck::cast_slice(&indices),
            ),
            visible: Vec::new(),
            scratch: Vec::new(),
        }
    }
    pub fn grow(&mut self, g: &Gpu, t: &Terrain, r: &Rules, c: &Camera) {
        self.visible.clear();
        let [_, reach, density, _] = c.levels.to_array();
        if reach <= 0. {
            return;
        }
        let eye = c.eye.xz();
        let sight = Frustum::new(c.vp);
        let half = TILE as f32 * 0.5;
        let home = (eye - t.bounds.origin()) / TILE as f32;
        let size = t.bounds.span().as_ivec2() / TILE;
        let ring = ((reach + 14.) / TILE as f32).ceil().min((SIDE / 2) as f32) as i32;
        let mut near: Vec<_> = (-ring..=ring)
            .flat_map(|z| (-ring..=ring).map(move |x| ivec2(x, z)))
            .map(|o| home.floor().as_ivec2() + o)
            .filter(|at| at.min_element() >= 0 && at.cmplt(size).all())
            .map(|at| {
                let gap = ((at.as_vec2() + 0.5 - home).abs() * TILE as f32 - half).max(Vec2::ZERO);
                (gap.length(), at)
            })
            .filter(|(d, _)| *d < reach + 14.)
            .collect();
        near.sort_by(|a, b| a.0.total_cmp(&b.0));
        let slot = |at: IVec2| (at.y.rem_euclid(SIDE) * SIDE + at.x.rem_euclid(SIDE)) as usize;
        // Plant one tile per frame along the way, beyond the last visible
        // blade. After a warp the whole surroundings appear together.
        let missing = near
            .iter()
            .filter(|(_, at)| self.plots[slot(*at)].tile != *at);
        let mut budget = if missing.count() > 12 { usize::MAX } else { 1 };
        for (d, at) in near {
            let i = slot(at);
            if self.plots[i].tile != at {
                if budget == 0 && d > reach * 0.9 {
                    continue;
                }
                budget = budget.saturating_sub(1);
                plant(t, r, at, &mut self.scratch);
                let plot = &mut self.plots[i];
                plot.tile = at;
                plot.count = self.scratch.len() as u32;
                let (mut low, mut high) = (f32::MAX, f32::MIN);
                for c in &self.scratch {
                    low = low.min(c.root[1]);
                    high = high.max(c.root[1]);
                }
                let middle = t.bounds.origin() + (at.as_vec2() + 0.5) * TILE as f32;
                plot.middle = vec3(middle.x, (low + high) * 0.5, middle.y);
                plot.rise = (high - low) * 0.5 + 1.1;
                if plot.count > 0 {
                    g.q.write_buffer(&plot.clumps, 0, bytemuck::cast_slice(&self.scratch));
                }
            }
            let plot = &self.plots[i];
            if plot.count == 0
                || d >= reach
                || !sight.sees(Bounds::around(
                    plot.middle,
                    vec3(half + 1., plot.rise, half + 1.),
                ))
            {
                continue;
            }
            // Same curve as turf_vs, taken at the nearest corner.
            let k = ((d / reach - 0.22) / 0.78).clamp(0., 1.);
            let share = 1. - k * k * (3. - 2. * k) * 0.93;
            let n = (plot.count as f32 * (share + 0.01).min(1.) * density).ceil() as u32;
            self.visible.push((i, n.min(plot.count)));
        }
    }
    pub fn draw(&self, pass: &mut RenderPass<'_>) {
        pass.set_index_buffer(self.indices.slice(..), IndexFormat::Uint16);
        for &(i, n) in &self.visible {
            pass.set_vertex_buffer(0, self.plots[i].clumps.slice(..));
            pass.draw_indexed(0..BLADES as u32 * 15, 0, 0..n);
        }
    }
    pub fn is_empty(&self) -> bool {
        self.visible.is_empty()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn meadows_keep_off_roads_floors_water_and_snow() {
        let assets = crate::assets::Assets::bundled().unwrap();
        let r = Rules::read(&assets).unwrap();
        let t = Terrain::load(&assets, &r).unwrap();
        let size = t.bounds.span().as_ivec2() / TILE;
        let (mut clumps, mut again) = (Vec::new(), Vec::new());
        let mut green = 0;
        for i in (0..size.x * size.y).step_by(37) {
            let tile = ivec2(i % size.x, i / size.x);
            plant(&t, &r, tile, &mut clumps);
            plant(&t, &r, tile, &mut again);
            assert_eq!(
                bytemuck::cast_slice::<_, u8>(&clumps),
                bytemuck::cast_slice::<_, u8>(&again)
            );
            assert!(clumps.len() <= DENSITY * (TILE * TILE) as usize);
            assert!(clumps.windows(2).all(|c| c[0].look[3] <= c[1].look[3]));
            green += (clumps.len() > 1000) as usize;
            for c in &clumps {
                let p = vec2(c.root[0], c.root[2]);
                assert!(c.root[1] > r.water && t.room(p) == 0);
                assert!((c.root[1] - t.sample(p, false)).abs() < 0.02);
                let cell = t.cell(p.x.floor() as i32, p.y.floor() as i32);
                assert!(cell.dirt <= 190 && !matches!(cell.zone(), 8 | 9 | 17));
                assert!(!t.blocked(p, 0.16, c.root[1]));
            }
        }
        assert!(green > 20, "Only {green} green tiles");
    }
}
