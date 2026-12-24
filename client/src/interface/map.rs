use super::{
    controller::Panel,
    hud::Hud,
    layout,
    skin::*,
    units::{arrow, regard_tone},
    window::{EDGE, Emblem, RAIL, Sign, inside},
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

/// The line under a map.
const FOOT: f32 = 38.;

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
        let x = ui.screen.right() - 130.;
        let p = pt(x, 118.);
        let radius = 82.;
        let map = Rect::from_center_size(p, Vec2::splat(2. * radius + 16.));
        let button = ui.sense(map, false);
        let title = center(x, 226., 226., 36.);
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
        // Whoever crosses into another region reads its name.
        let region = hall.map_or(z.0.as_str(), |s| s.name.as_str());
        if self.place.as_ref().is_none_or(|(name, _)| name != region) {
            let zone = t.at(g.driver.pos).zone();
            let note = match zone {
                _ if below => ui.rules.vault.name.clone(),
                0 => "Sanctuary".into(),
                _ => format!("Level {}", ui.rules.grades[zone]),
            };
            self.arrived = if self.place.is_some() { g.time } else { -99. };
            self.place = Some((region.to_owned(), note));
        }
        ui.p().circle_filled(p, radius + 6., SHADE);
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
        for (inset, dark) in [(1.5, 90), (4.5, 46), (7.5, 20)] {
            ui.p()
                .circle_stroke(p, radius - inset, (3., Color::from_black_alpha(dark)));
        }
        ui.ring(p, radius);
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
                        ui.mark(mark, q, 17.);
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
                arrow(ui, p + dir * (radius - 6.), dir, 7.5, c)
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
        ui.plaque(title);
        let size = ui.fit(location, 16., title.width() - 58.);
        ui.title(title.center(), CENTER, location, size, GOLD);
        let below = center(x, 255., 236., 20.);
        let slow = if g.ping > 180. { RED } else { PALE };
        let words = format!("{}   ·   {} online   ·   {:.0} ms", g.clock.face(), g.population, g.ping);
        ui.haze(below.expand2(v(6., 5.)), 16., 150);
        ui.edged(below.center(), CENTER, words, body(13.), slow);
        ui.hint(
            below,
            "Greenwich Mean Time",
            format!(
                "The sun over the realm keeps the real hour. High noon is at 12:00 GMT.\n\nConnected to {}.",
                g.connection_name()
            ),
            GOLD,
        );
        if button.clicked() {
            self.toggle(g, Panel::Map)
        }
    }
    pub fn map(&mut self, ui: &mut Ink, g: &mut Game) {
        if ui.rules.vault.contains(g.driver.pos) {
            return self.cellar(ui, g);
        }
        let world = ui.rules.bounds;
        let ratio = world.span().x / world.span().y;
        // The map takes all the room there is around its rail and its foot.
        let around = v(2. * EDGE, RAIL + 12. + FOOT);
        let free = ui.screen.size() - v(40., 32. + layout::TABS) - around;
        let width = free.x.min(free.y * ratio).clamp(560., 1700.);
        let sheet = v(width, width / ratio);
        let middle = ui.screen.center() - v(0., layout::TABS * 0.5 - 3.);
        let base = Rect::from_center_size(middle, sheet + around);
        let title = if self.town_map { "Bellhaven" } else { "The Chimevale" };
        let sign = Emblem::Sign(Sign::Map);
        let Some(box_) = self.shell(ui, g, Panel::Map, base, title, sign) else {
            return;
        };
        let names = ["The Chimevale", "Bellhaven"];
        if let Some(tab) = ui.tabs(box_, &names, usize::from(self.town_map)) {
            self.town_map = tab == 1;
        }
        let map = Rect::from_min_size(box_.min + v(EDGE, RAIL + 12.), sheet);
        let foot = pt(map.left(), box_.bottom() - FOOT * 0.5 - 1.);
        let words = "Scroll to zoom  ·  Drag to move  ·  Click to pin a place  ·  Right-click to clear";
        let words = if self.town_map {
            "Doors face the pale notches  ·  Click to pin a place  ·  Right-click to clear"
        } else {
            words
        };
        ui.label(foot + v(24., -3.), LEFT, words, 13.5, MUTED);
        let on = g.options.show_trail;
        let text = "Show the way";
        let wide = ui.width(text, body(14.5)) + 36.;
        let at = pt(map.right() - wide - 24., foot.y - 3.);
        if ui.tick(at, text, on) {
            g.options.show_trail = !on;
            g.options.save();
        }
        let note = "Follow the dots to your pin or to your quest. They keep to roads and bridges.";
        ui.hint(box_at(at.x, at.y - 12., wide, 24.), text, note, GOLD);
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
                    ui.mark(m, pos + v(15., -8.), 21.)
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
                ui.mark(mark, pos, 23.);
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
                    ui.mark(mark, pos + v(11., -8.), 21.);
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
    }
}

impl Hud {
    pub fn paths(&mut self, ui: &mut Ink, g: &mut Game) {
        const ROW: f32 = 54.;
        let base = layout::side(ui.screen, 600., 580.);
        let sign = Emblem::Sign(Sign::Lantern);
        let Some(r) = self.shell(ui, g, Panel::Paths, base, "Waystones", sign) else {
            return;
        };
        let room = inside(r);
        let me = &g.snapshot.me;
        let known = me.attuned.contains(&self.npc);
        let (header, c) = if me.combat > 0. {
            ("You cannot travel in the middle of a fight.".to_owned(), RED)
        } else if me.waypoint > 0. {
            let left = me.waypoint.ceil();
            (format!("The stone sings again in {left:.0} seconds."), GOLD)
        } else {
            let (own, all) = (me.attuned.len(), ui.rules.waystones.len());
            (format!("You know the song of {own} of the {all} stones."), PALE)
        };
        ui.label(room.min + v(2., 5.), LEFT, header, 14.5, c);
        let mut stones = ui.rules.waystones.iter().collect::<Vec<_>>();
        stones.sort_by_key(|s| (s.id != self.npc, !me.attuned.contains(&s.id), s.region));
        let list = Rect::from_min_max(room.min + v(0., 24.), room.max);
        let shown = ((list.height() + 5.) / ROW) as usize;
        let track = box_at(list.right() - 8., list.top() + 2., 6., shown as f32 * ROW - 9.);
        let all = stones.len();
        ui.scroll(list, track, "stones", &mut self.offset, shown, all);
        let wide = list.width() - if all > shown { 14. } else { 0. };
        for (i, s) in stones.into_iter().skip(self.offset).take(shown).enumerate() {
            let row = box_at(list.left(), list.top() + i as f32 * ROW, wide, ROW - 5.);
            let current = s.id == self.npc;
            let learned = me.attuned.contains(&s.id);
            let c = match (current, learned) {
                (true, _) => GOLD,
                (_, true) => AQUA,
                _ => MUTED,
            };
            ui.card(row, current, ui.under(row));
            let at = row.left_center();
            let gem = center(at.x + 26., at.y, 32., 32.);
            ui.tile(ui.art.catalog["outfit"].0.id(), 15, 4, 4, gem, c);
            ui.title(at + v(54., -9.), LEFT, &s.name, 16., c);
            let region = &ui.rules.zones[s.region].0;
            let grade = if s.region == 0 {
                "Safe from harm".to_owned()
            } else {
                format!("Level {}", ui.rules.grades[s.region])
            };
            ui.label(at + v(54., 10.), LEFT, format!("{region}  ·  {grade}"), 13., PALE);
            let go = center(row.right() - 70., at.y, 120., 32.);
            if current {
                ui.title(go.center(), CENTER, "You are here", 14.5, GOLD);
                continue;
            }
            let far = format!("{:.0} m", g.driver.pos.distance(s.pos()));
            ui.label(go.left_center() - v(14., 0.), RIGHT, far, 13.5, MUTED);
            if learned {
                let able = known && me.waypoint <= 0. && me.combat <= 0.;
                if ui.button(go, "Travel", true, able) {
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
