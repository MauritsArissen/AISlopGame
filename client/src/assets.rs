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
