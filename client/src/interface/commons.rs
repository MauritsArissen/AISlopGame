use super::{controller::Panel, hud::Hud, skin::*};
use crate::{game::Game, net::VERSION};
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
                    "Level {} {}   ·   {:.0} m",
                    peer.level,
                    ui.rules.classes[peer.c].name,
                    g.driver.pos.distance(peer.pos())
                ),
                15.,
                MUTED,
            );
            if ui
                .sense(box_at(row.left(), row.top(), 328., 61.), false)
                .clicked()
            {
                click = Some(peer.id.clone())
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
                self.chat = format!("/w {} ", peer.name);
                self.open(g, Panel::None);
                self.chatting = true;
                self.focus_chat = true;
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
            "/p party     /s nearby     /world everyone     /w name message     /invite name",
            15.,
            MUTED,
        );
    }
    pub fn trades(&mut self, ui: &mut Ink, g: &mut Game, r: Rect) {
        let a = r.min;
        let rules = ui.rules;
        let me = &g.snapshot.me;
        if !me.skills.contains_key(&self.info) {
            self.info = "Smithing".into()
        }
        for (i, (skill, level)) in me.skills.iter().enumerate() {
            let row = box_at(a.x + 23., a.y + 89. + 64. * i as f32, 229., 57.);
            let res = ui.sense(row, false);
            if res.clicked() {
                self.info = skill.clone();
                self.item.clear();
                self.offset = 0
            }
            if self.info == *skill || res.hovered() {
                ui.gradient(row, alpha(RIM, 72), Color::TRANSPARENT, true)
            }
            let icon = match skill.as_str() {
                "Herbalism" => 16,
                "Mining" => 15,
                "Fishing" => 14,
                "Cooking" => 13,
                "Alchemy" => 11,
                _ => 33,
            };
            ui.tile(
                ui.art.items.id(),
                icon,
                6,
                6,
                Rect::from_center_size(row.left_center() + v(29., 0.), v(44., 44.)),
                RIM,
            );
            ui.title(row.left_center() + v(62., -10.), LEFT, skill, 16., PALE);
            ui.label(
                row.left_center() + v(62., 13.),
                LEFT,
                format!("Rank {level}"),
                15.,
                GOLD,
            );
        }
        let x = a.x + 276.;
        let work = rules
            .npcs
            .iter()
            .filter(|n| n.station == self.info)
            .min_by(|a, b| {
                a.pos()
                    .distance_squared(g.driver.pos)
                    .total_cmp(&b.pos().distance_squared(g.driver.pos))
            });
        let Some(n) = work else {
            ui.title(
                pt(x, a.y + 108.),
                LEFT,
                format!("Gathering  ·  {}", self.info),
                21.,
                GOLD,
            );
            ui.wrap(pt(x,a.y+147.),487.,"Press F beside the resource and stay still until gathering finishes. Each harvest improves your rank. At rank 5, collect twice as much.",body(17.),WHITE);
            for (i, (id, _)) in rules
                .trades
                .iter()
                .filter(|(_, name)| **name == self.info)
                .enumerate()
            {
                let y = a.y + 269. + 82. * i as f32;
                let item = &rules.items[id];
                let icon = box_at(x, y, 55., 55.);
                ui.item(item, icon);
                self.item_tip(ui, icon, item);
                ui.title(pt(x + 73., y + 11.), LEFT, &item.name, 17., PALE);
                if let Some((_, node)) = rules
                    .nodes
                    .iter()
                    .enumerate()
                    .filter(|(i, n)| n.kind == *id && !g.snapshot.depleted.contains(i))
                    .min_by(|(_, a), (_, b)| {
                        a.pos()
                            .distance_squared(g.driver.pos)
                            .total_cmp(&b.pos().distance_squared(g.driver.pos))
                    })
                {
                    ui.label(
                        pt(x + 73., y + 38.),
                        LEFT,
                        format!("{:.0} m away", node.pos().distance(g.driver.pos)),
                        16.,
                        MUTED,
                    );
                    if ui.button(
                        box_at(r.right() - 180., y + 6., 147., 37.),
                        "Show on map",
                        false,
                        true,
                    ) {
                        g.view.pin = Some(node.pos());
                        self.open(g, Panel::Map);
                        return;
                    }
                }
            }
            return;
        };
        let close = n.pos().distance(g.driver.pos) < 4.75;
        ui.title(pt(x, a.y + 103.), LEFT, &self.info, 20., GOLD);
        ui.label(
            pt(x, a.y + 135.),
            LEFT,
            format!("{}    ·    {:.0} m", n.name, n.pos().distance(g.driver.pos)),
            16.,
            if close { GREEN } else { MUTED },
        );
        if ui.button(
            box_at(r.right() - 189., a.y + 91., 155., 38.),
            "Find station",
            false,
            true,
        ) {
            g.view.pin = Some(n.pos());
            self.open(g, Panel::Map);
            return;
        }
        let mut recipes: Vec<_> = rules
            .recipes
            .iter()
            .filter(|(_, v)| v.0 == self.info)
            .collect();
        recipes.sort_by_key(|(_, v)| v.1);
        self.pages(ui, box_at(x, r.bottom() - 61., 262., 35.), recipes.len(), 4);
        for (i, (id, (_, rank, cost, num))) in recipes
            .into_iter()
            .skip(self.offset * 4)
            .take(4)
            .enumerate()
        {
            let y = a.y + 178. + 98. * i as f32;
            let item = &rules.items[id];
            let icon = box_at(x, y, 53., 53.);
            ui.item(item, icon);
            self.item_tip(ui, icon, item);
            ui.title(
                pt(x + 66., y + 6.),
                LEFT,
                format!("{}   ×{}", item.name, num),
                16.,
                hex(&rules.colors[item.q]),
            );
            let can =
                me.skills[&self.info] >= *rank && cost.iter().all(|(id, n)| me.count(id) >= *n);
            let ingredients = cost
                .iter()
                .map(|(id, n)| format!("{} {}/{}", rules.items[id].name, me.count(id), n))
                .collect::<Vec<_>>();
            ui.wrap(
                pt(x + 66., y + 22.),
                318.,
                format!("Rank {rank}   ·   {}", ingredients.join("   ")),
                body(15.),
                if can { GREEN } else { MUTED },
            );
            if ui.button(
                box_at(r.right() - 138., y + 6., 105., 37.),
                "Craft",
                true,
                can && close,
            ) {
                g.send(json!({"t":"craft","id":id,"npc":n.id}))
            }
        }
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
            let y = a.y + 156. + i as f32 * 41.;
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
        ui.title(a + v(30., 412.), LEFT, "Graphics", 19., GOLD);
        for (i, label) in ["Low", "Balanced", "High"].into_iter().enumerate() {
            if ui.button(
                box_at(a.x + 30. + 130. * i as f32, a.y + 436., 124., 37.),
                label,
                g.options.quality == i,
                true,
            ) {
                g.options.quality = i
            }
        }
        if ui.button(
            box_at(a.x + 30., a.y + 489., 186., 37.),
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
            box_at(a.x + 225., a.y + 489., 186., 37.),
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
        let x = a.x + 464.;
        ui.title(pt(x, a.y + 104.), LEFT, "Controls", 20., GOLD);
        for (i, (key, label)) in [
            ("W A S D", "Move"),
            ("Drag  ·  Q E", "Rotate camera"),
            ("Wheel", "Zoom"),
            ("Space  ·  Z", "Jump  ·  Auto-run"),
            ("F", "Interact or gather"),
            ("Tab  ·  Shift Tab", "Cycle enemies"),
            ("Right-click", "Attack, invite or interact"),
            ("1 – 9  ·  T", "Action bar · Auto-attack"),
            ("K  ·  N", "Spellbook · Talents"),
            ("F1 – F5", "Target self or party"),
            ("R  ·  H  ·  G", "Ride · Recall · Heroic"),
            ("C  B  J", "Gear, bags, quests"),
            ("P O M", "Professions, social, map"),
            ("Enter", "Chat"),
            ("Esc", "Close or clear target"),
        ]
        .into_iter()
        .enumerate()
        {
            let y = a.y + 147. + 26. * i as f32;
            ui.label(pt(x, y), LEFT, key, 16., GOLD);
            ui.label(pt(x + 143., y), LEFT, label, 16., WHITE);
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
