//! Two reusable rings of ground buffers. Their size depends on view distance,
//! never the size of the realm. Both meshes use the same one-metre boundary,
//! even when the interior of a distant tile has only one sample per four m.
use super::{Gpu, Library, Mesh, MeshId, TILE, Terrain};
use glam::{IVec2, Vec4, vec3};
use std::collections::BTreeMap;
type Vertex = [f32; 14];
/// The dead ground around the lych gate. See shared/world/lychgate.mjs.
pub(in crate::render) const YARD: usize = 19;

#[derive(Default)]
struct Grid {
    points: Vec<(i32, i32)>,
    triangles: Vec<u16>,
}
impl Grid {
    fn new(coarse: bool) -> Self {
        let mut grid = Self::default();
        let mut indices = BTreeMap::new();
        let mut index = |p| {
            *indices.entry(p).or_insert_with(|| {
                let id = grid.points.len() as u16;
                grid.points.push(p);
                id
            })
        };
        let step = if coarse { 4 } else { 1 };
        for z in (0..TILE).step_by(step as usize) {
            for x in (0..TILE).step_by(step as usize) {
                let u = x + step;
                let v = z + step;
                let corners = [(x, z), (u, z), (u, v), (x, v)];
                if !coarse || x > 0 && z > 0 && u < TILE && v < TILE {
                    let [a, b, c, d] = corners.map(&mut index);
                    grid.triangles.extend([a, b, c, a, c, d]);
                    continue;
                }
                let center = index((x + step / 2, z + step / 2));
                for (i, &(x, z)) in corners.iter().enumerate() {
                    let (u, v) = corners[(i + 1) % 4];
                    let n = if x == u && (x == 0 || x == TILE) || z == v && (z == 0 || z == TILE) {
                        step
                    } else {
                        1
                    };
                    let mut last = index((x, z));
                    for j in 1..=n {
                        let end = index((x + (u - x) * j / n, z + (v - z) * j / n));
                        grid.triangles.extend([last, end, center]);
                        last = end;
                    }
                }
            }
        }
        grid
    }
}

struct Slot {
    mesh: MeshId,
    tile: IVec2,
}
pub(super) struct Ring {
    side: i32,
    slots: Vec<Slot>,
    points: Vec<(i32, i32)>,
    vertices: Vec<Vertex>,
}
impl Ring {
    pub(super) fn new(g: &Gpu, lib: &mut Library, reach: f32, coarse: bool) -> Self {
        let side = 2 * ((reach + 28.) / TILE as f32).ceil() as i32 + 1;
        let Grid { points, triangles } = Grid::new(coarse);
        let indices = g.buffer(
            "Landscape triangles",
            wgpu::BufferUsages::INDEX,
            bytemuck::cast_slice(&triangles),
        );
        let vertices = vec![[0.; 14]; points.len()];
        let slots = (0..side * side)
            .map(|i| Slot {
                mesh: lib.insert(
                    &format!("ground/{coarse}/{i}"),
                    Mesh::ground(g, &vertices, &indices),
                ),
                tile: IVec2::MIN,
            })
            .collect();
        Self {
            slots,
            points,
            side,
            vertices,
        }
    }
    pub(super) fn tile(&mut self, g: &Gpu, lib: &mut Library, t: &Terrain, at: IVec2) -> MeshId {
        let index = at.y.rem_euclid(self.side) * self.side + at.x.rem_euclid(self.side);
        let slot = &mut self.slots[index as usize];
        if slot.tile != at {
            slot.tile = at;
            let origin = t.bounds.origin().as_ivec2() + at * TILE;
            let pigment = Pigment::new(t, origin);
            for (&(x, z), out) in self.points.iter().zip(&mut self.vertices) {
                let a = origin.x + x;
                let b = origin.y + z;
                let h = t.cell(a, b);
                let n = vec3(
                    t.cell(a - 1, b).floor() - t.cell(a + 1, b).floor(),
                    2.,
                    t.cell(a, b - 1).floor() - t.cell(a, b + 1).floor(),
                )
                .normalize();
                let rock = (h.crag as f32 / 255.).max(((0.79 - n.y) * 3.).clamp(0., 1.));
                let blend = pigment.at(x, z);
                *out = [
                    a as f32,
                    h.floor(),
                    b as f32,
                    n.x,
                    n.y,
                    n.z,
                    blend.x,
                    blend.y,
                    h.dirt as f32 / 255.,
                    // Nobody rakes the woods. Where no road runs, the channel
                    // of the pavement counts fallen leaves below zero.
                    if h.dirt > 0 || h.paving > 0 {
                        h.paving as f32 / 255.
                    } else {
                        -t.litter(a, b)
                    },
                    rock,
                    -3.,
                    blend.z,
                    blend.w,
                ];
            }
            let mesh = &mut lib.meshes[slot.mesh];
            let data = bytemuck::cast_slice(&self.vertices);
            mesh.bounds = crate::render::visibility::Bounds::from_vertices(data);
            g.q.write_buffer(&mesh.vertices, 0, &crate::render::mesh::pack(data));
        }
        slot.mesh
    }
}

// A kernel in world space blends the four pigment channels. Opposite
// ends of a channel are used only for geographically separated biomes.
pub(in crate::render) struct Pigment([Vec4; 25]);
impl Pigment {
    pub fn new(t: &Terrain, origin: IVec2) -> Self {
        Self(std::array::from_fn(|i| {
            let x = origin.x + i as i32 % 5 * 6;
            let z = origin.y + i as i32 / 5 * 6;
            let mut tone = Vec4::ZERO;
            let mut total = 0.;
            for u in -1..=1 {
                for v in -1..=1 {
                    let c = t.cell(x + 7 * u, z + 7 * v);
                    if c.floor() < -1.5 {
                        continue;
                    }
                    let k = if u == 0 && v == 0 { 3. } else { 1. };
                    match c.zone() {
                        8 | 9 | 17 => tone.x += k,
                        16 => tone.x -= k,
                        12 | 15 => tone.y += k,
                        13 => tone.y -= k,
                        14 => tone.z += k,
                        6 => tone.z -= k,
                        7 | 2 => tone.w += k,
                        4 => tone.w -= k,
                        // Nowhere else do both of these meet. The shader
                        // reads them together as ash.
                        YARD => {
                            tone.y -= k;
                            tone.w -= k;
                        }
                        _ => {}
                    }
                    if c.zone() == 12 {
                        tone.w -= k
                    }
                    total += k;
                }
            }
            tone / f32::max(total, 1.)
        }))
    }
    fn at(&self, x: i32, z: i32) -> Vec4 {
        self.sample(glam::vec2(x as f32, z as f32))
    }
    /// The blend at a point in metres from the corner of the tile.
    pub fn sample(&self, p: glam::Vec2) -> Vec4 {
        let (x, z) = (p.x / 6., p.y / 6.);
        let (u, v) = ((x as usize).min(3), (z as usize).min(3));
        let k = u + 5 * v;
        let row = |i: usize| self.0[i].lerp(self.0[i + 1], x - u as f32);
        row(k).lerp(row(k + 5), z - v as f32)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn both_meshes_have_a_shared_boundary_and_cover_every_metre() {
        for coarse in [false, true] {
            let grid = Grid::new(coarse);
            for d in 0..=TILE {
                for p in [(0, d), (TILE, d), (d, 0), (d, TILE)] {
                    assert!(grid.points.contains(&p));
                }
            }
            let mut area = 0;
            for tri in grid.triangles.chunks_exact(3) {
                let [a, b, c] =
                    [tri[0], tri[1], tri[2]].map(|i| IVec2::from(grid.points[i as usize]));
                let cross = (b - a).perp_dot(c - a);
                assert!(cross > 0);
                area += cross;
            }
            assert_eq!(area, TILE * TILE * 2);
        }
    }
}
