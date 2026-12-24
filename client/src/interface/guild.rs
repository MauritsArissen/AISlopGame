//! Orders connect the field guide, workshop, buyer and companion collection.
//! The client suggests a route. The realm owns progress and rewards.
use super::{
    book::caption_of,
    controller::Panel,
    hud::Hud,
    layout,
    skin::*,
    window::{Emblem, FADED, INK, RED_INK, Sign, inside},
};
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
    pub fn guild(&mut self, ui: &mut Ink, g: &mut Game) {
        let rules = ui.rules;
        let base = layout::side(ui.screen, 860., 600.);
        let sign = Emblem::Sign(Sign::Seal);
        let title = if self.page == 1 { "Collection" } else { "Guild orders" };
        let Some(r) = self.shell(ui, g, Panel::Guild, base, title, sign) else {
            return;
        };
        if self.trade_tabs(ui, g, r, self.page + 1) {
            return;
        }
        let p = &g.snapshot.me;
        let count = seals(p, rules);
        let room = inside(r);
        if self.page == 1 {
            return self.collection(ui, g, room, count);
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
        let list = Rect::from_min_max(room.min, pt(room.left() + 206., room.bottom()));
        let head = format!("{count} of {} seals", rules.guilds.len());
        ui.section(list.min + v(2., 7.), list.width() - 2., &head);
        let pitch = ((list.height() - 21.) / rules.guilds.len() as f32).min(43.);
        for (i, o) in rules.guilds.iter().enumerate() {
            let y = list.top() + 21. + i as f32 * pitch;
            let row = box_at(list.left(), y, list.width(), pitch - 4.);
            let hit = ui.sense(row, false);
            if hit.clicked() {
                self.info = o.product.clone();
            }
            let on = self.info == o.product;
            let done = completed(p, o) > 0;
            let ready = p.count(&o.product) > 0;
            ui.card(row, on, hit.hovered());
            let side = row.height() - 7.;
            let icon = box_at(row.left() + 6., row.top() + 3.5, side, side);
            ui.item(&rules.items[&o.product], icon);
            let c = if on { GOLD } else { PALE };
            ui.title(pt(icon.right() + 9., row.center().y), LEFT, &o.trade, 14.5, c);
            let mark = row.right_center() - v(17., 0.);
            if ready {
                ui.mark("?", mark, 24.);
            } else {
                ui.gem(mark, 4.6, if done { GREEN } else { rgb(0x4a5060) });
            }
            let text = if ready {
                "Ready for delivery"
            } else if done {
                "Seal earned · Repeat for copper"
            } else {
                "First delivery unlocks a companion"
            };
            ui.hint(row, &rules.items[&o.product].name, text, GOLD);
        }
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
        let room = Rect::from_min_max(pt(list.right() + 16., room.top()), room.max);
        let title = &rules.items[&o.product];
        let earned = completed(p, o);
        let ready = p.count(&o.product) > 0;
        // Who asks for it, in their own words.
        let words = ui.tall(room.width() - 110., &n.say, script(16.));
        let slip = box_at(room.left(), room.top() - 2., room.width(), (words + 58.).max(92.));
        ui.paper(slip);
        ui.portrait(&Look::npc(n), slip.left_center() + v(46., 0.), 31., GOLD);
        let left = slip.left() + 92.;
        ui.write(pt(left, slip.top() + 21.), LEFT, &title.name, serif(18.), RED_INK);
        let from = format!("{}, {town}", n.name);
        let side = pt(slip.right() - 18., slip.top() + 22.);
        ui.write(side, RIGHT, from, script(15.), FADED);
        let at = pt(left, slip.top() + 38.);
        ui.pen(at, slip.right() - 18. - left, &n.say, script(16.), INK);
        // Three steps, one after the other.
        let foot = 92.;
        let top = slip.bottom() + 18.;
        ui.section(pt(room.left() + 2., top), room.width() - 2., "How to fill the order");
        let first = top + 15.;
        let pitch = ((room.bottom() - foot - first) / 3.).min(70.);
        let has_tool = p.tools.get(&o.trade) == Some(&o.tool);
        let marks = p.work_marks.get(&o.trade).copied().unwrap_or_default();
        let rank = p.skills.get(&o.trade).copied().unwrap_or(1);
        for (i, id) in [&o.tool, &o.find, &o.product].into_iter().enumerate() {
            let row = box_at(room.left(), first + pitch * i as f32, room.width(), pitch - 6.);
            let item = &rules.items[id];
            let success = match i {
                0 => has_tool,
                1 => p.count(id) > 0,
                _ => ready,
            };
            let (line, button) = if i == 1 {
                let line = if has_tool {
                    let own = p.count(id);
                    format!("You have {own}  ·  Perfect work or {marks} of 3 regular jobs")
                } else {
                    format!("Use the tool, then practise {}", o.trade)
                };
                (line, "Practise")
            } else {
                let (station, level, ..) = &rules.recipes[id];
                let use_tool = i == 0 && !has_tool && p.count(id) > 0;
                let line = if i == 0 && has_tool {
                    format!("In your kit  ·  {} rank {rank}", o.trade)
                } else if use_tool {
                    "In your bag  ·  Yours forever once used".into()
                } else if ready && i == 2 {
                    format!("{} in your bag  ·  Ready for delivery", p.count(id))
                } else {
                    format!("Make it with {station}, rank {level}")
                };
                (line, if use_tool { "Use tool" } else { "View recipe" })
            };
            let step = pt(row.left() + 20., row.center().y);
            let icon = {
                ui.card(row, false, ui.under(row));
                let side = row.height() - 12.;
                box_at(row.left() + 38., row.top() + 6., side, side)
            };
            if success {
                ui.stamp(&ui.art.kit.check_on, center(step.x, step.y, 22., 22.), Color::WHITE);
            } else {
                ui.title(step, CENTER, (i + 1).to_string(), 17., GOLD);
            }
            ui.cell(icon, item, 1);
            self.item_tip(ui, icon, item);
            let place = center(row.right() - 66., row.center().y, 112., 32.);
            let mut text = row;
            text.set_right(place.left());
            let c = if success { GREEN } else { PALE };
            caption_of(ui, text, icon, &item.name, &line, c, MUTED);
            if ui.button(place, button, i == 0 && !has_tool, true) {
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
        // What it earns, and the last step.
        let y = room.bottom() - foot + 14.;
        ui.section(pt(room.left() + 2., y), room.width() - 2., "What it earns");
        let pet = &rules.items[&o.friend];
        let icon = box_at(room.left() + 2., y + 17., 54., 54.);
        ui.cell(icon, pet, 1);
        self.item_tip(ui, icon, pet);
        let c = if earned > 0 { GREEN } else { GOLD };
        let at = icon.right_top() + v(13., 9.);
        ui.title(at, LEFT, &pet.name, 16., c);
        let line = match earned {
            0 => "Joins you after the first delivery".into(),
            1 => "Yours  ·  Delivered once".into(),
            n => format!("Yours  ·  Delivered {n} times"),
        };
        ui.label(at + v(0., 19.), LEFT, line, 13.5, PALE);
        let xp = if earned == 0 { 65 } else { 12 };
        let line = format!("{} copper and {xp} experience each time", o.fee);
        ui.label(at + v(0., 37.), LEFT, line, 13.5, GOLD);
        let deliver = d < 4.75 && ready;
        let main = box_at(room.right() - 158., y + 18., 158., 34.);
        if deliver {
            let calm = p.combat <= 0. && p.gather.is_none();
            if ui.button(main, "Deliver order", true, calm) {
                g.send(json!({"t":"deliver","npc":n.id,"id":o.product}));
            }
        } else if ui.button(main, "Locate buyer", ready, true) {
            return self.point_to(g, n.pos());
        }
        let far = pt(main.center().x, main.bottom() + 11.);
        ui.label(far, CENTER, format!("{d:.0} m from here"), 13., MUTED);
    }

    fn collection(&mut self, ui: &mut Ink, g: &Game, room: Rect, count: usize) {
        let rules = ui.rules;
        let p = &g.snapshot.me;
        let columns = 4;
        let gap = 8.;
        let wide = (room.width() - gap * 3.) / 4.;
        let rows = rules.guilds.len().div_ceil(columns) + rules.barding.len().div_ceil(columns);
        let pitch = ((room.height() - 92.) / rows as f32).min(98.);
        let place = |top: f32, i: usize| {
            let at = v((i % columns) as f32 * (wide + gap), (i / columns) as f32 * pitch);
            Rect::from_min_size(pt(room.left(), top) + at, v(wide, pitch - 8.))
        };
        let mut top = room.top() + 7.;
        ui.section(pt(room.left() + 2., top), room.width() - 2., "Travel companions");
        top += 16.;
        for (i, o) in rules.guilds.iter().enumerate() {
            let active = p.companion == o.friend;
            let unlocked = completed(p, o) > 0;
            if collection_card(ui, place(top, i), &o.friend, &o.trade, unlocked, active) {
                if unlocked {
                    g.send(json!({"t":"companion","id":if active{""}else{&o.friend}}));
                } else {
                    self.info = o.product.clone();
                    self.page = 0;
                }
                return;
            }
        }
        top += rules.guilds.len().div_ceil(columns) as f32 * pitch + 14.;
        ui.section(pt(room.left() + 2., top), room.width() - 2., "Riding outfits");
        top += 16.;
        for (i, b) in rules.barding.iter().enumerate() {
            let active = p.barding == b.id;
            let able = count >= b.seals;
            let need = format!("{} seals", b.seals);
            if collection_card(ui, place(top, i), &b.id, &need, able, active) && able {
                g.send(json!({"t":"barding","id":if active{""}else{&b.id}}));
            }
        }
        let text = if p.horse {
            "Click a friend or an outfit to use it, and again to put it away. Every new guild order earns another."
        } else {
            "Every first delivery earns a friend. Learn Chestnut Reins from your bags to ride."
        };
        ui.label(room.center_bottom() - v(0., 4.), CENTER, text, 13.5, MUTED);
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
    ui.card(r, active, res.hovered());
    let side = (r.height() - 16.).min(58.);
    let icon = Rect::from_center_size(r.left_center() + v(side * 0.5 + 9., 0.), v(side, side));
    ui.cell(icon, item, 1);
    if !available {
        ui.flat(icon, Color::from_black_alpha(150));
    }
    let c = match (active, available) {
        (true, _) => PALE,
        (_, true) => GOLD,
        _ => MUTED,
    };
    let left = icon.right() + 10.;
    let free = r.right() - left - 8.;
    let galley = ui.p().layout(item.name.clone(), serif(14.), c, free);
    let tall = galley.size().y;
    let top = r.center().y - (tall + 18.) * 0.5;
    ui.wrap(pt(left, top), free, &item.name, serif(14.), c);
    let wear = item.icon >= 12;
    let (note, c) = match (active, available) {
        (true, _) if wear => ("Worn", GREEN),
        (true, _) => ("With you", GREEN),
        (_, true) if wear => ("Wear", PALE),
        (_, true) => ("Summon", PALE),
        _ => (requirement, MUTED),
    };
    ui.label(pt(left, top + tall + 10.), LEFT, note, 13., c);
    if res.hovered() {
        let mut line = item.note.clone();
        if !available && !wear {
            line.push_str("\nClick to see this order.");
        }
        ui.hint(r, &item.name, line, hex(&ui.rules.colors[item.q]));
    }
    res.clicked()
}
