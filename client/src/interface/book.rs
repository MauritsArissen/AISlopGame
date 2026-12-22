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
            let spell = &p.path(rules).spells[i];
            let pos = r.min + v(19. + (n / 5) as f32 * 572., 78. + (n % 5) as f32 * 103.);
            let row = Rect::from_min_size(pos, v(560., 97.));
            let icon = box_at(pos.x + 13., pos.y + 16., 65., 65.);
            let res = ui.sense(row, true);
            let rank = p.rank(i);
            let learned = rank > 0;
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
                if learned {
                    spell.title(rank)
                } else {
                    spell.name.clone()
                },
                17.5,
                if learned { GOLD } else { MUTED },
            );
            let cost = if spell.cost == 0 {
                "Free".to_owned()
            } else {
                format!("{} mana", spell.cost)
            };
            let cd = spell.cooldown(p);
            ui.label(
                row.right_top() + v(-12., 19.),
                RIGHT,
                format!("{cost}   ·   {cd:.2}s"),
                14.,
                if learned { AQUA } else { MUTED },
            );
            ui.wrap(
                pos + v(92., 32.),
                452.,
                &spell.rank(rank).text,
                body(14.5),
                tint,
            );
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
            let next = spell.ranks.get(rank);
            let detail = match next {
                Some(step) if p.level >= step.level => {
                    format!("{} · Train {}", spell.rank(rank).benefit, step.label)
                }
                Some(step) => format!(
                    "{} · {} at level {}",
                    spell.rank(rank).benefit,
                    step.label,
                    step.level
                ),
                None => format!("{} · Max rank", spell.rank(rank).benefit),
            };
            ui.label(
                row.right_bottom() - v(12., 13.),
                RIGHT,
                detail,
                13.5,
                if next.is_some_and(|s| p.level >= s.level) {
                    GREEN
                } else {
                    MUTED
                },
            );
            if res.secondary_clicked()
                && next.is_some()
                && let Some(n) = rules.npcs.iter().find(|v| v.trainer == Some(p.c))
            {
                g.view.pin = Some(n.pos());
                self.open(g, Panel::None);
                g.notify("quest", &format!("Marked {} in Bellhaven.", n.name));
                return;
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
        ui.label(r.center_bottom()-v(0.,24.),CENTER,"Drag a spell to slots 1–9   ·   Click to cast   ·   Right-click a spell to locate the trainer for your next rank",16.,PALE);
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
        // Keep lessons in a fixed order while a purchase is in flight.
        // Otherwise a double click could buy the lesson that moved up.
        let path = p.path(ui.rules);
        for (row, i) in [2, 6, 7, 3, 8, 4, 5, 9, 0, 1].into_iter().enumerate() {
            let spell = &path.spells[i];
            let line = Rect::from_min_size(
                r.min + v(19., 127. + row as f32 * 49.5),
                v(r.width() - 38., 46.5),
            );
            let rank = p.rank(i);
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
            ui.spell(p.c, i, icon);
            ui.title(
                line.min + v(55., 13.),
                LEFT,
                spell.title(rank + 1),
                16.8,
                color,
            );
            let subtitle = if rank == 0 {
                format!("{}   ·   {} mana", spell.target(), spell.cost)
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
            ui.hint(line,&spell.title(rank+1),format!("{}  ·  Level {}  ·  {} mana\n{}\n{}\n\nRanks are shared by both specializations.",step.benefit,step.level,spell.cost,spell.target(),step.text),GOLD);
        }
        ui.label(
            r.left_bottom() + v(26., -39.),
            LEFT,
            "Both paths share every rank you learn.",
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
        let tree = &p.path(ui.rules).tree;
        let learned = p.talents.iter().sum::<u32>();
        let locked = p.combat > 0.;
        let busy = locked || p.gather.is_some() || p.gcd > 0.;
        let mut switch = None;
        for (spec, path) in ui.rules.paths[p.c].iter().enumerate() {
            let current = spec == p.spec;
            let tone = match path.role.as_str() {
                "Tank" => AQUA,
                "Healer" => GREEN,
                _ => GOLD,
            };
            let card = Rect::from_min_size(r.min + v(22. + spec as f32 * 438., 70.), v(427., 87.));
            let response = ui.sense(card, false);
            let hover = response.hovered() && !current && !busy;
            ui.gradient(
                card,
                if current || hover {
                    rgb(0x32465a)
                } else {
                    rgb(0x242c38)
                },
                rgb(0x121825),
                true,
            );
            ui.border(
                card,
                if current { 1.8 } else { 1. },
                if current || hover { tone } else { RIM },
            );
            let icon = Rect::from_min_size(card.min + v(11., 17.), v(53., 53.));
            ui.spell(p.c, if spec == 0 { 0 } else { 1 }, icon);
            ui.border(icon, 1., tone);
            if current {
                ui.gem(icon.center_bottom(), 6., tone)
            }
            ui.title(
                card.min + v(76., 19.),
                LEFT,
                &path.name,
                18.,
                if current { GOLD } else { PALE },
            );
            let status = if current { "Active" } else { "Switch" };
            ui.label(
                card.right_top() + v(-12., 19.),
                RIGHT,
                format!("{}   ·   {status}", path.role),
                14.5,
                tone,
            );
            ui.wrap(
                card.min + v(76., 34.),
                337.,
                &path.note,
                body(14.),
                if current { WHITE } else { PALE },
            );
            if !current {
                let saved = p.reserve_talents.iter().sum::<u32>();
                ui.hint(card,&path.name,format!("{}  ·  {} points saved\nSwitch outside combat. Both paths keep your gear, ranks and shortcuts. Active spells end and cooldowns continue.",path.role,saved),tone);
                if response.clicked() && !busy {
                    switch = Some(spec);
                }
            }
        }
        if let Some(spec) = switch {
            g.cancel_cast();
            g.cancel_aim();
            g.view.auto = false;
            g.send(json!({"t":"specialize","id":spec}));
            self.refund = false;
            return;
        }
        ui.title(
            r.right_top() + v(-140., 90.),
            CENTER,
            format!("{points} unspent  ·  {learned} spent"),
            17.,
            GOLD,
        );
        if ui.button(
            box_at(r.right() - 253., r.top() + 111., 227., 37.),
            if self.refund {
                "Confirm refund"
            } else {
                "Refund this path"
            },
            self.refund,
            !locked && learned > 0,
        ) {
            if self.refund {
                g.send(json!({"t":"respec","spec":p.spec}))
            }
            self.refund = !self.refund;
        }
        let tones = [GREEN, GOLD, AQUA];
        for (i, name) in ["Endurance", "Mastery", "Finesse"].into_iter().enumerate() {
            let pos = r.min + v(205. + i as f32 * 380., 178.);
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
            let pos = r.min + v(24. + col as f32 * 380., 197. + (i / 3) as f32 * 134.);
            let card = Rect::from_min_size(pos, v(362., 114.));
            if talent.parent.is_some() {
                let mid = card.center_top();
                let c = if enough { tone } else { rgb(0x495361) };
                ui.line(mid - v(0., 20.), mid, 2., c);
                ui.gem(mid - v(0., 10.), 5.5, c);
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
                ui.icon("supplies", i, icon, tone);
            } else {
                let link = if p.spec == 1 {
                    [
                        [0, 0, 7],
                        [2, 1, 1],
                        [2, 0, 9],
                        [1, 1, 0],
                        [2, 1, 3],
                        [1, 0, 1],
                        [1, 1, 7],
                    ]
                } else {
                    [
                        [1, 0, 2],
                        [2, 1, 2],
                        [1, 0, 3],
                        [3, 1, 0],
                        [2, 1, 3],
                        [1, 2, 9],
                        [1, 2, 9],
                    ]
                }[p.c][i - 6];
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
                    pos + v(77., 95.),
                    LEFT,
                    format!("Needs {} in {prev}", talent.required),
                    14.,
                    MUTED,
                );
            } else {
                for j in 0..talent.max {
                    ui.gem(
                        pos + v(86. + j as f32 * 19., 94.),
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
                g.send(json!({"t":"talent","id":i,"spec":p.spec}));
                self.refund = false;
            }
        }
        ui.label(r.center_bottom()-v(0.,25.),CENTER,if locked{"Leave combat to change talents."}else{"Each path gets one point per level from level 2. Invest two points in a talent to unlock the next one."},15.5,MUTED);
    }
}
