//! Soft fields behind the clouds, gusts, light nets and foam. The graphics
//! card fills both volumes once at launch.
use super::{gpu::Gpu, shaders};
use wgpu::*;

pub struct Noise {
    pub grain: TextureView,
    pub vapour: TextureView,
}
impl Noise {
    pub fn new(g: &Gpu) -> Self {
        let field = |label, n: u32, dimension| {
            let deep = dimension == TextureDimension::D3;
            g.d.create_texture(&TextureDescriptor {
                label: Some(label),
                size: Extent3d {
                    width: n,
                    height: n,
                    depth_or_array_layers: if deep { n } else { 1 },
                },
                mip_level_count: 1,
                sample_count: 1,
                dimension,
                format: TextureFormat::Rgba8Unorm,
                usage: TextureUsages::STORAGE_BINDING | TextureUsages::TEXTURE_BINDING,
                view_formats: &[],
            })
            .create_view(&Default::default())
        };
        let grain = field("Grain", 256, TextureDimension::D2);
        let vapour = field("Vapour", 64, TextureDimension::D3);
        let shader = shaders::module(g, "Noise", shaders::NOISE);
        let mut encoder = g.encoder();
        for (entry, slot, view, n) in [
            ("flat_noise", 0, &grain, [32, 32, 1]),
            ("deep_noise", 1, &vapour, [16, 16, 16]),
        ] {
            let pipeline = g.d.create_compute_pipeline(&ComputePipelineDescriptor {
                label: Some(entry),
                layout: None,
                module: &shader,
                entry_point: Some(entry),
                compilation_options: Default::default(),
                cache: None,
            });
            let bind = g.d.create_bind_group(&BindGroupDescriptor {
                label: Some(entry),
                layout: &pipeline.get_bind_group_layout(0),
                entries: &[BindGroupEntry {
                    binding: slot,
                    resource: BindingResource::TextureView(view),
                }],
            });
            let mut pass = encoder.begin_compute_pass(&Default::default());
            pass.set_pipeline(&pipeline);
            pass.set_bind_group(0, &bind, &[]);
            pass.dispatch_workgroups(n[0], n[1], n[2]);
        }
        g.q.submit([encoder.finish()]);
        Self { grain, vapour }
    }
}
