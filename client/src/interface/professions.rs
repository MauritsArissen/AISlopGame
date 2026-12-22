//! Recipes link to other crafts or to a source on the map. A camp link
//! promises only materials that its inhabitants always carry.
use super::{controller::Panel, hud::Hud, skin::*};
use crate::{
    content::{Recipe, Rules},
    game::Game,
};
use serde_json::json;
use std::collections::BTreeSet;

const PAGE: usize = 4;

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
        ui.p().rect_filled(r, 5., alpha(SHADE, 231));
        ui.border(r, 1., RIM);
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
            / PAGE;
    }

    pub fn trades(&mut self, ui: &mut Ink, g: &mut Game, r: Rect) {
        let a = r.min;
        let rules = ui.rules;
        let me = &g.snapshot.me;
        if !me.skills.contains_key(&self.info)
            && !rules.items.get(&self.info).is_some_and(|it| {
                it.material
                    || rules
                        .recipes
                        .values()
                        .any(|row| row.2.contains_key(&self.info))
            })
        {
            self.info = "Smithing".into();
        }
        if ui.button(
            box_at(r.right() - 249., a.y + 16., 169., 36.),
            "Guild orders   [U]",
            false,
            true,
        ) {
            let from = self.info.clone();
            self.open(g, Panel::Guild);
            self.page = 0;
            if let Some(order) = rules
                .guilds
                .iter()
                .find(|o| o.trade == from || o.find == from)
            {
                self.info = order.product.clone();
            }
            return;
        }
        let skills = [
            ("Fishing", "trout"),
            ("Herbalism", "rose"),
            ("Mining", "ore"),
            ("Woodcutting", "oaklog"),
            ("Excavation", "fossil"),
            ("Alchemy", "potion"),
            ("Cooking", "feast"),
            ("Jewelcrafting", "drop"),
            ("Leatherworking", "leather"),
            ("Smithing", "ingot"),
            ("Tailoring", "thread"),
            ("Woodworking", "board"),
        ];
        for (i, (skill, id)) in skills.into_iter().enumerate() {
            let row = box_at(
                a.x + 21.,
                a.y + 79. + 42. * i as f32 + if i >= 5 { 13. } else { 0. },
                231.,
                40.,
            );
            if i == 5 {
                ui.line(
                    row.left_top() - v(0., 8.),
                    row.right_top() - v(0., 8.),
                    1.,
                    alpha(RIM, 80),
                )
            }
            let res = ui.sense(row, false);
            if res.clicked() {
                self.info = skill.into();
                self.item.clear();
                self.offset = 0;
            }
            if self.info == skill || res.hovered() {
                ui.gradient(row, alpha(RIM, 79), Color::TRANSPARENT, true);
            }
            ui.item(
                &rules.items[id],
                Rect::from_center_size(row.left_center() + v(23., 0.), v(33., 33.)),
            );
            ui.title(
                row.left_center() + v(51., 0.),
                LEFT,
                skill,
                15.,
                if self.info == skill { GOLD } else { PALE },
            );
            ui.label(
                row.right_center() - v(13., 0.),
                RIGHT,
                me.skills.get(skill).unwrap_or(&1).to_string(),
                16.,
                GOLD,
            );
        }
        ui.line(
            a + v(256., 82.),
            a + v(256., r.height() - 26.),
            1.,
            alpha(RIM, 80),
        );
        let x = a.x + 276.;
        let pager = box_at(x, r.bottom() - 61., 216., 35.);
        if let Some(ingredient) = rules.items.get(&self.info) {
            ui.title(pt(x, a.y + 99.), LEFT, "Used in recipes", 21., GOLD);
            ui.label(pt(x, a.y + 129.), LEFT, &ingredient.name, 17., PALE);
            let mut list: Vec<_> = rules
                .recipes
                .iter()
                .filter(|(_, r)| r.2.contains_key(&self.info))
                .collect();
            list.sort_by_key(|(_, r)| (&r.0, r.1));
            self.pages(ui, pager, list.len(), 6);
            if list.is_empty() {
                ui.wrap(
                    pt(x, a.y + 187.),
                    454.,
                    "No workshop recipes. Check your journal for a delivery.",
                    body(17.),
                    PALE,
                );
            }
            for (i, (id, (skill, rank, cost, _))) in
                list.into_iter().skip(self.offset * 6).take(6).enumerate()
            {
                let item = &rules.items[id];
                let pos = pt(x, a.y + 158. + 66. * i as f32);
                let icon = Rect::from_min_size(pos, v(49., 49.));
                ui.item(item, icon);
                self.item_tip(ui, icon, item);
                ui.title(
                    pos + v(63., 12.),
                    LEFT,
                    &item.name,
                    16.,
                    hex(&rules.colors[item.q]),
                );
                ui.label(
                    pos + v(63., 36.),
                    LEFT,
                    format!("{skill}   ·   Rank {rank}   ·   Needs {}", cost[&self.info]),
                    15.,
                    MUTED,
                );
                if ui.button(
                    Rect::from_min_size(pos + v(382., 5.), v(128., 38.)),
                    "View recipe",
                    false,
                    true,
                ) {
                    self.show_recipe(rules, id);
                    return;
                }
            }
            return;
        }
        let work = rules
            .npcs
            .iter()
            .filter(|n| n.station == self.info)
            .min_by(|a, b| {
                a.pos()
                    .distance_squared(g.driver.pos)
                    .total_cmp(&b.pos().distance_squared(g.driver.pos))
            });
        let Some(n) = work else {
            ui.title(
                pt(x, a.y + 98.),
                LEFT,
                format!("{}   ·   Rank {}", self.info, me.skills[&self.info]),
                20.,
                GOLD,
            );
            let details = match self.info.as_str() {
                "Mining" => "Every third seam also yields amber.",
                "Fishing" => "Find a shoal and fish from its bank.",
                "Woodcutting" => "Look for cut stumps and fallen boughs.",
                "Herbalism" => "Look for flowers and fungi in the wild.",
                _ => "Brush old relics free of the soil.",
            };
            ui.wrap(pt(x,a.y+122.),500.,format!("{details} Press F to begin. Tap F on green for an extra item. Rank 5 doubles the base yield."),body(15.),PALE);
            let mut rows: Vec<_> = rules
                .trades
                .iter()
                .filter(|(_, name)| **name == self.info)
                .filter_map(
                    |(id, _)| match source(rules, id, g.driver.pos, &g.snapshot.depleted) {
                        Some(Source::Site(pos, how)) => Some((id, pos, how)),
                        _ => None,
                    },
                )
                .collect();
            rows.sort_by(|a, b| {
                a.1.distance_squared(g.driver.pos)
                    .total_cmp(&b.1.distance_squared(g.driver.pos))
            });
            self.pages(ui, pager, rows.len(), 6);
            for (i, (id, pos, how)) in rows.into_iter().skip(self.offset * 6).take(6).enumerate() {
                let y = a.y + 187. + 61. * i as f32;
                let item = &rules.items[id];
                let icon = box_at(x, y, 45., 45.);
                ui.item(item, icon);
                self.item_tip(ui, icon, item);
                ui.title(pt(x + 61., y + 10.), LEFT, &item.name, 16., PALE);
                let state = if how.contains("Regrowing") {
                    "   ·   Regrowing"
                } else {
                    ""
                };
                ui.label(
                    pt(x + 61., y + 34.),
                    LEFT,
                    format!(
                        "{:.0} m away   ·   {} held{state}",
                        pos.distance(g.driver.pos),
                        me.count(id)
                    ),
                    15.,
                    MUTED,
                );
                if ui.button(
                    box_at(r.right() - 171., y + 4., 140., 36.),
                    "Show on map",
                    false,
                    true,
                ) {
                    self.point_to(g, pos);
                    return;
                }
            }
            return;
        };
        let close = n.pos().distance(g.driver.pos) < 4.75;
        ui.title(pt(x, a.y + 103.), LEFT, &self.info, 20., GOLD);
        ui.label(
            pt(x, a.y + 135.),
            LEFT,
            format!("{}    ·    {:.0} m", n.name, n.pos().distance(g.driver.pos)),
            16.,
            if close { GREEN } else { MUTED },
        );
        if ui.button(
            box_at(r.right() - 189., a.y + 91., 155., 38.),
            "Find station",
            false,
            true,
        ) {
            self.point_to(g, n.pos());
            return;
        }
        let recipes = recipes_for(rules, &self.info);
        self.pages(ui, pager, recipes.len(), PAGE);
        let batch = ui.ui.input(|i| i.modifiers.shift);
        ui.label(
            pt(r.right() - 34., pager.center().y),
            RIGHT,
            "Shift-click to make up to 5",
            15.,
            MUTED,
        );
        for (i, (id, (_, rank, cost, num))) in recipes
            .into_iter()
            .skip(self.offset * PAGE)
            .take(PAGE)
            .enumerate()
        {
            let y = a.y + 178. + 98. * i as f32;
            let item = &rules.items[id];
            if self.item == *id {
                ui.gradient(
                    box_at(x - 7., y - 9., r.right() - x - 8., 87.),
                    alpha(RIM, 68),
                    Color::TRANSPARENT,
                    true,
                );
            }
            let icon = box_at(x, y, 51., 51.);
            ui.item(item, icon);
            self.item_tip(ui, icon, item);
            ui.title(
                pt(x + 66., y + 6.),
                LEFT,
                format!("{}   ×{}", item.name, num),
                16.,
                hex(&rules.colors[item.q]),
            );
            let count = cost
                .iter()
                .map(|(id, n)| me.count(id) / n)
                .min()
                .unwrap_or(0)
                .min(if batch { 5 } else { 1 });
            let can = me.skills[&self.info] >= *rank && count > 0 && me.gather.is_none();
            ui.label(
                pt(x + 25.5, y + 67.),
                CENTER,
                format!("Rank {rank}"),
                14.,
                if me.skills[&self.info] >= *rank {
                    GOLD
                } else {
                    MUTED
                },
            );
            for (j, (material, need)) in cost.iter().enumerate() {
                let have = me.count(material);
                let ingredient = &rules.items[material];
                let row = box_at(x + 66. + 90. * j as f32, y + 23., 85., 37.);
                let button = ui.sense(row, false);
                ui.gradient(row, alpha(SHADE, 173), alpha(SHADE, 74), true);
                if button.hovered() {
                    ui.border(row.expand(1.), 1., GOLD)
                }
                ui.item(
                    ingredient,
                    box_at(row.left() + 3., row.top() + 3., 31., 31.),
                );
                ui.label(
                    row.center() + v(16., 0.),
                    CENTER,
                    format!("{have}/{need}"),
                    15.,
                    if have >= *need { GREEN } else { MUTED },
                );
                if !ui.under(row) && !button.clicked() {
                    continue;
                }
                let name = &ingredient.name;
                match source(rules, material, g.driver.pos, &g.snapshot.depleted) {
                    Some(Source::Tool(order)) => {
                        let known = me.tools.contains_key(&order.trade);
                        ui.hint(
                            row,
                            name,
                            format!(
                                "{} · {}\n{}\nClick for the guild order.",
                                order.trade,
                                rules.items[&order.tool].name,
                                if known {
                                    "Perfect work or three regular jobs."
                                } else {
                                    "Make and use this tool first."
                                }
                            ),
                            GOLD,
                        );
                        if button.clicked() {
                            self.open(g, Panel::Guild);
                            self.info = order.product.clone();
                            self.page = 0;
                            return;
                        }
                    }
                    Some(Source::Recipe(skill, level)) => {
                        ui.hint(
                            row,
                            name,
                            format!("{skill} · Rank {level}\nClick to open the recipe."),
                            GOLD,
                        );
                        if button.clicked() {
                            self.info = skill.to_owned();
                            self.item = material.clone();
                            self.offset = recipes_for(rules, skill)
                                .iter()
                                .position(|(id, _)| *id == material)
                                .unwrap_or_default()
                                / PAGE;
                            return;
                        }
                    }
                    Some(Source::Site(pos, how)) => {
                        ui.hint(
                            row,
                            name,
                            format!(
                                "{how}\n{:.0} m away · Click to show on map.",
                                pos.distance(g.driver.pos)
                            ),
                            GOLD,
                        );
                        if button.clicked() {
                            self.point_to(g, pos);
                            return;
                        }
                    }
                    None => self.item_tip(ui, row, ingredient),
                }
            }
            let label = if count > 1 {
                format!("Make {count}")
            } else {
                "Craft".to_owned()
            };
            if ui.button(
                box_at(r.right() - 113., y + 22., 88., 37.),
                &label,
                true,
                can && close,
            ) {
                g.send(json!({"t":"craft","id":id,"npc":n.id,"count":count}));
                self.item = id.clone();
                self.open(g, Panel::None);
                return;
            }
        }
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
