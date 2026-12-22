use super::{
    atlas::Atlas,
    camera::Camera,
    gpu::{DEPTH, FORMAT, Gpu, Target, view},
    mesh::{self, Batch, Geometry, Library},
};
use crate::assets::Assets;
use anyhow::Result;
use bytemuck::{bytes_of, cast_slice};
use std::ops::Range;
use wgpu::*;

fn binding(binding: u32, ty: BindingType, visibility: ShaderStages) -> BindGroupLayoutEntry {
    BindGroupLayoutEntry {
        binding,
        ty,
        visibility,
        count: None,
    }
}
fn buffer_ty(ty: BufferBindingType) -> BindingType {
    BindingType::Buffer {
        ty,
        has_dynamic_offset: false,
        min_binding_size: None,
    }
}
fn sample_ty(depth: bool) -> BindingType {
    BindingType::Texture {
        multisampled: false,
        sample_type: if depth {
            TextureSampleType::Depth
        } else {
            TextureSampleType::Float { filterable: true }
        },
        view_dimension: if depth {
            TextureViewDimension::D2
        } else {
            TextureViewDimension::D2Array
        },
    }
}
pub fn group(
    g: &Gpu,
    name: &str,
    layout: &BindGroupLayout,
    resources: &[BindingResource],
) -> BindGroup {
    let entries: Vec<_> = resources
        .iter()
        .enumerate()
        .map(|(i, r)| BindGroupEntry {
            binding: i as u32,
            resource: r.clone(),
        })
        .collect();
    g.d.create_bind_group(&BindGroupDescriptor {
        label: Some(name),
        layout,
        entries: &entries,
    })
}

struct Scratch {
    verts: Buffer,
    idx: Buffer,
    len: u32,
}
impl Scratch {
    fn new(g: &Gpu) -> Self {
        Self {
            verts: g.data_buffer("Effects", BufferUsages::VERTEX, 512 * 1024),
            idx: g.data_buffer("Effects indices", BufferUsages::INDEX, 128 * 1024),
            len: 0,
        }
    }
    fn upload(&mut self, g: &Gpu, m: &Geometry) {
        self.len = m.idx.len() as u32;
        if self.len == 0 {
            return;
        }
        for (buf, data, usage) in [
            (&mut self.verts, cast_slice(&m.v), BufferUsages::VERTEX),
            (&mut self.idx, cast_slice(&m.idx), BufferUsages::INDEX),
        ] {
            if buf.size() < data.len() as u64 {
                *buf = g.data_buffer(
                    "Expanded effects",
                    usage,
                    data.len().next_power_of_two() as u64,
                )
            }
            g.q.write_buffer(buf, 0, data);
        }
    }
    fn draw(&self, pass: &mut RenderPass<'_>) {
        if self.len > 0 {
            pass.set_vertex_buffer(0, self.verts.slice(..));
            pass.set_index_buffer(self.idx.slice(..), IndexFormat::Uint32);
            pass.draw_indexed(0..self.len, 0, 0..1);
        }
    }
}

pub struct Renderer {
    pub library: Library,
    pub samples: u32,
    globals: Buffer,
    instances: Buffer,
    joints: Buffer,
    list: Vec<mesh::Instance>,
    ranges: Vec<(usize, Range<u32>)>,
    casters: Vec<(usize, Range<u32>)>,
    shared: Vec<mesh::Instance>,
    shadow_only: Vec<mesh::Instance>,
    common: BindGroup,
    light: BindGroup,
    shadow: TextureView,
    depth: RenderPipeline,
    objects: RenderPipeline,
    sky: RenderPipeline,
    overlay: RenderPipeline,
    glow: RenderPipeline,
    fx: Scratch,
    sparks: Scratch,
}
impl Renderer {
    pub fn new(
        g: &Gpu,
        assets: &Assets,
        rules: &crate::content::Rules,
        samples: u32,
    ) -> Result<Self> {
        let library = Library::load(g, assets, rules)?;
        let atlas = Atlas::load(g, assets)?;
        let shadow = view(&g.target("Sunlight", 2048, 2048, DEPTH, 1));
        let sampler = g.d.create_sampler(&SamplerDescriptor {
            compare: Some(CompareFunction::LessEqual),
            min_filter: FilterMode::Linear,
            mag_filter: FilterMode::Linear,
            ..Default::default()
        });
        let globals = g.data_buffer(
            "Camera",
            BufferUsages::UNIFORM,
            std::mem::size_of::<Camera>() as u64,
        );
        let instances = g.data_buffer("Instances", BufferUsages::STORAGE, 96 * 65536);
        let joints = g.data_buffer(
            "Joint palettes",
            BufferUsages::STORAGE,
            64 * 2 * crate::actors::pose::JOINTS as u64 * 512,
        );
        let f = ShaderStages::FRAGMENT;
        let v = ShaderStages::VERTEX;
        let layout = g.d.create_bind_group_layout(&BindGroupLayoutDescriptor {
            label: Some("Scene inputs"),
            entries: &[
                binding(0, buffer_ty(BufferBindingType::Uniform), v | f),
                binding(
                    1,
                    buffer_ty(BufferBindingType::Storage { read_only: true }),
                    v,
                ),
                binding(
                    2,
                    buffer_ty(BufferBindingType::Storage { read_only: true }),
                    v,
                ),
                binding(3, sample_ty(false), f),
                binding(4, BindingType::Sampler(SamplerBindingType::Filtering), f),
            ],
        });
        let shadow_layout = g.d.create_bind_group_layout(&BindGroupLayoutDescriptor {
            label: Some("Shadows"),
            entries: &[
                binding(0, sample_ty(true), f),
                binding(1, BindingType::Sampler(SamplerBindingType::Comparison), f),
            ],
        });
        let common = group(
            g,
            "Scene",
            &layout,
            &[
                globals.as_entire_binding(),
                instances.as_entire_binding(),
                joints.as_entire_binding(),
                BindingResource::TextureView(&atlas.view),
                BindingResource::Sampler(&atlas.sampler),
            ],
        );
        let light = group(
            g,
            "Sun",
            &shadow_layout,
            &[
                BindingResource::TextureView(&shadow),
                BindingResource::Sampler(&sampler),
            ],
        );
        let shader = g.d.create_shader_module(include_wgsl!("scene.wgsl"));
        let pipeline = |name: &str, stage: &str, blend: Option<BlendState>| {
            let shadow = stage == "depth";
            let sky = stage == "sky";
            let bindings = [&layout, &shadow_layout];
            let pipeline_layout = g.d.create_pipeline_layout(&PipelineLayoutDescriptor {
                label: Some(name),
                bind_group_layouts: if shadow { &bindings[..1] } else { &bindings },
                push_constant_ranges: &[],
            });
            let buffers = [mesh::layout()];
            let targets = [Some(ColorTargetState {
                format: FORMAT,
                blend,
                write_mask: ColorWrites::ALL,
            })];
            g.d.create_render_pipeline(&RenderPipelineDescriptor {
                label: Some(name),
                layout: Some(&pipeline_layout),
                vertex: VertexState {
                    module: &shader,
                    entry_point: Some(&format!("{stage}_vs")),
                    buffers: if sky { &[] } else { &buffers },
                    compilation_options: Default::default(),
                },
                fragment: Some(FragmentState {
                    module: &shader,
                    entry_point: Some(&format!("{stage}_fs")),
                    targets: if shadow { &[] } else { &targets },
                    compilation_options: Default::default(),
                }),
                primitive: PrimitiveState {
                    cull_mode: None,
                    ..Default::default()
                },
                depth_stencil: Some(DepthStencilState {
                    format: DEPTH,
                    depth_write_enabled: !sky && blend.is_none(),
                    depth_compare: if shadow {
                        CompareFunction::LessEqual
                    } else {
                        CompareFunction::GreaterEqual
                    },
                    stencil: Default::default(),
                    bias: if shadow {
                        DepthBiasState {
                            constant: 2,
                            slope_scale: 1.55,
                            clamp: 0.,
                        }
                    } else {
                        Default::default()
                    },
                }),
                multisample: MultisampleState {
                    count: if shadow { 1 } else { samples },
                    ..Default::default()
                },
                multiview: None,
                cache: None,
            })
        };
        let depth = pipeline("Shadow map", "depth", None);
        let objects = pipeline("Lit geometry", "object", None);
        let sky = pipeline("Cloudscape", "sky", None);
        let overlay = pipeline(
            "Decals and water",
            "object",
            Some(BlendState::ALPHA_BLENDING),
        );
        let glow = pipeline(
            "Light motes",
            "object",
            Some(BlendState {
                color: BlendComponent {
                    src_factor: BlendFactor::SrcAlpha,
                    dst_factor: BlendFactor::One,
                    operation: BlendOperation::Add,
                },
                alpha: BlendComponent::OVER,
            }),
        );
        Ok(Self {
            library,
            samples,
            globals,
            instances,
            joints,
            common,
            light,
            shadow,
            depth,
            objects,
            sky,
            overlay,
            glow,
            fx: Scratch::new(g),
            sparks: Scratch::new(g),
            list: vec![],
            ranges: vec![],
            casters: vec![],
            shared: vec![],
            shadow_only: vec![],
        })
    }

    fn geometry(&self, pass: &mut RenderPass<'_>, ranges: &[(usize, Range<u32>)]) {
        for (id, range) in ranges {
            let mesh = &self.library.meshes[*id];
            pass.set_vertex_buffer(0, mesh.vertices.slice(..));
            pass.set_index_buffer(mesh.indices.slice(..), mesh.format);
            pass.draw_indexed(0..mesh.n, 0, range.clone());
        }
    }
    pub fn render(&mut self, g: &Gpu, b: &Batch, target: &Target, camera: Camera) {
        let shadows = camera.params[3] > 0.5;
        let studio = camera.params[2] > 0.5;
        self.list.clear();
        self.ranges.clear();
        self.list.push(mesh::Instance::at(glam::Mat4::IDENTITY));
        self.casters.clear();
        let eye = super::visibility::Frustum::new(camera.vp);
        let sun = super::visibility::Frustum::new(camera.sun_vp);
        // Keep one upload per instance. The two draw ranges overlap for
        // objects seen by both cameras. Offscreen casters still cast shadows.
        for &id in &b.used {
            let first = self.list.len() as u32;
            let bounds = self.library.meshes[id].bounds;
            for inst in &b.groups[id] {
                let placed = bounds.placed(inst);
                match (studio || eye.sees(placed), shadows && sun.sees(placed)) {
                    (true, false) => self.list.push(*inst),
                    (true, true) => self.shared.push(*inst),
                    (false, true) => self.shadow_only.push(*inst),
                    _ => {}
                }
            }
            let shadow_start = self.list.len() as u32;
            self.list.append(&mut self.shared);
            let end = self.list.len() as u32;
            if end > first {
                self.ranges.push((id, first..end));
            }
            self.list.append(&mut self.shadow_only);
            let shadow_end = self.list.len() as u32;
            if shadow_end > shadow_start {
                self.casters.push((id, shadow_start..shadow_end));
            }
        }
        g.q.write_buffer(&self.globals, 0, bytes_of(&camera));
        g.q.write_buffer(&self.joints, 0, cast_slice(&b.bones));
        g.q.write_buffer(&self.instances, 0, cast_slice(&self.list));
        self.fx.upload(g, &b.dynamic);
        self.sparks.upload(g, &b.glow);
        let mut encoder = g.encoder();
        let ops = Operations {
            load: LoadOp::Clear(1.),
            store: StoreOp::Store,
        };
        if shadows {
            let mut pass = encoder.begin_render_pass(&RenderPassDescriptor {
                label: Some("Shadow pass"),
                color_attachments: &[],
                depth_stencil_attachment: Some(RenderPassDepthStencilAttachment {
                    view: &self.shadow,
                    depth_ops: Some(ops),
                    stencil_ops: None,
                }),
                ..Default::default()
            });
            pass.set_pipeline(&self.depth);
            pass.set_bind_group(0, &self.common, &[]);
            self.geometry(&mut pass, &self.casters);
        }
        {
            let mut pass = encoder.begin_render_pass(&RenderPassDescriptor {
                label: Some("Scene pass"),
                color_attachments: &[Some(target.attachment(Color::TRANSPARENT))],
                depth_stencil_attachment: Some(RenderPassDepthStencilAttachment {
                    view: &target.depth,
                    depth_ops: Some(Operations {
                        load: LoadOp::Clear(0.),
                        ..ops
                    }),
                    stencil_ops: None,
                }),
                ..Default::default()
            });
            pass.set_bind_group(0, &self.common, &[]);
            pass.set_bind_group(1, &self.light, &[]);
            pass.set_pipeline(&self.objects);
            self.geometry(&mut pass, &self.ranges);
            // Reverse depth zero shades only unobstructed sky samples.
            if !studio {
                pass.set_pipeline(&self.sky);
                pass.draw(0..3, 0..1)
            }
            pass.set_pipeline(&self.overlay);
            self.fx.draw(&mut pass);
            pass.set_pipeline(&self.glow);
            self.sparks.draw(&mut pass);
        }
        g.q.submit([encoder.finish()]);
    }
}
