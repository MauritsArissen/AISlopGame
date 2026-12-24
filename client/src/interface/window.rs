//! What every window is made of: a shell with a title rail, tabs that hang
//! from its lower edge, rows, sheets of paper and the small controls on them.
//! A window says how large it would like to be. The layout decides how much
//! room there is, so each of them has to cope with less.
use super::{controller::Panel, hud::Hud, layout, skin::*};
use crate::{actors::Look, content::Item, game::Game};
use egui::{Response, TextureHandle};

/// Height of the rail that carries the title.
pub(super) const RAIL: f32 = 44.;
/// From the rim of a window to what is in it.
pub(super) const EDGE: f32 = 18.;
/// Dark ink on paper.
pub const INK: Color = rgb(0x2e2218);
pub const FADED: Color = rgb(0x6d5439);
pub const RED_INK: Color = rgb(0x8a1f17);
pub const GREEN_INK: Color = rgb(0x2f6134);

/// The painted signs of the windows, in the order of their sheet.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Sign {
    Hero,
    Bag,
    Scroll,
    Book,
    Tree,
    Tools,
    Seal,
    Hands,
    Map,
    Cog,
    Lexicon,
    Letter,
    Coins,
    Swords,
    Hourglass,
    Lantern,
}
/// The picture in the corner of a window tells what or whom it is about.
pub enum Emblem<'a> {
    Sign(Sign),
    Face(&'a Look),
    Thing(&'a Item),
}
impl Panel {
    pub(super) fn sign(self) -> Sign {
        match self {
            Self::Hero | Self::Inspect | Self::Mirror => Sign::Hero,
            Self::Bags | Self::Dossier | Self::Vault => Sign::Bag,
            Self::Journal => Sign::Scroll,
            Self::Book => Sign::Book,
            Self::Trades => Sign::Tools,
            Self::Guild => Sign::Seal,
            Self::Guide => Sign::Lexicon,
            Self::Social => Sign::Hands,
            Self::Map => Sign::Map,
            Self::Menu | Self::None => Sign::Cog,
            Self::Shop => Sign::Coins,
            Self::Talk => Sign::Letter,
            Self::Paths => Sign::Lantern,
        }
    }
}

impl Ink<'_> {
    /// One painted sign, square.
    pub fn sign(&self, sign: Sign, r: Rect, c: Color) {
        let i = sign as usize;
        let uv = box_at((i % 4) as f32, (i / 4) as f32, 1., 1.).shrink(0.04);
        let uv = Rect::from_min_max(
            pt(uv.min.x * 0.25, uv.min.y * 0.25),
            pt(uv.max.x * 0.25, uv.max.y * 0.25),
        );
        self.p().image(self.art.kit.emblems.id(), r, uv, c);
    }
    /// The golden sign over somebody with a quest.
    pub fn mark(&self, mark: &str, at: Pos2, size: f32) {
        let pic = if mark == "?" {
            &self.art.kit.mark_done
        } else {
            &self.art.kit.mark_new
        };
        let shape = pic.size_vec2();
        let size = v(size * shape.x / shape.y, size);
        self.stamp(pic, Rect::from_center_size(at, size), Color::WHITE);
    }
    /// A round picture in a brass ring.
    fn emblem(&mut self, emblem: Emblem, at: Pos2, r: f32) {
        match emblem {
            Emblem::Face(look) => return self.portrait(look, at, r, GOLD),
            Emblem::Sign(sign) => {
                let i = sign as usize;
                let cell = v((i % 4) as f32, (i / 4) as f32);
                self.disc(self.art.kit.emblems.id(), cell, v(4., 4.), at, r);
            }
            Emblem::Thing(item) => {
                let (id, cols, rows) = self.sheet(&item.sheet);
                let cell = v((item.icon % cols) as f32, (item.icon / cols) as f32);
                self.disc(id, cell, v(cols as f32, rows as f32), at, r);
            }
        }
        self.medal(at, r);
    }
    /// A round piece out of one tile of a sheet.
    fn disc(&self, id: TextureId, cell: Vec2, tiles: Vec2, at: Pos2, r: f32) {
        self.p().circle_filled(at, r + 3., SHADE);
        let mut m = Mesh::with_texture(id);
        for i in 0..48_u32 {
            let d = Vec2::angled(std::f32::consts::TAU * i as f32 / 48.);
            m.vertices.push(egui::epaint::Vertex {
                pos: at + d * r,
                uv: ((cell + v(0.5, 0.5) + d * 0.46) / tiles).to_pos2(),
                color: Color::WHITE,
            });
            if i >= 2 {
                m.add_triangle(0, i - 1, i)
            }
        }
        self.p().add(m);
    }
    /// The shell of a window. True when somebody closes it.
    pub fn window(&mut self, r: Rect, title: &str, emblem: Emblem) -> bool {
        self.panel(r);
        let rail = box_at(r.left() + 2., r.top() + 2., r.width() - 4., RAIL);
        self.stretch(&self.art.kit.header, rail, Color::WHITE);
        self.frame(r);
        self.title(
            pt(r.center().x, rail.center().y - 1.),
            CENTER,
            title,
            19.,
            GOLD,
        );
        self.emblem(emblem, r.min + v(25., 23.), 25.);
        self.shut(pt(r.right() - 25., rail.center().y))
    }
    /// The enamel button that closes something.
    pub fn shut(&mut self, at: Pos2) -> bool {
        let r = Rect::from_center_size(at, v(27., 27.));
        let res = self.sense(r, false);
        #[cfg(test)]
        SEEN.with_borrow_mut(|v| v.push(("×".into(), r)));
        self.knock(&self.art.kit.close, r, &res);
        res.clicked()
    }
    /// A small painted button that gives way under the finger.
    fn knock(&self, pic: &TextureHandle, r: Rect, res: &Response) {
        let (r, c) = if res.is_pointer_button_down_on() {
            (r.shrink(1.), rgb(0xb9b2a8))
        } else if res.hovered() {
            (r.expand(1.), Color::WHITE)
        } else {
            (r, rgb(0xe3ddd2))
        };
        self.stamp(pic, r, c);
    }
    /// Turn a page: a brass arrow to the left or the right.
    pub fn turner(&mut self, at: Pos2, ahead: bool, able: bool) -> bool {
        let r = Rect::from_center_size(at, v(28., 28.));
        let res = self.sense(r, false);
        #[cfg(test)]
        SEEN.with_borrow_mut(|v| v.push((if ahead { "›" } else { "‹" }.into(), r)));
        let uv = if ahead {
            UV
        } else {
            Rect::from_min_max(pt(1., 0.), pt(0., 1.))
        };
        let c = match (able, res.is_pointer_button_down_on(), res.hovered()) {
            (false, _, _) => rgb(0x5c5f66),
            (_, true, _) => rgb(0xb9b2a8),
            (_, _, true) => Color::WHITE,
            _ => rgb(0xe3ddd2),
        };
        self.p().image(self.art.kit.arrow.id(), r, uv, c);
        able && res.clicked()
    }
    /// Tabs along the lower edge of a window. Returns the one just chosen.
    pub fn tabs(&mut self, r: Rect, names: &[&str], on: usize) -> Option<usize> {
        let mut chosen = None;
        let mut x = r.left() + 26.;
        for (i, name) in names.iter().enumerate() {
            let text = self
                .p()
                .layout_no_wrap((*name).to_owned(), serif(14.), GOLD)
                .size()
                .x;
            let tab = box_at(x, r.bottom() - 1., text + 34., 29.);
            x += tab.width() + 4.;
            let res = self.sense(tab, false);
            let lit = i == on;
            let pic = if lit {
                &self.art.kit.tab_on
            } else {
                &self.art.kit.tab_off
            };
            let c = if lit || res.hovered() {
                Color::WHITE
            } else {
                rgb(0xcfc9be)
            };
            self.sides(pic, tab, 0.13, c);
            let c = if lit { PALE } else { GOLD };
            self.title(tab.center() - v(0., 1.), CENTER, name, 14., c);
            if res.clicked() && !lit {
                chosen = Some(i)
            }
        }
        chosen
    }
    /// The plate under one row of a list.
    pub fn card(&self, r: Rect, on: bool, hovered: bool) {
        let pic = if on {
            &self.art.kit.card_on
        } else {
            &self.art.kit.card
        };
        let c = if on || hovered {
            Color::WHITE
        } else {
            rgb(0xc4c6cb)
        };
        self.plate(pic, r, c);
    }
    /// A sheet of paper to read from. Text on it is written with `write`.
    pub fn paper(&self, r: Rect) {
        self.p()
            .rect_filled(r.expand(1.).translate(v(0., 2.)), 3., alpha(SHADE, 130));
        let edge = (r.width().min(r.height()) * 0.12).clamp(10., 30.);
        self.nine(&self.art.kit.sheet, r, SHEET_EDGE, edge);
    }
    /// Lay down a sheet that can be longer than its place in a window. What is
    /// drawn until `lift` belongs on it. Returns where the writing starts and
    /// how wide a line may be.
    pub fn lay(&mut self, sheet: Rect, turned: f32) -> (Pos2, f32) {
        self.paper(sheet);
        let field = sheet.shrink2(v(22., 14.));
        self.ui.set_clip_rect(field.expand2(v(8., 2.)));
        (field.min + v(0., 4. - turned), field.width())
    }
    /// The end of what stands on a sheet. Returns how far it is turned now.
    pub fn lift(&mut self, sheet: Rect, turned: f32, end: f32) -> f32 {
        self.ui.set_clip_rect(self.screen);
        let field = sheet.shrink2(v(22., 14.));
        let long = end + turned - field.top() + 6.;
        let most = (long - field.height()).max(0.);
        if most <= 1. {
            return 0.;
        }
        let mut turned = turned;
        if self.under(sheet) {
            turned -= self.ui.input(|i| i.smooth_scroll_delta.y);
        }
        let track = box_at(sheet.right() - 14., field.top() + 4., 7., field.height() - 8.);
        self.p().rect_filled(track, 4., alpha(FADED, 70));
        let grip = (track.height() * field.height() / long).max(30.);
        let free = track.height() - grip;
        let id = egui::Id::new("sheet");
        let res = self.ui.interact(track.expand(4.), id, egui::Sense::drag());
        if res.dragged()
            && let Some(p) = res.interact_pointer_pos()
        {
            turned = (p.y - track.top() - grip * 0.5) / free.max(1.) * most;
            self.busy = true;
        }
        let turned = turned.clamp(0., most);
        let at = track.top() + free * turned / most;
        let grip = center(track.center().x, at + grip * 0.5, 10., grip);
        self.upright(&self.art.kit.scroll, grip, Color::WHITE);
        turned
    }
    /// Something to choose on a sheet of paper. True when it is taken.
    pub fn entry(&mut self, r: Rect, text: &str, side: &str, c: Color) -> bool {
        let res = self.sense(r, false);
        if res.hovered() {
            self.p().rect_filled(r, 4., alpha(rgb(0x9a6a34), 52));
        }
        let c = if res.hovered() { RED_INK } else { c };
        self.write(r.left_center() + v(36., 0.), LEFT, text, serif(15.5), c);
        self.write(r.right_center() - v(10., 0.), RIGHT, side, script(14.), FADED);
        res.clicked()
    }
    /// A fine line of ink with a dot in its middle.
    pub fn stroke(&self, x: f32, y: f32, w: f32) {
        let mid = pt(x + w * 0.5, y);
        for side in [-1., 1.] {
            let ends = Rect::from_two_pos(mid + v(side * 9., -0.6), mid + v(side * w * 0.5, 0.6));
            let (a, b) = (alpha(FADED, 0), alpha(FADED, 190));
            let (l, r) = if side < 0. { (a, b) } else { (b, a) };
            self.gradient(ends, l, r, true);
        }
        self.dot(mid, 3.2, FADED);
    }
    pub fn dot(&self, p: Pos2, r: f32, c: Color) {
        let points = vec![p - v(0., r), p + v(r, 0.), p + v(0., r), p - v(r, 0.)];
        self.p().add(Shape::convex_polygon(points, c, Stroke::NONE));
    }
    /// Ink on paper casts no shadow.
    pub fn write(
        &self,
        p: Pos2,
        align: Align2,
        text: impl AsRef<str>,
        font: FontId,
        c: Color,
    ) -> Rect {
        let galley = self
            .p()
            .layout_no_wrap(text.as_ref().to_owned(), font, c);
        let r = align.anchor_size(p, galley.size());
        self.p().galley(r.min, galley, c);
        #[cfg(test)]
        SEEN.with_borrow_mut(|v| v.push((text.as_ref().to_owned(), r)));
        r
    }
    /// A paragraph in ink. Returns where the next one starts.
    pub fn pen(&self, p: Pos2, width: f32, text: impl AsRef<str>, font: FontId, c: Color) -> f32 {
        let g = self
            .p()
            .layout(text.as_ref().to_owned(), font, c, width);
        let h = g.size().y;
        self.p().galley(p, g, c);
        p.y + h
    }
    /// A box to tick, with what it means behind it.
    pub fn tick(&mut self, at: Pos2, text: &str, on: bool) -> bool {
        let width = self
            .p()
            .layout_no_wrap(text.to_owned(), body(14.5), WHITE)
            .size()
            .x;
        let r = box_at(at.x, at.y - 12., width + 34., 24.);
        let res = self.sense(r, false);
        let pic = if on {
            &self.art.kit.check_on
        } else {
            &self.art.kit.check_off
        };
        let square = box_at(at.x, at.y - 11., 22., 22.);
        self.knock(pic, square, &res);
        let c = if res.hovered() { Color::WHITE } else { WHITE };
        self.label(at + v(31., 0.), LEFT, text, 14.5, c);
        res.clicked()
    }
    /// A value between two ends on a groove. Returns the new one while the
    /// knob moves.
    pub fn slide(&mut self, r: Rect, name: &str, value: f32) -> Option<f32> {
        self.block(r);
        let id = egui::Id::new(("slide", name));
        let res = self
            .ui
            .interact(r, id, egui::Sense::click_and_drag())
            .on_hover_cursor(egui::CursorIcon::ResizeHorizontal);
        let (from, to) = (r.left() + 11., r.right() - 11.);
        let y = r.center().y;
        let mut now = value.clamp(0., 1.);
        let mut moved = None;
        if (res.dragged() || res.clicked())
            && let Some(p) = res.interact_pointer_pos()
        {
            now = ((p.x - from) / (to - from)).clamp(0., 1.);
            moved = Some(now);
            self.busy = true;
        }
        let groove = Rect::from_min_max(pt(from - 4., y - 3.), pt(to + 4., y + 3.));
        self.p()
            .rect(groove, 3., rgb(0x080b12), (1., BRASS), StrokeKind::Outside);
        let x = egui::lerp(from..=to, now);
        let filled = Rect::from_min_max(groove.min, pt(x, groove.bottom()));
        self.p().rect_filled(filled, 3., rgb(0xb27a35));
        let knob = Rect::from_center_size(pt(x, y), v(22., 22.));
        self.knock(&self.art.kit.knob, knob, &res);
        moved
    }
    /// A bar that shows how far a list has been turned. The wheel and the
    /// grip both move it. `at` counts rows from the top.
    pub fn scroll(
        &mut self,
        list: Rect,
        track: Rect,
        name: &str,
        at: &mut usize,
        shown: usize,
        all: usize,
    ) {
        let most = all.saturating_sub(shown);
        if self.under(list) || self.under(track.expand(4.)) {
            let wheel = self.ui.input(|i| i.raw_scroll_delta.y);
            if wheel < 0. {
                *at += 1
            } else if wheel > 0. {
                *at = at.saturating_sub(1)
            }
        }
        *at = (*at).min(most);
        if most == 0 {
            return;
        }
        self.block(track.expand(3.));
        self.p().rect_filled(track, 4., alpha(rgb(0x05070c), 190));
        let long = (track.height() * shown as f32 / all as f32).max(34.);
        let free = track.height() - long;
        let id = egui::Id::new(("scroll", name));
        let res = self.ui.interact(track.expand(3.), id, egui::Sense::drag());
        if res.dragged()
            && let Some(p) = res.interact_pointer_pos()
        {
            let share = (p.y - track.top() - long * 0.5) / free.max(1.);
            *at = (share.clamp(0., 1.) * most as f32).round() as usize;
            self.busy = true;
        }
        let y = track.top() + free * *at as f32 / most as f32;
        let grip = center(track.center().x, y + long * 0.5, 10., long);
        let c = if res.hovered() || res.dragged() {
            Color::WHITE
        } else {
            rgb(0xc9c2b5)
        };
        self.upright(&self.art.kit.scroll, grip, c);
    }
    /// A thing in its slot, with its rarity around it and how many there are.
    pub fn cell(&self, r: Rect, item: &Item, count: u32) {
        self.socket(r);
        self.item(item, r.shrink(2.));
        if item.q > 0 && !item.junk {
            let c = hex(&self.rules.colors[item.q]);
            self.border(r.shrink(0.5), 1.7, alpha(c, 215));
        }
        if count > 1 {
            let at = r.max - v(4.5, 9.);
            self.edged(at, RIGHT, count.to_string(), serif(13.), WHITE);
        }
    }
    /// An empty place on a hero shows what belongs there.
    pub fn vacant(&self, slot: &str, r: Rect) {
        self.socket(r);
        let kinds = [
            "head", "shirt", "chest", "pants", "feet", "weapon", "hands", "ring", "charm", "bag",
        ];
        let Some(i) = kinds.iter().position(|k| *k == slot) else {
            return;
        };
        let uv = box_at((i % 4) as f32, (i / 4) as f32, 1., 1.).shrink(0.05);
        let uv = Rect::from_min_max(
            pt(uv.min.x / 4., uv.min.y / 3.),
            pt(uv.max.x / 4., uv.max.y / 3.),
        );
        let c = rgb(0xa9adb5);
        self.p()
            .image(self.art.kit.slots.id(), r.shrink(3.), uv, c);
        self.border(r.shrink(1.), 1.2, BRASS);
    }
    /// The painted alcove a hero stands in.
    pub fn niche(&self, r: Rect) {
        let size = self.art.kit.alcove.size_vec2();
        let (want, have) = (r.width() / r.height(), size.x / size.y);
        let cut = if want < have {
            v((1. - want / have) * 0.5, 0.)
        } else {
            v(0., (1. - have / want) * 0.5)
        };
        let uv = Rect::from_min_max(Pos2::ZERO + cut, pt(1., 1.) - cut);
        self.p().rect_filled(r.expand(1.5), 4., SHADE);
        self.p()
            .image(self.art.kit.alcove.id(), r, uv, Color::WHITE);
        self.border(r, 1.6, BRASS);
    }
    /// A small brass caption with a line to the right of it.
    pub fn section(&self, at: Pos2, width: f32, text: &str) {
        let r = self.title(at, LEFT, text, 15.5, GOLD);
        let y = at.y + 1.;
        let from = r.right() + 10.;
        if from < at.x + width {
            self.gradient(
                Rect::from_min_max(pt(from, y - 0.6), pt(at.x + width, y + 0.6)),
                RIM,
                alpha(RIM, 0),
                true,
            );
        }
    }
    /// A copper amount with its coin, right-aligned. Returns its left edge.
    pub fn coins(&self, right: Pos2, amount: impl std::fmt::Display, size: f32, c: Color) -> f32 {
        let r = size * 0.42;
        let coin = right - v(r, 0.);
        self.p()
            .circle(coin, r, rgb(0xb96a36), (1.2, rgb(0x4a230e)));
        self.p()
            .circle_filled(coin - v(r * 0.25, r * 0.28), r * 0.36, rgb(0xf0b484));
        self.title(coin - v(r + 5., 0.), RIGHT, amount.to_string(), size, c)
            .left()
    }
}
impl Hud {
    /// Open the shell of a panel where the player left it. Returns the room
    /// inside, or nothing when it was closed.
    pub(super) fn shell(
        &mut self,
        ui: &mut Ink,
        g: &mut Game,
        panel: Panel,
        base: Rect,
        title: &str,
        emblem: Emblem,
    ) -> Option<Rect> {
        let r = layout::window(ui, &mut g.options, panel, base);
        if ui.window(r, title, emblem) {
            self.open(g, Panel::None);
            return None;
        }
        Some(r)
    }
}
/// The room inside a window, below its rail.
pub(super) fn inside(r: Rect) -> Rect {
    Rect::from_min_max(
        r.min + v(EDGE, RAIL + 14.),
        r.max - v(EDGE, EDGE),
    )
}
