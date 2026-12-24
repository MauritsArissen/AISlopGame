use super::{
    book::{caption_of, plate},
    controller::Panel,
    hud::Hud,
    layout,
    skin::*,
    window::{Emblem, inside},
};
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
        let size = v(216., 52. + choices.len() as f32 * 31.);
        let corner = pos.clamp(ui.screen.min + v(7., 7.), ui.screen.max - size - v(7., 7.));
        let r = Rect::from_min_size(corner, size);
        ui.busy = true;
        ui.tip = None;
        ui.panel(r);
        let fit = ui.fit(&name, 16., size.x - 34.);
        ui.title(r.min + v(17., 22.), LEFT, &name, fit, GOLD);
        ui.line(
            r.min + v(14., 38.),
            pt(r.right() - 14., r.top() + 38.),
            1.,
            alpha(BRASS, 190),
        );
        for (i, (caption, action)) in choices.into_iter().enumerate() {
            let y = r.top() + 43. + i as f32 * 31.;
            let row = box_at(r.left() + 9., y, r.width() - 18., 30.);
            let res = ui.sense(row, false);
            if res.hovered() {
                ui.card(row, false, true)
            }
            let c = match action {
                Action::Kick | Action::Leave => RED,
                _ if res.hovered() => GOLD,
                _ => WHITE,
            };
            ui.label(row.left_center() + v(12., 0.), LEFT, caption, 14.5, c);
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
        let rules = ui.rules;
        let Some(peer) = g.snapshot.users.get(&self.inspect).cloned() else {
            self.open(g, Panel::None);
            return;
        };
        let base = layout::side(ui.screen, 660., 580.);
        let look = peer.look();
        let face = Emblem::Face(&look);
        let Some(r) = self.shell(ui, g, Panel::Inspect, base, &peer.name, face) else {
            return;
        };
        let class = &rules.classes[peer.c];
        let path = rules.path(peer.c, peer.spec);
        let room = inside(r);
        let line = format!(
            "Level {}  ·  {}  ·  {}  ·  {}",
            peer.level, path.name, class.name, path.role
        );
        ui.label(pt(room.center().x, room.top()), CENTER, line, 14., hex(&class.color));
        let other = peer.id != g.snapshot.me.id;
        let stage = Rect::from_min_max(
            room.min + v(0., 16.),
            pt(room.left() + 296., room.bottom() - if other { 44. } else { 0. }),
        );
        ui.niche(stage);
        let res = ui.sense(stage, true);
        if res.dragged() {
            self.turn += res.drag_motion().x * 0.013
        }
        if res.double_clicked() {
            self.turn = -0.16
        }
        ui.hint(stage, &peer.name, "Drag to turn. Double-click to face forward.", GOLD);
        let texture = ui.requests.request(&look, Some(self.turn));
        let high = stage.height().min(stage.width() * 1.6) * 1.02;
        let figure = Rect::from_center_size(stage.center(), v(high * 0.866, high));
        ui.p()
            .with_clip_rect(stage.shrink(4.))
            .image(texture, figure, UV, Color::WHITE);
        let list = Rect::from_min_max(pt(stage.right() + 14., stage.top()), room.max);
        let pitch = (list.height() + 5.) / rules.slots.len() as f32;
        for (i, slot) in rules.slots.iter().enumerate() {
            let y = list.top() + i as f32 * pitch;
            let row = box_at(list.left(), y, list.width(), pitch - 5.);
            let icon = plate(ui, row, false, ui.under(row));
            if let Some(item) = peer.gear.get(slot).and_then(|id| rules.items.get(id)) {
                ui.socket(icon);
                ui.item_for(item, icon.shrink(2.), peer.c);
                let c = hex(&rules.colors[item.q]);
                caption_of(ui, row, icon, &item.name, slot_name(slot), c, MUTED);
                self.item_tip(ui, row, item)
            } else {
                ui.vacant(slot, icon);
                caption_of(ui, row, icon, slot_name(slot), "Nothing worn here", MUTED, MUTED);
            }
        }
        if !other {
            return;
        }
        let half = (stage.width() - 8.) * 0.5;
        let foot = box_at(stage.left(), stage.bottom() + 10., half, 34.);
        if ui.button(foot, "Whisper", false, true) {
            self.open(g, Panel::None);
            self.whisper(&peer.name);
            return;
        }
        let party = &g.snapshot.party;
        let able = !party.contains(&peer.id)
            && party.first().is_none_or(|lead| *lead == g.snapshot.me.id)
            && party.len() < 5;
        if ui.button(foot.translate(v(half + 8., 0.)), "Invite", true, able) {
            g.send(json!({"t":"invite","id":peer.id}));
        }
    }
}
