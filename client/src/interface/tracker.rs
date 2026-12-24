//! The quests somebody works on, beside the world. The one in front of the
//! mind shows the way. All of them stay in sight as long as there is room.
use super::{bindings::Bars, controller::Panel, hud::Hud, skin::*, units::arrow};
use crate::{
    content::{Quest, Rules},
    game::Game,
};

const WIDTH: f32 = 262.;

/// What is left to do, and whether that part is done.
pub(super) fn steps(g: &Game, r: &Rules, q: &Quest) -> Vec<(String, bool)> {
    let p = &g.snapshot.me;
    if let Some(counts) = p.active.get(&q.id).filter(|_| !q.ready(p)) {
        return (0..q.labels.len())
            .map(|i| {
                let max = q.objectives[i].2;
                let label = q.objective_label(i, r, p);
                (format!("{label}   {}/{max}", counts[i]), counts[i] >= max)
            })
            .collect();
    }
    let who = r.npc(if q.ready(p) { &q.to } else { &q.from });
    who.map(|n| vec![(format!("Speak to {}", n.name), false)])
        .unwrap_or_default()
}
impl Hud {
    pub(super) fn tracker(&mut self, ui: &mut Ink, g: &mut Game, bars: &Bars) {
        let rules = ui.rules;
        let Some(first) = g.tracked(rules) else { return };
        let mut quests = vec![first];
        let others = g.snapshot.me.active.keys().filter(|id| **id != first.id);
        quests.extend(others.filter_map(|id| rules.quests.get(id)));
        // The bar beside the screen comes first. Where it leaves too little
        // room the quests stand next to it.
        let top = 284.;
        let mut right = ui.screen.right() - 20.;
        let mut floor = ui.screen.bottom() - 122.;
        if let Some(side) = bars.side {
            if side.top() - top < 190. {
                right = side.left() - 12.;
            } else {
                floor = side.top() - 12.;
            }
        }
        let left = right - WIDTH;
        let head = box_at(left, top, WIDTH, 22.);
        let folded = g.options.fold_quests;
        let res = ui.sense(head, false);
        let c = if res.hovered() { PALE } else { GOLD };
        ui.haze(head.expand2(v(22., 10.)), 22., 120);
        ui.edged(head.left_center(), LEFT, "Quests", serif(16.), c);
        let count = if folded { quests.len().to_string() } else { "–".into() };
        ui.edged(head.right_center() - v(4., 0.), RIGHT, count, serif(16.), c);
        ui.gradient(
            box_at(left, head.bottom() + 1., WIDTH, 1.4),
            RIM,
            alpha(RIM, 20),
            true,
        );
        ui.hint(head, "Quests", "Click to fold them away or bring them back.", GOLD);
        if res.clicked() {
            g.options.fold_quests = !folded;
            g.options.save();
        }
        if folded {
            return;
        }
        let mut y = head.bottom() + 11.;
        let mut chosen = None;
        for (i, q) in quests.iter().enumerate() {
            let focus = i == 0;
            let lines = steps(g, rules, q);
            let ready = q.ready(&g.snapshot.me);
            let words = body(if focus { 14.5 } else { 13.5 });
            let tall = lines
                .iter()
                .map(|(line, _)| ui.tall(WIDTH - 20., line, words.clone()) + 3.)
                .sum::<f32>()
                + 25.
                + if focus { 24. } else { 0. };
            if y + tall > floor {
                if i > 0 {
                    let more = format!("{} more in your journal  [L]", quests.len() - i);
                    ui.edged(pt(left + 14., y + 6.), LEFT, more, body(13.), MUTED);
                }
                break;
            }
            let area = box_at(left - 6., y - 4., WIDTH + 12., tall + 2.);
            let res = ui.sense(area, false);
            let dark = match (res.hovered(), focus) {
                (true, _) => 185,
                (_, true) => 130,
                _ => 95,
            };
            ui.haze(area.expand2(v(16., 9.)), 26., dark);
            let tone = match (ready, focus) {
                (true, _) => rgb(0xffe055),
                (_, true) => GOLD,
                _ => rgb(0xd9c49a),
            };
            let size = ui.fit(&q.title, if focus { 15.5 } else { 14. }, WIDTH - 16.);
            ui.gem(pt(left + 4., y + 9.), if focus { 4.5 } else { 3.2 }, tone);
            ui.edged(pt(left + 14., y + 9.), LEFT, &q.title, serif(size), tone);
            y += 20.;
            for (line, done) in lines {
                let c = if done { GREEN } else { WHITE };
                let at = pt(left + 16., y);
                let galley = ui.p().layout(line, words.clone(), c, WIDTH - 20.);
                for shift in [v(1., 1.), v(-1., 0.), v(0., -1.)] {
                    let ink = Color::from_black_alpha(190);
                    ui.p()
                        .galley_with_override_text_color(at + shift, galley.clone(), ink);
                }
                y += galley.size().y + 3.;
                ui.p().galley(at, galley, c);
            }
            if focus {
                self.way(ui, g, q, pt(left + 25., y + 9.));
                y += 24.;
            }
            y += 9.;
            ui.hint(
                area,
                &q.title,
                if focus {
                    "Click to open your journal."
                } else {
                    "Click to follow this quest.\nRight-click to read it in your journal."
                },
                GOLD,
            );
            if res.clicked() && !focus {
                g.view.focus = q.id.clone();
                g.view.pin = None;
            } else if res.clicked() || res.secondary_clicked() {
                chosen = Some(q.id.clone())
            }
        }
        if let Some(id) = chosen {
            self.open(g, Panel::Journal);
            self.info = id;
        }
    }
    /// Which way to walk and how far.
    fn way(&self, ui: &Ink, g: &Game, q: &Quest, at: Pos2) {
        let goal = g.goals(ui.rules, q).into_iter().next();
        let Some(to) = g.view.pin.or(goal) else { return };
        let (s, c) = g.view.yaw.sin_cos();
        let delta = to - g.driver.pos;
        let d = v(delta.x * c - delta.y * s, delta.x * s + delta.y * c);
        let pinned = g.view.pin.is_some();
        let tone = if pinned { AQUA } else { GOLD };
        arrow(ui, at, d, 7.5, tone);
        let text = format!("{:.0} m{}", d.length(), if pinned { "  ·  Pin" } else { "" });
        ui.edged(at + v(17., 0.), LEFT, text, body(14.5), tone);
    }
}
