use super::{
    controller::Panel,
    hud::Hud,
    skin::*,
    units::{arrow, regard_tone},
};
use crate::{
    content::{Quest, Rules},
    game::{Game, actors::Role},
    terrain::Terrain,
};
use egui::epaint::Vertex;
use std::f32::consts::TAU;

mod bellhaven;
mod tollgrave;

fn local(g: &Game, center: Pos2, p: glam::Vec2, scale: f32) -> Pos2 {
    let d = p - g.driver.pos;
    center + v(d.x, d.y) * scale
}
fn radar(ui: &Ink, g: &Game, at: Pos2, r: f32) {
    let local_map = g.driver.pos.abs().max_element() < 81.;
    let mut m = Mesh::with_texture(if local_map {
        ui.art.bellhaven.id()
    } else {
        ui.art.chimevale.id()
    });
    for i in 0..96 {
        let dir = Vec2::angled(TAU * (i as f32) / 96.);
        let world = ui.rules.bounds;
        let at_world = g.driver.pos + glam::vec2(dir.x, dir.y) * 29.;
        let p = if local_map {
            bellhaven::coordinates(at_world)
        } else {
            (at_world - world.origin()) / world.span()
        };
        let uv = pt(p.x, p.y);
        m.vertices.push(Vertex {
            pos: at + dir * r,
            uv,
            color: Color::WHITE,
        });
        if i >= 2 {
            m.add_triangle(0, i - 1, i)
        }
    }
    ui.p().add(m);
}
fn pin(ui: &Ink, pos: Pos2, color: Color) {
    ui.p().circle(pos, 5., color, (1.6, SHADE));
    ui.line(pos + v(0., 3.), pos + v(0., 12.), 2., SHADE);
    ui.line(pos + v(0., 3.), pos + v(0., 10.), 1.1, color);
}
fn trail_dots(
    ui: &Ink,
    path: &[glam::Vec2],
    color: Color,
    project: impl Fn(glam::Vec2) -> Pos2,
    inside: impl Fn(Pos2) -> bool,
) {
    let mut previous = None;
    // Keep the cadence stable as the leading points pass below the player.
    for &at in path.iter().rev() {
        let pos = project(at);
        if !inside(pos) || previous.is_some_and(|p| pos.distance_sq(p) < 50.) {
            continue;
        }
        ui.p().circle(pos, 2.25, color, (1., alpha(SHADE, 214)));
        previous = Some(pos);
    }
}
impl Hud {
    pub fn update_trail(&mut self, g: &Game, r: &Rules, t: &Terrain) {
        let goal = if g.options.show_trail && !t.vault.contains(g.driver.pos) {
            g.view
                .pin
                .or_else(|| g.tracked(r).and_then(|q| g.goals(r, q).into_iter().next()))
        } else {
            None
        };
        self.trail.update(&t.trails, g.driver.pos, goal);
    }
    pub fn mini(&mut self, ui: &mut Ink, g: &mut Game, t: &Terrain) {
        let x = ui.screen.right() - 145.;
        let p = pt(x, 160.);
        let radius = 98.;
        let map = Rect::from_center_size(p, Vec2::splat(2. * radius + 16.));
        let button = ui.sense(map, false);
        let title = center(x, 34., 283., 36.);
        ui.gradient(
            title,
            Color::from_black_alpha(54),
            Color::from_black_alpha(156),
            false,
        );
        let z = &ui.rules.zones[t.at(g.driver.pos).zone()];
        let district = ui
            .rules
            .districts
            .iter()
            .find(|(_, x, z, r, _)| g.driver.pos.distance_squared(glam::vec2(*x, *z)) < r * r);
        let below = t.vault.contains(g.driver.pos);
        let hall = t.vault.hall(g.driver.pos).filter(|_| below);
        let location = hall
            .map(|s| s.name.as_str())
            .or_else(|| bellhaven::venue(ui.rules, t.room(g.driver.pos)))
            .or_else(|| bellhaven::neighborhood(g.driver.pos))
            .unwrap_or_else(|| district.map_or(z.0.as_str(), |d| d.0.as_str()));
        ui.title(
            title.center(),
            CENTER,
            location,
            if location.len() > 20 { 17. } else { 20. },
            GOLD,
        );
        for (r, c) in [(9., SHADE), (7., BRASS), (5., RIM), (3., SHADE)] {
            ui.p().circle_filled(p, radius + r, c);
        }
        if below {
            tollgrave::radar(ui, g, p, radius);
        } else {
            radar(ui, g, p, radius);
        }
        let color = if g.view.pin.is_some() { AQUA } else { GOLD };
        trail_dots(
            ui,
            self.trail.points(),
            color,
            |v| local(g, p, v, radius / 29.),
            |q| q.distance(p) < radius - 6.,
        );
        ui.p().circle_stroke(p, radius + 6., (1., GOLD));
        ui.p()
            .circle_stroke(p, radius - 3., (6., Color::from_black_alpha(65)));
        for i in 0..48 {
            let d = Vec2::angled(TAU * i as f32 / 48.);
            ui.line(
                p + d * (radius + 6.),
                p + d * (radius + if i % 3 == 0 { 2. } else { 4.5 }),
                1.,
                SHADE,
            );
        }
        for a in g.actors.all.values() {
            if a.local_guide
                || a.id == g.snapshot.me.id
                || !a.active()
                || a.pos.distance(g.driver.pos) > 27.
            {
                continue;
            }
            let q = local(g, p, a.pos, radius / 29.);
            let (size, c) = match a.role {
                Role::Npc => {
                    if let Some(mark) = Quest::mark(&g.snapshot.me, ui.rules, &a.id) {
                        ui.title(q, CENTER, mark, 16., rgb(0xffe055));
                        continue;
                    }
                    if ui.rules.couriers.iter().any(|n| n.id == a.id) {
                        let card = center(q.x, q.y, 13., 10.);
                        ui.flat(card, GOLD);
                        ui.border(card, 1., SHADE);
                        for edge in [card.left_top(), card.right_top()] {
                            ui.line(edge, q + v(0., 2.), 1., SHADE);
                        }
                        continue;
                    }
                    (3.3, GREEN)
                }
                Role::Player => (3.7, AQUA),
                Role::Resource(_) => (2.5, PALE),
                Role::Foe => (2.8, regard_tone(g.regard(a, ui.rules))),
                Role::Waystone => (4.5, AQUA),
                _ => continue,
            };
            ui.p().circle(q, size, c, (1., SHADE));
        }
        let goal = g.view.pin.or_else(|| {
            g.tracked(ui.rules)
                .and_then(|q| g.goals(ui.rules, q).into_iter().next())
        });
        if let Some(to) = goal {
            let pos = local(g, p, to, radius / 29.);
            let c = if g.view.pin.is_some() { AQUA } else { GOLD };
            if pos.distance(p) > radius - 6. {
                let dir = (pos - p).normalized();
                arrow(ui, p + dir * (radius - 6.), dir, 8., c)
            } else if g.view.pin.is_some() {
                pin(ui, pos, c)
            } else {
                ui.p().circle_stroke(pos, 8., (1.7, c));
            }
        }
        arrow(
            ui,
            p,
            v(g.driver.angle.sin(), g.driver.angle.cos()),
            10.,
            Color::WHITE,
        );
        let north = p - v(0., radius + 3.);
        ui.p().circle(north, 11., SHADE, (1., GOLD));
        ui.title(north, CENTER, "N", 13., PALE);
        let dial = center(x, 260., 62., 22.);
        ui.p().rect_filled(dial, 9., Color::from_black_alpha(205));
        ui.p()
            .rect_stroke(dial, 9., (1., GOLD), egui::StrokeKind::Inside);
        ui.label(dial.center(), CENTER, g.clock.face(), 14., PALE);
        ui.hint(
            dial,
            "Greenwich Mean Time",
            "The sun over the realm keeps the real hour. High noon is at 12:00 GMT.",
            GOLD,
        );
        let status = center(x, 284., 215., 23.);
        ui.p().rect_filled(status, 9., Color::from_black_alpha(150));
        ui.label(
            status.center(),
            CENTER,
            format!(
                "{}  ·  {} online  ·  {:.0} ms",
                g.connection_name(),
                g.population,
                g.ping
            ),
            14.,
            PALE,
        );
        if button.clicked() {
            self.toggle(g, Panel::Map)
        }
    }
    pub fn objectives(&mut self, ui: &mut Ink, g: &mut Game) {
        let w = ui.screen.right();
        let rect = box_at(w - 309., 335., 291., 165.);
        let p = &g.snapshot.me;
        if let Some(q) = g.tracked(ui.rules) {
            let mut lines = vec![];
            if let Some(counts) = p.active.get(&q.id).filter(|_| !q.ready(p)) {
                for (i, _) in q.labels.iter().enumerate() {
                    let label = q.objective_label(i, ui.rules, p);
                    let max = q.objectives[i].2;
                    lines.push((
                        format!("{}   {}/{}", label, counts[i], max),
                        counts[i] >= max,
                    ))
                }
            } else if let Some(n) = ui.rules.npc(if q.ready(p) { &q.to } else { &q.from }) {
                lines.push((format!("Speak to {}", n.name), false))
            }
            let area = box_at(
                rect.left(),
                rect.top(),
                rect.width(),
                125. + lines
                    .iter()
                    .map(|(line, _)| {
                        ui.p().layout(line.clone(), body(15.), WHITE, 259.).size().y + 5.
                    })
                    .sum::<f32>(),
            );
            ui.gradient(area, alpha(SHADE, 109), alpha(SHADE, 158), true);
            let a = area.min;
            ui.title(a + v(15., 20.), LEFT, "Quests", 20., GOLD);
            ui.label(area.right_top() + v(-12., 20.), RIGHT, "[L]", 14., PALE);
            ui.rule(a.x + 2., a.y + 41., area.width() - 4.);
            ui.title(a + v(15., 63.), LEFT, &q.title, 17., GOLD);
            let mut y = a.y + 78.;
            for (label, done) in lines {
                y = ui.wrap(
                    pt(a.x + 18., y),
                    259.,
                    label,
                    body(15.),
                    if done { GREEN } else { WHITE },
                ) + 5.;
            }
            y += 7.;
            if let Some(to) = g
                .view
                .pin
                .or_else(|| g.goals(ui.rules, q).into_iter().next())
            {
                let (s, c) = g.view.yaw.sin_cos();
                let delta = to - g.driver.pos;
                let d = v(delta.x * c - delta.y * s, delta.x * s + delta.y * c);
                let col = if g.view.pin.is_some() { AQUA } else { GOLD };
                arrow(ui, pt(a.x + 23., y + 7.), d, 8., col);
                ui.label(
                    pt(a.x + 41., y + 7.),
                    LEFT,
                    format!(
                        "{:.0} m{}",
                        d.length(),
                        if g.view.pin.is_some() {
                            "  ·  Pin"
                        } else {
                            ""
                        }
                    ),
                    16.,
                    col,
                );
            }
            if ui.sense(area, false).clicked() {
                self.toggle(g, Panel::Journal)
            }
        }
    }
    pub fn map(&mut self, ui: &mut Ink, g: &mut Game) {
        if ui.rules.vault.contains(g.driver.pos) {
            return self.cellar(ui, g);
        }
        let world = ui.rules.bounds;
        let ratio = world.span().x / world.span().y;
        let width = (ui.screen.width() - 94.)
            .min((ui.screen.height() - 158.) * ratio)
            .clamp(580., 1530.);
        let sheet = v(width, width / ratio);
        let box_ = super::layout::window(
            ui,
            &mut g.options,
            Panel::Map,
            Rect::from_center_size(ui.screen.center(), sheet + v(48., 116.)),
        );
        ui.panel(box_);
        ui.title(
            box_.center_top() + v(0., 32.),
            CENTER,
            if self.town_map {
                "Bellhaven"
            } else {
                "The Everchime Atlas"
            },
            26.,
            GOLD,
        );
        if ui.button(
            box_at(box_.right() - 51., box_.top() + 16., 34., 32.),
            "×",
            false,
            true,
        ) {
            self.open(g, Panel::None);
            return;
        }
        if ui.button(
            box_at(box_.left() + 24., box_.top() + 16., 151., 33.),
            if self.town_map {
                "World atlas"
            } else {
                "Bellhaven"
            },
            false,
            true,
        ) {
            self.town_map = !self.town_map;
        }
        let toggle = box_at(box_.right() - 224., box_.top() + 16., 151., 33.);
        if ui.button(
            toggle,
            if g.options.show_trail {
                "Hide trail"
            } else {
                "Show trail"
            },
            false,
            true,
        ) {
            g.options.show_trail = !g.options.show_trail;
            g.options.save();
        }
        ui.hint(
            toggle,
            "Travel trail",
            "Follow the dots to your pin or tracked quest. Favors roads and bridges.",
            GOLD,
        );
        let map = Rect::from_center_size(box_.center() + v(0., 5.), sheet);
        if self.town_map {
            self.bellhaven(ui, g, map);
            return;
        }
        let res = ui.sense(map, true);
        let mut span = world.span().x;
        let clamp_view = |p: glam::Vec2, zoom: f32| {
            let margin = world.span() * (0.5 / zoom);
            p.clamp(world.origin() + margin, world.end() - margin)
        };
        self.map_center = clamp_view(self.map_center, self.zoom);
        if let Some(at) = ui.pointer.filter(|p| map.contains(*p)) {
            let delta = at - map.center();
            let relative = glam::vec2(delta.x, delta.y) * (span / map.width());
            let old = self.zoom;
            let wheel = ui.ui.input(|i| i.raw_scroll_delta.y);
            self.zoom = (old * (wheel * 0.0038).exp()).clamp(1., 38.);
            self.map_center += relative * (old.recip() - self.zoom.recip());
            if res.dragged() {
                let d = res.drag_motion();
                self.map_center -= glam::vec2(d.x, d.y) * (span / self.zoom / map.width())
            }
            self.map_center = clamp_view(self.map_center, self.zoom);
            if res.clicked() {
                let v = self.map_center + relative / self.zoom;
                g.view.pin = Some(v.clamp(world.origin(), world.end()))
            }
            if res.secondary_clicked() {
                g.view.pin = None
            }
        }
        span /= self.zoom;
        let transform = |p: glam::Vec2| {
            let d = (p - self.map_center) * (map.width() / span);
            map.center() + v(d.x, d.y)
        };
        let middle = (self.map_center - world.origin()) / world.span();
        let uv = Rect::from_center_size(pt(middle.x, middle.y), Vec2::splat(self.zoom.recip()));
        ui.p().image(ui.art.chimevale.id(), map, uv, Color::WHITE);
        if self.zoom > 9. {
            let square = Rect::from_min_max(
                transform(glam::Vec2::splat(-112.)),
                transform(glam::Vec2::splat(112.)),
            );
            if square.intersects(map) {
                ui.p().with_clip_rect(map).image(
                    ui.art.bellhaven.id(),
                    square,
                    UV,
                    Color::from_white_alpha(((self.zoom - 9.) * 42.).min(255.) as u8),
                );
            }
        }
        ui.border(map.expand(3.), 2., RIM);
        let scale_distance = [1000., 500., 200., 100., 50., 20., 10.]
            .into_iter()
            .find(|d| d * map.width() / span <= 148.)
            .unwrap_or(10.);
        let length = scale_distance * map.width() / span;
        let at = map.left_bottom() + v(20., -14.);
        for (size, c) in [(4., SHADE), (1.6, PALE)] {
            ui.line(at, at + v(length, 0.), size, c);
            for k in [0., 0.5, 1.] {
                let end = at + v(k * length, 0.);
                ui.line(end, end - v(0., 6.), size, c);
            }
        }
        ui.label(
            at + v(length * 0.5, -17.),
            CENTER,
            format!("{scale_distance:.0} m"),
            13.,
            PALE,
        );
        let inside = map.shrink(11.);
        // At valley scale, a few pixels can put a pin on the wrong side
        // of a river. Prefer a nearby symbol when clicking on a place.
        let mut pick = None;
        let mut gap = 9. * 9.;
        let click = ui.pointer.filter(|_| res.clicked());
        let mut snap = |p: glam::Vec2| {
            if let Some(at) = click {
                let d = transform(p).distance_sq(at);
                if d < gap {
                    pick = Some(p);
                    gap = d
                }
            }
        };
        if g.options.show_trail {
            let color = if g.view.pin.is_some() { AQUA } else { GOLD };
            trail_dots(ui, self.trail.points(), color, transform, |p| {
                inside.contains(p)
            })
        }
        // Reveal local names and activities as individual sites separate.
        let valley = self.zoom < 2.1;
        let caption = |ui: &Ink, p: Pos2, text: &str, size: f32, color: Color| {
            let glyphs = ui.p().layout_no_wrap(text.into(), serif(size), color);
            let off = p - glyphs.size() * 0.5;
            for d in [v(1., 1.), v(-1., 1.), v(-1., -1.), v(1., -1.), v(0., 2.)] {
                ui.p().galley_with_override_text_color(
                    off + d,
                    glyphs.clone(),
                    alpha(rgb(0x291714), 183),
                );
            }
            ui.p().galley(off, glyphs, color)
        };
        if valley {
            for (name, x, z, grade) in &ui.rules.regions {
                let pos = transform(glam::vec2(*x, *z));
                let size = if width > 1100. { 20. } else { 16. };
                let length = ui
                    .p()
                    .layout_no_wrap(name.into(), serif(size), PALE)
                    .size()
                    .x;
                if !inside.shrink2(v(length * 0.5 + 3., 26.)).contains(pos) {
                    continue;
                }
                caption(ui, pos, name, size, PALE);
                caption(ui, pos + v(0., size), &format!("Lv. {grade}"), 14., GOLD)
            }
        }
        if !valley {
            if self.zoom >= 3.8 {
                for (name, x, z, _, level) in &ui.rules.districts {
                    if *level == 0 {
                        continue;
                    }
                    let pos = transform(glam::vec2(*x, *z));
                    if inside.shrink2(v(80., 38.)).contains(pos) {
                        caption(ui, pos - v(0., 28.), name, 16., PALE);
                        caption(ui, pos - v(0., 11.), &format!("Lv. {level}"), 13., GOLD);
                    }
                }
            }
            for site in &ui.rules.camps {
                let pos = transform(site.pos());
                if !inside.contains(pos) || (!site.boss && self.zoom < 6.5) {
                    continue;
                }
                snap(site.pos());
                let kind = &ui.rules.beasts[&site.species];
                let size = if site.boss { 7. } else { 4. };
                let tint = if site.boss {
                    rgb(0x9d1c26)
                } else {
                    rgb(0x8e4633)
                };
                ui.p().circle(pos, size, tint, (1.2, SHADE));
                if site.boss {
                    ui.gem(pos, 4., GOLD);
                }
                ui.hint(
                    center(pos.x, pos.y, 18., 18.),
                    &kind.0,
                    format!(
                        "Level {} {}",
                        kind.2,
                        if site.boss {
                            " ·  Named foe"
                        } else {
                            " ·  Hunting ground"
                        }
                    ),
                    RED,
                );
            }
            if self.zoom > 9. {
                for site in &ui.rules.landmarks {
                    let pos = transform(site.pos());
                    if !inside.contains(pos) {
                        continue;
                    }
                    snap(site.pos());
                    ui.gem(pos, 5., GOLD);
                    ui.hint(center(pos.x, pos.y, 14., 14.), &site.name, "Landmark", GOLD);
                }
            }
        }
        if g.snapshot.me.buffs.contains_key("survey") || g.snapshot.me.buffs.contains_key("seedbag")
        {
            for (i, s) in ui.rules.nodes.iter().enumerate() {
                if s.pos().distance_squared(g.driver.pos) > 85. * 85.
                    || g.snapshot.depleted.contains(&i)
                {
                    continue;
                }
                let pos = transform(s.pos());
                if !inside.contains(pos) {
                    continue;
                }
                snap(s.approach());
                ui.p().circle(pos, 3., PALE, (1., SHADE));
                ui.hint(
                    center(pos.x, pos.y, 11., 11.),
                    &ui.rules.items[&s.kind].name,
                    &s.trade,
                    PALE,
                );
            }
        }
        for n in &ui.rules.npcs {
            if valley
                && ui
                    .rules
                    .waystones
                    .iter()
                    .any(|a| a.pos().distance(n.pos()) < 28.)
            {
                continue;
            }
            let pos = transform(n.pos());
            if !inside.contains(pos) {
                continue;
            }
            snap(n.pos());
            let quest = Quest::mark(&g.snapshot.me, ui.rules, &n.id);
            if !n.outpost.is_empty() {
                // Blue swallowtails are watch posts. Only the diamond
                // waystones offer fast travel.
                let anchor = pos + v(-3., 6.);
                ui.line(anchor, anchor - v(0., 15.), 3., SHADE);
                ui.line(anchor, anchor - v(0., 15.), 1.4, GOLD);
                for (j, h) in [0., 8.].into_iter().enumerate() {
                    let root = anchor - v(0., 14. - h);
                    let k = if j == 0 { 1. } else { -1. };
                    ui.p().add(Shape::convex_polygon(
                        vec![
                            root,
                            root + v(13., 0.),
                            root + v(9., 4. * k),
                            root + v(0., 4. * k),
                        ],
                        rgb(0x2d5899),
                        (1., rgb(0x39271b)),
                    ));
                }
                if let Some(m) = quest {
                    caption(ui, pos + v(13., -8.), m, 18., GOLD)
                }
                if self.zoom > 6. && inside.shrink2(v(63., 25.)).contains(pos) {
                    caption(ui, pos - v(0., 21.), &n.outpost, 14., PALE)
                }
                ui.hint(
                    center(pos.x, pos.y, 20., 20.),
                    &n.outpost,
                    format!("{} · {}", n.name, n.role),
                    GOLD,
                );
                continue;
            }
            if let Some(mark) = quest {
                caption(ui, pos, mark, 20., GOLD);
            } else if n.mirror && self.zoom > 9. {
                // Innkeepers use the same stone as the action bar.
                ui.icon(
                    "items",
                    31,
                    center(pos.x, pos.y, 18., 18.),
                    if n.id == g.snapshot.me.lodging {
                        AQUA
                    } else {
                        GOLD
                    },
                );
            } else if n.trainer == Some(g.snapshot.me.c) {
                ui.gem(pos, 6., AQUA);
            } else {
                ui.p().circle(pos, 4., GREEN, (1.3, SHADE));
            }
            if n.mirror {
                ui.hint(
                    center(pos.x, pos.y, 18., 18.),
                    &n.role,
                    format!("{} · Innkeeper\nHearthstone, rest and appearance", n.name),
                    GOLD,
                )
            } else {
                ui.hint(center(pos.x, pos.y, 18., 18.), &n.name, &n.role, GOLD)
            }
        }
        for a in &ui.rules.waystones {
            let pos = transform(a.pos());
            if !inside.contains(pos) {
                continue;
            }
            snap(a.pos());
            ui.gem(
                pos,
                if self.zoom < 1.8 { 5. } else { 7. },
                if g.snapshot.me.attuned.contains(&a.id) {
                    AQUA
                } else {
                    MUTED
                },
            );
            let mut description = if g.snapshot.me.attuned.contains(&a.id) {
                "Discovered waystone"
            } else {
                "Uncharted waystone"
            };
            if valley {
                let mark = ui
                    .rules
                    .npcs
                    .iter()
                    .filter(|n| n.pos().distance(a.pos()) < 28.)
                    .filter_map(|n| Quest::mark(&g.snapshot.me, ui.rules, &n.id))
                    .max();
                if let Some(mark) = mark {
                    caption(ui, pos + v(9., -7.), mark, 18., GOLD);
                    description = if mark == "?" {
                        "Quest ready to complete"
                    } else {
                        "Quest available"
                    };
                }
            } else if inside.shrink2(v(66., 21.)).contains(pos) {
                caption(ui, pos - v(0., 18.), &a.name, 14., PALE);
            }
            ui.hint(center(pos.x, pos.y, 22., 22.), &a.name, description, AQUA);
        }
        if let Some(q) = g.tracked(ui.rules) {
            for dest in g.goals(ui.rules, q) {
                let pos = transform(dest);
                if inside.contains(pos) {
                    snap(dest);
                    ui.p().circle_stroke(pos, 12., (2., GOLD));
                }
            }
        }
        for id in &g.snapshot.party {
            let Some(a) = g.actors.all.get(id) else {
                continue;
            };
            let pos = transform(a.pos);
            if inside.contains(pos) && id != &g.snapshot.me.id {
                pin(ui, pos, AQUA);
                ui.title(pos + v(0., 20.), CENTER, &a.name, 14., WHITE);
            }
        }
        if let Some(destination) = pick {
            g.view.pin = Some(destination)
        }
        if let Some(to) = g.view.pin {
            let pos = transform(to);
            if inside.contains(pos) {
                pin(ui, pos, AQUA)
            }
        }
        let pos = transform(g.driver.pos);
        if inside.contains(pos) {
            arrow(
                ui,
                pos,
                v(g.driver.angle.sin(), g.driver.angle.cos()),
                10.,
                WHITE,
            );
        }
        ui.label(box_.center_bottom()-v(0.,24.),CENTER,"Scroll to zoom   ·   Drag to pan   ·   Click to pin a destination   ·   Right-click to clear",16.,PALE);
    }
}

impl Hud {
    pub fn paths(&mut self, ui: &mut Ink, g: &mut Game, r: Rect) {
        let me = &g.snapshot.me;
        let known = me.attuned.contains(&self.npc);
        let start = r.left_top() + v(28., 94.);
        ui.tile(
            ui.art.catalog["outfit"].0.id(),
            15,
            4,
            4,
            center(start.x + 21., start.y + 8., 42., 42.),
            AQUA,
        );
        let header = if me.combat > 0. {
            "Leave combat before traveling.".to_owned()
        } else if me.waypoint > 0. {
            format!(
                "The waystone will be ready in {:.0} seconds.",
                me.waypoint.ceil()
            )
        } else {
            "Visit a waystone to learn its song.".to_owned()
        };
        ui.title(start + v(62., -2.), LEFT, header, 18., PALE);
        ui.label(
            start + v(62., 22.),
            LEFT,
            format!(
                "{} of {} waystones discovered",
                me.attuned.len(),
                ui.rules.waystones.len()
            ),
            15.,
            MUTED,
        );
        let mut stones = ui.rules.waystones.iter().collect::<Vec<_>>();
        stones.sort_by_key(|s| (s.id != self.npc, !me.attuned.contains(&s.id), s.region));
        self.pages(
            ui,
            center(r.center().x, r.bottom() - 41., 262., 34.),
            stones.len(),
            8,
        );
        for (i, s) in stones.into_iter().skip(self.offset * 8).take(8).enumerate() {
            let a = start + v(0., 47. + i as f32 * 54.);
            let current = s.id == self.npc;
            let learned = me.attuned.contains(&s.id);
            let col = if current {
                GOLD
            } else if learned {
                AQUA
            } else {
                MUTED
            };
            let region = s.region;
            ui.gradient(
                Rect::from_min_size(a, v(r.width() - 56., 49.)),
                alpha(col, if current { 46 } else { 18 }),
                alpha(SHADE, 45),
                true,
            );
            ui.gem(a + v(19., 24.), 6., col);
            ui.title(a + v(40., 16.), LEFT, &s.name, 18., col);
            let bracket = if region == 0 {
                "Sanctuary".to_owned()
            } else {
                format!("Lv. {}", ui.rules.grades[region])
            };
            ui.label(
                a + v(40., 37.),
                LEFT,
                format!("{}   ·   {bracket}", ui.rules.zones[region].0),
                14.,
                PALE,
            );
            if current {
                ui.label(a + v(546., 24.), RIGHT, "You are here", 16., GOLD);
                continue;
            }
            ui.label(
                a + v(379., 24.),
                RIGHT,
                format!("{:.0} m", g.driver.pos.distance(s.pos())),
                15.,
                PALE,
            );
            let go = box_at(a.x + 398., a.y + 6., 157., 37.);
            if learned {
                if ui.button(
                    go,
                    "Travel",
                    true,
                    known && me.waypoint <= 0. && me.combat <= 0.,
                ) {
                    g.send(serde_json::json!({"t":"travel","from":self.npc,"id":s.id}));
                    g.view.pin = None;
                    self.open(g, Panel::None);
                    return;
                }
            } else if ui.button(go, "Show on map", false, true) {
                g.view.pin = Some(s.pos());
                self.open(g, Panel::Map);
                return;
            }
        }
    }
}
