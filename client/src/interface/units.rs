use super::{hud::Hud, layout, skin::*};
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
fn unit(ui: &mut Ink, g: &Game, a: &Actor, p: Pos2, compact: bool) -> egui::Response {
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
    let width = ui
        .p()
        .layout_no_wrap(a.name.clone(), serif(18. * scale), label)
        .size()
        .x;
    let path = if a.role == Role::Player && a.id == g.snapshot.me.id {
        Some(g.snapshot.me.path(ui.rules))
    } else {
        g.snapshot
            .users
            .get(&a.id)
            .map(|p| &ui.rules.paths[p.c][p.spec.min(1)])
    };
    let reserve = if path.is_some() { 53. * scale } else { 0. };
    let name_size = 18. * ((w - 10. - reserve) / width.max(1.)).min(1.);
    if let Some(path) = path {
        let tone = match path.role.as_str() {
            "Tank" => AQUA,
            "Healer" => GREEN,
            _ => GOLD,
        };
        ui.label(
            pt(frame.right() - 9. * scale, start - 13. * scale),
            RIGHT,
            &path.role,
            13.2 * scale,
            tone,
        );
    }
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
        let cast = g.snapshot.foes.get(&a.id).and_then(|v| v.cast.as_ref());
        let h = if a.role == Role::Foe && cast.is_none() {
            21.
        } else {
            17.
        };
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
                format!("Mana  {:.0} / {:.0}", a.energy.floor(), a.max_mana)
            };
            meter(
                ui,
                box_at(x, start + 20. * scale, w, 16. * scale),
                a.energy,
                a.max_mana,
                rgb(0x2483e3),
                rgb(0x123682),
                &text,
            );
        } else if let Some(cast) = cast {
            meter(
                ui,
                box_at(x, start + 20. * scale, w, 16. * scale),
                cast.progress(g.elapsed),
                1.,
                rgb(0xdf802a),
                rgb(0x921d12),
                &cast.title,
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
                line.push(format!(
                    "{} {}",
                    state.marks,
                    if g.snapshot.me.c == 4 {
                        "keys"
                    } else {
                        "stars"
                    }
                ))
            }
            if line.is_empty() {
                if let Some(target) = g.snapshot.users.get(&state.victim) {
                    line.push(format!("Targeting {}", target.name))
                } else if a.lootable {
                    line.push("Right-click to loot".into())
                }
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
                format!(
                    "{}Click to target. Right-click for player options.",
                    path.map(|a| format!("{}  ·  {}\n", a.name, a.role))
                        .unwrap_or_default()
                )
            } else {
                format!("{:.0} m away", a.pos.distance(g.driver.pos))
            },
            GOLD,
        )
    }
    res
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
        let places = layout::frames(ui.screen, &g.options);
        let me = &g.snapshot.me;
        let mut click = None;
        let mut menu = None;
        let mut show = |a: &Actor, pos: Pos2, compact: bool| {
            let res = unit(ui, g, a, pos, compact);
            self.buffs(ui, g, a, pos, compact);
            if self.editing {
                return;
            }
            if res.clicked() {
                click = Some(a.id.clone());
            }
            if res.secondary_clicked() {
                menu = Some((a.id.clone(), res.interact_pointer_pos().unwrap_or(pos)));
            }
        };
        if let Some(a) = g.actors.all.get(&me.id) {
            show(a, places[layout::PLAYER].min, false)
        }
        if let Some(a) = g.selected().filter(|a| a.look.is_some()) {
            show(a, places[layout::TARGET].min, false)
        }
        let party = places[layout::PARTY].min;
        for (i, id) in g
            .snapshot
            .party
            .iter()
            .filter(|id| **id != me.id)
            .enumerate()
        {
            if let Some(a) = g.actors.all.get(id) {
                show(a, party + v(0., 111. * i as f32), true);
            }
        }
        if g.snapshot.party.first().is_some_and(|id| *id != me.id) {
            ui.gem(party + v(31., 1.), 6., GOLD)
        }
        if let Some((id, pos)) = menu {
            self.unit_menu = Some((id, pos));
        }
        if click.is_some() && self.unit_menu.is_none() {
            g.select(click)
        }
    }

    fn buffs(&self, ui: &mut Ink, g: &Game, a: &Actor, pos: Pos2, compact: bool) {
        let me = &g.snapshot.me;
        let buffs = &ui.rules.buffs;
        let count = if me.id == a.id {
            me.buffs.len()
                + usize::from(me.barrier > 0.)
                + usize::from(me.haste > 0.)
                + usize::from(me.fed > 0.)
                + usize::from(me.charge > 0)
        } else if let Some(peer) = g.snapshot.users.get(&a.id) {
            peer.buffs.len()
                + usize::from(peer.barrier > 0.)
                + usize::from(peer.haste > 0.)
                + usize::from(peer.fed > 0.)
        } else {
            0
        };
        let dense = count > 8;
        let size = match (compact, dense) {
            (true, true) => 17.,
            (true, false) => 22.,
            (false, true) => 20.,
            (false, false) => 29.,
        };
        let mut overflow = Vec::new();
        let mut i = 0;
        let mut draw = |sheet: &str,
                        sprite: usize,
                        duration: f32,
                        label: &str,
                        desc: &str,
                        charges: u32,
                        harmful: bool| {
            if duration <= 0. && charges == 0 {
                return;
            }
            if i >= 19 && count > 20 {
                overflow.push(label.to_owned());
                return;
            }
            let step = size + if dense { 4. } else { 5. };
            let cols = if dense { 10 } else { 8 };
            let k = i % cols;
            let row = i / cols;
            let r = box_at(
                pos.x + 5. + k as f32 * step,
                pos.y + if compact { 65. } else { 85. } + row as f32 * step,
                size,
                size,
            );
            let edge = if harmful { RED } else { RIM };
            match sheet {
                "spells" => {
                    ui.spell(sprite / 5, sprite % 5, r);
                    if harmful {
                        ui.border(r.expand(1.), 1.4, RED);
                    }
                }
                "arts" => ui.tile(ui.art.arts.id(), sprite, 4, 4, r, edge),
                "heroics" | "" => ui.tile(ui.art.heroics.id(), sprite, 4, 4, r, edge),
                other => ui.icon(other, sprite, r, edge),
            }
            if duration.is_finite() {
                let timer = if charges > 0 {
                    charges.to_string()
                } else if duration > 60. {
                    format!("{}m", (duration / 60.).ceil())
                } else {
                    format!("{}", duration.ceil())
                };
                outlined(
                    ui,
                    r.center_bottom() - v(0., 3.),
                    &timer,
                    serif(if compact { 11. } else { 13. }),
                    WHITE,
                );
            }
            ui.hint(r, label, desc, if harmful { RED } else { GOLD });
            i += 1;
        };
        if let Some(foe) = g.snapshot.foes.get(&a.id) {
            if foe.hp <= 0. {
                return;
            }
            if foe.stunned {
                draw(
                    "spells",
                    3,
                    f32::INFINITY,
                    "Stunned",
                    "Cannot act.",
                    0,
                    true,
                )
            }
            if foe.rooted {
                draw(
                    "spells",
                    13,
                    f32::INFINITY,
                    "Rooted",
                    "Cannot move.",
                    0,
                    true,
                )
            }
            if foe.marks > 0 && matches!(me.c, 1 | 4) {
                let (sprite, name) = if me.c == 1 {
                    (5, "Stars")
                } else {
                    (10, "Keys")
                };
                draw(
                    if me.c == 4 { "callings" } else { "spells" },
                    sprite,
                    0.,
                    name,
                    "Your marks on this enemy.",
                    foe.marks,
                    true,
                );
            }
            return;
        }
        let Some(peer) = g.snapshot.users.get(&a.id) else {
            return;
        };
        let own = me.id == a.id;
        let (effects, barrier, guard, haste, fed) = if own {
            (&me.buffs, me.barrier, me.guard, me.haste, me.fed)
        } else {
            (&peer.buffs, peer.barrier, peer.guard, peer.haste, peer.fed)
        };
        let mut entries = effects.iter().collect::<Vec<_>>();
        entries.sort_by_key(|(id, _)| buffs[*id]["harmful"] != true);
        for (id, left) in entries {
            let info = &buffs[id];
            if info.is_null() {
                continue;
            }
            let mut note = s(&info["note"]).to_owned();
            if own && matches!(id.as_str(), "midnight" | "parallax") {
                note = format!("Starfall Thread echoes left — {}.", me.echoes)
            }
            draw(
                s(&info["sheet"]),
                n(&info["icon"]) as usize,
                *left,
                s(&info["name"]),
                &note,
                0,
                info["harmful"] == true,
            );
        }
        if barrier > 0. {
            let (icon, label) = match peer.c {
                0 => (1, "Borrowed Dawn"),
                1 if effects.contains_key("parallax") => (306, "Parallax barrier"),
                1 => (7, "Arcane barrier"),
                3 => (18, "Wind Wall"),
                _ => (1, "Barrier"),
            };
            draw(
                if icon >= 300 { "arts" } else { "spells" },
                icon % 300,
                guard,
                label,
                &format!("Absorbs {barrier:.0} more damage."),
                0,
                false,
            );
        }
        if own && me.charge > 0 {
            let (sheet, sprite, label, hint) = match me.c {
                5 => (
                    "callings",
                    22,
                    "Tide",
                    "Spend on Pearl Diver or Winter Breaker.",
                ),
                6 => (
                    "callings",
                    34,
                    "Heat",
                    "Spend on Bank the Fire or Falling Forge.",
                ),
                _ => (
                    "spells",
                    0,
                    "Radiance",
                    "Empowers your next Gilded Verdict.",
                ),
            };
            draw(sheet, sprite, 0., label, hint, me.charge, false)
        }
        draw(
            "spells",
            18,
            haste,
            "Featherstep",
            "Move 55% faster.",
            0,
            false,
        );
        draw(
            "heirlooms",
            7,
            fed,
            "Well fed",
            "Gain 6 Strength and Intellect from a River Supper.",
            0,
            false,
        );
        if !overflow.is_empty() {
            let step = size + 4.;
            let rect = box_at(
                pos.x + 5. + 9. * step,
                pos.y + if compact { 65. } else { 85. } + step,
                size,
                size,
            );
            ui.flat(rect, SHADE);
            ui.label(
                rect.center(),
                CENTER,
                format!("+{}", overflow.len()),
                11.,
                GOLD,
            );
            ui.hint(rect, "More effects", overflow.join("\n"), GOLD);
        }
    }
    pub fn world_labels(
        &self,
        ui: &Ink,
        g: &Game,
        terrain: &crate::terrain::Terrain,
        cam: Camera,
    ) -> Option<String> {
        let mut hit = None;
        let mut priority = f32::MAX;
        let (w, h) = (ui.screen.width(), ui.screen.height());
        let project = |p| cam.project(p, w, h).map(|(x, y, d)| (pt(x, y), d));
        let p = &g.snapshot.me;
        let mut units: Vec<_> = g
            .actors
            .all
            .values()
            .filter(|a| a.id != p.id && (a.active() || a.lootable))
            .collect();
        units.sort_by(|a, b| {
            a.pos
                .distance_squared(g.driver.pos)
                .total_cmp(&b.pos.distance_squared(g.driver.pos))
        });
        let mut labels: Vec<Rect> = Vec::new();
        let frames = layout::frames(ui.screen, &g.options);
        for a in units {
            let height = if a.lootable { 0.96 } else { a.height(ui.rules) };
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
                v(
                    (sp * if a.lootable { 1.6 } else { 0.61 }).clamp(33., 199.),
                    sp + 29.,
                ),
            );
            let hover = ui.under(shape);
            let dist = a.pos.distance(g.driver.pos);
            if !hover && !selected && (dist > 20. || a.lootable) {
                continue;
            }
            if !terrain.visible(
                cam.eye.truncate(),
                pos + Vec3::Y * (height * 0.78),
                terrain.interior(
                    g.driver.pos,
                    terrain.sample(g.driver.pos, true) + g.driver.visible_lift(terrain),
                ),
            ) {
                continue;
            }
            if hover && d < priority {
                hit = Some(a.id.clone());
                priority = d
            }
            if a.lootable {
                if hover || selected {
                    outlined(
                        ui,
                        top - v(0., 15.),
                        &format!("Loot  ·  {}", a.name),
                        serif(16.),
                        GOLD,
                    );
                }
                continue;
            }
            let friend = a.role == Role::Player && g.snapshot.party.contains(&a.id);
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
            if a.local_guide && !active && dist > 5.5 {
                continue;
            }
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
            let cast = g.snapshot.foes.get(&a.id).and_then(|v| v.cast.as_ref());
            let name = if a.role == Role::Foe {
                format!("{}  ·  {}", a.level, a.name)
            } else {
                a.name.clone()
            };
            let font = body(if active { 18. } else { 17. });
            let mut width = ui
                .p()
                .layout_no_wrap(name.clone(), font.clone(), col)
                .size()
                .x;
            if let Some(npc) = npc {
                width = width.max(
                    ui.p()
                        .layout_no_wrap(npc.role.clone(), body(14.), GREEN)
                        .size()
                        .x,
                );
            }
            if cast.is_some() {
                width = width.max(165.)
            }
            let above = if mark.is_some() {
                53.
            } else if cast.is_some() {
                42.
            } else {
                13.
            };
            let below = if npc.is_some() { 29. } else { 19. };
            let half = width * 0.5 + 5.;
            let mut r = Rect::from_min_max(label - v(half, above), label + v(half, below));
            let original = r;
            for _ in 0..3 {
                let Some(top) = labels
                    .iter()
                    .filter(|b| b.intersects(r))
                    .map(Rect::top)
                    .reduce(f32::min)
                else {
                    break;
                };
                let offset = (r.bottom() - top + 4.).max(0.);
                label.y -= offset;
                r = r.translate(v(0., -offset));
            }
            let rise = original.top() - r.top();
            if r.top() < 2.
                || rise
                    > if active || mark.is_some() || cast.is_some() {
                        94.
                    } else {
                        25.
                    }
            {
                continue;
            }
            if frames[0].intersects(r)
                || (g.view.target.is_some() && frames[1].intersects(r))
                || (g.snapshot.party.len() > 1 && frames[2].intersects(r))
                || box_at(w - 256., 0., 256., 298.).intersects(r)
            {
                continue;
            }
            if rise > 24. {
                ui.line(r.center_bottom(), top - v(0., 3.), 1., alpha(col, 122))
            }
            labels.push(r);
            if ui.under(r) && d < priority {
                hit = Some(a.id.clone());
                priority = d
            }
            if let Some(cast) = cast {
                let rect = center(label.x, label.y - 29., 165., 20.);
                meter(
                    ui,
                    rect,
                    cast.progress(g.elapsed),
                    1.,
                    rgb(0xe08029),
                    rgb(0x971d12),
                    &cast.title,
                );
                ui.border(rect.expand(1.), 1., RIM)
            };
            outlined(ui, label, &name, font, if active { GOLD } else { col });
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
            let age = fx.age - fx.delay;
            if !(0. ..=1.17).contains(&age) || !matches!(k, "hit" | "hurt" | "heal") {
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
                let pos = pt + v(dx * (29. + 41. * age), -age * 93.);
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
