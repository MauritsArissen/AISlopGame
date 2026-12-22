//! Conservative culling for the colour and directional shadow passes.
//! Frustum planes use WebGPU's 0..w clip depth. This handles both reversed
//! infinite perspective and finite orthographic cameras without division.
use super::mesh::{Instance, STRIDE};
use glam::{Mat4, Vec3, Vec4};

#[derive(Clone, Copy)]
pub struct Bounds {
    center: Vec3,
    half: Vec3,
}

impl Bounds {
    pub fn from_vertices(bytes: &[u8]) -> Self {
        let mut min = Vec3::splat(f32::INFINITY);
        let mut max = -min;
        for row in bytes.chunks_exact(4 * STRIDE) {
            let p = Vec3::from_array(bytemuck::pod_read_unaligned(&row[..12]));
            min = min.min(p);
            max = max.max(p);
        }
        Self {
            center: (min + max) * 0.5,
            half: (max - min) * 0.5,
        }
    }
    pub fn placed(self, inst: &Instance) -> Self {
        let m = inst.world;
        // A skinned mesh is in joint-local coordinates. Enclose the whole
        // actor, including a rider's weapons and a full airborne stride.
        if inst.info[0] > 0. {
            return Self {
                center: m.w_axis.truncate(),
                half: Vec3::splat(7.),
            };
        }
        Self {
            center: m.transform_point3(self.center),
            half: m.x_axis.truncate().abs() * self.half.x
                + m.y_axis.truncate().abs() * self.half.y
                + m.z_axis.truncate().abs() * self.half.z
                + Vec3::splat(0.35), // leaf sway, flames and numerical margin
        }
    }
}

pub struct Frustum([Vec4; 6]);
impl Frustum {
    pub fn new(vp: Mat4) -> Self {
        let [x, y, z, w] = vp.transpose().to_cols_array_2d().map(Vec4::from_array);
        Self([w + x, w - x, w + y, w - y, z, w - z])
    }
    pub fn sees(&self, b: Bounds) -> bool {
        self.0
            .iter()
            .all(|plane| plane.dot(b.center.extend(1.)) + plane.truncate().abs().dot(b.half) >= 0.)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use glam::{Quat, vec3};
    fn unit(x: f32, y: f32, z: f32) -> Bounds {
        Bounds {
            center: vec3(x, y, z),
            half: Vec3::splat(1.),
        }
    }
    #[test]
    fn reverse_depth_keeps_edge_intersections_and_the_horizon() {
        let f = Frustum::new(Mat4::perspective_infinite_reverse_rh(
            std::f32::consts::FRAC_PI_2,
            2.,
            0.06,
        ));
        assert!(f.sees(unit(21., 0., -10.)));
        assert!(f.sees(unit(0., 0., -160.)));
        assert!(!f.sees(unit(26., 0., -10.)));
        assert!(!f.sees(unit(0., 13., -10.)));
        assert!(!f.sees(unit(0., 0., 3.)));
        assert!(f.sees(unit(0., 0., 0.)));
    }
    #[test]
    fn shadow_only_casters_and_rotated_bounds_survive() {
        let f = Frustum::new(Mat4::orthographic_rh(-32., 32., -32., 32., 0.2, 165.));
        assert!(f.sees(unit(-25., 0., -1.)));
        assert!(!f.sees(unit(0., 0., -169.)));
        let i = Instance::at(Mat4::from_scale_rotation_translation(
            vec3(6., 1., 1.),
            Quat::from_rotation_y(1.57),
            vec3(0., 0., -170.),
        ));
        assert!(f.sees(unit(0., 0., 0.).placed(&i)));
    }
}
