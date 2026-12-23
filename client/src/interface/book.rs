use super::{
    bindings::{Drag, KEYS},
    controller::Panel,
    hud::Hud,
    skin::*,
};
use crate::{
    content::Site,
    game::{Game, actions::SLOTS},
};
use egui::PointerButton;
use serde_json::json;

impl Hud {
    pub fn book(&mut self, ui: &mut Ink, g: &mut Game, r: Rect) {
        let rules = ui.rules;
        let p = &g.snapshot.me;
        let color = hex(&rules.classes[p.c].color);
        let points = p.available_points(rules);
        ui.title(
            r.min + v(348., 34.),
            LEFT,
            format!("{}  ·  {}", p.path(rules).name, p.path(rules).role),
            20.,
            color,
        );
        ui.label(
            r.min + v(616., 34.),
            LEFT,
            format!("Level {}", p.level),
            16.,
            MUTED,
        );
        for (page, name) in ["Spells  ·  P", "Talents  ·  N"].iter().enumerate() {
            let tab = box_at(
                r.right() - 405. + page as f32 * 166.,
                r.top() + 15.,
                159.,
                36.,
            );
            if ui.button(tab, name, self.page == page, true) {
                self.page = page;
                self.refund = false
            }
            if page == 1 && points > 0 {
                ui.p().circle_filled(tab.right_top(), 12., BRASS);
                ui.p().circle_stroke(tab.right_top(), 12., (1.3, GOLD));
                ui.title(tab.right_top(), CENTER, points.to_string(), 15., PALE);
            }
        }
        if self.page == 1 {
            return self.talent_page(ui, g, r);
        }
        let resource = &rules.classes[p.c].resource;
        let trainer = rules.npcs.iter().find(|v| v.trainer == Some(p.c));
        let (lessons, gifts): (Vec<_>, Vec<_>) = p
            .path(rules)
            .spells
            .iter()
            .partition(|s| s.talent.is_none());
        let place = |n: usize| {
            let at = r.min + v(19. + (n / 7) as f32 * 574., 76. + (n % 7) as f32 * 86.);
            Rect::from_min_size(at, v(568., 81.))
        };
        // The second column ends with the spells that talents have granted.
        let ribbon = place(10);
        ui.gradient(ribbon, alpha(color, 26), alpha(color, 5), true);
        ui.rule(
            ribbon.left() + 12.,
            ribbon.bottom() - 9.,
            ribbon.width() - 24.,
        );
        let head = ribbon.min + v(18., 27.);
        ui.title(head, LEFT, "Spells from your talents", 19., GOLD);
        let text = "Take the square talents (N) to learn them. They grow with your level.";
        ui.label(head + v(0., 25.), LEFT, text, 14.5, PALE);
        let gifts = gifts.into_iter().enumerate().map(|(i, s)| (11 + i, s));
        for (n, spell) in lessons.into_iter().enumerate().chain(gifts) {
            let row = place(n);
            let pos = row.min;
            let icon = box_at(pos.x + 13., pos.y + 13., 55., 55.);
            let res = ui.sense(row, true);
            let rank = p.rank(spell);
            let learned = rank > 0;
            let hover = res.hovered();
            let active = (0..SLOTS).find(|&slot| p.bound_spell(rules, slot) == Some(spell.id));
            let top = if hover { 0x394659 } else { 0x253040 };
            ui.gradient(row, rgb(top), rgb(0x151b26), false);
            ui.border(row, 1., if hover { GOLD } else { rgb(0x48515b) });
            ui.flat(
                box_at(pos.x + 1., pos.y + 2., 3., 77.),
                if learned { color } else { rgb(0x586371) },
            );
            ui.spell(spell, icon);
            if !learned {
                ui.flat(icon, Color::from_black_alpha(155));
                let text = if spell.talent.is_some() {
                    "Talent".to_owned()
                } else if p.level >= spell.level {
                    "Train".to_owned()
                } else {
                    format!("Lv {}", spell.level)
                };
                ui.title(icon.center(), CENTER, text, 15., WHITE);
            }
            if let Some(key) = active {
                let b = icon.left_top() + v(4., 4.);
                ui.p().circle_filled(b, 11., SHADE);
                ui.p().circle_stroke(b, 11., (1.2, GOLD));
                ui.title(b, CENTER, KEYS[key], 14., PALE);
            }
            let next = spell.ranks.get(rank).filter(|_| spell.talent.is_none());
            let ripe = learned && next.is_some_and(|s| p.level >= s.level);
            if ripe {
                ui.gem(icon.right_bottom() - v(4., 4.), 8., GREEN)
            }
            let own = learned.then(|| p.lesson(spell));
            let name = if learned {
                spell.title(rank)
            } else {
                spell.name.clone()
            };
            let tone = if learned { GOLD } else { MUTED };
            ui.title(pos + v(81., 17.), LEFT, name, 17., tone);
            let plain = spell.plain();
            let terms = spell.terms(own.as_ref().unwrap_or(&plain), &resource.name);
            let tone = if learned { AQUA } else { MUTED };
            ui.label(row.right_top() + v(-12., 17.), RIGHT, terms, 13.2, tone);
            let text = match &own {
                Some(own) => spell.describe(Some(own)),
                None => spell.text.clone(),
            };
            let tone = if learned { PALE } else { MUTED };
            ui.wrap(pos + v(81., 28.), 477., text, body(13.6), tone);
            let foot = match next {
                _ if spell.talent.is_some() && !learned => "Click to open your talents".to_owned(),
                _ if !learned => format!(
                    "{} teaches this. Click to mark them on the map.",
                    trainer.map_or("Your trainer", |n| n.name.as_str())
                ),
                Some(step) if ripe => {
                    format!(
                        "{} is waiting at your trainer. Right-click to find them.",
                        step.label
                    )
                }
                Some(step) => format!("Next rank at level {}", step.level),
                None => String::new(),
            };
            ui.spell_tip(row, spell, &resource.name, rank, own.as_ref(), foot);
            if !learned && spell.talent.is_some() {
                if res.clicked() {
                    self.page = 1;
                    return;
                }
                continue;
            }
            if (!learned && res.clicked()) || (next.is_some() && res.secondary_clicked()) {
                if let Some(trainer) = trainer {
                    g.view.pin = Some(trainer.pos());
                    self.open(g, Panel::None);
                    g.notify("quest", &format!("Marked {} in Bellhaven.", trainer.name));
                }
                return;
            }
            if !learned {
                continue;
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
            r.center_bottom() - v(0., 19.),
            CENTER,
            "Drag a spell to a key on your bar   ·   Click to cast   ·   A green gem marks a new rank at your trainer",
            15.,
            PALE,
        );
    }

    pub(super) fn lessons(&mut self, ui: &mut Ink, g: &mut Game, n: &Site) {
        let r = super::layout::pane(
            ui,
            &mut g.options,
            14,
            super::layout::side(ui.screen, 744., 690.),
            744.,
        );
        ui.panel(r);
        if self.close_button(ui, g, r) {
            return;
        }
        let p = &g.snapshot.me;
        ui.portrait(&crate::actors::Look::npc(n), r.min + v(65., 64.), 43., GOLD);
        ui.title(r.min + v(126., 36.), LEFT, &n.name, 23., GOLD);
        ui.label(r.min + v(128., 62.), LEFT, &n.role, 16., GREEN);
        ui.label(
            r.right_top() + v(-70., 35.),
            RIGHT,
            format!("{} copper", p.coins),
            16.,
            GOLD,
        );
        ui.wrap(r.min + v(128., 76.), 576., &n.say, body(15.), PALE);
        ui.rule(r.left() + 16., r.top() + 120., r.width() - 32.);
        // Keep lessons in a fixed order while a purchase is in flight.
        // Otherwise a double click could buy the lesson that moved up.
        let path = p.path(ui.rules);
        for (row, i) in [2, 3, 4, 5, 6, 7, 8, 9, 0, 1].into_iter().enumerate() {
            let spell = &path.spells[i];
            let line = Rect::from_min_size(
                r.min + v(19., 127. + row as f32 * 49.5),
                v(r.width() - 38., 46.5),
            );
            let rank = p.rank(spell);
            let next = spell.ranks.get(rank);
            let step = spell.rank(rank + 1);
            let payable =
                next.is_some() && p.level >= step.level && p.coins >= step.price && p.combat <= 0.;
            let color = if next.is_none() {
                GREEN
            } else if payable {
                GOLD
            } else {
                MUTED
            };
            ui.gradient(
                line,
                if payable {
                    rgb(0x314155)
                } else {
                    rgb(0x252e3d)
                },
                rgb(0x161b28),
                true,
            );
            let icon = Rect::from_min_size(line.min + v(5., 4.), v(38., 38.));
            ui.spell(spell, icon);
            ui.title(
                line.min + v(55., 13.),
                LEFT,
                spell.title(rank + 1),
                16.8,
                color,
            );
            let subtitle = if rank == 0 {
                spell.terms(&spell.plain(), &ui.rules.classes[p.c].resource.name)
            } else if next.is_none() {
                format!("Mastered   ·   {}", step.benefit)
            } else {
                format!(
                    "{}  →  {}   ·   {}",
                    spell.rank(rank).label,
                    step.label,
                    step.benefit
                )
            };
            ui.label(line.min + v(56., 33.), LEFT, subtitle, 14., PALE);
            if let Some(step) = next {
                let price = if step.price > 0 {
                    format!("{} copper", step.price)
                } else {
                    "Free".to_owned()
                };
                ui.label(
                    line.right_center() - v(157., 0.),
                    RIGHT,
                    &price,
                    15.,
                    if p.coins < step.price { RED } else { GOLD },
                );
                let label = if p.level < step.level {
                    format!("Level {}", step.level)
                } else if p.combat > 0. {
                    "In combat".into()
                } else if rank == 0 {
                    "Learn".into()
                } else {
                    "Upgrade".into()
                };
                if ui.button(
                    center(line.right() - 78., line.center().y, 136., 34.),
                    &label,
                    true,
                    payable,
                ) {
                    g.send(json!({"t":"learn","npc":n.id,"id":i,"rank":rank+1}));
                }
            } else {
                ui.label(
                    line.right_center() - v(78., 0.),
                    CENTER,
                    "Max rank",
                    16.,
                    GREEN,
                );
            }
            ui.spell_tip(
                line,
                spell,
                &ui.rules.classes[p.c].resource.name,
                (rank + 1).min(4),
                None,
                format!("{}  ·  Level {}", step.benefit, step.level),
            );
        }
        ui.label(
            r.left_bottom() + v(26., -39.),
            LEFT,
            "Both specializations share every rank you learn.",
            15.,
            PALE,
        );
        if ui.button(
            box_at(r.right() - 226., r.bottom() - 58., 202., 38.),
            "Open spellbook  ·  P",
            false,
            true,
        ) {
            self.open(g, Panel::Book)
        }
    }
}
