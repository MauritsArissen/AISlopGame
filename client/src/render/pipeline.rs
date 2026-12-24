//! Order of a frame. Shadows, solid things, contact shadows and clouds, then
//! sky, water and light effects over them, and the film stages of `Film`.
use super::{
    atlas::Atlas,
    camera::{Camera, DETAIL, SLICES},
    gpu::{DEPTH, FORMAT, Gpu, Target},
    mesh::{self, Batch, Class, Geometry, Library},
    noise::Noise,
    shaders,
    stage::{CONTACT, Film, HDR, REACH, SAMPLES, Slots, Stage, Step},
    turf::{self, Turf},
    visibility::Frustum,
};
use crate::assets::Assets;
use anyhow::Result;
use bytemuck::{bytes_of, cast_slice};
use std::ops::Range;
use wgpu::*;

const CAPACITY: usize = 65536;

fn binding(binding: u32, ty: BindingType) -> BindGroupLayoutEntry {
    BindGroupLayoutEntry {
        binding,
        ty,
        visibility: ShaderStages::VERTEX_FRAGMENT,
        count: None,
    }
}
fn buffer_ty(ty: BufferBindingType, has_dynamic_offset: bool) -> BindingType {
    BindingType::Buffer {
        ty,
        has_dynamic_offset,
        min_binding_size: None,
    }
}
fn picture(view_dimension: TextureViewDimension, sample_type: TextureSampleType) -> BindingType {
    BindingType::Texture {
        multisampled: false,
        sample_type,
        view_dimension,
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

/// One slice of the view per layer, sized by the graphics setting.
struct Shadows {
    size: u32,
    layers: Vec<TextureView>,
    bind: BindGroup,
}
impl Shadows {
    fn new(g: &Gpu, layout: &BindGroupLayout, sampler: &Sampler, size: u32, count: u32) -> Self {
        let map = g.d.create_texture(&TextureDescriptor {
            label: Some("Sunlight"),
            size: Extent3d {
                width: size,
                height: size,
                depth_or_array_layers: count.max(1),
            },
            mip_level_count: 1,
            sample_count: 1,
            dimension: TextureDimension::D2,
            format: DEPTH,
            usage: TextureUsages::RENDER_ATTACHMENT | TextureUsages::TEXTURE_BINDING,
            view_formats: &[],
        });
        let all = map.create_view(&TextureViewDescriptor {
            dimension: Some(TextureViewDimension::D2Array),
            ..Default::default()
        });
        let layers = (0..count)
            .map(|i| {
                map.create_view(&TextureViewDescriptor {
                    dimension: Some(TextureViewDimension::D2),
                    base_array_layer: i,
                    array_layer_count: Some(1),
                    ..Default::default()
                })
            })
            .collect();
        let bind = group(
            g,
            "Sun",
            layout,
            &[
                BindingResource::TextureView(&all),
                BindingResource::Sampler(sampler),
            ],
        );
        Self { size, layers, bind }
    }
}

struct Pipes {
    depth: RenderPipeline,
    ground: RenderPipeline,
    solid: RenderPipeline,
    cutout: RenderPipeline,
    turf: RenderPipeline,
    contact: RenderPipeline,
    sky: RenderPipeline,
    water: RenderPipeline,
    overlay: RenderPipeline,
    glow: RenderPipeline,
    reach: RenderPipeline,
    thin: RenderPipeline,
    occlusion: [RenderPipeline; 3],
    clouds: [RenderPipeline; 2],
    shafts: [RenderPipeline; 3],
    gather: RenderPipeline,
    bright: RenderPipeline,
    halve: RenderPipeline,
    spread: RenderPipeline,
    develop: RenderPipeline,
    portrait: RenderPipeline,
}
impl Pipes {
    fn new(
        g: &Gpu,
        scene: &BindGroupLayout,
        light: &BindGroupLayout,
        slice: &BindGroupLayout,
        slots: &Slots,
    ) -> Self {
        struct Plan<'a> {
            name: &'a str,
            module: &'a ShaderModule,
            stages: [&'a str; 2],
            groups: &'a [&'a BindGroupLayout],
            buffers: &'a [VertexBufferLayout<'a>],
            format: Option<TextureFormat>,
            blend: Option<BlendState>,
            samples: u32,
            depth: Option<(bool, CompareFunction)>,
        }
        let make = |p: Plan| {
            let shadow = p.format.is_none();
            let layout = g.d.create_pipeline_layout(&PipelineLayoutDescriptor {
                label: Some(p.name),
                bind_group_layouts: p.groups,
                push_constant_ranges: &[],
            });
            let targets = [p.format.map(|format| ColorTargetState {
                format,
                blend: p.blend,
                write_mask: ColorWrites::ALL,
            })];
            g.d.create_render_pipeline(&RenderPipelineDescriptor {
                label: Some(p.name),
                layout: Some(&layout),
                vertex: VertexState {
                    module: p.module,
                    entry_point: Some(p.stages[0]),
                    buffers: p.buffers,
                    compilation_options: Default::default(),
                },
                fragment: Some(FragmentState {
                    module: p.module,
                    entry_point: Some(p.stages[1]),
                    targets: if shadow { &[] } else { &targets },
                    compilation_options: Default::default(),
                }),
                primitive: PrimitiveState {
                    cull_mode: None,
                    ..Default::default()
                },
                depth_stencil: p.depth.map(|(write, compare)| DepthStencilState {
                    format: DEPTH,
                    depth_write_enabled: write,
                    depth_compare: compare,
                    stencil: Default::default(),
                    bias: if shadow {
                        DepthBiasState {
                            constant: 2,
                            slope_scale: 1.6,
                            clamp: 0.,
                        }
                    } else {
                        Default::default()
                    },
                }),
                multisample: MultisampleState {
                    count: p.samples,
                    ..Default::default()
                },
                multiview: None,
                cache: None,
            })
        };
        let meshes = [mesh::compact()];
        let drawn = [mesh::layout()];
        let blades = [turf::layout()];
        let shader = shaders::module(g, "Scene", shaders::SCENE);
        let nearer = CompareFunction::GreaterEqual;
        // Effects are drawn afresh every frame and skip the packing.
        let world = |name, fragment, blend: Option<BlendState>| {
            make(Plan {
                name,
                module: &shader,
                stages: ["world_vs", fragment],
                groups: &[scene, light],
                buffers: if blend.is_some() { &drawn } else { &meshes },
                format: Some(HDR),
                blend,
                samples: SAMPLES,
                depth: Some((blend.is_none(), nearer)),
            })
        };
        let add = BlendState {
            color: BlendComponent {
                src_factor: BlendFactor::SrcAlpha,
                dst_factor: BlendFactor::One,
                operation: BlendOperation::Add,
            },
            alpha: BlendComponent::OVER,
        };
        let multiply = BlendState {
            color: BlendComponent {
                src_factor: BlendFactor::Dst,
                dst_factor: BlendFactor::Zero,
                operation: BlendOperation::Add,
            },
            alpha: BlendComponent {
                src_factor: BlendFactor::Zero,
                dst_factor: BlendFactor::One,
                operation: BlendOperation::Add,
            },
        };
        let depth_shader = shaders::module(g, "Shadow map", shaders::DEPTH);
        let turf_shader = shaders::module(g, "Turf", shaders::TURF);
        let heavens = shaders::module(g, "Heavens", shaders::HEAVENS);
        let water = shaders::module(g, "Water", shaders::WATER);
        let finish = shaders::module(g, "Finish", shaders::FINISH);
        // Drawn over the solid scene, sample by sample.
        let over = |name, module, stages, blend, compare| {
            make(Plan {
                name,
                module,
                stages,
                groups: &[scene, light, &slots.screen],
                buffers: &[],
                format: Some(HDR),
                blend,
                samples: SAMPLES,
                depth: Some((false, compare)),
            })
        };
        let widen = BlendComponent {
            src_factor: BlendFactor::Constant,
            dst_factor: BlendFactor::OneMinusConstant,
            operation: BlendOperation::Add,
        };
        let screen = |module, entry, format, resolve: bool| {
            let groups = [scene, light, &slots.screen, &slots.samples];
            make(Plan {
                name: entry,
                module,
                stages: ["screen_vs", entry],
                groups: &groups[..if resolve { 4 } else { 3 }],
                buffers: &[],
                format: Some(format),
                // Each wider veil of light covers part of the sharper one.
                blend: (entry == "spread_fs").then_some(BlendState {
                    color: widen,
                    alpha: widen,
                }),
                samples: 1,
                depth: None,
            })
        };
        Self {
            depth: make(Plan {
                name: "Shadow map",
                module: &depth_shader,
                stages: ["depth_vs", "depth_fs"],
                groups: &[scene, slice],
                buffers: &meshes,
                format: None,
                blend: None,
                samples: 1,
                depth: Some((true, CompareFunction::LessEqual)),
            }),
            ground: world("Ground", "ground_fs", None),
            solid: world("Solid geometry", "object_fs", None),
            cutout: world("Leaves and cutaways", "cutout_fs", None),
            turf: make(Plan {
                name: "Turf",
                module: &turf_shader,
                stages: ["turf_vs", "turf_fs"],
                groups: &[scene, light],
                buffers: &blades,
                format: Some(HDR),
                blend: None,
                samples: SAMPLES,
                depth: Some((true, nearer)),
            }),
            contact: over(
                "Contact shadows",
                &finish,
                ["screen_vs", "contact_fs"],
                Some(multiply),
                CompareFunction::Always,
            ),
            // Reverse depth zero shades only unobstructed sky samples.
            sky: over("Sky", &heavens, ["screen_vs", "sky_fs"], None, nearer),
            water: over("Water", &water, ["water_vs", "water_fs"], None, nearer),
            overlay: world("Decals", "veil_fs", Some(BlendState::ALPHA_BLENDING)),
            glow: world("Light motes", "veil_fs", Some(add)),
            reach: screen(&finish, "reach_fs", REACH, true),
            thin: screen(&finish, "thin_fs", REACH, false),
            occlusion: ["occlusion_fs", "across_ao_fs", "down_ao_fs"]
                .map(|entry| screen(&finish, entry, CONTACT, false)),
            clouds: ["clouds_fs", "soften_fs"].map(|entry| screen(&heavens, entry, HDR, false)),
            shafts: ["shafts_fs", "across_fs", "down_fs"]
                .map(|entry| screen(&finish, entry, HDR, false)),
            gather: screen(&finish, "gather_fs", HDR, true),
            bright: screen(&finish, "bright_fs", HDR, false),
            halve: screen(&finish, "halve_fs", HDR, false),
            spread: screen(&finish, "spread_fs", HDR, false),
            develop: screen(&finish, "develop_fs", FORMAT, false),
            portrait: screen(&finish, "portrait_fs", FORMAT, false),
        }
    }
}

type Ranges = Vec<(usize, Range<u32>)>;
pub struct Renderer {
    pub library: Library,
    pub quality: usize,
    globals: Buffer,
    instances: Buffer,
    joints: Buffer,
    list: Vec<mesh::Instance>,
    masked: Vec<mesh::Instance>,
    solid: Ranges,
    cutout: Ranges,
    ground: Ranges,
    casters: [Ranges; SLICES],
    common: BindGroup,
    slices: BindGroup,
    light_layout: BindGroupLayout,
    compare: Sampler,
    shadows: Shadows,
    slots: Slots,
    pipes: Pipes,
    film: Option<Film>,
    portraits: Vec<Stage>,
    fx: Scratch,
    sparks: Scratch,
}
impl Renderer {
    pub fn new(g: &Gpu, assets: &Assets, rules: &crate::content::Rules) -> Result<Self> {
        let library = Library::load(g, assets, rules)?;
        let atlas = Atlas::load(g, assets)?;
        let noise = Noise::new(g);
        let compare = g.d.create_sampler(&SamplerDescriptor {
            compare: Some(CompareFunction::LessEqual),
            min_filter: FilterMode::Linear,
            mag_filter: FilterMode::Linear,
            ..Default::default()
        });
        let wrap = g.d.create_sampler(&SamplerDescriptor {
            address_mode_u: AddressMode::Repeat,
            address_mode_v: AddressMode::Repeat,
            address_mode_w: AddressMode::Repeat,
            min_filter: FilterMode::Linear,
            mag_filter: FilterMode::Linear,
            ..Default::default()
        });
        let globals = g.data_buffer(
            "Camera",
            BufferUsages::UNIFORM,
            std::mem::size_of::<Camera>() as u64,
        );
        let instances = g.data_buffer(
            "Instances",
            BufferUsages::STORAGE,
            (size_of::<mesh::Instance>() * CAPACITY) as u64,
        );
        let joints = g.data_buffer(
            "Joint palettes",
            BufferUsages::STORAGE,
            64 * 2 * crate::actors::pose::JOINTS as u64 * 512,
        );
        let soft = TextureSampleType::Float { filterable: true };
        let storage = buffer_ty(BufferBindingType::Storage { read_only: true }, false);
        let filter = BindingType::Sampler(SamplerBindingType::Filtering);
        let layout = |label, entries: &[BindingType]| {
            let entries: Vec<_> = (0..).zip(entries).map(|(i, &ty)| binding(i, ty)).collect();
            g.d.create_bind_group_layout(&BindGroupLayoutDescriptor {
                label: Some(label),
                entries: &entries,
            })
        };
        let scene_layout = layout(
            "Scene inputs",
            &[
                buffer_ty(BufferBindingType::Uniform, false),
                storage,
                storage,
                picture(TextureViewDimension::D2Array, soft),
                filter,
                picture(TextureViewDimension::D2Array, soft),
                picture(TextureViewDimension::D2, soft),
                picture(TextureViewDimension::D3, soft),
                filter,
                picture(TextureViewDimension::D2Array, soft),
                filter,
            ],
        );
        let light_layout = layout(
            "Shadows",
            &[
                picture(TextureViewDimension::D2Array, TextureSampleType::Depth),
                BindingType::Sampler(SamplerBindingType::Comparison),
            ],
        );
        let slice_layout = layout("Slice", &[buffer_ty(BufferBindingType::Uniform, true)]);
        let common = group(
            g,
            "Scene",
            &scene_layout,
            &[
                globals.as_entire_binding(),
                instances.as_entire_binding(),
                joints.as_entire_binding(),
                BindingResource::TextureView(&atlas.surfaces),
                BindingResource::Sampler(&atlas.sampler),
                BindingResource::TextureView(&atlas.relief),
                BindingResource::TextureView(&noise.grain),
                BindingResource::TextureView(&noise.vapour),
                BindingResource::Sampler(&wrap),
                BindingResource::TextureView(&atlas.sprays),
                BindingResource::Sampler(&atlas.clamped),
            ],
        );
        let mut numbers = [[0u32; 64]; SLICES];
        for (i, row) in numbers.iter_mut().enumerate() {
            row[0] = i as u32;
        }
        let numbers = g.buffer("Slices", BufferUsages::UNIFORM, cast_slice(&numbers));
        let slices = group(
            g,
            "Slice",
            &slice_layout,
            &[BindingResource::Buffer(BufferBinding {
                buffer: &numbers,
                offset: 0,
                size: BufferSize::new(16),
            })],
        );
        let slots = Slots::new(g);
        let pipes = Pipes::new(g, &scene_layout, &light_layout, &slice_layout, &slots);
        Ok(Self {
            library,
            quality: 0,
            globals,
            instances,
            joints,
            common,
            slices,
            shadows: Shadows::new(g, &light_layout, &compare, 1, 0),
            light_layout,
            compare,
            slots,
            pipes,
            film: None,
            portraits: vec![],
            fx: Scratch::new(g),
            sparks: Scratch::new(g),
            list: vec![],
            masked: vec![],
            solid: vec![],
            cutout: vec![],
            ground: vec![],
            casters: Default::default(),
        })
    }

    fn geometry(&self, pass: &mut RenderPass<'_>, ranges: &Ranges) {
        for (id, range) in ranges {
            let mesh = &self.library.meshes[*id];
            pass.set_vertex_buffer(0, mesh.vertices.slice(..));
            pass.set_index_buffer(mesh.indices.slice(..), mesh.format);
            pass.draw_indexed(0..mesh.n, 0, range.clone());
        }
    }
    // Sort the batch by pipeline, then once more for every shadow slice.
    fn sort(&mut self, b: &Batch, camera: &Camera) {
        for ranges in [&mut self.solid, &mut self.cutout, &mut self.ground] {
            ranges.clear();
        }
        self.list.clear();
        self.list.push(mesh::Instance::at(glam::Mat4::IDENTITY));
        let studio = camera.params[2] > 0.5;
        let sight = Frustum::new(camera.vp);
        let eye = camera.eye.truncate();
        for &id in &b.used {
            let mesh = &self.library.meshes[id];
            let first = self.list.len() as u32;
            for inst in &b.groups[id] {
                let placed = mesh.bounds.placed(inst);
                if !studio && !sight.sees(placed) {
                    continue;
                }
                // Only what stands between the eye and the hero can open up.
                let open = inst.info[2] != 0. && placed.gap(eye) < camera.forward.w + 0.5;
                if mesh.class == Class::Solid && open {
                    self.masked.push(*inst)
                } else {
                    self.list.push(*inst)
                }
            }
            let middle = self.list.len() as u32;
            self.list.append(&mut self.masked);
            let end = self.list.len() as u32;
            if middle > first {
                match mesh.class {
                    Class::Ground => &mut self.ground,
                    Class::Solid => &mut self.solid,
                    Class::Foliage => &mut self.cutout,
                }
                .push((id, first..middle));
            }
            if end > middle {
                self.cutout.push((id, middle..end));
            }
        }
        for (k, ranges) in self.casters.iter_mut().enumerate() {
            ranges.clear();
            let Some(&slice) = camera.slices().get(k) else {
                continue;
            };
            let light = Frustum::new(slice);
            let least = camera.texels[k] * 1.6;
            for &id in &b.used {
                let mesh = &self.library.meshes[id];
                if mesh.aloft {
                    continue;
                }
                let first = self.list.len() as u32;
                self.list.extend(b.groups[id].iter().filter(|inst| {
                    let placed = mesh.bounds.placed(inst);
                    placed.reach() > least && light.sees(placed)
                }));
                let end = self.list.len() as u32;
                if end > first {
                    ranges.push((id, first..end));
                }
            }
        }
        if self.list.len() > CAPACITY {
            // Never write past the buffer. The last to go are far shadows.
            for ranges in self
                .casters
                .iter_mut()
                .chain([&mut self.cutout, &mut self.solid])
            {
                ranges.retain(|(_, r)| r.end as usize <= CAPACITY);
            }
            self.list.truncate(CAPACITY);
        }
    }
    pub fn render(
        &mut self,
        g: &Gpu,
        b: &Batch,
        target: &Target,
        camera: Camera,
        turf: Option<&Turf>,
    ) {
        let studio = camera.params[2] > 0.5;
        let detail = &DETAIL[self.quality];
        self.sort(b, &camera);
        g.q.write_buffer(&self.globals, 0, bytes_of(&camera));
        g.q.write_buffer(&self.joints, 0, cast_slice(&b.bones));
        g.q.write_buffer(&self.instances, 0, cast_slice(&self.list));
        self.fx.upload(g, &b.dynamic);
        self.sparks.upload(g, &b.glow);
        let size = target.size();
        if studio {
            if !self.portraits.iter().any(|s| s.size == size) {
                self.portraits.push(Stage::new(g, &self.slots, size));
            }
        } else {
            let count = detail.slices.len();
            if self.shadows.layers.len() != count || self.shadows.size != detail.shadow_size {
                self.shadows = Shadows::new(
                    g,
                    &self.light_layout,
                    &self.compare,
                    detail.shadow_size,
                    count as u32,
                );
            }
            if self
                .film
                .as_ref()
                .is_none_or(|f| f.stage.size != size || f.quality != self.quality)
            {
                self.film = None;
                self.film = Some(Film::new(g, &self.slots, size, self.quality, detail));
            }
        }
        let mut encoder = g.encoder();
        if !studio {
            for (k, view) in self.shadows.layers.iter().enumerate() {
                let mut pass = encoder.begin_render_pass(&RenderPassDescriptor {
                    label: Some("Shadow pass"),
                    color_attachments: &[],
                    depth_stencil_attachment: Some(RenderPassDepthStencilAttachment {
                        view,
                        depth_ops: Some(Operations {
                            load: LoadOp::Clear(1.),
                            store: StoreOp::Store,
                        }),
                        stencil_ops: None,
                    }),
                    ..Default::default()
                });
                pass.set_pipeline(&self.pipes.depth);
                pass.set_bind_group(0, &self.common, &[]);
                pass.set_bind_group(1, &self.slices, &[k as u32 * 256]);
                self.geometry(&mut pass, &self.casters[k]);
            }
        }
        let film = self.film.as_ref().filter(|_| !studio);
        let stage = match film {
            Some(film) => &film.stage,
            None => self.portraits.iter().find(|s| s.size == size).unwrap(),
        };
        {
            let mut pass = encoder.begin_render_pass(&RenderPassDescriptor {
                label: Some("Solid pass"),
                color_attachments: &[Some(RenderPassColorAttachment {
                    view: &stage.color,
                    resolve_target: Some(&stage.opaque),
                    depth_slice: None,
                    ops: Operations {
                        load: LoadOp::Clear(Color::TRANSPARENT),
                        store: if studio {
                            StoreOp::Discard
                        } else {
                            StoreOp::Store
                        },
                    },
                })],
                depth_stencil_attachment: Some(RenderPassDepthStencilAttachment {
                    view: &stage.depth,
                    depth_ops: Some(Operations {
                        load: LoadOp::Clear(0.),
                        store: if studio {
                            StoreOp::Discard
                        } else {
                            StoreOp::Store
                        },
                    }),
                    stencil_ops: None,
                }),
                ..Default::default()
            });
            pass.set_bind_group(0, &self.common, &[]);
            pass.set_bind_group(1, &self.shadows.bind, &[]);
            pass.set_pipeline(&self.pipes.solid);
            self.geometry(&mut pass, &self.solid);
            pass.set_pipeline(&self.pipes.cutout);
            self.geometry(&mut pass, &self.cutout);
            pass.set_pipeline(&self.pipes.ground);
            self.geometry(&mut pass, &self.ground);
            if let Some(turf) = turf.filter(|t| !t.is_empty()) {
                pass.set_pipeline(&self.pipes.turf);
                turf.draw(&mut pass);
            }
            if studio {
                self.effects(&mut pass);
            }
        }
        let Some(film) = film else {
            let p = &self.pipes.portrait;
            self.screen(&mut encoder, &target.image, p, &stage.portrait, None);
            g.q.submit([encoder.finish()]);
            return;
        };
        let p = &self.pipes;
        let samples = Some(&stage.samples);
        let none = &self.slots.none;
        self.screen(&mut encoder, &film.reach, &p.reach, none, samples);
        self.step(&mut encoder, &film.thin, &p.thin);
        let buried = camera.buried();
        for (steps, pipes) in [(&film.contact, &p.occlusion), (&film.shafts, &p.shafts)] {
            for (step, pipe) in steps.iter().flatten().zip(pipes) {
                self.step(&mut encoder, step, pipe);
            }
        }
        for (step, pipe) in film.clouds.iter().zip(&p.clouds).filter(|_| !buried) {
            self.step(&mut encoder, step, pipe);
        }
        {
            let mut pass = encoder.begin_render_pass(&RenderPassDescriptor {
                label: Some("Sky, water and effects"),
                color_attachments: &[Some(RenderPassColorAttachment {
                    view: &stage.color,
                    resolve_target: None,
                    depth_slice: None,
                    ops: Operations {
                        load: LoadOp::Load,
                        store: StoreOp::Store,
                    },
                })],
                depth_stencil_attachment: Some(RenderPassDepthStencilAttachment {
                    view: &stage.depth,
                    depth_ops: None,
                    stencil_ops: None,
                }),
                ..Default::default()
            });
            pass.set_bind_group(0, &self.common, &[]);
            pass.set_bind_group(1, &self.shadows.bind, &[]);
            if film.contact.is_some() {
                pass.set_pipeline(&p.contact);
                pass.set_bind_group(2, &film.veil, &[]);
                pass.draw(0..3, 0..1);
            }
            if !buried {
                pass.set_pipeline(&p.sky);
                pass.set_bind_group(2, &film.sky, &[]);
                pass.draw(0..3, 0..1);
                pass.set_pipeline(&p.water);
                pass.set_bind_group(2, &film.water, &[]);
                pass.draw(0..6, 0..1);
            }
            self.effects(&mut pass);
        }
        let lit = &film.lit;
        self.screen(&mut encoder, &lit.image, &p.gather, &lit.inputs, samples);
        for (i, step) in film.shrink.iter().enumerate() {
            let pipe = if i == 0 { &p.bright } else { &p.halve };
            self.step(&mut encoder, step, pipe);
        }
        for step in &film.spread {
            self.step(&mut encoder, step, &p.spread);
        }
        self.screen(&mut encoder, &target.image, &p.develop, &film.develop, None);
        g.q.submit([encoder.finish()]);
    }
    fn step(&self, encoder: &mut CommandEncoder, step: &Step, pipe: &RenderPipeline) {
        self.screen(encoder, &step.image, pipe, &step.inputs, None)
    }
    fn screen(
        &self,
        encoder: &mut CommandEncoder,
        image: &TextureView,
        pipe: &RenderPipeline,
        inputs: &BindGroup,
        samples: Option<&BindGroup>,
    ) {
        let blend = std::ptr::eq(pipe, &self.pipes.spread);
        let mut pass = encoder.begin_render_pass(&RenderPassDescriptor {
            label: Some("Screen pass"),
            color_attachments: &[Some(RenderPassColorAttachment {
                view: image,
                resolve_target: None,
                depth_slice: None,
                ops: Operations {
                    load: if blend {
                        LoadOp::Load
                    } else {
                        LoadOp::Clear(Color::TRANSPARENT)
                    },
                    store: StoreOp::Store,
                },
            })],
            ..Default::default()
        });
        pass.set_pipeline(pipe);
        pass.set_blend_constant(Color {
            r: 0.62,
            g: 0.62,
            b: 0.62,
            a: 0.62,
        });
        pass.set_bind_group(0, &self.common, &[]);
        pass.set_bind_group(1, &self.shadows.bind, &[]);
        pass.set_bind_group(2, inputs, &[]);
        if let Some(samples) = samples {
            pass.set_bind_group(3, samples, &[]);
        }
        pass.draw(0..3, 0..1);
    }
    fn effects(&self, pass: &mut RenderPass<'_>) {
        pass.set_pipeline(&self.pipes.overlay);
        self.fx.draw(pass);
        pass.set_pipeline(&self.pipes.glow);
        self.sparks.draw(pass);
    }
}
