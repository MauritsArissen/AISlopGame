use super::{
    camera::{Camera, DETAIL},
    gpu::{Gpu, Target},
    landscape::{HORIZON, Landscape},
    mesh::{
        Batch, Instance,
        crowd::{CALL, CLOSE},
    },
    pipeline::Renderer,
    sky::{Moment, Sky, Weather, darkness},
    turf::Turf,
    visibility::{Frustum, IndoorBounds},
};
use crate::{
    actors::{Display, Look, pose::*},
    content::Rules,
    game::Game,
    terrain::Terrain,
};
use glam::{Mat4, Vec3, Vec3Swizzles, vec3};

pub struct World {
    terrain: Landscape,
    turf: Turf,
    weather: Weather,
    lamps: super::lighting::Lighting,
    batch: Batch,
    /// Livestock near the hero this frame, by its place in the rules.
    herd: Vec<(usize, crate::actors::Moment)>,
    arm: f32,
    last_time: f32,
}
// Fade only actors between the orbit camera and its subject. Sampling the
// sight line at the actor's chest keeps both boots and head in one silhouette.
// A combatant at the player's depth stays opaque, even from a steep angle.
fn foreground(eye: Vec3, forward: glam::Vec4, base: Vec3, size: f32, wide: bool) -> Option<f32> {
    let ray = forward.truncate();
    let delta = base - eye;
    if delta.length_squared() > (forward.w + size * 5.).powi(2) {
        return None;
    }
    let chest = delta + Vec3::Y * size * 1.04;
    let depth = chest.dot(ray);
    let margin = forward.w - depth;
    let lateral = chest.dot(ray.cross(Vec3::Y).normalize_or_zero()).abs();
    let height = (ray.y * depth - delta.y) / size;
    let radius = size * if wide { 1.38 } else { 0.64 };
    // The orbit can put an NPC a metre to the side yet closer to the
    // eye. Compare its body with the player's projected width there.
    let width = if wide { 0.72 } else { 0.33 };
    let overlap = width * size + 0.38 * (depth / forward.w).clamp(0., 1.);
    let across = 1. - smooth(0.37 * overlap, overlap, lateral);
    let vertical = smooth(-0.74, 0.19, height) * (1. - smooth(2.07, 3.10, height));
    let intervene = smooth(0.51, 1.81, margin) * across * vertical;
    let close = 1. - smooth(radius + 0.88, radius + 2.17, chest.length());
    Some((intervene * 0.91).max(close * smooth(0.06, 0.83, margin)))
}

impl World {
    pub fn new(g: &Gpu, r: &mut Renderer, t: &Terrain, rules: &Rules) -> Self {
        Self {
            terrain: Landscape::new(g, &mut r.library, t, rules),
            turf: Turf::new(g),
            weather: Default::default(),
            lamps: Default::default(),
            batch: Batch::default(),
            herd: Vec::new(),
            arm: 0.,
            last_time: 0.,
        }
    }
    fn camera(&mut self, target: &Target, g: &Game, r: &Rules, t: &Terrain) -> Camera {
        let dt = (g.time - self.last_time).clamp(0., 0.15);
        self.last_time = g.time;
        // The character and camera consume the very same predicted transform.
        let (floor, lift) = g
            .actors
            .all
            .get(&g.snapshot.me.id)
            .map(|a| (a.y, a.lift))
            .unwrap_or_else(|| (t.sample(g.driver.pos, true), g.driver.lift));
        let shoulder = if g.snapshot.me.mounted { 1.93 } else { 1.53 };
        let focus = vec3(g.driver.pos.x, floor + shoulder + lift, g.driver.pos.y);
        let view = &g.view;
        let (s, c) = view.yaw.sin_cos();
        let (up, fwd) = view.pitch.sin_cos();
        let dir = vec3(s * fwd, up, c * fwd);
        let interior = t.interior(g.driver.pos, floor + lift);
        let mut dist = if interior == 0 {
            view.distance
        } else {
            // Keep a shallow camera under the rafters when looking across
            // the room. Beyond a steep pitch the ceiling lifts for an
            // overhead view, without trapping the camera against a lamp.
            let clearance = t.ceiling(interior) - focus.y - 0.31;
            let ceiling_arm = if up > 0.01 {
                (clearance / up).max(4.05)
            } else {
                7.6
            };
            view.distance.min(7.6).min(ceiling_arm)
        };
        for i in 1..=(dist / 0.125).ceil() as usize {
            let d = (i as f32 * 0.125).min(dist);
            let p = focus + d * dir;
            if p.y < t.sample(p.xz(), true) + 0.19 || t.blocks_camera(p.xz(), p.y, interior) {
                dist = (d - 0.18).max(0.11);
                break;
            }
        }
        // A new scene, a reset clock or a warp must not inherit the short
        // camera arm of the preceding view. Close walls still retract at once.
        self.arm = if dt <= 0. || dt >= 0.15 || self.arm <= 0. || dist < self.arm {
            dist
        } else {
            self.arm + (dist - self.arm) * (1. - (-dt * 16.).exp())
        };
        let eye = focus + dir * self.arm;
        let time = g.realm_seconds().rem_euclid(super::sky::DAY as f64) as f32;
        let (climate, indoors) = self.weather.advance(t, focus.xz(), interior != 0, dt);
        let quality = g.options.quality;
        let sky = Sky::over(Moment {
            time,
            climate: &climate,
            indoors,
            horizon: HORIZON[quality],
            wind: 1.,
        });
        let mut camera = Camera::new(target.size(), eye, focus, 0.944, g.time, sky);
        camera.outdoors(&DETAIL[quality], darkness(time), &climate, r.water);
        if interior != 0 {
            let room = r.rooms[interior - 1];
            let middle = glam::vec2(room.x, room.z);
            camera.room = middle.extend(room.w * 0.5).extend(room.d * 0.5);
            camera.room_axis = room
                .axis
                .extend(room.ceiling)
                .extend(t.sample(middle, true));
        }
        camera.part_grass(g.actors.all.values().filter_map(|a| {
            let p = a.location();
            let wide = if a.motion.mounted { 1.25 } else { 0.72 };
            (p.distance_squared(eye) < 32. * 32.).then(|| p.extend(wide))
        }));
        // Sheep keep the turf short where they stand.
        let grazed = self.herd.iter().filter_map(|(i, now)| {
            let beast = &r.flock[*i];
            let wade = r.fauna[&beast.kind].habit != crate::content::Habit::Swim;
            wade.then(|| now.at.extend(0.34 + 0.5 * beast.size).extend(0.72))
        });
        camera.flatten_grass(super::effects::footprints(g).chain(grazed));
        camera
    }
    fn gather_herd(&mut self, g: &Game, rules: &Rules, t: &Terrain) {
        let people: Vec<_> = g
            .actors
            .all
            .values()
            .filter(|a| a.role == crate::game::actors::Role::Player)
            .map(|a| a.location().xz())
            .collect();
        self.herd.clear();
        for (i, beast) in rules.flock.iter().enumerate() {
            let home = glam::vec2(beast.x, beast.z);
            if home.distance(g.driver.pos) < 44. + 46. * beast.size.min(1.) {
                let breed = &rules.fauna[&beast.kind];
                let now = beast.moment(breed, g.realm_seconds(), &people, t);
                self.herd.push((i, now));
            }
        }
    }
    /// Hens in the yard, sheep on the hill and the dog by the door.
    #[allow(clippy::too_many_arguments)]
    fn livestock(
        &mut self,
        r: &Renderer,
        rules: &Rules,
        t: &Terrain,
        cam: &Camera,
        eye: &Frustum,
        shaded: &impl Fn(Vec3) -> bool,
    ) {
        let b = &mut self.batch;
        let view = cam.eye.truncate();
        for (i, now) in &self.herd {
            let beast = &rules.flock[*i];
            let range = 34. + 46. * beast.size.min(1.);
            let d = now.at.distance(view.xz());
            if d > range || b.bones.len() >= 2 * crate::actors::pose::JOINTS * 440 {
                continue;
            }
            let breed = &rules.fauna[&beast.kind];
            let swims = breed.habit == crate::content::Habit::Swim;
            let floor = if swims {
                rules.water - 0.29 * beast.size + 0.012 * (now.motion.t * 1.7).sin()
            } else {
                t.sample(now.at, true)
            };
            let p = vec3(now.at.x, floor, now.at.y);
            if !eye.sees_person(p) && !shaded(p) {
                continue;
            }
            let mut pose =
                crate::actors::creature(breed.family, &rules.pivots[&beast.kind], now.motion);
            if beast.young {
                // Young animals are all head and knees.
                for j in [1, 18, 19, 20, 26, 27] {
                    let skull = pose[1].w_axis.truncate();
                    if j != 1 {
                        pose[j] = Mat4::from_translation(skull)
                            * scale(1.24)
                            * Mat4::from_translation(-skull)
                            * pose[j];
                    }
                }
                pose[1] *= scale(1.24);
            }
            let slot = r.library.skeleton(b, &beast.kind, &pose);
            let root = Mat4::from_translation(p) * ry(now.yaw) * scale(beast.size);
            let fade = foreground(view, cam.forward, p, beast.size, true);
            let mesh = if d > 9. + 9. * beast.size {
                format!("{}/far", beast.kind)
            } else {
                beast.kind.clone()
            };
            b.add(
                r.library.id(&mesh),
                Instance::at(root).foreground(fade).skin(slot, 0.),
            );
            if swims {
                continue;
            }
            let foot = p + Vec3::Y * 0.04;
            let u = root.x_axis.truncate() * 0.52;
            let v = root.z_axis.truncate() * 0.98;
            b.dynamic.quad(
                [foot - u - v, foot + u - v, foot + u + v, foot - u + v],
                [0.74, 0., 0.],
                -5.,
            );
        }
    }
    pub fn render(
        &mut self,
        gpu: &Gpu,
        r: &mut Renderer,
        target: &Target,
        g: &Game,
        rules: &Rules,
        t: &Terrain,
    ) -> Camera {
        self.gather_herd(g, rules, t);
        let mut cam = self.camera(target, g, rules, t);
        cam.lighting = self.lamps.nearby(&cam, g, rules, t);
        let b = &mut self.batch;
        r.library.tend(gpu);
        b.reset(r.library.meshes.len());
        let active_room = t.interior(
            g.driver.pos,
            t.sample(g.driver.pos, true) + g.driver.visible_lift(t),
        );
        self.terrain.add(
            gpu,
            &mut r.library,
            t,
            b,
            &cam,
            g.options.quality,
            rules.water,
            &g.snapshot.depleted,
            g.realm_seconds().rem_euclid(Game::HOUR * 12.) as f32,
            active_room,
        );
        let eye = Frustum::new(cam.vp);
        // Off screen, someone still matters while their shadow is in view.
        let suns: Vec<_> = cam.slices().iter().map(|&m| Frustum::new(m)).collect();
        let shaded = |p: Vec3| suns.iter().any(|s| s.sees_person(p));
        // The paddock is scenery. Reuse the mount's skinning palette and
        // lighting without introducing targetable enemies or network actors.
        let seconds = g.realm_seconds();
        for (i, horse) in rules.paddock.iter().enumerate() {
            let at = glam::vec2(horse.x, horse.z);
            if at.distance_squared(cam.eye.truncate().xz()) > 76. * 76. {
                continue;
            }
            let p = vec3(at.x, t.sample(at, true), at.y);
            if !eye.sees_person(p) && !shaded(p) {
                continue;
            }
            let pose = crate::actors::graze(
                seconds.rem_euclid(86400.) as f32,
                seconds.rem_euclid(Game::HOUR) as f32,
                i % 2 == 1,
            );
            let slot = r.library.skeleton(b, "horse", &pose);
            let root = Mat4::from_translation(p) * ry(horse.yaw) * scale(horse.size);
            let fade = foreground(cam.eye.truncate(), cam.forward, p, horse.size, true);
            b.add(
                r.library.id(&horse.mesh),
                Instance::at(root).foreground(fade).skin(slot, 0.),
            );
            let foot = p + Vec3::Y * 0.047;
            let u = root.x_axis.truncate() * 0.871;
            let v = root.z_axis.truncate() * 1.41;
            b.dynamic.quad(
                [foot - u - v, foot + u - v, foot + u + v, foot - u + v],
                [0.83, 0., 0.],
                -5.,
            );
        }
        self.livestock(r, rules, t, &cam, &eye, &shaded);
        let b = &mut self.batch;
        for a in g.actors.all.values() {
            let Some(look) = &a.look else { continue };
            let p = a.location();
            if p.distance_squared(cam.eye.truncate()) > 65. * 65.
                || b.bones.len() >= 2 * crate::actors::pose::JOINTS * 508
            {
                continue;
            }
            // Cull townspeople before solving their arm and leg poses.
            // Keep an offscreen resident when their shadow is still visible.
            if look.npc.is_some() {
                if !eye.sees_person(p) && !shaded(p) {
                    continue;
                }
                if a.workplace != 0 && active_room != a.workplace {
                    let room = rules.rooms[a.workplace - 1];
                    let delta = cam.eye.truncate().xz() - glam::vec2(room.x, room.z);
                    if !IndoorBounds::person(room, a.pos).visible(room, delta) {
                        continue;
                    }
                }
            }
            if let Some(f) = &a.companion {
                let ground = f.location();
                let transform = Mat4::from_translation(ground) * ry(f.angle) * scale(f.scale);
                let pose = f.look.animate(rules, f.motion);
                let slot = r.library.skeleton(b, &f.look.kind, &pose);
                b.add(
                    r.library.id(&f.mesh),
                    Instance::at(transform)
                        .foreground(foreground(
                            cam.eye.truncate(),
                            cam.forward,
                            ground,
                            f.scale,
                            true,
                        ))
                        .skin(slot, 0.),
                );
                let base = vec3(ground.x, f.floor + 0.026, ground.z);
                let d = f.scale * 0.86;
                let (u, v) = (Vec3::X * d, Vec3::Z * d);
                let strength = 0.78 / (1. + (ground.y - f.floor) * 2.);
                b.dynamic.quad(
                    [base - u - v, base + u - v, base + u + v, base - u + v],
                    [strength, 0., 0.],
                    -5.,
                );
            }
            if a.id == g.snapshot.me.id && self.arm < 1.6 {
                continue;
            }
            let yaw = ry(crate::actors::combat::facing(a.angle, a.motion));
            let size = look.size(rules);
            let fade = if a.id == g.snapshot.me.id {
                None
            } else {
                foreground(
                    cam.eye.truncate(),
                    cam.forward,
                    p,
                    if a.motion.mounted { 1.46 } else { size },
                    a.motion.mounted || look.beast(rules),
                )
            };
            let root = Mat4::from_translation(p) * yaw * scale(size);
            // Settle creatures onto their flanks about their centre of mass,
            // keeping both the body and its loot marker at the kill position.
            let root = if look.beast(rules) {
                let (pivot, rest) = match rules.skin(&look.kind) {
                    "crab" | "hermit" | "fiddler" => (0.45, 0.28),
                    "couture" | "moth" | "lanternfly" => (1.32, 0.23),
                    "gander" | "reeve" => (0.60, 0.29),
                    _ => (0.81, 0.25),
                };
                let k = smooth(0., 1., a.fall);
                let turn = if pivot > 1. {
                    rx(1.48 * k)
                } else {
                    rz(1.43 * k)
                };
                root * tr(0., pivot + (rest - pivot) * k, 0.) * turn * tr(0., -pivot, 0.)
            } else {
                root * tr(0., a.fall * 0.135, -a.fall * 0.88) * rx(a.fall * 1.52)
            };
            let mut pose = look.animate(rules, a.motion);
            if a.motion.mounted {
                let horse = Look::creature("horse");
                let mut mount = horse.animate(rules, a.motion);
                crate::actors::reins(&mut mount, &pose);
                let variant = g
                    .snapshot
                    .users
                    .get(&a.id)
                    .and_then(|owner| rules.barding.iter().find(|b| b.id == owner.barding));
                let mesh = variant.map_or_else(
                    || r.library.id("horse"),
                    |b| r.library.id(&format!("horse/{}", b.id)),
                );
                let palette = r.library.skeleton(b, "horse", &mount);
                b.add(
                    mesh,
                    Instance::at(root * scale(horse.size(rules)))
                        .foreground(fade)
                        .skin(palette, 0.),
                );
            }
            if let Some(activity) = a.motion.work {
                let tool = root * activity.transform(&pose);
                let (name, partner) = activity.kind.tools();
                b.add(r.library.id(name), Instance::at(tool).foreground(fade));
                let other = partner.map(|key| {
                    let at = root * activity.bench_tool(&pose, 1);
                    b.add(r.library.id(key), Instance::at(at).foreground(fade));
                    at
                });
                super::effects::gathering(b, &cam, t, rules.water, tool, other, activity);
            }
            let stowed = a.motion.mounted || a.motion.work.is_some() || a.motion.sheathed > 0.5;
            let away = p.distance(cam.eye.truncate());
            if let Some(face) = look.npc.filter(|_| away < CALL) {
                r.library.call(gpu, face);
            }
            let display = if look.npc.is_some() && away > CLOSE {
                Display::Distant
            } else if stowed && look.stow(&mut pose) {
                Display::Stowed
            } else {
                Display::Armed
            };
            look.add(
                &r.library,
                b,
                Instance::at(root).foreground(fade),
                &pose,
                if a.impact > 0. { 0. } else { a.flash },
                display,
            );
            let support = if a.lift > 0. {
                t.support_below(a.pos, a.y, p.y)
            } else {
                a.y
            };
            let raised = support > a.y + 0.05;
            let floor = vec3(p.x, support + if raised { 0.021 } else { 0.054 }, p.z);
            let height = (p.y - support).max(0.);
            let weight = 0.84 / (1. + height * 1.35);
            let w = if raised {
                0.39
            } else {
                1.07 * look.size(rules) + height * 0.15
            };
            let (mut u, mut v) = (Vec3::X * w, Vec3::Z * w * 0.87);
            // Tilt the contact shadow with the tiles, stopping at gutters
            // and chimney edges instead of projecting onto the street.
            if raised
                && let Some(roof) = t.roof(a.pos)
                && (roof.top - support).abs() < 0.03
            {
                let sample = |x, z| t.roof(a.pos + glam::vec2(x, z)).map_or(support, |r| r.top);
                u.y = ((sample(u.x, 0.) - sample(-u.x, 0.)) * 0.5).clamp(-1.85 * w, 1.85 * w);
                v.y = ((sample(0., v.z) - sample(0., -v.z)) * 0.5).clamp(-1.85 * w, 1.85 * w);
            }
            b.dynamic.quad(
                [floor - u - v, floor + u - v, floor + u + v, floor - u + v],
                [weight, 0., 0.],
                -5.,
            );
        }
        super::effects::draw(b, &cam, g, t, rules);
        self.turf.grow(gpu, t, rules, &cam);
        r.render(gpu, b, target, cam, Some(&self.turf));
        cam
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn only_a_foreground_silhouette_is_dimmed() {
        let eye = vec3(0., 1.53, 6.);
        let facing = Vec3::NEG_Z.extend(6.);
        let fade = |x, z| foreground(eye, facing, vec3(x, 0., z), 1., true).unwrap_or_default();
        assert_eq!(fade(0., 5.), 1.);
        assert!(fade(0., 3.2) > 0.88);
        assert!(fade(1.3, 3.2) < fade(0., 3.2));
        // A shopkeeper is closer to the eye but beside the hero.
        assert_eq!(
            foreground(eye, facing, vec3(0.8, 0., 1.78), 1.075, false),
            Some(0.)
        );
        for (x, z) in [(0., 0.), (0., -4.), (2.5, 2.), (-13., -11.)] {
            assert_eq!(fade(x, z), 0.);
        }
        assert_eq!(
            foreground(eye, facing, vec3(0., -4., 3.), 1., true),
            Some(0.)
        );
    }
}
