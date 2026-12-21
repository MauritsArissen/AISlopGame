use super::{hud::Hud, skin::*};
use crate::{
    content::Quest,
    game::{
        Game,
        actors::{Actor, Role},
    },
    net::replication::{n, s},
    render::camera::Camera,
};
use egui::epaint::TextShape;
use glam::Vec3;

pub fn meter(ui: &Ink, r: Rect, amount: f32, max: f32, top: Color, bot: Color, text: &str) {
    ui.flat(r.expand(1.), SHADE);
    ui.flat(r, rgb(0x16141c));
    if amount > 0. {
        let fill = box_at(
            r.left(),
            r.top(),
            r.width() * (amount / max.max(1.)).clamp(0., 1.),
            r.height(),
        );
        ui.gradient(fill, top, bot, false);
        ui.line(
            fill.left_top(),
            fill.right_top(),
            1.,
            Color::from_white_alpha(102),
        )
    }
    if !text.is_empty() {
        ui.label(
            r.center(),
            CENTER,
            text,
            (r.height() - 1.6).clamp(12., 15.),
            Color::WHITE,
        );
    }
}
fn unit(ui: &mut Ink, g: &Game, a: &Actor, p: Pos2, compact: bool) -> bool {
    let scale = if compact { 0.78 } else { 1. };
    let rect = box_at(p.x, p.y, 271. * scale, 79. * scale);
    let res = ui.sense(rect, false);
    let portrait = p + v(41., 40.) * scale;
    let frame = box_at(
        p.x + 47. * scale,
        p.y + 5. * scale,
        224. * scale,
        70. * scale,
    );
    ui.p().rect_filled(frame.expand(2.), 5., SHADE);
    ui.gradient(frame, rgb(0x222836), rgb(0x10131e), false);
    ui.border(frame, 1.3, if res.hovered() { GOLD } else { BRASS });
    ui.border(frame.shrink(2.), 0.8, alpha(RIM, 140));
    let (hp1, hp2) = if a.role == Role::Foe {
        (rgb(0xd0563e), rgb(0x621221))
    } else {
        (rgb(0x48a241), rgb(0x124b2c))
    };
    let x = frame.left() + 34. * scale;
    let w = frame.right() - x - 6.;
    let start = frame.top() + 28. * scale;
    let label = if a.role == Role::Player && a.id != g.snapshot.me.id {
        a.look
            .as_ref()
            .map(|l| hex(&ui.rules.classes[l.class].color))
            .unwrap_or(GOLD)
    } else {
        GOLD
    };
    let name_size = if a.name.chars().count() > 16 {
        15.
    } else {
        18.
    };
    ui.title(
        pt(x + 5., start - 13. * scale),
        LEFT,
        &a.name,
        name_size * scale,
        label,
    );
    if a.role == Role::Npc {
        if let Some(n) = ui.rules.npc(&a.id) {
            ui.label(pt(x + 5., start + 15.), LEFT, &n.role, 15., GREEN);
        }
    } else {
        let h = if a.role == Role::Foe { 21. } else { 17. };
        meter(
            ui,
            box_at(x, start, w, h * scale),
            a.hp,
            a.max_hp,
            hp1,
            hp2,
            &format!("{:.0} / {:.0}", a.hp.ceil(), a.max_hp),
        );
        if a.barrier > 0. {
            ui.flat(
                box_at(
                    x,
                    start + h * scale - 3.,
                    w * (a.barrier / a.max_hp).min(1.),
                    3.,
                ),
                GOLD,
            )
        }
        if a.role == Role::Player {
            let text = if compact {
                String::new()
            } else {
                format!("{:.0} / 100", a.energy.floor())
            };
            meter(
                ui,
                box_at(x, start + 20. * scale, w, 16. * scale),
                a.energy,
                100.,
                rgb(0x2483e3),
                rgb(0x123682),
                &text,
            );
        } else if let Some(state) = g.snapshot.foes.get(&a.id) {
            let mut line = vec![];
            if state.rooted {
                line.push("Rooted".into())
            }
            if state.stunned {
                line.push("Stunned".into())
            }
            if state.marks > 0 {
                line.push(format!("{} marks", state.marks))
            }
            ui.label(pt(x + 6., start + 29.), LEFT, line.join("  ·  "), 13., GOLD);
        }
    }
    if let Some(look) = &a.look {
        ui.portrait(
            look,
            portrait,
            38. * scale,
            if a.id == g.snapshot.me.id && g.snapshot.me.combat > 0. {
                RED
            } else {
                GOLD
            },
        );
    }
    if a.role != Role::Npc {
        let center = portrait + v(26., 30.) * scale;
        ui.p()
            .circle(center, 13. * scale, rgb(0x231e14), (1.4, RIM));
        ui.title(center, CENTER, a.level.to_string(), 14. * scale, PALE);
    }
    if res.hovered() {
        ui.hint(
            rect,
            &a.name,
            if a.role == Role::Player {
                "Select this player as a friendly spell target.".to_owned()
            } else {
                format!("{:.0} m away", a.pos.distance(g.driver.pos))
            },
            GOLD,
        )
    }
    res.clicked()
}
fn outlined(ui: &Ink, at: Pos2, text: &str, font: FontId, color: Color) {
    let g = ui.p().layout_no_wrap(text.to_owned(), font, color);
    let p = at - g.size() * 0.5;
    for offset in [v(-1.3, 0.), v(1.3, 0.), v(0., -1.3), v(0., 1.3), v(1., 1.)] {
        ui.p()
            .galley_with_override_text_color(p + offset, g.clone(), Color::from_black_alpha(225));
    }
    ui.p().add(TextShape::new(p, g, color));
}
pub fn arrow(ui: &Ink, p: Pos2, dir: Vec2, size: f32, color: Color) {
    let d = dir.normalized() * size;
    let side = v(-d.y, d.x) * 0.63;
    ui.p().add(Shape::convex_polygon(
        vec![p + d, p - d * 0.8 + side, p - d * 0.41],
        color,
        (1.6, SHADE),
    ));
    ui.p().add(Shape::convex_polygon(
        vec![p + d, p - d * 0.8 - side, p - d * 0.41],
        color,
        (1.6, SHADE),
    ));
    ui.line(p + d * 0.72, p - d * 0.38, 1.9, color);
}

impl Hud {
    pub fn frames(&mut self, ui: &mut Ink, g: &mut Game) {
        let mut click = None;
        let p = &g.snapshot.me;
        if let Some(a) = g.actors.all.get(&p.id)
            && unit(ui, g, a, pt(24., 25.), false)
        {
            click = Some(a.id.clone())
        }
        if let Some(a) = g.selected().filter(|a| a.look.is_some())
            && unit(ui, g, a, pt(333., 25.), false)
        {
            click = Some(a.id.clone())
        }
        let mut y = 165.;
        for id in &g.snapshot.party {
            if *id == p.id {
                continue;
            }
            if let Some(a) = g.actors.all.get(id) {
                if unit(ui, g, a, pt(21., y), true) {
                    click = Some(id.clone())
                }
                if g.snapshot.party.first() == Some(id) {
                    ui.gem(pt(51., y + 0.5), 6., GOLD)
                }
                y += 72.;
            }
        }
        if click.is_some() {
            g.select(click)
        }
        self.buffs(ui, g);
    }
    fn buffs(&self, ui: &mut Ink, g: &Game) {
        let p = &g.snapshot.me;
        let mut i = 0;
        let buffs = &ui.rules.buffs;
        let mut draw = |sprite: usize, duration: f32, label: &str, desc: &str, charges: u32| {
            if duration <= 0. && charges == 0 {
                return;
            }
            let r = box_at(41. + i as f32 * 43., 113., 33., 33.);
            if sprite >= 300 {
                ui.tile(ui.art.arts.id(), sprite - 300, 4, 4, r, RIM)
            } else if sprite >= 200 {
                ui.tile(ui.art.outfit.id(), sprite - 200, 4, 4, r, RIM)
            } else if sprite >= 100 {
                ui.tile(
                    ui.art.heroics.id(),
                    sprite - 100,
                    4,
                    4,
                    r,
                    if (112..=113).contains(&sprite) || sprite == 115 {
                        RED
                    } else {
                        RIM
                    },
                )
            } else if sprite >= 20 {
                ui.tile(ui.art.items.id(), sprite - 20, 6, 6, r, RIM)
            } else {
                ui.spell(sprite / 5, sprite % 5, r)
            }
            let timer = if charges > 0 {
                charges.to_string()
            } else if duration > 60. {
                format!("{}m", (duration / 60.).ceil())
            } else {
                format!("{}s", duration.ceil())
            };
            outlined(
                ui,
                r.center_bottom() + v(0., -3.),
                &timer,
                serif(13.),
                Color::WHITE,
            );
            ui.hint(r, label, desc, GOLD);
            i += 1;
        };
        if p.barrier > 0. {
            let (icon, label) = match p.c {
                0 => (1, "Borrowed Dawn"),
                1 if p.buffs.contains_key("parallax") => (306, "Parallax barrier"),
                1 => (7, "Arcane barrier"),
                3 => (18, "Wind Wall"),
                _ => (1, "Barrier"),
            };
            draw(
                icon,
                p.guard,
                label,
                &format!("Absorbs {:.0} more damage.", p.barrier),
                0,
            )
        }
        draw(
            0,
            0.,
            "Radiance",
            "Empowers your next Gilded Verdict.",
            p.charge,
        );
        draw(18, p.haste, "Featherstep", "Move 55% faster.", 0);
        draw(
            34,
            p.fed,
            "Well fed",
            "Gain 6 power from a River Supper.",
            0,
        );
        for (id, left) in &p.buffs {
            let info = &buffs[id];
            let first = match s(&info["sheet"]) {
                "items" => 20,
                "outfit" => 200,
                "arts" => 300,
                _ => 100,
            };
            let mut note = s(&info["note"]).to_owned();
            if matches!(id.as_str(), "midnight" | "parallax") {
                note = format!("Starfall Thread echoes left — {}.", p.echoes);
            }
            draw(
                first + n(&info["icon"]) as usize,
                *left,
                s(&info["name"]),
                &note,
                0,
            );
        }
    }
    pub fn world_labels(&self, ui: &Ink, g: &Game, cam: Camera) -> Option<String> {
        let mut hit = None;
        let mut priority = f32::MAX;
        let (w, h) = (ui.screen.width(), ui.screen.height());
        let project = |p| cam.project(p, w, h).map(|(x, y, d)| (pt(x, y), d));
        let p = &g.snapshot.me;
        let mut units: Vec<_> = g
            .actors
            .all
            .values()
            .filter(|a| a.id != p.id && a.active())
            .collect();
        units.sort_by(|a, b| {
            a.pos
                .distance_squared(g.driver.pos)
                .total_cmp(&b.pos.distance_squared(g.driver.pos))
        });
        let mut labels: Vec<Rect> = Vec::new();
        for a in units {
            let height = a.height(ui.rules);
            let pos = a.location();
            let Some((top, d)) = project(pos + Vec3::Y * height) else {
                continue;
            };
            let Some((bottom, _)) = project(pos) else {
                continue;
            };
            let selected = g.view.target.as_ref() == Some(&a.id);
            let sp = (bottom.y - top.y).abs();
            if d > 49. || bottom.y < 0. || top.y > h || top.x < -160. || top.x > w + 160. {
                continue;
            }
            let shape = Rect::from_center_size(
                top.lerp(bottom, 0.5),
                v((sp * 0.61).clamp(33., 199.), sp + 29.),
            );
            let hover = ui.under(shape);
            if hover && d < priority {
                hit = Some(a.id.clone());
                priority = d
            }
            let friend = a.role == Role::Player && g.snapshot.party.contains(&a.id);
            let dist = a.pos.distance(g.driver.pos);
            let col = match a.role {
                Role::Npc => GREEN,
                Role::Foe => RED,
                Role::Player if friend => AQUA,
                Role::Player | Role::Pet => WHITE,
                _ => GOLD,
            };
            let npc = ui.rules.npc(&a.id);
            let mark = npc.and_then(|npc| Quest::mark(p, ui.rules, &npc.id));
            let ally = friend || npc.is_some();
            let active = selected || hover;
            if !active
                && dist
                    > if mark.is_some() {
                        20.
                    } else if ally {
                        18.
                    } else if let Role::Resource(_) = a.role {
                        4.3
                    } else if a.role == Role::Foe {
                        11.
                    } else {
                        9.
                    }
            {
                continue;
            }
            let mut label = top - v(0., if npc.is_some() { 32. } else { 16. });
            let extent = v(
                a.name.chars().count() as f32 * 8.6 + 10.,
                if npc.is_some() { 36. } else { 23. },
            );
            let mut r = Rect::from_center_size(label, extent);
            if labels.iter().any(|b| b.intersects(r)) {
                if !active && mark.is_none() {
                    continue;
                }
                label.y -= extent.y + 12.;
                r = Rect::from_center_size(label, extent);
            }
            if [
                box_at(
                    17.,
                    15.,
                    if g.view.target.is_some() { 604. } else { 286. },
                    99.,
                ),
                box_at(w - 256., 0., 256., 298.),
            ]
            .iter()
            .any(|b| b.intersects(r))
            {
                continue;
            }
            labels.push(r);
            if ui.under(r) && d < priority {
                hit = Some(a.id.clone());
                priority = d
            }
            if let Some(cast) = g.snapshot.foes.get(&a.id).and_then(|v| v.cast.as_ref()) {
                let rect = center(label.x, label.y - 29., 165., 20.);
                meter(
                    ui,
                    rect,
                    1.65 - cast.left + g.elapsed,
                    1.65,
                    rgb(0xe08029),
                    rgb(0x971d12),
                    &cast.title,
                );
                ui.border(rect.expand(1.), 1., RIM)
            }
            let name = if a.role == Role::Foe {
                format!("{}  ·  {}", a.level, a.name)
            } else {
                a.name.clone()
            };
            outlined(
                ui,
                label,
                &name,
                body(if active { 18. } else { 17. }),
                if active { GOLD } else { col },
            );
            if let Some(npc) = npc {
                outlined(ui, label + v(0., 18.), &npc.role, body(14.), GREEN);
                if let Some(mark) = mark {
                    outlined(
                        ui,
                        label - v(0., 30. + (a.motion.t * 3.4).sin() * 2.2),
                        mark,
                        serif(36.),
                        rgb(0xffd633),
                    )
                }
            } else if a.role == Role::Foe || a.role == Role::Player && a.hp < a.max_hp {
                let rect = center(label.x, label.y + 14., 85., 5.);
                meter(
                    ui,
                    rect,
                    a.hp,
                    a.max_hp,
                    col,
                    if friend { rgb(0x076994) } else { rgb(0x99231a) },
                    "",
                );
            }
        }
        for (id, text, _) in &g.bubbles {
            if let Some(a) = g.actors.all.get(id) {
                if a.pos.distance(g.driver.pos) > 15. {
                    continue;
                }
                if let Some((pt, _)) = project(a.location() + Vec3::Y * (a.height(ui.rules) + 0.21))
                {
                    let galley = ui.p().layout(text.clone(), body(16.), SHADE, 247.);
                    let area = Rect::from_center_size(
                        pt - v(0., galley.size().y * 0.5 + 33.),
                        galley.size() + v(28., 15.),
                    );
                    ui.p()
                        .rect(area, 9., alpha(PALE, 235), (1.2, BRASS), StrokeKind::Inside);
                    ui.p().galley(area.min + v(14., 6.), galley, SHADE);
                }
            }
        }
        for fx in &g.effects {
            let k = s(&fx.data["type"]);
            if fx.age > 1.17 || !matches!(k, "hit" | "hurt" | "heal") {
                continue;
            }
            let target = s(&fx.data["b"]);
            let from = s(&fx.data["a"]);
            if p.id != from
                && p.id != target
                && !g.snapshot.party.iter().any(|id| id == target || id == from)
            {
                continue;
            }
            let Some(a) = g.actors.all.get(target) else {
                continue;
            };
            if let Some((pt, _)) = project(a.location() + Vec3::Y * (a.height(ui.rules) * 0.77)) {
                let (sign, col) = match k {
                    "heal" => ("+", GREEN),
                    "hurt" => ("−", RED),
                    _ => ("", GOLD),
                };
                let dx = if k == "hurt" { -1. } else { 1. };
                let size = if fx.data["crit"] == true { 36. } else { 24. };
                let pos = pt + v(dx * (29. + 41. * fx.age), -fx.age * 93.);
                outlined(
                    ui,
                    pos,
                    &format!("{}{:.0}", sign, n(&fx.data["n"])),
                    serif(size),
                    col,
                )
            }
        }
        hit
    }
}
