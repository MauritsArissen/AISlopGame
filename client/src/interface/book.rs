//! The spellbook, and the people who fill it.
use super::{
    bindings::{Drag, caption},
    controller::Panel,
    hud::Hud,
    skin::*,
};
use crate::{
    content::{Site, Spell},
    game::{Game, actions::SLOTS},
};
use egui::PointerButton;
use serde_json::json;

/// Pages of the book. The first is what the chosen path teaches, the last
/// what every path of the class shares.
pub const PATH: usize = 0;
pub const TALENTS: usize = 1;
pub const CLASS: usize = 2;
const LESSONS: usize = 10;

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
    pub fn book(&mut self, ui: &mut Ink, g: &mut Game, r: Rect) {
        let rules = ui.rules;
        let p = &g.snapshot.me;
        let class = &rules.classes[p.c];
        let path = p.path(rules);
        let color = hex(&class.color);
        let points = p.available_points(rules);
        ui.title(
            r.min + v(348., 34.),
            LEFT,
            format!("{}  ·  {}", path.name, path.role),
            20.,
            role_tone(&path.role),
        );
        let mut x = r.right() - 566.;
        for (page, name) in [
            (PATH, path.name.as_str()),
            (CLASS, class.name.as_str()),
            (TALENTS, "Talents  ·  N"),
        ] {
            let tab = box_at(x, r.top() + 15., 159., 36.);
            x += 166.;
            if ui.button(tab, name, self.page == page, true) {
                self.page = page;
                self.refund = false
            }
            if page == TALENTS && points > 0 {
                ui.p().circle_filled(tab.right_top(), 12., BRASS);
                ui.p().circle_stroke(tab.right_top(), 12., (1.3, GOLD));
                ui.title(tab.right_top(), CENTER, points.to_string(), 15., PALE);
            }
        }
        if self.page == TALENTS {
            return self.talent_page(ui, g, r);
        }
        self.creed(ui, g, r);
        let shared = self.page == CLASS;
        let ours = |s: &&Spell| {
            let side = match s.talent {
                Some(node) => path.tree[node].side == 0,
                None => s.id < path.shared,
            };
            !s.hidden && !s.passive && side == shared
        };
        let mut spells: Vec<_> = path.spells.iter().filter(ours).collect();
        // Lessons in the order they are taught, and what talents grant after.
        spells.sort_by_key(|s| (s.talent.is_some(), s.level, s.id));
        let trainer = rules.npcs.iter().find(|v| v.trainer == Some(p.c));
        let bars = self.bars(ui, g);
        for (n, spell) in spells.into_iter().enumerate() {
            let at = r.min + v(19. + (n / 8) as f32 * 574., 143. + (n % 8) as f32 * 65.5);
            let row = Rect::from_min_size(at, v(568., 61.));
            let icon = Rect::from_min_size(at + v(9., 8.), Vec2::splat(45.));
            let res = ui.sense(row, true);
            let learned = p.knows(spell);
            let hover = res.hovered();
            let top = if hover { 0x394659 } else { 0x253040 };
            ui.gradient(row, rgb(top), rgb(0x151b26), false);
            ui.border(row, 1., if hover { GOLD } else { rgb(0x48515b) });
            let edge = if learned { color } else { rgb(0x586371) };
            ui.flat(box_at(at.x + 1., at.y + 2., 3., 57.), edge);
            ui.spell(spell, icon);
            let ripe = p.level >= spell.level && spell.talent.is_none();
            if !learned {
                ui.flat(icon, Color::from_black_alpha(155));
                let text = match (spell.talent, ripe) {
                    (Some(_), _) => "Talent".to_owned(),
                    (_, true) => "Train".to_owned(),
                    _ => format!("Lv {}", spell.level),
                };
                ui.title(icon.center(), CENTER, text, 13.5, WHITE);
            }
            if learned
                && let Some(slot) = bars
                    .slots()
                    .chain(3 * SLOTS..4 * SLOTS)
                    .find(|&slot| p.bound_spell(rules, slot) == Some(spell.id))
            {
                let b = icon.left_top() + v(3., 3.);
                ui.p().circle_filled(b, 10., SHADE);
                ui.p().circle_stroke(b, 10., (1.2, GOLD));
                match caption(slot) {
                    Some((key, false)) => ui.title(b, CENTER, key, 13., PALE),
                    Some((key, true)) => {
                        super::actionbar::raised(ui, b - v(4.6, 0.), PALE);
                        ui.title(b + v(3.6, 0.), CENTER, key, 11., PALE)
                    }
                    None => ui.title(b, CENTER, "•", 13., PALE),
                };
            }
            let own = learned.then(|| p.lesson(spell));
            let tone = if learned { GOLD } else { MUTED };
            ui.title(at + v(66., 14.), LEFT, &spell.name, 16.5, tone);
            let plain = spell.plain();
            let numbers = own.as_ref().unwrap_or(&plain);
            let tone = if learned { AQUA } else { MUTED };
            let mana = if learned { p.max_mana } else { 0. };
            let terms = spell.terms(numbers, path, mana);
            ui.label(row.right_top() + v(-10., 14.), RIGHT, terms, 12.8, tone);
            let tone = if learned { PALE } else { MUTED };
            let text = spell.describe(own.as_ref());
            ui.brief(at + v(66., 24.), 492., 2, text, body(12.9), tone);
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
                    continue;
                }
                if spell.talent.is_some() {
                    self.page = TALENTS;
                } else if let Some(trainer) = trainer {
                    g.view.pin = Some(trainer.pos());
                    self.open(g, Panel::None);
                    g.notify("quest", &format!("Marked {} in Bellhaven.", trainer.name));
                }
                return;
            }
            if res.drag_started_by(PointerButton::Primary) {
                self.drag_binding = Some(Drag::spell(spell.id));
            }
            if res.clicked() {
                g.spell(rules, spell.id, false);
                if g.view.aiming.is_some() {
                    self.open(g, Panel::None)
                }
                return;
            }
        }
        ui.label(
            r.center_bottom() - v(0., 21.),
            CENTER,
            "Drag an ability to a key   ·   Click to use it   ·   New ones come from your trainer and your talents",
            15.,
            PALE,
        );
    }

    /// The band above the pages: what the path gathers and what is always on.
    fn creed(&self, ui: &mut Ink, g: &Game, r: Rect) {
        let rules = ui.rules;
        let p = &g.snapshot.me;
        let path = p.path(rules);
        let band = Rect::from_min_size(r.min + v(19., 74.), v(1142., 60.));
        if self.page == CLASS {
            let class = &rules.classes[p.c];
            ui.gradient(band, alpha(hex(&class.color), 34), rgb(0x141a26), true);
            ui.border(band, 1., alpha(BRASS, 190));
            let title = format!("What every {} knows", class.name);
            ui.title(band.min + v(18., 18.), LEFT, title, 17., GOLD);
            let text = "These lessons stay in your book whichever path you walk.";
            ui.label(band.min + v(18., 41.), LEFT, text, 14.5, PALE);
            return;
        }
        let passives: Vec<_> = path.spells.iter().filter(|s| s.passive && !s.hidden).collect();
        let n = passives.len() + usize::from(path.resource.is_some());
        let wide = (1142. - 8. * n.saturating_sub(1) as f32) / n.max(1) as f32;
        let place = |i: usize| {
            Rect::from_min_size(band.min + v(i as f32 * (wide + 8.), 0.), v(wide, 60.))
        };
        let card = |ui: &Ink, r: Rect, tone: Color| {
            ui.gradient(r, alpha(tone, 36), rgb(0x141a26), true);
            ui.border(r, 1., alpha(tone, 120));
            Rect::from_min_size(r.min + v(9., 8.), Vec2::splat(44.))
        };
        if let Some(resource) = &path.resource {
            let r = place(0);
            let tone = resource.tint.paint();
            let icon = card(ui, r, tone);
            ui.icon(&resource.sheet, resource.icon, icon, tone);
            let title = capital(&resource.name);
            ui.title(r.min + v(65., 14.), LEFT, &title, 16.5, tone);
            let note = resource.note.clone();
            ui.brief(r.min + v(65., 24.), wide - 74., 2, note, body(12.9), PALE);
            ui.hint(r, title, &resource.note, tone);
        }
        let first = usize::from(path.resource.is_some());
        for (i, spell) in passives.into_iter().enumerate() {
            let r = place(i + first);
            let known = p.knows(spell);
            let icon = card(ui, r, if known { GOLD } else { MUTED });
            ui.spell(spell, icon);
            if !known {
                ui.flat(icon, Color::from_black_alpha(155));
                let text = format!("Lv {}", spell.level);
                ui.title(icon.center(), CENTER, text, 13.5, WHITE);
            }
            let own = known.then(|| p.lesson(spell));
            let tone = if known { GOLD } else { MUTED };
            ui.title(r.min + v(65., 14.), LEFT, &spell.name, 16.5, tone);
            ui.label(r.right_top() + v(-10., 14.), RIGHT, "Always on", 12.8, AQUA);
            let text = spell.describe(own.as_ref());
            let tone = if known { PALE } else { MUTED };
            ui.brief(r.min + v(65., 24.), wide - 74., 2, text, body(12.9), tone);
            let own = own.as_ref().map(|own| (own, p.max_mana));
            ui.spell_tip(r, spell, path, own, "Works by itself. It needs no key.");
        }
    }

    fn school(&mut self, ui: &mut Ink, g: &mut Game, n: &Site) -> Option<Rect> {
        let r = super::layout::pane(
            ui,
            &mut g.options,
            14,
            super::layout::side(ui.screen, 744., 690.),
            744.,
        );
        ui.panel(r);
        if self.close_button(ui, g, r) {
            return None;
        }
        ui.portrait(&crate::actors::Look::npc(n), r.min + v(65., 64.), 43., GOLD);
        ui.title(r.min + v(126., 36.), LEFT, &n.name, 23., GOLD);
        ui.label(r.min + v(128., 62.), LEFT, &n.role, 16., GREEN);
        ui.label(
            r.right_top() + v(-70., 35.),
            RIGHT,
            format!("{} copper", g.snapshot.me.coins),
            16.,
            GOLD,
        );
        ui.wrap(r.min + v(128., 76.), 576., &n.say, body(15.), PALE);
        ui.rule(r.left() + 16., r.top() + 120., r.width() - 32.);
        Some(r)
    }
    pub(super) fn lessons(&mut self, ui: &mut Ink, g: &mut Game, n: &Site) {
        let Some(r) = self.school(ui, g, n) else {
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
        if list.is_empty() {
            let heart = r.center() - v(0., 30.);
            ui.title(heart, CENTER, "You know everything I can teach you.", 21., GOLD);
            let text = "Your talents still have a few things to say. Press N.";
            ui.label(heart + v(0., 34.), CENTER, text, 16., PALE);
        }
        let pager = box_at(r.left() + 26., r.bottom() - 57., 168., 36.);
        let total = list.len();
        self.pages(ui, pager, total, LESSONS);
        let first = self.offset * LESSONS;
        for (row, spell) in list.into_iter().skip(first).take(LESSONS).enumerate() {
            let line = Rect::from_min_size(
                r.min + v(19., 128. + row as f32 * 49.5),
                v(r.width() - 38., 46.5),
            );
            let known = p.learned.contains(&spell.id);
            let ripe = p.level >= spell.level;
            let payable = !known && ripe && p.coins >= spell.price && p.combat <= 0.;
            let color = match (known, payable) {
                (true, _) => GREEN,
                (_, true) => GOLD,
                _ => MUTED,
            };
            let top = if payable { 0x314155 } else { 0x252e3d };
            ui.gradient(line, rgb(top), rgb(0x161b28), true);
            let icon = Rect::from_min_size(line.min + v(5., 4.), v(38., 38.));
            ui.spell(spell, icon);
            if !ripe {
                ui.flat(icon, Color::from_black_alpha(130));
            }
            ui.title(line.min + v(55., 13.), LEFT, &spell.name, 16.8, color);
            let school = if spell.id < path.shared {
                &ui.rules.classes[p.c].name
            } else {
                &path.name
            };
            let terms = spell.terms(&spell.plain(), path, p.max_mana);
            let text = format!("{school}   ·   {terms}");
            ui.label(line.min + v(56., 33.), LEFT, text, 14., PALE);
            let place = center(line.right() - 78., line.center().y, 136., 34.);
            if known {
                ui.label(place.center(), CENTER, "Learned", 16., GREEN);
            } else {
                let price = match spell.price {
                    0 => "Free".to_owned(),
                    n => format!("{n} copper"),
                };
                let tone = if p.coins < spell.price { RED } else { GOLD };
                ui.label(line.right_center() - v(157., 0.), RIGHT, price, 15., tone);
                let label = if !ripe {
                    format!("Level {}", spell.level)
                } else if p.combat > 0. {
                    "In combat".into()
                } else {
                    "Learn".into()
                };
                if ui.button(place, &label, true, payable) {
                    g.send(json!({"t":"learn","npc":n.id,"id":spell.id}));
                }
            }
            let foot = format!("Level {}", spell.level);
            ui.spell_tip(line, spell, path, None, foot);
        }
        let every = box_at(r.right() - 444., r.bottom() - 58., 208., 38.);
        let label = format!("Learn all  ·  {} copper", g.snapshot.me.coins - coins);
        let peace = g.snapshot.me.combat <= 0.;
        if ui.button(every, &label, true, !all.is_empty() && peace) {
            for id in all {
                g.send(json!({"t":"learn","npc":n.id,"id":id}));
            }
        }
        if ui.button(
            box_at(r.right() - 226., r.bottom() - 58., 202., 38.),
            "Open spellbook  ·  P",
            false,
            true,
        ) {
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
        let mut y = ui.wrap(r.min + v(26., 134.), 692., text, body(16.), PALE) + 16.;
        let paths = &rules.paths[class];
        self.offset = self.offset.min(paths.len() - 1);
        for (spec, path) in paths.iter().enumerate() {
            let card = box_at(r.left() + 22., y, 700., 104.);
            y += 112.;
            let chosen = self.offset == spec;
            let response = ui.sense(card, false);
            let tone = role_tone(&path.role);
            let top = if chosen || response.hovered() { 0x32465a } else { 0x222a36 };
            ui.gradient(card, rgb(top), rgb(0x121825), true);
            let edge = if chosen { tone } else { BRASS };
            ui.border(card, if chosen { 2. } else { 1. }, edge);
            let icon = Rect::from_min_size(card.min + v(14., 16.), Vec2::splat(72.));
            ui.icon(&path.sheet, path.icon, icon, tone);
            ui.title(card.min + v(102., 27.), LEFT, &path.name, 20., GOLD);
            ui.label(card.right_top() + v(-18., 27.), RIGHT, &path.role, 16., tone);
            ui.wrap(card.min + v(102., 46.), 574., &path.note, body(15.), PALE);
            if response.clicked() {
                self.offset = spec;
                g.sound.push("click".into());
            }
        }
        let calm = g.snapshot.me.combat <= 0.;
        let label = format!("Become a {}", other.name);
        let yes = box_at(r.right() - 326., r.bottom() - 60., 302., 41.);
        if ui.button(yes, &label, true, calm) {
            g.send(json!({"t":"enroll","npc":n.id,"spec":self.offset}));
            self.open(g, Panel::None);
            return;
        }
        let no = box_at(r.left() + 24., r.bottom() - 60., 202., 41.);
        if ui.button(no, "Not today", false, true) {
            self.open(g, Panel::None)
        }
    }
}
/// The first letter of a name that also stands inside sentences.
pub fn capital(name: &str) -> String {
    let mut letters = name.chars();
    let first = letters.next().into_iter().flat_map(char::to_uppercase);
    first.chain(letters).collect()
}
