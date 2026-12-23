use super::{hud::Hud, skin::*};
use crate::{
    content::Quest,
    game::{Game, actors::Role},
};

#[derive(Debug, PartialEq)]
enum Verb<'a> {
    Mark(&'static str),
    Item(&'a str),
    Attack,
    Talk,
    Travel,
    Learn,
    Player,
}

impl Hud {
    pub(super) fn contextual_pointer(&self, ui: &mut Ink, g: &Game, hover: Option<&str>) {
        let Some(mouse) = ui.pointer else { return };
        if ui.busy
            || self.drag_world
            || self.editing
            || self.unit_menu.is_some()
            || self.chatting
            || self.drag_binding.is_some()
            || g.view.aiming.is_some()
            || !g.online
            || !g.snapshot.me.alive()
            || !ui.ui.input(|i| i.focused)
        {
            return;
        }
        let Some(a) = hover.and_then(|id| g.actors.all.get(id)) else {
            return;
        };
        let rules = ui.rules;
        let mut note = None;
        let mut badge = None;
        let verb = match a.role {
            Role::Foe if a.lootable => {
                if let Some(parcel) = g.snapshot.me.loot.get(&a.id) {
                    let mut details = vec![];
                    if parcel.coins > 0 {
                        details.push(format!("{} copper", parcel.coins))
                    }
                    for find in &parcel.finds {
                        details.push(format!("{}  ·  Quest", rules.items[find].name))
                    }
                    for (id, count) in &parcel.items {
                        details.push(format!("{}  ×{count}", rules.items[id].name))
                    }
                    let left = (parcel.expires - g.snapshot.seconds).ceil().max(0.);
                    details.push(format!("Disappears in {left:.0}s"));
                    note = Some(details.join("\n"));
                }
                Verb::Item("pack")
            }
            Role::Foe => Verb::Attack,
            Role::Resource(i) => Verb::Item(&rules.nodes[i].kind),
            Role::Npc => {
                let site = rules.npc(&a.id);
                let mark = Quest::mark(&g.snapshot.me, rules, &a.id);
                if site.is_some_and(|n| n.trainer.is_some()) {
                    badge = mark;
                    Verb::Learn
                } else if site.is_some_and(|n| !n.shop.is_empty()) {
                    badge = mark;
                    Verb::Item("satchel")
                } else if let Some(symbol) = mark {
                    Verb::Mark(symbol)
                } else {
                    Verb::Talk
                }
            }
            Role::Waystone => Verb::Travel,
            Role::Landmark => Verb::Item("atlas"),
            Role::Player => Verb::Player,
            Role::Pet => return,
        };
        if let Some(note) = note {
            ui.tip = Some(Tip::new("Right-click to loot", note, GOLD))
        }
        ui.ui.ctx().set_cursor_icon(egui::CursorIcon::None);
        // Keep the tip exactly at the ray hit point. Offset the emblem toward
        // open screen space at corners so the action is always visible.
        let dx = if mouse.x > ui.screen.right() - 49. {
            -1.
        } else {
            1.
        };
        let dy = if mouse.y > ui.screen.bottom() - 49. {
            -1.
        } else {
            1.
        };
        let at = |x: f32, y: f32| mouse + v(dx * x, dy * y);
        let shade = rgb(0x160f0a);
        let p = at(26., 26.);
        ui.p().circle(p, 16., rgb(0x192331), (2.6, shade));
        ui.p().circle_stroke(p, 14.4, (1.6, RIM));
        match verb {
            Verb::Mark(symbol) => {
                ui.title(p - v(0., 1.), CENTER, symbol, 25., GOLD);
            }
            Verb::Item(id) => ui.item(&rules.items[id], Rect::from_center_size(p, v(26., 26.))),
            Verb::Attack => {
                ui.line(p + v(-8., 8.), p + v(8., -8.), 4., RED);
                ui.line(p + v(-9., -1.), p + v(1., 9.), 3., GOLD);
                ui.line(p + v(-1., 1.), p + v(8., -8.), 2., WHITE);
            }
            Verb::Travel => ui.gem(p, 10., AQUA),
            Verb::Learn => {
                for x in [-1., 1.] {
                    ui.p().add(Shape::convex_polygon(
                        vec![
                            p + v(x, -5.),
                            p + v(x * 10., -9.),
                            p + v(x * 10., 5.),
                            p + v(x, 9.),
                        ],
                        PALE,
                        (1., BRASS),
                    ));
                }
            }
            Verb::Talk => {
                ui.p()
                    .rect_filled(Rect::from_center_size(p - v(0., 1.), v(21., 14.)), 5., PALE);
                ui.line(p + v(-4., 4.), p + v(-6., 9.), 3., PALE);
                for i in -1..=1 {
                    ui.p().circle_filled(p + v(i as f32 * 5., -1.), 1.4, SHADE);
                }
            }
            Verb::Player => {
                ui.p().circle_filled(p - v(0., 5.), 4.3, AQUA);
                ui.p()
                    .rect_filled(Rect::from_center_size(p + v(0., 5.), v(17., 8.)), 4., AQUA);
            }
        }
        if let Some(mark) = badge {
            let corner = at(38., 13.);
            ui.p().circle(corner, 9.5, shade, (1.4, RIM));
            ui.title(corner - v(0., 0.6), CENTER, mark, 16., rgb(0xffdb46));
        }
        let tip = at(0.6, 0.6);
        for (tri, color) in [
            ([tip, at(7., 20.), at(12., 12.)], RIM),
            ([tip, at(12., 12.), at(20., 7.)], PALE),
        ] {
            ui.p()
                .add(Shape::convex_polygon(tri.to_vec(), color, (1.4, shade)));
        }
        ui.gem(at(10., 10.), 3.2, AQUA);
    }

    pub(super) fn pickup_icons(&self, ui: &Ink, g: &Game) {
        let mouth = pt(ui.screen.right() - 298.9, ui.screen.bottom() - 49.5);
        for (index, (id, count, start)) in g.pickups.iter().enumerate() {
            let age = (g.time - *start) / 0.88;
            if !(0.0..1.0).contains(&age) {
                continue;
            }
            let Some(item) = ui.rules.items.get(id) else {
                continue;
            };
            let t = ((age - 0.31) / 0.69).clamp(0., 1.);
            let f = t * t;
            let burst = (age / 0.115).min(1.);
            let side = (index % 3) as f32;
            let p = mouth
                + v(
                    (side * 45. - 4.) * (1. - f) - 24. * (t * std::f32::consts::PI).sin(),
                    (-119. + 15. * (age * 7.).sin()) * (1. - f),
                );
            let size = 49. * burst * (1. - f * 0.76);
            let icon = Rect::from_center_size(p, v(size, size));
            let col = hex(&ui.rules.colors[item.q]);
            ui.p().circle_filled(p, size * 0.82, alpha(col, 42));
            ui.item(item, icon);
            if *count > 1 && t < 0.7 {
                ui.title(
                    icon.right_bottom() - v(2., 6.),
                    RIGHT,
                    format!("+{count}"),
                    15.,
                    WHITE,
                );
            }
            if t > 0.72 {
                ui.p().circle_stroke(
                    mouth,
                    21. + 9. * t,
                    (2., alpha(GOLD, ((1. - t) * 825.) as u8)),
                );
            }
        }
    }
}
