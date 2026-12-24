//! Two trees side by side: what every member of the class may learn, and
//! what belongs to the chosen path. Three stand side by side in a row, and a
//! row opens once enough points lie above it.
use super::{hud::Hud, skin::*};
use crate::{
    content::{NodeKind, Specialization, Talent, grown},
    game::Game,
};
use serde_json::json;
use std::f32::consts::TAU;

/// Half the width of a talent where there is room for it.
const NODE: f32 = 23.;

impl Ink<'_> {
    /// An icon cut to a coin or an octagon. `half` keeps one side of it.
    pub fn coin(&self, icon: (&str, usize), at: Pos2, r: f32, sides: usize, half: f32, c: Color) {
        let (id, cols, rows) = self.sheet(icon.0);
        let cell = v((icon.1 % cols) as f32, (icon.1 / cols) as f32);
        let mut m = Mesh::with_texture(id);
        for i in 0..sides {
            let d = Vec2::angled(TAU * (i as f32 + 0.5) / sides as f32);
            let mut d = d * if sides == 8 { 1.06 } else { 1. };
            if half != 0. && d.x * half < 0. {
                d.x = 0.;
            }
            let uv = (cell + v(0.5, 0.5) + d * 0.46) / v(cols as f32, rows as f32);
            m.vertices.push(egui::epaint::Vertex {
                pos: at + d * r,
                uv: uv.to_pos2(),
                color: c,
            });
            if i >= 2 {
                m.add_triangle(0, i as u32 - 1, i as u32)
            }
        }
        self.p().add(m);
    }
    fn outline(&self, at: Pos2, r: f32, sides: usize, w: f32, c: Color) {
        let grow = if sides == 8 { 1.06 } else { 1. };
        let points = (0..sides)
            .map(|i| at + Vec2::angled(TAU * (i as f32 + 0.5) / sides as f32) * r * grow)
            .collect();
        self.p().add(Shape::closed_line(points, (w, c)));
    }
}

/// Passive nodes are round, spells square, and choices have eight corners.
fn node_icon(ui: &Ink,
    size: f32, node: &Talent, rank: u32, at: Pos2, light: Color, edge: Color) {
    let picture = (node.sheet.as_str(), node.icon);
    match node.kind {
        NodeKind::Active => {
            let r = Rect::from_center_size(at, Vec2::splat(size * 2. - 2.));
            let (id, cols, rows) = ui.sheet(picture.0);
            let cell = pt((picture.1 % cols) as f32, (picture.1 / cols) as f32);
            let uv = Rect::from_min_size(cell, v(1., 1.)).shrink(0.04);
            let size = v(cols as f32, rows as f32);
            let uv = Rect::from_min_max(
                (uv.min.to_vec2() / size).to_pos2(),
                (uv.max.to_vec2() / size).to_pos2(),
            );
            ui.flat(r.expand(3.), SHADE);
            ui.p().image(id, r, uv, light);
            ui.p()
                .rect_stroke(r.expand(1.5), 3., (2.4, edge), StrokeKind::Middle);
        }
        NodeKind::Passive => {
            ui.p().circle_filled(at, size + 2.5, SHADE);
            ui.coin(picture, at, size, 40, 0., light);
            ui.outline(at, size + 1., 40, 2.4, edge);
        }
        NodeKind::Choice => {
            ui.outline(at, size + 1., 8, 6., SHADE);
            if rank > 0 {
                let own = &node.options[rank as usize - 1];
                ui.coin((&own.sheet, own.icon), at, size + 1., 8, 0., light);
            } else {
                for (option, half) in node.options.iter().zip([-1., 1.]) {
                    ui.coin((&option.sheet, option.icon), at, size + 1., 8, half, light);
                }
                ui.line(at - v(0., size), at + v(0., size), 2., SHADE);
            }
            ui.outline(at, size + 2., 8, 2.4, edge);
        }
    }
}
fn describe(node: &Talent, rank: u32) -> (String, String) {
    if node.kind == NodeKind::Choice {
        let lines = node.options.iter().enumerate().map(|(i, option)| {
            let mark = if rank as usize == i + 1 { "◆ " } else { "" };
            let text = grown(&option.words, &option.values, 1);
            format!("{mark}{}\n{text}", option.name)
        });
        return (
            "Choose one of two".into(),
            lines.collect::<Vec<_>>().join("\n\n"),
        );
    }
    let now = grown(&node.words, &node.values, rank.max(1));
    if node.kind == NodeKind::Active {
        return ("New ability".into(), now);
    }
    let lead = format!("Rank {rank} of {}", node.max);
    if rank > 0 && rank < node.max {
        let next = grown(&node.words, &node.values, rank + 1);
        return (lead, format!("{now}\n\nNext rank\n{next}"));
    }
    (lead, now)
}
/// The painting of a class or a path behind its tree.
fn backdrop(ui: &Ink, pane: Rect, name: &str, tone: Color) {
    ui.p().rect_filled(pane.expand(1.5), 4., SHADE);
    let key: String = name.chars().filter(|c| c.is_alphabetic()).collect();
    if let Some(pic) = ui.art.kit.paths.get(&key.to_lowercase()) {
        // The strongest shapes stand high in the picture.
        let share = (pane.height() / pane.width()).min(1.);
        let uv = Rect::from_min_max(pt(0., (1. - share) * 0.3), pt(1., (1. - share) * 0.3 + share));
        ui.p().image(pic.id(), pane, uv, Color::WHITE);
        ui.gradient(pane, alpha(SHADE, 30), alpha(SHADE, 96), false);
    } else {
        ui.gradient(pane, alpha(tone, 40), alpha(tone, 8), false);
    }
    ui.gradient(
        Rect::from_min_size(pane.min, v(pane.width(), 46.)),
        alpha(SHADE, 190),
        alpha(SHADE, 0),
        false,
    );
    ui.border(pane, 1.6, BRASS);
}
/// Where the trees stand: the class on the left, the path on the right.
fn panes(room: Rect) -> [Rect; 2] {
    let top = room.top() + 66.;
    let wide = (room.width() - 12.) * 0.5;
    [0., 1.].map(|side| {
        Rect::from_min_max(
            pt(room.left() + side * (wide + 12.), top),
            pt(room.left() + side * (wide + 12.) + wide, room.bottom()),
        )
    })
}

impl Hud {
    pub(super) fn talent_page(&mut self, ui: &mut Ink, g: &mut Game, room: Rect) {
        let rules = ui.rules;
        let p = &g.snapshot.me;
        let path = p.path(rules);
        let class = &rules.classes[p.c];
        let points = p.points(rules);
        let locked = p.combat > 0.;
        let busy = locked || p.gather.is_some() || p.gcd > 0. || p.casting.is_some();
        let mut order = None;
        let paths = &rules.paths[p.c];
        // The ways to choose from, and what to do with a whole tree.
        let tools = 158.;
        let n = paths.len() as f32;
        let wide = ((room.width() - tools - 8. * n) / n).min(310.);
        for (spec, other) in paths.iter().enumerate() {
            let current = spec == p.spec;
            let tone = role_tone(&other.role);
            let at = v(spec as f32 * (wide + 8.), -4.);
            let card = Rect::from_min_size(room.min + at, v(wide, 60.));
            let res = ui.sense(card, false);
            let icon = super::book::plate(ui, card, current, res.hovered() && !busy);
            ui.icon(&other.sheet, other.icon, icon, tone);
            let state = if current { "your path" } else { "click to switch" };
            let note = format!("{}  ·  {state}", other.role);
            let name = if current { GOLD } else { PALE };
            super::book::caption_of(ui, card, icon, &other.name, &note, name, tone);
            let build = p.builds.get(&spec.to_string());
            let saved = if current {
                path.invested(&p.talents, 0) + path.invested(&p.talents, 1)
            } else {
                build.map_or(0, |b| other.invested(&b.talents, 0) + other.invested(&b.talents, 1))
            };
            let foot = if current {
                String::new()
            } else {
                "Switch outside combat. Every path keeps its own talents and its own keys.".into()
            };
            let lead = format!("{}  ·  {saved} talent points placed", other.role);
            ui.note(card, &other.name, lead, other.note.clone(), foot, tone);
            if !current && res.clicked() && !busy {
                order = Some(spec);
            }
        }
        if let Some(spec) = order {
            g.cancel_cast();
            g.view.auto = false;
            g.send(json!({"t":"specialize","id":spec}));
            self.refund = false;
            self.fork = None;
            return;
        }
        let spent = path.invested(&p.talents, 0) + path.invested(&p.talents, 1);
        let sample = box_at(room.right() - tools, room.top() - 4., tools, 28.);
        let open = points[0] + points[1] > 0;
        if ui.button(sample, "Suggested build", open, open && !locked) {
            g.send(json!({"t":"starter"}));
            g.sound.push("talent".into());
            self.refund = false;
        }
        let note = "Places every point you have in an order that works well while levelling. Your present choices are replaced. Points can always be moved again.";
        ui.hint(sample, "Suggested build", note, GOLD);
        let label = if self.refund { "Confirm reset" } else { "Reset talents" };
        let reset = sample.translate(v(0., 32.));
        if ui.button(reset, label, self.refund, !locked && spent > 0) {
            if self.refund {
                g.send(json!({"t":"respec","spec":g.snapshot.me.spec}))
            }
            self.refund = !self.refund;
        }
        if locked {
            ui.hint(reset, "In a fight", "Leave combat to change talents.", RED);
        }
        // Clicking anywhere else puts the two answers of a choice away.
        let pressed = ui.ui.input(|i| i.pointer.any_click());
        let mut taken = false;
        for (side, left) in points.into_iter().enumerate() {
            let pane = panes(room)[side];
            let (name, tone) = if side == 0 {
                (class.name.as_str(), hex(&class.color))
            } else {
                (path.name.as_str(), role_tone(&path.role))
            };
            backdrop(ui, pane, name, tone);
            ui.edged(pane.min + v(16., 20.), LEFT, name, serif(18.), GOLD);
            let text = match (locked, left) {
                (true, _) => "Leave combat to change talents".to_owned(),
                (_, 0) => "No points left".to_owned(),
                (_, 1) => "1 point to spend".to_owned(),
                (_, n) => format!("{n} points to spend"),
            };
            let c = match (locked, left) {
                (true, _) => RED,
                (_, 0) => MUTED,
                _ => GREEN,
            };
            ui.edged(pane.right_top() + v(-16., 20.), RIGHT, text, serif(15.), c);
            taken |= self.branch(ui, g, path, side, pane, left);
        }
        if let Some(id) = self.fork {
            taken |= self.answers(ui, g, path, id, room);
        }
        if pressed && !taken {
            self.fork = None
        }
    }
    /// How many steps a tree goes down, and how high one of them is.
    fn steps(side: usize, path: &Specialization, pane: Rect) -> (f32, f32) {
        let rows = path.tree.iter().filter(|n| n.side == side);
        let rows = rows.map(|n| n.y).max().unwrap_or(1) as f32;
        // Fewer rows stand closer to the middle instead of far apart.
        let free = pane.height() - if pane.height() < 400. { 106. } else { 124. };
        (rows, (free / rows).min(112.))
    }
    fn place(node: &Talent, path: &Specialization, pane: Rect) -> Pos2 {
        let (rows, step) = Self::steps(node.side, path, pane);
        let top = pane.top() + 38. + (pane.height() - 38. - step * rows - 18.) * 0.5;
        pt(
            pane.center().x + (node.x as f32 - 1.) * 164.,
            top + node.y as f32 * step,
        )
    }
    fn branch(
        &mut self,
        ui: &mut Ink,
        g: &mut Game,
        path: &Specialization,
        side: usize,
        pane: Rect,
        left: u32,
    ) -> bool {
        let (_, step) = Self::steps(side, path, pane);
        // On a small sheet the pictures shrink and leave the names their room.
        let size = (step * 0.29).clamp(16., NODE);
        let tight = step < 95.;
        let ranks = g.snapshot.me.talents.clone();
        let locked = g.snapshot.me.combat > 0.;
        let nodes: Vec<_> = path.tree.iter().filter(|n| n.side == side).collect();
        // The first closed gate says what it is waiting for.
        let shut = nodes.iter().filter(|n| path.missing(&ranks, n) > 0);
        if let Some(node) = shut.min_by_key(|n| n.y) {
            let y = Self::place(node, path, pane).y - size - if tight { 3.5 } else { 15. };
            let missing = path.missing(&ranks, node);
            let (a, b) = (pane.left() + 14., pane.right() - 14.);
            let mut x = a;
            while x < b {
                ui.line(pt(x, y), pt((x + 7.).min(b), y), 1.2, alpha(RIM, 125));
                x += 13.;
            }
            let (label, wide) = if tight {
                (format!("{missing} more"), 52.)
            } else {
                (format!("{missing} more to open"), 112.)
            };
            let plate = center(b + 4. - wide * 0.5, y, wide, 18.);
            ui.p().rect_filled(plate, 4., rgb(0x1d2433));
            ui.p()
                .rect_stroke(plate, 4., (1., BRASS), StrokeKind::Inside);
            ui.label(plate.center(), CENTER, label, 12.5, PALE);
        }
        let mut taken = false;
        for node in nodes {
            let at = Self::place(node, path, pane);
            let rect = Rect::from_center_size(at, Vec2::splat(size * 2. + 6.));
            let response = ui.sense(rect, false);
            let rank = ranks.get(node.id).copied().unwrap_or_default();
            let spent = node.spent(&ranks);
            let full = node.filled(&ranks);
            let open = path.open(&ranks, node);
            let ready = open && !full && left > 0 && !locked;
            let light = match (spent > 0, open) {
                (true, _) => Color::WHITE,
                (_, true) => Color::from_gray(186),
                _ => Color::from_gray(92),
            };
            let edge = if full {
                GOLD
            } else if ready {
                GREEN
            } else if spent > 0 {
                RIM
            } else {
                rgb(0x4a5363)
            };
            if ready {
                let beat = (g.time * 3.1 + node.x as f32).sin() * 0.5 + 0.5;
                for i in 1..4 {
                    let glow = alpha(GREEN, (46. * (0.4 + 0.6 * beat)) as u8 / i as u8);
                    ui.p().circle_filled(at, size + 3. + i as f32 * 3.2, glow);
                }
            }
            node_icon(ui, size, node, rank, at, light, edge);
            if response.hovered() {
                ui.p().circle_stroke(at, size + 6., (1.4, alpha(PALE, 190)));
            }
            let count = format!("{spent}/{}", node.max);
            let pill = center(at.x + size * 0.92, at.y + size * 0.7, 29., 17.);
            ui.p().rect_filled(pill, 6., SHADE);
            ui.p().rect_stroke(pill, 6., (1., edge), StrokeKind::Inside);
            ui.title(
                pill.center(),
                CENTER,
                count,
                12.,
                if spent > 0 { GOLD } else { MUTED },
            );
            let (lead, text) = describe(node, rank);
            let missing = path.missing(&ranks, node);
            let foot = if locked {
                "Leave combat to change talents."
            } else if missing > 0 {
                "Spend more points in the rows above."
            } else if node.kind == NodeKind::Choice {
                "Click to choose  ·  Right-click takes it back"
            } else if full {
                "Right-click takes a point back"
            } else if left == 0 {
                "No points left"
            } else {
                "Click to spend a point"
            };
            let color = if spent > 0 { GOLD } else { PALE };
            // With this few in a row every name fits beneath its picture.
            let words = match (node.kind, rank) {
                (NodeKind::Choice, 1..) => node.options[rank as usize - 1].name.clone(),
                _ => node.name.clone(),
            };
            let tone = if spent > 0 {
                GOLD
            } else if open {
                PALE
            } else {
                rgb(0x9298a3)
            };
            let long = ui.width(&words, body(13.5)).max(1.);
            let font = body(13.5 * (156. / long).min(1.));
            let below = size + if tight { 12.5 } else { 16. };
            ui.edged(at + v(0., below), CENTER, words, font, tone);
            ui.note(rect, &node.name, lead, text, foot.into(), color);
            if response.clicked() {
                taken = true;
                self.refund = false;
                if node.kind == NodeKind::Choice && (ready || spent > 0) && !locked {
                    let shown = self.fork == Some(node.id);
                    self.fork = (!shown).then_some(node.id);
                    g.sound.push("click".into());
                } else if ready {
                    self.fork = None;
                    g.take_talent(ui.rules, node.id, None);
                }
            }
            if response.secondary_clicked() && spent > 0 && !locked {
                taken = true;
                self.fork = None;
                g.send(json!({"t":"untalent","id":node.id,"spec":g.snapshot.me.spec}));
                g.sound.push("click".into());
            }
        }
        taken
    }
    /// Both answers of a choice, side by side above their node.
    fn answers(
        &mut self,
        ui: &mut Ink,
        g: &mut Game,
        path: &Specialization,
        id: usize,
        r: Rect,
    ) -> bool {
        let Some(node) = path.tree.get(id).filter(|n| n.kind == NodeKind::Choice) else {
            self.fork = None;
            return false;
        };
        let pane = panes(r)[node.side];
        let at = Self::place(node, path, pane);
        let rank = g.snapshot.me.talents.get(id).copied().unwrap_or_default();
        let (w, h) = (222., 134.);
        let x = at.x.clamp(pane.left() + w + 10., pane.right() - w - 10.);
        let board = center(x, at.y - NODE - h * 0.5 - 13., w * 2. + 12., h);
        ui.tip = None;
        ui.block(board);
        ui.leather(board, Color::WHITE, rgb(0xb9bcc6));
        ui.frame(board);
        for (i, option) in node.options.iter().enumerate() {
            let card = Rect::from_min_size(board.min + v(6. + i as f32 * w, 6.), v(w, h - 12.));
            let response = ui.sense(card.shrink(2.), false);
            let chosen = rank as usize == i + 1;
            if response.hovered() || chosen {
                ui.flat(
                    card.shrink(2.),
                    alpha(if chosen { GOLD } else { GREEN }, 32),
                );
            }
            let icon = Rect::from_min_size(card.min + v(9., 9.), v(38., 38.));
            ui.icon(
                &option.sheet,
                option.icon,
                icon,
                if chosen { GOLD } else { RIM },
            );
            let color = if chosen { GOLD } else { PALE };
            ui.wrap(
                card.min + v(56., 17.),
                w - 64.,
                &option.name,
                serif(15.),
                color,
            );
            let text = grown(&option.words, &option.values, 1);
            ui.wrap(card.min + v(10., 54.), w - 20., text, body(13.2), WHITE);
            if response.clicked() {
                self.fork = None;
                if !chosen {
                    g.take_talent(ui.rules, id, Some(i as u32 + 1))
                }
                return true;
            }
        }
        ui.under(board)
    }
}
