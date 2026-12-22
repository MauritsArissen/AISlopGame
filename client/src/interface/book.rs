use super::{bindings::Drag, controller::Panel, hud::Hud, skin::*};
use crate::{content::Site, game::Game};
use egui::PointerButton;
use serde_json::json;

impl Hud {
    pub fn book(&mut self, ui: &mut Ink, g: &mut Game, r: Rect) {
        let rules = ui.rules;
        let p = &g.snapshot.me;
        let color = hex(&rules.classes[p.c].color);
        let points = p.available_points();
        ui.title(
            r.min + v(348., 34.),
            LEFT,
            &rules.classes[p.c].name,
            21.,
            color,
        );
        ui.label(
            r.min + v(554., 34.),
            LEFT,
            format!("Level {}", p.level),
            16.,
            MUTED,
        );
        for (page, name) in ["Spells  ·  K", "Talents  ·  N"].iter().enumerate() {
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
            return self.talent_tree(ui, g, r);
        }
        for (n, i) in [0, 1, 2, 6, 7, 3, 8, 4, 5, 9].into_iter().enumerate() {
            let spell = &rules.spellbooks[p.c][i];
            let pos = r.min + v(19. + (n / 5) as f32 * 572., 78. + (n % 5) as f32 * 103.);
            let row = Rect::from_min_size(pos, v(560., 97.));
            let icon = box_at(pos.x + 13., pos.y + 16., 65., 65.);
            let res = ui.sense(row, true);
            let learned = p.learned.contains(&i);
            let hover = res.hovered();
            let active = (0..9).find(|&slot| p.bound_spell(slot) == Some(i));
            ui.gradient(
                row,
                if hover { rgb(0x394659) } else { rgb(0x253040) },
                rgb(0x151b26),
                false,
            );
            ui.border(row, 1., if hover { GOLD } else { rgb(0x48515b) });
            ui.flat(
                box_at(pos.x + 1., pos.y + 2., 3., 93.),
                if learned { color } else { rgb(0x586371) },
            );
            ui.spell(p.c, i, icon);
            if !learned {
                ui.flat(icon, Color::from_black_alpha(155));
                ui.title(
                    icon.center(),
                    CENTER,
                    if p.level >= spell.level {
                        "Train".to_owned()
                    } else {
                        format!("Lv {}", spell.level)
                    },
                    16.,
                    WHITE,
                );
            }
            if let Some(key) = active {
                let b = icon.left_top() + v(6., 6.);
                ui.p().circle_filled(b, 11.5, SHADE);
                ui.p().circle_stroke(b, 11.5, (1.2, GOLD));
                ui.title(b, CENTER, (key + 1).to_string(), 14., PALE);
            }
            let tint = if learned { PALE } else { MUTED };
            ui.title(
                pos + v(92., 18.),
                LEFT,
                &spell.name,
                17.5,
                if learned { GOLD } else { MUTED },
            );
            let cost = if spell.cost == 0 {
                "Free".to_owned()
            } else {
                format!("{} focus", spell.cost)
            };
            let cd = spell.cooldown(p.talents[5]);
            ui.label(
                row.right_top() + v(-12., 19.),
                RIGHT,
                format!("{cost}   ·   {cd:.2}s"),
                14.,
                if learned { AQUA } else { MUTED },
            );
            ui.wrap(pos + v(92., 32.), 452., &spell.text, body(14.5), tint);
            ui.label(
                pos + v(92., 84.),
                LEFT,
                spell.target(),
                13.5,
                if learned { color } else { MUTED },
            );
            if !learned {
                if let Some(trainer) = rules.npcs.iter().find(|v| v.trainer == Some(p.c)) {
                    ui.label(
                        row.right_bottom() - v(12., 13.),
                        RIGHT,
                        "Locate trainer",
                        13.5,
                        GOLD,
                    );
                    ui.hint(
                        row,
                        &trainer.name,
                        "Click to mark your trainer in Bellhaven.",
                        GOLD,
                    );
                    if res.clicked() {
                        g.view.pin = Some(trainer.pos());
                        self.open(g, Panel::None);
                        g.notify("quest", &format!("Marked {} in Bellhaven.", trainer.name));
                        return;
                    }
                }
                continue;
            }
            if res.drag_started_by(PointerButton::Primary) {
                self.drag_binding = Some(Drag::spell(i));
            }
            if res.clicked() {
                g.spell(rules, i, false);
                if g.view.aiming.is_some() {
                    self.open(g, Panel::None)
                }
                return;
            }
        }
        ui.label(r.center_bottom()-v(0.,24.),CENTER,"Drag a spell to slots 1–9   ·   Click to cast   ·   Drag slots to swap   ·   Right-click a slot to clear it",16.,PALE);
    }

    pub(super) fn lessons(&mut self, ui: &mut Ink, g: &mut Game, n: &Site) {
        let r = super::layout::pane(
            ui,
            &mut g.options,
            14,
            Rect::from_center_size(ui.screen.center() - v(0., 39.), v(744., 690.)),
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
            r.right_top() - v(70., 35.),
            RIGHT,
            format!("{} copper", p.coins),
            16.,
            GOLD,
        );
        ui.wrap(r.min + v(128., 76.), 576., &n.say, body(15.), PALE);
        ui.rule(r.left() + 16., r.top() + 120., r.width() - 32.);
        for (row, i) in [2, 6, 7, 3, 8, 4, 5, 9].into_iter().enumerate() {
            let spell = &ui.rules.spellbooks[p.c][i];
            let line = Rect::from_min_size(
                r.min + v(19., 130. + row as f32 * 61.),
                v(r.width() - 38., 57.),
            );
            let learned = p.learned.contains(&i);
            let payable = p.level >= spell.level && p.coins >= spell.price && p.combat <= 0.;
            let color = if learned {
                GREEN
            } else if payable {
                GOLD
            } else {
                MUTED
            };
            ui.gradient(line, rgb(0x252e3d), rgb(0x161b28), true);
            let icon = Rect::from_min_size(line.min + v(5., 5.), v(47., 47.));
            ui.spell(p.c, i, icon);
            ui.title(line.min + v(66., 17.), LEFT, &spell.name, 17.5, color);
            ui.label(
                line.min + v(66., 39.),
                LEFT,
                format!(
                    "Level {}   ·   {}   ·   {} focus",
                    spell.level,
                    spell.target(),
                    spell.cost
                ),
                14.,
                PALE,
            );
            let price = if spell.price > 0 {
                format!("{} copper", spell.price)
            } else {
                "Free".into()
            };
            if learned {
                ui.label(
                    line.right_center() - v(77., 0.),
                    CENTER,
                    "Learned",
                    16.,
                    GREEN,
                );
            } else {
                ui.label(
                    line.right_center() - v(157., 0.),
                    RIGHT,
                    &price,
                    15.,
                    if p.coins < spell.price { RED } else { GOLD },
                );
                let label = if p.level < spell.level {
                    format!("Level {}", spell.level)
                } else if p.combat > 0. {
                    "In combat".into()
                } else {
                    "Learn".into()
                };
                if ui.button(
                    center(line.right() - 78., line.center().y, 136., 38.),
                    &label,
                    true,
                    payable,
                ) {
                    g.send(json!({"t":"learn","npc":n.id,"id":i}));
                }
            }
            ui.ability_tip(line, p.c, i);
        }
        ui.label(
            r.left_bottom() + v(26., -39.),
            LEFT,
            "Drag learned spells from your spellbook onto keys 1–9.",
            15.,
            PALE,
        );
        if ui.button(
            box_at(r.right() - 226., r.bottom() - 58., 202., 38.),
            "Open spellbook  ·  K",
            false,
            true,
        ) {
            self.open(g, Panel::Book)
        }
    }

    fn talent_tree(&mut self, ui: &mut Ink, g: &mut Game, r: Rect) {
        let p = &g.snapshot.me;
        let points = p.available_points();
        let tree = &ui.rules.trees_of_talents[p.c];
        let learned = p.talents.iter().sum::<u32>();
        let locked = p.combat > 0.;
        let left = r.min + v(24., 93.);
        ui.title(left, LEFT, format!("{points} unspent"), 18., GOLD);
        ui.label(
            left + v(153., 0.),
            LEFT,
            format!("{learned} spent   ·   Earn one point per level from level 2"),
            16.,
            MUTED,
        );
        if ui.button(
            box_at(r.right() - 247., r.top() + 78., 222., 34.),
            if self.refund {
                "Confirm refund"
            } else {
                "Refund all points"
            },
            self.refund,
            !locked && learned > 0,
        ) {
            if self.refund {
                g.send(json!({"t":"respec"}))
            }
            self.refund = !self.refund;
        }
        let tones = [GREEN, GOLD, AQUA];
        for (i, name) in ["Endurance", "Power", "Finesse"].into_iter().enumerate() {
            let pos = r.min + v(205. + i as f32 * 380., 141.);
            ui.line(pos - v(165., 0.), pos - v(78., 0.), 1., alpha(tones[i], 98));
            ui.line(pos + v(78., 0.), pos + v(165., 0.), 1., alpha(tones[i], 98));
            ui.title(pos, CENTER, name, 20., tones[i]);
        }
        for (i, talent) in tree.iter().enumerate() {
            let col = i % 3;
            let rank = p.talents[i];
            let enough = talent
                .parent
                .is_none_or(|j| p.talents[j] >= talent.required);
            let available = !locked && enough && points > 0 && rank < talent.max;
            let tone = tones[col];
            let pos = r.min + v(24. + col as f32 * 380., 164. + (i / 3) as f32 * 149.);
            let card = Rect::from_min_size(pos, v(362., 122.));
            if talent.parent.is_some() {
                let mid = card.center_top();
                let c = if enough { tone } else { rgb(0x495361) };
                ui.line(mid - v(0., 26.), mid, 2., c);
                ui.gem(mid - v(0., 13.), 5.5, c);
            }
            let active = rank > 0 || available;
            ui.gradient(
                card,
                if active { rgb(0x293848) } else { rgb(0x1d2533) },
                rgb(0x111621),
                false,
            );
            ui.border(
                card,
                1.3,
                if rank > 0 {
                    tone
                } else if available {
                    RIM
                } else {
                    rgb(0x3e4655)
                },
            );
            let icon = Rect::from_min_size(pos + v(12., 13.), v(52., 52.));
            if i < 6 {
                ui.tile(ui.art.supplies.id(), i, 4, 4, icon, tone);
            } else {
                let link = [[1, 0, 2], [2, 1, 7], [1, 0, 3], [3, 1, 0]][p.c][i - 6];
                ui.spell(p.c, link, icon);
            }
            if !active {
                ui.flat(icon, Color::from_black_alpha(110))
            }
            ui.title(
                pos + v(77., 21.),
                LEFT,
                &talent.name,
                17.,
                if enough { PALE } else { MUTED },
            );
            ui.wrap(
                pos + v(77., 39.),
                272.,
                &talent.text,
                body(14.5),
                if enough { WHITE } else { MUTED },
            );
            ui.title(
                pos + v(38., 92.),
                CENTER,
                format!("{rank} / {}", talent.max),
                16.,
                if rank > 0 { tone } else { MUTED },
            );
            if !enough {
                let prev = &tree[talent.parent.unwrap()].name;
                ui.label(
                    pos + v(77., 100.),
                    LEFT,
                    format!("Needs {} in {prev}", talent.required),
                    14.,
                    MUTED,
                );
            } else {
                for j in 0..talent.max {
                    ui.gem(
                        pos + v(86. + j as f32 * 19., 99.),
                        6.,
                        if j < rank { tone } else { rgb(0x4c5566) },
                    );
                }
            }
            if rank == talent.max {
                ui.label(card.max - v(14., 21.), RIGHT, "Learned", 15., tone);
            } else if ui.button(
                Rect::from_min_size(card.max - v(48., 40.), v(35., 30.)),
                "+",
                available,
                available,
            ) {
                g.send(json!({"t":"talent","id":i}));
                self.refund = false;
            }
        }
        ui.label(r.center_bottom()-v(0.,25.),CENTER,if locked{"Leave combat to change talents."}else{"Invest two points to open the next talent in a branch. You can refund points for free outside combat."},15.5,MUTED);
    }
}
