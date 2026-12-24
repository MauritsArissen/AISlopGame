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
    /// The size of the interface under the hand that is choosing one, and the
    /// largest that this display has room for.
    pub sizing: Option<u32>,
    /// The region the hero stands in with its level, and since when.
    pub place: Option<(String, String)>,
    pub arrived: f32,
    /// How far a sheet of paper is turned.
    pub leafing: f32,
    pub largest: u32,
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
            let at = pt(ui.screen.right() - 262., 20.);
            ui.edged(at, RIGHT, format!("{:.0} fps", g.fps), body(13.), PALE);
        }
        if !self.covers() {
            self.frames(ui, g);
            if self.editing && g.online && g.snapshot.me.alive() {
                self.frame_editor(ui, g);
                return;
            }
            self.mini(ui, g, t);
            let bars = self.bars(ui, g);
            self.tracker(ui, g, &bars);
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
                let banner = center(x, y - 156., 440., 46.);
                ui.slate(banner, false);
                ui.title(
                    banner.center() - v(0., 10.),
                    CENTER,
                    format!("{}  ·  {} m range", spell.name, reach),
                    15.,
                    GOLD,
                );
                ui.label(
                    banner.center() + v(0., 10.),
                    CENTER,
                    "Left-click to place   ·   Right-click or Esc to cancel",
                    13.5,
                    WHITE,
                );
            } else if g.snapshot.me.gather.is_some() {
                self.work_meter(ui, g, center(x, y - 158., 380., 62.));
            } else if let Some(a) = self.interaction(g).filter(|_| self.panel == Panel::None) {
                let text = if a.lootable {
                    format!("[F]   Loot {}", a.name)
                } else {
                    format!("[F]   {}", a.name)
                };
                // It stands between the frames and keeps off their buffs.
                let size = ui.fit(&text, 15., 236.);
                let wide = (ui.width(&text, serif(size)) + 56.).clamp(190., 296.);
                let r = center(x, y - 104., wide, 36.);
                ui.plaque(r);
                ui.title(r.center(), CENTER, text, size, GOLD);
                if ui.sense(r, false).clicked() {
                    self.interact(g, None)
                }
            }
            let still = g.view.aiming.is_none() && g.snapshot.me.casting.is_none();
            if (self.auto_run || self.walking || g.view.auto) && still {
                let gauge = g.snapshot.me.path(r).resource.is_some();
                ui.edged(
                    pt(x, y - if gauge { 50. } else { 14. }),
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
                    body(13.5),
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
            let r = center(x, 160., 400., 112.);
            ui.panel(r);
            let look = g.snapshot.users.values().find(|u| u.name == name);
            if let Some(look) = look.map(|u| u.look()) {
                ui.portrait(&look, r.min + v(50., 40.), 24., GOLD);
            }
            let left = r.left() + 90.;
            let size = ui.fit(&name, 18., 280.);
            ui.title(pt(left, r.top() + 29.), LEFT, &name, size, GOLD);
            let text = "asks you to join their party.";
            ui.label(pt(left, r.top() + 50.), LEFT, text, 14.5, PALE);
            for (i, key) in ["join", "decline"].into_iter().enumerate() {
                let button = box_at(r.left() + 22. + 180. * i as f32, r.top() + 66., 174., 34.);
                let label = if i == 0 { "Accept" } else { "Decline" };
                if ui.button(button, label, i == 0, true) {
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
            let widest = (ui.screen.width() - 640.).clamp(420., 760.);
            let galley = ui.p().layout(s.clone(), font, c, widest);
            let size = galley.size() + v(90., if loud { 36. } else { 16. });
            let top = if boss { 114. } else { 86. };
            let r = Rect::from_min_size(pt(x - size.x * 0.5, top), size);
            if loud {
                ui.panel(r);
            } else {
                ui.haze(r.expand2(v(20., 8.)), 40., 190);
            }
            ui.p().galley(r.center() - galley.size() * 0.5, galley, c);
        }
        self.arrival(ui, g, boss);
        if !g.snapshot.me.alive() {
            self.editing = false;
            let cooldown = g.snapshot.me.dead;
            ui.flat(ui.screen, alpha(rgb(0x261349), 117));
            let r = Rect::from_center_size(ui.screen.center() - v(0., 60.), v(420., 164.));
            ui.panel(r);
            ui.title(r.center() - v(0., 44.), CENTER, "Your bell falls silent", 24., PALE);
            let note = "Somebody may still call you back, or you return on your own.";
            ui.label(r.center() - v(0., 12.), CENTER, note, 14., MUTED);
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
                Rect::from_center_size(r.center() + v(0., 36.), v(250., 42.)),
                &label,
                true,
                cooldown <= 0.,
            ) {
                g.send(json!({"t":"revive"}))
            }
        }
        if !g.online {
            let r = Rect::from_center_size(ui.screen.center(), v(420., 150.));
            ui.panel(r);
            let at = r.center() - v(0., 36.);
            ui.sign(super::window::Sign::Hourglass, center(r.left() + 46., at.y + 14., 48., 48.), Color::WHITE);
            ui.title(at, CENTER, "The realm has gone quiet", 20., GOLD);
            let note = "Trying to reach Bellhaven again…";
            ui.label(at + v(0., 28.), CENTER, note, 14.5, PALE);
            if ui.button(
                center(r.center().x, r.center().y + 36., 160., 36.),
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
        if self.panel == Panel::Menu {
            self.settings(ui, g, quit);
            return;
        }
        if self.panel == Panel::Book {
            self.book(ui, g);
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
        match self.panel {
            Panel::Journal => self.journal(ui, g),
            Panel::Trades => self.trades(ui, g),
            Panel::Guild => self.guild(ui, g),
            Panel::Guide => self.item_guide(ui, g),
            Panel::Social => self.social(ui, g),
            Panel::Mirror => self.mirror(ui, g),
            Panel::Paths => self.paths(ui, g),
            _ => {}
        }
    }
    /// The name of a region the hero walks into, for a few breaths.
    fn arrival(&mut self, ui: &Ink, g: &Game, boss: bool) {
        const STAY: f32 = 4.2;
        let age = g.time - self.arrived;
        if !(0. ..STAY).contains(&age) || boss || g.toast.is_some() || self.covers() {
            return;
        }
        let Some((name, note)) = &self.place else {
            return;
        };
        let k = (age / 0.5).min((STAY - age) / 0.9).clamp(0., 1.);
        let fade = |c: Color| c.gamma_multiply(k);
        let pic = &ui.art.kit.banner;
        let wide = (ui.width(name, serif(27.)) + 210.).max(440.);
        let at = pt(ui.screen.center().x, 116.);
        let shape = pic.size_vec2();
        let r = Rect::from_center_size(at, v(wide, 460. * shape.y / shape.x));
        ui.sides(pic, r, 0.12, fade(Color::WHITE));
        let line = pt(at.x, r.top() + r.height() * 0.68);
        ui.print(line, CENTER, name, serif(27.), fade(GOLD));
        ui.print(pt(at.x, r.bottom() + 11.), CENTER, note, body(14.5), fade(PALE));
    }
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
        let rect = center(ui.screen.center().x, ui.screen.bottom() - 302., 330., 25.);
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
        let bar = center(ui.screen.center().x, 58., 380., 20.);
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
