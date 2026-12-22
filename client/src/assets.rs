//! Offline content is a single directory of name, byte range and expanded size.
//! Only individual meshes and rules use deflate. PNG and Vorbis stay seekable.
use anyhow::{Context, Result, ensure};
use flate2::read::DeflateDecoder;
use std::{borrow::Cow, collections::HashMap, io::Read};

pub struct Assets {
    entries: HashMap<String, [usize; 3]>,
    bytes: &'static [u8],
}
impl Assets {
    pub fn bundled() -> Result<Self> {
        #[cfg(not(debug_assertions))]
        let pak: &'static [u8] = include_bytes!(concat!(env!("OUT_DIR"), "/everchime.pak"));
        #[cfg(debug_assertions)]
        let pak: &'static [u8] = std::fs::read(concat!(env!("OUT_DIR"), "/everchime.pak"))?.leak();
        ensure!(
            pak.len() >= 8 && &pak[..4] == b"EC02",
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
    fn every_item_owns_distinct_painted_pixels() -> Result<()> {
        let assets = Assets::bundled()?;
        let rules = Rules::read(&assets)?;
        let manifest: HashMap<String, usize> = serde_json::from_slice(&assets.get("item-art")?)?;
        let mut seen: Vec<(String, Vec<u8>)> = vec![];
        // Compare an interior crop after averaging into a small thumbnail.
        // This also catches a pasted copy shifted a pixel by the atlas grid.
        for (name, side) in manifest {
            let image = assets.image(&format!("icons/{name}.png"))?;
            let width = image.width() as usize;
            assert_eq!(width, image.height() as usize);
            let d = width as f32 / side as f32;
            for (id, it) in &rules.items {
                if name
                    != if it.sheet.is_empty() {
                        "items"
                    } else {
                        &it.sheet
                    }
                {
                    continue;
                }
                let variants = if id == "homespun" {
                    rules.classes.len()
                } else {
                    1
                };
                for n in it.icon..it.icon + variants {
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
        Ok(())
    }
}
