//! Orders connect the field guide, workshop, buyer and companion collection.
//! The client suggests a route. The realm owns progress and rewards.
use super::{controller::Panel, hud::Hud, skin::*};
use crate::{
    actors::Look,
    content::{Guild, Rules},
    game::Game,
    net::replication::Hero,
};
use serde_json::json;

fn completed(p: &Hero, guild: &Guild) -> u32 {
    p.deliveries
        .get(&guild.product)
        .copied()
        .unwrap_or_default()
}

fn seals(p: &Hero, r: &Rules) -> usize {
    r.guilds.iter().filter(|o| completed(p, o) > 0).count()
}

impl Hud {
    pub fn guild(&mut self, ui: &mut Ink, g: &mut Game, r: Rect) {
        let rules = ui.rules;
        let p = &g.snapshot.me;
        let a = r.min;
        let count = seals(p, rules);
        ui.label(
            a + v(226., 34.),
            LEFT,
            format!("{count} / {} seals", rules.guilds.len()),
            17.,
            if count == rules.guilds.len() {
                GREEN
            } else {
                PALE
            },
        );
        if ui.button(
            box_at(a.x + 398., a.y + 16., 147., 36.),
            "Professions",
            false,
            true,
        ) {
            let skill = rules
                .guilds
                .iter()
                .find(|o| o.product == self.info)
                .map(|o| o.trade.clone())
                .unwrap_or_default();
            self.open(g, Panel::Trades);
            self.info = skill;
            return;
        }
        for (page, name) in ["Orders", "Collection"].into_iter().enumerate() {
            if ui.button(
                box_at(a.x + 553. + 133. * page as f32, a.y + 16., 126., 36.),
                name,
                self.page == page,
                true,
            ) {
                self.page = page;
            }
        }
        if self.page == 1 {
            self.collection(ui, g, r, count);
            return;
        }
        if !rules.guilds.iter().any(|o| o.product == self.info) {
            // Suggest a ready order first, then a short trip for a beginner.
            if let Some(o) = rules.guilds.iter().min_by_key(|o| {
                let d = rules
                    .npc(&o.npc)
                    .map_or(f32::MAX, |n| n.pos().distance_squared(g.driver.pos));
                (p.count(&o.product) == 0, completed(p, o) > 0, d as u32)
            }) {
                self.info = o.product.clone();
            }
        }
        for (i, o) in rules.guilds.iter().enumerate() {
            let row = box_at(a.x + 20., a.y + 78. + 43.6 * i as f32, 236., 41.);
            let hit = ui.sense(row, false);
            if hit.clicked() {
                self.info = o.product.clone();
            }
            let selected = self.info == o.product;
            let done = completed(p, o) > 0;
            let ready = p.count(&o.product) > 0;
            if selected || hit.hovered() {
                ui.gradient(
                    row,
                    alpha(RIM, if selected { 112 } else { 49 }),
                    Color::TRANSPARENT,
                    true,
                );
            }
            ui.item(
                &rules.items[&o.product],
                Rect::from_center_size(row.left_center() + v(23., 0.), v(35., 35.)),
            );
            ui.title(
                row.left_center() + v(53., 0.),
                LEFT,
                &o.trade,
                16.,
                if selected { GOLD } else { PALE },
            );
            let mark = row.right_center() - v(15., 0.);
            if ready {
                ui.title(mark, CENTER, "!", 21., GOLD);
            } else {
                ui.gem(mark, 5., if done { GREEN } else { rgb(0x4c433c) });
            }
            if hit.hovered() {
                ui.hint(
                    row,
                    &rules.items[&o.product].name,
                    if ready {
                        "Ready for delivery"
                    } else if done {
                        "Seal earned · Repeat for copper"
                    } else {
                        "First delivery unlocks a companion"
                    },
                    GOLD,
                );
            }
        }
        ui.line(
            a + v(264., 79.),
            a + v(264., r.height() - 23.),
            1.,
            alpha(RIM, 95),
        );
        let Some(o) = rules.guilds.iter().find(|o| o.product == self.info) else {
            return;
        };
        let Some(n) = rules.npc(&o.npc) else { return };
        let town = rules
            .waystones
            .iter()
            .find(|s| s.kind == n.town)
            .map_or("", |s| s.name.as_str());
        let d = n.pos().distance(g.driver.pos);
        let x = a.x + 286.;
        let right = r.right() - 26.;
        let w = right - x;
        let at = |y| pt(x, a.y + y);
        let title = &rules.items[&o.product];
        let earned = completed(p, o);
        let ready = p.count(&o.product) > 0;
        ui.portrait(&Look::npc(n), at(120.) + v(39., 0.), 38., GOLD);
        ui.title(at(102.) + v(92., 0.), LEFT, &title.name, 22., GOLD);
        ui.label(
            at(136.) + v(92., 0.),
            LEFT,
            format!("{}   ·   {town}", n.name),
            16.,
            PALE,
        );
        if ui.button(
            box_at(right - 148., a.y + 98., 148., 39.),
            &format!("Buyer   ·   {d:.0} m"),
            false,
            true,
        ) {
            self.point_to(g, n.pos());
            return;
        }
        ui.wrap(at(168.), w, &n.say, body(16.), PALE);
        ui.rule(x, a.y + 234., w);
        let has_tool = p.tools.get(&o.trade) == Some(&o.tool);
        let marks = p.work_marks.get(&o.trade).copied().unwrap_or_default();
        let rank = p.skills.get(&o.trade).copied().unwrap_or(1);
        for (i, id) in [&o.tool, &o.find, &o.product].into_iter().enumerate() {
            let top = a.y + 247. + 74. * i as f32;
            let row = box_at(x, top, w, 68.);
            let success = match i {
                0 => has_tool,
                1 => p.count(id) > 0,
                _ => ready,
            };
            ui.gradient(
                row,
                alpha(
                    if success {
                        rgb(0x24574c)
                    } else {
                        rgb(0x334156)
                    },
                    132,
                ),
                alpha(SHADE, 54),
                true,
            );
            let icon = box_at(x + 8., top + 8., 52., 52.);
            ui.item(&rules.items[id], icon);
            self.item_tip(ui, icon, &rules.items[id]);
            ui.title(
                pt(x + 76., top + 20.),
                LEFT,
                &rules.items[id].name,
                17.,
                if success { GREEN } else { PALE },
            );
            let (line, button) = if i == 1 {
                let line = if has_tool {
                    format!(
                        "{} on hand   ·   Perfect or {marks}/3 regular jobs",
                        p.count(id)
                    )
                } else {
                    format!("Use the tool, then practise {}", o.trade)
                };
                (line, "Practise")
            } else {
                let (station, level, ..) = &rules.recipes[id];
                let known = i == 0 && has_tool;
                let use_tool = i == 0 && !has_tool && p.count(id) > 0;
                let line = if known {
                    format!("In your kit   ·   {} rank {rank}", o.trade)
                } else if use_tool {
                    "In your bag   ·   Permanent tool".into()
                } else if ready && i == 2 {
                    format!("{} in your bag   ·   Ready for delivery", p.count(id))
                } else {
                    format!("{station}   ·   Rank {level}")
                };
                (line, if use_tool { "Use tool" } else { "View recipe" })
            };
            ui.label(pt(x + 76., top + 46.), LEFT, line, 15., MUTED);
            if ui.button(
                box_at(right - 150., top + 14., 141., 40.),
                button,
                i == 0 && !has_tool,
                true,
            ) {
                if i == 0 && !has_tool && p.count(id) > 0 {
                    g.send(json!({"t":"use","id":id}));
                } else {
                    self.open(g, Panel::Trades);
                    if i == 1 {
                        self.info = o.trade.clone();
                    } else {
                        self.show_recipe(rules, id);
                    }
                }
                return;
            }
        }
        ui.rule(x, a.y + 477., w);
        let pet = &rules.items[&o.friend];
        let icon = box_at(x + 1., a.y + 498., 65., 65.);
        ui.item(pet, icon);
        self.item_tip(ui, icon, pet);
        ui.title(
            at(510.) + v(82., 0.),
            LEFT,
            &pet.name,
            19.,
            if earned > 0 { GREEN } else { GOLD },
        );
        ui.label(
            at(540.) + v(82., 0.),
            LEFT,
            if earned > 0 {
                format!("Seal earned   ·   Delivered {earned}")
            } else {
                "First delivery   ·   Companion".into()
            },
            16.,
            PALE,
        );
        ui.label(
            at(584.),
            LEFT,
            format!(
                "{} copper per delivery   ·   {} XP",
                o.fee,
                if earned == 0 { 65 } else { 12 }
            ),
            16.,
            GOLD,
        );
        let nearby = d < 4.75;
        let deliver = nearby && ready;
        let button = if deliver {
            "Deliver order"
        } else if ready {
            "Locate buyer"
        } else if earned > 0 {
            "Collection"
        } else {
            "View rewards"
        };
        if ui.button(
            box_at(right - 188., a.y + 516., 188., 45.),
            button,
            ready,
            !deliver || p.combat <= 0. && p.gather.is_none(),
        ) {
            if deliver {
                g.send(json!({"t":"deliver","npc":n.id,"id":o.product}));
            } else if ready {
                self.point_to(g, n.pos());
            } else {
                self.page = 1;
            }
        }
    }

    fn collection(&mut self, ui: &mut Ink, g: &Game, r: Rect, count: usize) {
        let rules = ui.rules;
        let a = r.min;
        let p = &g.snapshot.me;
        let x = a.x + 24.;
        let pitch = (r.width() - 42.) / 4.;
        ui.title(pt(x, a.y + 96.), LEFT, "Travel companions", 20., GOLD);
        ui.label(
            pt(r.right() - 26., a.y + 97.),
            RIGHT,
            "Choose a friend to follow you. Click again to dismiss.",
            16.,
            PALE,
        );
        for (i, o) in rules.guilds.iter().enumerate() {
            let card = box_at(
                x + (i % 4) as f32 * pitch,
                a.y + 121. + 91. * (i / 4) as f32,
                pitch - 8.,
                84.,
            );
            let active = p.companion == o.friend;
            let unlocked = completed(p, o) > 0;
            if collection_card(ui, card, &o.friend, &o.trade, unlocked, active) {
                if unlocked {
                    g.send(json!({"t":"companion","id":if active{""}else{&o.friend}}));
                } else {
                    self.info = o.product.clone();
                    self.page = 0;
                }
                return;
            }
        }
        ui.rule(x, a.y + 402., r.width() - 48.);
        ui.title(pt(x, a.y + 433.), LEFT, "Riding outfits", 20., GOLD);
        ui.label(
            pt(r.right() - 26., a.y + 433.),
            RIGHT,
            if p.horse {
                "Choose a look for your mount. Click again for Chestnut."
            } else {
                "Learn Chestnut Reins from your bags to ride."
            },
            16.,
            PALE,
        );
        for (i, b) in rules.barding.iter().enumerate() {
            let card = box_at(x + i as f32 * pitch, a.y + 457., pitch - 8., 94.);
            let active = p.barding == b.id;
            let available = count >= b.seals;
            if collection_card(
                ui,
                card,
                &b.id,
                &format!("{} seals", b.seals),
                available,
                active,
            ) && available
            {
                g.send(json!({"t":"barding","id":if active{""}else{&b.id}}));
            }
        }
        ui.label(
            pt(r.center().x, a.y + 585.),
            CENTER,
            "Complete a new order to earn its seal. Companions and riding outfits are cosmetic.",
            16.,
            MUTED,
        );
    }
}

fn collection_card(
    ui: &mut Ink,
    r: Rect,
    id: &str,
    requirement: &str,
    available: bool,
    active: bool,
) -> bool {
    let item = &ui.rules.items[id];
    let res = ui.sense(r, false);
    let color = if active {
        rgb(0x21644b)
    } else if available {
        rgb(0x384960)
    } else {
        rgb(0x27232a)
    };
    ui.gradient(r, alpha(color, 184), alpha(SHADE, 173), true);
    ui.border(
        r,
        1.,
        if res.hovered() {
            GOLD
        } else if active {
            GREEN
        } else {
            alpha(RIM, 85)
        },
    );
    let icon = Rect::from_center_size(r.left_center() + v(37., 0.), v(55., 55.));
    ui.item(item, icon);
    if !available {
        ui.flat(icon, Color::from_black_alpha(119));
    }
    let start = r.left_top() + v(75., if item.icon >= 12 { 13. } else { 16. });
    ui.wrap(
        start,
        r.width() - 79.,
        &item.name,
        serif(15.),
        if active {
            GREEN
        } else if available {
            GOLD
        } else {
            MUTED
        },
    );
    ui.label(
        r.left_bottom() + v(75., -20.),
        LEFT,
        if active {
            "Selected"
        } else if available {
            if item.icon >= 12 { "Wear" } else { "Summon" }
        } else {
            requirement
        },
        14.,
        if available { PALE } else { MUTED },
    );
    if res.hovered() {
        let mut line = item.note.clone();
        if !available && item.icon < 12 {
            line.push_str("\nClick to see this order.");
        }
        ui.hint(r, &item.name, line, hex(&ui.rules.colors[item.q]));
    }
    res.clicked()
}
