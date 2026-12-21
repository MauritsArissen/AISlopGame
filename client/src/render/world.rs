use super::{
    camera::Camera,
    gpu::{Gpu, Target},
    landscape::Landscape,
    mesh::Batch,
    pipeline::Renderer,
};
use crate::{
    actors::{Look, pose::*},
    content::Rules,
    game::Game,
    terrain::Terrain,
};
use glam::{Mat4, Vec3, Vec3Swizzles, vec3};

pub struct World {
    terrain: Landscape,
    batch: Batch,
    arm: f32,
    last_time: f32,
}
impl World {
    pub fn new(g: &Gpu, r: &mut Renderer, t: &Terrain, rules: &Rules) -> Self {
        Self {
            terrain: Landscape::new(g, &mut r.library, t, rules),
            batch: Batch::default(),
            arm: 0.,
            last_time: 0.,
        }
    }
    fn camera(&mut self, target: &Target, g: &Game, t: &Terrain) -> Camera {
        let dt = (g.time - self.last_time).clamp(0., 0.15);
        self.last_time = g.time;
        // The character and camera consume the very same predicted transform.
        let (floor, lift) = g
            .actors
            .all
            .get(&g.snapshot.me.id)
            .map(|a| (a.y, a.lift))
            .unwrap_or_else(|| (t.sample(g.driver.pos, true), g.driver.lift));
        let shoulder = if g.snapshot.me.mounted { 2.04 } else { 1.53 };
        let focus = vec3(
            g.driver.pos.x,
            floor + shoulder + lift * 0.36,
            g.driver.pos.y,
        );
        let view = &g.view;
        let (s, c) = view.yaw.sin_cos();
        let (up, fwd) = view.pitch.sin_cos();
        let dir = vec3(s * fwd, up, c * fwd);
        let mut dist = view.distance;
        for i in 1..=(dist / 0.125).ceil() as usize {
            let d = (i as f32 * 0.125).min(dist);
            let p = focus + d * dir;
            if p.y < t.sample(p.xz(), true) + 0.19 || t.blocks_camera(p.xz(), p.y) {
                dist = (d - 0.18).max(0.52);
                break;
            }
        }
        self.arm = if self.arm <= 0. || dist < self.arm {
            dist
        } else {
            self.arm + (dist - self.arm) * (1. - (-dt * 16.).exp())
        };
        let eye = focus + dir * self.arm;
        let night =
            ((g.snapshot.time * std::f32::consts::TAU / 1200.).cos() * -1.6 - 0.39).clamp(0., 1.);
        Camera::new(
            target,
            eye,
            focus,
            0.944,
            g.time,
            night,
            false,
            g.options.quality > 0,
        )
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
        let cam = self.camera(target, g, t);
        let b = &mut self.batch;
        b.reset(r.library.meshes.len());
        self.terrain.add(
            b,
            &cam,
            g.options.quality,
            rules.water,
            &g.snapshot.depleted,
        );
        for a in g.actors.all.values() {
            let Some(look) = &a.look else { continue };
            let p = a.location();
            if p.distance_squared(cam.eye.truncate()) > 65. * 65. || b.bones.len() >= 24 * 508 {
                continue;
            }
            if a.id == g.snapshot.me.id && self.arm < 1.6 {
                continue;
            }
            let yaw = ry(a.angle);
            let root =
                Mat4::from_translation(p) * yaw * rx(a.fall * 1.52) * scale(look.size(rules));
            if a.motion.mounted {
                let horse = Look::creature("horse");
                let pose = horse.animate(rules, a.motion);
                horse.add(
                    rules,
                    &r.library,
                    b,
                    root * scale(horse.size(rules)),
                    &pose,
                    0.,
                    false,
                );
            }
            let pose = look.animate(rules, a.motion);
            look.add(rules, &r.library, b, root, &pose, a.flash, false);
            let support = if a.lift > 0. {
                t.support(a.pos, a.y)
            } else {
                a.y
            };
            let raised = support > a.y + 0.05;
            let floor = vec3(p.x, support + if raised { 0.012 } else { 0.039 }, p.z);
            let height = (p.y - support).max(0.);
            let weight = 0.84 / (1. + height * 1.35);
            let w = if raised {
                0.39
            } else {
                1.07 * look.size(rules) + height * 0.15
            };
            let (u, v) = (Vec3::X * w, Vec3::Z * w * 0.87);
            b.dynamic.quad(
                [floor - u - v, floor + u - v, floor + u + v, floor - u + v],
                [weight, 0., 0.],
                -5.,
            );
        }
        super::effects::draw(b, &cam, g, t);
        r.render(gpu, b, target, cam);
        cam
    }
}
