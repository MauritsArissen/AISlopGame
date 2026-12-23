use super::bindings::{Drag, KEYS, bar_rect, key_rect};
use super::{controller::PANELS, hud::Hud, power::beckon, skin::*, units::meter};
use crate::game::{Game, actions::SLOTS};
use egui::{Key, PointerButton};
use serde_json::json;
use std::f32::consts::TAU;

fn glyph(ui: &Ink, p: Pos2, i: usize, c: Color) {
    let at = |x: f32, y: f32| p + v(x, y);
    let path = |pts: &[(f32, f32)]| {
        ui.p().add(Shape::line(
            pts.iter().map(|(x, y)| at(*x, *y)).collect(),
            (1.7, c),
        ));
    };
    let ring = |x: f32, y: f32, r: f32| {
        ui.p().circle_stroke(at(x, y), r, (1.6, c));
    };
    let rect = |x: f32, y: f32, w: f32, h: f32| ui.border(box_at(p.x + x, p.y + y, w, h), 1.5, c);
    match i {
        0 | 5 => {
            let dx = if i == 0 { 0. } else { -3. };
            ring(dx, -4., 4.7);
            path(&[
                (dx - 9., 9.),
                (dx - 8., 6.),
                (dx - 4., 3.),
                (dx + 4., 3.),
                (dx + 8., 6.),
                (dx + 9., 9.),
                (dx - 9., 9.),
            ]);
            if i == 5 {
                path(&[(5., -8.), (8., -6.), (8., -2.), (5., 0.)]);
                path(&[(7., 3.), (11., 6.), (11., 9.)]);
            }
        }
        1 => {
            rect(-9., -6., 18., 15.);
            rect(-4., -10., 8., 5.);
            path(&[(-8., -3.), (-5., 0.), (5., 0.), (8., -3.)]);
            rect(-2., -1., 4., 5.);
        }
        2 => {
            rect(-9., -10., 18., 20.);
            path(&[(-5., -9.), (-5., 9.)]);
            path(&[(-2., -4.), (5., -4.)]);
            path(&[(-2., 0.), (3., 0.)]);
        }
        3 => {
            for s in [-1., 1.] {
                path(&[(0., 9.), (s * 10., 5.), (s * 10., -9.), (0., -5.), (0., 9.)]);
                path(&[(s * 3., -1.), (s * 7., -3.)]);
            }
        }
        4 => {
            path(&[(-10., -6.), (-6., -10.), (10., 6.), (6., 10.), (-10., -6.)]);
            path(&[(-9., 9.), (-2., 2.)]);
            path(&[(2., -2.), (7., -7.)]);
            path(&[(2., -10.), (5., -9.), (9., -5.), (10., -2.)]);
        }
        6 => {
            path(&[
                (-10., 9.),
                (-10., -7.),
                (-3., -10.),
                (3., -7.),
                (10., -10.),
                (10., 6.),
                (3., 9.),
                (-3., 6.),
                (-10., 9.),
            ]);
            path(&[(-3., 6.), (-3., -10.)]);
            path(&[(3., 9.), (3., -7.)]);
        }
        _ => {
            let a = (0..=32)
                .map(|i| p + Vec2::angled(TAU * i as f32 / 32.) * if i % 4 < 2 { 10. } else { 7.9 })
                .collect();
            ui.p().add(Shape::line(a, (1.6, c)));
            ring(0., 0., 3.);
        }
    }
}
fn timer(ui: &Ink, r: Rect, remaining: f32, total: f32) {
    if remaining < 0.015 {
        return;
    }
    let fraction = (remaining / total.max(0.1)).min(1.);
    let pivot = r.center();
    let radial = |x: f32| {
        let d = Vec2::angled(-TAU * (x + 0.25));
        pivot + d * (r.width() * 0.5 / d.x.abs().max(d.y.abs()))
    };
    let mut m = Mesh::default();
    let color = Color::from_black_alpha(172);
    m.colored_vertex(pivot, color);
    m.colored_vertex(radial(0.), color);
    for i in 1..=48 {
        m.colored_vertex(radial(fraction.min(i as f32 / 48.)), color);
        m.add_triangle(0, i, i + 1);
        if i as f32 >= fraction * 48. {
            break;
        }
    }
    ui.p().add(m);
    if remaining > 1. {
        ui.title(
            pivot,
            CENTER,
            format!("{:.0}", remaining.ceil()),
            21.,
            Color::WHITE,
        );
    }
}
impl Hud {
    pub fn actions(&mut self, ui: &mut Ink, g: &mut Game) {
        let (x, y) = (ui.screen.center().x, ui.screen.bottom());
        let bar = bar_rect(ui);
        ui.panel(bar);
        for point in [bar.left_center(), bar.right_center()] {
            ui.gem(point, 11., GOLD);
        }
        let p = &g.snapshot.me;
        let mut action = None;
        let mut clear = None;
        let line = key_rect(ui, SLOTS).left() - 8.5;
        ui.line(
            pt(line, bar.top() + 9.),
            pt(line, bar.bottom() - 9.),
            1.3,
            BRASS,
        );
        ui.gem(pt(line, bar.center().y), 4., RIM);
        for (i, key) in KEYS.into_iter().enumerate() {
            let r = key_rect(ui, i);
            let response = ui.sense(r, i < SLOTS);
            let (mut active, mut lit, mut far) = (false, false, false);
            let (cooldown, total, disabled, number) = if i == SLOTS {
                let item = ui
                    .rules
                    .items
                    .get(&p.barding)
                    .unwrap_or(&ui.rules.items["saddle"]);
                ui.item(item, r);
                ui.hint(
                    r,
                    if p.barding.is_empty() {
                        "Chestnut mount"
                    } else {
                        item.name.as_str()
                    },
                    if p.horse {
                        "Ride or dismount outside combat."
                    } else {
                        "Buy Chestnut Reins from Nesta or help Lark in Briarwood."
                    },
                    GOLD,
                );
                active = p.mounted;
                (0., 1., !p.horse || p.combat > 0., String::new())
            } else if i == SLOTS + 1 {
                ui.icon("items", 31, r, RIM);
                let seconds = match p.gear.get("charm").map(String::as_str) {
                    Some("hour") => 30.,
                    Some("mariner") => 45.,
                    _ => 90.,
                };
                let inn = ui.rules.npc(&p.lodging).filter(|n| n.mirror);
                let name = inn.map_or("Bellhaven", |n| n.role.as_str());
                if response.secondary_clicked() && g.view.aiming.is_none() {
                    g.view.pin = inn.map(|n| n.pos()).or_else(|| {
                        ui.rules
                            .waystones
                            .iter()
                            .find(|w| w.kind == "haven")
                            .map(|w| w.pos())
                    })
                }
                ui.hint(
                    r,
                    "Hearthstone",
                    format!("Return to {name} outside combat. {seconds}s recovery.\n\nAsk an innkeeper to set your home. Right-click to mark it on the map."),
                    GOLD,
                );
                (p.home, seconds, p.combat > 0., String::new())
            } else if let Some(id) = p.bound_spell(ui.rules, i) {
                let rules = ui.rules;
                let a = &p.path(rules).spells[id];
                let own = p.lesson(a);
                ui.spell(a, r);
                ui.spell_tip(
                    r,
                    a,
                    &rules.classes[p.c].resource.name,
                    p.rank(a),
                    Some(&own),
                    "Drag to move  ·  Right-click to clear",
                );
                let stock = p.stock(a);
                let back = a.key == "borrowed" && p.anchor.is_some();
                let left = p.recovery(a);
                active = id == 0 && g.view.auto || g.view.aiming == Some(id) || back;
                lit = left <= 0. && p.lit(rules, a);
                if a.aim == "enemy" {
                    match g.selected().filter(|_| g.has_enemy()) {
                        None => ui.flat(r, Color::from_black_alpha(43)),
                        Some(foe) => far = foe.pos.distance(g.driver.pos) > own.range() + 1.2,
                    }
                }
                let broke = p.charge < p.spends(a);
                let muted = p.energy < p.price(a) || broke || p.silenced(a) || a.level > p.level;
                if broke {
                    ui.flat(r, alpha(rgb(0x14203a), 90))
                }
                let (time, max) = if left > p.gcd {
                    (left, own.cd())
                } else if a.reflex {
                    (0., 1.)
                } else {
                    (p.gcd, g.gcd_span)
                };
                let number = if a.level > p.level {
                    format!("Lv {}", a.level)
                } else if back {
                    "Back".to_owned()
                } else if own.charges() > 1 {
                    stock.to_string()
                } else {
                    String::new()
                };
                (time, max, muted, number)
            } else if let Some(id) = p.bar[i]
                .strip_prefix("i:")
                .filter(|id| ui.rules.items.contains_key(*id))
            {
                let item = &ui.rules.items[id];
                ui.item(item, r);
                self.item_tip(ui, r, item);
                let count = p.count(id);
                let (left, max) = if item.food {
                    (p.food, 5.)
                } else if item.heal > 0. || item.focus > 0 {
                    (p.tonic, 14.)
                } else {
                    (0., 1.)
                };
                (
                    left,
                    max,
                    count == 0 || p.level < item.level || item.c.is_some_and(|c| c != p.c),
                    count.to_string(),
                )
            } else {
                ui.gradient(r, rgb(0x101621), rgb(0x202838), false);
                ui.border(r, 1., BRASS);
                ui.label(r.center(), CENTER, "+", 24., MUTED);
                ui.hint(
                    r,
                    "Empty slot",
                    "Drag an ability from the spellbook (P) or a usable item from your bag (B).",
                    PALE,
                );
                (0., 1., false, String::new())
            };
            if disabled {
                ui.flat(r, Color::from_black_alpha(156))
            }
            timer(ui, r, cooldown - g.elapsed, total);
            if lit && !disabled {
                beckon(ui, r, g.time, GOLD)
            }
            if p.bound_spell(ui.rules, i)
                .is_some_and(|id| g.queued_spell() == Some(id))
            {
                ui.border(r.expand(1.), 2.5, rgb(0x87e3ff));
                ui.gem(r.center_top() + v(0., 2.), 5., WHITE);
            } else if active || response.hovered() {
                ui.border(r.expand(1.), 2., if active { GREEN } else { GOLD })
            }
            if response.is_pointer_button_down_on() {
                ui.flat(r, alpha(GOLD, 47))
            }
            ui.flat(
                box_at(r.min.x, r.min.y, 16., 19.),
                Color::from_black_alpha(182),
            );
            let tone = if far { RED } else { PALE };
            ui.title(r.min + v(8., 9.), CENTER, key, 14., tone);
            if !number.is_empty() {
                let w = number.len() as f32 * 8. + 6.;
                ui.flat(
                    box_at(r.max.x - w, r.max.y - 16., w, 16.),
                    Color::from_black_alpha(182),
                );
                ui.title(r.max - v(3., 9.), RIGHT, number, 13., WHITE);
            }
            if i < SLOTS && !p.bar[i].is_empty() {
                if response.drag_started_by(PointerButton::Primary) {
                    self.drag_binding = Some(Drag::key(i, &p.bar[i]))
                }
                if response.secondary_clicked() && g.view.aiming.is_none() {
                    clear = Some(i)
                }
            }
            if response.clicked() {
                action = Some(i)
            }
        }
        if let Some(i) = clear {
            g.send(json!({"t":"bind","slot":i,"action":""}))
        }
        let max = ui.rules.xp[p.level as usize];
        let label = if p.level < ui.rules.cap {
            format!("Level {}  ·  {} / {} XP", p.level, p.xp, max)
        } else {
            format!("Level {}  ·  Maximum", p.level)
        };
        let xp = center(x, y - 31., 669., 15.);
        meter(
            ui,
            xp,
            if p.level == ui.rules.cap { max } else { p.xp } as f32,
            max as f32,
            rgb(0xb170ec),
            rgb(0x581b94),
            &label,
        );
        ui.border(xp.expand(1.), 1., RIM);
        self.power(ui, g);
        if let Some(i) = action {
            g.hotkey(ui.rules, i);
            if g.view.aiming.is_some() && self.covers() {
                self.open(g, super::Panel::None)
            }
        }
        let menu = box_at(ui.screen.right() - 365., y - 74., 339., 49.);
        ui.panel(menu);
        for (i, (panel, _, key)) in PANELS.into_iter().enumerate() {
            let r = box_at(
                menu.left() + 6. + i as f32 * 41.1,
                menu.top() + 6.,
                38.,
                37.,
            );
            let response = ui.sense(r, false);
            let high = response.hovered()
                || self.panel == panel
                || panel == super::Panel::Bags && self.bag;
            ui.gradient(r, if high { BRASS } else { rgb(0x364052) }, SHADE, false);
            ui.border(r, 1., if high { GOLD } else { BRASS });
            glyph(ui, r.center(), i, if high { PALE } else { GOLD });
            if i == 3 && g.snapshot.me.available_points(ui.rules) > 0 {
                ui.gem(r.right_top(), 7., GOLD);
            }
            if i == 3 {
                ui.hint(
                    r,
                    panel.title(),
                    format!(
                        "P   Spellbook   ·   N   Talents\n{} unspent talent points",
                        g.snapshot.me.available_points(ui.rules)
                    ),
                    GOLD,
                );
            } else {
                ui.hint(r, panel.title(), format!("Shortcut   {key}"), GOLD);
            }
            if response.clicked() {
                self.toggle(g, panel)
            }
        }
    }
    pub(super) fn whisper(&mut self, name: &str) {
        self.chat = format!("/w {name} ");
        self.chatting = true;
        self.focus_chat = true;
        self.chat_offset = 0;
    }
    pub fn chat_bar(&mut self, ui: &mut Ink, g: &mut Game) {
        let bottom = ui.screen.bottom() - 25.;
        let compact = box_at(24., bottom - 176., 393., 176.);
        let expanded = box_at(24., bottom - 257., 393., 257.);
        let show = self.chatting
            || ui.under(if self.chat_expanded {
                expanded
            } else {
                compact
            });
        self.chat_expanded = show;
        let log = if show { expanded } else { compact };
        ui.gradient(
            log,
            Color::from_black_alpha(if show { 145 } else { 0 }),
            alpha(SHADE, if show { 239 } else { 179 }),
            false,
        );
        let clip = ui.p().with_clip_rect(log.shrink(5.));
        let mut y = bottom - 48.;
        let channels = ["world", "local", "party"];
        for entry in g.notices.iter().rev().skip(self.chat_offset) {
            let c = match entry.kind.as_str() {
                "world" => Color::WHITE,
                "party" => AQUA,
                "whisper" => rgb(0xe9a7ff),
                "quest" | "level" | "announce" => GOLD,
                "loot" => GREEN,
                "warden" | "emote" => rgb(0xffb08a),
                _ => PALE,
            };
            let badge = if entry.master { "[GM] " } else { "" };
            let prefix = format!("[{}] {badge}", entry.label());
            let line = if let Some(contact) = &entry.contact {
                format!("{prefix}{contact}   {}", entry.text)
            } else {
                entry.text.clone()
            };
            let galley = clip.layout(line, body(16.), c, log.width() - 22.);
            let latest = y == bottom - 48.;
            y -= galley.size().y + 3.;
            if !latest && y < log.top() + 5. {
                break;
            }
            let top = pt(log.left() + 11., y);
            clip.galley_with_override_text_color(top + v(0., 1.3), galley.clone(), Color::BLACK);
            clip.galley(top, galley, c);
            if let Some(contact) = &entry.contact
                && contact != &g.snapshot.me.name
                && y >= log.top() + 4.
            {
                let left = clip.layout_no_wrap(prefix, body(16.), c).size().x;
                let size = clip.layout_no_wrap(contact.to_owned(), body(16.), c).size();
                let rect = Rect::from_min_size(top + v(left, 0.), size);
                let name = ui.sense(rect, false);
                ui.line(
                    rect.left_bottom(),
                    rect.right_bottom(),
                    1.,
                    if name.hovered() { GOLD } else { alpha(c, 125) },
                );
                if name.clicked() {
                    self.whisper(contact)
                }
            }
        }
        if ui.under(log) {
            let scroll = ui.ui.input(|i| i.raw_scroll_delta.y);
            if scroll != 0. {
                self.chat_offset = (self.chat_offset as i32 + scroll.signum() as i32 * 3)
                    .clamp(0, g.notices.len().saturating_sub(1) as i32)
                    as usize
            }
            ui.block(log);
        }
        if ui.button(
            box_at(32., bottom - 39., 80., 32.),
            ["World", "Local", "Party"][self.channel],
            false,
            true,
        ) {
            self.channel = (self.channel + 1) % 3
        }
        if self.chatting
            && let Some(line) = self.prompting(ui, g)
        {
            self.chat = line;
            self.focus_chat = true;
        }
        let r = box_at(117., bottom - 39., 290., 32.);
        ui.flat(r, alpha(SHADE, 212));
        ui.border(r, 1., if self.chatting { GOLD } else { BRASS });
        let response = ui.ui.put(
            r.shrink2(v(7., 3.)),
            egui::TextEdit::singleline(&mut self.chat)
                .id_salt("say")
                .desired_width(277.)
                .font(body(16.))
                .frame(false)
                .vertical_align(egui::Align::Center)
                .hint_text("Press Enter to chat")
                .lock_focus(true)
                .char_limit(200),
        );
        if self.focus_chat {
            response.request_focus();
            if let Some(mut state) = egui::TextEdit::load_state(ui.ui.ctx(), response.id) {
                state
                    .cursor
                    .set_char_range(Some(egui::text::CCursorRange::one(
                        egui::text::CCursor::new(self.chat.chars().count()),
                    )));
                state.store(ui.ui.ctx(), response.id);
            }
            self.focus_chat = false;
            self.chatting = true
        } else if response.lost_focus() {
            if ui.ui.input(|i| i.key_pressed(Key::Enter)) {
                g.chat(&self.chat, channels[self.channel]);
                self.chat.clear();
                self.chat_offset = 0;
            }
            self.chatting = false
        } else if response.has_focus() {
            self.chatting = true
        }
    }
}
