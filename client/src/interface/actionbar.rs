//! The keys, the experience of the hero and the emblems of the windows.
use super::{
    bindings::{Drag, caption},
    controller::Panel,
    hud::Hud,
    power::beckon,
    skin::*,
    units::meter,
    window::Sign,
};
use crate::game::{
    Game,
    actions::{HEARTH, REINS},
};
use egui::PointerButton;
use serde_json::json;
use std::f32::consts::TAU;

/// Every emblem with the window it opens.
/// From one emblem of the menu to the next, and the size of all of them.
const PITCH: f32 = 37.;
const EMBLEMS: Vec2 = v(6. * PITCH + 11., 2. * PITCH + 11.);
const MENU: [(Panel, Sign, &str, &str); 12] = [
    (Panel::Hero, Sign::Hero, "Character", "C"),
    (Panel::Book, Sign::Book, "Spellbook", "P"),
    (Panel::Book, Sign::Tree, "Talents", "N"),
    (Panel::Journal, Sign::Scroll, "Quest journal", "L"),
    (Panel::Map, Sign::Map, "Map", "M"),
    (Panel::Bags, Sign::Bag, "Bags", "B"),
    (Panel::Trades, Sign::Tools, "Professions", "K"),
    (Panel::Guild, Sign::Seal, "Guild orders", "U"),
    (Panel::Guide, Sign::Lexicon, "Item guide", "I"),
    (Panel::Social, Sign::Hands, "Fellow travelers", "O"),
    (Panel::None, Sign::Lantern, "Look around", "F10"),
    (Panel::Menu, Sign::Cog, "Game menu", "Esc"),
];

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
        let text = if remaining > 60. {
            format!("{:.0}m", (remaining / 60.).ceil())
        } else {
            format!("{:.0}", remaining.ceil())
        };
        ui.edged(pivot, CENTER, text, serif(17.), Color::WHITE);
    }
}
/// The arrow on the Shift key.
pub(super) fn raised(ui: &Ink, at: Pos2, c: Color) {
    ui.p().add(Shape::convex_polygon(
        vec![at + v(0., -4.), at + v(4., 0.5), at + v(-4., 0.5)],
        c,
        Stroke::NONE,
    ));
    ui.flat(Rect::from_center_size(at + v(0., 2.), v(3.4, 3.4)), c);
}
/// What a key looks like at this moment.
#[derive(Default)]
struct Face {
    left: f32,
    total: f32,
    /// Nothing happens when it is pressed.
    dark: bool,
    /// There is not enough to pay for it.
    broke: bool,
    /// The foe is too far away.
    far: bool,
    /// It is at work, or it is the stance we are in.
    active: bool,
    /// It asks to be pressed now.
    lit: bool,
    number: String,
}
impl Hud {
    fn face(&self, ui: &mut Ink, g: &Game, slot: usize, r: Rect, clear: bool) -> Face {
        let rules = ui.rules;
        let p = &g.snapshot.me;
        if slot == REINS {
            let item = rules.items.get(&p.barding);
            let item = item.unwrap_or(&rules.items["saddle"]);
            ui.item(item, r);
            let name = if p.barding.is_empty() {
                "Chestnut mount"
            } else {
                item.name.as_str()
            };
            let text = if p.horse {
                "Ride or dismount outside combat."
            } else {
                "Buy Chestnut Reins from Nesta or help Lark in Briarwood."
            };
            ui.hint(r, name, text, GOLD);
            return Face {
                dark: !p.horse || p.combat > 0.,
                active: p.mounted,
                ..Default::default()
            };
        }
        if slot == HEARTH {
            ui.icon("items", 31, r, RIM);
            let seconds = match p.gear.get("charm").map(String::as_str) {
                Some("hour") => 30.,
                Some("mariner") => 45.,
                _ => 90.,
            };
            let inn = rules.npc(&p.lodging).filter(|n| n.mirror);
            let name = inn.map_or("Bellhaven", |n| n.role.as_str());
            ui.hint(
                r,
                "Hearthstone",
                format!("Return to {name} outside combat. {seconds}s recovery.\n\nAsk an innkeeper to set your home. Right-click to mark it on the map."),
                GOLD,
            );
            return Face {
                left: p.home,
                total: seconds,
                dark: p.combat > 0.,
                ..Default::default()
            };
        }
        if let Some(id) = p.bound_spell(rules, slot) {
            let path = p.path(rules);
            let a = &path.spells[id];
            let own = p.lesson(a);
            ui.spell(a, r);
            let foot = match (a.demand(), clear) {
                (Some(demand), _) => demand,
                (_, true) => "Drag to move  ·  Right-click to clear",
                _ => "The bars are locked. Unlock them in the settings.",
            };
            ui.spell_tip(r, a, path, Some((&own, p.max_mana)), foot);
            let left = p.recovery(a);
            let stance = |id: &str| {
                let buff = &rules.buffs[id];
                p.buffs.contains_key(id) && (buff["hold"] == true || buff["coat"] == true)
            };
            let back = a.key == "afterimage" && p.anchor.is_some();
            let mut face = Face {
                active: id == p.basic(rules) && g.view.auto
                    || g.view.aiming == Some(id)
                    || back
                    || stance(&a.key)
                    || a.key == "bearform" && stance("bear")
                    || a.key == "stagform" && stance("stag"),
                broke: !p.affords(rules, a),
                dark: p.silenced(a) || p.refusal(rules, a).is_some(),
                lit: left <= 0. && p.lit(rules, a),
                ..Default::default()
            };
            if a.aim == "enemy" {
                match g.selected().filter(|_| g.has_enemy()) {
                    None => ui.flat(r, Color::from_black_alpha(43)),
                    Some(foe) => {
                        face.far = foe.pos.distance(g.driver.pos) > p.reach(a) + 1.2;
                        if a.below > 0. && !p.offer(id).is_some_and(|o| o.4) {
                            let low = foe.hp <= foe.max_hp * own.8 / 100.;
                            face.dark |= !low;
                            face.lit |= low && left <= 0.;
                        }
                    }
                }
            }
            (face.left, face.total) = if left > p.gcd {
                (left, own.cd())
            } else if a.reflex {
                (0., 1.)
            } else {
                (p.gcd, g.gcd_span)
            };
            face.number = if back {
                "Back".to_owned()
            } else if own.charges() > 1 {
                p.stock(a).to_string()
            } else {
                String::new()
            };
            return face;
        }
        if let Some(item) = p.binding(slot).strip_prefix("i:").and_then(|id| rules.items.get(id)) {
            ui.item(item, r);
            self.item_tip(ui, r, item);
            let count = p.count(&p.binding(slot)[2..]);
            let (left, total) = if item.food {
                (p.food, 5.)
            } else if item.heal > 0. || item.focus > 0 {
                (p.tonic, 14.)
            } else {
                (0., 1.)
            };
            return Face {
                left,
                total,
                dark: count == 0 || p.level < item.level || item.c.is_some_and(|c| c != p.c),
                number: count.to_string(),
                ..Default::default()
            };
        }
        ui.socket(r);
        ui.hint(
            r,
            "Empty key",
            "Drag an ability from the spellbook (P) or a usable item from your bag (B).",
            PALE,
        );
        Face::default()
    }
    pub fn actions(&mut self, ui: &mut Ink, g: &mut Game) {
        let (x, y) = (ui.screen.center().x, ui.screen.bottom());
        let bars = self.bars(ui, g);
        let bar = bars.main;
        ui.tray(bar);
        // Two kingfishers watch the keys, where the menu leaves them a perch.
        let tall = 96.;
        if bar.right() + tall < ui.screen.right() - 18. - EMBLEMS.x {
            ui.guardian(pt(bar.left() + 5., bar.bottom() + 6.), tall, false);
            ui.guardian(pt(bar.right() - 5., bar.bottom() + 6.), tall, true);
        }
        if let Some(side) = bars.side {
            ui.block(side);
            ui.slate(side, false);
        }
        let mut action = None;
        let mut clear = None;
        let line = bars.key(REINS).left() - 8.;
        ui.line(
            pt(line, bar.top() + 9.),
            pt(line, bar.bottom() - 9.),
            1.3,
            BRASS,
        );
        ui.gem(pt(line, bar.center().y), 4., RIM);
        let free = !g.options.lock_bars;
        for slot in bars.slots().chain([REINS, HEARTH]) {
            let r = bars.key(slot);
            let own = slot < REINS;
            let response = ui.sense(r, own && free);
            let face = self.face(ui, g, slot, r, free);
            let filled = !g.snapshot.me.binding(slot).is_empty();
            if face.dark {
                ui.flat(r, Color::from_black_alpha(156))
            } else if face.broke {
                ui.flat(r, alpha(rgb(0x0c1530), 150))
            }
            timer(ui, r, face.left - g.elapsed, face.total);
            if face.lit && !face.dark && !face.broke {
                beckon(ui, r, g.time, GOLD)
            }
            let id = g.snapshot.me.bound_spell(ui.rules, slot);
            if id.is_some() && g.queued_spell() == id {
                ui.border(r.expand(1.), 2.5, rgb(0x87e3ff));
                ui.gem(r.center_top() + v(0., 2.), 5., WHITE);
            } else if face.active || response.hovered() {
                ui.border(r.expand(1.), 2., if face.active { GREEN } else { GOLD })
            }
            if response.is_pointer_button_down_on() {
                ui.flat(r, alpha(GOLD, 47))
            }
            if let Some((key, shift)) = caption(slot) {
                let tone = if face.far {
                    RED
                } else if filled || !own {
                    WHITE
                } else {
                    MUTED
                };
                let corner = r.right_top() + v(-3.5, 8.5);
                let text = ui.edged(corner, RIGHT, key, serif(12.), tone);
                if shift {
                    raised(ui, text.left_center() - v(5., 0.), tone)
                }
            } else if face.far {
                ui.border(r.shrink(1.), 1.6, RED);
            }
            if !face.number.is_empty() {
                ui.edged(r.max - v(3.5, 8.5), RIGHT, face.number, serif(13.), WHITE);
            }
            if own && filled && free {
                if response.drag_started_by(PointerButton::Primary) {
                    let key = g.snapshot.me.binding(slot);
                    self.drag_binding = Some(Drag::key(slot, key))
                }
                if response.secondary_clicked() && g.view.aiming.is_none() {
                    clear = Some(slot)
                }
            }
            if slot == HEARTH && response.secondary_clicked() && g.view.aiming.is_none() {
                let inn = ui.rules.npc(&g.snapshot.me.lodging).filter(|n| n.mirror);
                let haven = || ui.rules.waystones.iter().find(|w| w.kind == "haven");
                g.view.pin = inn.or_else(haven).map(|n| n.pos());
            }
            if response.clicked() {
                action = Some(slot)
            }
        }
        if let Some(i) = clear {
            g.send(json!({"t":"bind","slot":i,"action":""}))
        }
        let p = &g.snapshot.me;
        let max = ui.rules.xp[p.level as usize];
        let label = if p.level < ui.rules.cap {
            format!("Level {}  ·  {} / {} XP", p.level, p.xp, max)
        } else {
            format!("Level {}  ·  Maximum", p.level)
        };
        let xp = center(x, y - 11.5, bar.width() - 8., 8.);
        meter(
            ui,
            xp,
            if p.level == ui.rules.cap { max } else { p.xp } as f32,
            max as f32,
            rgb(0xb170ec),
            rgb(0x581b94),
            "",
        );
        for i in 1..10 {
            let x = xp.left() + xp.width() * i as f32 * 0.1;
            ui.flat(box_at(x - 0.5, xp.top(), 1., xp.height()), Color::from_black_alpha(130));
        }
        ui.border(xp.expand(1.6), 1., BRASS);
        let over = xp.expand2(v(0., 5.));
        if ui.under(over) {
            ui.edged(xp.center() - v(0., 1.), CENTER, &label, body(13.), WHITE);
            ui.hint(over, "Experience", label, rgb(0xd9b2ff));
        }
        self.power(ui, g, bars.deck());
        if let Some(i) = action {
            g.hotkey(ui.rules, i);
            if g.view.aiming.is_some() && self.covers() {
                self.open(g, Panel::None)
            }
        }
        self.emblems(ui, g);
    }
    /// Every window has an emblem in the corner of the screen.
    fn emblems(&mut self, ui: &mut Ink, g: &mut Game) {
        let menu = Rect::from_min_size(ui.screen.max - v(18., 20.) - EMBLEMS, EMBLEMS);
        ui.block(menu);
        ui.slate(menu, false);
        let points = g.snapshot.me.available_points(ui.rules);
        for (i, (panel, sign, name, key)) in MENU.into_iter().enumerate() {
            let at = v((i % 6) as f32, (i / 6) as f32) * PITCH;
            let r = Rect::from_min_size(menu.min + v(7., 7.) + at, Vec2::splat(PITCH - 3.));
            let response = ui.sense(r, false);
            let talents = sign == Sign::Tree;
            let open = match panel {
                Panel::Bags => self.bag,
                Panel::None => false,
                Panel::Book => self.panel == panel && (self.page == 1) == talents,
                _ => self.panel == panel,
            };
            let lit = open || response.hovered();
            let c = if lit { Color::WHITE } else { rgb(0xc4bfb6) };
            ui.p().rect_filled(r.expand(0.5), 4., SHADE);
            ui.sign(sign, r.shrink(1.), c);
            let edge = if open { GOLD } else if lit { RIM } else { BRASS };
            ui.border(r, 1.4, edge);
            if talents && points > 0 {
                let at = r.right_top() + v(-6., 6.);
                ui.badge(at, 8.5, Color::WHITE);
                ui.title(at, CENTER, points.to_string(), 10.5, PALE);
            }
            let note = match (panel, talents) {
                (Panel::None, _) => format!("Shortcut   {key}\nSee the world without bars and windows. Escape brings them back."),
                (_, true) if points > 0 => format!("Shortcut   {key}\n{points} unspent points"),
                _ => format!("Shortcut   {key}"),
            };
            ui.hint(r, name, note, GOLD);
            if response.clicked() {
                match panel {
                    Panel::None => self.hidden = true,
                    Panel::Book if open => self.open(g, Panel::None),
                    Panel::Book => {
                        if self.panel != Panel::Book {
                            self.open(g, Panel::Book);
                        }
                        self.page = usize::from(talents);
                    }
                    _ => self.toggle(g, panel),
                }
            }
        }
    }
}
