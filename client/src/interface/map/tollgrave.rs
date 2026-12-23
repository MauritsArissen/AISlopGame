//! The plan of the vault, for the radar and the map sheet. Walls are where
//! the realm has them.
use super::*;
use crate::terrain::vault::Plan;

const FLOOR: u32 = 0x4b4454;
const LAIR: u32 = 0x5f3f49;

/// Keep the part of a convex shape that lies inside a convex frame.
fn clip(shape: &[Pos2], frame: &[Pos2]) -> Vec<Pos2> {
    let turn = |a: Pos2, b: Pos2, p: Pos2| (b - a).rot90().dot(p - a);
    let n = frame.len();
    let middle = frame.iter().fold(Vec2::ZERO, |s, p| s + p.to_vec2()) / n as f32;
    let mut left = shape.to_vec();
    for i in 0..n {
        let (a, b) = (frame[i], frame[(i + 1) % n]);
        let way = turn(a, b, middle.to_pos2()).signum();
        let from = std::mem::take(&mut left);
        for (j, &p) in from.iter().enumerate() {
            let q = from[(j + 1) % from.len()];
            let (u, v) = (turn(a, b, p) * way, turn(a, b, q) * way);
            if u >= 0. {
                left.push(p);
            }
            if (u >= 0.) != (v >= 0.) {
                left.push(p + (q - p) * (u / (u - v)));
            }
        }
    }
    left
}

pub(super) fn draw(ui: &Ink, g: &Game, frame: &[Pos2], project: impl Fn(glam::Vec2) -> Pos2) {
    let plan: &Plan = &ui.rules.vault;
    let shapes: Vec<_> = plan
        .spaces
        .iter()
        .map(|s| {
            let points: Vec<_> = s.shape.iter().map(|p| project(*p)).collect();
            let color = if s.lair.is_empty() { FLOOR } else { LAIR };
            (clip(&points, frame), rgb(color))
        })
        .filter(|(points, _)| points.len() > 2)
        .collect();
    // All outlines come first. The floors on top open the doorways again.
    for (points, _) in &shapes {
        ui.p()
            .add(egui::Shape::closed_line(points.clone(), (5., SHADE)));
        ui.p()
            .add(egui::Shape::closed_line(points.clone(), (2.6, BRASS)));
    }
    for (points, color) in &shapes {
        ui.p().add(egui::Shape::convex_polygon(
            points.clone(),
            *color,
            egui::Stroke::NONE,
        ));
    }
    let inside = |p: Pos2| clip(&[p, p + v(0.1, 0.), p + v(0., 0.1)], frame).len() > 2;
    let below = g.snapshot.me.delve.as_ref();
    for gate in &plan.gates {
        if below.is_none_or(|d| d.gates >> gate.id & 1 == 0) {
            continue;
        }
        let ends = gate.ends().map(&project);
        if ends.iter().all(|p| inside(*p)) {
            ui.line(ends[0], ends[1], 5., SHADE);
            ui.line(ends[0], ends[1], 3., RED);
        }
    }
    let way = project(plan.exit);
    if inside(way) {
        ui.p().circle(way, 4.5, AQUA, (1.4, SHADE));
    }
    for w in &plan.wardens {
        let fallen = below.is_some_and(|d| d.fallen.contains(&w.kind));
        let at = project(glam::vec2(w.x, w.z));
        if !inside(at) {
            continue;
        }
        let r = 6.5;
        let diamond = [v(0., -r), v(r, 0.), v(0., r), v(-r, 0.)].map(|d| at + d);
        let color = if fallen { rgb(0x6d6672) } else { RED };
        ui.p().add(egui::Shape::convex_polygon(
            diamond.to_vec(),
            color,
            (1.5, SHADE),
        ));
    }
}

pub(super) fn radar(ui: &Ink, g: &Game, at: Pos2, r: f32) {
    ui.p().circle_filled(at, r, rgb(0x120f18));
    let frame: Vec<_> = (0..48)
        .map(|i| at + Vec2::angled(TAU * i as f32 / 48.) * r)
        .collect();
    draw(ui, g, &frame, |p| local(g, at, p, r / 29.));
}

impl Hud {
    /// The whole vault on one sheet, with everyone who came along.
    pub(super) fn cellar(&mut self, ui: &mut Ink, g: &mut Game) {
        let r = ui.rules;
        let plan = &r.vault;
        let high = (ui.screen.height() - 130.).clamp(420., 860.);
        let box_ = super::super::layout::window(
            ui,
            &mut g.options,
            Panel::Map,
            Rect::from_center_size(ui.screen.center(), v(high * 1.2, high)),
        );
        ui.panel(box_);
        ui.title(
            box_.center_top() + v(0., 32.),
            CENTER,
            &plan.name,
            26.,
            GOLD,
        );
        if let Some(d) = &g.snapshot.me.delve {
            let line = format!(
                "As tough as for {} heroes   ·   {} of {} wardens at rest",
                d.size,
                d.fallen.len(),
                plan.wardens.len()
            );
            ui.label(box_.center_top() + v(0., 58.), CENTER, line, 15., PALE);
        }
        let close = box_at(box_.right() - 51., box_.top() + 16., 34., 32.);
        if ui.button(close, "×", false, true) {
            self.open(g, Panel::None);
            return;
        }
        let page = Rect::from_min_max(
            box_.left_top() + v(26., 78.),
            box_.right_bottom() - v(26., 26.),
        );
        ui.p().rect_filled(page, 4., rgb(0x120f18));
        ui.border(page, 1.4, BRASS);
        let points = plan.spaces.iter().flat_map(|s| &s.shape);
        let (lo, hi) = points.fold((glam::Vec2::MAX, glam::Vec2::MIN), |(a, b), p| {
            (a.min(*p), b.max(*p))
        });
        let room = page.shrink(34.);
        let scale = (room.width() / (hi.x - lo.x)).min(room.height() / (hi.y - lo.y));
        let middle = (lo + hi) * 0.5;
        let project = |p: glam::Vec2| {
            let d = (p - middle) * scale;
            page.center() + v(d.x, d.y)
        };
        let frame = [
            page.left_top(),
            page.right_top(),
            page.right_bottom(),
            page.left_bottom(),
        ];
        draw(ui, g, &frame, project);
        for s in plan.spaces.iter().filter(|s| !s.name.is_empty()) {
            let (a, b) = s
                .shape
                .iter()
                .fold((glam::Vec2::MAX, glam::Vec2::MIN), |(a, b), p| {
                    (a.min(*p), b.max(*p))
                });
            // Names stand beside a room, on the side where the page is empty.
            let west = b.x < plan.x - 20.;
            let (edge, off, align) = if west {
                (a.x, v(-12., 0.), RIGHT)
            } else {
                (b.x, v(12., 0.), LEFT)
            };
            let at = project(glam::vec2(edge, (a.y + b.y) * 0.5)) + off;
            ui.title(at, align, &s.name, 16., PALE);
            if let Some(w) = plan.wardens.iter().find(|w| w.kind == s.lair) {
                let below = g.snapshot.me.delve.as_ref();
                let fallen = below.is_some_and(|d| d.fallen.contains(&w.kind));
                let beast = &r.beasts[&w.kind];
                let (text, tone) = if fallen {
                    (format!("{} is at rest", beast.0), rgb(0xa59caa))
                } else {
                    (format!("{}, level {}", beast.0, beast.2), rgb(0xff9a80))
                };
                ui.label(at + v(0., 20.), align, text, 14.5, tone);
            }
        }
        let way = project(plan.exit);
        ui.label(way + v(12., 0.), LEFT, "Way out", 14., AQUA);
        let own = &g.snapshot.me.id;
        for a in g.actors.all.values() {
            if a.role == Role::Player && a.id != *own {
                let at = project(a.pos);
                ui.p().circle(at, 5., AQUA, (1.4, SHADE));
                ui.label(at + v(9., 0.), LEFT, &a.name, 14., AQUA);
            }
        }
        let face = v(g.driver.angle.sin(), g.driver.angle.cos());
        arrow(ui, project(g.driver.pos), face, 10., Color::WHITE);
    }
}
