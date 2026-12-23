use super::{controller::Panel, hud::Hud, skin::*};
use crate::{
    content::{Item, Rules},
    game::Game,
    net::replication::Hero,
};
use serde_json::json;

pub(super) fn compatible(item: &Item, p: &Hero) -> bool {
    item.c.is_none_or(|c| c == p.c)
}
pub(super) fn usable(item: &Item) -> bool {
    !item.slot.is_empty()
        || item.heal > 0.
        || item.focus > 0
        || item.mount
        || !item.buff.is_empty()
        || !item.tool.is_empty()
}
pub(super) fn item_kind(item: &Item) -> &str {
    if !item.slot.is_empty() {
        slot_name(&item.slot)
    } else if item.junk {
        "Vendor junk"
    } else if item.quest {
        "Quest item"
    } else if !item.tool.is_empty() {
        "Profession tool"
    } else if !item.commission.is_empty() {
        "Guild order"
    } else if item.sheet == "company" {
        if item.icon < 12 {
            "Companion"
        } else {
            "Riding outfit"
        }
    } else if usable(item) {
        "Consumable"
    } else {
        "Reagent"
    }
}
pub(super) fn bonus(item: &Item) -> String {
    let mut details = vec![];
    for (n, title) in [
        (item.strength, "Str"),
        (item.agility, "Agi"),
        (item.intellect, "Int"),
        (item.armor, "armor"),
        (item.hp, "health"),
        (item.slots, "slots"),
    ] {
        if n > 0 {
            details.push(format!("+{n} {title}"))
        }
    }
    details.join("   ")
}
pub(super) fn price(item: &Item, ordered: bool) -> u32 {
    (item.price * if ordered { 80 } else { 45 } / 100).max(1)
}
/// What the numbers do when this piece replaces the one you wear.
fn change(r: &Rules, item: &Item, p: &Hero) -> Option<String> {
    if item.slot.is_empty() || !compatible(item, p) {
        return None;
    }
    let id = r.items.iter().find(|(_, it)| std::ptr::eq(*it, item))?.0;
    let mut gear = p.gear.clone();
    let worn = gear.insert(item.slot.clone(), id.clone());
    if worn.as_ref() == Some(id) {
        return Some("You are wearing this".into());
    }
    let (old, new) = (r.outfit(&p.gear), r.outfit(&gear));
    let names = ["health", "Str", "armor", "slots", "Agi", "Int"];
    let steps: Vec<_> = names
        .iter()
        .zip(old.iter().zip(&new))
        .filter(|(_, (a, b))| a != b)
        .map(|(name, (a, b))| format!("{:+} {name}", *b as i32 - *a as i32))
        .collect();
    let worn = worn.map_or("an empty slot", |id| r.items[&id].name.as_str());
    (!steps.is_empty()).then(|| format!("Against {worn}:  {}", steps.join("   ")))
}
pub(super) fn info(r: &Rules, item: &Item, ordered: bool, p: Option<&Hero>) -> String {
    let mut lines = vec![format!("{}  ·  {}", r.qualities[item.q], item_kind(item))];
    let points = bonus(item);
    if !points.is_empty() {
        lines.push(points)
    }
    if let Some(c) = item.c {
        lines.push(r.classes[c].name.clone())
    }
    if item.level > 1 {
        lines.push(format!("Requires level {}", item.level))
    }
    if !item.note.is_empty() {
        lines.push(item.note.clone())
    }
    if let Some(change) = p.and_then(|p| change(r, item, p)) {
        lines.push(change)
    }
    if item.price > 0 {
        lines.push(format!(
            "{} for {} copper",
            if ordered { "Post order" } else { "Sells" },
            price(item, ordered)
        ));
    }
    lines.join("\n")
}
fn gap(ui: &Ink, p: Pos2, title: &str, value: u32, old: u32, new: u32) {
    ui.label(p, LEFT, title, 15., MUTED);
    ui.title(p + v(0., 23.), LEFT, value.to_string(), 18., WHITE);
    let d = new as i32 - old as i32;
    if d != 0 {
        ui.title(
            p + v(51., 23.),
            LEFT,
            format!("{d:+}"),
            15.,
            if d > 0 { GREEN } else { RED },
        );
    }
}
impl Hud {
    pub fn item_tip(&self, ui: &mut Ink, rect: Rect, item: &Item) {
        if ui.under(rect) {
            ui.hint(
                rect,
                &item.name,
                info(ui.rules, item, false, None),
                hex(&ui.rules.colors[item.q]),
            );
        }
    }
    /// The goods of a merchant or your own things in the vault.
    pub(super) fn goods(&mut self, ui: &mut Ink, g: &mut Game) {
        let base = super::layout::side(ui.screen, 581., 622.);
        let right = super::layout::pane(ui, &mut g.options, super::layout::GOODS, base, 581.);
        let r = ui.rules;
        let buying = self.panel == Panel::Shop;
        let npc = r.npc(&self.npc);
        ui.panel(right);
        let a = right.min;
        let title = if buying { "Goods" } else { "Vault" };
        ui.title(a + v(25., 34.), LEFT, title, 24., GOLD);
        if let Some(n) = npc {
            ui.label(a + v(113., 36.), LEFT, &n.name, 16., PALE);
        }
        if self.close_button(ui, g, right) {
            return;
        }
        let p = &g.snapshot.me;
        ui.rule(a.x + 12., a.y + 62., right.width() - 24.);
        if ui.button(
            box_at(a.x + 22., a.y + 76., 150., 34.),
            "Conversation",
            false,
            true,
        ) {
            self.open(g, Panel::Talk);
            return;
        }
        let order = npc.filter(|n| buying && r.items.contains_key(&n.order));
        if let Some(n) = order {
            let item = &r.items[&n.order];
            let wanted = box_at(a.x + 186., a.y + 76., 372., 34.);
            ui.flat(wanted, alpha(rgb(0x1d4a2c), 120));
            ui.border(wanted, 1., alpha(GREEN, 150));
            ui.item(
                item,
                box_at(wanted.left() + 4., wanted.top() + 4., 26., 26.),
            );
            ui.label(
                wanted.left_center() + v(38., 0.),
                LEFT,
                format!("Wanted  ·  {} for {} copper", item.name, price(item, true)),
                15.,
                GREEN,
            );
            self.item_tip(ui, wanted, item);
        } else {
            ui.label(
                right.right_top() + v(-23., 94.),
                RIGHT,
                if buying {
                    "Right-click an item in your bag to sell it"
                } else {
                    "Right-click moves items between vault and bag"
                },
                15.,
                PALE,
            );
        }
        let entries: Vec<_> = if buying {
            npc.map(|n| {
                n.shop
                    .iter()
                    .filter(|id| compatible(&r.items[*id], p))
                    .map(|id| (id.as_str(), 0))
                    .collect()
            })
            .unwrap_or_default()
        } else {
            let mut contents: Vec<_> = p.bank.iter().map(|(id, n)| (id.as_str(), *n)).collect();
            contents
                .sort_by_key(|(id, _)| (!usable(&r.items[*id]), r.items[*id].slot.is_empty(), *id));
            contents
        };
        if !entries.iter().any(|(id, _)| *id == self.item) {
            self.item.clear();
        }
        let cols = 8;
        let per_page = cols * 4;
        if entries.len() > per_page {
            self.pages(
                ui,
                box_at(a.x + 350., a.y + 17., 157., 34.),
                entries.len(),
                per_page,
            );
        } else {
            self.offset = 0;
        }
        let pitch = 536. / cols as f32;
        let size = pitch - 7.;
        for i in 0..per_page {
            let index = i + self.offset * per_page;
            let rect = box_at(
                a.x + 25. + (i % cols) as f32 * pitch,
                a.y + 130. + (i / cols) as f32 * 67. + (60. - size) * 0.5,
                size,
                size,
            );
            ui.gradient(rect, rgb(0x080c14), rgb(0x141a25), false);
            ui.border(rect, 1., rgb(0x634b36));
            let Some(&(id, n)) = entries.get(index) else {
                continue;
            };
            let item = &r.items[id];
            let res = ui.sense(rect, false);
            ui.item(item, rect.shrink(2.));
            if item.q > 0 {
                ui.border(rect, 1.6, alpha(hex(&r.colors[item.q]), 205));
            }
            if buying || n > 1 {
                let number = if buying {
                    format!("{}c", item.price)
                } else {
                    n.to_string()
                };
                let len = number.chars().count() as f32 * 9. + 8.;
                ui.flat(
                    box_at(rect.right() - len - 2., rect.bottom() - 21., len, 19.),
                    Color::from_black_alpha(198),
                );
                ui.title(
                    rect.max - v(5., 12.),
                    RIGHT,
                    number,
                    14.,
                    if buying { GOLD } else { WHITE },
                );
            }
            if res.hovered() {
                let foot = if buying {
                    format!("Right-click to buy for {} copper", item.price)
                } else {
                    "Right-click to put it in your bag".into()
                };
                let color = hex(&r.colors[item.q]);
                ui.tip =
                    Some(Tip::new(&item.name, info(r, item, false, Some(p)), color).foot(foot));
            }
            if res.clicked() {
                self.item = id.into();
                if !self.preview.is_empty() {
                    self.preview = if item.slot.is_empty() {
                        String::new()
                    } else {
                        id.into()
                    };
                }
            }
            if res.secondary_clicked() {
                let command = if buying { "buy" } else { "withdraw" };
                g.send(json!({"t":command,"id":id,"npc":self.npc}));
            }
            if res.hovered() || self.item == id {
                ui.border(rect.expand(2.), 2.4, GOLD)
            }
        }
        ui.rule(a.x + 16., a.y + 400., right.width() - 32.);
        if let Some(item) = r.items.get(&self.item) {
            let pos = a + v(24., 424.);
            ui.item(item, Rect::from_min_size(pos, v(65., 65.)));
            ui.title(
                pos + v(83., 9.),
                LEFT,
                &item.name,
                20.,
                hex(&r.colors[item.q]),
            );
            let mut meta = format!("{}  ·  {}", r.qualities[item.q], item_kind(item));
            if item.level > 1 {
                meta.push_str(&format!("  ·  Level {}", item.level))
            }
            if !item.set.is_empty() {
                let pieces = p
                    .gear
                    .values()
                    .filter(|id| r.items[*id].set == item.set)
                    .count();
                meta.push_str(&format!("  ·  {pieces}/6 worn"));
            }
            ui.label(
                pos + v(83., 35.),
                LEFT,
                meta,
                16.,
                if item.level > p.level || !compatible(item, p) {
                    RED
                } else {
                    MUTED
                },
            );
            ui.label(pos + v(83., 57.), LEFT, bonus(item), 16., GREEN);
            let text = if !item.note.is_empty() {
                item.note.clone()
            } else if !item.slot.is_empty() {
                if let Some(id) = p.gear.get(&item.slot) {
                    format!("Equipped     {}", r.items[id].name)
                } else {
                    format!("{} slot is empty", slot_name(&item.slot))
                }
            } else {
                format!("Sells for {} copper", price(item, false))
            };
            ui.wrap(pos + v(0., 81.), 514., text, body(16.), PALE);
            let (cmd, title, allow) = if buying {
                (
                    "buy",
                    format!("Buy  ·  {} copper", item.price),
                    p.coins >= item.price,
                )
            } else {
                ("withdraw", "Withdraw".into(), true)
            };
            if ui.button(
                box_at(right.right() - 240., right.bottom() - 66., 216., 43.),
                &title,
                true,
                allow,
            ) {
                g.send(json!({"t":cmd,"id":self.item,"npc":self.npc}));
            }
            if !self.preview.is_empty() && !item.slot.is_empty() {
                if ui.button(
                    box_at(a.x + 24., right.bottom() - 66., 179., 43.),
                    "Reset preview",
                    false,
                    true,
                ) {
                    self.preview.clear()
                }
            } else if !item.slot.is_empty()
                && ui.button(
                    box_at(a.x + 24., right.bottom() - 66., 179., 43.),
                    "Try on",
                    false,
                    true,
                )
            {
                self.preview = self.item.clone()
            }
        } else {
            ui.title(
                right.center_bottom() - v(0., 135.),
                CENTER,
                if entries.is_empty() {
                    "Nothing stored here"
                } else {
                    "Select an item"
                },
                21.,
                GOLD,
            );
            ui.label(
                right.center_bottom() - v(0., 95.),
                CENTER,
                if buying {
                    "Try on an outfit before you buy it."
                } else {
                    "Whatever you leave here waits in every vault."
                },
                16.,
                MUTED,
            );
        }
    }
    /// Your own equipment, and the mirror for anything you try on.
    pub(super) fn sheet(&mut self, ui: &mut Ink, g: &mut Game) {
        let mut base = super::layout::side(ui.screen, 551., 622.);
        if self.panel != Panel::Hero {
            base = base.translate(v(592., 0.));
        }
        let left = super::layout::pane(ui, &mut g.options, super::layout::GEAR, base, 480.);
        let r = ui.rules;
        let p = &g.snapshot.me;
        // Whatever the pointer rests on in the bag is on trial as well.
        let id = r
            .items
            .get(&self.eyeing)
            .filter(|it| !it.slot.is_empty())
            .map_or(&self.preview, |_| &self.eyeing);
        let trying = r
            .items
            .get(id)
            .filter(|it| !it.slot.is_empty() && compatible(it, p));
        let mut look = p.look();
        if let Some(it) = trying {
            look.gear.insert(it.slot.clone(), id.into());
        }
        let old = r.outfit(&p.gear);
        let new = r.outfit(&look.gear);
        if trying.is_some_and(|it| it.slot == "shirt") {
            look.gear.remove("chest");
        }
        ui.panel(left);
        if self.panel == Panel::Hero {
            if self.close_button(ui, g, left) {
                return;
            }
        } else if ui.button(
            box_at(left.right() - 51., left.top() + 16., 34., 32.),
            "×",
            false,
            true,
        ) {
            self.preview.clear();
        }
        let p = &g.snapshot.me;
        let a = left.min;
        ui.title(a + v(25., 34.), LEFT, &p.name, 24., GOLD);
        ui.title(
            left.right_top() + v(-62., 35.),
            RIGHT,
            format!(
                "{}  ·  {}  ·  {}",
                p.level,
                r.classes[p.c].name,
                p.path(r).role
            ),
            16.,
            hex(&r.classes[p.c].color),
        );
        ui.rule(a.x + 12., a.y + 62., left.width() - 24.);
        let center = left.center().x;
        let bg = box_at(a.x + 87., a.y + 77., 377., 398.);
        ui.gradient(bg, rgb(0x253349), rgb(0x100f16), false);
        for j in 0..12 {
            ui.p().add(Shape::ellipse_filled(
                bg.center(),
                v(103. + j as f32 * 7., 144. + j as f32 * 4.),
                alpha(rgb(0x93afba), 9),
            ));
            ui.p().add(Shape::ellipse_filled(
                bg.center_bottom() - v(0., 34.),
                v(58. + j as f32 * 5., 9. + j as f32),
                Color::from_black_alpha(18),
            ));
        }
        let res = ui.sense(bg, true);
        if res.dragged() {
            self.turn += res.drag_motion().x * 0.013
        }
        if res.double_clicked() {
            self.turn = -0.16
        }
        let show_try_on = trying.is_some_and(|it| it.slot == "head");
        if show_try_on && let Some(a) = &mut look.appearance {
            a.hide = false
        }
        let tex = ui.requests.request(&look, Some(self.turn));
        ui.p().image(
            tex,
            Rect::from_center_size(bg.center(), v(354., 409.)),
            UV,
            Color::WHITE,
        );
        ui.label(
            bg.center_bottom() - v(0., 10.),
            CENTER,
            "‹   Drag to rotate   ›",
            14.,
            MUTED,
        );
        if p.gear.contains_key("head") && !show_try_on {
            let hidden = p.appearance.is_some_and(|a| a.hide);
            let toggle = box_at(bg.left() + 6., bg.top() + 5., 109., 32.);
            if ui.button(
                toggle,
                if hidden { "Show helm" } else { "Hide helm" },
                false,
                true,
            ) {
                g.send(json!({"t":"helm","hide":!hidden}));
            }
            ui.hint(
                toggle,
                "Helmet visibility",
                "Keeps the item equipped and its stats active. Other players see your choice.",
                GOLD,
            );
        }
        for (i, key) in r.slots.iter().enumerate() {
            let x = if i < 5 { a.x + 50. } else { left.right() - 50. };
            let pos = pt(x, a.y + 109. + (i % 5) as f32 * 80.);
            let rect = Rect::from_center_size(pos, v(53., 53.));
            ui.gradient(rect, rgb(0x0a101d), rgb(0x202c3a), false);
            ui.border(rect, 1.1, BRASS);
            let res = ui.sense(rect, false);
            if let Some(id) = look.gear.get(key) {
                let item = &r.items[id];
                ui.item(item, rect.shrink(1.));
                self.item_tip(ui, rect, item);
                if trying.is_some_and(|it| it.slot == *key) {
                    ui.border(rect.expand(3.), 2., GOLD)
                } else if res.clicked() {
                    self.selected_slot = key.clone();
                    self.item.clear();
                    self.preview.clear()
                } else if res.secondary_clicked() {
                    g.send(json!({"t":"unequip","id":key}));
                }
            } else {
                ui.gem(pos, 7., alpha(BRASS, 127));
                ui.hint(rect, slot_name(key), "Empty slot", MUTED);
            }
            if self.selected_slot == *key {
                ui.border(rect.expand(2.), 2., GOLD)
            }
            ui.label(pos + v(0., 37.), CENTER, slot_name(key), 14., PALE);
        }
        if let Some(it) = trying {
            ui.title(
                pt(center, a.y + 514.),
                CENTER,
                format!("Preview  ·  {}", it.name),
                17.,
                hex(&r.colors[it.q]),
            );
        } else if let Some(eq) = p.gear.get(&self.selected_slot) {
            ui.title(a + v(22., 513.), LEFT, &r.items[eq].name, 16., PALE);
            if ui.button(
                box_at(left.right() - 155., a.y + 496., 132., 35.),
                "Unequip",
                false,
                true,
            ) {
                g.send(json!({"t":"unequip","id":self.selected_slot}));
                self.selected_slot.clear();
            }
        } else {
            ui.label(
                pt(center, a.y + 513.),
                CENTER,
                "Select equipped gear to remove it.",
                16.,
                MUTED,
            );
        }
        ui.rule(a.x + 12., a.y + 542., left.width() - 24.);
        for (i, (label, current, before, after)) in [
            ("Health", p.max_hp as u32, old[0], new[0]),
            ("Strength", p.strength, old[1], new[1]),
            ("Agility", p.agility, old[4], new[4]),
            ("Intellect", p.intellect, old[5], new[5]),
            ("Armor", p.armor, old[2], new[2]),
            ("Bag slots", p.capacity as u32, old[3], new[3]),
        ]
        .into_iter()
        .enumerate()
        {
            gap(
                ui,
                a + v(17. + i as f32 * 89., 561.),
                label,
                current,
                before,
                after,
            );
        }
        let hint = box_at(a.x + 12., a.y + 545., left.width() - 24., 66.);
        if ui.under(hint) {
            ui.hint(hint,"Combat attributes",format!("Physical damage  {}    ·    Critical chance  {:.1}%\nSpell power  {}    ·    Healing power  {}\nMana  {:.0} / {:.0}\n\nStrength increases physical damage.\nAgility adds half as much and raises critical chance.\nIntellect raises spell power, healing and maximum mana.\nMana recovers more slowly in combat.",p.physical,p.crit*100.,p.spell_power,p.healing_power,p.energy,p.max_mana),GOLD)
        }
    }
}
