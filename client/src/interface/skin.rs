//! Visual vocabulary shared by the entrance, unit frames and journals.
use crate::{
    actors::Look,
    assets::Assets,
    content::{Item, Lesson, Rules, Spell, Tint},
    render::studio::Portraits,
};
pub use egui::{
    self, Align2, Color32 as Color, Context, FontFamily, FontId, Mesh, Pos2, Rect, Shape, Stroke,
    StrokeKind, TextureId, Vec2, pos2 as pt, vec2 as v,
};
use egui::{Response, Sense, TextureHandle, Ui, epaint::Vertex};
use std::{collections::HashMap, f32::consts::TAU};

pub const GOLD: Color = rgb(0xffdb87);
pub const PALE: Color = rgb(0xfff1cf);
pub const WHITE: Color = rgb(0xf8f3df);
pub const MUTED: Color = rgb(0xb7bdc3);
pub const RIM: Color = rgb(0xc89342);
pub const BRASS: Color = rgb(0x80552d);
pub const SHADE: Color = rgb(0x090c13);
pub const GREEN: Color = rgb(0x81edab);
pub const AQUA: Color = rgb(0x7adbf3);
pub const RED: Color = rgb(0xff8a70);
pub const LEFT: Align2 = Align2::LEFT_CENTER;
pub const CENTER: Align2 = Align2::CENTER_CENTER;
pub const RIGHT: Align2 = Align2::RIGHT_CENTER;
pub const UV: Rect = Rect {
    min: Pos2::ZERO,
    max: pt(1., 1.),
};
pub const fn rgb(n: u32) -> Color {
    Color::from_rgb((n >> 16) as u8, (n >> 8) as u8, n as u8)
}
pub fn hex(s: &str) -> Color {
    rgb(u32::from_str_radix(s.trim_start_matches('#'), 16).unwrap_or(0xffefcd))
}
pub fn alpha(c: Color, a: u8) -> Color {
    Color::from_rgba_unmultiplied(c.r(), c.g(), c.b(), a)
}
pub fn box_at(x: f32, y: f32, w: f32, h: f32) -> Rect {
    Rect::from_min_size(pt(x, y), v(w, h))
}
pub fn center(x: f32, y: f32, w: f32, h: f32) -> Rect {
    Rect::from_center_size(pt(x, y), v(w, h))
}
pub fn serif(size: f32) -> FontId {
    FontId::new(size, FontFamily::Name("Book".into()))
}
pub fn body(size: f32) -> FontId {
    FontId::proportional(size)
}
pub fn slot_name(slot: &str) -> &str {
    match slot {
        "head" => "Head",
        "shirt" => "Shirt",
        "chest" => "Chest",
        "pants" => "Legs",
        "hands" => "Gloves",
        "feet" => "Boots",
        "weapon" => "Weapon",
        "charm" => "Charm",
        "ring" => "Ring",
        "bag" => "Bag",
        _ => "Item",
    }
}
pub struct Art {
    pub haven: TextureHandle,
    pub heroics: TextureHandle,
    pub arts: TextureHandle,
    pub catalog: HashMap<String, (TextureHandle, usize)>,
    pub chimevale: TextureHandle,
    pub bellhaven: TextureHandle,
    pub spells: TextureHandle,
}
/// What a tooltip says: a name, its terms, the text and a last hint.
pub struct Tip {
    title: String,
    lead: String,
    text: String,
    foot: String,
    color: Color,
}
impl Tip {
    pub fn new(title: impl Into<String>, text: impl Into<String>, color: Color) -> Self {
        Self {
            title: title.into(),
            lead: String::new(),
            text: text.into(),
            foot: String::new(),
            color,
        }
    }
    /// What a click does, in green at the foot of the note.
    pub fn foot(mut self, foot: String) -> Self {
        self.foot = foot;
        self
    }
}
impl Tint {
    pub fn paint(self) -> Color {
        rgb(match self {
            Tint::Sun => 0xffc64f,
            Tint::Ember => 0xff8a3d,
            Tint::Moon => 0xb48cff,
            Tint::Leaf => 0x6fe58a,
            Tint::Pink => 0xff9cc0,
            Tint::Pale => 0xbfe2ff,
            Tint::Blush => 0xff6b66,
            Tint::Sky => 0x62cfff,
            Tint::Rose => 0xff6f9e,
        })
    }
}
pub fn role_tone(role: &str) -> Color {
    match role {
        "Tank" => AQUA,
        "Healer" => GREEN,
        _ => GOLD,
    }
}
impl Art {
    pub fn load(ctx: &Context, assets: &Assets) -> anyhow::Result<Self> {
        let mut fonts = egui::FontDefinitions::default();
        let ui = FontFamily::Proportional;
        let heading = FontFamily::Name("Book".into());
        for (family, name, paths) in [
            (
                ui.clone(),
                "UI",
                [
                    "C:/Windows/Fonts/segoeui.ttf",
                    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
                ],
            ),
            (
                heading,
                "Display",
                [
                    "C:/Windows/Fonts/georgiab.ttf",
                    "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf",
                ],
            ),
        ] {
            let mut fallback = fonts.families[&ui].clone();
            if let Some(data) = paths.iter().find_map(|p| std::fs::read(p).ok()) {
                fonts
                    .font_data
                    .insert(name.to_string(), egui::FontData::from_owned(data).into());
                fallback.insert(0, name.to_string())
            }
            fonts.families.insert(family, fallback);
        }
        ctx.set_fonts(fonts);
        ctx.options_mut(|opt| {
            opt.zoom_with_keyboard = false;
            opt.max_passes = std::num::NonZeroUsize::new(1).unwrap()
        });
        ctx.style_mut(|s| {
            s.visuals.override_text_color = Some(WHITE);
            s.visuals.text_cursor.stroke = Stroke::new(2f32, GOLD);
            s.visuals.selection.bg_fill = rgb(0x68401e);
            s.visuals.selection.stroke = Stroke::new(1f32, GOLD);
            s.animation_time = 0.1;
        });
        let read = |id: &str| -> anyhow::Result<TextureHandle> {
            let img = assets.image(id)?;
            let color = egui::ColorImage::from_rgba_unmultiplied(
                [img.width() as usize, img.height() as usize],
                img.as_raw(),
            );
            Ok(ctx.load_texture(id, color, egui::TextureOptions::LINEAR))
        };
        let manifest: HashMap<String, usize> = serde_json::from_slice(&assets.get("item-art")?)?;
        let mut catalog = HashMap::with_capacity(manifest.len());
        for (name, n) in manifest {
            let texture = read(&format!("icons/{name}.png"))?;
            catalog.insert(name, (texture, n));
        }
        Ok(Self {
            catalog,
            heroics: read("icons/heroics.png")?,
            arts: read("icons/arts.png")?,
            bellhaven: ctx.load_texture(
                "Bellhaven",
                egui::ColorImage::from_rgba_unmultiplied(
                    [1792, 1792],
                    &assets.get("art/bellhaven")?,
                ),
                egui::TextureOptions::LINEAR,
            ),
            chimevale: ctx.load_texture(
                "Chimevale",
                egui::ColorImage::from_rgba_unmultiplied([4000, 2240], &assets.get("art/chart")?),
                egui::TextureOptions::LINEAR,
            ),
            haven: read("art/haven.png")?,
            spells: read("icons/spells.png")?,
        })
    }
}
#[cfg(test)]
thread_local! {
    /// Every caption and item of the latest frame, for tests that press what
    /// they read instead of a spot on the screen.
    pub static SEEN: std::cell::RefCell<Vec<(String, Rect)>> = const { std::cell::RefCell::new(vec![]) };
}
pub struct Ink<'a> {
    pub ui: &'a mut Ui,
    pub art: &'a Art,
    pub requests: &'a mut Portraits,
    pub rules: &'a Rules,
    pub screen: Rect,
    pub class: usize,
    pub tip: Option<Tip>,
    pub pointer: Option<Pos2>,
    pub busy: bool,
}
impl Ink<'_> {
    pub fn p(&self) -> &egui::Painter {
        self.ui.painter()
    }
    pub fn under(&self, r: Rect) -> bool {
        self.pointer.is_some_and(|p| r.contains(p))
    }
    pub fn block(&mut self, r: Rect) {
        self.busy |= self.under(r)
    }
    pub fn sense(&mut self, r: Rect, drag: bool) -> Response {
        self.block(r);
        let id = self.ui.make_persistent_id((
            r.left().round() as i32,
            r.top().round() as i32,
            r.width().round() as i32,
            r.height().round() as i32,
        ));
        self.ui
            .interact(
                r,
                id,
                if drag {
                    Sense::click_and_drag()
                } else {
                    Sense::click()
                },
            )
            .on_hover_cursor(if drag {
                egui::CursorIcon::Grab
            } else {
                egui::CursorIcon::PointingHand
            })
    }
    pub fn flat(&self, r: Rect, c: Color) {
        self.p().rect_filled(r, 0, c);
    }
    pub fn line(&self, a: Pos2, b: Pos2, w: f32, c: Color) {
        self.p().line_segment([a, b], (w, c));
    }
    pub fn border(&self, r: Rect, width: f32, c: Color) {
        self.p().rect_stroke(r, 3., (width, c), StrokeKind::Inside);
    }
    pub fn gradient(&self, r: Rect, top: Color, bot: Color, horizontal: bool) {
        let mut m = Mesh::default();
        for (i, p) in [
            r.left_top(),
            r.right_top(),
            r.right_bottom(),
            r.left_bottom(),
        ]
        .into_iter()
        .enumerate()
        {
            m.colored_vertex(
                p,
                if if horizontal { i == 0 || i == 3 } else { i < 2 } {
                    top
                } else {
                    bot
                },
            );
        }
        m.indices.extend([0, 1, 2, 0, 2, 3]);
        self.p().add(m);
    }
    pub fn panel(&mut self, r: Rect) {
        self.block(r);
        for d in [12., 8., 5., 3.] {
            self.p().rect_filled(
                r.expand(d).translate(v(0., 3.)),
                5.,
                Color::from_black_alpha(42),
            );
        }
        self.gradient(r, rgb(0x1d2735), rgb(0x0d111b), false);
        self.gradient(
            box_at(r.left() + 3., r.top() + 3., r.width() - 6., 67.),
            alpha(rgb(0x704932), 75),
            Color::TRANSPARENT,
            false,
        );
        self.border(r.expand(2.), 2., SHADE);
        self.border(r, 1.4, RIM);
        self.border(r.shrink(3.), 1., alpha(BRASS, 190));
        for x in [r.left() + 4., r.right() - 4.] {
            for y in [r.top() + 4., r.bottom() - 4.] {
                self.gem(pt(x, y), 4.4, RIM);
            }
        }
    }
    pub fn gem(&self, p: Pos2, size: f32, c: Color) {
        let (x, y) = (v(size, 0.), v(0., size));
        self.p().add(Shape::convex_polygon(
            vec![p - x, p - y, p + x, p + y],
            c,
            (1., rgb(0x36210d)),
        ));
        self.p().add(Shape::convex_polygon(
            vec![p - x * 0.68, p - y * 0.68, p + x * 0.35, p + y * 0.15],
            alpha(Color::WHITE, 143),
            Stroke::NONE,
        ));
    }
    pub fn rule(&self, x: f32, y: f32, w: f32) {
        let fade = alpha(RIM, 0);
        self.gradient(box_at(x, y, w * 0.5, 1.2), fade, RIM, true);
        self.gradient(box_at(x + w * 0.5, y, w * 0.5, 1.2), RIM, fade, true);
        self.gem(pt(x + w * 0.5, y + 0.5), 4., GOLD);
    }
    pub fn print(
        &self,
        p: Pos2,
        align: Align2,
        text: impl AsRef<str>,
        font: FontId,
        c: Color,
    ) -> Rect {
        let galley = self.p().layout_no_wrap(text.as_ref().to_string(), font, c);
        let r = align.anchor_size(p, galley.size());
        self.p().galley_with_override_text_color(
            r.min + v(0., 1.4),
            galley.clone(),
            Color::from_black_alpha(221),
        );
        self.p().galley(r.min, galley, c);
        #[cfg(test)]
        SEEN.with_borrow_mut(|v| v.push((text.as_ref().to_owned(), r)));
        r
    }
    pub fn label(&self, p: Pos2, a: Align2, s: impl AsRef<str>, size: f32, c: Color) -> Rect {
        self.print(p, a, s, body(size), c)
    }
    pub fn title(&self, p: Pos2, a: Align2, s: impl AsRef<str>, size: f32, c: Color) -> Rect {
        self.print(p, a, s, serif(size), c)
    }
    /// How far down a wrapped text would reach.
    pub fn tall(&self, width: f32, text: &str, font: FontId) -> f32 {
        self.p()
            .layout(text.to_owned(), font, WHITE, width)
            .size()
            .y
    }
    pub fn wrap(&self, p: Pos2, width: f32, text: impl AsRef<str>, font: FontId, c: Color) -> f32 {
        let g = self.p().layout(text.as_ref().to_string(), font, c, width);
        let h = g.size().y;
        self.p()
            .galley_with_override_text_color(p + v(0., 1.5), g.clone(), Color::BLACK);
        self.p().galley(p, g, c);
        p.y + h
    }
    pub fn button(&mut self, r: Rect, text: &str, primary: bool, enabled: bool) -> bool {
        let res = self.sense(r, false);
        let hovered = res.hovered() && enabled;
        let (top, bot) = if !enabled {
            (0x2d3035, 0x151921)
        } else if primary {
            (0xb54022, 0x5d0d0e)
        } else {
            (0x394251, 0x141820)
        };
        let mid = r.top() + r.height() * 0.49;
        self.gradient(
            Rect::from_min_max(r.min, pt(r.right(), mid)),
            rgb(top),
            rgb(bot),
            false,
        );
        self.gradient(
            Rect::from_min_max(pt(r.left(), mid), r.max),
            rgb(bot),
            rgb(top).gamma_multiply(0.82),
            false,
        );
        if hovered {
            self.flat(
                r,
                if res.is_pointer_button_down_on() {
                    Color::from_black_alpha(87)
                } else {
                    alpha(GOLD, 35)
                },
            )
        }
        self.border(r.expand(1.), 1.4, SHADE);
        self.border(
            r,
            1.4,
            if hovered {
                PALE
            } else if enabled {
                RIM
            } else {
                BRASS
            },
        );
        self.border(r.shrink(3.), 1., alpha(GOLD, 81));
        self.title(
            r.center() + v(0., -0.8),
            CENTER,
            text,
            (r.height() * 0.41).clamp(12., 20.),
            if enabled {
                if hovered { Color::WHITE } else { PALE }
            } else {
                MUTED
            },
        );
        enabled && res.clicked()
    }
    pub fn circle_pic(&self, id: TextureId, at: Pos2, r: f32) {
        let mut m = Mesh::with_texture(id);
        for i in 0..52 {
            let uv = Vec2::angled(TAU * (i as f32) / 52.);
            m.vertices.push(Vertex {
                pos: at + uv * r,
                uv: pt(0.5, 0.5) + uv * 0.5,
                color: Color::WHITE,
            });
            if i >= 2 {
                m.add_triangle(0, i - 1, i)
            }
        }
        self.p().add(m);
    }
    pub fn portrait(&mut self, look: &Look, p: Pos2, r: f32, rim: Color) {
        let id = self.requests.request(look, None);
        self.p().circle_filled(p, r + 4., SHADE);
        self.p().circle_filled(p, r + 3., BRASS);
        self.p().circle_filled(p, r, rgb(0x364052));
        self.circle_pic(id, p, r);
        for (d, w, c) in [(2.8, 1., rim), (0., 2., rgb(0x4c3019)), (-1., 1.1, rim)] {
            self.p().circle_stroke(p, r + d, (w, c));
        }
    }
    pub fn tile(&self, id: TextureId, n: usize, cols: usize, rows: usize, r: Rect, c: Color) {
        let uv = box_at((n % cols) as f32, (n / cols) as f32, 1., 1.).shrink(0.038);
        let uv = Rect::from_min_max(
            pt(uv.min.x / (cols as f32), uv.min.y / (rows as f32)),
            pt(uv.max.x / (cols as f32), uv.max.y / (rows as f32)),
        );
        self.flat(r.expand(1.), SHADE);
        self.p().image(id, r, uv, Color::WHITE);
        self.border(r, 2., alpha(SHADE, 206));
        self.border(r.expand(1.), 1.25, c);
    }
    pub fn spell(&self, spell: &Spell, r: Rect) {
        let gifted = spell.talent.is_some();
        self.icon(&spell.sheet, spell.icon, r, if gifted { GOLD } else { RIM });
    }
    pub fn icon(&self, sheet: &str, index: usize, r: Rect, c: Color) {
        match sheet {
            "spells" => return self.tile(self.art.spells.id(), index, 5, 4, r, c),
            "heroics" => return self.tile(self.art.heroics.id(), index, 4, 4, r, c),
            "arts" => return self.tile(self.art.arts.id(), index, 4, 4, r, c),
            _ => {}
        }
        let key = if sheet.is_empty() { "items" } else { sheet };
        let (image, side) = &self.art.catalog[key];
        self.tile(image.id(), index, *side, *side, r, c)
    }
    pub fn item(&self, it: &Item, r: Rect) {
        self.item_for(it, r, self.class)
    }
    pub fn item_for(&self, it: &Item, r: Rect, class: usize) {
        #[cfg(test)]
        SEEN.with_borrow_mut(|v| v.push((format!("item {}", it.name), r)));
        let c = hex(&self.rules.colors[it.q]);
        let icon = if it.sheet == "supplies" && it.icon == 12 {
            if class >= 4 {
                self.icon("implements", (class - 4) * 4 + 3, r, c);
                return;
            }
            it.icon + class
        } else {
            it.icon
        };
        self.icon(&it.sheet, icon, r, c)
    }
    pub fn hint(
        &mut self,
        rect: Rect,
        title: impl Into<String>,
        desc: impl Into<String>,
        c: Color,
    ) {
        if self.under(rect) {
            self.tip = Some(Tip::new(title, desc, c));
            self.busy = true
        }
    }
    pub fn tooltip(&mut self) {
        let (Some(pos), Some(tip)) = (self.pointer, self.tip.take()) else {
            return;
        };
        let (w, pad) = (if tip.lead.is_empty() { 325. } else { 356. }, 13.);
        let lay = |text: String, size: f32, c: Color| {
            (!text.is_empty()).then(|| self.p().layout(text, body(size), c, w - 2. * pad))
        };
        let parts = [
            (lay(tip.lead, 14.5, WHITE), 6., WHITE),
            (lay(tip.text, 16., PALE), 9., PALE),
            (lay(tip.foot, 14., GREEN), 0., GREEN),
        ];
        let h = parts.iter().fold(56., |h, (g, gap, _)| {
            h + g.as_ref().map_or(0., |g| g.size().y + gap)
        }) - 7.;
        let gap = if self.busy { 18. } else { 51. };
        let x = if pos.x + w + gap > self.screen.right() - 5. {
            pos.x - w - 18.
        } else {
            pos.x + gap
        };
        let y = if pos.y + h + 16. > self.screen.bottom() {
            pos.y - h - 9.
        } else {
            pos.y + 15.
        };
        let rect = box_at(x, y.max(5.), w, h);
        self.panel(rect);
        self.title(rect.min + v(pad, 24.), LEFT, tip.title, 17., tip.color);
        let mut y = rect.top() + 41.;
        for (galley, gap, color) in parts {
            if let Some(galley) = galley {
                let h = galley.size().y;
                self.p().galley(pt(rect.left() + pad, y), galley, color);
                y += h + gap;
            }
        }
    }
    /// The whole truth about a spell, with the numbers this hero casts it at.
    pub fn spell_tip(
        &mut self,
        rect: Rect,
        spell: &Spell,
        resource: &str,
        rank: usize,
        own: Option<&Lesson>,
        foot: impl Into<String>,
    ) {
        if !self.under(rect) {
            return;
        }
        let plain = spell.plain();
        let numbers = own.unwrap_or(&plain);
        let mut text = if own.is_some() {
            spell.describe(own)
        } else {
            spell.rank(rank.max(1)).text.clone()
        };
        if spell.reflex {
            text += "\nCan be used at any moment, even while casting.";
        } else if spell.mobile > 0. && spell.cast + spell.channel > 0. {
            text += "\nCan be cast while moving.";
        }
        self.busy = true;
        self.tip = Some(Tip {
            title: if rank > 0 {
                spell.title(rank)
            } else {
                spell.name.clone()
            },
            lead: format!(
                "{}\n{}",
                spell.terms(numbers, resource),
                spell.reach(numbers)
            ),
            text,
            foot: foot.into(),
            color: GOLD,
        });
    }
    pub fn ability_tip(&mut self, rect: Rect, c: usize, spec: usize, i: usize) {
        let rules = self.rules;
        let spell = &rules.paths[c][spec].spells[i];
        let resource = &rules.classes[c].resource.name;
        let foot = format!("Learned at level {}", spell.level);
        self.spell_tip(rect, spell, resource, 0, None, foot)
    }
    /// A talent, now and with one more point.
    pub fn note(
        &mut self,
        rect: Rect,
        title: &str,
        lead: String,
        text: String,
        foot: String,
        color: Color,
    ) {
        if self.under(rect) {
            self.busy = true;
            self.tip = Some(Tip {
                title: title.into(),
                lead,
                text,
                foot,
                color,
            })
        }
    }
}
