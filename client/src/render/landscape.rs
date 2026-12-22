use super::{
    camera::Camera,
    gpu::Gpu,
    mesh::{Batch, Instance, Library, Mesh, MeshId},
};
use crate::{content::Rules, terrain::Terrain};
use glam::{Mat4, Vec2, Vec3, Vec4Swizzles, vec2, vec3};
use std::collections::BTreeSet;

const TILE: i32 = 24;
struct Decoration {
    pos: Vec2,
    inst: Instance,
    near: MeshId,
    far: MeshId,
}
enum Section {
    Outside,
    Floor,
    Furnishing(Vec2),
    Wall(Vec2),
    Upper,
    Ceiling,
}
struct Structure {
    pos: Vec2,
    inst: Instance,
    mesh: MeshId,
    room: usize,
    section: Section,
}
impl Structure {
    fn visible(
        &self,
        eye: Vec3,
        sight: f32,
        active: usize,
        rooms: &[crate::content::Room],
    ) -> bool {
        let delta = vec2(eye.x, eye.z) - self.pos;
        if self.room == 0 {
            return delta.length_squared() <= sight * sight;
        }
        // Submit a room as a unit at its exterior draw distance. Desks,
        // rugs and the floor supporting them must never pop independently.
        if self.room != active {
            let room = rooms[self.room - 1];
            let to_house = vec2(eye.x, eye.z) - vec2(room.x, room.z);
            if to_house.length_squared() > sight * sight {
                return false;
            }
            // The window panes and rear walls are opaque. The sole opening
            // is on the local +Z wall. Keep the whole interior while the
            // camera crosses the threshold or looks through it at any range.
            if let Section::Furnishing(front) = self.section {
                let inside = room.contains(vec2(eye.x, eye.z));
                let depth = vec2(room.w, room.d).dot(front.abs()) * 0.5;
                return inside || to_house.dot(front) >= depth - 1.;
            }
            return true;
        }
        let r = rooms[active - 1];
        match self.section {
            Section::Ceiling => eye.y < r.ceiling - 0.12,
            Section::Wall(outward) => delta.dot(outward) < -0.65,
            Section::Upper => {
                eye.y < r.ceiling - 0.35
                    && delta
                        .abs()
                        .cmplt(vec2(r.w, r.d) * 0.5 - Vec2::splat(0.7))
                        .all()
            }
            _ => true,
        }
    }
}
struct Chunk {
    center: Vec2,
    ground: MeshId,
    flora: Vec<Decoration>,
    cover: Vec<Decoration>,
}
pub struct Landscape {
    chunks: Vec<Chunk>,
    side: i32,
    buildings: Vec<Structure>,
    rooms: Vec<crate::content::Room>,
    sails: Vec<Mat4>,
    nodes: Vec<(Decoration, bool)>,
    town: MeshId,
    mountains: MeshId,
    wheel: MeshId,
}
fn terrain(g: &Gpu, t: &Terrain, x: i32, z: i32) -> Mesh {
    let mut v = Vec::with_capacity(625);
    let mut idx = Vec::with_capacity(3456);
    let n = (TILE + 1) as u32;
    for b in z..=z + TILE {
        for a in x..=x + TILE {
            let h = t.cell(a, b);
            let normal = vec3(
                t.cell(a - 1, b).floor - t.cell(a + 1, b).floor,
                2.,
                t.cell(a, b - 1).floor - t.cell(a, b + 1).floor,
            )
            .normalize();
            let k = v.len() as u32;
            let rock = (h.crag as f32 / 255.).max(((0.79 - normal.y) * 3.).clamp(0., 1.));
            v.push([
                a as f32,
                h.floor,
                b as f32,
                normal.x,
                normal.y,
                normal.z,
                0.,
                0.,
                h.dirt as f32 / 255.,
                h.paving as f32 / 255.,
                rock,
                -3.,
                0.,
                0.,
            ]);
            if a > x && b > z {
                idx.extend([k - n - 1, k - 1, k, k - n - 1, k, k - n])
            }
        }
    }
    Mesh::new(g, "Ground", &v, &idx)
}
fn model(p: Vec2, y: f32, yaw: f32, s: f32) -> Instance {
    Instance::at(Mat4::from_scale_rotation_translation(
        Vec3::splat(s),
        glam::Quat::from_rotation_y(yaw),
        vec3(p.x, y, p.y),
    ))
}
impl Landscape {
    pub fn new(g: &Gpu, lib: &mut Library, t: &Terrain, r: &Rules) -> Self {
        let mut chunks = Vec::new();
        let n = t.radius;
        let mut seed = 590u32;
        let mut random = || {
            seed = seed.wrapping_mul(1664525).wrapping_add(1013904223);
            seed as f32 / 4294967296.
        };
        let cover_ids = [lib.id("grass/0"), lib.id("grass/1")];
        for z in (-n..n).step_by(TILE as usize) {
            for x in (-n..n).step_by(TILE as usize) {
                let center = vec2((x + 12) as f32, (z + 12) as f32);
                let ground = lib.insert(&format!("tile/{x}/{z}"), terrain(g, t, x, z));
                let mut cover = Vec::new();
                for _ in 0..214 {
                    let p = vec2(x as f32 + random() * 24., z as f32 + random() * 24.);
                    let cell = t.at(p);
                    if cell.dirt > 64
                        || cell.floor < r.water + 0.12
                        || cell.near_platform()
                        || t.blocked(p, 0.28, cell.floor)
                        || t.room(p) != 0
                        || cell.zone() == 16 && random() < 0.87
                        || p.distance(vec2(0., 3.)) < 7.
                    {
                        continue;
                    }
                    // Tall tufts perched on near-vertical walls float at one edge.
                    let h = t.sample(p, false);
                    if (h - t.sample(p + Vec2::X * 0.48, false)).abs() > 0.29
                        || (h - t.sample(p + Vec2::Y * 0.48, false)).abs() > 0.29
                    {
                        continue;
                    }
                    let flower = random()
                        > if matches!(cell.zone(), 6 | 12 | 14 | 15) {
                            0.69
                        } else {
                            0.86
                        };
                    let id = cover_ids[flower as usize];
                    let tint = match cell.zone() {
                        2 | 9 => [1., 0.6, 0.32],
                        4 => [0.8, 0.66, 1.],
                        6 => [1.18, 0.91, 0.59],
                        7 => [1.26, 0.58, 0.4],
                        8 => [1.35, 1.35, 1.8],
                        10 | 11 => [0.81, 1.1, 0.91],
                        12 => [1.11, 0.71, 1.39],
                        13 => [1.19, 1.1, 0.97],
                        14 if flower => [1.27, 0.73, 0.82],
                        14 => [1.13, 0.93, 0.80],
                        15 => [0.48, 0.88, 1.27],
                        16 => [1.33, 0.82, 0.45],
                        _ => [0.86, 0.93, 0.93],
                    };
                    let inst = model(
                        p,
                        h - 0.055,
                        random() * std::f32::consts::PI,
                        0.35 + random() * if flower { 0.56 } else { 0.78 },
                    )
                    .shade(tint);
                    cover.push(Decoration {
                        pos: p,
                        near: id,
                        far: id,
                        inst,
                    })
                }
                chunks.push(Chunk {
                    center,
                    ground,
                    cover,
                    flora: Vec::new(),
                });
            }
        }
        let index = |p: Vec2| {
            let q = ((p + Vec2::splat(n as f32)) / TILE as f32)
                .floor()
                .as_ivec2();
            (q.y * (n * 2 / TILE) + q.x) as usize
        };
        for a in &r.trees {
            let p = vec2(a.x, a.z);
            let Some(cell) = chunks.get_mut(index(p)) else {
                continue;
            };
            let cell_zone = t.at(p).zone();
            let id = |lod| {
                if !a.pine && matches!(cell_zone, 14..=16) {
                    return lib.id(&format!("regional/{cell_zone}/{}/{lod}", a.variant));
                }
                let prefix = if a.pine { "pine" } else { "oak" };
                lib.id(&format!("{prefix}/{}/{lod}", a.variant))
            };
            let warm = matches!(cell_zone, 2 | 4 | 6) || matches!(a.variant, 1 | 4);
            let tint = match cell_zone {
                6 if a.variant != 1 => [1.33, 1.05, 0.54],
                7 => [1.46, 0.48, 0.39],
                8 => [1.24, 1.29, 1.71],
                9 => [1.09, 0.56, 0.54],
                10 | 11 => [0.89, 1.07, 0.94],
                12 if a.variant % 2 == 0 => [1.19, 0.67, 1.52],
                12 => [0.77, 0.94, 1.39],
                13 => [1.21, 0.99, 1.12],
                14 => [1.12, 0.85, 0.81],
                15 => [0.71, 0.9, 1.04],
                16 => [1.2, 0.92, 0.74],
                _ if a.pine => [0.89, 1., 1.06],
                _ if warm => [1.32, 0.68, 0.45],
                _ if a.variant == 0 => [1.08, 0.96, 0.79],
                _ => [0.86, 1., 0.92],
            };
            cell.flora.push(Decoration {
                pos: p,
                near: id(0),
                far: id(1),
                inst: model(p, t.sample(p, false), a.yaw, a.s)
                    .shade(tint)
                    .cutaway(),
            });
        }
        for a in &r.rocks {
            let p = vec2(a.x, a.z);
            let Some(cell) = chunks.get_mut(index(p)) else {
                continue;
            };
            let id = lib.id(if a.s > 1.3 { "rock/1" } else { "rock/0" });
            let tint = match t.at(p).zone() {
                2 | 9 => [1.27, 0.78, 0.59],
                8 => [1.22, 1.3, 1.47],
                7 => [0.92, 0.65, 0.58],
                12 => [0.89, 0.71, 1.17],
                13 => [1.38, 1.25, 1.09],
                14 => [1.07, 0.94, 1.02],
                15 => [0.72, 0.91, 0.99],
                16 => [1.38, 0.82, 0.52],
                _ => [1.; 3],
            };
            cell.flora.push(Decoration {
                pos: p,
                near: id,
                far: id,
                inst: model(p, t.sample(p, false), a.yaw, a.s)
                    .shade(tint)
                    .cutaway(),
            });
        }
        let mut buildings = vec![];
        let mut sails = vec![];
        let mut fronts = vec![Vec2::ZERO; r.rooms.len() + 1];
        for a in &r.buildings {
            if a.kind == "floor" {
                fronts[a.room] = vec2(a.yaw.sin(), a.yaw.cos()).round();
            }
        }
        for a in &r.buildings {
            let p = vec2(a.x, a.z);
            let id = lib.id(&a.name);
            let tint = match t.at(p).zone() {
                8 => [1.05, 1.12, 1.19],
                9 => [1.07, 0.88, 0.78],
                12 => [0.98, 0.88, 1.17],
                13 => [1.12, 1.14, 1.17],
                14 => [1.17, 1.11, 1.08],
                15 => [0.98, 1.05, 1.02],
                16 => [1.21, 1.22, 1.23],
                _ => [1.; 3],
            };
            // Eaves and window boxes can extend past a house's wall collider.
            let inst = model(p, a.y, a.yaw, 1.).shade(tint);
            // Roof volumes already retract the camera, and the active room
            // lifts its whole upper storey. Never dissolve a walkable surface.
            let inst = if matches!(a.kind.as_str(), "upper" | "floor") {
                inst
            } else {
                inst.cutaway()
            };
            if a.kind == "mill" {
                sails.push(inst.world * Mat4::from_translation(vec3(0., 6.38, 4.27)))
            }
            let section = match a.kind.as_str() {
                "floor" => Section::Floor,
                "ceiling" => Section::Ceiling,
                "wall" => Section::Wall(Vec2::from_array(a.wall)),
                "upper" => Section::Upper,
                "furnishing" => Section::Furnishing(fronts[a.room]),
                _ => Section::Outside,
            };
            buildings.push(Structure {
                pos: p,
                inst,
                mesh: id,
                room: a.room,
                section,
            });
        }
        let nodes = r
            .nodes
            .iter()
            .enumerate()
            .map(|(i, a)| {
                let p = a.pos();
                let id = lib.id(&format!("node/{}", a.kind));
                let y = if a.trade == "Fishing" {
                    r.water + 0.038
                } else {
                    t.sample(p, false)
                };
                (
                    Decoration {
                        pos: p,
                        inst: model(p, y, i as f32, 1.),
                        near: id,
                        far: id,
                    },
                    a.trade == "Fishing",
                )
            })
            .collect();
        Self {
            chunks,
            side: n * 2 / TILE,
            rooms: r.rooms.clone(),
            buildings,
            sails,
            nodes,
            town: lib.id("town"),
            mountains: lib.id("mountains"),
            wheel: lib.id("sails"),
        }
    }

    pub fn add(
        &self,
        b: &mut Batch,
        c: &Camera,
        quality: usize,
        water: f32,
        depleted: &BTreeSet<usize>,
        active_room: usize,
    ) {
        let eye = c.eye.xz();
        let dir = c.forward.xz();
        let sight = [96_f32, 127., 165.][quality];
        let grass = [18., 32., 43.][quality];
        let identity = Instance::at(Mat4::IDENTITY);
        if eye.length_squared() < (sight + 70.).powi(2) {
            b.add(self.town, identity.cutaway())
        }
        b.add(
            self.mountains,
            Instance::at(Mat4::from_translation(vec3(eye.x * 0.93, 0., eye.y * 0.93))),
        );
        // Visit a camera-sized window, even on a continent-sized grid.
        let center = (eye / TILE as f32).floor().as_ivec2() + glam::IVec2::splat(self.side / 2);
        let reach = ((sight + 28.) / TILE as f32).ceil() as i32;
        for row in (center.y - reach).max(0)..(center.y + reach + 1).min(self.side) {
            for col in (center.x - reach).max(0)..(center.x + reach + 1).min(self.side) {
                let patch = &self.chunks[(row * self.side + col) as usize];
                let delta = patch.center - eye;
                let d = delta.length();
                if d > sight + 28. || d > 45. && delta.dot(dir) < -22. {
                    continue;
                }
                b.add(patch.ground, identity);
                if d <= sight + 14. {
                    for a in &patch.flora {
                        let delta = a.pos - eye;
                        let range = delta.length();
                        if range > sight || (range > 39. && delta.dot(dir) < -6.) {
                            continue;
                        }
                        b.add(
                            if range < if quality == 0 { 27. } else { 46. } {
                                a.near
                            } else {
                                a.far
                            },
                            a.inst,
                        );
                    }
                }
                if d < grass + 18. {
                    for a in &patch.cover {
                        let delta = a.pos - eye;
                        if delta.length_squared() < grass * grass && delta.dot(dir) > -1. {
                            b.add(a.near, a.inst)
                        }
                    }
                }
            }
        }
        for a in &self.buildings {
            if a.visible(c.eye.truncate(), sight, active_room, &self.rooms) {
                b.add(a.mesh, a.inst)
            }
        }
        for &mat in &self.sails {
            if mat.w_axis.xz().distance(eye) < sight {
                b.add(
                    self.wheel,
                    Instance::at(mat * Mat4::from_rotation_z(c.params[0] * 0.33)),
                );
            }
        }
        for (i, (a, pool)) in self.nodes.iter().enumerate() {
            if a.pos.distance_squared(eye) < 55. * 55. && !depleted.contains(&i) {
                let inst = if *pool {
                    let phase = c.params[0] * 0.904 + i as f32;
                    model(
                        a.pos,
                        water + 0.017 + 0.011 * (phase * 2.7).sin(),
                        phase,
                        1.,
                    )
                } else {
                    a.inst
                };
                b.add(a.near, inst)
            }
        }
        let p = vec3(eye.x, water, eye.y);
        let u = Vec3::X * 198.;
        let v = Vec3::Z * 198.;
        b.dynamic
            .quad([p - u + v, p + u + v, p + u - v, p - u - v], [1.; 3], -4.);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn interiors_reach_the_same_distance_as_the_doorway() {
        let rooms = [crate::content::Room {
            id: 1,
            x: 0.,
            z: 0.,
            w: 10.,
            d: 8.,
            ceiling: 4.,
        }];
        for section in [
            Section::Furnishing(Vec2::Y),
            Section::Floor,
            Section::Ceiling,
            Section::Wall(Vec2::Y),
        ] {
            let part = Structure {
                pos: vec2(0., -3.),
                mesh: 0,
                inst: Instance::at(Mat4::IDENTITY),
                section,
                room: 1,
            };
            for sight in [96., 127., 165.] {
                for z in [24., 26., 33., 36., 54., sight - 1.] {
                    assert!(part.visible(vec3(0., 2., z), sight, 0, &rooms));
                }
                assert!(!part.visible(vec3(0., 2., sight + 1.), sight, 0, &rooms));
            }
        }
    }
}
