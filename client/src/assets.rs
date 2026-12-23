//! Every model, picture, recording and rule of the game, by name. They live in
//! blocks of several relatives. Reading one member opens its whole block, so a
//! few recent blocks stay open for the next one.
use anyhow::{Context, Result, ensure};
use everchime_update::content::{Content, Index};
#[cfg(not(any(debug_assertions, test)))]
use everchime_update::content::{FILE, store};
use std::{
    collections::{HashMap, VecDeque},
    ops::{Deref, Range},
    path::PathBuf,
    sync::{Arc, Mutex},
};

/// The list of blocks this program was built with. The blocks themselves lie
/// beside the game or in the player's own folder.
#[cfg(not(any(debug_assertions, test)))]
const INDEX: &[u8] = include_bytes!(concat!(env!("OUT_DIR"), "/everchime.index"));

/// Room for open blocks while the game starts, and once it runs.
const STARTING: usize = 256 << 20;
const RUNNING: usize = 48 << 20;

struct Shelf {
    open: VecDeque<(usize, Arc<Vec<u8>>)>,
    size: usize,
    room: usize,
}
struct Pack {
    content: Content,
    shelf: Mutex<Shelf>,
}
#[derive(Clone)]
pub struct Assets(Arc<Pack>);

/// One member of a block. The block stays open for as long as this exists.
pub struct Piece {
    block: Arc<Vec<u8>>,
    range: Range<usize>,
}
impl Deref for Piece {
    type Target = [u8];
    fn deref(&self) -> &[u8] {
        &self.block[self.range.clone()]
    }
}

/// Find the art of this version on this computer. Some of it may be missing.
pub fn content() -> Result<Content> {
    // Tests and previews on the build machine take both from one file.
    #[cfg(any(debug_assertions, test))]
    let (index, beside, store) = {
        let path = concat!(env!("OUT_DIR"), "/everchime.data");
        #[cfg(all(debug_assertions, not(test)))]
        let path = std::env::var_os("EVERCHIME_PREVIEW_PAK").unwrap_or_else(|| path.into());
        let path = PathBuf::from(path);
        let mut file = std::fs::File::open(&path).context("Cannot open the local art")?;
        (Index::read(&mut file)?, path, None)
    };
    #[cfg(not(any(debug_assertions, test)))]
    let (index, beside, store): (_, PathBuf, _) = (
        Index::parse(INDEX)?,
        std::env::current_exe()?.with_file_name(FILE),
        store(),
    );
    Ok(Content::locate(index, &beside, store))
}
impl Assets {
    pub fn new(content: Content) -> Result<Self> {
        ensure!(content.complete(), "Part of the game's art is missing");
        Ok(Self(Arc::new(Pack {
            content,
            shelf: Mutex::new(Shelf {
                open: VecDeque::new(),
                size: 0,
                room: STARTING,
            }),
        })))
    }
    /// One pack for all tests of a run.
    #[cfg(test)]
    pub fn bundled() -> Result<Self> {
        static PACK: std::sync::OnceLock<Assets> = std::sync::OnceLock::new();
        Ok(PACK
            .get_or_init(|| Self::new(content().unwrap()).unwrap())
            .clone())
    }
    pub fn names(&self) -> impl Iterator<Item = &str> {
        self.0.content.index.entries.keys().map(String::as_str)
    }
    /// Sort names into the blocks they share, the largest block first.
    pub fn together<'a>(&self, names: Vec<&'a str>) -> Vec<Vec<&'a str>> {
        let index = &self.0.content.index;
        let mut groups: HashMap<usize, Vec<&str>> = HashMap::new();
        for name in names {
            groups.entry(index.entries[name][0]).or_default().push(name);
        }
        let mut groups: Vec<_> = groups.into_iter().collect();
        groups.sort_unstable_by_key(|&(b, _)| (std::cmp::Reverse(index.blocks[b].raw), b));
        groups.into_iter().map(|(_, names)| names).collect()
    }
    fn open(&self, i: usize) -> Result<Arc<Vec<u8>>> {
        let shelf = &self.0.shelf;
        if let Some((_, block)) = shelf.lock().unwrap().open.iter().find(|(id, _)| *id == i) {
            return Ok(block.clone());
        }
        let data = self.0.content.read(i)?;
        let raw = self.0.content.index.blocks[i].raw;
        let data = if raw == 0 {
            data
        } else {
            zstd::bulk::decompress(&data, raw).context("A block of the game's art is damaged")?
        };
        ensure!(raw == 0 || data.len() == raw, "Unexpected size of a block");
        let block = Arc::new(data);
        let mut shelf = shelf.lock().unwrap();
        shelf.size += block.len();
        shelf.open.push_back((i, block.clone()));
        shelf.trim();
        Ok(block)
    }
    /// The game has started. Only a few blocks are needed from here on.
    pub fn settle(&self) {
        let mut shelf = self.0.shelf.lock().unwrap();
        shelf.room = RUNNING;
        shelf.trim();
    }
    pub fn get(&self, name: &str) -> Result<Piece> {
        let &[block, start, len] = self
            .0
            .content
            .index
            .entries
            .get(name)
            .with_context(|| format!("Missing asset {name}"))?;
        Ok(Piece {
            block: self.open(block)?,
            range: start..start + len,
        })
    }
    /// Let go of blocks that no version on this computer uses any more.
    pub fn tidy(&self) {
        self.0.content.tidy()
    }
    /// A recording that the mixer reads for as long as the game runs.
    pub fn keep(&self, name: &str) -> Result<&'static [u8]> {
        Ok(Box::leak(self.get(name)?.to_vec().into_boxed_slice()))
    }
    pub fn image(&self, name: &str) -> Result<image::RgbaImage> {
        Ok(image::load_from_memory(&self.get(name)?)?.into_rgba8())
    }
}
impl Shelf {
    fn trim(&mut self) {
        while self.size > self.room && self.open.len() > 1 {
            let (_, block) = self.open.pop_front().unwrap();
            self.size -= block.len();
        }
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
        let mut weapons: Vec<(&str, Piece)> = Vec::new();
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
                            mesh[..] != other_mesh[..],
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
        let manifest: HashMap<String, [usize; 2]> =
            serde_json::from_slice(&assets.get("item-art")?)?;
        let mut seen: Vec<(String, Vec<u8>)> = vec![];
        let proof = std::env::var_os("EVERCHIME_ICON_PROOF");
        let mut gallery = std::collections::BTreeMap::new();
        // Compare an interior crop after averaging into a small thumbnail.
        // This also catches a pasted copy shifted a pixel by the atlas grid.
        for (name, [side, rows]) in manifest {
            let image = assets.image(&format!("icons/{name}.png"))?;
            let width = image.width() as usize;
            let d = width as f32 / side as f32;
            let tall = image.height() as f32 / rows as f32;
            assert!((d - tall).abs() < 1., "{name} has crooked tiles");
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
                    assert!(n < side * rows, "{id} is outside {name}");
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
