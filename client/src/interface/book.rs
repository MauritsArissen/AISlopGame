//! The spellbook, and the people who fill it.
use super::{
    bindings::{Drag, caption},
    controller::Panel,
    hud::Hud,
    layout,
    skin::*,
    window::{Emblem, INK, Sign, inside},
};
use crate::{
    content::{Site, Specialization, Spell},
    game::{Game, actions::SLOTS},
};
use egui::PointerButton;
use serde_json::json;

/// Pages of the book. The first is what the chosen path teaches, the last
/// what every path of the class shares.
pub const PATH: usize = 0;
pub const TALENTS: usize = 1;
pub const CLASS: usize = 2;
const COLUMNS: usize = 4;
/// Height of a lesson in the list of a trainer.
const LESSON: f32 = 50.;

impl Ink<'_> {
    /// A few lines of a longer text. What does not fit ends in a dot or
    /// three, and the tooltip tells the rest.
    pub(super) fn brief(
        &self,
        p: Pos2,
        width: f32,
        rows: usize,
        text: impl Into<String>,
        font: FontId,
        c: Color,
    ) {
        let mut job = egui::text::LayoutJob::simple(text.into(), font, c, width);
        job.wrap.max_rows = rows;
        job.wrap.overflow_character = Some('…');
        let g = self.p().layout_job(job);
        self.p()
            .galley_with_override_text_color(p + v(0., 1.5), g.clone(), Color::BLACK);
        self.p().galley(p, g, c);
    }
}

impl Hud {
    pub fn book(&mut self, ui: &mut Ink, g: &mut Game) {
        let rules = ui.rules;
        let p = &g.snapshot.me;
        let class = &rules.classes[p.c];
        let path = p.path(rules);
        let talents = self.page == TALENTS;
        let (title, sign, high) = if talents {
            ("Talents", Sign::Tree, 660.)
        } else {
            // Both pages are as long as the longer one, or the tabs would
            // jump about under the pointer.
            let count = |shared: bool| {
                let shown = path.spells.iter().filter(|s| !s.hidden && !s.passive);
                shown.filter(|s| on_page(path, s) == shared).count()
            };
            let always = path.spells.iter().filter(|s| s.passive && !s.hidden).count();
            let always = always + usize::from(path.resource.is_some());
            let own = count(false).div_ceil(COLUMNS) + always.div_ceil(COLUMNS);
            let rows = own.max(count(true).div_ceil(COLUMNS)) as f32;
            ("Spellbook", Sign::Book, 172. + rows * 64.)
        };
        let base = layout::middle(ui.screen, 1100., high);
        let points = p.available_points(rules);
        let last = if points > 0 {
            format!("Talents  ·  {points}")
        } else {
            "Talents".into()
        };
        let Some(r) = self.shell(ui, g, Panel::Book, base, title, Emblem::Sign(sign)) else {
            return;
        };
        let pages = [PATH, CLASS, TALENTS];
        let on = pages.iter().position(|p| *p == self.page).unwrap_or(0);
        if let Some(tab) = ui.tabs(r, &[&path.name, &class.name, &last], on) {
            self.page = pages[tab];
            self.refund = false;
            self.fork = None;
            return;
        }
        let room = inside(r);
        if talents {
            return self.talent_page(ui, g, room);
        }
        let shared = self.page == CLASS;
        let ours = |s: &&Spell| {
            !s.hidden && !s.passive && on_page(path, s) == shared
        };
        let mut spells: Vec<_> = path.spells.iter().filter(ours).collect();
        // Lessons in the order they are taught, and what talents grant after.
        spells.sort_by_key(|s| (s.talent.is_some(), s.level, s.id));
        let always: Vec<_> = path
            .spells
            .iter()
            .filter(|s| s.passive && !s.hidden && !shared)
            .collect();
        let extra = always.len() + usize::from(path.resource.is_some() && !shared);
        let rows = spells.len().div_ceil(COLUMNS) + extra.div_ceil(COLUMNS);
        let heads = if extra > 0 { 62. } else { 31. };
        let pitch = ((room.height() - heads - 22.) / rows as f32).min(64.);
        let wide = (room.width() - 9. * (COLUMNS - 1) as f32) / COLUMNS as f32;
        let mut top = room.top() + 8.;
        let place = |top: f32, n: usize| {
            let at = v(
                (n % COLUMNS) as f32 * (wide + 9.),
                (n / COLUMNS) as f32 * pitch,
            );
            Rect::from_min_size(pt(room.left(), top) + at, v(wide, pitch - 7.))
        };
        if extra > 0 {
            ui.section(pt(room.left(), top), room.width(), "Always with you");
            top += 18.;
            let mut n = 0;
            if let Some(resource) = &path.resource {
                let row = place(top, n);
                n += 1;
                let tone = resource.tint.paint();
                let title = capital(&resource.name);
                let picture = (resource.sheet.as_str(), resource.icon);
                let icon = plate(ui, row, false, ui.under(row));
                ui.icon(picture.0, picture.1, icon, tone);
                caption_of(ui, row, icon, &title, "What you gather in a fight", tone, AQUA);
                ui.hint(row, title, &resource.note, tone);
            }
            for spell in &always {
                let row = place(top, n);
                n += 1;
                self.passive(ui, g, spell, row);
            }
            top += extra.div_ceil(COLUMNS) as f32 * pitch + 13.;
        }
        let head = if shared {
            format!("What every {} knows", class.name)
        } else {
            format!("The way of the {}", path.name)
        };
        ui.section(pt(room.left(), top), room.width(), &head);
        top += 18.;
        for (n, spell) in spells.into_iter().enumerate() {
            if self.ability(ui, g, spell, place(top, n)) {
                return;
            }
        }
        ui.label(
            room.center_bottom() - v(0., 3.),
            CENTER,
            "Drag an ability to a key, or click to use it. Your trainer and your talents bring new ones.",
            13.5,
            MUTED,
        );
    }
    /// One ability in the book. True when a click led somewhere else.
    fn ability(&mut self, ui: &mut Ink, g: &mut Game, spell: &Spell, row: Rect) -> bool {
        let rules = ui.rules;
        let p = &g.snapshot.me;
        let path = p.path(rules);
        let res = ui.sense(row, true);
        let learned = p.knows(spell);
        let icon = plate(ui, row, false, res.hovered());
        ui.spell(spell, icon);
        let ripe = p.level >= spell.level && spell.talent.is_none();
        if !learned {
            ui.flat(icon, Color::from_black_alpha(150));
            ui.p().rect_filled(row, 4., alpha(SHADE, 90));
        }
        let own = learned.then(|| p.lesson(spell));
        let plain = spell.plain();
        let numbers = own.as_ref().unwrap_or(&plain);
        let mana = if learned { p.max_mana } else { 0. };
        let terms = match (learned, spell.talent, ripe) {
            (true, ..) => spell.terms(numbers, path, mana),
            (_, Some(_), _) => "From your talents".into(),
            (_, _, true) => "Your trainer teaches it".into(),
            _ => format!("From level {}", spell.level),
        };
        let bars = self.bars(ui, g);
        let key = bars
            .slots()
            .chain(3 * SLOTS..4 * SLOTS)
            .filter(|_| learned)
            .find(|&slot| p.bound_spell(rules, slot) == Some(spell.id));
        let mut text = row;
        if let Some((key, shift)) = key.map(|slot| caption(slot).unwrap_or(("•", false))) {
            let cap = center(row.right() - 20., row.center().y, if shift { 27. } else { 21. }, 20.);
            ui.p()
                .rect(cap, 4., rgb(0x0b0f18), (1., RIM), StrokeKind::Inside);
            if shift {
                super::actionbar::raised(ui, cap.center() - v(6., 0.), PALE);
            }
            let x = if shift { 5. } else { 0. };
            ui.title(cap.center() + v(x, 0.), CENTER, key, 12., PALE);
            text.set_right(cap.left() - 2.);
        }
        let (name, note) = match (learned, ripe) {
            (true, _) => (GOLD, AQUA),
            (_, true) => (PALE, GREEN),
            _ => (MUTED, MUTED),
        };
        caption_of(ui, text, icon, &spell.name, &terms, name, note);
        let trainer = rules.npcs.iter().find(|v| v.trainer == Some(p.c));
        let foot = match (learned, spell.talent, trainer) {
            (false, Some(_), _) => "Click to open your talents".to_owned(),
            (false, _, Some(n)) if ripe => {
                format!("{} teaches this. Click to mark them on the map.", n.name)
            }
            (false, ..) => format!("Your trainer teaches this at level {}.", spell.level),
            _ => spell.demand().unwrap_or("Drag it to a key").to_owned(),
        };
        let own = own.as_ref().map(|own| (own, p.max_mana));
        ui.spell_tip(row, spell, path, own, foot);
        if !learned {
            if !res.clicked() {
                return false;
            }
            if spell.talent.is_some() {
                self.page = TALENTS;
            } else if let Some(trainer) = trainer {
                g.view.pin = Some(trainer.pos());
                self.open(g, Panel::None);
                g.notify("quest", &format!("Marked {} in Bellhaven.", trainer.name));
            }
            return true;
        }
        if res.drag_started_by(PointerButton::Primary) {
            self.drag_binding = Some(Drag::spell(spell.id));
        }
        if res.clicked() {
            g.spell(rules, spell.id, false);
            if g.view.aiming.is_some() {
                self.open(g, Panel::None)
            }
            return true;
        }
        false
    }
    fn passive(&self, ui: &mut Ink, g: &Game, spell: &Spell, row: Rect) {
        let p = &g.snapshot.me;
        let path = p.path(ui.rules);
        let known = p.knows(spell);
        let icon = plate(ui, row, false, ui.under(row));
        ui.spell(spell, icon);
        if !known {
            ui.flat(icon, Color::from_black_alpha(150));
        }
        let note = if known {
            "Works by itself".to_owned()
        } else {
            format!("From level {}", spell.level)
        };
        let (a, b) = if known { (GOLD, AQUA) } else { (MUTED, MUTED) };
        caption_of(ui, row, icon, &spell.name, &note, a, b);
        let own = known.then(|| p.lesson(spell));
        let own = own.as_ref().map(|own| (own, p.max_mana));
        ui.spell_tip(row, spell, path, own, "Works by itself. It needs no key.");
    }

    /// The window of a trainer, with their greeting on a slip of paper.
    /// Returns the room under it.
    fn school(&mut self, ui: &mut Ink, g: &mut Game, n: &Site) -> Option<Rect> {
        let base = layout::side(ui.screen, 580., 600.);
        let r = layout::pane(ui, &mut g.options, 14, base);
        let look = crate::actors::Look::npc(n);
        if ui.window(r, &n.name, Emblem::Face(&look)) {
            self.open(g, Panel::None);
            return None;
        }
        let room = inside(r);
        ui.label(pt(room.center().x, room.top() - 1.), CENTER, &n.role, 14., GREEN);
        let words = ui.tall(room.width() - 40., &n.say, script(16.));
        let slip = box_at(room.left(), room.top() + 13., room.width(), words + 24.);
        ui.paper(slip);
        ui.pen(slip.min + v(20., 11.), slip.width() - 40., &n.say, script(16.), INK);
        Some(Rect::from_min_max(pt(room.left(), slip.bottom() + 10.), room.max))
    }
    pub(super) fn lessons(&mut self, ui: &mut Ink, g: &mut Game, n: &Site) {
        let Some(room) = self.school(ui, g, n) else {
            return;
        };
        let p = &g.snapshot.me;
        let path = p.path(ui.rules);
        // The list is what was still new when the conversation began. Rows
        // keep their place while a purchase is under way, or a double click
        // could buy the lesson that moved up.
        let mut list: Vec<_> = path
            .spells
            .iter()
            .filter(|s| s.talent.is_none() && !s.hidden && !self.before.contains(&s.id))
            .collect();
        list.sort_by_key(|s| (s.level, s.id));
        let mut coins = p.coins;
        let mut all = vec![];
        for spell in &list {
            if !p.learned.contains(&spell.id) && p.level >= spell.level && coins >= spell.price {
                coins -= spell.price;
                all.push(spell.id)
            }
        }
        let rows = Rect::from_min_max(room.min, room.max - v(0., 46.));
        if list.is_empty() {
            let heart = rows.center() - v(0., 14.);
            ui.title(heart, CENTER, "You know everything I can teach you.", 18., GOLD);
            let text = "Your talents still have a few things to say. Press N.";
            ui.label(heart + v(0., 30.), CENTER, text, 14.5, PALE);
        }
        let shown = (rows.height() / LESSON) as usize;
        let track = box_at(rows.right() - 8., rows.top() + 2., 6., shown as f32 * LESSON - 8.);
        ui.scroll(rows, track, "lessons", &mut self.offset, shown, list.len());
        let wide = rows.width() - if list.len() > shown { 14. } else { 0. };
        for (row, spell) in list.into_iter().skip(self.offset).take(shown).enumerate() {
            let line = box_at(rows.left(), rows.top() + row as f32 * LESSON, wide, LESSON - 5.);
            let known = p.learned.contains(&spell.id);
            let ripe = p.level >= spell.level;
            let payable = !known && ripe && p.coins >= spell.price && p.combat <= 0.;
            let icon = plate(ui, line, false, ui.under(line));
            ui.spell(spell, icon);
            if !ripe {
                ui.flat(icon, Color::from_black_alpha(130));
            }
            let c = match (known, payable) {
                (true, _) => GREEN,
                (_, true) => GOLD,
                _ => MUTED,
            };
            let terms = spell.terms(&spell.plain(), path, p.max_mana);
            let mut text = line;
            text.set_right(line.right() - 178.);
            caption_of(ui, text, icon, &spell.name, &terms, c, PALE);
            let place = center(line.right() - 52., line.center().y, 88., 30.);
            if known {
                ui.label(place.center(), CENTER, "Learned", 14., GREEN);
            } else {
                let right = pt(place.left() - 10., place.center().y);
                if spell.price == 0 {
                    ui.label(right, RIGHT, "Free", 14., GREEN);
                } else {
                    let c = if p.coins < spell.price { RED } else { WHITE };
                    ui.coins(right, spell.price, 14.5, c);
                }
                let label = if !ripe {
                    format!("Level {}", spell.level)
                } else if p.combat > 0. {
                    "In a fight".into()
                } else {
                    "Learn".into()
                };
                if ui.button(place, &label, true, payable) {
                    g.send(json!({"t":"learn","npc":n.id,"id":spell.id}));
                }
            }
            let school = if spell.id < path.shared {
                &ui.rules.classes[p.c].name
            } else {
                &path.name
            };
            let foot = format!("{school}  ·  Level {}", spell.level);
            ui.spell_tip(line, spell, path, None, foot);
        }
        let y = room.bottom() - 34.;
        let price = g.snapshot.me.coins - coins;
        let label = format!("Learn all  ·  {price} copper");
        let peace = g.snapshot.me.combat <= 0.;
        let every = box_at(room.left(), y, 204., 34.);
        if ui.button(every, &label, true, !all.is_empty() && peace) {
            for id in all {
                g.send(json!({"t":"learn","npc":n.id,"id":id}));
            }
        }
        let purse = pt(room.right() - 2., y + 17.);
        let left = ui.coins(purse, g.snapshot.me.coins, 15., WHITE);
        ui.label(pt(left - 8., y + 17.), RIGHT, "You have", 14., MUTED);
        if ui.button(box_at(every.right() + 8., y, 130., 34.), "Spellbook", false, true) {
            self.open(g, Panel::Book)
        }
    }
    /// Whoever lost their trade when the schools were rewritten may take up
    /// any other, once. The choice waits in every trainer's hall.
    pub(super) fn calling(&mut self, ui: &mut Ink, g: &mut Game, n: &Site, class: usize) {
        let Some(r) = self.school(ui, g, n) else {
            return;
        };
        let rules = ui.rules;
        let other = &rules.classes[class];
        let own = &rules.classes[g.snapshot.me.c].name;
        let text = format!(
            "Your old trade is gone, {}. You are a {own} for now, and you may become a {} here. Your level, your gear and your coins come along, and so does every lesson up to your level. You can do this once.",
            g.snapshot.me.name, other.name
        );
        let mut y = ui.wrap(r.min + v(2., 0.), r.width() - 4., text, body(14.), PALE) + 10.;
        let paths = &rules.paths[class];
        self.offset = self.offset.min(paths.len() - 1);
        let high = ((r.bottom() - 46. - y) / paths.len() as f32).min(96.);
        for (spec, path) in paths.iter().enumerate() {
            let card = box_at(r.left(), y, r.width(), high - 6.);
            y += high;
            let res = ui.sense(card, false);
            let tone = role_tone(&path.role);
            ui.card(card, self.offset == spec, res.hovered());
            let side = (card.height() - 22.).min(62.);
            let icon = box_at(card.left() + 12., card.center().y - side * 0.5, side, side);
            ui.icon(&path.sheet, path.icon, icon, tone);
            let left = icon.right() + 13.;
            ui.title(pt(left, card.top() + 18.), LEFT, &path.name, 17., GOLD);
            let role = card.right_top() + v(-16., 18.);
            ui.label(role, RIGHT, &path.role, 14.5, tone);
            let width = card.right() - left - 14.;
            let rows = ((card.height() - 36.) / 18.) as usize;
            ui.brief(pt(left, card.top() + 31.), width, rows.max(1), &path.note, body(13.5), PALE);
            if res.clicked() {
                self.offset = spec;
                g.sound.push("click".into());
            }
        }
        let calm = g.snapshot.me.combat <= 0.;
        let label = format!("Become a {}", other.name);
        let yes = box_at(r.left(), r.bottom() - 34., 262., 34.);
        if ui.button(yes, &label, true, calm) {
            g.send(json!({"t":"enroll","npc":n.id,"spec":self.offset}));
            self.open(g, Panel::None);
            return;
        }
        let no = box_at(yes.right() + 8., yes.top(), 140., 34.);
        if ui.button(no, "Not today", false, true) {
            self.open(g, Panel::None)
        }
    }
}
/// Whether an ability belongs to the whole class or only to one path.
fn on_page(path: &Specialization, s: &Spell) -> bool {
    match s.talent {
        Some(node) => path.tree[node].side == 0,
        None => s.id < path.shared,
    }
}
/// The plate of a row and the place of its picture.
pub(super) fn plate(ui: &Ink, row: Rect, on: bool, hovered: bool) -> Rect {
    ui.card(row, on, hovered);
    let side = row.height() - 12.;
    box_at(row.left() + 7., row.top() + 6., side, side)
}
/// Two lines next to a picture, each as large as its room allows.
pub(super) fn caption_of(
    ui: &Ink,
    row: Rect,
    icon: Rect,
    name: &str,
    note: &str,
    a: Color,
    b: Color,
) {
    let left = icon.right() + 10.;
    let free = row.right() - left - 8.;
    let gap = (row.height() * 0.19).min(10.);
    let size = ui.fit(name, 15., free);
    ui.title(pt(left, row.center().y - gap), LEFT, name, size, a);
    let wide = ui.width(note, body(12.5)).max(1.);
    let size = 12.5 * (free / wide).clamp(0.72, 1.);
    ui.label(pt(left, row.center().y + gap), LEFT, note, size, b);
}
/// The first letter of a name that also stands inside sentences.
pub fn capital(name: &str) -> String {
    let mut letters = name.chars();
    let first = letters.next().into_iter().flat_map(char::to_uppercase);
    first.chain(letters).collect()
}
