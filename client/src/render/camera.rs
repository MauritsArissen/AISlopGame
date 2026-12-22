use super::gpu::Target;
use bytemuck::{Pod, Zeroable};
use glam::{Mat4, Vec3, Vec4, vec3};

#[repr(C)]
#[derive(Clone, Copy, Pod, Zeroable)]
pub struct Camera {
    pub vp: Mat4,
    pub(super) sun_vp: Mat4,
    pub eye: Vec4,
    light: Vec4,
    pub right: Vec4,
    pub up: Vec4,
    pub forward: Vec4,
    pub params: [f32; 4],
    pub(crate) lighting: super::lighting::Lights,
}
impl Camera {
    pub fn new(
        target: &Target,
        eye: Vec3,
        aim: Vec3,
        fov: f32,
        time: f32,
        night: f32,
        studio: bool,
        shadow: bool,
    ) -> Self {
        let view = Mat4::look_at_rh(eye, aim, Vec3::Y);
        let forward = (aim - eye).normalize();
        let right = forward.cross(Vec3::Y).normalize();
        let up = right.cross(forward);
        let k = (fov * 0.5).tan();
        let aspect = target.aspect();
        // Floating-point reversed depth preserves the gap between a rug and
        // its floor even across a long plaza. Shadow depth stays orthographic.
        let vp = Mat4::perspective_infinite_reverse_rh(fov, aspect, 0.06) * view;
        let sun = vec3(-0.52, 0.81, 0.39).normalize();
        // Snap the light camera in shadow texels to keep fine details stable.
        let center = (aim * 8.).round() / 8.;
        let sun_vp = Mat4::orthographic_rh(-32., 32., -32., 32., 0.2, 165.)
            * Mat4::look_at_rh(center + sun * 75., center, Vec3::Y);
        Self {
            vp,
            sun_vp,
            eye: eye.extend(1.),
            light: sun.extend(0.),
            right: (right * k * aspect).extend(0.),
            up: (up * k).extend(0.),
            forward: forward.extend(eye.distance(aim)),
            params: [time, night, studio as u8 as f32, shadow as u8 as f32],
            lighting: Default::default(),
        }
    }
    pub fn project(&self, pos: Vec3, w: f32, h: f32) -> Option<(f32, f32, f32)> {
        let p = self.vp * pos.extend(1.);
        (p.w > 0.06).then(|| ((1. + p.x / p.w) * w * 0.5, (1. - p.y / p.w) * h * 0.5, p.w))
    }
}
