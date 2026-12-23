use super::{hud::Hud, skin::*};
use crate::{
    content::Rules,
    game::{
        Game,
        actions::{HEARTH, REINS, SLOTS},
        actors::Role,
        movement::Controls,
    },
};
use egui::{Event, Key, PointerButton};
use serde_json::json;

#[derive(Default, Debug, Clone, Copy, PartialEq, Eq)]
pub enum Panel {
    #[default]
    None,
    Hero,
    Bags,
    Journal,
    Book,
    Trades,
    Guild,
    Guide,
    Social,
    Map,
    Menu,
    Talk,
    Mirror,
    Shop,
    Vault,
    Paths,
    Inspect,
    Dossier,
}
impl Panel {
    pub fn title(self) -> &'static str {
        match self {
            Self::Inspect => "Inspect equipment",
            Self::Dossier => "Belongings",
            Self::Hero => "Character",
            Self::Bags => "Bags",
            Self::Journal => "Quest journal",
            Self::Book => "Spellbook & talents",
            Self::Trades => "Professions",
            Self::Guild => "Guild orders",
            Self::Guide => "Item guide",
            Self::Social => "Fellow travelers",
            Self::Map => "The Chimevale",
            Self::Menu => "Game menu",
            Self::Talk => "Conversation",
            Self::Mirror => "The inn mirror",
            Self::Shop => "Market",
            Self::Vault => "Bellhaven vault",
            Self::Paths => "Waystones",
            Self::None => "",
        }
    }
    pub fn needs_npc(self) -> bool {
        matches!(self, Self::Talk | Self::Vault | Self::Shop | Self::Mirror)
    }
}
pub const PANELS: [(Panel, Key, &str); 8] = [
    (Panel::Hero, Key::C, "C"),
    (Panel::Bags, Key::B, "B"),
    (Panel::Journal, Key::L, "L"),
    (Panel::Book, Key::P, "P"),
    (Panel::Trades, Key::K, "K"),
    (Panel::Social, Key::O, "O"),
    (Panel::Map, Key::M, "M"),
    (Panel::Menu, Key::Escape, "Esc"),
];
const ACTIONS: [Key; SLOTS] = [
    Key::Num1,
    Key::Num2,
    Key::Num3,
    Key::Num4,
    Key::Num5,
    Key::Num6,
    Key::Num7,
    Key::Num8,
    Key::Num9,
    Key::Num0,
    Key::Minus,
    Key::Equals,
];
impl Hud {
    pub fn toggle(&mut self, g: &mut Game, p: Panel) {
        if p == Panel::Bags {
            return self.show_bag(g, !self.bag);
        }
        self.open(g, if self.panel == p { Panel::None } else { p })
    }
    pub fn open(&mut self, g: &mut Game, p: Panel) {
        if p == Panel::Bags {
            return self.show_bag(g, true);
        }
        if self.panel == Panel::Trades && g.snapshot.me.skills.contains_key(&self.info) {
            self.last_craft = (self.info.clone(), self.item.clone(), self.offset);
        }
        let resume = p == Panel::Trades && self.panel == Panel::None;
        if self.panel == Panel::Guild {
            self.last_order = (self.info.clone(), self.page);
        }
        self.unit_menu = None;
        self.panel = p;
        self.guide.focused = false;
        self.reflection = None;
        self.drag_binding = None;
        self.refund = false;
        self.fork = None;
        if self.covers() {
            g.cancel_cast();
            self.auto_run = false
        }
        // Trading takes a bag. It goes away with the merchant.
        let trading = matches!(p, Panel::Shop | Panel::Vault);
        if trading && !self.bag {
            self.bag = true;
            self.lent = true
        } else if !trading && std::mem::take(&mut self.lent) {
            self.bag = false
        }
        self.item.clear();
        self.preview.clear();
        self.selected_slot.clear();
        self.page = 0;
        self.offset = 0;
        self.info.clear();
        self.before.clone_from(&g.snapshot.me.learned);
        if resume {
            (self.info, self.item, self.offset) = self.last_craft.clone();
        }
        if p == Panel::Guild {
            (self.info, self.page) = self.last_order.clone();
        }
        self.chatting = false;
        self.focus_chat = false;
        self.sell = false;
        self.turn = -0.16;
        if p == Panel::Map {
            self.town_map = g.driver.pos.length_squared() <= 75. * 75.;
            self.map_center = glam::Vec2::ZERO;
            self.zoom = 1.
        }
        if p == Panel::Journal {
            self.info = g.view.focus.clone()
        }
        g.sound.push(
            match p {
                Panel::None => "close",
                Panel::Hero | Panel::Vault => "bag",
                Panel::Shop => "shop",
                _ => "open",
            }
            .into(),
        );
    }
    pub(super) fn interaction<'a>(&self, g: &'a Game) -> Option<&'a crate::game::actors::Actor> {
        self.hovered_interaction
            .as_ref()
            .and_then(|id| g.actors.all.get(id))
            .filter(|a| {
                a.reachable
                    && a.can_interact(g.snapshot.me.combat > 0.)
                    && a.pos.distance(g.driver.pos) <= 4.75
            })
            .or_else(|| g.near())
    }
    pub fn interact(&mut self, g: &mut Game, id: Option<String>) {
        let Some(a) = id
            .as_ref()
            .map_or_else(|| self.interaction(g), |i| g.actors.all.get(i))
        else {
            g.notify("error", "Move closer to a person or resource.");
            return;
        };
        if a.pos.distance(g.driver.pos) > 4.78 {
            g.notify("error", "Move closer.");
            return;
        }
        if !a.reachable && a.can_interact(g.snapshot.me.combat > 0.) {
            g.notify("error", "Line of sight blocked.");
            return;
        }
        let key = a.id.clone();
        match a.role {
            Role::Npc => {
                self.npc = key;
                g.send(json!({"t":"talk","npc":self.npc}));
                g.select(Some(self.npc.clone()));
                self.open(g, Panel::Talk)
            }
            Role::Foe if a.lootable => {
                if let Some(parcel) = g.snapshot.me.loot.get(&key) {
                    g.send(json!({"t":"loot","id":key,"serial":parcel.serial}))
                }
            }
            Role::Landmark => g.send(json!({"t":"visit","id":key})),
            Role::Resource(i) => g.send(json!({"t":"gather","index":i})),
            Role::Waystone => {
                self.npc = key;
                g.send(json!({"t":"discover","id":self.npc}));
                self.open(g, Panel::Paths)
            }
            _ => {}
        }
    }
    pub fn key_controls(&mut self, ui: &mut Ink, g: &mut Game, r: &Rules) {
        if self.editing {
            g.controls = Controls::default();
            self.auto_run = false;
            if ui.ui.input(|i| i.key_pressed(Key::Escape)) {
                self.editing = false;
                g.options.save();
            }
            return;
        }
        if g.dossier.is_some() != (self.panel == Panel::Dossier) {
            // The realm's answer opens the window. Closing it drops the answer.
            if g.dossier.is_some() && self.dossier_seen {
                g.dossier = None;
            } else if g.dossier.is_some() {
                self.offset = 0;
                self.open(g, Panel::Dossier);
            } else {
                self.open(g, Panel::None)
            }
        }
        self.dossier_seen = g.dossier.is_some();
        if self.panel == Panel::Inspect && !g.snapshot.users.contains_key(&self.inspect) {
            self.open(g, Panel::None);
            g.notify("error", "That player is offline.");
        }
        if self.panel == Panel::Paths
            && r.waystones
                .iter()
                .find(|n| n.id == self.npc)
                .is_none_or(|a| a.pos().distance(g.driver.pos) > 4.8)
        {
            self.open(g, Panel::None)
        }
        if self.panel.needs_npc()
            && g.actors
                .all
                .get(&self.npc)
                .is_none_or(|a| !a.reachable || a.pos.distance(g.driver.pos) > 4.8)
        {
            self.open(g, Panel::None)
        }
        if self.panel == Panel::Talk
            && r.quests
                .get(&self.info)
                .is_some_and(|q| g.snapshot.me.done.contains(&q.id))
        {
            self.info.clear();
        }
        let keys = ui.ui.input(|i| {
            i.events
                .iter()
                .filter_map(|e| {
                    if let Event::Key {
                        key,
                        pressed: true,
                        repeat: false,
                        ..
                    } = e
                    {
                        Some(*key)
                    } else {
                        None
                    }
                })
                .collect::<Vec<_>>()
        });
        if !g.online || !g.snapshot.me.alive() {
            g.controls = Controls::default();
            self.auto_run = false;
            return;
        }
        if self.panel == Panel::Guide && self.guide.focused {
            if keys.contains(&Key::Escape) || keys.contains(&Key::Enter) {
                ui.ui.memory_mut(|m| m.stop_text_input());
                self.guide.focused = false;
            }
            g.controls = Controls::default();
            return;
        }
        if self.chatting {
            if keys.contains(&Key::Escape) {
                self.chatting = false;
                self.chat.clear();
                ui.ui.memory_mut(|m| m.stop_text_input())
            }
            g.controls = Controls::default();
            return;
        }
        // Wherever the slash sits on this keyboard, it starts a command.
        if ui.ui.input(|i| {
            i.events
                .iter()
                .any(|e| matches!(e, Event::Text(text) if text == "/"))
        }) {
            if self.covers() {
                self.open(g, Panel::None)
            }
            self.unit_menu = None;
            self.chatting = true;
            self.focus_chat = true;
            self.chat = "/".into();
            g.controls = Controls::default();
            return;
        }
        let held = |k| ui.ui.input(|i| i.key_down(k));
        for k in keys {
            match k {
                Key::Escape if self.hidden => self.hidden = false,
                Key::Escape => {
                    if self.unit_menu.take().is_some() {
                        continue;
                    }
                    if self.drag_binding.take().is_some() {
                        ui.ui.ctx().stop_dragging();
                    } else if g.view.aiming.is_some() || g.queued_spell().is_some() {
                        g.cancel_cast()
                    } else if g.snapshot.me.casting.is_some() {
                        g.stop_cast()
                    } else if self.panel != Panel::None || self.bag {
                        self.bag = false;
                        self.open(g, Panel::None)
                    } else if g.snapshot.me.gather.is_some() {
                        g.send(json!({"t":"stopWork"}))
                    } else if g.view.target.is_some() {
                        g.select(None)
                    } else {
                        self.open(g, Panel::Menu)
                    }
                }
                Key::Enter => {
                    if self.covers() {
                        self.open(g, Panel::None)
                    }
                    self.unit_menu = None;
                    self.chatting = true;
                    self.focus_chat = true;
                }
                Key::Tab => g.tab(ui.ui.input(|i| i.modifiers.shift), ui.rules),
                Key::F if g.snapshot.me.gather.is_some() => g.send(json!({"t":"technique"})),
                Key::F => {
                    if self.panel.needs_npc() || self.panel == Panel::Paths {
                        self.open(g, Panel::None)
                    } else {
                        self.interact(g, None)
                    }
                }
                Key::Space => g.controls.jump = true,
                Key::N => {
                    if self.panel == Panel::Book && self.page == 1 {
                        self.open(g, Panel::None)
                    } else {
                        self.open(g, Panel::Book);
                        self.page = 1
                    }
                }
                Key::P if self.panel == Panel::Book && self.page == 1 => self.page = 0,
                Key::J => self.toggle(g, Panel::Journal),
                Key::U => self.toggle(g, Panel::Guild),
                Key::I => self.toggle(g, Panel::Guide),
                Key::F10 => {
                    self.bag = false;
                    self.open(g, Panel::None);
                    g.cancel_aim();
                    self.hidden = !self.hidden;
                }
                Key::F11 => g.options.fullscreen = !g.options.fullscreen,
                Key::F12 => self.photograph = true,
                Key::T => {
                    if g.has_enemy() {
                        g.view.auto = !g.view.auto
                    } else {
                        g.view.auto = false;
                        g.notify("error", "Select a living enemy first.")
                    }
                }
                Key::Backtick | Key::F13 => self.auto_run = !self.auto_run,
                Key::Z => {
                    let id = &g.snapshot.me.id;
                    if let Some(me) = g.actors.all.get_mut(id) {
                        me.sheathe();
                    }
                }
                Key::V if !ui.ui.input(|i| i.modifiers.command) => self.walking = !self.walking,
                Key::F1 => g.select(Some(g.snapshot.me.id.clone())),
                Key::F2 | Key::F3 | Key::F4 | Key::F5 => {
                    let n = [Key::F2, Key::F3, Key::F4, Key::F5]
                        .iter()
                        .position(|v| *v == k)
                        .unwrap();
                    if let Some(id) = g
                        .snapshot
                        .party
                        .iter()
                        .filter(|v| **v != g.snapshot.me.id)
                        .nth(n)
                    {
                        g.select(Some(id.clone()))
                    }
                }
                _ => {
                    if let Some((panel, _, _)) = PANELS.iter().find(|(_, key, _)| *key == k) {
                        self.toggle(g, *panel)
                    }
                    let slot = match k {
                        Key::R => Some(REINS),
                        Key::H => Some(HEARTH),
                        _ => ACTIONS.iter().position(|key| *key == k).and_then(|key| {
                            // Shift reaches for the row above.
                            let shift = ui.ui.input(|i| i.modifiers.shift);
                            match (shift, g.options.second_bar) {
                                (true, true) => Some(SLOTS + key),
                                (true, false) => None,
                                _ => Some(g.snapshot.me.slot(r, key)),
                            }
                        }),
                    };
                    if let Some(slot) = slot {
                        g.hotkey(r, slot);
                        if g.view.aiming.is_some() && self.covers() {
                            self.open(g, Panel::None)
                        }
                    }
                }
            }
        }
        if self.chatting || self.panel == Panel::Menu {
            g.controls = Controls::default();
            return;
        }
        let (left, right) = ui.ui.input(|i| {
            (
                self.drag_world && i.pointer.button_down(PointerButton::Primary),
                self.drag_world && i.pointer.button_down(PointerButton::Secondary),
            )
        });
        let forward = held(Key::W) || held(Key::ArrowUp) || left && right;
        let backward = held(Key::S) || held(Key::ArrowDown);
        if forward || backward {
            self.auto_run = false
        }
        // A quick right click still opens, loots and attacks. Holding the
        // button hands the character to the mouse.
        self.right_held = if right {
            self.right_held + ui.ui.input(|i| i.stable_dt)
        } else {
            0.
        };
        g.view.held = left || right;
        g.controls.steer = right && (self.orbit_moved || left || self.right_held > 0.16);
        let key = |k| held(k) as u8 as f32;
        g.controls.axis = glam::vec2(
            key(Key::D) - key(Key::A)
                + if g.controls.steer {
                    key(Key::E) - key(Key::Q)
                } else {
                    0.
                },
            if self.auto_run {
                1.
            } else {
                f32::from(forward) - f32::from(backward)
            },
        );
        // The wire already carries an analogue stick vector. Normalize
        // diagonals before scaling so walking north-east isn't faster.
        if self.walking {
            g.controls.axis = g.controls.axis.clamp_length_max(1.) * 0.275;
        }
        // Half a turn every second and a bit, as if looking around.
        g.controls.turn = if g.controls.steer {
            0.
        } else {
            2.8 * (key(Key::Q) + key(Key::ArrowLeft) - key(Key::E) - key(Key::ArrowRight))
                .clamp(-1., 1.)
        };
        let shift = ui.ui.input(|i| i.modifiers.shift);
        g.controls.repeat = ACTIONS
            .iter()
            .position(|k| held(*k))
            .and_then(|key| {
                let row = if shift { SLOTS } else { 0 };
                let slot = g.snapshot.me.slot(r, row + key);
                g.snapshot.me.bound_spell(r, slot)
            })
            .filter(|&id| {
                // Holding a key must never undo or misplace a spell.
                let spell = &g.snapshot.me.path(r).spells[id];
                spell.aim != "ground" && spell.key != "afterimage"
            });
    }
    pub fn orbit(&mut self, g: &mut Game, x: f32, y: f32) {
        if x == 0. && y == 0. {
            return;
        }
        self.orbit_moved = true;
        g.view.yaw = (g.view.yaw - x * 0.0044 * g.options.camera_speed) % std::f32::consts::TAU;
        g.view.pitch = (g.view.pitch + y * 0.0034 * g.options.camera_speed).clamp(-0.19, 1.31);
    }
    pub fn pointer(&mut self, ui: &mut Ink, g: &mut Game, target: Option<String>) {
        let (left, right, down, press, wheel, focus) = ui.ui.input(|i| {
            (
                i.pointer.primary_clicked(),
                i.pointer.secondary_clicked(),
                i.pointer.button_down(PointerButton::Primary)
                    || i.pointer.button_down(PointerButton::Secondary),
                i.pointer.button_pressed(PointerButton::Primary)
                    || i.pointer.button_pressed(PointerButton::Secondary),
                i.raw_scroll_delta.y,
                i.focused,
            )
        });
        if !focus
            || self.panel == Panel::Menu
            || self.editing
            || self.unit_menu.is_some()
            || self.chatting
            || !g.online
            || !g.snapshot.me.alive()
        {
            self.drag_world = false;
            return;
        }
        if g.view.aiming.is_some() {
            self.drag_world = false;
            if right {
                g.cancel_aim()
            } else if !ui.busy && left {
                g.confirm_ground(ui.rules)
            }
            return;
        }
        if press && !ui.busy && !self.drag_world {
            self.drag_world = true;
            self.orbit_moved = false;
        }
        let ignore_click = self.drag_world && self.orbit_moved;
        if !down {
            self.drag_world = false;
        }
        if ui.busy {
            return;
        }
        if wheel != 0. {
            g.view.distance = (g.view.distance - wheel * 0.026).clamp(2.4, 16.)
        }
        if self.hidden || down || ignore_click || (!left && !right) {
            return;
        }
        g.select(target);
        if let Some(a) = g.selected() {
            if right && a.lootable {
                self.interact(g, g.view.target.clone())
            } else if right && a.role == Role::Foe && a.active() {
                g.view.auto = true;
                g.spell(ui.rules, g.snapshot.me.basic(ui.rules), false);
            } else if right && a.role.interactable() {
                self.interact(g, g.view.target.clone())
            } else if right && a.role == Role::Player && a.id != g.snapshot.me.id {
                self.unit_menu = Some((a.id.clone(), ui.pointer.unwrap_or(ui.screen.center())))
            }
        }
    }
}
