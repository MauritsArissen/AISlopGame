pub mod crowd;
mod decode;
use super::gpu::Gpu;
use crate::assets::Assets;
use anyhow::{Result, ensure};
use bytemuck::{Pod, Zeroable};
use glam::{Mat4, Vec3};
use std::collections::HashMap;
use std::sync::{
    Mutex,
    atomic::{AtomicUsize, Ordering},
};
use wgpu::{Buffer, BufferUsages, VertexAttribute, VertexBufferLayout, VertexStepMode};

pub const STRIDE: usize = 14;
pub const ATTRS: [VertexAttribute; 5] =
    wgpu::vertex_attr_array![0=>Float32x3,1=>Float32x3,2=>Float32x2,3=>Float32x4,4=>Float32x2];
/// Sculpted meshes shed what the eye cannot tell apart: a byte for each axis
/// of the normal, half floats for colour and material. Everything else stays
/// exact, bone weights included. The shader reads both layouts alike.
pub const PACKED: usize = 40;
const COMPACT: [VertexAttribute; 5] =
    wgpu::vertex_attr_array![0=>Float32x3,1=>Snorm8x4,2=>Float32x2,3=>Float16x4,4=>Float32x2];
pub fn compact() -> VertexBufferLayout<'static> {
    VertexBufferLayout {
        array_stride: PACKED as u64,
        step_mode: VertexStepMode::Vertex,
        attributes: &COMPACT,
    }
}
fn half(x: f32) -> u16 {
    let bits = x.to_bits();
    let sign = (bits >> 16 & 0x8000) as u16;
    // Round to ten bits of mantissa. A carry moves up into the exponent.
    let body = ((bits & 0x7fff_ffff) + 0x1000) >> 13;
    let low = (127 - 15) << 10;
    sign | match body {
        b if b < low + 0x400 => 0,
        b if b >= low + 0x7c00 => 0x7bff,
        b => (b - low) as u16,
    }
}
pub(super) fn pack(v: &[u8]) -> Vec<u8> {
    let mut out = Vec::with_capacity(v.len() / (4 * STRIDE) * PACKED);
    for row in v.chunks_exact(4 * STRIDE) {
        let f = |i: usize| bytemuck::pod_read_unaligned::<f32>(&row[4 * i..4 * i + 4]);
        out.extend_from_slice(&row[..12]);
        out.extend([f(3), f(4), f(5), 0.].map(|n| (n * 127.).round() as i8 as u8));
        out.extend_from_slice(&row[24..32]);
        for i in 8..12 {
            out.extend(half(f(i)).to_le_bytes());
        }
        out.extend_from_slice(&row[48..56]);
    }
    out
}
pub fn layout() -> VertexBufferLayout<'static> {
    VertexBufferLayout {
        array_stride: STRIDE as u64 * 4,
        step_mode: VertexStepMode::Vertex,
        attributes: &ATTRS,
    }
}
#[derive(Clone, Copy, Pod, Zeroable)]
#[repr(C)]
pub struct Instance {
    pub world: Mat4,
    pub tint: [f32; 4],
    pub info: [f32; 4],
}
impl Instance {
    pub fn at(world: Mat4) -> Self {
        Self {
            world,
            tint: [1., 1., 1., 1.],
            info: [0.; 4],
        }
    }
    pub fn shade(mut self, color: [f32; 3]) -> Self {
        self.tint[..3].copy_from_slice(&color);
        self
    }
    // Each 24-bit RGB code fits exactly in one float and has no effect on
    // the cost of a static instance. Keep the shadow palette untouched.
    pub fn pigments(mut self, skin: u32, hair: u32, eyes: u32) -> Self {
        self.tint = [skin as f32, hair as f32, eyes as f32, 1.];
        self.info[3] = 1.;
        self
    }
    // Positive values cut scenery away locally. Negative values apply a
    // single screen door pattern to the whole intervening actor and gear.
    pub fn foreground(mut self, fade: Option<f32>) -> Self {
        if let Some(amount) = fade {
            self.info[2] = -1. - amount;
        }
        self
    }
    pub fn cutaway(mut self) -> Self {
        self.info[2] = 1.;
        self
    }
    pub fn skin(mut self, start: usize, flash: f32) -> Self {
        self.info[0] = start as f32;
        self.info[1] = flash;
        self
    }
}
/// Ground, solid surfaces and pictures of leaves each have a pipeline.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Class {
    Ground,
    Solid,
    Foliage,
}
#[derive(Clone)]
pub struct Mesh {
    pub(super) class: Class,
    /// The vaulting of a cellar never shades the hall below it.
    pub(super) aloft: bool,
    pub(super) bounds: super::visibility::Bounds,
    pub vertices: Buffer,
    pub indices: Buffer,
    pub format: wgpu::IndexFormat,
    pub n: u32,
}
impl Mesh {
    fn upload(g: &Gpu, name: &str, v: &[u8], i: &[u8], n: u32, format: wgpu::IndexFormat) -> Self {
        let kind = |row: &[u8]| bytemuck::pod_read_unaligned::<f32>(&row[44..48]);
        let leafy = v.chunks_exact(4 * STRIDE).any(|row| kind(row) >= 16.);
        Self {
            class: if leafy { Class::Foliage } else { Class::Solid },
            aloft: name.starts_with("vaulting/"),
            bounds: super::visibility::Bounds::from_vertices(v),
            vertices: g.buffer(name, BufferUsages::VERTEX, &pack(v)),
            indices: g.buffer(name, BufferUsages::INDEX, i),
            n,
            format,
        }
    }
    pub(super) fn ground(g: &Gpu, v: &[[f32; 14]], indices: &Buffer) -> Self {
        let bytes = bytemuck::cast_slice(v);
        let size = (v.len() * PACKED) as u64;
        Self {
            class: Class::Ground,
            aloft: false,
            bounds: super::visibility::Bounds::from_vertices(bytes),
            vertices: g.data_buffer("Ground cache", BufferUsages::VERTEX, size),
            n: (indices.size() / 2) as u32,
            indices: indices.clone(),
            format: wgpu::IndexFormat::Uint16,
        }
    }
}
pub type MeshId = usize;
pub struct Library {
    pub styles: crate::content::Styles,
    pub fine: [bool; 8],
    pub meshes: Vec<Mesh>,
    /// Unpack residents at once instead of on their own thread.
    pub prompt: bool,
    lookup: HashMap<String, MeshId>,
    bind: HashMap<String, Vec<Mat4>>,
    crowd: crowd::Crowd,
}
impl Library {
    pub fn load(g: &Gpu, assets: &Assets, rules: &crate::content::Rules) -> Result<Self> {
        let mut models = Self {
            styles: rules.styles.clone(),
            fine: std::array::from_fn(|i| rules.rigs[&i.to_string()].fine),
            meshes: vec![],
            prompt: false,
            lookup: HashMap::new(),
            bind: HashMap::new(),
            crowd: crowd::Crowd::new(assets),
        };
        for file in assets.names().filter(|n| n.starts_with("bind/")) {
            let matrices: Vec<[f32; 16]> = serde_json::from_slice(&assets.get(file)?)?;
            ensure!(
                !matrices.is_empty() && matrices.len() <= crate::actors::pose::JOINTS,
                "Invalid skeleton {file}"
            );
            models.bind.insert(
                file[5..].to_string(),
                matrices.iter().map(Mat4::from_cols_array).collect(),
            );
        }
        // Stable batch order also makes terrain overlays and translucent
        // details reproducible across restarts and reference captures.
        let mut files: Vec<_> = assets.names().filter(|n| n.starts_with("mesh/")).collect();
        files.sort_unstable();
        let mut faces: Vec<_> = files.iter().filter_map(|n| crowd::resident(n)).collect();
        faces.sort_unstable();
        files.retain(|n| crowd::resident(n).is_none());
        // Several hands unpack at once, a whole block each. Every mesh still
        // takes its own place.
        let next = AtomicUsize::new(0);
        let done = Mutex::new(Vec::with_capacity(files.len()));
        let groups = assets.together(files);
        let work = || -> Result<()> {
            while let Some(group) = groups.get(next.fetch_add(1, Ordering::Relaxed)) {
                // Holding one member keeps the block open for the others.
                let _block = assets.get(group[0])?;
                for &file in group {
                    let shape = decode::unpack(&assets.get(file)?)?;
                    let mesh = Mesh::upload(
                        g,
                        file,
                        &shape.vertices,
                        &shape.indices,
                        shape.count,
                        shape.format,
                    );
                    done.lock().unwrap().push((file, mesh));
                }
            }
            Ok(())
        };
        let hands = std::thread::available_parallelism().map_or(2, |n| n.get().clamp(2, 7) - 1);
        std::thread::scope(|s| {
            let all: Vec<_> = (0..hands).map(|_| s.spawn(work)).collect();
            all.into_iter()
                .try_for_each(|hand| hand.join().expect("Unpacking a mesh failed"))
        })?;
        let mut done = done.into_inner().unwrap();
        done.sort_unstable_by_key(|&(file, _)| file);
        for (file, mesh) in done {
            models.insert(&file[5..], mesh);
        }
        models.settle(faces);
        assets.settle();
        Ok(models)
    }
    pub fn skeleton(&self, batch: &mut Batch, id: &str, pose: &crate::actors::pose::Pose) -> usize {
        let start = batch.pose(pose);
        if let Some(inverse) = self.bind.get(id) {
            batch
                .bones
                .extend(pose.iter().zip(inverse).map(|(&joint, &bind)| joint * bind));
        }
        start
    }
    pub fn id(&self, name: &str) -> MeshId {
        *self
            .lookup
            .get(name)
            .unwrap_or_else(|| panic!("No mesh for {name}"))
    }
    pub fn insert(&mut self, name: &str, mesh: Mesh) -> MeshId {
        let id = self.meshes.len();
        self.lookup.insert(name.to_owned(), id);
        self.meshes.push(mesh);
        id
    }
}

// One instance range per shared mesh. A skeleton can be referenced by an
// arbitrary number of equipped parts and only uploads once per view.
#[derive(Default)]
pub struct Batch {
    pub groups: Vec<Vec<Instance>>,
    pub used: Vec<MeshId>,
    pub bones: Vec<Mat4>,
    pub dynamic: Geometry,
    pub glow: Geometry,
}
impl Batch {
    pub fn reset(&mut self, count: usize) {
        self.groups.resize_with(count, Vec::new);
        for i in self.used.drain(..) {
            self.groups[i].clear()
        }
        self.bones.clear();
        self.bones.push(Mat4::IDENTITY);
        self.dynamic.clear();
        self.glow.clear();
    }
    pub fn pose(&mut self, palette: &[Mat4]) -> usize {
        let start = self.bones.len();
        self.bones.extend_from_slice(palette);
        start
    }
    pub fn add(&mut self, id: MeshId, instance: Instance) {
        if self.groups[id].is_empty() {
            self.used.push(id);
        }
        self.groups[id].push(instance)
    }
}
#[derive(Default, Debug)]
pub struct Geometry {
    pub v: Vec<[f32; 14]>,
    pub idx: Vec<u32>,
}
impl Geometry {
    pub fn clear(&mut self) {
        self.v.clear();
        self.idx.clear()
    }
    pub fn vertex(&mut self, p: Vec3, n: Vec3, uv: [f32; 2], c: [f32; 3], tex: f32) -> u32 {
        let i = self.v.len() as u32;
        self.v.push([
            p.x, p.y, p.z, n.x, n.y, n.z, uv[0], uv[1], c[0], c[1], c[2], tex, 0., 0.,
        ]);
        i
    }
    pub fn quad(&mut self, v: [Vec3; 4], c: [f32; 3], tex: f32) {
        let j = self.v.len() as u32;
        let n = (v[1] - v[0]).cross(v[2] - v[0]).normalize_or_zero();
        for (p, uv) in v.into_iter().zip([[0., 0.], [1., 0.], [1., 1.], [0., 1.]]) {
            self.vertex(p, n, uv, c, tex);
        }
        self.idx.extend([j, j + 1, j + 2, j, j + 2, j + 3]);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn packed_vertices_keep_shape_mapping_and_weights_exact() {
        let widen = |h: u16| {
            let e = (h >> 10 & 31) as i32;
            let m = 1. + (h & 1023) as f32 / 1024.;
            let v = if e == 0 { 0. } else { m * 2f32.powi(e - 15) };
            if h & 0x8000 == 0 { v } else { -v }
        };
        for id in -30..20 {
            assert_eq!(widen(half(id as f32)), id as f32);
        }
        for i in 0..4000 {
            let x = i as f32 * 0.00137;
            assert!((widen(half(x)) - x).abs() <= x * 0.0005 + 0.0001, "{x}");
        }
        let weights = -((255u32 | 17 << 8 | 201 << 16) as f32) - 1.;
        let row: [f32; STRIDE] = [
            1.25, -7.5, 900.125, 0.6, -0.8, 0., 3.75, -0.0625, 1.31, 0.5, 0.02, -27., 1_048_575.,
            weights,
        ];
        let out = pack(bytemuck::bytes_of(&row));
        assert_eq!(out.len(), PACKED);
        let f = |i: usize| bytemuck::pod_read_unaligned::<f32>(&out[i..i + 4]);
        assert_eq!([f(0), f(4), f(8)], row[..3]);
        assert_eq!([f(16), f(20)], row[6..8]);
        assert_eq!([f(32), f(36)], row[12..]);
        assert_eq!(
            out[12..16].iter().map(|&b| b as i8).collect::<Vec<_>>(),
            [76, -102, 0, 0]
        );
        let h = |i: usize| widen(u16::from_le_bytes([out[i], out[i + 1]]));
        assert!((h(24) - 1.31).abs() < 0.001);
        assert_eq!(h(30), -27.);
    }
}
