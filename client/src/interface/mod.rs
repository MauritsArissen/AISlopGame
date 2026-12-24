mod controller;
mod cursor;
mod dossier;
mod entrance;
pub(crate) mod skin;
mod stylist;
mod talents;
pub use controller::Panel;
mod actionbar;
mod bindings;
mod book;
mod chat;
mod commons;
mod contacts;
mod equipment;
mod guide;
mod guild;
pub(crate) mod hud;
pub(crate) mod layout;
mod map;
mod power;
mod professions;
mod prompt;
mod quest;
mod satchel;
mod targeting;
mod tracker;
mod units;
mod updates;
mod window;

use crate::{
    assets::Assets,
    content::Rules,
    game::{Game, Mode},
    render::{camera::Camera, studio::Portraits},
    terrain::Terrain,
};
use entrance::Entrance;
use skin::*;

pub struct Desktop {
    updates: updates::Updates,
    pub ctx: Context,
    art: Art,
    pub entrance: Entrance,
    pub portraits: Portraits,
    pub quit: bool,
    pub hud: hud::Hud,
    /// What Windows says about the density of the display. One is 96 dots.
    pub dpi: f32,
}
impl Desktop {
    pub fn new(assets: &Assets) -> anyhow::Result<Self> {
        let ctx = Context::default();
        // The continent chart is wider than egui's conservative default.
        ctx.input_mut(|i| i.max_texture_side = 8192);
        let art = Art::load(&ctx, assets)?;
        Ok(Self {
            ctx,
            art,
            updates: Default::default(),
            entrance: Entrance::default(),
            portraits: Portraits::default(),
            quit: false,
            hud: Default::default(),
            dpi: 1.,
        })
    }
    /// Pixels in one point of the interface on a display of this size.
    pub fn scale(&self, w: u32, h: u32, options: &crate::options::Options) -> f32 {
        layout::scale(w, h, self.dpi, options.ui_size)
    }
    pub fn draw(
        &mut self,
        mut input: egui::RawInput,
        w: u32,
        h: u32,
        g: &mut Game,
        r: &Rules,
        t: &Terrain,
        camera: Option<Camera>,
    ) -> egui::FullOutput {
        let scale = self.scale(w, h, &g.options);
        self.hud.largest = layout::largest(w, h, self.dpi);
        let screen = box_at(0., 0., w as f32 / scale, h as f32 / scale);
        input.screen_rect = Some(screen);
        input
            .viewports
            .get_mut(&egui::ViewportId::ROOT)
            .unwrap()
            .native_pixels_per_point = Some(scale);
        self.portraits.reset();
        self.ctx.run(input, |ctx| {
            egui::CentralPanel::default()
                .frame(egui::Frame::NONE)
                .show(ctx, |ui| {
                    let pointer = ui.input(|i| i.pointer.hover_pos());
                    let mut ink = Ink {
                        ui,
                        art: &self.art,
                        rules: r,
                        requests: &mut self.portraits,
                        screen,
                        class: g.snapshot.me.c,
                        tip: None,
                        pointer,
                        busy: false,
                    };
                    if g.mode == Mode::World {
                        ink.p().image(TextureId::User(0), screen, UV, Color::WHITE);
                        if let Some(cam) = camera {
                            self.hud.show(&mut ink, g, r, t, cam, &mut self.quit)
                        }
                    } else {
                        self.entrance.show(&mut ink, g, &mut self.quit);
                    }
                    self.updates.show(&mut ink, g, &mut self.quit);
                    ink.tooltip();
                });
        })
    }
}

#[cfg(test)]
mod tests;
