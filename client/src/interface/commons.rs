use super::{controller::Panel, hud::Hud, skin::*};
use crate::{game::Game, net::VERSION, options::Side};
use serde_json::json;

impl Hud {
    pub fn social(&mut self, ui: &mut Ink, g: &mut Game, r: Rect) {
        let a = r.min;
        let me = &g.snapshot.me;
        if !g.snapshot.party.is_empty()
            && ui.button(
                box_at(r.right() - 226., a.y + 17., 151., 35.),
                "Leave party",
                false,
                true,
            )
        {
            g.send(json!({"t":"leave"}))
        }
        ui.label(
            a + v(27., 91.),
            LEFT,
            format!(
                "{} online     ·     Parties of up to five share nearby kills and loot",
                g.snapshot.users.len()
            ),
            17.,
            MUTED,
        );
        let mut members = g.snapshot.users.values().collect::<Vec<_>>();
        members.sort_by_key(|u| (!g.snapshot.party.contains(&u.id), u.id != me.id, &u.name));
        self.pages(
            ui,
            box_at(a.x + 221., r.bottom() - 69., 306., 38.),
            members.len(),
            6,
        );
        let mut click = None;
        for (i, peer) in members
            .into_iter()
            .skip(self.offset * 6)
            .take(6)
            .enumerate()
        {
            let row = box_at(a.x + 20., a.y + 116. + i as f32 * 65., r.width() - 40., 61.);
            let at = row.left_center();
            let member = g.snapshot.party.contains(&peer.id);
            let lead = g.snapshot.party.first();
            let own = peer.id == me.id;
            let name = if lead == Some(&peer.id) {
                format!("{}   ·  Leader", peer.name)
            } else if own {
                format!("{}   ·  You", peer.name)
            } else {
                peer.name.clone()
            };
            ui.gradient(
                row,
                alpha(if member { AQUA } else { GOLD }, 26),
                Color::TRANSPARENT,
                true,
            );
            ui.portrait(&peer.look(), at + v(31., 0.), 22., RIM);
            ui.title(
                at + v(71., -11.),
                LEFT,
                name,
                17.,
                if member { AQUA } else { PALE },
            );
            ui.label(
                at + v(71., 12.),
                LEFT,
                format!(
                    "{} {} · {} · {:.0} m",
                    peer.level,
                    ui.rules.classes[peer.c].name,
                    ui.rules.path(peer.c, peer.spec).role,
                    g.driver.pos.distance(peer.pos())
                ),
                15.,
                MUTED,
            );
            let user = ui.sense(box_at(row.left(), row.top(), 328., 61.), false);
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
            if ui.button(
                Rect::from_center_size(row.right_center() - v(210., 0.), v(119., 34.)),
                "Whisper",
                false,
                true,
            ) {
                let name = peer.name.clone();
                self.open(g, Panel::None);
                self.whisper(&name);
                return;
            }
            if ui.button(
                Rect::from_center_size(row.right_center() - v(77., 0.), v(119., 34.)),
                if member { "Remove" } else { "Invite" },
                !member,
                lead.is_none() || lead == Some(&me.id),
            ) {
                g.send(json!({"t":if member{"kick"}else{"invite"},"id":peer.id}));
            }
        }
        if let Some(target) = click {
            g.select(Some(target))
        }
        ui.label(
            r.center_bottom() - v(0., 26.),
            CENTER,
            "/p party    /s nearby    /world everyone    /w name message    /r reply    /invite name",
            15.,
            MUTED,
        );
    }
    pub fn settings(&mut self, ui: &mut Ink, g: &mut Game, r: Rect, quit: &mut bool) {
        let a = r.min;
        let mut close = false;
        ui.title(a + v(30., 104.), LEFT, "Audio", 20., GOLD);
        if ui.button(
            box_at(a.x + 271., a.y + 86., 139., 34.),
            if g.options.mute {
                "Enable sound"
            } else {
                "Mute sound"
            },
            false,
            true,
        ) {
            g.options.mute = !g.options.mute
        }
        for (i, label) in [
            "Master volume",
            "Music",
            "Ambience",
            "Effects",
            "Interface",
            "Camera speed",
        ]
        .into_iter()
        .enumerate()
        {
            let y = a.y + 148. + i as f32 * 34.;
            let val = if i < 5 {
                &mut g.options.sound[i]
            } else {
                &mut g.options.camera_speed
            };
            let range = if i < 5 { 0.0..=1.0 } else { 0.25..=2. };
            ui.label(pt(a.x + 30., y), LEFT, label, 16., WHITE);
            ui.ui.spacing_mut().slider_width = 171.;
            ui.ui.put(
                center(a.x + 259., y, 171., 26.),
                egui::Slider::new(val, range)
                    .show_value(false)
                    .step_by(0.01),
            );
            ui.label(
                pt(a.x + 409., y),
                RIGHT,
                format!("{:.0}%", *val * 100.),
                16.,
                GOLD,
            );
        }
        ui.title(a + v(30., 361.), LEFT, "Graphics", 19., GOLD);
        for (i, label) in ["Low", "Balanced", "High", "Ultra"].into_iter().enumerate() {
            if ui.button(
                box_at(a.x + 30. + 96.5 * i as f32, a.y + 381., 91.5, 34.),
                label,
                g.options.quality == i,
                true,
            ) {
                g.options.quality = i
            }
        }
        if ui.button(
            box_at(a.x + 30., a.y + 421., 186., 34.),
            if g.options.fullscreen {
                "Windowed"
            } else {
                "Full screen"
            },
            false,
            true,
        ) {
            g.options.fullscreen = !g.options.fullscreen
        }
        if ui.button(
            box_at(a.x + 225., a.y + 421., 186., 34.),
            if g.options.show_fps {
                "Hide frame rate"
            } else {
                "Show frame rate"
            },
            false,
            true,
        ) {
            g.options.show_fps = !g.options.show_fps
        }
        ui.title(a + v(30., 482.), LEFT, "Action bars", 19., GOLD);
        let o = &mut g.options;
        let row = |y: f32| box_at(a.x + 30., a.y + y, 186., 34.);
        let label = if o.second_bar {
            "Hide second bar"
        } else {
            "Show second bar"
        };
        if ui.button(row(502.), label, false, true) {
            o.second_bar = !o.second_bar
        }
        let label = if o.lock_bars {
            "Unlock buttons"
        } else {
            "Lock buttons"
        };
        let right = row(502.).translate(v(195., 0.));
        if ui.button(right, label, false, true) {
            o.lock_bars = !o.lock_bars
        }
        ui.label(a + v(30., 560.), LEFT, "Side bar", 16., WHITE);
        for (i, (side, label)) in [
            (Side::Used, "When used"),
            (Side::Always, "Always"),
            (Side::Never, "Never"),
        ]
        .into_iter()
        .enumerate()
        {
            let at = box_at(a.x + 111. + i as f32 * 101., a.y + 544., 98., 32.);
            if ui.button(at, label, o.third_bar == side, true) {
                o.third_bar = side
            }
        }
        let x = a.x + 464.;
        ui.title(pt(x, a.y + 104.), LEFT, "Controls", 20., GOLD);
        for (i, (key, label)) in [
            ("W  ·  S", "Run  ·  Back up"),
            ("A  D  ·  Q  E", "Strafe  ·  Turn"),
            ("Left drag", "Look around"),
            ("Right drag", "Steer · Both run"),
            ("Space · `  · V", "Jump, auto-run, walk"),
            ("Z  ·  Wheel", "Sheathe · Zoom"),
            ("F", "Interact, gather or loot"),
            ("Tab  ·  Shift Tab", "Cycle enemies"),
            ("Right-click", "Attack, invite or interact"),
            ("1 – =", "First bar"),
            ("Shift  1 – =", "Second bar"),
            ("T", "Auto-attack"),
            ("P  ·  N", "Spellbook · Talents"),
            ("F1 – F5", "Target self or party"),
            ("R  ·  H  ·  G", "Ride · Recall · Heroic"),
            ("C  B  L", "Gear, bags, quests"),
            ("I  ·  U", "Item guide · Guild orders"),
            ("K O M", "Professions, social, map"),
            ("Enter", "Chat   ·   /r reply"),
            ("F10  ·  F12", "Hide UI · Save photo"),
            ("Esc", "Close or clear target"),
        ]
        .into_iter()
        .enumerate()
        {
            let y = a.y + 140. + 23. * i as f32;
            ui.label(pt(x, y), LEFT, key, 16., GOLD);
            ui.label(pt(x + 143., y), LEFT, label, 16., WHITE);
        }
        let y = a.y + 585.;
        ui.label(pt(a.x + 30., y + 17.), LEFT, "HUD size", 16., WHITE);
        for (i, pct) in [0, 75, 85, 100].into_iter().enumerate() {
            let label = if pct == 0 {
                "Auto".into()
            } else {
                format!("{pct}%")
            };
            if ui.button(
                box_at(a.x + 141. + i as f32 * 68., y + 1., 65., 32.),
                &label,
                g.options.ui_percent == pct,
                true,
            ) {
                g.options.ui_percent = pct
            }
        }
        ui.label(
            pt(x, y - 17.),
            LEFT,
            "Drag a window by its title to reposition it.",
            15.,
            PALE,
        );
        if ui.button(box_at(x, y, 163., 34.), "Edit frames", false, true) {
            return self.begin_edit(g);
        }
        if ui.button(
            box_at(x + 171., y, 182., 34.),
            "Reset positions",
            false,
            true,
        ) {
            super::layout::reset(&mut g.options);
        }
        ui.rule(a.x + 18., r.bottom() - 97., r.width() - 36.);
        if ui.button(
            box_at(a.x + 29., r.bottom() - 73., 205., 43.),
            "Resume",
            true,
            true,
        ) {
            close = true
        }
        if ui.button(
            box_at(a.x + 245., r.bottom() - 73., 160., 43.),
            "Sign out",
            false,
            true,
        ) {
            g.logout();
            close = true
        }
        if ui.button(
            box_at(a.x + 416., r.bottom() - 73., 148., 43.),
            "Quit game",
            false,
            true,
        ) {
            *quit = true
        }
        ui.label(
            r.max - v(35., 52.),
            RIGHT,
            format!("Everchime   ·   {VERSION}"),
            15.,
            MUTED,
        );
        if close {
            self.open(g, Panel::None)
        }
    }
}
