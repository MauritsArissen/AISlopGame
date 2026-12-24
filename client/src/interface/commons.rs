use super::{
    controller::Panel,
    hud::Hud,
    layout,
    skin::*,
    window::{Emblem, Sign, inside},
};
use crate::{game::Game, net::VERSION, options::Side};
use serde_json::json;

impl Hud {
    pub fn social(&mut self, ui: &mut Ink, g: &mut Game) {
        const ROW: f32 = 56.;
        let base = layout::side(ui.screen, 640., 580.);
        let sign = Emblem::Sign(Sign::Hands);
        let Some(r) = self.shell(ui, g, Panel::Social, base, "Fellow travelers", sign) else {
            return;
        };
        let room = inside(r);
        let me = &g.snapshot.me;
        let party = &g.snapshot.party;
        let count = g.snapshot.users.len();
        let head = if party.is_empty() {
            format!("{count} online  ·  A party of up to five shares its kills and its loot")
        } else {
            format!("{count} online  ·  {} in your party", party.len())
        };
        ui.label(room.min + v(2., 8.), LEFT, head, 14., MUTED);
        let leave = box_at(room.right() - 118., room.top() - 7., 118., 30.);
        if !party.is_empty() && ui.button(leave, "Leave party", false, true) {
            g.send(json!({"t":"leave"}))
        }
        let mut members = g.snapshot.users.values().collect::<Vec<_>>();
        members.sort_by_key(|u| (!party.contains(&u.id), u.id != me.id, &u.name));
        let list = Rect::from_min_max(room.min + v(0., 30.), room.max - v(0., 40.));
        let shown = ((list.height() + 5.) / ROW) as usize;
        let track = box_at(list.right() - 8., list.top() + 2., 6., shown as f32 * ROW - 9.);
        let all = members.len();
        ui.scroll(list, track, "company", &mut self.offset, shown, all);
        let wide = list.width() - if all > shown { 14. } else { 0. };
        let mut click = None;
        for (i, peer) in members.into_iter().skip(self.offset).take(shown).enumerate() {
            let row = box_at(list.left(), list.top() + i as f32 * ROW, wide, ROW - 5.);
            let at = row.left_center();
            let member = party.contains(&peer.id);
            let lead = party.first();
            let own = peer.id == me.id;
            let mut name = peer.name.clone();
            if lead == Some(&peer.id) {
                name.push_str("  ·  Leader");
            } else if own {
                name.push_str("  ·  You");
            }
            let user = ui.sense(row, false);
            ui.card(row, false, user.hovered());
            ui.portrait(&peer.look(), at + v(30., 0.), 19., RIM);
            let c = if member { AQUA } else { PALE };
            ui.title(at + v(62., -10.), LEFT, name, 15.5, c);
            let line = format!(
                "Level {} {}  ·  {}  ·  {:.0} m",
                peer.level,
                ui.rules.classes[peer.c].name,
                ui.rules.path(peer.c, peer.spec).role,
                g.driver.pos.distance(peer.pos())
            );
            ui.label(at + v(62., 10.), LEFT, line, 13., MUTED);
            if user.clicked() {
                click = Some(peer.id.clone())
            }
            if user.secondary_clicked() {
                self.inspect = peer.id.clone();
                self.open(g, Panel::Inspect);
                return;
            }
            if own {
                continue;
            }
            let button = |n: f32| {
                let x = row.right() - 60. - n * 104.;
                Rect::from_center_size(pt(x, row.center().y), v(98., 31.))
            };
            if ui.button(button(1.), "Whisper", false, true) {
                let name = peer.name.clone();
                self.open(g, Panel::None);
                self.whisper(&name);
                return;
            }
            let label = if member { "Remove" } else { "Invite" };
            let able = lead.is_none() || lead == Some(&me.id);
            if ui.button(button(0.), label, !member, able) {
                g.send(json!({"t":if member{"kick"}else{"invite"},"id":peer.id}));
            }
        }
        if let Some(target) = click {
            g.select(Some(target))
        }
        let foot = room.center_bottom();
        let lines = [
            "/p party     /s nearby     /world everyone     /w name message     /r answer     /invite name",
            "Right-click somebody to see what they wear.",
        ];
        for (i, line) in lines.into_iter().enumerate() {
            let y = foot.y - 20. + i as f32 * 18.;
            ui.label(pt(foot.x, y), CENTER, line, 13., MUTED);
        }
    }
    /// Everything somebody can set, one kind at a time.
    pub fn settings(&mut self, ui: &mut Ink, g: &mut Game, quit: &mut bool) {
        let base = layout::middle(ui.screen, 720., 520.);
        let sign = Emblem::Sign(Sign::Cog);
        let Some(r) = self.shell(ui, g, Panel::Menu, base, "Game menu", sign) else {
            return;
        };
        let pages = ["Display", "Interface", "Sound", "Controls"];
        if let Some(page) = ui.tabs(r, &pages, self.page) {
            self.page = page
        }
        let foot = r.bottom() - 58.;
        let room = Rect::from_min_max(inside(r).min + v(12., 6.), pt(r.right() - 30., foot - 8.));
        match self.page {
            0 => display(ui, g, room),
            1 => self.arrange(ui, g, room),
            2 => sound(ui, g, room),
            _ => controls(ui, g, room),
        }
        if self.editing {
            return;
        }
        ui.rule(r.left() + 18., foot - 9., r.width() - 36.);
        let row = |i: f32, w: f32| box_at(r.left() + 24. + i, foot + 8., w, 34.);
        if ui.button(row(0., 170.), "Back to the game", true, true) {
            self.open(g, Panel::None);
            return;
        }
        if ui.button(row(180., 116.), "Sign out", false, true) {
            g.logout();
            self.open(g, Panel::None);
            return;
        }
        if ui.button(row(306., 116.), "Quit", false, true) {
            *quit = true
        }
        let at = pt(r.right() - 28., foot + 25.);
        ui.label(at, RIGHT, format!("Everchime {VERSION}"), 13.5, MUTED);
    }
    /// How large the interface is and what stands where.
    fn arrange(&mut self, ui: &mut Ink, g: &mut Game, r: Rect) {
        let a = r.min;
        ui.section(a + v(0., 8.), r.width(), "Size");
        let (low, high) = (*layout::SIZES.start(), self.largest.max(65));
        let now = g.options.ui_size.min(high);
        let span = (high - low) as f32;
        let shown = self.sizing.unwrap_or(now);
        let y = a.y + 44.;
        ui.label(pt(a.x, y), LEFT, "Size of the interface", 15., WHITE);
        // The knob would slide away under the hand if the size followed it.
        let track = box_at(a.x + 206., y - 13., 250., 26.);
        let share = (shown.saturating_sub(low)) as f32 / span;
        if let Some(to) = ui.slide(track, "size", share) {
            let to = low + ((to * span) / 5.).round() as u32 * 5;
            self.sizing = Some(to.min(high));
        }
        let mut wish = None;
        if !ui.ui.input(|i| i.pointer.primary_down()) {
            wish = self.sizing.take()
        }
        ui.title(pt(a.x + 470., y), LEFT, format!("{shown}%"), 16., GOLD);
        if ui.button(box_at(a.x + 528., y - 14., 108., 28.), "Automatic", now == 100, true) {
            wish = Some(100)
        }
        if let Some(size) = wish.filter(|size| *size != g.options.ui_size) {
            g.options.ui_size = size;
            g.options.save();
        }
        let note = "100% suits this display. Everything keeps its place at every size.";
        ui.label(pt(a.x, y + 30.), LEFT, note, 13.5, MUTED);
        let y = a.y + 106.;
        ui.section(pt(a.x, y), r.width(), "Action bars");
        let o = &mut g.options;
        if ui.tick(pt(a.x, y + 32.), "Second bar  (Shift and a number)", o.second_bar) {
            o.second_bar = !o.second_bar
        }
        if ui.tick(pt(a.x + 330., y + 32.), "Lock the keys in place", o.lock_bars) {
            o.lock_bars = !o.lock_bars
        }
        ui.label(pt(a.x, y + 68.), LEFT, "Bar beside the screen", 15., WHITE);
        let sides = [
            (Side::Used, "When used"),
            (Side::Always, "Always"),
            (Side::Never, "Never"),
        ];
        for (i, (side, label)) in sides.into_iter().enumerate() {
            let at = box_at(a.x + 206. + i as f32 * 112., y + 54., 106., 28.);
            if ui.button(at, label, o.third_bar == side, true) {
                o.third_bar = side
            }
        }
        let y = a.y + 220.;
        ui.section(pt(a.x, y), r.width(), "Around the hero");
        if ui.tick(pt(a.x, y + 32.), "Show the way to a quest", o.show_trail) {
            o.show_trail = !o.show_trail
        }
        if ui.tick(pt(a.x + 330., y + 32.), "Fold the quests away", o.fold_quests) {
            o.fold_quests = !o.fold_quests
        }
        let note = "Every window moves by its title, and stays where you leave it.";
        ui.label(pt(a.x, y + 66.), LEFT, note, 13.5, MUTED);
        if ui.button(box_at(a.x, y + 84., 200., 34.), "Move the unit frames", false, true) {
            return self.begin_edit(g);
        }
        if ui.button(box_at(a.x + 210., y + 84., 200., 34.), "Put everything back", false, true) {
            layout::reset(&mut g.options);
        }
    }
}
fn display(ui: &mut Ink, g: &mut Game, r: Rect) {
    let a = r.min;
    let o = &mut g.options;
    ui.section(a + v(0., 8.), r.width(), "Quality");
    let levels = [
        ("Low", "For a small or an old computer."),
        ("Balanced", "Shadows and light for most computers."),
        ("High", "Dense grass, soft shadows and full light."),
        ("Ultra", "Everything the realm can show."),
    ];
    for (i, (label, note)) in levels.into_iter().enumerate() {
        let row = box_at(a.x, a.y + 28. + i as f32 * 46., r.width(), 42.);
        let res = ui.sense(row, false);
        ui.card(row, o.quality == i, res.hovered());
        let c = if o.quality == i { PALE } else { GOLD };
        ui.title(row.left_center() + v(18., 0.), LEFT, label, 15., c);
        ui.label(row.left_center() + v(130., 0.), LEFT, note, 14., WHITE);
        if res.clicked() {
            o.quality = i
        }
    }
    let y = a.y + 234.;
    ui.section(pt(a.x, y), r.width(), "Screen");
    if ui.tick(pt(a.x, y + 32.), "Full screen  (F11)", o.fullscreen) {
        o.fullscreen = !o.fullscreen
    }
    if ui.tick(pt(a.x + 330., y + 32.), "Show the frame rate", o.show_fps) {
        o.show_fps = !o.show_fps
    }
}
fn sound(ui: &mut Ink, g: &mut Game, r: Rect) {
    let a = r.min;
    let o = &mut g.options;
    ui.section(a + v(0., 8.), r.width(), "Sound");
    if ui.tick(a + v(0., 40.), "Play sound", !o.mute) {
        o.mute = !o.mute
    }
    let names = [
        "Everything",
        "Music",
        "The world around you",
        "Fighting and work",
        "Windows and buttons",
    ];
    for (i, name) in names.into_iter().enumerate() {
        let y = a.y + 82. + i as f32 * 38.;
        dial(ui, r, y, name, &mut o.sound[i], 1.);
    }
}
/// A row with a slider. `span` is what its right end stands for.
fn dial(ui: &mut Ink, r: Rect, y: f32, name: &str, value: &mut f32, span: f32) {
    ui.label(pt(r.left(), y), LEFT, name, 15., WHITE);
    let track = box_at(r.left() + 206., y - 13., r.width() - 280., 26.);
    if let Some(to) = ui.slide(track, name, *value / span) {
        *value = (to * span * 100.).round() / 100.
    }
    let share = format!("{:.0}%", *value * 100.);
    ui.title(pt(r.right(), y), RIGHT, share, 15., GOLD);
}
fn controls(ui: &mut Ink, g: &mut Game, r: Rect) {
    let a = r.min;
    dial(ui, r, a.y + 10., "Speed of the camera", &mut g.options.camera_speed, 2.);
    g.options.camera_speed = g.options.camera_speed.max(0.25);
    ui.section(a + v(0., 46.), r.width(), "Keys");
    let keys = [
        ("W  S", "Run and back up"),
        ("A  D", "Step aside"),
        ("Q  E", "Turn"),
        ("Space", "Jump"),
        ("`", "Keep running"),
        ("V", "Walk"),
        ("Left drag", "Look around"),
        ("Right drag", "Steer the hero"),
        ("Wheel", "Closer or further"),
        ("F", "Talk, gather, loot"),
        ("Tab", "Next enemy"),
        ("T", "Attack"),
        ("1 to =", "First bar"),
        ("Shift 1 to =", "Second bar"),
        ("R", "Ride"),
        ("H", "Return to your inn"),
        ("Z", "Draw or put away"),
        ("F1 to F5", "Target your party"),
        ("C  B  L", "Hero, bag, quests"),
        ("P  N", "Spells, talents"),
        ("K  U  I", "Work, guild, items"),
        ("O  M", "Friends, map"),
        ("Enter  /", "Talk, commands"),
        ("F10  F12", "Hide bars, photo"),
    ];
    let lines = keys.len().div_ceil(2);
    let step = ((r.height() - 66.) / lines as f32).min(26.);
    for (i, (key, label)) in keys.into_iter().enumerate() {
        let x = a.x + if i < lines { 0. } else { r.width() * 0.5 + 6. };
        let y = a.y + 76. + (i % lines) as f32 * step;
        ui.title(pt(x, y), LEFT, key, 14., GOLD);
        ui.label(pt(x + 112., y), LEFT, label, 14., WHITE);
    }
}
