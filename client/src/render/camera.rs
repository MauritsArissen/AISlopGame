use super::sky::{Climate, Sky};
use bytemuck::{Pod, Zeroable};
use glam::{Mat4, Vec3, Vec3Swizzles, Vec4, Vec4Swizzles};

pub const SLICES: usize = 4;

/// Mirrors `Scene` in shaders/shared.wgsl.
#[repr(C)]
#[derive(Clone, Copy, Pod, Zeroable)]
pub struct Camera {
    pub vp: Mat4,
    pub eye: Vec4,
    pub right: Vec4,
    pub up: Vec4,
    pub forward: Vec4,
    /// Clock, darkness, studio lighting, number of shadow slices.
    pub params: [f32; 4],
    pub(super) detail: [f32; 4],
    view: Vec4,
    pub(super) room: Vec4,
    pub(super) room_axis: Vec4,
    water: Vec4,
    pub(super) levels: Vec4,
    pub(super) texels: Vec4,
    pub(super) cascades: [Mat4; SLICES],
    pub(super) sky: Sky,
    pub(super) movers: [Vec4; 8],
    clearings: [Vec4; 12],
    pub(crate) lighting: super::lighting::Lights,
}

/// What each graphics setting pays for.
pub struct Detail {
    pub resolution: f32,
    pub relief: bool,
    pub reflections: bool,
    pub soft_shadows: bool,
    pub contact: bool,
    /// Far edge of every shadow slice in metres. Empty turns shadows off.
    pub slices: &'static [f32],
    pub shadow_size: u32,
    pub cloud_steps: u32,
    /// Clouds are drawn at this fraction of the frame.
    pub cloud_scale: u32,
    pub beam_steps: u32,
    pub grass_reach: f32,
    pub grass: f32,
}
pub const DETAIL: [Detail; 4] = [
    Detail {
        resolution: 0.7,
        relief: false,
        reflections: false,
        soft_shadows: false,
        contact: false,
        slices: &[],
        shadow_size: 1024,
        cloud_steps: 14,
        cloud_scale: 4,
        beam_steps: 0,
        grass_reach: 0.,
        grass: 0.,
    },
    Detail {
        resolution: 0.875,
        relief: true,
        reflections: false,
        soft_shadows: false,
        contact: true,
        slices: &[17., 62.],
        shadow_size: 1536,
        cloud_steps: 22,
        cloud_scale: 3,
        beam_steps: 8,
        grass_reach: 30.,
        grass: 0.5,
    },
    Detail {
        resolution: 1.,
        relief: true,
        reflections: true,
        soft_shadows: true,
        contact: true,
        slices: &[14., 42., 132.],
        shadow_size: 2048,
        cloud_steps: 36,
        cloud_scale: 2,
        beam_steps: 14,
        grass_reach: 50.,
        grass: 0.8,
    },
    Detail {
        resolution: 1.,
        relief: true,
        reflections: true,
        soft_shadows: true,
        contact: true,
        slices: &[11., 30., 82., 220.],
        shadow_size: 3072,
        cloud_steps: 56,
        cloud_scale: 2,
        beam_steps: 24,
        grass_reach: 72.,
        grass: 1.,
    },
];

/// A water level below everything that is ever drawn.
const DRY: f32 = -1000.;

impl Camera {
    pub fn new([w, h]: [u32; 2], eye: Vec3, aim: Vec3, fov: f32, time: f32, sky: Sky) -> Self {
        let view = Mat4::look_at_rh(eye, aim, Vec3::Y);
        let forward = (aim - eye).normalize();
        let right = forward.cross(Vec3::Y).normalize();
        let up = right.cross(forward);
        let k = (fov * 0.5).tan();
        let (w, h) = (w as f32, h as f32);
        let aspect = w / h;
        // Floating-point reversed depth preserves the gap between a rug and
        // its floor even across a long plaza. Shadow depth stays orthographic.
        let vp = Mat4::perspective_infinite_reverse_rh(fov, aspect, 0.06) * view;
        Self {
            vp,
            eye: eye.extend(1.),
            right: (right * k * aspect).extend(0.),
            up: (up * k).extend(0.),
            forward: forward.extend(eye.distance(aim)),
            params: [time, 0., 0., 0.],
            detail: [1., 0., 1., 0.],
            view: Vec4::new(w, h, 1. / w, 1. / h),
            room: Vec4::ZERO,
            room_axis: Vec4::ZERO,
            water: Vec4::ZERO,
            levels: Vec4::ZERO,
            texels: Vec4::ZERO,
            cascades: [Mat4::IDENTITY; SLICES],
            sky,
            movers: [Vec4::ZERO; 8],
            clearings: [Vec4::ZERO; 12],
            lighting: Default::default(),
        }
    }
    pub fn studio([w, h]: [u32; 2], eye: Vec3, aim: Vec3, fov: f32, time: f32) -> Self {
        let mut camera = Self::new([w, h], eye, aim, fov, time, Sky::studio());
        camera.params[2] = 1.;
        camera
    }
    pub fn outdoors(&mut self, d: &Detail, night: f32, climate: &Climate, water: f32) {
        self.params[1] = night;
        self.detail = [
            d.relief as u8 as f32,
            d.reflections as u8 as f32,
            d.soft_shadows as u8 as f32,
            d.cloud_steps as f32,
        ];
        self.water = climate.water();
        self.levels = Vec4::new(water, d.grass_reach, d.grass, d.beam_steps as f32);
        self.shadows(d.slices, d.shadow_size as f32);
    }
    /// Inside the vault there is no grass, sea, sky or hour to draw.
    pub fn underground(&mut self, d: &Detail) {
        self.params[1] = 1.;
        self.detail = [d.relief as u8 as f32, 0., d.soft_shadows as u8 as f32, 0.];
        self.levels = Vec4::new(DRY, 0., 0., d.beam_steps as f32);
        self.shadows(&d.slices[..d.slices.len().min(3)], d.shadow_size as f32);
    }
    pub fn buried(&self) -> bool {
        self.levels.x == DRY
    }
    // Every slice is a sphere around its part of the view. The sphere never
    // changes size and moves in whole texels, so edges do not crawl while
    // the camera turns.
    fn shadows(&mut self, slices: &[f32], size: f32) {
        let light = self.sky.light.truncate();
        let turn = Mat4::look_to_rh(Vec3::ZERO, -light, Vec3::Y);
        let spread = self.right.truncate().length_squared() + self.up.truncate().length_squared();
        let mut near = 0.06;
        for (i, &far) in slices.iter().enumerate() {
            let along = ((far + near) * 0.5 * (1. + spread)).min(far);
            let radius = ((far - along).powi(2) + far * far * spread).sqrt().ceil();
            let texel = 2. * radius / size;
            let center = self.eye.truncate() + self.forward.truncate() * along;
            let p = turn.transform_point3(center);
            let x = (p.x / texel).floor() * texel;
            let y = (p.y / texel).floor() * texel;
            let depth = Mat4::orthographic_rh(
                x - radius,
                x + radius,
                y - radius,
                y + radius,
                -p.z - radius - 150.,
                -p.z + radius + 40.,
            );
            self.cascades[i] = depth * turn;
            self.texels[i] = texel;
            near = far * 0.86;
        }
        self.params[3] = slices.len() as f32;
    }
    pub fn slices(&self) -> &[Mat4] {
        &self.cascades[..self.params[3] as usize]
    }
    pub fn project(&self, pos: Vec3, w: f32, h: f32) -> Option<(f32, f32, f32)> {
        let p = self.vp * pos.extend(1.);
        (p.w > 0.06).then(|| ((1. + p.x / p.w) * w * 0.5, (1. - p.y / p.w) * h * 0.5, p.w))
    }
    /// Actors who press the grass aside, the nearest first.
    pub fn part_grass(&mut self, feet: impl Iterator<Item = Vec4>) {
        let eye = self.eye.truncate() + self.forward.truncate() * self.forward.w;
        let mut all: Vec<_> = feet.collect();
        all.sort_by(|a, b| {
            let d = |p: &Vec4| p.truncate().distance_squared(eye);
            d(a).total_cmp(&d(b))
        });
        for (slot, at) in self.movers.iter_mut().zip(all) {
            *slot = at;
        }
    }
}

impl Camera {
    /// Grass lies flat below warnings and spells, so their outline on the
    /// ground stays exact. Each entry is a centre, a radius and a strength.
    pub fn flatten_grass(&mut self, discs: impl Iterator<Item = Vec4>) {
        let hero = (self.eye.truncate() + self.forward.truncate() * self.forward.w).xz();
        let mut all: Vec<_> = discs.collect();
        all.sort_by(|a, b| {
            // A spell on the ground matters more than a grazing sheep.
            let d = |p: &Vec4| p.xy().distance(hero) - p.z + if p.w < 0.8 { 1000. } else { 0. };
            d(a).total_cmp(&d(b))
        });
        for (slot, disc) in self.clearings.iter_mut().zip(all) {
            *slot = disc;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::render::sky::Moment;
    use glam::vec3;
    #[test]
    fn shadow_slices_cover_the_view_and_move_in_whole_texels() {
        let assets = crate::assets::Assets::bundled().unwrap();
        let rules = crate::content::Rules::read(&assets).unwrap();
        let t = crate::terrain::Terrain::load(&assets, &rules).unwrap();
        let climate = Climate::around(&t, glam::Vec2::ZERO).unwrap();
        let sky = Sky::over(Moment {
            time: 93.,
            climate: &climate,
            indoors: 0.,
            horizon: 400.,
            wind: 1.,
        });
        for (w, h) in [(1600, 900), (3440, 1440), (900, 1200)] {
            for d in &DETAIL {
                let look = |eye: Vec3| {
                    let mut c = Camera::new([w, h], eye, eye + vec3(3., -1., -6.), 0.944, 0., sky);
                    c.outdoors(d, 0., &climate, -0.48);
                    c
                };
                let c = look(vec3(3., 4., 9.));
                assert_eq!(c.slices().len(), d.slices.len());
                let mut near = 0.06;
                for (i, &far) in d.slices.iter().enumerate() {
                    for z in [near, far] {
                        for (x, y) in [(-1., -1.), (1., -1.), (-1., 1.), (1., 1.)] {
                            let p = c.eye.truncate()
                                + (c.forward.truncate()
                                    + c.right.truncate() * x
                                    + c.up.truncate() * y)
                                    * z;
                            let q = c.cascades[i].project_point3(p);
                            assert!(
                                q.x.abs() <= 1.01 && q.y.abs() <= 1.01 && (0. ..=1.).contains(&q.z),
                                "Slice {i} misses {p} at {q}"
                            );
                        }
                    }
                    near = far;
                }
                let moved = look(vec3(3.37, 4.11, 8.62));
                for (i, m) in c.slices().iter().enumerate() {
                    let p = vec3(1., 0., 2.);
                    let shift = (m.project_point3(p) - moved.cascades[i].project_point3(p))
                        * d.shadow_size as f32
                        * 0.5;
                    assert!((shift.x - shift.x.round()).abs() < 0.03, "{shift}");
                    assert!((shift.y - shift.y.round()).abs() < 0.03, "{shift}");
                }
            }
        }
    }
}
