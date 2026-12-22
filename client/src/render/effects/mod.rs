mod ambience;
mod arts;
mod brush;
mod casts;
mod paths;
mod telegraph;
use self::brush::*;
use super::{camera::Camera, mesh::Batch};
use crate::{
    game::{Game, actors::Role},
    terrain::Terrain,
};
use glam::{Vec2, Vec3, Vec3Swizzles, Vec4, vec2, vec3};
use std::f32::consts::TAU;

// Match the source and flight of bolts. Ground spells light their impact
// point and remain present in the field list for the spell's full duration.
pub(super) fn spell_light(fx: &crate::game::Effect, t: &Terrain) -> Option<(Vec3, Vec3, f32)> {
    use crate::{
        actors::pose::smooth,
        net::replication::{n, s},
    };
    let age = fx.age - fx.delay;
    if age >= 0.74 {
        return None;
    }
    let k = n(&fx.data["k"]) as usize;
    let color = match s(&fx.data["type"]) {
        "cast" => match k {
            0..=4 | 20 => SUN,
            5..=9 | 21 => MOON,
            10..=14 | 22 => LEAF,
            15..=19 | 23 => SKY,
            _ => arts::tint(k),
        },
        "slam" => BLUSH,
        "heal" => LEAF,
        "level" => SUN,
        _ => return None,
    };
    let start = fx.start(t);
    if age < 0. {
        if s(&fx.data["type"]) != "cast" {
            return None;
        }
        return Some((start, color * (0.53 * smooth(0., fx.delay, fx.age)), 1.84));
    }
    let end = fx.end(t) + Vec3::Y * 1.03;
    let flight = crate::actors::combat::flight(k);
    let position = if flight > 0. && s(&fx.data["type"]) == "cast" {
        start.lerp(end, (age / flight).min(1.))
    } else {
        end
    };
    let power = smooth(0., 0.086, age) * (1. - smooth(0.17, 0.74, age));
    Some((position, color * power * 1.36, 4.56))
}
pub(super) fn field_color(kind: usize) -> Vec3 {
    arts::tint(kind)
}

/// Everything drawn flat on the ground that a player has to read.
pub(super) fn footprints(g: &Game) -> impl Iterator<Item = Vec4> + '_ {
    let casts = g.snapshot.foes.values().filter_map(|a| a.cast.as_ref());
    let warnings = casts.flat_map(|c| {
        let mut discs: Vec<(Vec2, f32)> = Vec::new();
        if let Some(axis) = c.axis {
            let axis = Vec2::from(axis);
            let steps = (axis.length() / c.radius.max(0.8)).ceil().clamp(1., 5.) as i32;
            let r = c.radius.max(axis.length() / steps as f32 * 0.62);
            discs.extend((0..=steps).map(|i| (c.origin() + axis * (i as f32 / steps as f32), r)));
        } else if c.fan.is_some() {
            discs.push((c.origin(), c.radius));
        } else {
            discs.extend(c.centers().map(|p| (p, c.radius)));
        }
        discs
    });
    let fields = g.snapshot.fields.iter();
    let fields = fields.map(|f| (vec2(f.x, f.z), f.radius));
    let aim = g.view.reticle.iter().map(|r| (r.at, r.radius));
    let chosen = g.selected().filter(|a| a.active()).map(|a| (a.pos, 1.05));
    warnings
        .chain(fields)
        .chain(aim)
        .map(|(p, r)| p.extend(r + 0.35).extend(1.))
        .chain(chosen.map(|(p, r)| p.extend(r).extend(0.75)))
}

pub fn draw(b: &mut Batch, c: &Camera, g: &Game, t: &Terrain, water: f32) {
    let mut brush = Brush::new(&mut b.dynamic, &mut b.glow, t, c);
    ambience::draw(&mut brush, c, g, water);
    let time = brush.time;
    let p = &g.snapshot.me;
    if let Some(reticle) = g.view.reticle {
        let color = if reticle.valid {
            [SUN, MOON, LEAF, SKY][p.c]
        } else {
            vec3(1., 0.086, 0.043)
        };
        let origin = t.point(reticle.at);
        brush.ring(origin, reticle.radius, 0.11, color, 1.);
        brush.ring(
            origin,
            reticle.radius - 0.18,
            0.035,
            color.lerp(FOAM, 0.43),
            1.,
        );
        brush.rune(origin, 0.82, color, time * 0.72);
        for i in 0..12 {
            let d = radial(i as f32 * TAU / 12. + time * 0.24);
            let at = t.point((origin + d * (reticle.radius - 0.34)).xz()) + Vec3::Y * 0.096;
            brush.gem(at, d, 0.16, 0.057, color.lerp(FOAM, 0.46));
            if i % 3 == 0 {
                brush.flare(at, 0.48, color * 0.46)
            }
        }
    }
    if let Some(selected) = g.selected().filter(|a| a.active()) {
        let pos = t.point(selected.pos);
        let name = selected
            .look
            .as_ref()
            .map(|l| l.kind.as_str())
            .unwrap_or_default();
        let r = if matches!(name, "alpha" | "cantor" | "king") {
            1.45
        } else {
            0.87
        };
        let color = match selected.role {
            Role::Foe => vec3(1., 0.19, 0.07),
            Role::Npc => GREENISH,
            _ => SKY,
        };
        brush.ring(pos, r, 0.069, color, 1.);
        for i in 0..4 {
            let d = radial(time * 0.49 + i as f32 * TAU * 0.25);
            let pos = t.point((pos + d * (r + 0.094)).xz()) + Vec3::Y * 0.154;
            brush.gem(pos, -Vec3::Y, 0.12, 0.061, color.lerp(SUN, 0.49));
        }
    }
    for a in g.snapshot.foes.values() {
        let pos = t.point(a.pos);
        if let Some(cast) = &a.cast {
            brush.telegraph(cast, g.elapsed);
        }
        if a.hp <= 0.
            && g.driver.pos.distance(a.pos) < 31.
            && !g.actors.all.get(&a.id).is_some_and(|a| a.collapse > 0.)
            && let Some(drop) = p.loot.get(&a.id)
        {
            let color = if drop.finds.is_empty() {
                SUN
            } else {
                vec3(0.42, 0.87, 1.)
            };
            for i in 0..7 {
                let v = (time * 0.69 + i as f32 * 0.36).fract();
                let at = pos
                    + radial(2.4 * i as f32 + time * 0.4) * (0.18 + v * 0.43)
                    + Vec3::Y * (0.32 + v * 0.86);
                let bright = (v * std::f32::consts::PI).sin();
                brush.gem(at, Vec3::Y, 0.098 * bright, 0.027 * bright, color);
                brush.flare(at, 0.24, color * (bright * 0.78));
            }
        }
        if a.hp <= 0. || g.driver.pos.distance(a.pos) > 33. {
            continue;
        }
        if a.rooted {
            for i in 0..7 {
                let d = radial(i as f32 * 2.39996);
                let at = pos + d * 0.59 + Vec3::Y * 0.32;
                brush.gem(at, Vec3::Y - d * 0.52, 0.37, 0.079, LEAF * 0.68);
            }
        }
        if a.stunned {
            for i in 0..4 {
                brush.gem(
                    pos + radial(time * 3.1 + i as f32 * 1.57) * 0.46 + Vec3::Y * 1.97,
                    Vec3::Y,
                    0.13,
                    0.074,
                    SUN,
                )
            }
        }
        if a.marks > 0 {
            for i in 0..a.marks {
                let phi = i as f32 * TAU / a.marks as f32 + time * 2.7;
                let at = pos + radial(phi) * 0.72 + Vec3::Y * (1.56 + phi.cos() * 0.13);
                let color = if p.c == 1 { MOON } else { SKY };
                brush.gem(at, Vec3::Y, 0.16, 0.087, color.lerp(FOAM, 0.41));
                brush.flare(at, 0.51, color * 0.52)
            }
        }
    }
    if let Some(anchor) = &p.anchor {
        let pos = t.point(vec2(anchor.x, anchor.z));
        brush.rune(pos, 1.43, MOON, time);
        brush.gem(
            pos + Vec3::Y * (1.26 + 0.15 * (time * 3.).sin()),
            Vec3::Y,
            0.49,
            0.172,
            MOON,
        );
    }
    for a in g
        .actors
        .all
        .values()
        .filter(|a| a.role == Role::Player && a.pos.distance_squared(g.driver.pos) < 25. * 25.)
    {
        let base = a.location();
        if a.barrier > 0. || a.id == p.id && p.buffs.contains_key("relay") {
            for i in 0..6 {
                let dir = radial(time * 1.94 + i as f32 * TAU / 6.);
                let at = base + Vec3::Y * (1.14 + dir.x * 0.13) + dir * 0.82;
                brush.gem(at, Vec3::Y, 0.21, 0.09, SUN);
                brush.flare(at, 0.48, SUN * 0.31);
            }
        }
        if a.id == p.id {
            if p.buffs.contains_key("sunrise") {
                brush.wing(
                    base + Vec3::Y * 1.51 + brush.forward * 0.28,
                    1.18,
                    SUN,
                    (time * 4.8).cos() * 0.79,
                )
            }
            if p.buffs.contains_key("seed") || p.buffs.contains_key("petals") {
                for i in 0..5 {
                    let k = i as f32 * TAU * 0.2 + time;
                    let center = base + radial(k) * 0.84 + Vec3::Y * (0.89 + k.sin() * 0.28);
                    brush.gem(center, radial(k + time), 0.103, 0.071, PINK)
                }
            }
            for i in 0..p.charge {
                let center =
                    base + Vec3::Y * 1.99 + radial(time * 2.16 + i as f32 * TAU / 3.) * 0.58;
                brush.flare(center, 0.33, SUN);
                brush.gem(center, Vec3::Y, 0.094, 0.048, FOAM);
            }
        }
    }
    for field in &g.snapshot.fields {
        if brush.light.v.len() + brush.solid.v.len() > 74_000 {
            break;
        }
        brush.field(
            field,
            field.until - g.snapshot.time - g.elapsed,
            field.owner == p.id,
        );
    }
    // Bound transient geometry even when multiple raid groups cast together.
    for fx in g.effects.iter().rev() {
        if brush.light.v.len() + brush.solid.v.len() > 100_000 {
            break;
        }
        if fx.from.distance(g.driver.pos) < 40. || fx.to.distance(g.driver.pos) < 40. {
            brush.event(fx)
        }
    }
}
const GREENISH: Vec3 = vec3(0.39, 1., 0.34);

pub(super) fn gathering(
    b: &mut Batch,
    c: &Camera,
    t: &Terrain,
    water: f32,
    tool: glam::Mat4,
    other: Option<glam::Mat4>,
    task: crate::actors::trades::Activity,
) {
    use crate::actors::{pose::smooth, trades::Trade};
    if c.eye.truncate().distance_squared(tool.w_axis.truncate()) > 33. * 33. {
        return;
    }
    let mut brush = Brush::new(&mut b.dynamic, &mut b.glow, t, c);
    let time = brush.time;
    match task.kind {
        Trade::Fishing => {
            // The float follows a cast, hits the pool and bobs as the line
            // goes slack. Both endpoints are independent of camera motion.
            let start = tool.transform_point3(vec3(0., 2.474, 0.338));
            let amount = smooth(0.072, 0.341, task.progress());
            let end = vec3(
                task.node.x,
                water + 0.078 + 0.041 * (time * 6.37).sin(),
                task.node.y,
            );
            let bob = (start - Vec3::Y * 0.43).lerp(end, amount)
                + Vec3::Y * (2.328 * amount * (1. - amount));
            let mut last = start;
            for k in 1..=12 {
                let u = k as f32 / 12.;
                let p = start.lerp(bob, u) - Vec3::Y * u * (1. - u) * (0.377 + 0.166 * amount);
                brush.strip(last, p, 0.0042, 0.0042, vec3(0.913, 0.87, 0.683), false);
                last = p;
            }
            brush.gem(bob, Vec3::Y, 0.111, 0.067, BLUSH);
            brush.gem(bob + Vec3::Y * 0.092, Vec3::Y, 0.061, 0.037, FOAM);
            if amount >= 1. {
                let v = (time * 1.161).fract();
                let radius = 0.16 + v * 0.328;
                let width = 0.014 * (1. - v);
                let at = vec3(end.x, water + 0.026, end.z);
                for i in 0..15 {
                    let a = TAU * i as f32 / 15.;
                    brush.strip(
                        at + radial(a) * radius,
                        at + radial(a + 0.39) * radius,
                        width,
                        width,
                        FOAM,
                        false,
                    )
                }
            }
        }
        Trade::Mining | Trade::Woodcutting | Trade::Smithing => {
            if let Some(v) = task.impact() {
                let at = match task.kind {
                    Trade::Woodcutting => tool.transform_point3(vec3(0., 0.868, 0.241)),
                    Trade::Smithing => other.unwrap_or(tool).transform_point3(vec3(0., 0.315, 0.)),
                    _ => tool.transform_point3(vec3(0., 0.819, 0.469)),
                };
                for i in 1..=10 {
                    let d = radial(2.4 * i as f32) * hash(7 * i)
                        + Vec3::Y * (1.13 + 0.492 * hash(11 * i));
                    let p = at + d * v - Vec3::Y * (1.62 * v * v);
                    if task.kind == Trade::Woodcutting {
                        brush.gem(
                            p,
                            d,
                            0.087,
                            0.025,
                            vec3(0.82, 0.485, 0.19) * (1. - v * 0.62),
                        )
                    } else {
                        brush.strip(p, p + d * 0.119, 0.012, 0.001, SUN * (1. - v), true);
                        brush.flare(p, 0.172, BLUSH * (1. - v));
                    }
                }
            }
        }
        Trade::Cooking => {
            let pan = other.unwrap_or(tool);
            let base = pan.transform_point3(vec3(0., 0.391, -0.063));
            let flip = ((task.progress() - 0.564) / 0.31).clamp(0., 1.);
            for k in 0..10 {
                let phase = k as f32 * 2.399;
                let jump = 4. * flip * (1. - flip) * (0.196 + 0.239 * hash(k));
                let at = base + radial(phase) * 0.084 + Vec3::Y * jump;
                brush.gem(
                    at,
                    radial(phase + jump * 9.),
                    0.084,
                    0.025,
                    [SUN, LEAF, BLUSH][k % 3] * 0.904,
                );
                let a = (task.elapsed * 1.418 + phase).fract();
                brush.flare(
                    base + radial(phase) * 0.076 + Vec3::Y * (0.105 + a * 0.391),
                    0.127,
                    SILVER * 0.128 * (1. - a),
                );
            }
        }
        Trade::Alchemy => {
            let a = tool.transform_point3(vec3(0., 0.27, 0.));
            let b = other.unwrap_or(tool).transform_point3(vec3(0., 0.161, 0.));
            let strength = smooth(0.811, 1., task.tip());
            if strength > 0.001 {
                brush.strip(a, b, 0.005 * strength, 0.01 * strength, SKY * 0.882, true);
                for k in 0..6 {
                    let v = (k as f32 * 0.319 + task.elapsed * 1.847).fract();
                    let at = b + radial(k as f32 * 2.39 + v) * 0.097 * v + Vec3::Y * (0.274 * v);
                    brush.flare(at, 0.096, MOON * (1. - v) * strength);
                }
            }
        }
        Trade::Tailoring | Trade::Leatherworking => {
            let a = tool.transform_point3(vec3(0., 0.114, 0.));
            let b = other
                .unwrap_or(tool)
                .transform_point3(vec3(0., 0.19, -0.028));
            let sag = (0.24 - a.distance(b)).max(0.);
            let mut last = a;
            for k in 1..=7 {
                let t = k as f32 / 7.;
                let p = a.lerp(b, t) - Vec3::Y * (2.14 * t * (1. - t) * sag);
                brush.strip(
                    last,
                    p,
                    0.0032,
                    0.0032,
                    if task.kind == Trade::Tailoring {
                        FOAM
                    } else {
                        SUN
                    },
                    false,
                );
                last = p;
            }
        }
        Trade::Jewelcrafting | Trade::Excavation | Trade::Woodworking => {
            let facet = task.kind == Trade::Jewelcrafting;
            let at = if facet {
                other.unwrap_or(tool).transform_point3(vec3(0., 0.153, 0.))
            } else {
                tool.transform_point3(vec3(0., 0.244, 0.))
            };
            if facet {
                brush.flare(at, 0.223, SKY * (task.progress() * TAU * 4.).sin().max(0.));
            }
            for k in 0..5 {
                let t = (task.elapsed * 2.53 + 0.772 * k as f32).fract();
                let d = radial(k as f32 * 2.39);
                let p = at + d * (0.22 * t) + Vec3::Y * ((0.47 - 0.64 * t) * t);
                if facet {
                    brush.flare(p, 0.067, FOAM * (1. - t));
                } else {
                    brush.gem(p, d, 0.05, 0.021, SUN * (0.773 - 0.619 * t));
                }
            }
        }
        Trade::Herbalism => {
            let at = t.point(task.node);
            for k in 0..7 {
                let v = (task.elapsed * 1.65 + 0.29 * k as f32).fract();
                let p = at
                    + radial(k as f32 * 2.39 + v * 1.178) * (0.172 + 0.292 * v)
                    + Vec3::Y * (0.296 + 0.741 * v);
                brush.gem(
                    p,
                    radial(5. * v + k as f32),
                    0.067,
                    0.032,
                    LEAF.lerp(SUN, 0.64),
                );
            }
        }
    }
}
