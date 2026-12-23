//! The trail behind a blade. It is not a painted arc: the hero is posed again
//! at the last moments of the swing, and the edge is drawn where it was.
use super::brush::*;
use crate::{
    actors::{Look, combat, moves, pose::Motion},
    content::Rules,
    game::actors::Actor,
    render::{camera::Camera, mesh::Batch},
    terrain::Terrain,
};
use glam::{Mat4, Vec3};

/// Seconds for which a trail hangs in the air.
const LINGER: f32 = 0.2;
const STEPS: usize = 18;

/// The class resource is full: a light runs along the weapon now and then.
pub fn brim(b: &mut Batch, c: &Camera, t: &Terrain, look: &Look, tint: Vec3, weapon: Mat4) {
    let mut brush = Brush::new(&mut b.dynamic, &mut b.glow, t, c);
    let (base, tip) = look.edge();
    let u = (brush.time * 0.62).fract() * 2.2;
    if u < 1. {
        let at = |u: f32| weapon.transform_point3(Vec3::Y * (base + (tip - base) * u));
        let k = pulse(u);
        brush.gleam(at((u - 0.3).max(0.)), at((u + 0.12).min(1.)), 0.05, tint, k);
        brush.flare(at(u), 0.2 * k, tint * k);
    }
}
pub fn wake(b: &mut Batch, c: &Camera, t: &Terrain, r: &Rules, a: &Actor, look: &Look, root: Mat4) {
    let m = a.motion;
    if m.gesture == 0 || m.cast <= 0. || look.npc.is_some() || !look.kind.is_empty() {
        return;
    }
    let act = moves::get(m.gesture);
    let span = combat::span(&m);
    let now = 1. - m.cast;
    let linger = LINGER / span;
    let (base, tip) = look.edge();
    // The trail starts a little below the edge, so it reads from afar.
    let base = base * 0.4;
    let light = a.tint.map_or(FOAM, |t| t.light());
    for (hand, from, to) in moves::cuts(act) {
        let head = now.min(to);
        let tail = (now - linger).max(from);
        if head - tail < 0.012 || !look.gear.contains_key("weapon") {
            continue;
        }
        // Once the cut is over what is left of it thins out in place.
        let left = fade((now - to) / linger);
        let path: [_; STEPS] = std::array::from_fn(|i| {
            let u = i as f32 / (STEPS - 1) as f32;
            let phase = tail + (head - tail) * u;
            let pose = look.animate(
                r,
                Motion {
                    cast: 1. - phase,
                    ..m
                },
            );
            let at = root * pose[20 + hand];
            (
                at.transform_point3(Vec3::Y * base),
                at.transform_point3(Vec3::Y * tip),
                left * (0.3 + 0.7 * u),
            )
        });
        let mut brush = Brush::new(&mut b.dynamic, &mut b.glow, t, c);
        // Steel first. The colour of the school only stains it.
        brush.wake(&path, FOAM.lerp(light, 0.38));
    }
}
