//! Offline content is a single directory of name, byte range and expanded size.
//! Only individual meshes and rules use deflate. PNG and Vorbis stay seekable.
use anyhow::{Context, Result, ensure};
use flate2::read::DeflateDecoder;
use std::{borrow::Cow, collections::HashMap, io::Read};

#[derive(Clone)]
pub struct Assets {
    entries: HashMap<String, [usize; 3]>,
    bytes: &'static [u8],
}
impl Assets {
    pub fn bundled() -> Result<Self> {
        #[cfg(not(any(debug_assertions, test)))]
        let pak: &'static [u8] = include_bytes!(concat!(env!("OUT_DIR"), "/everchime.pak"));
        // Keep a single copy shared across tests. The test binary runs on
        // the build machine, so there's no reason for rustc to embed and
        // re-link the entire art pack a second time for it.
        #[cfg(any(debug_assertions, test))]
        let pak: &'static [u8] = {
            static PREVIEW: std::sync::OnceLock<std::io::Result<Vec<u8>>> =
                std::sync::OnceLock::new();
            PREVIEW
                .get_or_init(|| {
                    let path = concat!(env!("OUT_DIR"), "/everchime.pak");
                    #[cfg(all(debug_assertions, not(test)))]
                    let path =
                        std::env::var_os("EVERCHIME_PREVIEW_PAK").unwrap_or_else(|| path.into());
                    std::fs::read(path)
                })
                .as_deref()
                .map_err(|e| anyhow::anyhow!("Cannot open the local art pack: {e}"))?
        };
        ensure!(
            pak.len() >= 8 && &pak[..4] == b"EC04",
            "Unsupported asset file"
        );
        let len = u32::from_le_bytes(pak[4..8].try_into()?) as usize;
        let entries = serde_json::from_slice(
            pak.get(8..8 + len)
                .context("Content directory is incomplete")?,
        )?;
        Ok(Self {
            entries,
            bytes: &pak[8 + len..],
        })
    }
    pub fn names(&self) -> impl Iterator<Item = &str> {
        self.entries.keys().map(String::as_str)
    }
    pub fn get(&self, name: &str) -> Result<Cow<'static, [u8]>> {
        let &[start, len, expanded] = self
            .entries
            .get(name)
            .with_context(|| format!("Missing asset {name}"))?;
        let source = self
            .bytes
            .get(start..start + len)
            .context("Missing data in pack")?;
        if expanded == 0 {
            return Ok(Cow::Borrowed(source));
        }
        let mut v = Vec::with_capacity(expanded);
        DeflateDecoder::new(source)
            .take(expanded as u64 + 1)
            .read_to_end(&mut v)?;
        ensure!(v.len() == expanded, "Unexpected length for {name}");
        Ok(Cow::Owned(v))
    }
    pub fn image(&self, name: &str) -> Result<image::RgbaImage> {
        Ok(image::load_from_memory(&self.get(name)?)?.into_rgba8())
    }
}

#[cfg(test)]
mod art_checks {
    use super::*;
    use crate::content::Rules;

    #[test]
    fn native_models_cover_every_wearable_and_resident() -> Result<()> {
        let assets = Assets::bundled()?;
        let rules = Rules::read(&assets)?;
        let check = |file: &str| -> Result<()> {
            let item = assets.get(&format!("mesh/{file}"))?;
            ensure!(item.len() > 56 * 3, "Missing geometry {file}");
            Ok(())
        };
        let mut weapons = Vec::new();
        for (id, it) in &rules.items {
            match it.slot.as_str() {
                "" => (),
                "bag" => {
                    for fit in ["light", "coat", "cloak"] {
                        check(&format!("bag/{fit}/{id}"))?;
                    }
                }
                "ring" => check(&format!("ring/{id}"))?,
                "charm" => {
                    check(&format!("charm/base/{id}"))?;
                    for (chest, item) in &rules.items {
                        if item.slot == "chest" {
                            check(&format!("charm/{chest}/{id}"))?;
                        }
                    }
                }
                "weapon" => {
                    let mut look = crate::actors::Look::hero(it.c.unwrap(), 0);
                    look.gear.insert("weapon".into(), id.clone());
                    let class = look.arm();
                    let model = match id.as_str() {
                        "lance" | "wand" | "bough" | "bow" | "knives" | "trident" | "maul" => {
                            "dawn"
                        }
                        k if k.starts_with("starter") => "starter",
                        k if k.starts_with("star") => "star",
                        _ => id.as_str(),
                    };
                    let mesh = assets.get(&format!("mesh/{class}/weapon/{model}"))?;
                    for (other, other_mesh) in &weapons {
                        assert!(
                            &mesh != other_mesh,
                            "Repeated weapon model for {id} and {other}"
                        );
                    }
                    weapons.push((id, mesh));
                }
                slot => {
                    for style in 0..8 {
                        check(&format!("{style}/{slot}/{id}"))?;
                        if slot == "shirt" {
                            check(&format!("{style}/chest/{id}"))?;
                        }
                    }
                }
            }
        }
        for npc in rules
            .npcs
            .iter()
            .chain(&rules.couriers)
            .chain(&rules.walkers)
        {
            check(&format!("npc/{}", npc.face))?;
            check(&format!("npc/{}/far", npc.face))?;
            assets.get(&format!("bind/{}", npc.face))?;
        }
        Ok(())
    }

    #[test]
    fn every_item_owns_distinct_painted_pixels() -> Result<()> {
        let assets = Assets::bundled()?;
        let rules = Rules::read(&assets)?;
        let manifest: HashMap<String, usize> = serde_json::from_slice(&assets.get("item-art")?)?;
        let mut seen: Vec<(String, Vec<u8>)> = vec![];
        let proof = std::env::var_os("EVERCHIME_ICON_PROOF");
        let mut gallery = std::collections::BTreeMap::new();
        // Compare an interior crop after averaging into a small thumbnail.
        // This also catches a pasted copy shifted a pixel by the atlas grid.
        for (name, side) in manifest {
            let image = assets.image(&format!("icons/{name}.png"))?;
            let width = image.width() as usize;
            assert_eq!(width, image.height() as usize);
            let d = width as f32 / side as f32;
            for (id, it) in &rules.items {
                let extra = id == "homespun" && name == "implements";
                if !extra
                    && name
                        != if it.sheet.is_empty() {
                            "items"
                        } else {
                            &it.sheet
                        }
                {
                    continue;
                }
                let variants = if id == "homespun" { 4 } else { 1 };
                let tiles: Vec<_> = if extra {
                    vec![3]
                } else {
                    (it.icon..it.icon + variants).collect()
                };
                for n in tiles {
                    assert!(n < side * side, "{id} is outside {name}");
                    let mut pixels = Vec::with_capacity(24 * 24 * 3);
                    for y in 0..24 {
                        for x in 0..24 {
                            let mut sum = [0_u32; 3];
                            for k in 0..36 {
                                let at = |tile: usize, pixel: usize| {
                                    ((tile as f32 + 0.05 + (pixel as f32 + 0.5) * (0.9 / 144.)) * d)
                                        as u32
                                };
                                let color = image.get_pixel(
                                    at(n % side, x * 6 + k % 6),
                                    at(n / side, y * 6 + k / 6),
                                );
                                for c in 0..3 {
                                    sum[c] += color[c] as u32
                                }
                            }
                            pixels.extend(sum.map(|s| (s / 36) as u8));
                        }
                    }
                    let owner = format!("{id} ({name}/{n})");
                    if proof.is_some() {
                        let side_px = (d * 0.924).floor() as u32;
                        let start = |i: usize| ((i as f32 + 0.038) * d).round() as u32;
                        let crop = image::imageops::crop_imm(
                            &image,
                            start(n % side),
                            start(n / side),
                            side_px,
                            side_px,
                        );
                        let thumbnail = image::imageops::resize(
                            &*crop,
                            32,
                            32,
                            image::imageops::FilterType::Lanczos3,
                        );
                        gallery.insert((name.clone(), n), thumbnail);
                    }
                    assert!(
                        pixels.iter().max().unwrap() - pixels.iter().min().unwrap() > 60,
                        "Empty painting on {owner}"
                    );
                    for (other, sample) in &seen {
                        let error: u32 = sample
                            .iter()
                            .zip(&pixels)
                            .map(|(a, b)| a.abs_diff(*b) as u32)
                            .sum();
                        assert!(
                            error > pixels.len() as u32 * 4,
                            "Repeated artwork on {owner} and {other}"
                        );
                    }
                    seen.push((owner, pixels));
                }
            }
        }
        assert_eq!(seen.len(), rules.items.len() + rules.classes.len() - 1);
        if let Some(path) = proof {
            let columns = 24;
            let rows = (gallery.len() as u32).div_ceil(columns);
            let mut sheet = image::RgbaImage::from_pixel(
                36 * columns + 12,
                36 * rows + 12,
                image::Rgba([12, 17, 28, 255]),
            );
            for (i, tile) in gallery.values().enumerate() {
                let x = i as u32 % columns;
                let y = i as u32 / columns;
                image::imageops::replace(
                    &mut sheet,
                    tile,
                    8 + (x * 36) as i64,
                    8 + (y * 36) as i64,
                );
            }
            sheet.save(path)?;
        }
        Ok(())
    }
}
