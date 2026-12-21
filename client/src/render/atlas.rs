use super::gpu::{FORMAT, Gpu, extent};
use crate::assets::Assets;
use anyhow::Result;
use image::imageops::{FilterType, crop_imm, resize};
use wgpu::*;

pub struct Atlas {
    pub view: TextureView,
    pub sampler: Sampler,
}
impl Atlas {
    pub fn load(g: &Gpu, assets: &Assets) -> Result<Self> {
        const SIZE: u32 = 384;
        let texture = g.d.create_texture(&TextureDescriptor {
            label: Some("Paint and foliage"),
            size: Extent3d {
                width: SIZE,
                height: SIZE,
                depth_or_array_layers: 20,
            },
            format: FORMAT,
            dimension: TextureDimension::D2,
            mip_level_count: 9,
            sample_count: 1,
            usage: TextureUsages::TEXTURE_BINDING | TextureUsages::COPY_DST,
            view_formats: &[],
        });
        for (name, n, first) in [("tiles", 4, 0), ("leaves", 2, 16)] {
            let img = assets.image(&format!("textures/{name}.png"))?;
            let (w, h) = (img.width() / n, img.height() / n);
            for i in 0..n * n {
                let tile =
                    crop_imm(&img, (i % n) * w + 2, (i / n) * h + 2, w - 4, h - 4).to_image();
                let mut tile = resize(&tile, SIZE, SIZE, FilterType::Triangle);
                for mip_level in 0..9 {
                    let size = SIZE >> mip_level;
                    if mip_level > 0 {
                        tile = resize(&tile, size, size, FilterType::Triangle)
                    }
                    g.q.write_texture(
                        TexelCopyTextureInfo {
                            texture: &texture,
                            mip_level,
                            origin: Origin3d {
                                x: 0,
                                y: 0,
                                z: first + i,
                            },
                            aspect: TextureAspect::All,
                        },
                        &tile,
                        TexelCopyBufferLayout {
                            offset: 0,
                            bytes_per_row: Some(4 * size),
                            rows_per_image: None,
                        },
                        extent(size, size),
                    );
                }
            }
        }
        let sampler = g.d.create_sampler(&SamplerDescriptor {
            label: Some("Paint"),
            address_mode_u: AddressMode::MirrorRepeat,
            address_mode_v: AddressMode::MirrorRepeat,
            mag_filter: FilterMode::Linear,
            min_filter: FilterMode::Linear,
            mipmap_filter: FilterMode::Linear,
            anisotropy_clamp: 4,
            ..Default::default()
        });
        let view = texture.create_view(&TextureViewDescriptor {
            dimension: Some(TextureViewDimension::D2Array),
            ..Default::default()
        });
        Ok(Self { view, sampler })
    }
}
