use super::{
    camera::Camera,
    gpu::Gpu,
    mesh::{Batch, Instance, Library, Mesh, MeshId},
    visibility::IndoorBounds,
};
use crate::{content::Rules, terrain::Terrain};
use glam::{Mat4, Vec2, Vec3, Vec4Swizzles, vec2, vec3};
use std::collections::BTreeSet;

pub(super) mod ground;
pub const HORIZON: [f32; 4] = [224., 310., 406., 480.];
pub const TILE: i32 = 24;
const SIGHT: [f32; 4] = [96., 127., 165., 200.];

// Submit opaque geometry near to far, so the depth buffer rejects
// covered samples before expensive ground and shadow shading. The
// order is independent of the camera's position inside the tile.
fn view_offsets(sight: f32) -> Vec<glam::IVec2> {
    let reach = ((sight + 28.) / TILE as f32).ceil() as i32;
    let mut offsets = (-reach..=reach)
        .flat_map(|z| (-reach..=reach).map(move |x| glam::ivec2(x, z)))
        .collect::<Vec<_>>();
    offsets.sort_by_key(|offset| offset.length_squared());
    offsets
}
struct Decoration {
    pos: Vec2,
    inst: Instance,
    near: MeshId,
    far: MeshId,
}
enum Section {
    Bridge,
    Outside,
    Floor,
    Furnishing(IndoorBounds),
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
            if let Section::Furnishing(bounds) = self.section {
                return bounds.visible(room, to_house);
            }
            return true;
        }
        let r = rooms[active - 1];
        match self.section {
            Section::Ceiling => eye.y < r.ceiling - 0.12,
            Section::Wall(outward) => delta.dot(outward) < -0.65,
            Section::Upper => {
                eye.y < r.ceiling - 0.35
                    && r.axis
                        .rotate(delta)
                        .abs()
                        .cmplt(vec2(r.w, r.d) * 0.5 - Vec2::splat(0.7))
                        .all()
            }
            _ => true,
        }
    }
}
// Grass needs a yaw and uniform scale, never a full skinning instance.
// Keep the two rotated axes compact and expand visible tufts only.
struct Tuft {
    pos: Vec2,
    y: f32,
    scale: f32,
    cos: f32,
    sin: f32,
    tint: [f32; 3],
    mesh: MeshId,
}
impl Tuft {
    fn instance(&self, grown: f32) -> Instance {
        Instance::at(Mat4::from_cols(
            glam::vec4(self.cos, 0., -self.sin, 0.) * grown,
            glam::vec4(0., self.scale, 0., 0.) * grown,
            glam::vec4(self.sin, 0., self.cos, 0.) * grown,
            glam::vec4(self.pos.x, self.y, self.pos.y, 1.),
        ))
        .shade(self.tint)
    }
}
struct Chunk {
    center: Vec2,

    flora: Vec<Decoration>,

    buildings: Vec<Structure>,
    // IDs stay in server order even when spatially grouped.
    nodes: Vec<(usize, Decoration, bool)>,
}
#[derive(Clone, Copy)]
enum ClockPart {
    Hour,
    Minute,
    Bell,
}

impl ClockPart {
    // Seconds since high noon in Greenwich. The hands show the real time and
    // the bell counts the hour before it comes to rest.
    fn turn(self, noon: f64) -> Mat4 {
        use crate::game::clock::{HOUR, STROKE, strokes};
        use std::f64::consts::TAU;
        let hour = noon.rem_euclid(HOUR);
        match self {
            Self::Hour => {
                Mat4::from_rotation_z((-noon.rem_euclid(12. * HOUR) * TAU / (12. * HOUR)) as f32)
            }
            Self::Minute => Mat4::from_rotation_z((-hour * TAU / HOUR) as f32),
            Self::Bell => {
                let last = hour - f64::from(strokes(noon)) * STROKE;
                let swing = (1. - last.max(0.) * 0.095).max(0.).powi(2);
                Mat4::from_rotation_x(((hour * TAU / STROKE).sin() * swing * 0.28) as f32)
            }
        }
    }
}

struct Portcullis {
    gate: usize,
    mesh: MeshId,
    inst: Instance,
    /// One when it stands on the floor, zero while it hangs in its slot.
    down: f32,
}

pub struct Landscape {
    chunks: Vec<Chunk>,
    views: [Vec<glam::IVec2>; 4],
    size: glam::IVec2,
    fine: ground::Ring,
    distant: ground::Ring,
    cover: Vec<Understory>,
    green: Greenery,
    rooms: Vec<crate::content::Room>,
    rotors: Vec<(MeshId, Mat4, f32)>,
    /// The halls of the vault. Nobody can see them from the world above.
    halls: Vec<(MeshId, Instance)>,
    portcullises: Vec<Portcullis>,
    carillon: Vec<(MeshId, Mat4, ClockPart)>,
}
/// Everything that grows below the trees. The models are in
/// tools/art/world/landscape.mjs.
#[derive(Clone, Copy, PartialEq, Eq)]
enum Herb {
    Fern,
    Dock,
    Daisies,
    Bellflower,
    Mushrooms,
    Bramble,
    Seedgrass,
    Sapling,
    Cattail,
    Marigold,
    Iris,
    Thrift,
    Heather,
    Thistle,
    Rosette,
    Wintershrub,
}
const HERBS: [&str; 16] = [
    "fern",
    "dock",
    "daisies",
    "bellflower",
    "mushrooms",
    "bramble",
    "seedgrass",
    "sapling",
    "cattail",
    "marigold",
    "iris",
    "thrift",
    "heather",
    "thistle",
    "rosette",
    "wintershrub",
];
#[derive(Clone, Copy)]
struct Greenery {
    grass: [MeshId; 2],
    herbs: [MeshId; 16],
    pebbles: [MeshId; 2],
}
/// What likes to grow in a spot, commonest first. A name may come twice.
fn herbs(zone: usize, shade: f32, wet: f32) -> &'static [Herb] {
    use Herb::*;
    match zone {
        8 | 9 | 17 => &[Wintershrub],
        16 if wet > 0.5 => &[Cattail, Seedgrass, Marigold],
        16 => &[Rosette, Seedgrass, Rosette, Thistle],
        ground::YARD => &[Wintershrub, Seedgrass, Thistle],
        _ if wet > 0.5 => &[Cattail, Iris, Cattail, Marigold, Dock],
        12 | 15 if shade > 0.3 => &[Fern, Fern, Mushrooms, Dock, Bramble],
        _ if shade > 0.3 => &[Fern, Dock, Fern, Mushrooms, Bramble, Sapling],
        12 | 15 => &[Bellflower, Fern, Dock, Bellflower, Seedgrass],
        2 | 7 => &[Heather, Seedgrass, Iris, Heather, Dock],
        4 => &[Bellflower, Heather, Fern, Seedgrass],
        6 => &[Seedgrass, Daisies, Seedgrass, Thistle, Bellflower],
        13 => &[Heather, Seedgrass, Thistle, Heather, Daisies],
        10 | 11 => &[Thrift, Seedgrass, Daisies, Thrift, Dock],
        14 => &[Daisies, Dock, Bellflower, Daisies, Seedgrass],
        _ => &[Daisies, Dock, Seedgrass, Bellflower, Fern, Daisies],
    }
}
// Only materialize grass inside the current camera neighbourhood.
// Independent seeds preserve the exact same meadow on every visit.
struct Understory {
    tile: glam::IVec2,
    blades: Vec<Tuft>,
}
fn meadow(
    t: &Terrain,
    rooms: &[crate::content::Room],
    water: f32,
    ids: Greenery,
    center: Vec2,
) -> Vec<Tuft> {
    let x = center.x as i32 - 12;
    let z = center.y as i32 - 12;
    let mut seed = 590u32 ^ (x as u32).wrapping_mul(2792511) ^ (z as u32).wrapping_mul(190483);
    let mut random = || {
        seed = seed.wrapping_mul(1664525).wrapping_add(1013904223);
        seed as f32 / 4294967296.
    };
    let mut cover = Vec::new();
    let near_rooms = rooms.iter().any(|room| {
        (center - vec2(room.x, room.z))
            .abs()
            .cmple(vec2(room.w, room.d) * 0.5 + Vec2::splat(12.))
            .all()
    });
    for _ in 0..214 {
        let p = vec2(x as f32 + random() * 24., z as f32 + random() * 24.);
        let cell = t.at(p);
        if cell.dirt > 64
            || cell.floor() < water + 0.12
            || cell.near_platform()
            || cell.bridge()
            || t.blocked(p, 0.28, cell.floor())
            || near_rooms && t.room(p) != 0
            || cell.zone() == 16 && random() < 0.92
            || matches!(cell.zone(), 8 | 9 | 17)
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
            > match cell.zone() {
                6 | 12 | 14 | 15 => 0.69,
                ground::YARD => 1.,
                _ => 0.86,
            };
        let id = ids.grass[flower as usize];
        let tint = match cell.zone() {
            2 | 9 => [1., 0.6, 0.32],
            4 => [0.8, 0.66, 1.],
            6 => [1.18, 0.91, 0.59],
            7 => [1.26, 0.58, 0.4],
            8 | 17 => [1.35, 1.35, 1.8],
            10 | 11 => [0.81, 1.1, 0.91],
            12 => [1.11, 0.71, 1.39],
            13 => [1.19, 1.1, 0.97],
            14 if flower => [1.27, 0.73, 0.82],
            14 => [1.13, 0.93, 0.80],
            15 => [0.48, 0.88, 1.27],
            16 => [1.33, 0.82, 0.45],
            ground::YARD => [0.50, 0.51, 0.62],
            _ => [0.86, 0.93, 0.93],
        };
        let (sin, cos) = (random() * std::f32::consts::PI).sin_cos();
        let scale = 0.35 + random() * if flower { 0.56 } else { 0.78 };
        cover.push(Tuft {
            pos: p,
            y: h - 0.055,
            scale,
            cos: cos * scale,
            sin: sin * scale,
            tint,
            mesh: id,
        });
    }
    // Plants keep company. Every kind has places it fills, with bare
    // stretches between them, and all of them like the edge of a road.
    for _ in 0..430 {
        let p = vec2(x as f32 + random() * 24., z as f32 + random() * 24.);
        let (pick, chance, size, turn) = (random(), random(), random(), random());
        let cell = t.at(p);
        let zone = cell.zone();
        let y = t.sample(p, false);
        if cell.dirt > 96
            || cell.near_platform()
            || cell.bridge()
            || y < water + 0.05
            || t.blocked(p, 0.42, y)
            || near_rooms && t.room(p) != 0
            || p.distance(vec2(0., 3.)) < 9.
        {
            continue;
        }
        let tilt = (y - t.sample(p + Vec2::X * 0.4, false))
            .abs()
            .max((y - t.sample(p + Vec2::Y * 0.4, false)).abs());
        if tilt > 0.27 {
            continue;
        }
        let at = p.round().as_ivec2();
        let shade = t.litter(at.x, at.y);
        let wet = ((water + 0.75 - y) * 2.).clamp(0., 1.);
        let verge = (1. - (cell.dirt as f32 / 255. - 0.2).abs() * 6.).max(0.);
        if verge > 0.2 && chance < 0.11 && !matches!(zone, 8 | 9 | 17) {
            let grow = 0.05 + size * size * 0.13;
            let (sin, cos) = (turn * std::f32::consts::TAU).sin_cos();
            cover.push(Tuft {
                pos: p,
                y: y + grow * 0.2,
                scale: grow * 0.8,
                cos: cos * grow,
                sin: sin * grow,
                tint: [0.86 + pick * 0.2, 0.82 + pick * 0.18, 0.78 + pick * 0.16],
                mesh: ids.pebbles[(pick > 0.5) as usize],
            });
            continue;
        }
        let thick = super::turf::swells(p * 0.11 + 5.);
        let room = ((thick - 0.46) * 2.1).clamp(0., 1.) * 0.55 + shade * 0.5 + wet * 0.42
            + verge * 0.24
            - cell.crag as f32 / 255. * 0.5;
        let room = room
            * match zone {
                8 | 9 | 17 => 0.2,
                16 => 0.22 + wet,
                ground::YARD => 0.3,
                _ => 1.,
            };
        if chance > room {
            continue;
        }
        let list = herbs(zone, shade, wet);
        // The same kinds stand together over ten metres or so.
        let kind = super::turf::swells(p * 0.093 + 71.) * 0.8 + pick * 0.45 - 0.1;
        let herb = list[((kind * list.len() as f32).max(0.) as usize).min(list.len() - 1)];
        if herb == Herb::Cattail && y > water + 0.5 {
            continue;
        }
        let tint = match (zone, herb) {
            (_, Herb::Mushrooms) => [1.; 3],
            (ground::YARD, _) => [0.55, 0.56, 0.68],
            (8 | 9 | 17, _) => [1.05, 1.07, 1.15],
            (12, _) => [0.86, 0.86, 1.16],
            (15, _) => [0.68, 0.93, 1.05],
            (4, _) => [0.84, 0.82, 1.04],
            (2 | 7, _) => [1.05, 0.86, 0.72],
            (6 | 13, _) => [1.10, 1.02, 0.82],
            (16, _) => [1.08, 0.98, 0.84],
            _ => [0.96, 0.98, 0.94],
        };
        let shadow = 1. - 0.14 * shade;
        let (sin, cos) = (turn * std::f32::consts::TAU).sin_cos();
        let scale = 0.58 + size * 0.56;
        cover.push(Tuft {
            pos: p,
            y: y - 0.03 - tilt * 0.2,
            scale,
            cos: cos * scale,
            sin: sin * scale,
            tint: tint.map(|v| v * shadow * (0.93 + pick * 0.12)),
            mesh: ids.herbs[herb as usize],
        });
    }

    cover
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
        let bounds = t.bounds;
        let size = bounds.span().as_ivec2() / TILE;
        for z in (bounds.north..bounds.south).step_by(TILE as usize) {
            for x in (bounds.west..bounds.east).step_by(TILE as usize) {
                chunks.push(Chunk {
                    center: vec2((x + 12) as f32, (z + 12) as f32),
                    flora: Vec::new(),
                    buildings: Vec::new(),
                    nodes: Vec::new(),
                });
            }
        }
        let index = |p: Vec2| {
            let q = ((p - bounds.origin()) / TILE as f32).floor().as_ivec2();
            (q.y * size.x + q.x) as usize
        };
        for a in &r.trees {
            let p = vec2(a.x, a.z);
            let Some(cell) = chunks.get_mut(index(p)) else {
                continue;
            };
            let cell_zone = t.at(p).zone();
            let id = |lod| {
                if !a.pine
                    && (matches!(cell_zone, 14 | 16)
                        || cell_zone == 15 && a.variant == 3 && a.s < 1.6)
                {
                    return lib.id(&format!("regional/{cell_zone}/{}/{lod}", a.variant));
                }
                let prefix = if a.pine { "pine" } else { "oak" };
                lib.id(&format!("{prefix}/{}/{lod}", a.variant))
            };
            let warm = matches!(cell_zone, 2 | 4 | 6) || matches!(a.variant, 1 | 4);
            let tint = match cell_zone {
                6 if a.variant != 1 => [1.33, 1.05, 0.54],
                7 => [1.46, 0.48, 0.39],
                8 | 17 => [1.24, 1.29, 1.71],
                9 => [1.14, 1.06, 1.35],
                10 | 11 => [0.89, 1.07, 0.94],
                12 if a.variant % 2 == 0 => [1.19, 0.67, 1.52],
                12 => [0.77, 0.94, 1.39],
                13 => [1.21, 0.99, 1.12],
                14 => [1.12, 0.85, 0.81],
                15 => [0.71, 0.9, 1.04],
                16 => [1.2, 0.92, 0.74],
                ground::YARD => [0.63, 0.52, 0.55],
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
                8 | 17 => [1.22, 1.3, 1.47],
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
        let mut rotors = vec![];
        let mut halls = vec![];
        let mut portcullises = vec![];
        let mut carillon = vec![];
        for a in &r.buildings {
            let p = vec2(a.x, a.z);
            let id = lib.id(&a.name);
            let tint = match t.at(p).zone() {
                8 | 17 => [1.05, 1.12, 1.19],
                9 => [1.07, 0.88, 0.78],
                12 => [0.98, 0.88, 1.17],
                13 => [1.12, 1.14, 1.17],
                14 => [1.17, 1.11, 1.08],
                15 => [0.98, 1.05, 1.02],
                16 => [1.21, 1.22, 1.23],
                ground::YARD => [0.80, 0.84, 0.97],
                _ => [1.; 3],
            };
            // Eaves and window boxes can extend past a house's wall collider.
            let inst = model(p, a.y, a.yaw, a.scale.unwrap_or(1.)).shade(tint);
            match a.kind.as_str() {
                "vault" | "vaulting" => {
                    halls.push((id, inst));
                    continue;
                }
                "relic" => {
                    halls.push((id, inst.cutaway()));
                    continue;
                }
                "portcullis" => {
                    portcullises.push(Portcullis {
                        gate: a.gate,
                        mesh: id,
                        inst,
                        down: 0.,
                    });
                    continue;
                }
                _ => (),
            }
            // Roof volumes already retract the camera, and the active room
            // lifts its whole upper storey. Never dissolve a walkable surface.
            let inst = if matches!(a.kind.as_str(), "upper" | "floor" | "bridge" | "quay") {
                inst
            } else {
                inst.cutaway()
            };
            let moving = match a.kind.as_str() {
                "clapper" => Some(ClockPart::Bell),
                "hour" => Some(ClockPart::Hour),
                "minute" => Some(ClockPart::Minute),
                _ => None,
            };
            if let Some(part) = moving {
                carillon.push((id, inst.world, part));
                continue;
            }
            if a.kind == "mill" {
                let hub = Mat4::from_translation(vec3(0., 6.38, 4.27));
                rotors.push((lib.id("sails"), inst.world * hub, 0.33))
            }
            if a.kind == "rotor" {
                rotors.push((id, inst.world, a.spin));
                continue;
            }
            let section = match a.kind.as_str() {
                "bridge" => Section::Bridge,
                "floor" => Section::Floor,
                "ceiling" => Section::Ceiling,
                "wall" => Section::Wall(Vec2::from_array(a.wall)),
                "upper" => Section::Upper,
                "furnishing" => Section::Furnishing(IndoorBounds::furniture(
                    r.rooms[a.room - 1],
                    lib.meshes[id].bounds,
                    inst.world,
                )),
                _ => Section::Outside,
            };
            // Use one cell for the entire house, including desks near
            // the back wall and floor sections across a tile boundary.
            let origin = if a.room == 0 {
                p
            } else {
                let room = r.rooms[a.room - 1];
                vec2(room.x, room.z)
            };
            chunks[index(origin)].buildings.push(Structure {
                pos: p,
                inst,
                mesh: id,
                room: a.room,
                section,
            });
        }
        for (i, a) in r.nodes.iter().enumerate() {
            let p = a.pos();
            let id = lib.id(&format!("node/{}", a.kind));
            let pool = a.trade == "Fishing";
            let y = if pool {
                r.water + 0.038
            } else {
                t.sample(p, false)
            };
            chunks[index(p)].nodes.push((
                i,
                Decoration {
                    pos: p,
                    inst: model(p, y, i as f32, 1.),
                    near: id,
                    far: id,
                },
                pool,
            ));
        }
        Self {
            chunks,
            size,
            fine: ground::Ring::new(g, lib, SIGHT[3], false),
            distant: ground::Ring::new(g, lib, HORIZON[3], true),
            cover: (0..81)
                .map(|_| Understory {
                    tile: glam::IVec2::MIN,
                    blades: Vec::new(),
                })
                .collect(),
            green: Greenery {
                grass: [lib.id("grass/0"), lib.id("grass/1")],
                herbs: HERBS.map(|name| lib.id(&format!("plant/{name}"))),
                pebbles: [lib.id("pebble/0"), lib.id("pebble/1")],
            },
            views: HORIZON.map(view_offsets),
            rooms: r.rooms.clone(),
            halls,
            portcullises,
            rotors,
            carillon,
        }
    }

    /// The vault, with the portcullises of this party's own copy. They drop
    /// at once and take their time to be winched up again.
    pub fn descend(&mut self, b: &mut Batch, shut: u32, dt: f32) {
        for (mesh, inst) in &self.halls {
            b.add(*mesh, *inst);
        }
        for p in &mut self.portcullises {
            let goal = (shut >> p.gate & 1) as f32;
            let rate = if goal > p.down { 3.6 } else { 0.42 };
            p.down = if dt <= 0. || dt >= 0.15 {
                goal
            } else {
                p.down + (goal - p.down).clamp(-rate * dt, rate * dt)
            };
            let mut inst = p.inst;
            inst.world.w_axis.y += 5.2 * (1. - p.down * p.down);
            b.add(p.mesh, inst);
        }
    }

    #[allow(clippy::too_many_arguments)]
    pub fn add(
        &mut self,
        gpu: &Gpu,
        library: &mut Library,
        terrain: &Terrain,
        b: &mut Batch,
        c: &Camera,
        quality: usize,
        water: f32,
        depleted: &BTreeSet<usize>,
        noon: f64,
        active_room: usize,
    ) {
        let eye = c.eye.xz();
        let dir = c.forward.xz();
        let sight = SIGHT[quality];
        let grass = [18., 32., 43., 52.][quality];
        // Living turf takes over from the painted tufts. The flowers stay.
        let turf = c.levels.y > 0.;
        let identity = Instance::at(Mat4::IDENTITY);
        // World space remains stationary. Even the far silhouette is
        // sampled from the very same mountains the player can visit.
        let center = ((eye - terrain.bounds.origin()) / TILE as f32)
            .floor()
            .as_ivec2();
        for offset in &self.views[quality] {
            let at = center + *offset;
            if at.min_element() < 0 || at.cmpge(self.size).any() {
                continue;
            }
            let patch = &self.chunks[(at.y * self.size.x + at.x) as usize];
            let delta = patch.center - eye;
            let d = delta.length();
            // The diagonal of half a tile is just under 17m.
            // Keep off-axis houses for cutaways and shadow casting.
            if d > HORIZON[quality] + 28. {
                continue;
            }
            for bridge in patch
                .buildings
                .iter()
                .filter(|a| matches!(a.section, Section::Bridge))
            {
                b.add(bridge.mesh, bridge.inst)
            }
            if d > sight + 28. {
                if delta.dot(dir) >= -22. {
                    b.add(self.distant.tile(gpu, library, terrain, at), identity);
                }
                continue;
            }
            if d <= sight + 17. {
                for a in &patch.buildings {
                    if !matches!(a.section, Section::Bridge)
                        && a.visible(c.eye.truncate(), sight, active_room, &self.rooms)
                    {
                        b.add(a.mesh, a.inst)
                    }
                }
            }
            if d <= 55. + 17. {
                for (i, a, pool) in &patch.nodes {
                    if a.pos.distance_squared(eye) < 55. * 55. && !depleted.contains(i) {
                        let inst = if *pool {
                            let phase = c.params[0] * 0.904 + *i as f32;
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
            }
            if d > 45. && delta.dot(dir) < -22. {
                continue;
            }
            b.add(self.fine.tile(gpu, library, terrain, at), identity);
            if d <= sight + 17. {
                for a in &patch.flora {
                    let delta = a.pos - eye;
                    let range = delta.length();
                    if range > sight || (range > 39. && delta.dot(dir) < -14.) {
                        continue;
                    }
                    b.add(
                        if range < [27., 46., 58., 80.][quality] {
                            a.near
                        } else {
                            a.far
                        },
                        a.inst,
                    );
                }
            }
            if d < grass + 18. {
                let k = (at.y.rem_euclid(9) * 9 + at.x.rem_euclid(9)) as usize;
                let lawn = &mut self.cover[k];
                if lawn.tile != at {
                    lawn.tile = at;
                    lawn.blades = meadow(terrain, &self.rooms, water, self.green, patch.center)
                }
                for a in &lawn.blades {
                    let delta = a.pos - eye;
                    if turf && a.mesh == self.green.grass[0] {
                        continue;
                    }
                    let left = grass - delta.length();
                    if left > 0. && delta.dot(dir) > -1. {
                        // Plants rise out of the grass instead of popping up.
                        b.add(a.mesh, a.instance((left * 0.22).min(1.)))
                    }
                }
            }
        }
        for &(mesh, mat, part) in &self.carillon {
            if mat.w_axis.xz().distance(eye) < sight + 18. {
                b.add(mesh, Instance::at(mat * part.turn(noon)).cutaway());
            }
        }
        for &(mesh, mat, spin) in &self.rotors {
            if mat.w_axis.xz().distance(eye) < sight {
                b.add(
                    mesh,
                    Instance::at(mat * Mat4::from_rotation_z(c.params[0] * spin)),
                );
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn tile_order_keeps_all_edges_and_draws_the_nearest_first() {
        for sight in SIGHT {
            let cells = view_offsets(sight);
            let reach = ((sight + 28.) / TILE as f32).ceil() as i32;
            assert_eq!(cells[0], glam::IVec2::ZERO);
            assert!(
                cells
                    .windows(2)
                    .all(|a| a[0].length_squared() <= a[1].length_squared())
            );
            let unique = cells.iter().map(|p| (p.x, p.y)).collect::<BTreeSet<_>>();
            assert_eq!(unique.len(), (2 * reach + 1).pow(2) as usize);
            assert!(cells.iter().all(|p| p.abs().max_element() <= reach));
        }
    }
    #[test]
    fn interiors_reach_the_same_distance_as_the_doorway() {
        let rooms = [crate::content::Room {
            axis: Vec2::X,
            door: 3.12,
            id: 1,
            x: 0.,
            z: 0.,
            w: 10.,
            d: 8.,
            ceiling: 4.,
        }];
        for section in [
            Section::Furnishing(IndoorBounds {
                center: vec2(0., -3.),
                half: vec2(1., 0.74),
            }),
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
            for sight in SIGHT {
                for z in [24., 26., 33., 36., 54., sight - 1.] {
                    assert!(part.visible(vec3(0., 2., z), sight, 0, &rooms));
                }
                assert!(!part.visible(vec3(0., 2., sight + 1.), sight, 0, &rooms));
            }
        }
    }
}
