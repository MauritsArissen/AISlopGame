//! Recipes link to other crafts or to a source on the map. A camp link
//! promises only materials that its inhabitants always carry.
use super::{
    book::{caption_of, plate},
    controller::Panel,
    hud::Hud,
    layout,
    skin::*,
    window::{Emblem, Sign, inside},
};
use crate::{
    content::{Item, Recipe, Rules, Site},
    game::Game,
};
use serde_json::json;
use std::collections::BTreeSet;

/// Height of one row in a list of recipes or places.
const ROW: f32 = 58.;
/// Width of one ingredient.
const PART: f32 = 72.;
/// What the hands gather, and what a workshop makes of it.
const GATHERING: [(&str, &str); 5] = [
    ("Fishing", "trout"),
    ("Herbalism", "rose"),
    ("Mining", "ore"),
    ("Woodcutting", "oaklog"),
    ("Excavation", "fossil"),
];
const CRAFTING: [(&str, &str); 7] = [
    ("Alchemy", "potion"),
    ("Cooking", "feast"),
    ("Jewelcrafting", "drop"),
    ("Leatherworking", "leather"),
    ("Smithing", "ingot"),
    ("Tailoring", "thread"),
    ("Woodworking", "board"),
];

fn recipes_for<'a>(rules: &'a Rules, skill: &str) -> Vec<(&'a String, &'a Recipe)> {
    let mut recipes: Vec<_> = rules.recipes.iter().filter(|(_, r)| r.0 == skill).collect();
    // Teach the first transformation before an equal-rank recipe which consumes it.
    recipes.sort_by_key(|(_, r)| (r.1, r.2.keys().any(|id| rules.recipes.contains_key(id))));
    recipes
}

enum Source<'a> {
    Recipe(&'a str, u32),
    Tool(&'a crate::content::Guild),
    Site(glam::Vec2, String),
}
fn source<'a>(
    r: &'a Rules,
    id: &str,
    origin: glam::Vec2,
    empty: &BTreeSet<usize>,
) -> Option<Source<'a>> {
    if let Some((skill, rank, ..)) = r.recipes.get(id) {
        return Some(Source::Recipe(skill, *rank));
    }
    if let Some(guild) = r.guilds.iter().find(|g| g.find == id) {
        return Some(Source::Tool(guild));
    }
    let resource = if id == "amber" { "ore" } else { id };
    if let Some(skill) = r.trades.get(resource) {
        // If every known node is empty, the map can still show its location.
        let (index, node) = r
            .nodes
            .iter()
            .enumerate()
            .filter(|(_, n)| n.kind == resource)
            .min_by(|(i, a), (j, b)| {
                empty.contains(i).cmp(&empty.contains(j)).then_with(|| {
                    a.pos()
                        .distance_squared(origin)
                        .total_cmp(&b.pos().distance_squared(origin))
                })
            })?;
        let mut label = if id == "amber" {
            "Mining · Bonus every third seam".into()
        } else {
            skill.clone()
        };
        if empty.contains(&index) {
            label.push_str(" · Regrowing")
        }
        return Some(Source::Site(node.approach(), label));
    }
    let site = r
        .camps
        .iter()
        .filter(|s| {
            r.guaranteed_drops
                .get(&s.species)
                .is_some_and(|drops| drops.iter().any(|k| k == id))
        })
        .min_by(|a, b| {
            a.pos()
                .distance_squared(origin)
                .total_cmp(&b.pos().distance_squared(origin))
        });
    let Some(site) = site else {
        let n = r
            .npcs
            .iter()
            .filter(|n| n.shop.iter().any(|k| k == id))
            .min_by(|a, b| {
                a.pos()
                    .distance_squared(origin)
                    .total_cmp(&b.pos().distance_squared(origin))
            })?;
        return Some(Source::Site(
            n.pos(),
            format!("{} · {} copper", n.name, r.items[id].price),
        ));
    };
    let beast = &r.beasts[&site.species];
    Some(Source::Site(
        site.pos(),
        format!("{} · Level {}", beast.0, beast.2),
    ))
}

impl Hud {
    pub(super) fn point_to(&mut self, g: &mut Game, at: glam::Vec2) {
        g.view.pin = Some(at);
        self.open(g, Panel::Map);
        self.town_map = at.length_squared() < 74. * 74.;
        self.map_center = at;
        self.zoom = 3.2;
    }
    pub(super) fn work_meter(&self, ui: &mut Ink, g: &Game, r: Rect) {
        let Some(job) = &g.snapshot.me.gather else {
            return;
        };
        let fraction = (1. - (job.left - g.elapsed) / job.duration.max(0.01)).clamp(0., 1.);
        let correct = (job.low..=job.high).contains(&fraction);
        let (label, tint) = if job.perfect {
            ("Perfect!", GREEN)
        } else if job.attempted {
            ("Standard yield", MUTED)
        } else if correct {
            ("[ F ]   Now!", GREEN)
        } else if fraction > job.high {
            ("Finishing…", PALE)
        } else {
            ("[ F ]   On green", GOLD)
        };
        ui.slate(r, false);
        let symbol = ui.rules.items.get(&job.product).or_else(|| {
            ui.rules
                .nodes
                .get(job.index)
                .and_then(|n| ui.rules.items.get(&n.kind))
        });
        if let Some(item) = symbol {
            ui.item(item, box_at(r.left() + 9., r.top() + 9., 44., 44.))
        }
        let pos = r.left_top() + v(65., 19.);
        let right = r.right() - 14.;
        let text = if job.remaining > 1 {
            format!("{}  ×{}", job.verb, job.remaining)
        } else {
            job.verb.clone()
        };
        ui.title(pos, LEFT, text, 15., PALE);
        ui.label(pt(right, pos.y), RIGHT, label, 16., tint);
        let track = box_at(pos.x, pos.y + 17., right - pos.x, 12.);
        let fill = |a: f32, b: f32| {
            box_at(
                track.left() + track.width() * a,
                track.top(),
                track.width() * (b - a),
                track.height(),
            )
        };
        ui.p().rect_filled(track, 1., rgb(0x302a31));
        ui.gradient(fill(0., fraction), BRASS, GOLD, true);
        ui.p().rect_filled(
            fill(job.low, job.high),
            1.,
            if correct || job.perfect {
                GREEN
            } else {
                rgb(0x438763)
            },
        );
        ui.border(track, 1., RIM);
        let px = track.left() + track.width() * fraction;
        ui.line(
            pt(px, track.top() - 4.),
            pt(px, track.bottom() + 4.),
            5.,
            SHADE,
        );
        ui.line(
            pt(px, track.top() - 3.),
            pt(px, track.bottom() + 3.),
            3.,
            WHITE,
        );
        if ui.sense(r, false).clicked() && !job.attempted {
            g.send(json!({"t":"technique"}))
        }
        if ui.under(r) {
            ui.hint(
                r,
                &job.trade,
                "Press F or click during the green section for a bonus. Move or press Esc to stop.",
                GOLD,
            );
        }
    }

    pub(super) fn show_recipe(&mut self, rules: &Rules, id: &str) {
        let (trade, ..) = &rules.recipes[id];
        self.info = trade.clone();
        self.item = id.to_owned();
        self.offset = recipes_for(rules, trade)
            .iter()
            .position(|(k, _)| *k == id)
            .unwrap_or_default()
            .saturating_sub(2);
    }
    /// Work, orders and what they earn hang together, so their windows share
    /// their tabs. Returns true when another one was opened.
    pub(super) fn trade_tabs(&mut self, ui: &mut Ink, g: &mut Game, r: Rect, on: usize) -> bool {
        let names = ["Professions", "Guild orders", "Collection"];
        let Some(tab) = ui.tabs(r, &names, on) else {
            return false;
        };
        let from = self.info.clone();
        let orders = &ui.rules.guilds;
        if tab == 0 {
            let order = orders.iter().find(|o| o.product == from);
            self.open(g, Panel::Trades);
            self.info = order.map(|o| o.trade.clone()).unwrap_or_default();
        } else {
            let order = orders.iter().find(|o| {
                o.trade == from || o.find == from || o.product == from
            });
            self.open(g, Panel::Guild);
            self.page = tab - 1;
            self.info = order.map(|o| o.product.clone()).unwrap_or_default();
        }
        true
    }
    /// A row about a thing: its picture, its name and a line under it.
    fn ware(&self, ui: &mut Ink, row: Rect, item: &Item, note: &str, right: f32, on: bool) {
        let icon = plate(ui, row, on, ui.under(row));
        ui.cell(icon, item, 1);
        self.item_tip(ui, icon, item);
        let mut text = row;
        text.set_right(right);
        let c = hex(&ui.rules.colors[item.q]);
        caption_of(ui, text, icon, &item.name, note, c, MUTED);
    }

    pub fn trades(&mut self, ui: &mut Ink, g: &mut Game) {
        let rules = ui.rules;
        let base = layout::side(ui.screen, 860., 600.);
        let sign = Emblem::Sign(Sign::Tools);
        let Some(r) = self.shell(ui, g, Panel::Trades, base, "Professions", sign) else {
            return;
        };
        if self.trade_tabs(ui, g, r, 0) {
            return;
        }
        let me = &g.snapshot.me;
        let ingredient = rules.items.get(&self.info).is_some_and(|it| {
            let used = |row: &Recipe| row.2.contains_key(&self.info);
            it.material || rules.recipes.values().any(used)
        });
        if !me.skills.contains_key(&self.info) && !ingredient {
            self.info = "Smithing".into();
        }
        let room = inside(r);
        let list = Rect::from_min_max(room.min, pt(room.left() + 206., room.bottom()));
        let pitch = ((list.height() - 48.) / 12.).min(39.);
        let mut y = list.top() + 7.;
        let groups: [(&str, &[(&str, &str)]); 2] =
            [("Gathering", &GATHERING), ("Workshop", &CRAFTING)];
        for (name, skills) in groups {
            ui.section(pt(list.left() + 2., y), list.width() - 2., name);
            y += 14.;
            for (skill, id) in skills {
                let row = box_at(list.left(), y, list.width(), pitch - 4.);
                y += pitch;
                let on = self.info == *skill;
                let res = ui.sense(row, false);
                ui.card(row, on, res.hovered());
                let side = row.height() - 7.;
                let icon = box_at(row.left() + 6., row.top() + 3.5, side, side);
                ui.item(&rules.items[*id], icon);
                let c = if on { GOLD } else { PALE };
                let at = pt(icon.right() + 9., row.center().y);
                ui.title(at, LEFT, skill, 14.5, c);
                let rank = me.skills.get(*skill).unwrap_or(&1).to_string();
                ui.title(row.right_center() - v(13., 0.), RIGHT, rank, 14.5, GOLD);
                if res.clicked() {
                    self.info = (*skill).into();
                    self.item.clear();
                    self.offset = 0;
                }
            }
            y += 10.;
        }
        let right = Rect::from_min_max(pt(list.right() + 16., room.top()), room.max);
        if let Some(item) = rules.items.get(&self.info) {
            return self.uses_of(ui, item, right);
        }
        let from = g.driver.pos;
        let near = |n: &&Site| n.pos().distance_squared(from);
        let places = rules.npcs.iter().filter(|n| n.station == self.info);
        let work = places.min_by(|a, b| near(a).total_cmp(&near(b)));
        match work {
            Some(n) => self.workshop(ui, g, n, right),
            None => self.gathering(ui, g, right),
        }
    }
    /// The name of a trade and how far the hero has come in it.
    fn trade_head(&self, ui: &Ink, g: &Game, room: Rect) {
        let rank = g.snapshot.me.skills.get(&self.info).copied().unwrap_or(1);
        let name = ui.title(room.min + v(2., 8.), LEFT, &self.info, 20., GOLD);
        let at = pt(name.right() + 14., room.top() + 10.);
        ui.label(at, LEFT, format!("Rank {rank}"), 14.5, PALE);
    }
    /// Every recipe which asks for something.
    fn uses_of(&mut self, ui: &mut Ink, item: &Item, room: Rect) {
        let rules = ui.rules;
        let icon = box_at(room.left(), room.top() - 4., 42., 42.);
        ui.cell(icon, item, 1);
        self.item_tip(ui, icon, item);
        ui.title(icon.right_top() + v(12., 12.), LEFT, &item.name, 18., GOLD);
        let at = icon.right_top() + v(12., 33.);
        ui.label(at, LEFT, "Used in these recipes", 14., MUTED);
        let mut recipes: Vec<_> = rules
            .recipes
            .iter()
            .filter(|(_, r)| r.2.contains_key(&self.info))
            .collect();
        recipes.sort_by_key(|(_, r)| (&r.0, r.1));
        if recipes.is_empty() {
            let text = "No workshop asks for this. Look in your journal for somebody who does.";
            ui.wrap(room.min + v(0., 62.), room.width(), text, body(15.5), PALE);
        }
        let list = Rect::from_min_max(room.min + v(0., 50.), room.max);
        let mut chosen = None;
        for (row, (id, (skill, rank, cost, _))) in self.rows(ui, list, "uses", recipes) {
            let note = format!("{skill}  ·  Rank {rank}  ·  Needs {}", cost[&self.info]);
            let button = center(row.right() - 64., row.center().y, 108., 32.);
            self.ware(ui, row, &rules.items[id], &note, button.left(), false);
            if ui.button(button, "View recipe", false, true) {
                chosen = Some(id);
            }
        }
        if let Some(id) = chosen {
            self.show_recipe(rules, id);
        }
    }
    /// The part of a list that fits, each with its row.
    fn rows<T>(&mut self, ui: &mut Ink, list: Rect, name: &str, all: Vec<T>) -> Vec<(Rect, T)> {
        let shown = ((list.height() + 5.) / ROW) as usize;
        let more = all.len() > shown;
        let track = box_at(list.right() - 8., list.top() + 2., 6., shown as f32 * ROW - 9.);
        ui.scroll(list, track, name, &mut self.offset, shown, all.len());
        let wide = list.width() - if more { 14. } else { 0. };
        let place = |i: usize| box_at(list.left(), list.top() + i as f32 * ROW, wide, ROW - 5.);
        let part = all.into_iter().skip(self.offset).take(shown);
        part.enumerate().map(|(i, v)| (place(i), v)).collect()
    }
    fn gathering(&mut self, ui: &mut Ink, g: &mut Game, room: Rect) {
        let rules = ui.rules;
        self.trade_head(ui, g, room);
        let details = match self.info.as_str() {
            "Mining" => "Every third seam also yields amber.",
            "Fishing" => "Find a shoal and fish from its bank.",
            "Woodcutting" => "Look for cut stumps and fallen boughs.",
            "Herbalism" => "Look for flowers and fungi in the wild.",
            _ => "Brush old relics free of the soil.",
        };
        let text = format!(
            "{details} Press F to begin, and press it again while the marker is on green for an extra item. From rank 5 every find counts double."
        );
        let at = room.min + v(2., 28.);
        let top = ui.wrap(at, room.width() - 4., text, body(14.5), PALE) + 12.;
        let from = g.driver.pos;
        let mut finds: Vec<_> = rules
            .trades
            .iter()
            .filter(|(_, name)| **name == self.info)
            .filter_map(|(id, _)| {
                match source(rules, id, from, &g.snapshot.depleted) {
                    Some(Source::Site(pos, how)) => Some((id, pos, how)),
                    _ => None,
                }
            })
            .collect();
        finds.sort_by(|a, b| {
            let far = |p: glam::Vec2| p.distance_squared(from);
            far(a.1).total_cmp(&far(b.1))
        });
        let list = Rect::from_min_max(pt(room.left(), top), room.max);
        for (row, (id, pos, how)) in self.rows(ui, list, "finds", finds) {
            let mut note = format!("{:.0} m away", pos.distance(from));
            note.push_str(&format!("  ·  You have {}", g.snapshot.me.count(id)));
            if how.contains("Regrowing") {
                note.push_str("  ·  Regrowing");
            }
            let button = center(row.right() - 66., row.center().y, 112., 32.);
            self.ware(ui, row, &rules.items[id], &note, button.left(), false);
            if ui.button(button, "Show on map", false, true) {
                return self.point_to(g, pos);
            }
        }
    }
    fn workshop(&mut self, ui: &mut Ink, g: &mut Game, n: &Site, room: Rect) {
        let rules = ui.rules;
        let far = n.pos().distance(g.driver.pos);
        let close = far < 4.75;
        self.trade_head(ui, g, room);
        let find = box_at(room.right() - 122., room.top() - 4., 122., 32.);
        if ui.button(find, "Find station", false, !close) {
            return self.point_to(g, n.pos());
        }
        let (text, c) = if close {
            (format!("You stand at the bench of {}.", n.name), GREEN)
        } else {
            (format!("Work at the bench of {}, {far:.0} m from here.", n.name), MUTED)
        };
        ui.label(room.min + v(2., 32.), LEFT, text, 14., c);
        let list = Rect::from_min_max(room.min + v(0., 48.), room.max - v(0., 20.));
        let foot = pt(room.center().x, room.bottom() - 4.);
        let text = "Click an ingredient to see where it comes from. Hold Shift to make up to five.";
        ui.label(foot, CENTER, text, 13.5, MUTED);
        let batch = ui.ui.input(|i| i.modifiers.shift);
        let recipes = recipes_for(rules, &self.info);
        for (row, (id, (_, rank, cost, num))) in self.rows(ui, list, "recipes", recipes) {
            let me = &g.snapshot.me;
            let skilled = me.skills[&self.info] >= *rank;
            let most = cost.iter().map(|(id, n)| me.count(id) / n).min();
            let count = most.unwrap_or(0).min(if batch { 5 } else { 1 });
            let can = skilled && count > 0 && me.gather.is_none();
            let note = if *num > 1 {
                format!("Rank {rank}  ·  Makes {num}")
            } else {
                format!("Rank {rank}")
            };
            let item = &rules.items[id];
            let button = center(row.right() - 50., row.center().y, 82., 32.);
            let left = button.left() - 8. - 4. * PART;
            self.ware(ui, row, item, &note, left, self.item == *id);
            let label = if !skilled {
                format!("Rank {rank}")
            } else if count > 1 {
                format!("Make {count}")
            } else {
                "Craft".to_owned()
            };
            if ui.button(button, &label, true, can && close) {
                g.send(json!({"t":"craft","id":id,"npc":n.id,"count":count}));
                self.item = id.clone();
                self.open(g, Panel::None);
                return;
            }
            let first = button.left() - 8. - cost.len() as f32 * PART;
            for (j, (material, need)) in cost.iter().enumerate() {
                let x = first + j as f32 * PART;
                let part = box_at(x, row.top() + 9., PART - 4., row.height() - 18.);
                if self.part(ui, g, part, material, *need) {
                    return;
                }
            }
        }
    }
    /// One ingredient of a recipe. It leads to wherever one can get it, and is
    /// true when it did.
    fn part(&mut self, ui: &mut Ink, g: &mut Game, r: Rect, id: &str, need: u32) -> bool {
        let rules = ui.rules;
        let item = &rules.items[id];
        let have = g.snapshot.me.count(id);
        let res = ui.sense(r, false);
        #[cfg(test)]
        SEEN.with_borrow_mut(|v| v.push((format!("part {id}"), r)));
        ui.p().rect_filled(r, 4., alpha(rgb(0x05070c), 150));
        let side = r.height() - 4.;
        ui.item(item, box_at(r.left() + 2., r.top() + 2., side, side));
        let c = if have >= need { GREEN } else { MUTED };
        let text = format!("{have}/{need}");
        let free = r.width() - side - 6.;
        let size = 13.5 * (free / ui.width(&text, body(13.5)).max(1.)).min(1.);
        let mid = pt(r.right() - free * 0.5 - 2., r.center().y);
        ui.label(mid, CENTER, text, size, c);
        if res.hovered() {
            ui.border(r, 1.2, GOLD)
        }
        if !ui.under(r) && !res.clicked() {
            return false;
        }
        let me = &g.snapshot.me;
        match source(rules, id, g.driver.pos, &g.snapshot.depleted) {
            Some(Source::Tool(order)) => {
                let how = if me.tools.contains_key(&order.trade) {
                    "Perfect work or three regular jobs."
                } else {
                    "Make and use this tool first."
                };
                let tool = &rules.items[&order.tool].name;
                let text = format!("{} · {tool}\n{how}\nClick for the guild order.", order.trade);
                ui.hint(r, &item.name, text, GOLD);
                if res.clicked() {
                    self.open(g, Panel::Guild);
                    self.info = order.product.clone();
                    self.page = 0;
                    return true;
                }
            }
            Some(Source::Recipe(skill, level)) => {
                let text = format!("{skill} · Rank {level}\nClick to open the recipe.");
                ui.hint(r, &item.name, text, GOLD);
                if res.clicked() {
                    self.show_recipe(rules, id);
                    return true;
                }
            }
            Some(Source::Site(pos, how)) => {
                let far = pos.distance(g.driver.pos);
                let text = format!("{how}\n{far:.0} m away · Click to show on map.");
                ui.hint(r, &item.name, text, GOLD);
                if res.clicked() {
                    self.point_to(g, pos);
                    return true;
                }
            }
            None => self.item_tip(ui, r, item),
        }
        false
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn every_ingredient_has_directions() {
        let r = Rules::read(&crate::assets::Assets::bundled().unwrap()).unwrap();
        let depleted = (0..r.nodes.len()).collect();
        for (skill, _, cost, _) in r.recipes.values() {
            assert!(r.npcs.iter().any(|n| &n.station == skill));
            assert!(cost.len() <= 4);
            for k in cost.keys() {
                for state in [&BTreeSet::new(), &depleted] {
                    let s = source(&r, k, glam::Vec2::ZERO, state);
                    assert!(s.is_some(), "No directions for {k}");
                }
            }
        }
    }
}
