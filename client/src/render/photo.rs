//! F12 exports the resolved 3D scene, before names, chat or the HUD are
//! composited. At most one frame is being copied or encoded at a time.
use super::{Display, Gpu};
use crate::game::{Game, Mode};
use anyhow::{Context, Result};
use std::{
    fs::File,
    io::{BufWriter, Write},
    path::PathBuf,
    thread::{Builder, JoinHandle},
    time::{SystemTime, UNIX_EPOCH},
};

pub(super) type Print = JoinHandle<Result<PathBuf>>;

impl Display {
    pub(crate) fn photo(&self, gpu: &Gpu, dir: PathBuf) -> Result<Print> {
        let scene = self.scene.as_ref().context("No world in view")?;
        let read = gpu.readback(&scene.color);
        let stamp = SystemTime::now().duration_since(UNIX_EPOCH)?.as_millis();
        Ok(Builder::new().name("photo".into()).spawn(move || {
            let mut pixels = read()?;
            for pixel in pixels.pixels_mut() {
                pixel[3] = 255;
            }
            std::fs::create_dir_all(&dir)?;
            let path = dir.join(format!("Everchime-{stamp}.png"));
            let file = File::create_new(&path)?;
            let encode = || -> Result<()> {
                let mut out = BufWriter::new(file);
                pixels.write_to(&mut out, image::ImageFormat::Png)?;
                out.flush()?;
                Ok(())
            };
            if let Err(e) = encode() {
                let _ = std::fs::remove_file(&path);
                return Err(e);
            }
            Ok(path)
        })?)
    }

    pub(super) fn photos(&mut self, gpu: &Gpu, g: &mut Game) {
        if self.saving.as_ref().is_some_and(|job| job.is_finished()) {
            match self.saving.take().unwrap().join() {
                Ok(Ok(_)) => g.notify("info", "Photo saved to Pictures/Everchime"),
                _ => g.notify("error", "Could not write to Pictures/Everchime"),
            }
        }
        if !std::mem::take(&mut self.ui.hud.photograph) || g.mode != Mode::World {
            return;
        }
        if self.saving.is_some() {
            g.notify("info", "Saving your previous photo…");
            return;
        }
        let start = std::env::home_dir()
            .context("Missing home folder")
            .and_then(|d| self.photo(gpu, d.join("Pictures").join("Everchime")));
        match start {
            Ok(job) => self.saving = Some(job),
            Err(_) => g.notify("error", "Could not start the photo"),
        }
    }
}
