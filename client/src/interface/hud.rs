use super::{controller::Panel, skin::*, units::meter};
use crate::{
    content::Rules,
    game::{
        Game,
        actors::{Actor, Role},
        perils::Alarm,
    },
    render::camera::Camera,
    terrain::Terrain,
};
use serde_json::json;

#[derive(Default)]
pub struct Hud {
    pub panel: Panel,
    pub hidden: bool,
    pub photograph: bool,
    pub(super) guide: super::guide::Guide,
    pub editing: bool,
    pub hovered_interaction: Option<String>,
    pub unit_menu: Option<(String, Pos2)>,
    pub inspect: String,
    pub dossier_seen: bool,
    pub drag_binding: Option<super::bindings::Drag>,
    pub refund: bool,
    /// The choice whose two answers are on the table.
    pub fork: Option<usize>,
    pub info: String,
    pub last_order: (String, usize),
    pub last_craft: (String, String, usize),
    pub npc: String,
    /// The lessons we knew when we walked up to a trainer.
    pub before: Vec<usize>,
    pub item: String,
    pub selected_slot: String,
    pub preview: String,
    /// The bag floats next to whatever else is open.
    pub bag: bool,
    /// A merchant opened it and closes it again.
    pub lent: bool,
    pub bag_tab: usize,
    pub bag_row: usize,
    /// The item under the pointer in the bag.
    pub eyeing: String,
    pub reflection: Option<crate::content::Appearance>,
    pub turn: f32,
    pub page: usize,
    pub offset: usize,
    pub sell: bool,
    pub auto_run: bool,
    pub walking: bool,
    pub drag_world: bool,
    pub orbit_moved: bool,
    /// How long the right button has steered the character.
    pub right_held: f32,
    pub chatting: bool,
    pub focus_chat: bool,
    pub chat: String,
    /// The chosen suggestion and the line it was made for.
    pub pick: (usize, String),
    pub channel: usize,
    pub chat_offset: usize,
    pub chat_expanded: bool,
    pub zoom: f32,
    pub town_map: bool,
    pub town_tab: usize,
    pub map_center: glam::Vec2,
    pub(super) trail: crate::terrain::trails::Trail,
}
impl Hud {
    pub fn show(
        &mut self,
        ui: &mut Ink,
        g: &mut Game,
        r: &Rules,
        t: &Terrain,
        cam: Camera,
        quit: &mut bool,
    ) {
        self.key_controls(ui, g, r);
        if self.hidden {
            // Menus, chat, targeting and recovery always remain usable.
            if !g.online
                || !g.snapshot.me.alive()
                || self.panel != Panel::None
                || self.bag
                || self.chatting
                || self.editing
                || g.view.aiming.is_some()
            {
                self.hidden = false;
            } else {
                self.hovered_interaction = None;
                ui.ui.ctx().set_cursor_icon(egui::CursorIcon::None);
                self.pointer(ui, g, None);
                return;
            }
        }
        if !self.covers() || self.panel == Panel::Map {
            self.update_trail(g, r, t);
        }
        let hover = self.world_labels(ui, g, t, cam);
        if g.options.show_fps {
            ui.label(
                pt(ui.screen.right() - 274., 34.),
                RIGHT,
                format!("{:.0} fps", g.fps),
                16.,
                PALE,
            );
        }
        if !self.covers() {
            self.frames(ui, g);
            if self.editing && g.online && g.snapshot.me.alive() {
                self.frame_editor(ui, g);
                return;
            }
            self.mini(ui, g, t);
            self.objectives(ui, g);
            self.chat_bar(ui, g);
        }
        if !matches!(self.panel, Panel::Map | Panel::Menu) {
            self.actions(ui, g)
        }
        let x = ui.screen.center().x;
        // Everything in the middle stands on top of the bars.
        let y = self.crown(ui, g);
        let mut boss = false;
        if !self.covers() {
            self.danger(ui, g, t);
            boss = self.warden(ui, g);
            if let Some(id) = g.view.aiming {
                let spell = &g.snapshot.me.path(r).spells[id];
                let reach = g.snapshot.me.reach(spell);
                let banner = center(x, y - 98., 529., 52.);
                ui.p().rect_filled(banner, 4., alpha(SHADE, 213));
                ui.border(banner, 1., RIM);
                ui.title(
                    banner.center() - v(0., 10.),
                    CENTER,
                    format!("{}  ·  {} m range", spell.name, reach),
                    16.,
                    GOLD,
                );
                ui.label(
                    banner.center() + v(0., 11.),
                    CENTER,
                    "Left-click to place   ·   Right-click or Esc to cancel",
                    15.,
                    WHITE,
                );
            } else if g.snapshot.me.gather.is_some() {
                self.work_meter(ui, g, center(x, y - 100., 406., 62.));
            } else if let Some(a) = self.interaction(g).filter(|_| self.panel == Panel::None) {
                let text = if a.lootable {
                    format!("[F]   Loot {}", a.name)
                } else {
                    format!("[F]   {}", a.name)
                };
                let r = center(
                    x,
                    y - 92.,
                    276_f32.max(text.chars().count() as f32 * 9.5 + 32.),
                    39.,
                );
                ui.p().rect_filled(r, 4., alpha(SHADE, 211));
                ui.border(r, 1., RIM);
                ui.title(r.center(), CENTER, text, 16., GOLD);
                if ui.sense(r, false).clicked() {
                    self.interact(g, None)
                }
            }
            let still = g.view.aiming.is_none() && g.snapshot.me.casting.is_none();
            if (self.auto_run || self.walking || g.view.auto) && still {
                ui.label(
                    pt(x, y - 46.),
                    CENTER,
                    if self.auto_run && self.walking {
                        "Auto-walk [`]   ·   Run [V]"
                    } else if self.auto_run {
                        "Auto-run [`]"
                    } else if g.view.auto {
                        "Attacking [T]"
                    } else {
                        "Walking   ·   Run [V]"
                    },
                    15.,
                    GOLD,
                );
            }
        }
        if self.panel != Panel::None {
            if self.covers() {
                ui.tip = None;
            }
            self.panels(ui, g, quit);
        }
        if !matches!(self.panel, Panel::Map | Panel::Menu) {
            self.satchel(ui, g);
        }
        if self.editing {
            self.frame_editor(ui, g)
        }
        if !self.covers() && self.unit_menu.is_some() {
            ui.ui.interact(
                ui.screen,
                egui::Id::new("contact-overlay"),
                egui::Sense::click_and_drag(),
            );
            self.contact_menu(ui, g);
        }
        if let Some((id, name, _)) = g.invitation.clone() {
            let r = center(x, 147., 370., 111.);
            ui.panel(r);
            ui.title(
                r.center_top() + v(0., 31.),
                CENTER,
                format!("{name} invites you to a party"),
                16.,
                GOLD,
            );
            for (i, key) in ["join", "decline"].into_iter().enumerate() {
                if ui.button(
                    box_at(r.left() + 23. + 165. * i as f32, r.top() + 54., 158., 38.),
                    if i == 0 { "Accept" } else { "Decline" },
                    i == 0,
                    true,
                ) {
                    g.send(json!({"t":key,"id":id}));
                    g.invitation = None
                }
            }
        }
        if let Some((kind, s, _)) = &g.toast {
            // A word from a game master is larger and may need a few lines.
            let loud = kind == "announce";
            let c = if kind == "error" { RED } else { GOLD };
            let font = serif(match kind.as_str() {
                "announce" => 21.,
                "warden" => 19.,
                _ => 16.,
            });
            let galley = ui.p().layout(s.clone(), font, c, 760.);
            let size = galley.size() + v(50., if loud { 34. } else { 16. });
            let r = Rect::from_min_size(
                pt(x - size.x.max(216.) * 0.5, if boss { 114. } else { 89. }),
                size.max(v(216., 36.)),
            );
            ui.p()
                .rect_filled(r, 5., alpha(SHADE, if loud { 235 } else { 174 }));
            if loud {
                ui.border(r, 1.4, GOLD);
            }
            ui.p().galley(r.center() - galley.size() * 0.5, galley, c);
        }
        if !g.snapshot.me.alive() {
            self.editing = false;
            let cooldown = g.snapshot.me.dead;
            ui.flat(ui.screen, alpha(rgb(0x261349), 117));
            let r = Rect::from_center_size(ui.screen.center(), v(456., 158.));
            ui.panel(r);
            ui.title(
                r.center() - v(0., 31.),
                CENTER,
                "Your bell falls silent",
                25.,
                PALE,
            );
            let label = if cooldown > 0. {
                format!("Revive in {:.0}s", cooldown.ceil())
            } else {
                let name = ui
                    .rules
                    .npc(&g.snapshot.me.lodging)
                    .and_then(|n| ui.rules.waystones.iter().find(|s| s.kind == n.town))
                    .map_or("Bellhaven", |site| site.name.as_str());
                format!("Return to {name}")
            };
            if ui.button(
                Rect::from_center_size(r.center() + v(0., 27.), v(253., 44.)),
                &label,
                true,
                cooldown <= 0.,
            ) {
                g.send(json!({"t":"revive"}))
            }
        }
        if !g.online {
            let r = Rect::from_center_size(ui.screen.center(), v(467., 151.));
            ui.panel(r);
            ui.title(
                r.center() - v(0., 29.),
                CENTER,
                "Reconnecting to Bellhaven…",
                20.,
                GOLD,
            );
            if ui.button(
                center(r.center().x, r.center().y + 29., 161., 39.),
                "Sign out",
                false,
                true,
            ) {
                g.logout()
            }
        }
        self.drop_binding(ui, g);
        self.aim_ground(ui, g, t, cam);
        if !matches!(self.panel, Panel::Map | Panel::Menu) {
            self.pickup_icons(ui, g);
        }
        self.hovered_interaction = hover
            .as_ref()
            .filter(|_| !ui.busy && !self.drag_world && !self.covers())
            .cloned();
        self.contextual_pointer(ui, g, hover.as_deref());
        self.pointer(ui, g, hover)
    }
    /// Large books and charts take over the screen. Every other window
    /// leaves the world and the frames around it in view.
    pub fn covers(&self) -> bool {
        matches!(
            self.panel,
            Panel::Map | Panel::Menu | Panel::Book | Panel::Guide
        )
    }
    pub fn close_button(&mut self, ui: &mut Ink, g: &mut Game, r: Rect) -> bool {
        if ui.button(
            box_at(r.right() - 51., r.top() + 16., 34., 32.),
            "×",
            false,
            true,
        ) {
            self.open(g, Panel::None);
            true
        } else {
            false
        }
    }
    fn panels(&mut self, ui: &mut Ink, g: &mut Game, quit: &mut bool) {
        if self.panel == Panel::Map {
            self.map(ui, g);
            return;
        }
        if matches!(self.panel, Panel::Hero | Panel::Shop | Panel::Vault) {
            if self.panel != Panel::Hero {
                self.goods(ui, g);
            }
            if self.panel == Panel::Hero || self.panel != Panel::None && !self.preview.is_empty() {
                self.sheet(ui, g);
            }
            return;
        }
        if self.panel == Panel::Dossier {
            self.dossier(ui, g);
            return;
        }
        if self.panel == Panel::Inspect {
            self.inspection(ui, g);
            return;
        }
        if self.panel == Panel::Talk {
            self.conversation(ui, g);
            return;
        }
        if self.panel == Panel::Journal {
            self.journal(ui, g);
            return;
        }
        let (w, h) = match self.panel {
            Panel::Paths => (626., 652.),
            Panel::Book => (1180., 712.),
            Panel::Social => (759., 607.),
            Panel::Trades => (825., 626.),
            Panel::Guild => (900., 626.),
            Panel::Guide => (1160., 682.),
            Panel::Mirror => (786., 624.),
            Panel::Menu => (856., 729.),
            _ => (536., 563.),
        };
        let base = if self.covers() {
            // The spellbook stays clear of the keys its spells are dragged to.
            let lift = if self.panel == Panel::Book { 43. } else { 0. };
            Rect::from_center_size(ui.screen.center() - v(0., lift), v(w, h))
        } else {
            super::layout::side(ui.screen, w, h)
        };
        let r = super::layout::window(ui, &mut g.options, self.panel, base);
        ui.panel(r);
        ui.title(r.min + v(27., 33.), LEFT, self.panel.title(), 24., GOLD);
        ui.rule(r.left() + 15., r.top() + 65., r.width() - 30.);
        if self.close_button(ui, g, r) {
            return;
        }
        match self.panel {
            Panel::Book => self.book(ui, g, r),
            Panel::Social => self.social(ui, g, r),
            Panel::Trades => self.trades(ui, g, r),
            Panel::Guild => self.guild(ui, g, r),
            Panel::Guide => self.item_guide(ui, g, r),
            Panel::Mirror => self.mirror(ui, g, r),
            Panel::Paths => self.paths(ui, g, r),
            Panel::Menu => self.settings(ui, g, r, quit),
            _ => {}
        }
    }
}

impl Hud {
    fn danger(&self, ui: &Ink, g: &Game, t: &Terrain) {
        if !g.snapshot.me.alive() {
            return;
        }
        let at = g.driver.pos;
        let lift = g.driver.visible_lift(t);
        let cast = g
            .snapshot
            .foes
            .values()
            .filter_map(|a| a.cast.as_ref())
            .filter(|c| !(c.jumpable && g.driver.clears_low_attack((c.left - g.elapsed).max(0.))))
            .filter(|c| c.threatened(at, |origin| t.sight(at, lift, origin)))
            .min_by(|a, b| a.left.total_cmp(&b.left))
            .map(|cast| {
                let left = (cast.left - g.elapsed).max(0.);
                let dodge = if cast.fan.is_some() {
                    "Get behind"
                } else if cast.axis.is_some() {
                    "Sidestep"
                } else if cast.inner > 0. {
                    "In or out"
                } else {
                    "Move out"
                };
                let jump = cast.jumpable && left < 0.56 && g.driver.air == 0. && left > 0.1;
                Alarm {
                    title: &cast.title,
                    advice: if jump { "Jump now" } else { dodge },
                    left,
                    share: cast.progress(g.elapsed),
                    fine: false,
                }
            });
        let alarm = [cast, g.peril()]
            .into_iter()
            .flatten()
            .min_by(|a, b| a.fine.cmp(&b.fine).then(a.left.total_cmp(&b.left)));
        let Some(alarm) = alarm else { return };
        let y = ui.screen.bottom()
            - if g.view.aiming.is_some()
                || g.snapshot.me.gather.is_some()
                || self.interaction(g).is_some()
            {
                232.
            } else {
                175.
            };
        let rect = center(ui.screen.center().x, y, 392., 28.);
        let mut label = format!("{}   ·   {}", alarm.title, alarm.advice);
        if alarm.left > 0. {
            label += &format!("   ·   {:.1}s", alarm.left);
        }
        let (top, low) = if alarm.fine {
            (rgb(0x3f9a4a), rgb(0x1c5a38))
        } else {
            (rgb(0xd35825), rgb(0x891624))
        };
        let full = if alarm.left > 0. { alarm.share } else { 1. };
        meter(ui, rect, full, 1., top, low, &label);
        let edge = if alarm.fine {
            GREEN
        } else if alarm.left < 0.56 {
            GOLD
        } else {
            RED
        };
        ui.border(rect.expand(2.), 1.2, edge);
    }
    /// The warden who is awake, in full view for the whole party.
    fn warden(&self, ui: &Ink, g: &Game) -> bool {
        let Some(below) = &g.snapshot.me.delve else {
            return false;
        };
        let awake = |a: &&Actor| {
            a.look.as_ref().is_some_and(|l| l.kind == below.engaged) && a.role == Role::Foe
        };
        let Some(a) = g.actors.all.values().find(awake) else {
            return false;
        };
        let bar = center(ui.screen.center().x, 62., 352., 22.);
        ui.p()
            .rect_filled(bar.expand2(v(14., 24.)), 5., alpha(SHADE, 150));
        let name = pt(bar.center().x, bar.top() - 13.);
        ui.title(name, CENTER, &a.name, 18., GOLD);
        let safe = g.snapshot.foes.get(&a.id).is_some_and(|f| f.immune);
        let (top, low) = if safe {
            (rgb(0x4f86b8), rgb(0x23405f))
        } else {
            (rgb(0xc93a2c), rgb(0x6d1118))
        };
        let part = (a.hp / a.max_hp.max(1.) * 100.).ceil();
        let label = if safe {
            format!("{part:.0}%   ·   Nothing can harm it")
        } else {
            format!("{part:.0}%")
        };
        meter(ui, bar, a.hp, a.max_hp, top, low, &label);
        ui.border(bar.expand(2.), 1.4, BRASS);
        let cast = g.snapshot.foes.get(&a.id).and_then(|f| f.cast.as_ref());
        if let Some(cast) = cast {
            let row = center(bar.center().x, bar.bottom() + 13., 240., 17.);
            let share = cast.progress(g.elapsed);
            let (top, low) = (rgb(0xe08029), rgb(0x971d12));
            meter(ui, row, share, 1., top, low, &cast.title);
            ui.border(row.expand(1.), 1., RIM);
        }
        true
    }
}
