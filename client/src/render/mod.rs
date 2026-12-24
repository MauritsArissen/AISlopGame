mod atlas;
pub mod camera;
mod effects;
pub mod gpu;
pub mod gui;
pub mod landscape;
mod lighting;
pub mod mesh;
mod noise;
mod photo;
pub mod pipeline;
mod shaders;
pub mod sky;
mod stage;
pub mod studio;
mod turf;
mod visibility;
mod world;

use self::{
    gpu::{Gpu, Target},
    gui::Painter,
    pipeline::Renderer,
    studio::Studio,
    world::World,
};
use crate::{
    assets::Assets,
    content::Rules,
    game::{Game, Mode},
    interface::Desktop,
    terrain::Terrain,
};
use wgpu::{TextureFormat, TextureView};

pub struct Display {
    pub ui: Desktop,
    painter: Painter,
    pub renderer: Renderer,
    studio: Studio,
    scene: Option<Target>,
    saving: Option<photo::Print>,
    world: World,
}
impl Display {
    pub fn new(
        gpu: &Gpu,
        assets: &Assets,
        format: TextureFormat,
        r: &Rules,
        t: &Terrain,
    ) -> anyhow::Result<Self> {
        // Many small pictures, any of which may be damaged. Read them before the
        // models keep the graphics side busy.
        let ui = Desktop::new(assets)?;
        let mut renderer = Renderer::new(gpu, assets, r)?;
        let world = World::new(gpu, &mut renderer, t, r);
        Ok(Self {
            ui,
            painter: Painter::new(gpu, format),
            renderer,
            studio: Studio::default(),
            world,
            scene: None,
            saving: None,
        })
    }
    pub fn frame(
        &mut self,
        gpu: &Gpu,
        dst: &TextureView,
        w: u32,
        h: u32,
        input: egui::RawInput,
        g: &mut Game,
        r: &Rules,
        t: &Terrain,
    ) -> egui::PlatformOutput {
        let camera = if g.mode == Mode::World {
            self.renderer.quality = g.options.quality;
            let resolution = camera::DETAIL[g.options.quality].resolution;
            let (w, h) = (
                (w as f32 * resolution).round() as u32,
                (h as f32 * resolution).round() as u32,
            );
            if self
                .scene
                .as_ref()
                .is_none_or(|a| a.width != w || a.height != h)
            {
                let target = Target::new(gpu, w.max(1), h.max(1));
                self.painter.register(gpu, 0, &target.image);
                self.scene = Some(target);
            }
            Some(self.world.render(
                gpu,
                &mut self.renderer,
                self.scene.as_ref().unwrap(),
                g,
                r,
                t,
            ))
        } else {
            None
        };
        let output = self.ui.draw(input, w, h, g, r, t, camera);
        self.photos(gpu, g);
        self.studio.draw(
            gpu,
            &mut self.painter,
            r,
            &mut self.renderer,
            &self.ui.portraits,
            g.time,
        );
        let platform = output.platform_output.clone();
        self.painter.finish(gpu, &self.ui.ctx, output, w, h, dst);
        platform
    }
}
