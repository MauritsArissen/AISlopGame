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
mod commons;
mod contacts;
mod equipment;
mod guide;
mod guild;
pub(crate) mod hud;
mod layout;
mod map;
mod power;
mod professions;
mod prompt;
mod quest;
mod satchel;
mod targeting;
mod units;
mod updates;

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
        })
    }
    pub fn scale(w: u32, h: u32, percent: u32) -> f32 {
        let fit = (w as f32 / 1600.).min(h as f32 / 900.).max(0.01);
        // Keep the 900 point composition on small displays. On dense
        // displays give some of the additional space back to the world.
        if percent == 0 {
            fit.min(1.) + (fit - 1.).max(0.) * 0.68
        } else {
            fit * percent.clamp(70, 100) as f32 / 100.
        }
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
        let scale = Self::scale(w, h, g.options.ui_percent);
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
