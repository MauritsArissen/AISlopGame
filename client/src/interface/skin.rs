//! Visual vocabulary shared by the entrance, unit frames and journals.
use crate::{
    actors::Look,
    assets::Assets,
    content::{Item, Lesson, Rules, Specialization, Spell, Tint},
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
// Shapes of the painted pieces, as tools/art/kit.py prints them: corners in
// texels, openings as a share of half the picture.
const FRAME: f32 = 72.;
const BUTTON: f32 = 40.;
const PLAQUE: f32 = 112.;
const SLOT: f32 = 20.;
const TRAY: f32 = 24.;
const RING: f32 = 0.721;
const MEDALLION: f32 = 0.791;
const DIVIDER: f32 = 0.2;
const CARD: f32 = 34.;
/// Every class and every path has a painting behind its talents.
pub const PATHS: [&str; 16] = [
    "sunwarden",
    "dawnguard",
    "highnoon",
    "weaver",
    "riftbreaker",
    "cinderheart",
    "thornkeeper",
    "barkhide",
    "briarcaller",
    "wildheart",
    "fletcher",
    "hornet",
    "deadeye",
    "shadehand",
    "redhand",
    "apothecary",
];
/// The worn rim of a sheet of paper.
pub const SHEET_EDGE: f32 = 70.;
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
/// The hand that fills quest books and letters.
pub fn script(size: f32) -> FontId {
    FontId::new(size, FontFamily::Name("Page".into()))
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
/// The painted pieces every window, bar and button is put together from.
pub struct Kit {
    pub header: TextureHandle,
    pub close: TextureHandle,
    pub tab_on: TextureHandle,
    pub tab_off: TextureHandle,
    pub card: TextureHandle,
    pub card_on: TextureHandle,
    pub check_on: TextureHandle,
    pub check_off: TextureHandle,
    pub knob: TextureHandle,
    pub arrow: TextureHandle,
    pub scroll: TextureHandle,
    pub sheet: TextureHandle,
    pub banner: TextureHandle,
    pub mark_new: TextureHandle,
    pub mark_done: TextureHandle,
    pub emblems: TextureHandle,
    pub slots: TextureHandle,
    pub alcove: TextureHandle,
    /// The name of the game.
    pub logo: TextureHandle,
    /// What hangs behind the talents of every class and path, by its name.
    pub paths: HashMap<String, TextureHandle>,
    frame: TextureHandle,
    leather: TextureHandle,
    plaque: TextureHandle,
    red: TextureHandle,
    blue: TextureHandle,
    slot: TextureHandle,
    ring: TextureHandle,
    medallion: TextureHandle,
    cap: TextureHandle,
    tray: TextureHandle,
    badge: TextureHandle,
    fill: TextureHandle,
    divider: TextureHandle,
}
/// One way across a piece: where it lands on screen and what part of the
/// picture goes there.
type Strip = (f32, f32, f32, f32);
/// Corners keep their shape. What lies between them repeats.
fn strips(from: f32, to: f32, edge: f32, cut: f32, middle: f32) -> Vec<Strip> {
    let (a, b) = (from + edge, to - edge);
    let n = ((b - a) / middle.max(1.)).round().clamp(1., 24.) as usize;
    let step = (b - a) / n as f32;
    let mut all = vec![(from, a, 0., cut)];
    all.extend((0..n).map(|i| {
        let x = a + step * i as f32;
        (x, x + step, cut, 1. - cut)
    }));
    all.push((b, to, 1. - cut, 1.));
    all
}
pub struct Art {
    pub kit: Kit,
    pub haven: TextureHandle,
    /// Every sheet of icons with its columns and rows.
    pub catalog: HashMap<String, (TextureHandle, [usize; 2])>,
    pub chimevale: TextureHandle,
    pub bellhaven: TextureHandle,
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
            Tint::Violet => 0xa77bff,
            Tint::Lime => 0xc3e84a,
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
/// The text and heading faces, from this computer. The drawings of the
/// interface itself come later, with the art.
pub fn typefaces(ctx: &Context) {
    let mut fonts = egui::FontDefinitions::default();
    let ui = FontFamily::Proportional;
    let heading = FontFamily::Name("Book".into());
    for (family, name, paths) in [
        (
            ui.clone(),
            "UI",
            [
                "C:/Windows/Fonts/segoeui.ttf",
                "C:/Windows/Fonts/tahoma.ttf",
                "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
            ],
        ),
        (
            heading,
            "Display",
            [
                "C:/Windows/Fonts/palab.ttf",
                "C:/Windows/Fonts/georgiab.ttf",
                "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf",
            ],
        ),
        (
            FontFamily::Name("Page".into()),
            "Page",
            [
                "C:/Windows/Fonts/pala.ttf",
                "C:/Windows/Fonts/georgia.ttf",
                "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf",
            ],
        ),
    ] {
        let mut fallback = fonts.families[&ui].clone();
        let found = paths.iter().find_map(|p| Some((*p, std::fs::read(p).ok()?)));
        if let Some((path, data)) = found {
            // Palatino hangs high in its line and Segoe low, so capitals of
            // both are brought to the middle.
            let sinks = if path.contains("/pala") {
                0.29
            } else if path.contains("/segoe") {
                -0.08
            } else {
                0.
            };
            let data = egui::FontData::from_owned(data).tweak(egui::FontTweak {
                y_offset_factor: sinks,
                ..Default::default()
            });
            fonts.font_data.insert(name.to_string(), data.into());
            fallback.insert(0, name.to_string())
        }
        fonts.families.insert(family, fallback);
    }
    ctx.set_fonts(fonts);
}
impl Art {
    pub fn load(ctx: &Context, assets: &Assets) -> anyhow::Result<Self> {
        typefaces(ctx);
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
        let manifest: HashMap<String, [usize; 2]> = serde_json::from_slice(&assets.get("item-art")?)?;
        let mut catalog = HashMap::with_capacity(manifest.len());
        for (name, n) in manifest {
            let texture = read(&format!("icons/{name}.png"))?;
            catalog.insert(name, (texture, n));
        }
        let piece = |name: &str| read(&format!("interface/{name}"));
        Ok(Self {
            kit: Kit {
                header: piece("header.png")?,
                close: piece("close.png")?,
                tab_on: piece("tab-on.png")?,
                tab_off: piece("tab-off.png")?,
                card: piece("card.png")?,
                card_on: piece("card-on.png")?,
                check_on: piece("check-on.png")?,
                check_off: piece("check-off.png")?,
                knob: piece("knob.png")?,
                arrow: piece("arrow.png")?,
                scroll: piece("scroll.png")?,
                sheet: piece("sheet.png")?,
                banner: piece("banner.png")?,
                mark_new: piece("mark-new.png")?,
                mark_done: piece("mark-done.png")?,
                emblems: piece("emblems.jpg")?,
                slots: piece("slots.jpg")?,
                alcove: piece("alcove.jpg")?,
                logo: piece("logo.png")?,
                paths: PATHS
                    .iter()
                    .map(|key| Ok((key.to_string(), piece(&format!("paths/{key}.jpg"))?)))
                    .collect::<anyhow::Result<_>>()?,
                frame: piece("frame.png")?,
                leather: piece("leather.jpg")?,
                plaque: piece("plaque.png")?,
                red: piece("button-red.png")?,
                blue: piece("button-blue.png")?,
                slot: piece("slot.png")?,
                ring: piece("ring.png")?,
                medallion: piece("medallion.png")?,
                cap: piece("cap-left.png")?,
                tray: piece("bar.png")?,
                badge: piece("badge.png")?,
                fill: piece("fill.jpg")?,
                divider: piece("divider.png")?,
            },
            catalog,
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
    /// Lay a painted piece over a box of any size. `cut` is the width of its
    /// corners in the picture and `edge` their width on screen.
    fn piece(&self, pic: &TextureHandle, r: Rect, cut: f32, edge: f32, hollow: bool, c: Color) {
        let size = pic.size_vec2();
        let edge = edge.min(r.width() * 0.5).min(r.height() * 0.5);
        let scale = edge / cut;
        let across = strips(
            r.left(),
            r.right(),
            edge,
            cut / size.x,
            (size.x - 2. * cut) * scale,
        );
        let down = strips(
            r.top(),
            r.bottom(),
            edge,
            cut / size.y,
            (size.y - 2. * cut) * scale,
        );
        let mut m = Mesh::with_texture(pic.id());
        for (j, &(y0, y1, v0, v1)) in down.iter().enumerate() {
            for (i, &(x0, x1, u0, u1)) in across.iter().enumerate() {
                let inside = i > 0 && j > 0 && i + 1 < across.len() && j + 1 < down.len();
                if inside && hollow {
                    continue;
                }
                m.add_rect_with_uv(
                    Rect::from_min_max(pt(x0, y0), pt(x1, y1)),
                    Rect::from_min_max(pt(u0, v0), pt(u1, v1)),
                    c,
                );
            }
        }
        self.p().add(m);
    }
    /// Pull a plain board to any length. Its ends are cut off straight.
    pub fn stretch(&self, pic: &TextureHandle, r: Rect, c: Color) {
        let uv = Rect::from_min_max(pt(0.1, 0.), pt(0.9, 1.));
        self.p().image(pic.id(), r, uv, c);
    }
    /// Keep the left and right end of a piece in shape. `cut` is their share
    /// of its width.
    pub fn sides(&self, pic: &TextureHandle, r: Rect, cut: f32, c: Color) {
        let size = pic.size_vec2();
        let end = (cut * size.x * r.height() / size.y).min(r.width() * 0.5);
        let mut m = Mesh::with_texture(pic.id());
        for (x0, x1, u0, u1) in [
            (r.left(), r.left() + end, 0., cut),
            (r.left() + end, r.right() - end, cut, 1. - cut),
            (r.right() - end, r.right(), 1. - cut, 1.),
        ] {
            m.add_rect_with_uv(
                Rect::from_min_max(pt(x0, r.top()), pt(x1, r.bottom())),
                Rect::from_min_max(pt(u0, 0.), pt(u1, 1.)),
                c,
            );
        }
        self.p().add(m);
    }
    /// The same for a grip that stands upright.
    pub fn upright(&self, pic: &TextureHandle, r: Rect, c: Color) {
        let size = pic.size_vec2();
        let end = (0.2 * size.y * r.width() / size.x).min(r.height() * 0.3);
        let mut m = Mesh::with_texture(pic.id());
        for (y0, y1, v0, v1) in [
            (r.top(), r.top() + end, 0., 0.2),
            (r.top() + end, r.bottom() - end, 0.2, 0.8),
            (r.bottom() - end, r.bottom(), 0.8, 1.),
        ] {
            m.add_rect_with_uv(
                Rect::from_min_max(pt(r.left(), y0), pt(r.right(), y1)),
                Rect::from_min_max(pt(0., v0), pt(1., v1)),
                c,
            );
        }
        self.p().add(m);
    }
    /// The plate of a row, of any size.
    pub fn plate(&self, pic: &TextureHandle, r: Rect, c: Color) {
        self.piece(pic, r, CARD, (r.height() * 0.3).min(11.), false, c);
    }
    pub fn nine(&self, pic: &TextureHandle, r: Rect, cut: f32, edge: f32) {
        self.piece(pic, r, cut, edge, false, Color::WHITE);
    }
    /// A whole picture in a box.
    pub fn stamp(&self, pic: &TextureHandle, r: Rect, c: Color) {
        self.p().image(pic.id(), r, UV, c);
    }
    /// Dark leather behind words, shaded from top to bottom.
    pub fn leather(&self, r: Rect, top: Color, bot: Color) {
        const TILE: f32 = 360.;
        let mut m = Mesh::with_texture(self.art.kit.leather.id());
        let shade = |y: f32| {
            let k = ((y - r.top()) / r.height().max(1.)).clamp(0., 1.);
            Color::from(egui::lerp(
                egui::Rgba::from(top)..=egui::Rgba::from(bot),
                k,
            ))
        };
        let mut y = r.top();
        while y < r.bottom() {
            let h = TILE.min(r.bottom() - y);
            let mut x = r.left();
            while x < r.right() {
                let w = TILE.min(r.right() - x);
                let first = m.vertices.len() as u32;
                for (dx, dy) in [(0., 0.), (w, 0.), (w, h), (0., h)] {
                    m.vertices.push(Vertex {
                        pos: pt(x + dx, y + dy),
                        uv: pt(dx / TILE, dy / TILE),
                        color: shade(y + dy),
                    });
                }
                m.indices
                    .extend([0, 1, 2, 0, 2, 3].map(|i: u32| i + first));
                x += w;
            }
            y += h;
        }
        self.p().add(m);
    }
    fn drop_shadow(&self, r: Rect) {
        for d in [12., 8., 5., 3.] {
            self.p().rect_filled(
                r.expand(d).translate(v(0., 3.)),
                5.,
                Color::from_black_alpha(42),
            );
        }
    }
    pub fn panel(&mut self, r: Rect) {
        self.block(r);
        self.drop_shadow(r);
        self.leather(r, rgb(0xffffff), rgb(0xa9adb8));
        self.gradient(
            box_at(r.left() + 3., r.top() + 3., r.width() - 6., 67.),
            alpha(rgb(0x704932), 62),
            Color::TRANSPARENT,
            false,
        );
        self.frame(r);
    }
    pub fn frame(&self, r: Rect) {
        let corner = (r.width().min(r.height()) * 0.2).clamp(17., 48.);
        self.piece(
            &self.art.kit.frame,
            r.expand(corner * 0.15),
            FRAME,
            corner,
            true,
            Color::WHITE,
        );
    }
    /// The low tray that holds keys.
    pub fn tray(&mut self, r: Rect) {
        self.block(r);
        self.drop_shadow(r);
        self.leather(r, rgb(0xd7dae2), rgb(0x8f939e));
        self.piece(&self.art.kit.tray, r.expand(3.), TRAY, 9., true, Color::WHITE);
    }
    /// A small plate behind a name, a bar or a line of advice.
    pub fn slate(&self, r: Rect, lit: bool) {
        self.p()
            .rect_filled(r.expand(3.), 5., Color::from_black_alpha(120));
        self.leather(r, rgb(0xe6e8ee), rgb(0x9a9ea9));
        let c = if lit { Color::WHITE } else { rgb(0xd8d2c8) };
        self.piece(&self.art.kit.slot, r.expand(2.), SLOT, 9., true, c);
    }
    /// The bird that guards an end of the action bar.
    pub fn guardian(&self, foot: Pos2, size: f32, mirrored: bool) {
        let r = if mirrored {
            Rect::from_min_max(foot - v(0., size), foot + v(size, 0.))
        } else {
            Rect::from_min_max(foot - v(size, size), foot)
        };
        let uv = if mirrored {
            Rect::from_min_max(pt(1., 0.), pt(0., 1.))
        } else {
            UV
        };
        self.p()
            .image(self.art.kit.cap.id(), r, uv, Color::WHITE);
    }
    /// A name plate, as wide as what it says.
    pub fn plaque(&self, r: Rect) {
        // Its ends keep their shape, only the board between them grows.
        let pic = &self.art.kit.plaque;
        let size = pic.size_vec2();
        let end = (PLAQUE * r.height() / size.y).min(r.width() * 0.5);
        let mut m = Mesh::with_texture(pic.id());
        let cut = PLAQUE / size.x;
        for (x0, x1, u0, u1) in [
            (r.left(), r.left() + end, 0., cut),
            (r.left() + end, r.right() - end, cut, 1. - cut),
            (r.right() - end, r.right(), 1. - cut, 1.),
        ] {
            m.add_rect_with_uv(
                Rect::from_min_max(pt(x0, r.top()), pt(x1, r.bottom())),
                Rect::from_min_max(pt(u0, 0.), pt(u1, 1.)),
                Color::WHITE,
            );
        }
        self.p().add(m);
    }
    /// An empty place for an item or an ability.
    pub fn socket(&self, r: Rect) {
        self.piece(
            &self.art.kit.slot,
            r.expand(1.),
            SLOT,
            (r.width() * 0.2).min(10.),
            false,
            Color::WHITE,
        );
    }
    /// The rim of the small map around a circle.
    pub fn ring(&self, p: Pos2, radius: f32) {
        let half = radius / RING;
        self.stamp(
            &self.art.kit.ring,
            Rect::from_center_size(p, Vec2::splat(half * 2.)),
            Color::WHITE,
        );
    }
    pub fn badge(&self, p: Pos2, radius: f32, c: Color) {
        self.stamp(
            &self.art.kit.badge,
            Rect::from_center_size(p, Vec2::splat(radius * 2.)),
            c,
        );
    }
    /// The brushwork inside a bar, in any colour.
    pub fn liquid(&self, r: Rect, top: Color, bot: Color) {
        let mut m = Mesh::with_texture(self.art.kit.fill.id());
        let wide = (r.width() / r.height().max(1.) / 9.).clamp(0.02, 1.);
        for (x, y, u, w, c) in [
            (r.left(), r.top(), 0., 0., top),
            (r.right(), r.top(), wide, 0., top),
            (r.right(), r.bottom(), wide, 1., bot),
            (r.left(), r.bottom(), 0., 1., bot),
        ] {
            m.vertices.push(Vertex {
                pos: pt(x, y),
                uv: pt(u, w),
                color: c,
            });
        }
        m.indices.extend([0, 1, 2, 0, 2, 3]);
        self.p().add(m);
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
        // The line tapers as far as it must. Its ornament keeps its shape.
        let pic = &self.art.kit.divider;
        let size = pic.size_vec2();
        let h = 17.;
        let middle = (DIVIDER * size.x * h / size.y).min(w * 0.5);
        let (left, right) = (x + (w - middle) * 0.5, x + (w + middle) * 0.5);
        let (a, b) = (0.5 - DIVIDER * 0.5, 0.5 + DIVIDER * 0.5);
        let mut m = Mesh::with_texture(pic.id());
        for (x0, x1, u0, u1) in [(x, left, 0., a), (left, right, a, b), (right, x + w, b, 1.)] {
            m.add_rect_with_uv(
                Rect::from_min_max(pt(x0, y + 0.6 - h * 0.5), pt(x1, y + 0.6 + h * 0.5)),
                Rect::from_min_max(pt(u0, 0.), pt(u1, 1.)),
                Color::WHITE,
            );
        }
        self.p().add(m);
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
    /// Words that stand in the world itself, with a dark edge all around.
    pub fn edged(&self, p: Pos2, align: Align2, text: impl AsRef<str>, font: FontId, c: Color) -> Rect {
        let thick = (font.size * 0.075).clamp(1., 2.);
        let g = self.p().layout_no_wrap(text.as_ref().to_owned(), font, c);
        let r = align.anchor_size(p, g.size());
        for (x, y) in [(-1., 0.), (1., 0.), (0., -1.), (0., 1.), (0.8, 0.8), (-0.7, 0.8)] {
            self.p().galley_with_override_text_color(
                r.min + v(x, y) * thick,
                g.clone(),
                Color::from_black_alpha(200),
            );
        }
        self.p().galley(r.min, g, c);
        #[cfg(test)]
        SEEN.with_borrow_mut(|v| v.push((text.as_ref().to_owned(), r)));
        r
    }
    /// Shade behind words over the world. It thins out over `rim` on every
    /// side, so nobody sees where it ends.
    pub fn haze(&self, r: Rect, rim: f32, strength: u8) {
        // Straight slopes would show where they begin, so each side takes a
        // few steps of a soft curve.
        const STEPS: usize = 5;
        const SIDE: usize = 2 * STEPS + 2;
        let along = |low: f32, high: f32| {
            let rim = rim.min((high - low) * 0.5);
            std::array::from_fn::<_, SIDE, _>(|i| {
                let near = i.min(SIDE - 1 - i) as f32 / STEPS as f32;
                let at = if i <= STEPS { low + rim * near } else { high - rim * near };
                (at, near * near * (3. - 2. * near))
            })
        };
        let xs = along(r.left(), r.right());
        let ys = along(r.top(), r.bottom());
        let mut m = Mesh::default();
        for (j, (y, down)) in ys.into_iter().enumerate() {
            for (i, (x, across)) in xs.into_iter().enumerate() {
                let c = alpha(SHADE, (strength as f32 * down * across) as u8);
                m.colored_vertex(pt(x, y), c);
                if i > 0 && j > 0 {
                    let n = (j * SIDE + i) as u32;
                    let above = n - SIDE as u32;
                    m.add_triangle(above - 1, above, n);
                    m.add_triangle(above - 1, n, n - 1);
                }
            }
        }
        self.p().add(m);
    }
    pub fn width(&self, text: &str, font: FontId) -> f32 {
        self.p()
            .layout_no_wrap(text.to_owned(), font, WHITE)
            .size()
            .x
    }
    /// The size at which a caption still fits next to its neighbours.
    pub fn fit(&self, text: &str, size: f32, room: f32) -> f32 {
        let width = self.width(text, serif(size));
        (size * (room / width.max(1.)).min(1.)).max(size * 0.6)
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
        let pressed = hovered && res.is_pointer_button_down_on();
        let pic = if primary && enabled {
            &self.art.kit.red
        } else {
            &self.art.kit.blue
        };
        let tint = if !enabled {
            rgb(0x7f828a)
        } else if pressed {
            rgb(0xb5b0a8)
        } else if hovered {
            Color::WHITE
        } else {
            rgb(0xe2dfda)
        };
        let edge = (r.height() * 0.34).min(13.);
        self.piece(pic, r.expand(1.5), BUTTON, edge, false, tint);
        if hovered && !pressed {
            self.p()
                .rect_filled(r.shrink(2.5), 2., alpha(GOLD, 30));
        }
        self.title(
            r.center() - v(0., 0.5),
            CENTER,
            text,
            self.fit(text, (r.height() * 0.43).clamp(12., 17.), r.width() - 14.),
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
        self.medal(p, r);
        // The rim also warns. Gold is the metal itself.
        if rim != GOLD {
            self.p().circle_stroke(p, r + 0.5, (2.2, rim));
        }
    }
    /// The brass ring around a round picture.
    pub fn medal(&self, p: Pos2, r: f32) {
        let half = r / MEDALLION;
        self.stamp(
            &self.art.kit.medallion,
            Rect::from_center_size(p, Vec2::splat(half * 2.)),
            Color::WHITE,
        );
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
    pub fn sheet(&self, name: &str) -> (TextureId, usize, usize) {
        let key = if name.is_empty() { "items" } else { name };
        let (image, [cols, rows]) = &self.art.catalog[key];
        (image.id(), *cols, *rows)
    }
    pub fn icon(&self, sheet: &str, index: usize, r: Rect, c: Color) {
        let (id, cols, rows) = self.sheet(sheet);
        self.tile(id, index, cols, rows, r, c)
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
        let pad = 12.;
        let most = if tip.lead.is_empty() { 300. } else { 330. };
        let lay = |text: String, font: FontId, c: Color| {
            (!text.is_empty()).then(|| self.p().layout(text, font, c, most - 2. * pad))
        };
        let parts = [
            (lay(tip.title, serif(16.), tip.color), 5., tip.color),
            (lay(tip.lead, body(13.5), WHITE), 6., WHITE),
            (lay(tip.text, body(14.5), PALE), 8., PALE),
            (lay(tip.foot, body(13.), GREEN), 0., GREEN),
        ];
        let laid = parts.iter().filter_map(|(g, gap, _)| Some((g.as_ref()?.size(), gap)));
        let size = laid.fold(Vec2::ZERO, |size, (part, gap)| {
            v(size.x.max(part.x), size.y + part.y + gap)
        });
        let (w, h) = (size.x.max(120.) + 2. * pad, size.y + 2. * pad - 4.);
        let gap = if self.busy { 18. } else { 51. };
        let x = if pos.x + w + gap > self.screen.right() - 5. {
            (pos.x - w - 14.).max(5.)
        } else {
            pos.x + gap
        };
        let y = if pos.y + h + 16. > self.screen.bottom() {
            pos.y - h - 9.
        } else {
            pos.y + 15.
        };
        let rect = box_at(x, y.max(5.), w, h);
        self.drop_shadow(rect);
        self.leather(rect, Color::WHITE, rgb(0xb9bcc6));
        self.flat(rect, alpha(SHADE, 70));
        self.border(rect.expand(1.), 1.6, BRASS);
        self.border(rect.shrink(1.5), 1., alpha(RIM, 90));
        let mut y = rect.top() + pad - 3.;
        for (galley, gap, color) in parts {
            if let Some(galley) = galley {
                let h = galley.size().y;
                let at = pt(rect.left() + pad, y);
                self.p().galley_with_override_text_color(at + v(0., 1.2), galley.clone(), Color::BLACK);
                self.p().galley(at, galley, color);
                y += h + gap;
            }
        }
    }
    /// The whole truth about a spell. With a hero at hand it names the numbers
    /// they cast it at and what it costs them.
    pub fn spell_tip(
        &mut self,
        rect: Rect,
        spell: &Spell,
        path: &Specialization,
        own: Option<(&Lesson, f32)>,
        foot: impl Into<String>,
    ) {
        if !self.under(rect) {
            return;
        }
        let plain = spell.plain();
        let (numbers, mana) = own.unwrap_or((&plain, 0.));
        let mut text = spell.describe(own.map(|v| v.0));
        if spell.reflex {
            text += "\nCan be used at any moment, even while casting.";
        } else if spell.mobile > 0. && spell.cast + spell.channel > 0. {
            text += "\nCan be cast while moving.";
        }
        let mut lead = spell.terms(numbers, path, mana);
        if !spell.passive {
            lead += &format!("\n{}", spell.reach(numbers));
        }
        self.busy = true;
        self.tip = Some(Tip {
            title: spell.name.clone(),
            lead,
            text,
            foot: foot.into(),
            color: GOLD,
        });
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
