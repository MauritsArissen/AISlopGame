//! Every buffer between the first triangle and the finished picture. Light
//! stays linear and unclamped until the last pass develops it.
use super::{
    camera::Detail,
    gpu::{DEPTH, Gpu, view},
    pipeline::group,
};
use wgpu::*;

pub const HDR: TextureFormat = TextureFormat::Rgba16Float;
pub const REACH: TextureFormat = TextureFormat::R32Float;
pub const CONTACT: TextureFormat = TextureFormat::Rg16Float;
pub const SAMPLES: u32 = 4;

/// Layouts and stand-ins shared by the inputs of all screen passes.
pub struct Slots {
    pub screen: BindGroupLayout,
    pub samples: BindGroupLayout,
    sampler: Sampler,
    blank: TextureView,
    far: TextureView,
    pub none: BindGroup,
}
impl Slots {
    pub fn new(g: &Gpu) -> Self {
        let texture = |binding, filterable, depth: bool, multisampled| BindGroupLayoutEntry {
            binding,
            visibility: ShaderStages::FRAGMENT,
            ty: BindingType::Texture {
                sample_type: if depth {
                    TextureSampleType::Depth
                } else {
                    TextureSampleType::Float { filterable }
                },
                view_dimension: TextureViewDimension::D2,
                multisampled,
            },
            count: None,
        };
        let screen = g.d.create_bind_group_layout(&BindGroupLayoutDescriptor {
            label: Some("Screen inputs"),
            entries: &[
                texture(0, true, false, false),
                texture(1, false, false, false),
                texture(2, true, false, false),
                BindGroupLayoutEntry {
                    binding: 3,
                    visibility: ShaderStages::FRAGMENT,
                    ty: BindingType::Sampler(SamplerBindingType::Filtering),
                    count: None,
                },
            ],
        });
        let samples = g.d.create_bind_group_layout(&BindGroupLayoutDescriptor {
            label: Some("Samples"),
            entries: &[
                texture(0, false, true, true),
                texture(1, false, false, true),
            ],
        });
        let sampler = g.d.create_sampler(&SamplerDescriptor {
            label: Some("Screen"),
            min_filter: FilterMode::Linear,
            mag_filter: FilterMode::Linear,
            ..Default::default()
        });
        let blank = view(&g.target("Nothing", 1, 1, HDR, 1));
        let far = view(&g.target("Nowhere", 1, 1, REACH, 1));
        let none = bind(g, &screen, &sampler, &blank, &far, &blank);
        Self {
            screen,
            samples,
            sampler,
            blank,
            far,
            none,
        }
    }
    fn of(
        &self,
        g: &Gpu,
        first: Option<&TextureView>,
        reach: Option<&TextureView>,
        second: Option<&TextureView>,
    ) -> BindGroup {
        bind(
            g,
            &self.screen,
            &self.sampler,
            first.unwrap_or(&self.blank),
            reach.unwrap_or(&self.far),
            second.unwrap_or(&self.blank),
        )
    }
}
fn bind(
    g: &Gpu,
    layout: &BindGroupLayout,
    sampler: &Sampler,
    first: &TextureView,
    reach: &TextureView,
    second: &TextureView,
) -> BindGroup {
    group(
        g,
        "Screen inputs",
        layout,
        &[
            BindingResource::TextureView(first),
            BindingResource::TextureView(reach),
            BindingResource::TextureView(second),
            BindingResource::Sampler(sampler),
        ],
    )
}

/// One output with the inputs of the pass that writes it.
pub struct Step {
    pub image: TextureView,
    pub inputs: BindGroup,
}
/// The solid scene. A portrait needs nothing else.
pub struct Stage {
    pub size: [u32; 2],
    pub color: TextureView,
    pub depth: TextureView,
    pub opaque: TextureView,
    pub samples: BindGroup,
    pub portrait: BindGroup,
}
impl Stage {
    pub fn new(g: &Gpu, slots: &Slots, [w, h]: [u32; 2]) -> Self {
        let color = view(&g.target("Light samples", w, h, HDR, SAMPLES));
        let depth = view(&g.target("Depth samples", w, h, DEPTH, SAMPLES));
        let opaque = view(&g.target("Solid scene", w, h, HDR, 1));
        let samples = group(
            g,
            "Samples",
            &slots.samples,
            &[
                BindingResource::TextureView(&depth),
                BindingResource::TextureView(&color),
            ],
        );
        Self {
            size: [w, h],
            portrait: slots.of(g, Some(&opaque), None, None),
            color,
            depth,
            opaque,
            samples,
        }
    }
}
/// Everything that turns the solid scene into weather, water and film.
pub struct Film {
    pub stage: Stage,
    pub quality: usize,
    pub reach: TextureView,
    /// Distance at half the resolution, for the soft passes.
    pub thin: Step,
    /// Raw, then blurred across, then blurred down.
    pub contact: Option<[Step; 3]>,
    /// Marched, then softened.
    pub clouds: [Step; 2],
    pub shafts: Option<[Step; 3]>,
    pub veil: BindGroup,
    pub sky: BindGroup,
    pub water: BindGroup,
    pub lit: Step,
    pub shrink: Vec<Step>,
    pub spread: Vec<Step>,
    pub develop: BindGroup,
}
impl Film {
    pub fn new(g: &Gpu, slots: &Slots, size: [u32; 2], quality: usize, d: &Detail) -> Self {
        let stage = Stage::new(g, slots, size);
        let part = |label, format, k: u32| {
            let [w, h] = size.map(|n| n.div_ceil(k));
            view(&g.target(label, w, h, format, 1))
        };
        let reach = part("Distance", REACH, 1);
        let thin = Step {
            image: part("Half distance", REACH, 2),
            inputs: slots.of(g, None, Some(&reach), None),
        };
        let blurred = |label, format| {
            let [a, b, c] = [(); 3].map(|_| part(label, format, 2));
            let raw = slots.of(g, None, Some(&thin.image), None);
            let across = slots.of(g, Some(&a), None, None);
            let down = slots.of(g, Some(&b), None, None);
            [(a, raw), (b, across), (c, down)].map(|(image, inputs)| Step { image, inputs })
        };
        let contact = d.contact.then(|| blurred("Contact shadows", CONTACT));
        let shafts = (d.beam_steps > 0).then(|| blurred("Sunbeams", HDR));
        let [march, soft] = [(); 2].map(|_| part("Clouds", HDR, d.cloud_scale));
        let clouds = [
            Step {
                inputs: slots.of(g, None, Some(&thin.image), None),
                image: march.clone(),
            },
            Step {
                inputs: slots.of(g, Some(&march), None, None),
                image: soft,
            },
        ];
        let veil = slots.of(
            g,
            Some(&stage.opaque),
            Some(&reach),
            contact.as_ref().map(|c| &c[2].image),
        );
        let sky = slots.of(g, None, Some(&reach), Some(&clouds[1].image));
        let water = slots.of(g, Some(&stage.opaque), Some(&reach), None);
        let lit = Step {
            image: part("Light", HDR, 1),
            inputs: slots.of(g, None, Some(&reach), shafts.as_ref().map(|s| &s[2].image)),
        };
        let mut shrink: Vec<Step> = Vec::new();
        for i in 1..=6 {
            let from = shrink.last().map_or(&lit.image, |s: &Step| &s.image);
            let inputs = slots.of(g, Some(from), None, None);
            shrink.push(Step {
                image: part("Glare", HDR, 1 << i),
                inputs,
            });
        }
        // The first widening writes back into the fifth level, and so on.
        let spread = (0..5)
            .rev()
            .map(|i| Step {
                image: shrink[i].image.clone(),
                inputs: slots.of(g, Some(&shrink[i + 1].image), None, None),
            })
            .collect();
        let develop = slots.of(g, Some(&lit.image), None, Some(&shrink[0].image));
        Self {
            stage,
            quality,
            reach,
            thin,
            contact,
            clouds,
            shafts,
            veil,
            sky,
            water,
            lit,
            shrink,
            spread,
            develop,
        }
    }
}
