//! Carry a small, bounded set of local lights in the camera uniform. Light
//! candidates are shared by all surfaces, including skin and equipped gear.
//! The shadow pass, portraits and transparent effects need no extra draws.
use super::{camera::Camera, effects};
use crate::{
    actors::pose::smooth,
    content::{Room, Rules},
    game::Game,
    terrain::Terrain,
};
use bytemuck::{Pod, Zeroable};
use glam::{Vec3, Vec3Swizzles, Vec4, vec2, vec3, vec4};

const LIMIT: usize = 24;
// Tones are painted in display space. Lamps shine in linear light.
const POWER: f32 = 1.05;
fn energy(tone: Vec3) -> Vec3 {
    tone.max(Vec3::ZERO).powf(1.4) * POWER
}
fn paint(energy: Vec3) -> Vec3 {
    (energy / POWER).powf(1. / 1.4)
}

#[derive(Clone, Copy, Pod, Zeroable, Default)]
#[repr(C)]
struct Source {
    position: Vec4,
    color: Vec4,
    walls: Vec4,
    axis: Vec4,
}

#[derive(Clone, Copy, Pod, Zeroable, Default)]
#[repr(C)]
pub(crate) struct Lights {
    meta: [u32; 4],
    bulbs: [Source; LIMIT],
}

impl Lights {
    // Halos share the same positions and envelope as diffuse light. No
    // extra scene traversal, and a chandelier uses one broad bounce only.
    pub(super) fn halos(&self) -> impl Iterator<Item = (Vec3, Vec3, f32)> + '_ {
        self.bulbs[..self.meta[0] as usize]
            .iter()
            .filter_map(|bulb| {
                let p = bulb.position.truncate();
                let reach = 1. / bulb.position.w.sqrt();
                if reach > 7. || bulb.color.w > 0. && p.y > bulb.color.w - 1. {
                    return None;
                }
                Some((p, paint(bulb.color.truncate()), reach))
            })
    }
}

#[derive(Default)]
pub(super) struct Lighting {
    candidates: Vec<(f32, Source)>,
}

fn walls(room: Option<&Room>) -> Vec4 {
    room.map_or(Vec4::ZERO, |r| vec4(r.x, r.z, r.w * 0.5, r.d * 0.5))
}

impl Lighting {
    pub fn nearby(&mut self, camera: &Camera, g: &Game, r: &Rules, t: &Terrain) -> Lights {
        let focus = camera.eye.truncate() + camera.forward.truncate() * camera.forward.w;
        let night = camera.params[1];
        let active = t.interior(focus.xz(), focus.y);
        // A dark hall is seen from end to end by its own lamps alone.
        let sight = if camera.buried() { 46f32 } else { 26. };
        self.candidates.clear();
        let mut offer = |point: Vec3, tint: Vec3, radius: f32, room: Option<&Room>| {
            let d = focus.distance_squared(point);
            if d > sight * sight {
                return;
            }
            let near = sight * 0.54;
            let weight = 1. - smooth(near * near, sight * sight, d);
            let priority = tint.max_element() * weight * radius / (7. + d);
            if priority <= 0.0001 {
                return;
            }
            let bounds = walls(room);
            self.candidates.push((
                priority,
                Source {
                    position: point.extend(1. / (radius * radius)),
                    color: (energy(tint) * weight).extend(room.map_or(0., |r| r.ceiling)),
                    walls: bounds,
                    axis: room.map_or(Vec4::ZERO, |r| {
                        vec4(r.axis.x, -r.axis.y, r.axis.y, r.axis.x)
                    }),
                },
            ));
        };
        if camera.buried() {
            // Eyes get used to the dark. Whoever you play stays readable, and
            // so does the floor a step ahead.
            let at = g.driver.pos;
            let feet = t.sample(at, true) + g.driver.lift;
            let back = (camera.eye.truncate().xz() - at).normalize_or_zero() * 2.8;
            let over = vec3(at.x + back.x, feet + 3.2, at.y + back.y);
            offer(over, vec3(0.40, 0.40, 0.45), 11., None);
        }
        for l in &r.lights {
            let p = Vec3::from(l.pos);
            if p.distance_squared(focus) > sight * sight {
                continue;
            }
            let room = l.room.checked_sub(1).map(|id| &r.rooms[id]);
            if l.room != 0 && active != l.room && p.distance_squared(focus) > 88. {
                continue;
            }
            let angle = g.time * 11.82 + p.x * 6.37 + p.z * 7.9;
            let flutter = 1. + l.pulse * (angle.sin() + 0.44 * (angle * 0.611).sin());
            let daylight = if room.is_some() {
                0.87 + 0.22 * night
            } else {
                0.055 + 1.95 * night
            };
            offer(p, Vec3::from(l.tone) * flutter * daylight, l.reach, room)
        }
        let room_at = |pos: Vec3| {
            t.interior(pos.xz(), pos.y)
                .checked_sub(1)
                .map(|i| &r.rooms[i])
        };
        for fx in g.effects.iter().rev().take(36) {
            if let Some((pos, tone, reach)) = effects::spell_light(fx, t, r) {
                offer(pos, tone, reach, room_at(pos))
            }
        }
        // Whatever burns or rings on the floor of the vault lights it up.
        let now = g.realm_seconds();
        for h in &g.snapshot.me.hazards {
            use crate::net::replication::Peril;
            let (tone, reach) = match h.kind {
                Peril::Pool if h.age(now) > -0.4 => (vec3(1., 0.46, 0.12) * 0.62, h.radius * 2.4),
                Peril::Blast => (vec3(1., 0.22, 0.08) * 0.42 * h.share(now), h.radius * 1.7),
                Peril::Arms => (vec3(0.24, 0.55, 1.) * 0.9, 13.),
                Peril::Ring => (vec3(0.24, 0.55, 1.) * 0.7, 9.),
                _ => continue,
            };
            let at = t.point(g.middle(h)) + Vec3::Y * 0.9;
            offer(
                at,
                tone * (h.left(now) * 2.).min(1.),
                reach.clamp(3., 14.),
                None,
            );
        }
        // The wardens bring a light of their own, as bright as they burn.
        for a in g.actors.all.values() {
            let kind = a.look.as_ref().map_or("", |l| l.kind.as_str());
            let (tone, high, ahead) = match kind {
                "tallow" => (vec3(1., 0.55, 0.22) * 0.5, 2.0, 3.),
                "sexton" => (vec3(0.90, 0.95, 0.66) * 0.72, 2.3, 2.6),
                "unrung" => (vec3(0.42, 0.66, 1.) * 0.55, 3., 3.),
                _ => continue,
            };
            let way = vec3(a.angle.sin(), 0., a.angle.cos());
            let at = a.location() + Vec3::Y * high * (1. - 0.6 * a.fall) + way * ahead;
            let burn = a.motion.act.glow(a.motion.t).min(2.2);
            offer(at, tone * 0.85 * burn, 8.5, None);
        }
        for f in &g.snapshot.fields {
            let left = f.until - g.snapshot.time - g.elapsed;
            if left <= 0. {
                continue;
            }
            let position = t.point(vec2(f.x, f.z)) + Vec3::Y * 0.78;
            let color = effects::field_color(f.kind, r)
                * smooth(0., 0.41, left)
                * (0.66 + 0.134 * (g.time * 4.01).sin());
            offer(
                position,
                color,
                (f.radius * 1.37).clamp(2.8, 6.51),
                room_at(position),
            )
        }
        // The first of them is no flame, so it lights no dust in the air.
        if let Some((_, own)) = self.candidates.first_mut().filter(|_| camera.buried()) {
            own.axis.w = -1.;
        }
        let max = match g.options.quality {
            0 => 6,
            1 => 12,
            _ => LIMIT,
        };
        self.finish(max)
    }
    fn finish(&mut self, limit: usize) -> Lights {
        let mut lights = Lights::default();
        self.candidates.sort_unstable_by(|a, b| b.0.total_cmp(&a.0));
        let cutoff = self.candidates.get(limit).map_or(0., |c| c.0);
        for &(priority, mut src) in self.candidates.iter().take(limit) {
            // A lamp leaving the budget fades into its replacement. Close
            // lights at the same distance (e.g. a hall) stay equally bright.
            let k = if cutoff > 0. {
                0.21 + 0.79 * smooth(cutoff, cutoff * 1.84, priority)
            } else {
                1.
            };
            src.color = (src.color.truncate() * k).extend(src.color.w);
            lights.bulbs[lights.meta[0] as usize] = src;
            lights.meta[0] += 1;
        }
        lights
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn lamps_match_every_room_and_have_a_fixed_gpu_budget() {
        let r = Rules::read(&crate::assets::Assets::bundled().unwrap()).unwrap();
        let mut counts = vec![0; r.rooms.len() + 1];
        for l in &r.lights {
            counts[l.room] += 1;
            assert!(Vec3::from(l.pos).is_finite() && l.reach > 0. && l.pulse >= 0.);
            if l.room != 0 {
                let room = r.rooms[l.room - 1];
                assert!(
                    room.contains(Vec3::from(l.pos).xz()) && l.pos[1] < room.ceiling,
                    "room {} lamp {:?}",
                    l.room,
                    l.pos
                )
            }
        }
        assert!(counts[0] > 100);
        assert!(counts.iter().skip(1).all(|n| *n >= 2));
        let mut set = Lighting::default();
        for n in 1..=35 {
            set.candidates.push((
                n as f32,
                Source {
                    position: Vec4::splat(n as f32),
                    ..Default::default()
                },
            ))
        }
        for k in [6, 12, LIMIT] {
            let list = set.finish(k);
            assert_eq!(list.meta[0] as usize, k);
            assert_eq!(list.bulbs[0].position.x, 35.);
            assert_eq!(list.bulbs[k - 1].position.x, (36 - k) as f32);
        }
        assert_eq!(std::mem::size_of::<Lights>(), 16 + LIMIT * 64);
    }
}
