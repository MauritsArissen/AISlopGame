//! Draw native egui meshes over the 3D view, including live offscreen portraits.
use super::{
    gpu::{FORMAT, Gpu, extent, view},
    pipeline::group,
};
use egui::{
    FullOutput, TextureId,
    epaint::{ClippedPrimitive, Primitive, Vertex},
};
use std::collections::HashMap;
use wgpu::*;

/// The same picture at half the size, so a large painting stays smooth on a
/// small key.
fn halved(from: &[egui::Color32], w: usize, h: usize) -> Vec<egui::Color32> {
    let (cols, rows) = ((w / 2).max(1), (h / 2).max(1));
    let mut half = Vec::with_capacity(cols * rows);
    for y in 0..rows {
        let above = &from[(y * 2).min(h - 1) * w..][..w];
        let below = &from[(y * 2 + 1).min(h - 1) * w..][..w];
        for x in 0..cols {
            let (a, b) = ((x * 2).min(w - 1), (x * 2 + 1).min(w - 1));
            let four = [above[a], above[b], below[a], below[b]].map(|c| c.to_array());
            let [r, g, b, a] = std::array::from_fn(|i| {
                (four.iter().map(|c| u16::from(c[i])).sum::<u16>().div_ceil(4)) as u8
            });
            half.push(egui::Color32::from_rgba_premultiplied(r, g, b, a));
        }
    }
    half
}
/// Tiles of one sheet lie side by side. Below this many halvings they would
/// run into each other.
const HALVINGS: u32 = 4;

struct Picture {
    bind: BindGroup,
    owned: Option<Texture>,
}
pub struct Painter {
    pipeline: RenderPipeline,
    screen: BindGroup,
    uniform: Buffer,
    layout: BindGroupLayout,
    sampler: Sampler,
    textures: HashMap<TextureId, Picture>,
    verts: Buffer,
    idx: Buffer,
    vertices: Vec<Vertex>,
    indices: Vec<u32>,
}
impl Painter {
    pub fn new(g: &Gpu, format: TextureFormat) -> Self {
        let layout = g.d.create_bind_group_layout(&BindGroupLayoutDescriptor {
            label: Some("Interface textures"),
            entries: &[
                BindGroupLayoutEntry {
                    binding: 0,
                    visibility: ShaderStages::FRAGMENT,
                    ty: BindingType::Texture {
                        sample_type: TextureSampleType::Float { filterable: true },
                        multisampled: false,
                        view_dimension: TextureViewDimension::D2,
                    },
                    count: None,
                },
                BindGroupLayoutEntry {
                    binding: 1,
                    visibility: ShaderStages::FRAGMENT,
                    ty: BindingType::Sampler(SamplerBindingType::Filtering),
                    count: None,
                },
            ],
        });
        let metrics = g.d.create_bind_group_layout(&BindGroupLayoutDescriptor {
            label: Some("Interface geometry"),
            entries: &[BindGroupLayoutEntry {
                binding: 0,
                visibility: ShaderStages::VERTEX,
                ty: BindingType::Buffer {
                    ty: BufferBindingType::Uniform,
                    has_dynamic_offset: false,
                    min_binding_size: None,
                },
                count: None,
            }],
        });
        let uniform = g.data_buffer("Screen", BufferUsages::UNIFORM, 16);
        let screen = group(
            g,
            "Interface size",
            &metrics,
            &[uniform.as_entire_binding()],
        );
        let sampler = g.d.create_sampler(&SamplerDescriptor {
            min_filter: FilterMode::Linear,
            mag_filter: FilterMode::Linear,
            mipmap_filter: FilterMode::Linear,
            ..Default::default()
        });
        let pl = g.d.create_pipeline_layout(&PipelineLayoutDescriptor {
            label: Some("Interface"),
            bind_group_layouts: &[&metrics, &layout],
            push_constant_ranges: &[],
        });
        let shader = g.d.create_shader_module(include_wgsl!("gui.wgsl"));
        let pipeline = g.d.create_render_pipeline(&RenderPipelineDescriptor {
            label: Some("Interface compositor"),
            layout: Some(&pl),
            vertex: VertexState {
                module: &shader,
                entry_point: Some("vertex"),
                compilation_options: Default::default(),
                buffers: &[VertexBufferLayout {
                    array_stride: std::mem::size_of::<Vertex>() as u64,
                    step_mode: VertexStepMode::Vertex,
                    attributes: &vertex_attr_array![0=>Float32x2,1=>Float32x2,2=>Unorm8x4],
                }],
            },
            fragment: Some(FragmentState {
                module: &shader,
                entry_point: Some("paint"),
                targets: &[Some(ColorTargetState {
                    format,
                    blend: Some(BlendState::PREMULTIPLIED_ALPHA_BLENDING),
                    write_mask: ColorWrites::ALL,
                })],
                compilation_options: Default::default(),
            }),
            primitive: Default::default(),
            depth_stencil: None,
            multisample: Default::default(),
            multiview: None,
            cache: None,
        });
        Self {
            pipeline,
            screen,
            uniform,
            layout,
            sampler,
            textures: HashMap::new(),
            verts: g.data_buffer("Interface", BufferUsages::VERTEX, 1024 * 1024),
            idx: g.data_buffer("Interface indices", BufferUsages::INDEX, 512 * 1024),
            vertices: Vec::new(),
            indices: Vec::new(),
        }
    }
    fn bind(&self, g: &Gpu, image: &TextureView) -> BindGroup {
        group(
            g,
            "Picture",
            &self.layout,
            &[
                BindingResource::TextureView(image),
                BindingResource::Sampler(&self.sampler),
            ],
        )
    }
    pub fn register(&mut self, g: &Gpu, id: u64, image: &TextureView) {
        self.textures.insert(
            TextureId::User(id),
            Picture {
                bind: self.bind(g, image),
                owned: None,
            },
        );
    }
    pub fn finish(
        &mut self,
        g: &Gpu,
        context: &egui::Context,
        out: FullOutput,
        w: u32,
        h: u32,
        dst: &TextureView,
    ) {
        for (id, delta) in out.textures_delta.set {
            let egui::ImageData::Color(data) = delta.image;
            let size = extent(data.width() as u32, data.height() as u32);
            // The font grows piece by piece and is drawn at its own size.
            let painting = delta.pos.is_none() && id != TextureId::default();
            let levels = if painting {
                1 + (size.width.min(size.height) / 32)
                    .checked_ilog2()
                    .map_or(0, |n| (n + 1).min(HALVINGS))
            } else {
                1
            };
            if delta.pos.is_none() {
                let texture = g.d.create_texture(&TextureDescriptor {
                    label: Some("Icons or font"),
                    size,
                    format: FORMAT,
                    mip_level_count: levels,
                    sample_count: 1,
                    dimension: TextureDimension::D2,
                    usage: TextureUsages::TEXTURE_BINDING | TextureUsages::COPY_DST,
                    view_formats: &[],
                });
                let bind = self.bind(g, &view(&texture));
                self.textures.insert(
                    id,
                    Picture {
                        bind,
                        owned: Some(texture),
                    },
                );
            }
            let Some(texture) = self.textures.get(&id).and_then(|b| b.owned.as_ref()) else {
                continue;
            };
            let [x, y] = delta.pos.unwrap_or_default();
            let origin = Origin3d {
                x: x as u32,
                y: y as u32,
                z: 0,
            };
            let write = |level: u32, pixels: &[egui::Color32], w: u32, h: u32| {
                g.q.write_texture(
                    TexelCopyTextureInfo {
                        origin,
                        mip_level: level,
                        ..texture.as_image_copy()
                    },
                    bytemuck::cast_slice(pixels),
                    TexelCopyBufferLayout {
                        offset: 0,
                        bytes_per_row: Some(w * 4),
                        rows_per_image: None,
                    },
                    extent(w, h),
                );
            };
            write(0, &data.pixels, size.width, size.height);
            let (mut w, mut h) = (data.width(), data.height());
            let mut smaller = Vec::new();
            for level in 1..levels {
                smaller = halved(if level == 1 { &data.pixels } else { &smaller }, w, h);
                (w, h) = ((w / 2).max(1), (h / 2).max(1));
                write(level, &smaller, w as u32, h as u32);
            }
        }
        let scale = out.pixels_per_point;
        let meshes = context.tessellate(out.shapes, scale);
        let mut draws = Vec::with_capacity(meshes.len());
        self.vertices.clear();
        self.indices.clear();
        for ClippedPrimitive {
            clip_rect: r,
            primitive,
        } in meshes
        {
            let Primitive::Mesh(m) = primitive else {
                continue;
            };
            if m.indices.is_empty() {
                continue;
            }
            let x = ((r.min.x * scale).round() as u32).min(w);
            let y = ((r.min.y * scale).round() as u32).min(h);
            let right = ((r.max.x * scale).round() as u32).min(w);
            let bottom = ((r.max.y * scale).round() as u32).min(h);
            if x >= right || y >= bottom {
                continue;
            }
            let start = self.indices.len() as u32;
            let base = self.vertices.len() as i32;
            self.vertices.extend(m.vertices);
            self.indices.extend(m.indices);
            draws.push((
                x,
                y,
                right - x,
                bottom - y,
                m.texture_id,
                start..self.indices.len() as u32,
                base,
            ));
        }
        let size = [scale / w as f32, scale / h as f32, 0., 0.];
        g.q.write_buffer(&self.uniform, 0, bytemuck::cast_slice(&size));
        for (buf, src, usage) in [
            (
                &mut self.verts,
                bytemuck::cast_slice(&self.vertices),
                BufferUsages::VERTEX,
            ),
            (
                &mut self.idx,
                bytemuck::cast_slice(&self.indices),
                BufferUsages::INDEX,
            ),
        ] {
            if src.is_empty() {
                continue;
            }
            if buf.size() < (src.len() as u64) {
                *buf = g.data_buffer(
                    "Interface buffer",
                    usage,
                    src.len().next_power_of_two() as u64,
                )
            }
            g.q.write_buffer(buf, 0, src);
        }
        let mut encoder = g.encoder();
        {
            let mut pass = encoder.begin_render_pass(&RenderPassDescriptor {
                label: Some("Interface"),
                color_attachments: &[Some(RenderPassColorAttachment {
                    view: dst,
                    depth_slice: None,
                    resolve_target: None,
                    ops: Operations {
                        load: LoadOp::Clear(Color::BLACK),
                        store: StoreOp::Store,
                    },
                })],
                ..Default::default()
            });
            pass.set_pipeline(&self.pipeline);
            pass.set_bind_group(0, &self.screen, &[]);
            pass.set_vertex_buffer(0, self.verts.slice(..));
            pass.set_index_buffer(self.idx.slice(..), IndexFormat::Uint32);
            for (x, y, w, h, id, range, base) in draws {
                let Some(img) = self.textures.get(&id) else {
                    continue;
                };
                pass.set_scissor_rect(x, y, w, h);
                pass.set_bind_group(1, &img.bind, &[]);
                pass.draw_indexed(range, base, 0..1)
            }
        }
        g.q.submit([encoder.finish()]);
        for id in out.textures_delta.free {
            self.textures.remove(&id);
        }
    }
}
