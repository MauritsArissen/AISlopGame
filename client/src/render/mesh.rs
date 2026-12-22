mod decode;
use super::gpu::Gpu;
use crate::assets::Assets;
use anyhow::{Result, ensure};
use bytemuck::{Pod, Zeroable};
use glam::{Mat4, Vec3};
use std::collections::HashMap;
use wgpu::{Buffer, BufferUsages, VertexAttribute, VertexBufferLayout, VertexStepMode};

pub const STRIDE: usize = 14;
pub const ATTRS: [VertexAttribute; 5] =
    wgpu::vertex_attr_array![0=>Float32x3,1=>Float32x3,2=>Float32x2,3=>Float32x3,4=>Float32x3];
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
pub struct Mesh {
    pub(super) class: Class,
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
            bounds: super::visibility::Bounds::from_vertices(v),
            vertices: g.buffer(name, BufferUsages::VERTEX, v),
            indices: g.buffer(name, BufferUsages::INDEX, i),
            n,
            format,
        }
    }
    pub(super) fn ground(g: &Gpu, v: &[[f32; 14]], indices: &Buffer) -> Self {
        let bytes = bytemuck::cast_slice(v);
        Self {
            class: Class::Ground,
            bounds: super::visibility::Bounds::from_vertices(bytes),
            vertices: g.data_buffer("Ground cache", BufferUsages::VERTEX, bytes.len() as u64),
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
    lookup: HashMap<String, MeshId>,
    bind: HashMap<String, Vec<Mat4>>,
}
impl Library {
    pub fn load(g: &Gpu, assets: &Assets, rules: &crate::content::Rules) -> Result<Self> {
        let mut models = Self {
            styles: rules.styles.clone(),
            fine: std::array::from_fn(|i| rules.rigs[&i.to_string()].fine),
            meshes: vec![],
            lookup: HashMap::new(),
            bind: HashMap::new(),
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
        for file in files {
            let bytes = assets.get(file)?;
            let shape = decode::unpack(&bytes)?;
            models.insert(
                &file[5..],
                Mesh::upload(
                    g,
                    file,
                    &shape.vertices,
                    &shape.indices,
                    shape.count,
                    shape.format,
                ),
            );
        }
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
