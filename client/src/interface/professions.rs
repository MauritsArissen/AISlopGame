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
    recipes.sort_by_key(|(_, r)| r.1);
    recipes
}

enum Source<'a> {
    Recipe(&'a str, u32),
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
        return Some(Source::Site(node.pos(), label));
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
        })?;
    let beast = &r.beasts[&site.species];
    Some(Source::Site(
        site.pos(),
        format!("{} · Level {}", beast.0, beast.2),
    ))
}

impl Hud {
    fn point_to(&mut self, g: &mut Game, at: glam::Vec2) {
        g.view.pin = Some(at);
        self.open(g, Panel::Map);
        self.map_center = at;
        self.zoom = 3.2;
    }
    pub fn trades(&mut self, ui: &mut Ink, g: &mut Game, r: Rect) {
        let a = r.min;
        let rules = ui.rules;
        let me = &g.snapshot.me;
        if !me.skills.contains_key(&self.info) {
            self.info = "Smithing".into()
        }
        for (i, (skill, level)) in me.skills.iter().enumerate() {
            let row = box_at(a.x + 23., a.y + 89. + 64. * i as f32, 229., 57.);
            let res = ui.sense(row, false);
            if res.clicked() {
                self.info = skill.clone();
                self.item.clear();
                self.offset = 0
            }
            if self.info == *skill || res.hovered() {
                ui.gradient(row, alpha(RIM, 72), Color::TRANSPARENT, true)
            }
            let icon = match skill.as_str() {
                "Herbalism" => 16,
                "Mining" => 15,
                "Fishing" => 14,
                "Cooking" => 13,
                "Alchemy" => 11,
                _ => 33,
            };
            ui.tile(
                ui.art.catalog["items"].0.id(),
                icon,
                6,
                6,
                Rect::from_center_size(row.left_center() + v(29., 0.), v(44., 44.)),
                RIM,
            );
            ui.title(row.left_center() + v(62., -10.), LEFT, skill, 16., PALE);
            ui.label(
                row.left_center() + v(62., 13.),
                LEFT,
                format!("Rank {level}"),
                15.,
                GOLD,
            );
        }
        ui.line(
            a + v(253., 82.),
            a + v(253., r.height() - 26.),
            1.,
            alpha(RIM, 80),
        );
        ui.title(a + v(28., 501.), LEFT, "Field notes", 17., GOLD);
        ui.wrap(
            a + v(28., 520.),
            202.,
            "Select an ingredient to mark its source on the map or open its recipe.",
            body(16.),
            PALE,
        );
        let x = a.x + 276.;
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
                pt(x, a.y + 108.),
                LEFT,
                format!("Gathering  ·  {}", self.info),
                21.,
                GOLD,
            );
            ui.wrap(pt(x,a.y+147.),487.,"Press F beside the resource and stay still until gathering finishes. Each harvest improves your rank. At rank 5, collect twice as much.",body(17.),WHITE);
            for (i, (id, _)) in rules
                .trades
                .iter()
                .filter(|(_, name)| **name == self.info)
                .enumerate()
            {
                let y = a.y + 269. + 82. * i as f32;
                let item = &rules.items[id];
                let icon = box_at(x, y, 55., 55.);
                ui.item(item, icon);
                self.item_tip(ui, icon, item);
                ui.title(pt(x + 73., y + 11.), LEFT, &item.name, 17., PALE);
                if let Some((_, node)) = rules
                    .nodes
                    .iter()
                    .enumerate()
                    .filter(|(i, n)| n.kind == *id && !g.snapshot.depleted.contains(i))
                    .min_by(|(_, a), (_, b)| {
                        a.pos()
                            .distance_squared(g.driver.pos)
                            .total_cmp(&b.pos().distance_squared(g.driver.pos))
                    })
                {
                    ui.label(
                        pt(x + 73., y + 38.),
                        LEFT,
                        format!("{:.0} m away", node.pos().distance(g.driver.pos)),
                        16.,
                        MUTED,
                    );
                    if ui.button(
                        box_at(r.right() - 180., y + 6., 147., 37.),
                        "Show on map",
                        false,
                        true,
                    ) {
                        self.point_to(g, node.pos());
                        return;
                    }
                }
            }
            if self.info == "Mining" {
                let icon = box_at(x, a.y + 352., 55., 55.);
                let item = &rules.items["amber"];
                ui.item(item, icon);
                self.item_tip(ui, icon, item);
                ui.title(pt(x + 73., a.y + 364.), LEFT, &item.name, 17., GOLD);
                ui.wrap(pt(x+73.,a.y+381.),400.,"Every third copper seam also yields amber. Combine it with crystal at a forge.",body(15.),PALE);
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
        self.pages(
            ui,
            box_at(x, r.bottom() - 61., 262., 35.),
            recipes.len(),
            PAGE,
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
            let can =
                me.skills[&self.info] >= *rank && cost.iter().all(|(id, n)| me.count(id) >= *n);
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
                let row = box_at(x + 66. + 93. * j as f32, y + 23., 87., 37.);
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
            if ui.button(
                box_at(r.right() - 109., y + 22., 88., 37.),
                "Craft",
                true,
                can && close,
            ) {
                g.send(json!({"t":"craft","id":id,"npc":n.id}))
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
