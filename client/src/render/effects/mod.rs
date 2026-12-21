mod arts;
mod brush;
mod casts;
use self::brush::*;
use super::{camera::Camera, mesh::Batch};
use crate::{
    game::{Game, actors::Role},
    terrain::Terrain,
};
use glam::{Vec3, Vec3Swizzles, vec2, vec3};
use std::f32::consts::TAU;

pub fn draw(b: &mut Batch, c: &Camera, g: &Game, t: &Terrain) {
    let mut brush = Brush::new(&mut b.dynamic, &mut b.glow, t, c);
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
            let center = t.point(vec2(cast.x, cast.z));
            let percent = (1. - (cast.left - g.elapsed) / 1.65).clamp(0., 1.);
            let color = vec3(1., 0.099, 0.043);
            brush.ring(center, cast.radius, 0.143, color, 1.);
            brush.ring(center, cast.radius - 0.18, 0.063, SUN, percent);
            let inner = cast.radius * percent;
            brush.ring(center, inner, 0.098, color.lerp(SUN, percent), 1.);
            for i in 0..16 {
                let d = radial(i as f32 * TAU / 16.);
                let p = t.point((center + d * (cast.radius - 0.2)).xz()) + Vec3::Y * 0.137;
                brush.gem(p, Vec3::Y, 0.118 + 0.11 * percent, 0.054, color);
                if i % 2 == 0 {
                    brush.flare(p, 0.51, color * 0.43);
                }
            }
            for i in 0..24 {
                let (a, b) = (i as f32 * TAU / 24., (i + 1) as f32 * TAU / 24.);
                let h = Vec3::Y * 0.065;
                let v = |d| t.point((center + radial(d) * cast.radius).xz()) + h;
                brush
                    .solid
                    .quad([center + h, v(a), v(b), center + h], color.to_array(), -22.);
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
