//! All portraits and outfitting views use the same animated meshes and gear
//! selection as the main camera. Small faces are cached in named offscreen slots.
use super::{
    camera::Camera,
    gpu::{Gpu, Target},
    gui::Painter,
    mesh::{Batch, Instance},
    pipeline::Renderer,
};
use crate::{
    actors::{
        Display, Look,
        pose::{Motion, ry},
    },
    content::Rules,
};
use egui::TextureId;
use glam::vec3;

#[derive(Default)]
pub struct Portraits {
    list: Vec<Request>,
}
struct Request {
    look: Look,
    full: bool,
    close: bool,
    yaw: f32,
}
impl Portraits {
    pub fn reset(&mut self) {
        self.list.clear()
    }
    pub fn request(&mut self, look: &Look, yaw: Option<f32>) -> TextureId {
        self.add(look, yaw, false)
    }
    pub fn close_up(&mut self, look: &Look, yaw: f32) -> TextureId {
        self.add(look, Some(yaw), true)
    }
    fn add(&mut self, look: &Look, yaw: Option<f32>, close: bool) -> TextureId {
        let pos = self
            .list
            .iter()
            .position(|o| {
                o.look == *look
                    && o.full == yaw.is_some()
                    && o.close == close
                    && o.yaw == yaw.unwrap_or(-0.278)
            })
            .unwrap_or_else(|| {
                let i = self.list.len();
                self.list.push(Request {
                    look: look.clone(),
                    full: yaw.is_some(),
                    close,
                    yaw: yaw.unwrap_or(-0.278),
                });
                i
            });
        TextureId::User(100 + pos as u64)
    }
}
struct Slot {
    image: Target,
    look: Look,
    age: f32,
}
#[derive(Default)]
pub struct Studio {
    slots: Vec<Slot>,
    batch: Batch,
}
impl Studio {
    pub fn draw(
        &mut self,
        g: &Gpu,
        painter: &mut Painter,
        r: &Rules,
        renderer: &mut Renderer,
        requests: &Portraits,
        time: f32,
    ) {
        for (i, req) in requests.list.iter().enumerate() {
            let (w, h) = if req.full { (655, 756) } else { (176, 176) };
            if self.slots.get(i).is_none_or(|slot| slot.image.width != w) {
                let target = Target::new(g, w, h);
                painter.register(g, i as u64 + 100, &target.image);
                let slot = Slot {
                    image: target,
                    look: Look::default(),
                    age: -10.,
                };
                if self.slots.len() == i {
                    self.slots.push(slot)
                } else {
                    self.slots[i] = slot
                }
            }
            let slot = &mut self.slots[i];
            let look = &req.look;
            if !req.full && slot.look == *look && (time - slot.age).abs() < 0.095 {
                continue;
            }
            slot.age = time;
            slot.look = look.clone();
            self.batch.reset(renderer.library.meshes.len());
            let pose = look.animate(
                r,
                Motion {
                    t: time,
                    portrait: !req.full || req.close,
                    ..Default::default()
                },
            );
            let rotation = ry(req.yaw);
            if let Some(face) = look.npc {
                renderer.library.call(g, face);
            }
            look.add(
                &renderer.library,
                &mut self.batch,
                Instance::at(rotation),
                &pose,
                0.,
                if req.full && !req.close {
                    Display::Armed
                } else {
                    Display::Portrait
                },
            );
            let (focus, eye, fov) = if req.close {
                let mut focus = rotation.transform_point3(look.joint(r, &pose));
                focus.y -= 0.075;
                (focus, focus + vec3(0., 0.055, 2.25), 0.435)
            } else if req.full {
                let tall =
                    look.gear.contains_key("head") && !look.appearance.is_some_and(|p| p.hide);
                let height = if tall { 1.222 } else { 1.16 };
                (
                    vec3(0., height, 0.),
                    vec3(0., height + 0.20, 5.49),
                    if tall { 0.502 } else { 0.481 },
                )
            } else {
                let focus = rotation.transform_point3(look.joint(r, &pose));
                (
                    focus,
                    focus + vec3(0., 0.026, 2.25),
                    if look.beast(r) {
                        0.347
                    } else if look.kind.is_empty() {
                        0.265
                    } else {
                        0.316
                    },
                )
            };
            let cam = Camera::studio(slot.image.size(), eye, focus, fov, time);
            renderer.render(g, &self.batch, &slot.image, cam, None);
        }
        // Release the potentially large paper-doll buffer when menus close.
        self.slots.truncate(requests.list.len());
    }
}
