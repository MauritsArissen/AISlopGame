//! Stories: how people tell them, and the journal that keeps them.
use super::{
    controller::Panel,
    hud::Hud,
    layout,
    skin::*,
    window::{Emblem, FADED, GREEN_INK, INK, RED_INK, Sign, inside},
};
use crate::{
    actors::Look,
    content::{Quest, Site},
    game::Game,
};
use serde_json::json;

/// Stands for no story at all, so that the only one is not opened again.
const NOTHING: &str = "-";

/// How hard a quest is for somebody, in ink.
fn difficulty(q: &Quest, level: u32) -> Color {
    if q.suggested > level + 2 {
        RED_INK
    } else if q.suggested > level {
        rgb(0x8a5410)
    } else if q.suggested + 3 < level {
        FADED
    } else {
        GREEN_INK
    }
}
/// The same on leather.
fn bright(q: &Quest, level: u32) -> Color {
    if q.suggested > level + 2 {
        RED
    } else if q.suggested > level {
        GOLD
    } else if q.suggested + 3 < level {
        MUTED
    } else {
        GREEN
    }
}
/// What to bring: a level, and friends for whatever waits below a gate.
fn suggestion(q: &Quest) -> String {
    let level = format!("Suggested level {}", q.suggested);
    match q.party {
        Some([few, most]) => format!("{level}   ·   {few} to {most} heroes"),
        None => level,
    }
}

/// Whoever signs it wakes up in this inn.
fn guest_book(ui: &mut Ink, g: &mut Game, n: &Site, r: Rect) {
    let home = g.snapshot.me.lodging == n.id;
    let label = if home { "Leave this inn" } else { "Set home" };
    if ui.button(r, label, false, true) {
        g.send(json!({"t":"lodging","npc":n.id,"bind":!home}))
    }
    let (title, note) = if home {
        ("Return to Bellhaven", "Give back your room. Your Hearthstone and revivals will take you to Bellhaven.")
    } else {
        ("Set your Hearthstone", "Come back to this inn when you revive or use your Hearthstone. Signing the guest book is free.")
    };
    ui.hint(r, title, note, GOLD);
}
impl Hud {
    /// The story of a quest, what it asks and what it brings. Returns where
    /// the writing ends.
    fn tale(&self, ui: &mut Ink, g: &Game, q: &Quest, at: Pos2, width: f32, ended: bool) -> f32 {
        let p = &g.snapshot.me;
        let ready = q.ready(p);
        ui.write(at + v(0., 9.), LEFT, &q.chain, script(14.), FADED);
        let side = at + v(width, 9.);
        if !ended {
            let c = difficulty(q, p.level);
            ui.write(side, RIGHT, suggestion(q), script(14.), c);
        }
        let size = ui.fit(&q.title, 22., width);
        ui.write(at + v(0., 34.), LEFT, &q.title, serif(size), RED_INK);
        ui.stroke(at.x, at.y + 54., width);
        let story = if ready { &q.end } else { &q.story };
        let mut y = ui.pen(at + v(0., 64.), width, story, script(16.5), INK) + 14.;
        if ended {
            y = ui.pen(pt(at.x, y), width, &q.end, script(16.5), FADED) + 14.;
        }
        ui.write(pt(at.x, y + 6.), LEFT, "What to do", serif(16.), RED_INK);
        y = self.errands(ui, g, q, pt(at.x, y + 30.), width) + 4.;
        ui.write(pt(at.x, y + 6.), LEFT, "What it brings", serif(16.), RED_INK);
        y += 22.;
        let item = &ui.rules.items[&q.gift(p.c)];
        let icon = box_at(at.x + 2., y, 44., 44.);
        ui.item(item, icon);
        self.item_tip(ui, icon, item);
        let left = icon.right() + 13.;
        ui.write(pt(left, y + 12.), LEFT, &item.name, serif(16.), INK);
        let coins = format!("{} experience     {} copper", q.xp, q.coin);
        ui.write(pt(left, y + 33.), LEFT, coins, script(15.), FADED);
        y + 56.
    }
    fn errands(&self, ui: &mut Ink, g: &Game, q: &Quest, start: Pos2, width: f32) -> f32 {
        let p = &g.snapshot.me;
        let active = p.active.get(&q.id);
        let mut y = start.y;
        for i in 0..q.labels.len() {
            let label = q.objective_label(i, ui.rules, p);
            let current = active.map_or(0, |v| v[i]);
            let total = q.objectives[i].2;
            let done = p.done.contains(&q.id) || current >= total;
            let c = if done { GREEN_INK } else { INK };
            let kind = q.objectives[i].0.as_str();
            if matches!(kind, "collect" | "search" | "gather" | "craft") {
                let item = &ui.rules.items[&q.objectives[i].1];
                let icon = center(start.x + 12., y, 24., 24.);
                ui.item(item, icon);
                ui.hint(icon, &item.name, &item.note, GOLD);
            } else {
                ui.dot(pt(start.x + 12., y), 4., c);
            }
            let text = match (active.is_some(), total) {
                (true, _) => format!("{label}   {current}/{total}"),
                (_, 2..) => format!("{label}   ×{total}"),
                _ => label,
            };
            let galley = ui.p().layout(text, script(16.), c, width - 34.);
            let tall = galley.size().y;
            ui.p().galley(pt(start.x + 34., y - 13.), galley, c);
            y += tall.max(18.) + 9.;
        }
        y
    }
    pub fn conversation(&mut self, ui: &mut Ink, g: &mut Game) {
        let rules = ui.rules;
        let Some(n) = rules.npc(&self.npc) else {
            self.open(g, Panel::None);
            return;
        };
        match n.trainer {
            Some(class) if class == g.snapshot.me.c => return self.lessons(ui, g, n),
            Some(class) if g.snapshot.me.crossroads => return self.calling(ui, g, n, class),
            _ => {}
        }
        let me = &g.snapshot.me;
        let mut quests: Vec<_> = rules
            .quests
            .values()
            .filter(|q| {
                (q.from == n.id && q.available(me)) || q.to == n.id && me.active.contains_key(&q.id)
            })
            .collect();
        quests.sort_by_key(|q| {
            (
                !q.ready(me),
                !q.available(me),
                q.id != "toll",
                q.chain.as_str(),
                q.suggested,
            )
        });
        // Somebody with a single story starts telling it right away.
        if self.info.is_empty() && quests.len() == 1 {
            self.info = quests[0].id.clone()
        }
        let told = quests.iter().find(|q| q.id == self.info).copied();
        let base = layout::side(ui.screen, 480., 590.);
        let look = Look::npc(n);
        let title = &n.name;
        let Some(r) = self.shell(ui, g, Panel::Talk, base, title, Emblem::Face(&look)) else {
            return;
        };
        let mut tabs = vec![(Panel::Talk, "Talk")];
        if !n.shop.is_empty() {
            tabs.push((Panel::Shop, "Goods"))
        }
        if !n.guild.is_empty() {
            tabs.push((Panel::Guild, "Guild orders"))
        }
        if !n.station.is_empty() {
            tabs.push((Panel::Trades, n.station.as_str()))
        }
        if n.mirror {
            tabs.push((Panel::Mirror, "Inn mirror"))
        }
        if n.id == "ness" {
            tabs.push((Panel::Vault, "Vault"))
        }
        let names: Vec<_> = tabs.iter().map(|(_, name)| *name).collect();
        if let Some(i) = ui.tabs(r, &names, 0) {
            let panel = tabs[i].0;
            self.open(g, panel);
            if panel == Panel::Trades {
                self.info = n.station.clone()
            } else if panel == Panel::Guild {
                self.info = n.guild.clone();
                self.page = 0;
            }
            return;
        }
        let room = inside(r);
        ui.label(pt(room.center().x, room.top() - 1.), CENTER, &n.role, 14., GREEN);
        let sheet = Rect::from_min_max(room.min + v(-6., 12.), room.max + v(6., -44.));
        let foot = |i: usize, of: usize| {
            let w = (room.width() + 12. - 8. * (of - 1) as f32) / of as f32;
            box_at(sheet.left() + i as f32 * (w + 8.), sheet.bottom() + 10., w, 36.)
        };
        let (at, width) = ui.lay(sheet, self.leafing);
        if let Some(q) = told {
            let end = self.tale(ui, g, q, at, width, false);
            self.leafing = ui.lift(sheet, self.leafing, end);
            let (ready, active) = {
                let me = &g.snapshot.me;
                (q.ready(me), me.active.contains_key(&q.id))
            };
            let label = match (ready, active) {
                (true, _) => "Complete quest",
                (_, true) => "Follow this quest",
                _ => "Accept quest",
            };
            // An inn has a room whatever else the innkeeper talks about.
            let of = if n.mirror { 3 } else { 2 };
            if n.mirror {
                guest_book(ui, g, n, foot(1, of));
            }
            if ui.button(foot(0, of), label, true, true) {
                self.leafing = 0.;
                if ready {
                    g.send(json!({"t":"turnin","id":q.id,"npc":n.id}));
                    self.info.clear();
                    return;
                }
                if !active {
                    g.send(json!({"t":"accept","id":q.id,"npc":n.id}))
                }
                g.view.focus = q.id.clone();
                g.view.pin = None;
                self.open(g, Panel::None);
                return;
            }
            let back = quests.len() > 1;
            if ui.button(foot(of - 1, of), if back { "Back" } else { "Farewell" }, false, true) {
                self.leafing = 0.;
                if back {
                    self.info = NOTHING.into()
                } else {
                    self.open(g, Panel::None)
                }
            }
            return;
        }
        let end = self.greeting(ui, g, n, &quests, at, width);
        self.leafing = ui.lift(sheet, self.leafing, end);
        if self.panel != Panel::Talk {
            return;
        }
        let of = if n.mirror { 2 } else { 1 };
        if ui.button(foot(of - 1, of), "Farewell", true, true) {
            self.open(g, Panel::None);
            return;
        }
        if n.mirror {
            guest_book(ui, g, n, foot(0, 2));
        }
    }
    /// What somebody says when there is no story on the table, and everything
    /// one can ask for.
    fn greeting(
        &mut self,
        ui: &mut Ink,
        g: &mut Game,
        n: &Site,
        quests: &[&Quest],
        at: Pos2,
        width: f32,
    ) -> f32 {
        let rules = ui.rules;
        let me = &g.snapshot.me;
        let mut y = ui.pen(at + v(0., 6.), width, &n.say, script(18.), INK) + 16.;
        let heading = |ui: &Ink, y: &mut f32, text: &str| {
            ui.stroke(at.x, *y, width);
            ui.write(pt(at.x, *y + 20.), LEFT, text, serif(16.), RED_INK);
            *y += 36.;
        };
        let mut go = None;
        if !quests.is_empty() {
            heading(ui, &mut y, "Stories");
            for q in quests {
                let row = box_at(at.x, y, width, 32.);
                y += 34.;
                let ready = q.ready(me);
                let open = q.available(me);
                let c = if ready || open { INK } else { FADED };
                let side = if ready {
                    "Done".to_owned()
                } else if open {
                    format!("Level {}", q.suggested)
                } else {
                    "On your way".to_owned()
                };
                if ui.entry(row, &q.title, &side, c) {
                    self.info = q.id.clone();
                    self.leafing = 0.;
                }
                let mark = if open { "!" } else { "?" };
                ui.mark(mark, row.left_center() + v(17., 0.), 24.);
            }
            y += 10.;
        }
        let order = rules.items.get(&n.order);
        let guild = rules.guilds.iter().find(|o| o.product == n.guild);
        if order.is_some() || guild.is_some() {
            heading(ui, &mut y, "Wanted here");
        }
        if let Some(item) = order {
            let row = box_at(at.x, y, width, 40.);
            y += 43.;
            let each = super::equipment::price(item, true);
            let own = me.count(&n.order);
            let side = format!("{each} copper each  ·  you have {own}");
            let taken = ui.entry(row, "", &side, INK);
            ui.item(item, box_at(row.left() + 3., row.top() + 5., 30., 30.));
            ui.write(row.left_center() + v(44., 0.), LEFT, &item.name, serif(15.5), INK);
            let note = "Bring this material for the higher postal rate.";
            ui.hint(row, &item.name, note, GREEN);
            if taken {
                go = Some(Panel::Shop);
            }
        }
        if let Some(o) = guild {
            let item = &rules.items[&o.product];
            let ready = me.count(&o.product) > 0;
            let row = box_at(at.x, y, width, 40.);
            y += 43.;
            let side = if ready { "Deliver it".into() } else { format!("{} copper", o.fee) };
            let taken = ui.entry(row, "", &side, INK);
            let icon = box_at(row.left() + 3., row.top() + 5., 30., 30.);
            ui.item(item, icon);
            let c = if ready { GREEN_INK } else { INK };
            ui.write(row.left_center() + v(44., 0.), LEFT, &item.name, serif(15.5), c);
            self.item_tip(ui, row, item);
            if taken && ready && me.combat <= 0. && me.gather.is_none() {
                g.send(json!({"t":"deliver","npc":n.id,"id":o.product}));
            } else if taken && !ready {
                go = Some(Panel::Guild);
            }
        }
        let me = &g.snapshot.me;
        let teacher = rules.npcs.iter().find(|t| t.trainer == Some(me.c));
        let mut places = vec![];
        if n.trainer.is_some() {
            let own = &rules.classes[me.c].name;
            let name = teacher.map_or("", |t| t.name.as_str());
            let text = format!("You are a {own}. Your trainer is {name}.");
            y = ui.pen(pt(at.x, y), width, text, script(17.), FADED) + 14.;
            places.extend(teacher);
        } else if !n.directions.is_empty() {
            let known = n.directions.iter().filter_map(|id| rules.npc(id));
            places.extend(known.filter(|n| n.trainer != Some(me.c)).chain(teacher).take(4));
        }
        let mut pin = None;
        if !places.is_empty() {
            heading(ui, &mut y, "Where do I find …");
            for place in places {
                let row = box_at(at.x, y, width, 30.);
                y += 32.;
                let subject = if place.trainer == Some(me.c) {
                    "My class trainer"
                } else {
                    place.role.as_str()
                };
                if ui.entry(row, subject, &place.name, INK) {
                    pin = Some(place.pos());
                }
                ui.dot(row.left_center() + v(17., 0.), 4., RED_INK);
            }
        }
        if pin.is_some() {
            g.view.pin = pin;
            self.open(g, Panel::None);
        } else if let Some(panel) = go {
            let order = n.order.clone();
            self.open(g, panel);
            if panel == Panel::Guild {
                self.info = n.guild.clone();
                self.page = 0;
            } else {
                self.item = order;
            }
        }
        y
    }
    pub fn journal(&mut self, ui: &mut Ink, g: &mut Game) {
        const ROW: f32 = 46.;
        let rules = ui.rules;
        let base = layout::side(ui.screen, 860., 600.);
        let sign = Emblem::Sign(Sign::Scroll);
        let Some(r) = self.shell(ui, g, Panel::Journal, base, "Quest journal", sign) else {
            return;
        };
        let p = &g.snapshot.me;
        let count = p.active.len();
        let active = format!("Active  {count}");
        if let Some(page) = ui.tabs(r, &[&active, "Available", "Complete"], self.page) {
            self.page = page;
            self.offset = 0;
            self.leafing = 0.;
            self.sell = false;
            self.info.clear();
        }
        let mut quests: Vec<_> = rules
            .quests
            .values()
            .filter(|q| match self.page {
                0 => p.active.contains_key(&q.id),
                1 => q.available(p),
                _ => p.done.contains(&q.id),
            })
            .collect();
        if self.page == 1 {
            quests.sort_by_key(|q| {
                (
                    q.id != "toll",
                    q.suggested > p.level + 1,
                    q.suggested.abs_diff(p.level),
                    rules
                        .npc(&q.from)
                        .map_or(u32::MAX, |n| n.pos().distance(g.driver.pos).round() as u32),
                    &q.chain,
                )
            });
        } else {
            quests.sort_by_key(|q| (!q.ready(p), q.id != "toll", &q.chain));
        }
        let room = inside(r);
        let list = Rect::from_min_max(room.min, pt(room.left() + 292., room.bottom()));
        let shown = (list.height() / ROW) as usize;
        if !quests.iter().any(|q| q.id == self.info) {
            self.info = quests.first().map_or_else(String::new, |q| q.id.clone());
            self.leafing = 0.;
        } else if self.offset == 0 && self.page == 0 && self.leafing == 0. {
            // The journal opens at the quest somebody clicked on.
            let at = quests.iter().position(|q| q.id == self.info).unwrap_or(0);
            self.offset = at.saturating_sub(shown - 1);
        }
        let track = box_at(list.right() - 8., list.top() + 2., 6., shown as f32 * ROW - 8.);
        ui.scroll(list, track, "journal", &mut self.offset, shown, quests.len());
        let wide = list.width() - if quests.len() > shown { 14. } else { 2. };
        for (i, q) in quests.iter().skip(self.offset).take(shown).enumerate() {
            let row = box_at(list.left(), list.top() + i as f32 * ROW, wide, ROW - 4.);
            let res = ui.sense(row, false);
            if res.clicked() {
                self.sell = false;
                self.leafing = 0.;
                self.info = q.id.clone()
            }
            ui.card(row, q.id == self.info, res.hovered());
            let ready = q.ready(p);
            let c = if ready { GREEN } else { PALE };
            let size = ui.fit(&q.title, 14.5, row.width() - 24.);
            ui.title(row.min + v(12., 14.), LEFT, &q.title, size, c);
            ui.label(row.min + v(12., 30.), LEFT, &q.chain, 12.5, MUTED);
            let (text, c) = match (self.page, ready) {
                (2, _) => ("Done".to_owned(), MUTED),
                (_, true) => ("Ready".to_owned(), GREEN),
                _ => (format!("Level {}", q.suggested), bright(q, p.level)),
            };
            ui.label(pt(row.right() - 11., row.top() + 30.), RIGHT, text, 12.5, c);
        }
        let sheet = Rect::from_min_max(pt(list.right() + 12., room.top() - 2.), room.max);
        let Some(q) = rules.quests.get(&self.info) else {
            ui.paper(sheet);
            let text = match self.page {
                0 => "Your pages are empty. Look under Available for a first story.",
                1 => "Nobody has a new story for you today.",
                _ => "The stories you finish are kept here.",
            };
            let galley = ui.p().layout(text.into(), script(18.), FADED, sheet.width() - 120.);
            ui.p().galley(sheet.center() - galley.size() * 0.5, galley, FADED);
            return;
        };
        let sheet = Rect::from_min_max(sheet.min, sheet.max - v(0., 44.));
        let (at, width) = ui.lay(sheet, self.leafing);
        let mut end = self.tale(ui, g, q, at, width, self.page == 2);
        let who = if self.page == 1 { &q.from } else { &q.to };
        if let Some(n) = rules.npc(who) {
            let far = n.pos().distance(g.driver.pos);
            let text = if self.page == 1 {
                format!("Ask {}, {far:.0} m from here", n.name)
            } else {
                format!("Report to {}, {far:.0} m from here", n.name)
            };
            ui.write(pt(at.x, end + 8.), LEFT, text, script(15.), FADED);
            end += 22.;
        }
        self.leafing = ui.lift(sheet, self.leafing, end);
        if self.page == 2 {
            return;
        }
        let y = sheet.bottom() + 9.;
        let label = if self.page == 0 { "Show on the map" } else { "Find who tells it" };
        if ui.button(box_at(sheet.left() + 2., y, 190., 35.), label, true, true) {
            g.view.focus = q.id.clone();
            g.view.pin = if self.page == 1 {
                rules.npc(&q.from).map(|n| n.pos())
            } else {
                None
            };
            self.open(g, Panel::Map);
            return;
        }
        if self.page > 0 {
            return;
        }
        let first = g.tracked(rules).is_some_and(|t| t.id == q.id);
        let follow = box_at(sheet.left() + 200., y, 150., 35.);
        if ui.button(follow, if first { "Following" } else { "Follow" }, false, !first) {
            g.view.focus = q.id.clone();
            g.view.pin = None;
        }
        let label = if self.sell { "Really give up" } else { "Give up" };
        let drop = box_at(sheet.right() - 134., y, 132., 35.);
        if ui.button(drop, label, self.sell, true) {
            if self.sell {
                g.send(json!({"t":"abandon","id":q.id}));
            }
            self.sell = !self.sell
        }
    }
}
