use super::{controller::Panel, hud::Hud, layout, skin::*};
use crate::game::{Game, actors::Role};
use serde_json::json;

#[derive(Clone, Copy)]
enum Action {
    Inspect,
    Whisper,
    Invite,
    Kick,
    Leave,
    Select,
    Frames,
    Use,
    Attack,
    Clear,
}

impl Hud {
    pub(super) fn contact_menu(&mut self, ui: &mut Ink, g: &mut Game) {
        let Some((id, pos)) = self.unit_menu.clone() else {
            return;
        };
        if !g.online || !g.snapshot.me.alive() {
            self.unit_menu = None;
            return;
        }
        let Some(a) = g.actors.all.get(&id) else {
            self.unit_menu = None;
            return;
        };
        let name = a.name.clone();
        let own = g.snapshot.me.id == id;
        let party = &g.snapshot.party;
        let member = party.contains(&id);
        let leader = party.first() == Some(&g.snapshot.me.id);
        let mut choices = vec![("Target", Action::Select)];
        match a.role {
            Role::Player => {
                if !own {
                    choices.push(("Whisper", Action::Whisper));
                    if !member && (leader || party.is_empty()) && party.len() < 5 {
                        choices.push(("Invite to party", Action::Invite))
                    }
                    if member && leader {
                        choices.push(("Remove from party", Action::Kick))
                    }
                }
                choices.push(("Inspect gear", Action::Inspect));
                if own && member {
                    choices.push(("Leave party", Action::Leave))
                }
            }
            Role::Npc => choices.push(("Talk", Action::Use)),
            Role::Foe if a.lootable => choices.push(("Loot", Action::Use)),
            Role::Foe if a.hp > 0. => choices.push(("Attack", Action::Attack)),
            _ => {}
        }
        choices.push(("Move frames", Action::Frames));
        if g.view.target.as_ref() == Some(&id) {
            choices.push(("Clear target", Action::Clear))
        }
        let size = v(241., 57. + choices.len() as f32 * 37.);
        let corner = pos.clamp(ui.screen.min + v(7., 7.), ui.screen.max - size - v(7., 7.));
        let r = Rect::from_min_size(corner, size);
        ui.busy = true;
        ui.tip = None;
        ui.panel(r);
        ui.title(r.min + v(17., 24.), LEFT, &name, 16., GOLD);
        ui.rule(r.left() + 9., r.top() + 43., r.width() - 18.);
        for (i, (caption, action)) in choices.into_iter().enumerate() {
            let row = box_at(
                r.left() + 10.,
                r.top() + 47. + i as f32 * 37.,
                r.width() - 20.,
                35.,
            );
            let res = ui.sense(row, false);
            if res.hovered() {
                ui.gradient(row, alpha(RIM, 117), alpha(RIM, 12), true)
            }
            ui.label(
                row.left_center() + v(11., 0.),
                LEFT,
                caption,
                16.,
                if matches!(action, Action::Kick | Action::Leave) {
                    RED
                } else {
                    WHITE
                },
            );
            if res.clicked() {
                self.unit_menu = None;
                match action {
                    Action::Whisper => self.whisper(&name),
                    Action::Inspect => {
                        self.inspect = id;
                        self.open(g, Panel::Inspect);
                    }
                    Action::Select => g.select(Some(id)),
                    Action::Invite => g.send(json!({"t":"invite","id":id})),
                    Action::Kick => g.send(json!({"t":"kick","id":id})),
                    Action::Leave => g.send(json!({"t":"leave"})),
                    Action::Use => self.interact(g, Some(id)),
                    Action::Attack => {
                        g.select(Some(id));
                        g.view.auto = true;
                        g.spell(ui.rules, 0, false);
                    }
                    Action::Clear => g.select(None),
                    Action::Frames => self.begin_edit(g),
                }
                return;
            }
        }
        if ui.ui.input(|i| i.pointer.primary_clicked()) && !ui.under(r) {
            self.unit_menu = None
        }
    }

    // Only the equipped items in the public roster are read. The paper doll
    // uses this player's own live gear, so a change appears while inspecting.
    pub(super) fn inspection(&mut self, ui: &mut Ink, g: &mut Game) {
        let r = layout::window(
            ui,
            &mut g.options,
            Panel::Inspect,
            Rect::from_center_size(ui.screen.center(), v(816., 635.)),
        );
        ui.panel(r);
        if self.close_button(ui, g, r) {
            return;
        }
        let Some(peer) = g.snapshot.users.get(&self.inspect) else {
            return;
        };
        let rules = ui.rules;
        let class = &rules.classes[peer.c];
        let path = &rules.paths[peer.c][peer.spec.min(1)];
        ui.title(
            r.min + v(26., 34.),
            LEFT,
            format!("Inspect  ·  {}", peer.name),
            22.,
            GOLD,
        );
        ui.title(
            r.right_top() - v(75., -34.),
            RIGHT,
            format!(
                "{}  ·  {}  ·  {} {}",
                peer.level, class.name, path.name, path.role
            ),
            17.,
            hex(&class.color),
        );
        ui.rule(r.left() + 14., r.top() + 64., r.width() - 28.);
        let preview = Rect::from_min_size(r.min + v(23., 82.), v(359., 476.));
        ui.gradient(preview, rgb(0x253349), rgb(0x0d111d), false);
        for i in 0..15 {
            ui.p().add(Shape::ellipse_filled(
                preview.center(),
                v(80. + i as f32 * 6., 139. + i as f32 * 6.),
                alpha(rgb(0x8097ac), 9),
            ));
        }
        let response = ui.sense(preview, true);
        if response.dragged() {
            self.turn += response.drag_motion().x * 0.013
        }
        if response.double_clicked() {
            self.turn = -0.16
        }
        let texture = ui.requests.request(&peer.look(), Some(self.turn));
        ui.p().image(
            texture,
            Rect::from_center_size(preview.center(), v(361., 417.)),
            UV,
            Color::WHITE,
        );
        ui.border(preview, 1., BRASS);
        ui.label(
            preview.center_bottom() - v(0., 18.),
            CENTER,
            "Drag to rotate",
            15.,
            MUTED,
        );
        for (i, slot) in rules.slots.iter().enumerate() {
            let row = box_at(r.left() + 404., r.top() + 81. + i as f32 * 51., 391., 47.);
            ui.gradient(row, alpha(rgb(0x33444d), 153), alpha(SHADE, 94), true);
            let icon = Rect::from_center_size(row.left_center() + v(24., 0.), v(39., 39.));
            ui.label(row.min + v(56., 12.), LEFT, slot_name(slot), 13., MUTED);
            if let Some(item) = peer.gear.get(slot).and_then(|id| rules.items.get(id)) {
                ui.item_for(item, icon, peer.c);
                ui.title(
                    row.min + v(56., 31.),
                    LEFT,
                    &item.name,
                    15.,
                    hex(&rules.colors[item.q]),
                );
                self.item_tip(ui, row, item)
            } else {
                ui.gem(icon.center(), 6., BRASS);
                ui.label(row.min + v(56., 31.), LEFT, "Empty", 15., MUTED);
            }
        }
        if peer.id != g.snapshot.me.id
            && ui.button(
                box_at(r.left() + 24., r.bottom() - 60., 358., 38.),
                "Whisper",
                false,
                true,
            )
        {
            let name = peer.name.clone();
            self.open(g, Panel::None);
            self.whisper(&name)
        }
    }
}
