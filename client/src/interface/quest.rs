use super::{controller::Panel, hud::Hud, skin::*};
use crate::{actors::Look, content::Quest, game::Game};
use serde_json::json;

fn difficulty(q: &Quest, level: u32) -> Color {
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

impl Hud {
    fn objectives_list(&self, ui: &mut Ink, g: &Game, q: &Quest, start: Pos2) -> f32 {
        let p = &g.snapshot.me;
        let active = p.active.get(&q.id);
        let mut y = start.y;
        for i in 0..q.labels.len() {
            let label = q.objective_label(i, ui.rules, p);
            let current = active.map_or(0, |v| v[i]);
            let total = q.objectives[i].2;
            let done = p.done.contains(&q.id) || current >= total;
            let collect = matches!(
                q.objectives[i].0.as_str(),
                "collect" | "search" | "gather" | "craft"
            );
            if collect {
                let item = &ui.rules.items[&q.objectives[i].1];
                let icon = center(start.x + 4., y, 23., 23.);
                ui.item(item, icon);
                ui.hint(icon, &item.name, &item.note, GOLD);
            } else {
                ui.gem(pt(start.x + 4., y), 4.6, if done { GREEN } else { RIM });
            }
            let text = if active.is_some() {
                format!("{label}    {current}/{total}")
            } else if total > 1 {
                format!("{label}    ×{total}")
            } else {
                label
            };
            ui.label(
                pt(start.x + 20., y),
                LEFT,
                text,
                if collect { 15. } else { 17. },
                if done { GREEN } else { PALE },
            );
            y += 26.
        }
        y
    }
    fn reward(&self, ui: &mut Ink, g: &Game, q: &Quest, at: Pos2) {
        let p = &g.snapshot.me;
        let item = &ui.rules.items[&q.gift(p.c)];
        let rect = Rect::from_min_size(at, v(51., 51.));
        ui.item(item, rect);
        self.item_tip(ui, rect, item);
        ui.title(
            at + v(66., 12.),
            LEFT,
            &item.name,
            17.,
            hex(&ui.rules.colors[item.q]),
        );
        ui.label(
            at + v(66., 38.),
            LEFT,
            format!("{} XP      {} copper", q.xp, q.coin),
            16.,
            GOLD,
        );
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
        // A long story with a long list of errands gets a longer page.
        let high = ui.rules.quests.get(&self.info).map_or(0., |q| {
            let text = if q.ready(&g.snapshot.me) {
                &q.end
            } else {
                &q.story
            };
            473. + 26. * q.objectives.len() as f32 + ui.tall(475., text, body(18.))
        });
        let r = super::layout::window(
            ui,
            &mut g.options,
            Panel::Talk,
            super::layout::side(ui.screen, 536., high.clamp(636., 760.)),
        );
        let a = r.min;
        ui.panel(r);
        if self.close_button(ui, g, r) {
            return;
        }
        let me = &g.snapshot.me;
        ui.portrait(&Look::npc(n), a + v(71., 70.), 48., GOLD);
        ui.title(a + v(140., 53.), LEFT, &n.name, 24., GOLD);
        ui.label(a + v(141., 85.), LEFT, &n.role, 17., GREEN);
        ui.rule(a.x + 18., a.y + 135., 500.);
        let mut choices = rules
            .quests
            .values()
            .filter(|q| {
                (q.from == n.id && q.available(me)) || q.to == n.id && me.active.contains_key(&q.id)
            })
            .collect::<Vec<_>>();
        choices.sort_by_key(|q| {
            (
                !q.ready(me),
                !q.available(me),
                q.id != "toll",
                q.chain.as_str(),
                q.suggested,
            )
        });
        if choices.is_empty() {
            self.info.clear()
        }
        if !choices.is_empty() && !choices.iter().any(|q| q.id == self.info) {
            self.info = choices[0].id.clone()
        }
        let mut row = a.y + 153.;
        if choices.len() > 1 {
            let width = (480. / choices.len() as f32).min(238.);
            for (i, quest) in choices.iter().enumerate() {
                let rect = box_at(a.x + 26. + width * i as f32, row, width - 4., 32.);
                let label = if quest.ready(me) {
                    "Ready"
                } else if quest.available(me) {
                    "Quest"
                } else {
                    "Current"
                };
                if ui.button(
                    rect,
                    &format!("{} {label}", i + 1),
                    quest.id == self.info,
                    true,
                ) {
                    self.info = quest.id.clone()
                }
                ui.hint(rect, &quest.title, &quest.chain, GOLD);
            }
            row += 44.;
        }
        let x = a.x + 29.;
        if let Some(q) = rules.quests.get(&self.info) {
            let ready = q.ready(me);
            let active = me.active.contains_key(&q.id);
            ui.label(pt(x, row + 6.), LEFT, q.chain.to_uppercase(), 14., MUTED);
            ui.label(
                pt(r.right() - 28., row + 6.),
                RIGHT,
                suggestion(q),
                15.,
                difficulty(q, me.level),
            );
            ui.title(pt(x, row + 38.), LEFT, &q.title, 23., GOLD);
            let bottom = ui.wrap(
                pt(x, row + 63.),
                475.,
                if ready { &q.end } else { &q.story },
                body(18.),
                WHITE,
            );
            let after = self.objectives_list(ui, g, q, pt(x, bottom + 24.));
            let prize = (after + 10.).max(r.bottom() - 196.).min(r.bottom() - 179.);
            self.reward(ui, g, q, pt(x, prize));
            let base = r.bottom() - 118.;
            let label = if ready {
                "Complete quest"
            } else if active {
                "Track quest"
            } else {
                "Accept quest"
            };
            if ui.button(box_at(x, base, 278., 44.), label, true, true) {
                if ready {
                    g.send(json!({"t":"turnin","id":q.id,"npc":n.id}));
                    self.info.clear();
                } else {
                    if !active {
                        g.send(json!({"t":"accept","id":q.id,"npc":n.id}))
                    }
                    g.view.focus = q.id.clone();
                    g.view.pin = None;
                    self.open(g, Panel::None);
                    return;
                }
            }
            if ui.button(box_at(x + 291., base, 183., 44.), "Farewell", false, true) {
                self.open(g, Panel::None);
                return;
            }
        } else {
            ui.wrap(pt(x, row + 19.), 465., &n.say, serif(20.), PALE);
            if n.trainer.is_some() {
                if let Some(t) = rules.npcs.iter().find(|t| t.trainer == Some(me.c)) {
                    ui.wrap(
                        pt(x, row + 145.),
                        470.,
                        format!(
                            "You are a {}. Your trainer is {}.",
                            rules.classes[me.c].name, t.name
                        ),
                        body(18.),
                        GOLD,
                    );
                    if ui.button(
                        box_at(x, row + 212., 472., 44.),
                        "Mark my trainer on the map",
                        true,
                        true,
                    ) {
                        g.view.pin = Some(t.pos());
                        self.open(g, Panel::None);
                        return;
                    }
                }
            } else if !n.directions.is_empty() {
                ui.rule(x, row + 164., 470.);
                ui.title(pt(x, row + 193.), LEFT, "Ask for directions", 19., GOLD);
                let places = n
                    .directions
                    .iter()
                    .filter_map(|id| rules.npc(id))
                    .filter(|n| n.trainer != Some(me.c));
                let teacher = rules.npcs.iter().find(|t| t.trainer == Some(me.c));
                for (i, place) in places.chain(teacher).take(3).enumerate() {
                    let subject = if place.trainer == Some(me.c) {
                        "My class trainer"
                    } else {
                        place.role.as_str()
                    };
                    let label = format!("{} · {}", subject, place.name);
                    if ui.button(
                        box_at(x, row + 219. + i as f32 * 51., 470., 43.),
                        &label,
                        false,
                        true,
                    ) {
                        g.view.pin = Some(place.pos());
                        self.open(g, Panel::None);
                        return;
                    }
                }
                if ui.button(
                    box_at(x, r.bottom() - 68., 470., 40.),
                    "Farewell",
                    false,
                    true,
                ) {
                    self.open(g, Panel::None);
                    return;
                }
            } else if n.shop.is_empty() && n.station.is_empty() {
                if ui.button(
                    box_at(x, r.bottom() - 117., 473., 44.),
                    "Farewell",
                    true,
                    true,
                ) {
                    self.open(g, Panel::None);
                    return;
                }
            } else {
                if let Some(o) = rules.guilds.iter().find(|o| o.product == n.guild) {
                    let item = &rules.items[&o.product];
                    let ready = me.count(&o.product) > 0;
                    let card = box_at(x, row + 320., 470., 72.);
                    ui.gradient(
                        card,
                        alpha(if ready { rgb(0x295a4c) } else { rgb(0x3e4659) }, 155),
                        alpha(SHADE, 96),
                        true,
                    );
                    let icon = box_at(x + 10., row + 330., 52., 52.);
                    ui.item(item, icon);
                    self.item_tip(ui, icon, item);
                    ui.title(
                        pt(x + 76., row + 343.),
                        LEFT,
                        &item.name,
                        17.,
                        if ready { GREEN } else { PALE },
                    );
                    ui.label(
                        pt(x + 76., row + 368.),
                        LEFT,
                        format!("{}   ·   {} copper", o.trade, o.fee),
                        15.,
                        GOLD,
                    );
                    if ui.button(
                        box_at(x + 329., row + 336., 134., 40.),
                        if ready { "Deliver" } else { "View order" },
                        ready,
                        !ready || me.combat <= 0. && me.gather.is_none(),
                    ) {
                        if ready {
                            g.send(json!({"t":"deliver","npc":n.id,"id":o.product}));
                        } else {
                            self.open(g, Panel::Guild);
                            self.info = o.product.clone();
                            self.page = 0;
                        }
                        return;
                    }
                }
                if let Some(item) = rules.items.get(&n.order) {
                    row += 51.;
                    let card = box_at(x, row + 91., 470., 72.);
                    let res = ui.sense(card, false);
                    ui.gradient(
                        card,
                        alpha(rgb(0x295a4c), if res.hovered() { 229 } else { 148 }),
                        alpha(SHADE, 76),
                        true,
                    );
                    ui.border(card, 1., if res.hovered() { GOLD } else { BRASS });
                    ui.item(item, box_at(x + 10., row + 101., 52., 52.));
                    let each = super::equipment::price(item, true);
                    ui.title(
                        pt(x + 76., row + 113.),
                        LEFT,
                        format!("Wanted   ·   {}", item.name),
                        17.,
                        GOLD,
                    );
                    ui.label(
                        pt(x + 76., row + 141.),
                        LEFT,
                        format!("{each} copper each   ·   {} in bags", me.count(&n.order)),
                        16.,
                        PALE,
                    );
                    if me.count(&n.order) > 0 {
                        ui.title(
                            card.right_center() - v(14., 0.),
                            RIGHT,
                            "Sell  ›",
                            17.,
                            GREEN,
                        );
                        if res.clicked() {
                            self.open(g, Panel::Shop);
                            return;
                        }
                    } else {
                        ui.hint(
                            card,
                            &item.name,
                            "Bring this material for the higher postal rate.",
                            GREEN,
                        );
                    }
                }
                ui.rule(x, row + 176., 470.);
                if !n.shop.is_empty() {
                    ui.title(pt(x, row + 211.), LEFT, "On the counter", 18., GOLD);
                    for (i, id) in n.shop.iter().take(7).enumerate() {
                        let rect = box_at(x + i as f32 * 68., row + 243., 58., 58.);
                        let it = &rules.items[id];
                        ui.item(it, rect);
                        self.item_tip(ui, rect, it);
                        if ui.sense(rect, false).clicked() {
                            self.open(g, Panel::Shop);
                            self.item = id.clone();
                            self.preview = id.clone();
                            return;
                        }
                    }
                }
            }
        }
        let mut services = vec![];
        if !n.shop.is_empty() {
            services.push((Panel::Shop, if n.mirror { "Goods" } else { "Browse goods" }))
        }
        if !n.guild.is_empty() {
            services.push((Panel::Guild, "All guild orders"))
        }
        if !n.station.is_empty() {
            services.push((Panel::Trades, n.station.as_str()))
        }
        if n.mirror {
            services.push((Panel::Mirror, "Inn mirror"))
        }
        if n.id == "ness" {
            services.push((Panel::Vault, "Vault"))
        }
        let width = 481. / (services.len() + usize::from(n.mirror)).max(1) as f32;
        if n.mirror {
            let home = me.lodging == n.id;
            let button = box_at(
                x + services.len() as f32 * width,
                r.bottom() - 58.,
                width - 7.,
                36.,
            );
            if ui.button(
                button,
                if home { "Unbind" } else { "Set home" },
                !home,
                true,
            ) {
                g.send(json!({"t":"lodging","npc":n.id,"bind":!home}))
            }
            ui.hint(button,if home{"Return to Bellhaven"}else{"Set your Hearthstone"},if home{
                "Release this room. Your Hearthstone and revivals will return you to Bellhaven."
            }else{
                "Return to this inn when you revive or use your Hearthstone. Signing the guest book is free."
            },GOLD);
        }
        for (i, (panel, name)) in services.into_iter().enumerate() {
            if ui.button(
                box_at(x + i as f32 * width, r.bottom() - 58., width - 7., 36.),
                name,
                false,
                true,
            ) {
                self.open(g, panel);
                if panel == Panel::Trades {
                    self.info = n.station.clone()
                } else if panel == Panel::Guild {
                    self.info = n.guild.clone();
                    self.page = 0;
                }
                return;
            }
        }
    }
    pub fn journal(&mut self, ui: &mut Ink, g: &mut Game) {
        let r = ui.rules;
        let panel = super::layout::window(
            ui,
            &mut g.options,
            Panel::Journal,
            super::layout::side(ui.screen, 930., 617.),
        );
        let a = panel.min;
        ui.panel(panel);
        if self.close_button(ui, g, panel) {
            return;
        }
        let p = &g.snapshot.me;
        ui.title(a + v(28., 35.), LEFT, "Quest journal", 24., GOLD);
        ui.rule(a.x + 12., a.y + 68., panel.width() - 24.);
        let names = ["Active", "Available", "Complete"];
        for (i, s) in names.into_iter().enumerate() {
            if ui.button(
                box_at(a.x + 306. + i as f32 * 150., a.y + 16., 145., 38.),
                s,
                i == self.page,
                true,
            ) {
                self.page = i;
                self.offset = 0;
                self.sell = false;
                self.info.clear()
            }
        }
        let mut quests: Vec<_> = r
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
                    r.npc(&q.from)
                        .map_or(u32::MAX, |n| n.pos().distance(g.driver.pos).round() as u32),
                    &q.chain,
                )
            });
        } else {
            quests.sort_by_key(|q| (!q.ready(p), q.id != "toll", &q.chain));
        }
        if let Some(position) = quests.iter().position(|q| q.id == self.info) {
            self.offset = position / 8;
        } else {
            self.offset = 0;
            self.info = quests.first().map_or_else(String::new, |q| q.id.clone())
        }
        let old_page = self.offset;
        self.pages(
            ui,
            box_at(a.x + 21., a.y + 556., 316., 36.),
            quests.len(),
            8,
        );
        if old_page != self.offset
            && let Some(q) = quests.get(8 * self.offset)
        {
            self.info = q.id.clone();
            self.sell = false;
        }
        for (i, q) in quests.iter().skip(8 * self.offset).take(8).enumerate() {
            let rect = box_at(a.x + 21., a.y + 82. + i as f32 * 59., 316., 54.);
            let res = ui.sense(rect, false);
            if res.clicked() {
                self.sell = false;
                self.info = q.id.clone()
            }
            if q.id == self.info || res.hovered() {
                ui.gradient(rect, alpha(RIM, 86), alpha(RIM, 12), true)
            }
            ui.title(
                rect.min + v(10., 16.),
                LEFT,
                &q.title,
                16.,
                if q.ready(p) { GREEN } else { PALE },
            );
            ui.label(rect.min + v(10., 39.), LEFT, &q.chain, 14., MUTED);
            if self.page != 2 {
                let (text, color) = if q.ready(p) {
                    ("Ready".into(), GREEN)
                } else {
                    (format!("Lv {}", q.suggested), difficulty(q, p.level))
                };
                ui.label(rect.right_top() + v(-10., 39.), RIGHT, text, 14., color);
            }
        }
        let Some(q) = r.quests.get(&self.info) else {
            ui.label(
                panel.center(),
                CENTER,
                match self.page {
                    0 => "Select Available to find your next quest.",
                    1 => "No new stories are available.",
                    _ => "Completed stories will appear here.",
                },
                18.,
                PALE,
            );
            return;
        };
        let x = a.x + 372.;
        let y = a.y + 105.;
        ui.title(pt(x, y), LEFT, &q.title, 24., GOLD);
        let who = if self.page == 1 { &q.from } else { &q.to };
        if let Some(n) = r.npc(who) {
            ui.label(
                pt(x, y + 36.),
                LEFT,
                format!("{}   ·   {:.0} m", n.name, n.pos().distance(g.driver.pos)),
                17.,
                GREEN,
            );
        }
        if self.page != 2 {
            ui.label(
                pt(panel.right() - 38., y + 36.),
                RIGHT,
                suggestion(q),
                16.,
                difficulty(q, p.level),
            );
        }
        let bottom = ui.wrap(pt(x, y + 68.), 513., &q.story, body(18.), WHITE);
        let end = self.objectives_list(ui, g, q, pt(x, bottom + 30.));
        if self.page == 2 {
            ui.wrap(pt(x, end + 10.), 512., &q.end, body(17.), GOLD);
        }
        self.reward(ui, g, q, pt(x, panel.bottom() - 166.));
        if self.page < 2 {
            if ui.button(
                box_at(x, panel.bottom() - 76., 260., 44.),
                if self.page == 0 {
                    "Track on map"
                } else {
                    "Find quest giver"
                },
                true,
                true,
            ) {
                g.view.focus = q.id.clone();
                g.view.pin = if self.page == 1 {
                    r.npc(&q.from).map(|n| n.pos())
                } else {
                    None
                };
                self.open(g, Panel::Map)
            }
            if self.page == 0
                && ui.button(
                    box_at(x + 300., panel.bottom() - 76., 208., 44.),
                    if self.sell {
                        "Confirm abandon"
                    } else {
                        "Abandon"
                    },
                    false,
                    true,
                )
            {
                if self.sell {
                    g.send(json!({"t":"abandon","id":q.id}));
                    self.sell = false
                } else {
                    self.sell = true
                }
            }
        }
    }
    pub fn pages(&mut self, ui: &mut Ink, rect: Rect, total: usize, size: usize) {
        let pages = total.div_ceil(size).max(1);
        self.offset = self.offset.min(pages - 1);
        if pages == 1 {
            return;
        }
        if ui.button(
            box_at(rect.left(), rect.top(), 39., rect.height()),
            "‹",
            false,
            self.offset > 0,
        ) {
            self.offset -= 1
        }
        ui.label(
            rect.center(),
            CENTER,
            format!("{} of {pages}", self.offset + 1),
            15.,
            GOLD,
        );
        if ui.button(
            box_at(rect.right() - 39., rect.top(), 39., rect.height()),
            "›",
            false,
            self.offset + 1 < pages,
        ) {
            self.offset += 1
        }
    }
}
