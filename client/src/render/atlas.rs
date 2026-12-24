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

/// Every painted surface under the number a mesh or the ground shader calls
/// it by. The first sixteen clothe buildings and props as well.
const SURFACES: [&str; 25] = [
    "meadow",
    "earth",
    "cobbles",
    "clover",
    "ashlar",
    "plaster",
    "planks",
    "bark",
    "slate",
    "tiles-red",
    "cliff",
    "water",
    "gold",
    "steel",
    "leather",
    "cloth",
    "forest",
    "marsh",
    "straw",
    "snow",
    "trodden",
    "sand",
    "sandstone",
    "gravel",
    "ice",
];
/// Sheets of plants that stand on cards: sprays of a crown, then what grows
/// at the foot of it.
const PLANTS: [&str; 5] = [
    "leaves",
    "plants/meadow",
    "plants/woods",
    "plants/waterside",
    "plants/dry",
];
/// Edge of a surface in texels, and of its relief and a spray.
const FINE: u32 = 1024;
const SIZE: u32 = 512;

pub struct Atlas {
    pub surfaces: TextureView,
    pub relief: TextureView,
    pub sprays: TextureView,
    pub sampler: Sampler,
    pub clamped: Sampler,
}
fn mips(size: u32) -> u32 {
    size.ilog2() + 1
}

/// Slope, height and crevices of a tile, read from its light and dark paint.
fn relief(tile: &RgbaImage) -> RgbaImage {
    let n = tile.width() as usize;
    // Lengths below were tuned on 384 texels.
    let grain = n as f32 / 384.;
    let wide = |r: f32| (r * grain).round() as i32;
    let mut value: Vec<f32> = tile
        .pixels()
        .map(|p| (0.3 * p[0] as f32 + 0.56 * p[1] as f32 + 0.14 * p[2] as f32) / 255.)
        .collect();
    // A surface repeats without a seam, so the blur runs around its edges.
    let around = |i: i32| i.rem_euclid(n as i32) as usize;
    let blur = |src: &[f32], r: i32| {
        let mut across = vec![0.; n * n];
        let mut out = vec![0.; n * n];
        let k = 1. / (2 * r + 1) as f32;
        for y in 0..n {
            let mut sum: f32 = (-r..=r).map(|i| src[y * n + around(i)]).sum();
            for x in 0..n {
                across[y * n + x] = sum * k;
                let x = x as i32;
                sum += src[y * n + around(x + r + 1)] - src[y * n + around(x - r)];
            }
        }
        for x in 0..n {
            let mut sum: f32 = (-r..=r).map(|i| across[around(i) * n + x]).sum();
            for y in 0..n {
                out[y * n + x] = sum * k;
                let y = y as i32;
                sum += across[around(y + r + 1) * n + x] - across[around(y - r) * n + x];
            }
        }
        out
    };
    // Large washes of colour are paint, not shape. Keep what lies between
    // the bristles and about a hand's width.
    let wash = blur(&blur(&value, wide(24.)), wide(24.));
    for (v, w) in value.iter_mut().zip(&wash) {
        *v -= w;
    }
    let spread = (value.iter().map(|v| v * v).sum::<f32>() / value.len() as f32).sqrt();
    let scale = 0.19 / spread.max(0.012);
    for v in &mut value {
        *v = (*v * scale).clamp(-0.6, 0.6);
    }
    let fine = blur(&value, 1);
    let form = blur(&fine, wide(4.));
    let hollow = blur(&fine, wide(9.));
    RgbaImage::from_fn(n as u32, n as u32, |x, y| {
        let at = |x: i32, y: i32| {
            let i = around(y) * n + around(x);
            fine[i] * 0.55 + form[i] * 1.15
        };
        let (x, y) = (x as i32, y as i32);
        let slope = |a: f32, b: f32| ((a - b) * 2.3 * grain).clamp(-1., 1.) * 0.5 + 0.5;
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

/// One surface with every smaller version of it, ready for the card.
struct Coat {
    paint: Vec<RgbaImage>,
    shape: Vec<RgbaImage>,
}
fn shrink(first: RgbaImage) -> Vec<RgbaImage> {
    let mut all = vec![first];
    while all.last().unwrap().width() > 1 {
        let size = all.last().unwrap().width() / 2;
        all.push(resize(all.last().unwrap(), size, size, FilterType::Triangle))
    }
    all
}
fn coat(assets: &Assets, name: &str, size: u32) -> Result<Coat> {
    let img = assets.image(&format!("textures/surfaces/{name}.jpg"))?;
    let img = if img.width() == size {
        img
    } else {
        resize(&img, size, size, FilterType::Triangle)
    };
    let form = relief(&resize(&img, SIZE, SIZE, FilterType::Triangle));
    Ok(Coat {
        paint: shrink(img),
        shape: shrink(form),
    })
}
/// The four sprays of a sheet with their smaller versions.
fn sprays(assets: &Assets, name: &str) -> Result<Vec<Vec<RgbaImage>>> {
    let img = assets.image(&format!("textures/{name}.png"))?;
    let (w, h) = (img.width() / 2, img.height() / 2);
    Ok((0..4)
        .map(|i| {
            let tile = crop_imm(&img, (i % 2) * w + 2, (i / 2) * h + 2, w - 4, h - 4).to_image();
            let mut tile = resize(&tile, SIZE, SIZE, FilterType::Triangle);
            bleed(&mut tile);
            let coverage = covered(&tile, 1.);
            let mut all = vec![tile];
            while all.last().unwrap().width() > 1 {
                all.push(thin(all.last().unwrap(), coverage))
            }
            all
        })
        .collect())
}

impl Atlas {
    pub fn load(g: &Gpu, assets: &Assets) -> Result<Self> {
        // Shared memory is slow and scarce. A quarter of the paint will do.
        let fine = if g.adapter.get_info().device_type == DeviceType::IntegratedGpu {
            SIZE
        } else {
            FINE
        };
        let sheet = |label, size, layers| {
            g.d.create_texture(&TextureDescriptor {
                label: Some(label),
                size: Extent3d {
                    depth_or_array_layers: layers,
                    ..extent(size, size)
                },
                format: FORMAT,
                dimension: TextureDimension::D2,
                mip_level_count: mips(size),
                sample_count: 1,
                usage: TextureUsages::TEXTURE_BINDING | TextureUsages::COPY_DST,
                view_formats: &[],
            })
        };
        let write = |texture: &Texture, layer: usize, levels: &[RgbaImage]| {
            for (mip_level, img) in (0..).zip(levels) {
                g.q.write_texture(
                    TexelCopyTextureInfo {
                        texture,
                        mip_level,
                        origin: Origin3d {
                            x: 0,
                            y: 0,
                            z: layer as u32,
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
            }
        };
        let paint = sheet("Painted surfaces", fine, SURFACES.len() as u32);
        let shape = sheet("Brush relief", SIZE, SURFACES.len() as u32);
        let leaves = sheet("Leaves and plants", SIZE, 4 * PLANTS.len() as u32);
        // Unpacking fills the first second of the game. Share it.
        let hands = std::thread::available_parallelism()
            .map_or(2, |n| n.get())
            .clamp(1, 6);
        let next = std::sync::atomic::AtomicUsize::new(0);
        std::thread::scope(|s| {
            let work = || -> Result<()> {
                loop {
                    let i = next.fetch_add(1, std::sync::atomic::Ordering::Relaxed);
                    if let Some(name) = SURFACES.get(i) {
                        let coat = coat(assets, name, fine)?;
                        write(&paint, i, &coat.paint);
                        write(&shape, i, &coat.shape);
                    } else if let Some(name) = PLANTS.get(i - SURFACES.len()) {
                        let first = 4 * (i - SURFACES.len());
                        for (k, spray) in sprays(assets, name)?.iter().enumerate() {
                            write(&leaves, first + k, spray);
                        }
                    } else {
                        return Ok(());
                    }
                }
            };
            let all: Vec<_> = (0..hands).map(|_| s.spawn(work)).collect();
            all.into_iter()
                .try_for_each(|hand| hand.join().expect("A painter stopped"))
        })?;
        let sampler = |address: AddressMode| {
            g.d.create_sampler(&SamplerDescriptor {
                label: Some("Paint"),
                address_mode_u: address,
                address_mode_v: address,
                mag_filter: FilterMode::Linear,
                min_filter: FilterMode::Linear,
                mipmap_filter: FilterMode::Linear,
                anisotropy_clamp: 8,
                ..Default::default()
            })
        };
        let array = |texture: Texture| {
            texture.create_view(&TextureViewDescriptor {
                dimension: Some(TextureViewDimension::D2Array),
                ..Default::default()
            })
        };
        Ok(Self {
            surfaces: array(paint),
            relief: array(shape),
            sprays: array(leaves),
            sampler: sampler(AddressMode::Repeat),
            clamped: sampler(AddressMode::ClampToEdge),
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
            let v = 200 - (x as i32 - 256).unsigned_abs().min(26) * 4;
            image::Rgba([v as u8, v as u8, v as u8, 255])
        }));
        assert!(ridge.get_pixel(245, 60)[0] < 110 && ridge.get_pixel(267, 60)[0] > 146);
        assert!(ridge.get_pixel(256, 60)[2] > ridge.get_pixel(224, 60)[2]);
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
