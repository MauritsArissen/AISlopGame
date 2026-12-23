//! Two trees side by side: what every member of the class may learn, and
//! what belongs to the chosen specialization. Lines lead down from node to
//! node and light up as the points are spent.
use super::{hud::Hud, skin::*};
use crate::{
    content::{NodeKind, Specialization, Talent, grown},
    game::Game,
};
use serde_json::json;
use std::f32::consts::{PI, TAU};

const NODE: f32 = 23.;

impl Ink<'_> {
    fn sheet(&self, name: &str) -> (TextureId, usize, usize) {
        match name {
            "spells" => (self.art.spells.id(), 5, 4),
            "heroics" => (self.art.heroics.id(), 4, 4),
            "arts" => (self.art.arts.id(), 4, 4),
            _ => {
                let key = if name.is_empty() { "items" } else { name };
                let (image, side) = &self.art.catalog[key];
                (image.id(), *side, *side)
            }
        }
    }
    /// An icon cut to a coin or an octagon. `half` keeps one side of it.
    fn coin(&self, icon: (&str, usize), at: Pos2, r: f32, sides: usize, half: f32, c: Color) {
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
fn node_icon(ui: &Ink, node: &Talent, rank: u32, at: Pos2, light: Color, edge: Color) {
    let picture = (node.sheet.as_str(), node.icon);
    match node.kind {
        NodeKind::Active => {
            let r = Rect::from_center_size(at, Vec2::splat(NODE * 2. - 2.));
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
            ui.p().circle_filled(at, NODE + 2.5, SHADE);
            ui.coin(picture, at, NODE, 40, 0., light);
            ui.outline(at, NODE + 1., 40, 2.4, edge);
        }
        NodeKind::Choice => {
            ui.outline(at, NODE + 1., 8, 6., SHADE);
            if rank > 0 {
                let own = &node.options[rank as usize - 1];
                ui.coin((&own.sheet, own.icon), at, NODE + 1., 8, 0., light);
            } else {
                for (option, half) in node.options.iter().zip([-1., 1.]) {
                    ui.coin((&option.sheet, option.icon), at, NODE + 1., 8, half, light);
                }
                ui.line(at - v(0., NODE), at + v(0., NODE), 2., SHADE);
            }
            ui.outline(at, NODE + 2., 8, 2.4, edge);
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
        return ("New spell".into(), now);
    }
    let lead = format!("Rank {rank} of {}", node.max);
    if rank > 0 && rank < node.max {
        let next = grown(&node.words, &node.values, rank + 1);
        return (lead, format!("{now}\n\nNext rank\n{next}"));
    }
    (lead, now)
}
/// Rings and rays behind a tree, in the light of its class.
fn backdrop(ui: &Ink, pane: Rect, tone: Color, turn: f32) {
    ui.gradient(pane, rgb(0x141b28), rgb(0x0b0f18), false);
    ui.gradient(pane, alpha(tone, 19), alpha(tone, 3), false);
    let clip = ui.p().with_clip_rect(pane);
    let heart = pane.center() + v(0., 12.);
    for (r, w) in [(252., 1.4), (238., 0.8), (168., 1.), (82., 1.2)] {
        clip.circle_stroke(heart, r, (w, alpha(tone, 21)));
    }
    for i in 0..24 {
        let d = Vec2::angled(TAU * i as f32 / 24. + turn);
        let (a, b) = if i % 3 == 0 {
            (86., 234.)
        } else {
            (172., 234.)
        };
        clip.line_segment([heart + d * a, heart + d * b], (1., alpha(tone, 15)));
    }
    ui.border(pane, 1., alpha(RIM, 120));
}

impl Hud {
    pub(super) fn talent_page(&mut self, ui: &mut Ink, g: &mut Game, r: Rect) {
        let rules = ui.rules;
        let p = &g.snapshot.me;
        let path = p.path(rules);
        let class = &rules.classes[p.c];
        let points = p.points(rules);
        let locked = p.combat > 0.;
        let busy = locked || p.gather.is_some() || p.gcd > 0. || p.casting.is_some();
        let mut order = None;
        for (spec, other) in rules.paths[p.c].iter().enumerate() {
            let current = spec == p.spec;
            let tone = role_tone(&other.role);
            let card = Rect::from_min_size(r.min + v(20. + spec as f32 * 575., 74.), v(565., 65.));
            let response = ui.sense(card, false);
            let hover = response.hovered() && !current && !busy;
            let top = if current || hover { 0x32465a } else { 0x222a36 };
            ui.gradient(card, rgb(top), rgb(0x121825), true);
            let edge = if current || hover { tone } else { BRASS };
            ui.border(card, if current { 1.8 } else { 1. }, edge);
            let icon = Rect::from_min_size(card.min + v(9., 9.), v(47., 47.));
            ui.icon(&other.sheet, other.icon, icon, tone);
            let name = if current { GOLD } else { PALE };
            ui.title(card.min + v(66., 17.), LEFT, &other.name, 18., name);
            let state = if current { "Active" } else { "Click to switch" };
            let text = format!("{}   ·   {state}", other.role);
            ui.label(card.right_top() + v(-12., 17.), RIGHT, text, 14.5, tone);
            let dim = if current { PALE } else { MUTED };
            ui.wrap(card.min + v(66., 29.), 488., &other.note, body(12.8), dim);
            if !current {
                let saved =
                    other.invested(&p.reserve_talents, 0) + other.invested(&p.reserve_talents, 1);
                ui.hint(
                    card,
                    &other.name,
                    format!(
                        "{}  ·  {saved} talent points placed\n\nSwitch outside combat. Each specialization remembers its own talents. Gear, ranks and shortcuts stay with you.",
                        other.role
                    ),
                    tone,
                );
                if response.clicked() && !busy {
                    order = Some(spec);
                }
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
        // Clicking anywhere else puts the two answers of a choice away.
        let pressed = ui.ui.input(|i| i.pointer.any_click());
        let mut taken = false;
        for (side, left) in points.into_iter().enumerate() {
            let pane =
                Rect::from_min_size(r.min + v(20. + side as f32 * 575., 147.), v(565., 507.));
            let (name, tone) = if side == 0 {
                (class.name.as_str(), hex(&class.color))
            } else {
                (path.name.as_str(), role_tone(&path.role))
            };
            backdrop(ui, pane, tone, (g.time * 0.02) % PI);
            ui.title(pane.min + v(15., 19.), LEFT, name, 18., tone);
            let text = match left {
                0 => "No points left".to_owned(),
                1 => "1 point to spend".to_owned(),
                n => format!("{n} points to spend"),
            };
            let color = if left > 0 { GREEN } else { MUTED };
            ui.title(pane.right_top() + v(-15., 19.), RIGHT, text, 16., color);
            taken |= self.branch(ui, g, path, side, pane, left);
        }
        if let Some(id) = self.fork {
            taken |= self.answers(ui, g, path, id, r);
        }
        if pressed && !taken {
            self.fork = None
        }
        let spent =
            path.invested(&g.snapshot.me.talents, 0) + path.invested(&g.snapshot.me.talents, 1);
        let y = r.bottom() - 49.;
        let sample = box_at(r.left() + 20., y, 212., 37.);
        if ui.button(
            sample,
            "Suggested build",
            points[0] + points[1] > 0,
            !locked,
        ) {
            g.send(json!({"t":"starter"}));
            g.sound.push("talent".into());
            self.refund = false;
        }
        ui.hint(
            sample,
            "Suggested build",
            "Places every point you have in an order that works well while levelling. Your present choices are replaced. Points can always be moved again.",
            GOLD,
        );
        let label = if self.refund {
            "Confirm reset"
        } else {
            "Reset talents"
        };
        let reset = box_at(r.left() + 242., y, 180., 37.);
        if ui.button(reset, label, self.refund, !locked && spent > 0) {
            if self.refund {
                g.send(json!({"t":"respec","spec":g.snapshot.me.spec}))
            }
            self.refund = !self.refund;
        }
        let help = if locked {
            "Leave combat to change talents."
        } else {
            "Left-click spends a point   ·   Right-click takes it back"
        };
        ui.label(
            pt(r.right() - 24., y + 19.),
            RIGHT,
            help,
            15.5,
            if locked { RED } else { MUTED },
        );
    }
    fn place(node: &Talent, path: &Specialization, pane: Rect) -> Pos2 {
        let rows = path.tree.iter().filter(|n| n.side == node.side);
        let rows = rows.map(|n| n.y).max().unwrap_or(1);
        pt(
            pane.center().x + (node.x as f32 - 2.) * 103.,
            pane.top() + 64. + node.y as f32 * 398. / rows as f32,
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
        let ranks = g.snapshot.me.talents.clone();
        let locked = g.snapshot.me.combat > 0.;
        let nodes: Vec<_> = path.tree.iter().filter(|n| n.side == side).collect();
        for node in &nodes {
            let to = Self::place(node, path, pane);
            for &id in &node.from {
                let parent = &path.tree[id];
                let from = Self::place(parent, path, pane);
                let d = (to - from).normalized();
                let (a, b) = (from + d * (NODE + 4.), to - d * (NODE + 4.));
                let done = parent.filled(&ranks);
                let own = done && node.spent(&ranks) > 0;
                ui.line(a, b, 6., alpha(SHADE, 235));
                let c = if own {
                    GOLD
                } else if done && path.missing(&ranks, node) == 0 {
                    rgb(0x5fbf80)
                } else {
                    rgb(0x414b5b)
                };
                ui.line(a, b, if own { 3. } else { 2. }, c);
                if own {
                    let u = (g.time * 0.45 + id as f32 * 0.37).fract();
                    ui.p().circle_filled(a.lerp(b, u), 2.6, WHITE);
                }
            }
        }
        // The first closed gate says what it is waiting for.
        let shut = nodes.iter().filter(|n| path.missing(&ranks, n) > 0);
        if let Some(node) = shut.min_by_key(|n| n.y) {
            let y = Self::place(node, path, pane).y - NODE - 13.;
            let missing = path.missing(&ranks, node);
            let (a, b) = (pane.left() + 14., pane.right() - 14.);
            let mut x = a;
            while x < b {
                ui.line(pt(x, y), pt((x + 7.).min(b), y), 1.2, alpha(RIM, 125));
                x += 13.;
            }
            let label = format!("{missing} more to open");
            let plate = center(b - 54., y, 112., 19.);
            ui.p().rect_filled(plate, 4., rgb(0x1d2433));
            ui.p()
                .rect_stroke(plate, 4., (1., BRASS), StrokeKind::Inside);
            ui.label(plate.center(), CENTER, label, 12.5, PALE);
        }
        let mut taken = false;
        for node in nodes {
            let at = Self::place(node, path, pane);
            let rect = Rect::from_center_size(at, Vec2::splat(NODE * 2. + 6.));
            let response = ui.sense(rect, false);
            let rank = ranks.get(node.id).copied().unwrap_or_default();
            let spent = node.spent(&ranks);
            let full = node.filled(&ranks);
            let open = path.open(&ranks, node);
            let ready = open && !full && left > 0 && !locked;
            let light = match (spent > 0, open) {
                (true, _) => Color::WHITE,
                (_, true) => Color::from_gray(186),
                _ => Color::from_gray(74),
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
                    ui.p().circle_filled(at, NODE + 3. + i as f32 * 3.2, glow);
                }
            }
            node_icon(ui, node, rank, at, light, edge);
            if response.hovered() {
                ui.p().circle_stroke(at, NODE + 6., (1.4, alpha(PALE, 190)));
            }
            let count = format!("{spent}/{}", node.max);
            let pill = center(at.x + NODE * 0.72, at.y + NODE * 0.86, 29., 17.);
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
            } else if !path.linked(&ranks, node) {
                "Finish a talent that leads here first."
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
        let pane = Rect::from_min_size(
            r.min + v(20. + node.side as f32 * 575., 147.),
            v(565., 507.),
        );
        let at = Self::place(node, path, pane);
        let rank = g.snapshot.me.talents.get(id).copied().unwrap_or_default();
        let (w, h) = (222., 134.);
        let x = at.x.clamp(pane.left() + w + 10., pane.right() - w - 10.);
        let board = center(x, at.y - NODE - h * 0.5 - 13., w * 2. + 12., h);
        ui.tip = None;
        ui.panel(board);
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
