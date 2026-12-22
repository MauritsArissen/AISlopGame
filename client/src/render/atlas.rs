//! The painted surfaces of the world. Each brushstroke also gets a slope,
//! so low sun picks out cobbles, planks and bark from the same picture.
use super::gpu::{FORMAT, Gpu, extent};
use crate::assets::Assets;
use anyhow::Result;
use image::{
    RgbaImage,
    imageops::{FilterType, crop_imm, resize},
};
use wgpu::*;

const SIZE: u32 = 384;
const MIPS: u32 = 9;
const TILES: u32 = 16;

pub struct Atlas {
    pub view: TextureView,
    pub relief: TextureView,
    pub sampler: Sampler,
}

/// Slope, height and crevices of a tile, read from its light and dark paint.
fn relief(tile: &RgbaImage) -> RgbaImage {
    let n = SIZE as usize;
    let mut value: Vec<f32> = tile
        .pixels()
        .map(|p| (0.3 * p[0] as f32 + 0.56 * p[1] as f32 + 0.14 * p[2] as f32) / 255.)
        .collect();
    // Tiles repeat mirrored, so the blur reflects at every border as well.
    let mirror = |i: i32| {
        let m = n as i32;
        (if i < 0 {
            -1 - i
        } else if i >= m {
            2 * m - 1 - i
        } else {
            i
        }) as usize
    };
    let blur = |src: &[f32], r: i32| {
        let mut across = vec![0.; n * n];
        let mut out = vec![0.; n * n];
        let k = 1. / (2 * r + 1) as f32;
        for y in 0..n {
            let mut sum: f32 = (-r..=r).map(|i| src[y * n + mirror(i)]).sum();
            for x in 0..n {
                across[y * n + x] = sum * k;
                let x = x as i32;
                sum += src[y * n + mirror(x + r + 1)] - src[y * n + mirror(x - r)];
            }
        }
        for x in 0..n {
            let mut sum: f32 = (-r..=r).map(|i| across[mirror(i) * n + x]).sum();
            for y in 0..n {
                out[y * n + x] = sum * k;
                let y = y as i32;
                sum += across[mirror(y + r + 1) * n + x] - across[mirror(y - r) * n + x];
            }
        }
        out
    };
    // Large washes of colour are paint, not shape. Keep what lies between
    // the bristles and about a hand's width.
    let wash = blur(&blur(&value, 24), 24);
    for (v, w) in value.iter_mut().zip(&wash) {
        *v -= w;
    }
    let spread = (value.iter().map(|v| v * v).sum::<f32>() / value.len() as f32).sqrt();
    let scale = 0.19 / spread.max(0.012);
    for v in &mut value {
        *v = (*v * scale).clamp(-0.6, 0.6);
    }
    let fine = blur(&value, 1);
    let form = blur(&fine, 4);
    let hollow = blur(&fine, 9);
    RgbaImage::from_fn(SIZE, SIZE, |x, y| {
        let at = |x: i32, y: i32| {
            let i = mirror(y) * n + mirror(x);
            fine[i] * 0.55 + form[i] * 1.15
        };
        let (x, y) = (x as i32, y as i32);
        let slope = |a: f32, b: f32| ((a - b) * 2.3).clamp(-1., 1.) * 0.5 + 0.5;
        let i = y as usize * n + x as usize;
        let crease = 1. - ((hollow[i] - fine[i]) * 1.5).clamp(0., 0.62);
        image::Rgba(
            [
                slope(at(x - 1, y), at(x + 1, y)),
                slope(at(x, y - 1), at(x, y + 1)),
                0.5 + form[i] * 0.72,
                crease,
            ]
            .map(|v| (v * 255.).round() as u8),
        )
    })
}

/// Halve a picture of leaves. Clear texels carry no paint, so they must not
/// darken an edge.
fn halve(src: &RgbaImage) -> RgbaImage {
    let (w, h) = (src.width(), src.height());
    RgbaImage::from_fn((w / 2).max(1), (h / 2).max(1), |x, y| {
        let mut sum = [0.; 4];
        for (u, v) in [(0, 0), (1, 0), (0, 1), (1, 1)] {
            let p = src.get_pixel((2 * x + u).min(w - 1), (2 * y + v).min(h - 1));
            let a = p[3] as f32 + 0.02;
            for c in 0..3 {
                sum[c] += p[c] as f32 * a;
            }
            sum[3] += a;
        }
        let a = sum[3];
        image::Rgba([sum[0] / a, sum[1] / a, sum[2] / a, a / 4.].map(|v| v.min(255.) as u8))
    })
}
/// The next smaller picture, whose sprays keep their share of cover.
fn thin(src: &RgbaImage, coverage: f32) -> RgbaImage {
    let mut out = halve(src);
    let (mut low, mut high) = (0.3, 4.);
    for _ in 0..12 {
        let k = (low + high) * 0.5;
        if covered(&out, k) < coverage {
            low = k
        } else {
            high = k
        }
    }
    for p in out.pixels_mut() {
        p[3] = (p[3] as f32 * high).min(255.) as u8;
    }
    out
}
fn covered(img: &RgbaImage, k: f32) -> f32 {
    let n = img.pixels().filter(|p| p[3] as f32 * k > 0.45 * 255.);
    n.count() as f32 / (img.width() * img.height()) as f32
}
/// Spread the paint of each leaf outwards under the clear part of its card.
fn bleed(img: &mut RgbaImage) {
    let mut levels = vec![img.clone()];
    while levels.last().unwrap().width() > 3 {
        levels.push(halve(levels.last().unwrap()))
    }
    for p in img.enumerate_pixels_mut() {
        let (x, y, p) = p;
        if p[3] > 200 {
            continue;
        }
        for (i, level) in levels.iter().enumerate().skip(1) {
            let q = level.get_pixel(
                (x >> i).min(level.width() - 1),
                (y >> i).min(level.height() - 1),
            );
            if q[3] > 8 {
                let k = p[3] as f32 / 200.;
                for c in 0..3 {
                    p[c] = (q[c] as f32 + (p[c] as f32 - q[c] as f32) * k) as u8;
                }
                break;
            }
        }
    }
}

impl Atlas {
    pub fn load(g: &Gpu, assets: &Assets) -> Result<Self> {
        let sheet = |label, layers| {
            g.d.create_texture(&TextureDescriptor {
                label: Some(label),
                size: Extent3d {
                    depth_or_array_layers: layers,
                    ..extent(SIZE, SIZE)
                },
                format: FORMAT,
                dimension: TextureDimension::D2,
                mip_level_count: MIPS,
                sample_count: 1,
                usage: TextureUsages::TEXTURE_BINDING | TextureUsages::COPY_DST,
                view_formats: &[],
            })
        };
        let write = |texture: &Texture, layer: u32, mip_level: u32, img: &RgbaImage| {
            g.q.write_texture(
                TexelCopyTextureInfo {
                    texture,
                    mip_level,
                    origin: Origin3d {
                        x: 0,
                        y: 0,
                        z: layer,
                    },
                    aspect: TextureAspect::All,
                },
                img,
                TexelCopyBufferLayout {
                    offset: 0,
                    bytes_per_row: Some(4 * img.width()),
                    rows_per_image: None,
                },
                extent(img.width(), img.height()),
            );
        };
        let paint = sheet("Paint and foliage", TILES + 4);
        let shape = sheet("Brush relief", TILES);
        for (name, n, first) in [("tiles", 4, 0), ("leaves", 2, TILES)] {
            let img = assets.image(&format!("textures/{name}.png"))?;
            let (w, h) = (img.width() / n, img.height() / n);
            for i in 0..n * n {
                let tile =
                    crop_imm(&img, (i % n) * w + 2, (i / n) * h + 2, w - 4, h - 4).to_image();
                let mut tile = resize(&tile, SIZE, SIZE, FilterType::Triangle);
                if first == 0 {
                    let mut slopes = relief(&tile);
                    for mip in 0..MIPS {
                        if mip > 0 {
                            let size = SIZE >> mip;
                            tile = resize(&tile, size, size, FilterType::Triangle);
                            slopes = resize(&slopes, size, size, FilterType::Triangle);
                        }
                        write(&paint, i, mip, &tile);
                        write(&shape, i, mip, &slopes);
                    }
                } else {
                    bleed(&mut tile);
                    let coverage = covered(&tile, 1.);
                    for mip in 0..MIPS {
                        if mip > 0 {
                            tile = thin(&tile, coverage);
                        }
                        write(&paint, first + i, mip, &tile);
                    }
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
            anisotropy_clamp: 8,
            ..Default::default()
        });
        let array = |texture: Texture| {
            texture.create_view(&TextureViewDescriptor {
                dimension: Some(TextureViewDimension::D2Array),
                ..Default::default()
            })
        };
        Ok(Self {
            view: array(paint),
            relief: array(shape),
            sampler,
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn relief_leans_away_from_raised_paint_and_ignores_a_flat_wash() {
        let flat = relief(&RgbaImage::from_pixel(SIZE, SIZE, image::Rgba([90; 4])));
        assert!(flat.pixels().all(|p| p[0].abs_diff(128) < 2 && p[3] > 250));
        // One bright ridge down the middle faces left on its left flank.
        let ridge = relief(&RgbaImage::from_fn(SIZE, SIZE, |x, _| {
            let v = 200 - (x as i32 - 192).unsigned_abs().min(20) * 5;
            image::Rgba([v as u8, v as u8, v as u8, 255])
        }));
        assert!(ridge.get_pixel(184, 60)[0] < 110 && ridge.get_pixel(200, 60)[0] > 146);
        assert!(ridge.get_pixel(192, 60)[2] > ridge.get_pixel(168, 60)[2]);
    }
    #[test]
    fn distant_leaves_never_pick_up_the_colour_of_clear_texels() {
        let mut card = RgbaImage::from_fn(SIZE, SIZE, |x, y| {
            if (x / 7 + y / 5) % 3 == 0 {
                image::Rgba([40, 160, 60, 255])
            } else {
                image::Rgba([255, 0, 255, 0])
            }
        });
        bleed(&mut card);
        let full = covered(&card, 1.);
        for _ in 0..5 {
            assert!(card.pixels().all(|p| p[0] < 60 && p[1] > 130));
            card = thin(&card, full);
        }
        assert!(card.pixels().all(|p| p[0] < 60 && p[1] > 130));
    }
    #[test]
    fn painted_sprays_keep_their_cover_at_every_distance() {
        let img = Assets::bundled()
            .unwrap()
            .image("textures/leaves.png")
            .unwrap();
        let (w, h) = (img.width() / 2, img.height() / 2);
        for i in 0..4 {
            let tile = crop_imm(&img, (i % 2) * w + 2, (i / 2) * h + 2, w - 4, h - 4).to_image();
            let mut tile = resize(&tile, SIZE, SIZE, FilterType::Triangle);
            bleed(&mut tile);
            let full = covered(&tile, 1.);
            assert!((0.1..0.8).contains(&full), "Spray {i} covers {full}");
            for mip in 1..=5 {
                tile = thin(&tile, full);
                let now = covered(&tile, 1.);
                assert!(
                    (now - full).abs() < 0.05,
                    "Spray {i} at {mip}: {full} {now}"
                );
            }
        }
    }
}
