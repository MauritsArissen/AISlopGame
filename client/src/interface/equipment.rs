use super::{
    controller::Panel,
    hud::Hud,
    layout,
    skin::*,
    window::{Emblem, inside},
};
use crate::{
    content::{Item, Rules},
    game::Game,
    net::replication::Hero,
};
use serde_json::json;

/// Width of a counter.
const GOODS: f32 = 498.;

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
/// One line of the numbers of a hero, and what a piece on trial does to it.
fn figure(ui: &Ink, r: Rect, title: &str, value: String, step: i32) {
    ui.label(r.left_center(), LEFT, title, 14., MUTED);
    let value = ui.title(r.right_center(), RIGHT, value, 14.5, WHITE);
    if step != 0 {
        let c = if step > 0 { GREEN } else { RED };
        let at = value.left_center() - v(7., 0.);
        ui.title(at, RIGHT, format!("{step:+}"), 13., c);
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
    /// What a merchant offers, or your own things in the vault.
    pub(super) fn goods(&mut self, ui: &mut Ink, g: &mut Game) {
        // A small stall has a small counter.
        let stock = ui.rules.npc(&self.npc).map_or(0, |n| {
            let fits = |id: &&String| compatible(&ui.rules.items[*id], &g.snapshot.me);
            n.shop.iter().filter(fits).count()
        });
        let high = if self.panel == Panel::Shop {
            204. + (stock.div_ceil(2) as f32 * 53.).clamp(159., 371.)
        } else {
            560.
        };
        let base = layout::side(ui.screen, GOODS, high);
        let r = layout::pane(ui, &mut g.options, layout::GOODS, base);
        let rules = ui.rules;
        let buying = self.panel == Panel::Shop;
        let look = g.actors.all.get(&self.npc).and_then(|a| a.look.clone());
        let emblem = look.as_ref().map_or(Emblem::Sign(self.panel.sign()), Emblem::Face);
        let npc = rules.npc(&self.npc);
        let title = match npc {
            Some(npc) if buying => npc.name.clone(),
            Some(npc) => format!("The vault  ·  {}", npc.name),
            None => "The vault".into(),
        };
        if ui.window(r, &title, emblem) {
            self.open(g, Panel::None);
            return;
        }
        if ui.tabs(r, &["Talk", if buying { "Goods" } else { "Vault" }], 1).is_some() {
            self.open(g, Panel::Talk);
            return;
        }
        let room = inside(r);
        let top = box_at(room.left(), room.top() - 2., room.width(), 30.);
        let order = npc.and_then(|n| rules.items.get(&n.order)).filter(|_| buying);
        if let Some(item) = order {
            let c = alpha(rgb(0x2c6a3f), 130);
            ui.p().rect(top, 4., c, (1., alpha(GREEN, 130)), StrokeKind::Inside);
            ui.item(item, box_at(top.left() + 4., top.top() + 4., 22., 22.));
            let text = format!("Wanted  ·  {} for {} copper", item.name, price(item, true));
            ui.label(top.left_center() + v(36., 0.), LEFT, text, 14., GREEN);
            self.item_tip(ui, top, item);
        } else {
            let text = if buying {
                "Right-click something in your bag to sell it."
            } else {
                "Right-click moves things between the vault and your bag."
            };
            ui.label(top.left_center() + v(2., 0.), LEFT, text, 14., MUTED);
        }
        let list = Rect::from_min_max(
            pt(room.left(), top.bottom() + 10.),
            pt(room.right(), room.bottom() - 84.),
        );
        if buying {
            self.shelves(ui, g, list)
        } else {
            self.vault(ui, g, list)
        }
        ui.rule(r.left() + 16., list.bottom() + 1., r.width() - 32.);
        self.counter(ui, g, Rect::from_min_max(pt(room.left(), list.bottom() + 20.), room.max));
    }
    /// Two rows of cards, each with a name and a price.
    fn shelves(&mut self, ui: &mut Ink, g: &mut Game, list: Rect) {
        const HIGH: f32 = 53.;
        let rules = ui.rules;
        let p = &g.snapshot.me;
        let Some(npc) = rules.npc(&self.npc) else { return };
        let goods: Vec<_> = npc
            .shop
            .iter()
            .filter(|id| compatible(&rules.items[*id], p))
            .collect();
        if !goods.contains(&&self.item) {
            self.item.clear();
        }
        let lines = goods.len().div_ceil(2);
        let shown = (list.height() / HIGH) as usize;
        let track = box_at(list.right() - 7., list.top() + 2., 6., list.height() - 8.);
        ui.scroll(list, track, "shelves", &mut self.offset, shown, lines);
        let gap = if lines > shown { 14. } else { 0. };
        let wide = (list.width() - gap - 6.) * 0.5;
        for i in 0..shown * 2 {
            let Some(id) = goods.get(self.offset * 2 + i) else { break };
            let item = &rules.items[*id];
            let card = box_at(
                list.left() + (i % 2) as f32 * (wide + 6.),
                list.top() + (i / 2) as f32 * HIGH,
                wide,
                HIGH - 5.,
            );
            let res = ui.sense(card, false);
            ui.card(card, self.item == **id, res.hovered());
            let icon = box_at(card.left() + 7., card.top() + 6., 36., 36.);
            ui.item(item, icon);
            let left = icon.right() + 9.;
            let quality = hex(&rules.colors[item.q]);
            let size = ui.fit(&item.name, 14., card.right() - left - 8.);
            ui.title(pt(left, card.top() + 15.), LEFT, &item.name, size, quality);
            let poor = p.coins < item.price;
            let y = card.bottom() - 13.;
            ui.label(pt(left, y), LEFT, item_kind(item), 12.5, MUTED);
            let c = if poor { RED } else { PALE };
            ui.coins(pt(card.right() - 9., y), item.price, 14., c);
            if res.hovered() {
                let foot = if poor {
                    "You cannot afford it yet".into()
                } else {
                    format!("Right-click to buy for {} copper", item.price)
                };
                let text = info(rules, item, false, Some(p));
                ui.tip = Some(Tip::new(&item.name, text, quality).foot(foot));
            }
            if res.clicked() {
                self.pick(item, id)
            }
            if res.secondary_clicked() {
                g.send(json!({"t":"buy","id":id,"npc":self.npc}));
            }
        }
    }
    /// Look at something on the counter. A piece on trial follows along.
    fn pick(&mut self, item: &Item, id: &str) {
        self.item = id.into();
        if !self.preview.is_empty() {
            self.preview = if item.slot.is_empty() { String::new() } else { id.into() };
        }
    }
    fn vault(&mut self, ui: &mut Ink, g: &mut Game, list: Rect) {
        const PITCH: f32 = 45.;
        let rules = ui.rules;
        let mut goods: Vec<_> = g.snapshot.me.bank.iter().collect();
        goods.sort_by_key(|(id, _)| {
            let item = &rules.items[*id];
            (!usable(item), item.slot.is_empty(), *id)
        });
        if !goods.iter().any(|(id, _)| **id == self.item) {
            self.item.clear();
        }
        let cols = ((list.width() - 12.) / PITCH) as usize;
        let shown = ((list.height() - 2.) / PITCH) as usize;
        let lines = goods.len().div_ceil(cols).max(shown);
        let track = box_at(list.right() - 7., list.top() + 2., 6., list.height() - 8.);
        ui.scroll(list, track, "vault", &mut self.offset, shown, lines);
        let left = list.left() + (list.width() - 12. - cols as f32 * PITCH) * 0.5;
        for i in 0..shown * cols {
            let at = v((i % cols) as f32, (i / cols) as f32) * PITCH;
            let r = Rect::from_min_size(pt(left, list.top()) + at, Vec2::splat(PITCH - 4.));
            let Some((id, n)) = goods.get(self.offset * cols + i) else {
                ui.socket(r);
                continue;
            };
            let item = &rules.items[*id];
            let res = ui.sense(r, false);
            ui.cell(r, item, **n);
            if res.hovered() {
                let text = info(rules, item, false, Some(&g.snapshot.me));
                let color = hex(&rules.colors[item.q]);
                let foot = "Right-click to put it in your bag".to_owned();
                ui.tip = Some(Tip::new(&item.name, text, color).foot(foot));
            }
            if res.hovered() || self.item == **id {
                ui.border(r.expand(1.5), 2., GOLD)
            }
            if res.clicked() {
                self.pick(item, id)
            }
            if res.secondary_clicked() {
                g.send(json!({"t":"withdraw","id":id,"npc":self.npc}));
            }
        }
    }
    /// The thing in question and what can be done with it.
    fn counter(&mut self, ui: &mut Ink, g: &mut Game, r: Rect) {
        let rules = ui.rules;
        let p = &g.snapshot.me;
        let buying = self.panel == Panel::Shop;
        let Some(item) = rules.items.get(&self.item) else {
            let text = if buying {
                "Click something to look at it. Try on an outfit before you buy it."
            } else if p.bank.is_empty() {
                "Nothing stored yet. Whatever you leave here waits in every vault."
            } else {
                "Whatever you leave here waits in every vault."
            };
            ui.label(r.center() + v(0., 2.), CENTER, text, 14., MUTED);
            return;
        };
        let icon = box_at(r.left() + 2., r.top() + 4., 48., 48.);
        ui.item(item, icon);
        self.item_tip(ui, icon, item);
        let left = icon.right() + 12.;
        let wearable = !item.slot.is_empty();
        let actions = if wearable { 236. } else { 128. };
        let words = r.right() - left - actions - 8.;
        let size = ui.fit(&item.name, 16., words);
        ui.title(pt(left, r.top() + 12.), LEFT, &item.name, size, hex(&rules.colors[item.q]));
        let mut meta = item_kind(item).to_owned();
        if item.level > 1 {
            meta += &format!("  ·  Level {}", item.level)
        }
        if !item.set.is_empty() {
            let worn = p.gear.values().filter(|id| rules.items[*id].set == item.set);
            meta += &format!("  ·  {}/6 worn", worn.count());
        }
        let able = item.level <= p.level && compatible(item, p);
        ui.label(pt(left, r.top() + 31.), LEFT, meta, 13., if able { MUTED } else { RED });
        let points = bonus(item);
        let wide = ui.width(&points, body(13.)).max(1.);
        let size = 13. * (words / wide).clamp(0.75, 1.);
        ui.label(pt(left, r.top() + 48.), LEFT, points, size, GREEN);
        let button = |right: f32| box_at(r.right() - right, r.top() + 11., right.min(122.), 34.);
        let (command, title, able) = if buying {
            ("buy", format!("Buy  ·  {}", item.price), p.coins >= item.price)
        } else {
            ("withdraw", "Take".into(), true)
        };
        if ui.button(button(122.), &title, true, able) {
            g.send(json!({"t":command,"id":self.item,"npc":self.npc}));
        }
        if wearable {
            let on = !self.preview.is_empty();
            let at = box_at(r.right() - 232., r.top() + 11., 104., 34.);
            if ui.button(at, if on { "Take off" } else { "Try on" }, false, true) {
                self.preview = if on { String::new() } else { self.item.clone() };
            }
        }
    }
    /// Your own equipment, and the mirror for anything you try on.
    pub(super) fn sheet(&mut self, ui: &mut Ink, g: &mut Game) {
        // Next to a merchant there is only room for the hero.
        let own = self.panel == Panel::Hero;
        let mut base = layout::side(ui.screen, if own { 580. } else { 372. }, 560.);
        if !own {
            base = base.translate(v(GOODS + 10., 0.));
        }
        let r = layout::pane(ui, &mut g.options, layout::GEAR, base);
        let rules = ui.rules;
        let p = &g.snapshot.me;
        // Whatever the pointer rests on in the bag is on trial as well.
        let id = rules
            .items
            .get(&self.eyeing)
            .filter(|it| !it.slot.is_empty())
            .map_or(&self.preview, |_| &self.eyeing)
            .clone();
        let trying = rules
            .items
            .get(&id)
            .filter(|it| !it.slot.is_empty() && compatible(it, p));
        let mut look = p.look();
        if let Some(it) = trying {
            look.gear.insert(it.slot.clone(), id);
        }
        let old = rules.outfit(&p.gear);
        let new = rules.outfit(&look.gear);
        if trying.is_some_and(|it| it.slot == "shirt") {
            look.gear.remove("chest");
        }
        let title = if own { p.name.clone() } else { "The mirror".into() };
        if ui.window(r, &title, Emblem::Face(&p.look())) {
            if own {
                self.open(g, Panel::None);
            } else {
                self.preview.clear();
            }
            return;
        }
        let p = &g.snapshot.me;
        let room = inside(r);
        let doll = Rect::from_min_max(room.min, pt(room.left() + 336., room.bottom()));
        let class = &rules.classes[p.c];
        let line = format!("Level {}  ·  {}  ·  {}", p.level, p.path(rules).name, class.name);
        ui.label(pt(doll.center().x, doll.top() + 2.), CENTER, line, 14., hex(&class.color));
        let stage = Rect::from_min_max(doll.min + v(50., 18.), doll.max - v(50., 44.));
        ui.niche(stage);
        let res = ui.sense(stage, true);
        if res.dragged() {
            self.turn += res.drag_motion().x * 0.013
        }
        if res.double_clicked() {
            self.turn = -0.16
        }
        ui.hint(stage, "Your hero", "Drag to turn. Double-click to face forward.", GOLD);
        let bare = trying.is_some_and(|it| it.slot == "head");
        if bare && let Some(a) = &mut look.appearance {
            a.hide = false
        }
        let tex = ui.requests.request(&look, Some(self.turn));
        let high = stage.height() * 1.02;
        let figure_box = Rect::from_center_size(stage.center(), v(high * 0.866, high));
        ui.p().with_clip_rect(stage.shrink(4.)).image(tex, figure_box, UV, Color::WHITE);
        let step = ((stage.height() - 8.) / 5.).min(76.);
        for (i, key) in rules.slots.iter().enumerate() {
            let x = if i < 5 { doll.left() + 22. } else { doll.right() - 22. };
            let y = stage.center().y + ((i % 5) as f32 - 2.) * step;
            let slot = center(x, y, 44., 44.);
            let res = ui.sense(slot, false);
            let Some(id) = look.gear.get(key) else {
                ui.vacant(key, slot);
                ui.hint(slot, slot_name(key), "Nothing worn here", MUTED);
                continue;
            };
            let item = &rules.items[id];
            ui.cell(slot, item, 1);
            if ui.under(slot) {
                let text = info(rules, item, false, None);
                let color = hex(&rules.colors[item.q]);
                let foot = "Right-click to take it off".to_owned();
                ui.tip = Some(Tip::new(&item.name, text, color).foot(foot));
            }
            if trying.is_some_and(|it| it.slot == *key) {
                ui.border(slot.expand(2.), 2., GOLD)
            } else if res.clicked() {
                self.selected_slot = key.clone();
                self.item.clear();
                self.preview.clear()
            } else if res.secondary_clicked() {
                g.send(json!({"t":"unequip","id":key}));
            }
            if self.selected_slot == *key || res.hovered() {
                ui.border(slot.expand(1.5), 2., GOLD)
            }
        }
        let foot = pt(doll.center().x, doll.bottom() - 17.);
        if let Some(it) = trying {
            let text = format!("Trying on  ·  {}", it.name);
            let size = ui.fit(&text, 15., 320.);
            ui.title(foot, CENTER, text, size, hex(&rules.colors[it.q]));
        } else if let Some(worn) = p.gear.get(&self.selected_slot) {
            let name = &rules.items[worn].name;
            let size = ui.fit(name, 15., 208.);
            ui.title(pt(doll.left() + 4., foot.y), LEFT, name, size, PALE);
            let off = box_at(doll.right() - 112., foot.y - 16., 110., 32.);
            if ui.button(off, "Take off", false, true) {
                g.send(json!({"t":"unequip","id":self.selected_slot}));
                self.selected_slot.clear();
            }
        } else if p.gear.contains_key("head") {
            let shown = !p.appearance.is_some_and(|a| a.hide);
            if ui.tick(pt(doll.center().x - 58., foot.y), "Show the helmet", shown) {
                g.send(json!({"t":"helm","hide":shown}));
            }
        }
        if own {
            let column = Rect::from_min_max(pt(doll.right() + 22., room.top()), room.max);
            figures(ui, g, column, old, new);
        }
    }
}
/// Everything a hero is made of, in numbers.
fn figures(ui: &mut Ink, g: &Game, r: Rect, old: [u32; 6], new: [u32; 6]) {
    let p = &g.snapshot.me;
    let class = &ui.rules.classes[p.c];
    let well = r.expand2(v(9., 6.));
    ui.p()
        .rect(well, 5., alpha(SHADE, 120), (1., alpha(BRASS, 130)), StrokeKind::Inside);
    let step = |i: usize| new[i] as i32 - old[i] as i32;
    let whole = |n: u32| n.to_string();
    let groups = [
        (
            "Attributes",
            vec![
                ("Health", whole(p.max_hp as u32), step(0), "How much you can take before your bell falls silent."),
                ("Strength", whole(p.strength), step(1), "Every point makes your blows with a weapon harder."),
                ("Agility", whole(p.agility), step(4), "Adds half as much to your blows and raises your critical chance."),
                ("Intellect", whole(p.intellect), step(5), "Raises spell power, healing and your largest mana."),
                ("Armor", whole(p.armor), step(2), "Takes a part off every blow that lands on you."),
                ("Bag slots", whole(p.capacity as u32), step(3), "Room in your bag. Materials do not count."),
            ],
        ),
        (
            "In a fight",
            vec![
                ("Damage", whole(p.physical as u32), 0, "What your weapon and your strength add to a blow."),
                ("Spell power", whole(p.spell_power as u32), 0, "What your mind adds to a spell."),
                ("Healing", whole(p.healing_power as u32), 0, "What you add to every cure."),
                ("Critical", format!("{:.1}%", p.crit * 100.), 0, "The chance that something works twice as well."),
            ],
        ),
    ];
    let mut y = r.top() + 12.;
    let lines = 10. * 24. + 2. * 34.;
    let k = ((r.height() - 90.) / lines).clamp(0.82, 1.12);
    for (name, rows) in groups {
        ui.section(pt(r.left(), y), r.width(), name);
        y += 26. * k;
        for (label, value, step, note) in rows {
            let row = center(r.center().x, y, r.width(), 24. * k);
            figure(ui, row, label, value, step);
            ui.hint(row, label, note, GOLD);
            y += 24. * k;
        }
        y += 10. * k;
    }
    ui.section(pt(r.left(), y), r.width(), "Role");
    let role = &p.path(ui.rules).role;
    ui.title(pt(r.left(), y + 25.), LEFT, role, 15., role_tone(role));
    ui.label(pt(r.right(), y + 25.), RIGHT, &class.name, 14., hex(&class.color));
}
