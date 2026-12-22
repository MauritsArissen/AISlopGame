//! Conservative culling for the colour and directional shadow passes.
//! Frustum planes use WebGPU's 0..w clip depth. This handles both reversed
//! infinite perspective and finite orthographic cameras without division.
use super::mesh::{Instance, STRIDE};
use crate::content::Room;
use glam::{Mat4, Vec2, Vec3, Vec3Swizzles, Vec4, Vec4Swizzles, vec2};

#[derive(Clone, Copy)]
pub struct Bounds {
    center: Vec3,
    half: Vec3,
}

impl Bounds {
    pub fn around(center: Vec3, half: Vec3) -> Self {
        Self { center, half }
    }
    /// Distance from a point to the nearest side of the box.
    pub fn gap(self, p: Vec3) -> f32 {
        ((p - self.center).abs() - self.half)
            .max(Vec3::ZERO)
            .length()
    }
    /// Longest half extent.
    pub fn reach(self) -> f32 {
        self.half.max_element()
    }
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

/// Horizontal extent in a room's local basis. Fit with the whole mesh,
/// including jutting handles, not just the centre of its collision block.
#[derive(Clone, Copy)]
pub(super) struct IndoorBounds {
    pub center: Vec2,
    pub half: Vec2,
}
impl IndoorBounds {
    pub fn furniture(room: Room, bounds: Bounds, world: Mat4) -> Self {
        let local = |v: Vec4| room.axis.rotate(v.xz()).abs();
        let half = local(world.x_axis) * bounds.half.x
            + local(world.y_axis) * bounds.half.y
            + local(world.z_axis) * bounds.half.z;
        let center = room
            .axis
            .rotate(world.transform_point3(bounds.center).xz() - vec2(room.x, room.z));
        Self {
            center,
            half: half + Vec2::splat(0.13),
        }
    }
    pub fn person(room: Room, at: Vec2) -> Self {
        Self {
            center: room.axis.rotate(at - vec2(room.x, room.z)),
            half: Vec2::splat(1.87),
        }
    }
    pub fn visible(self, room: Room, to_eye: Vec2) -> bool {
        // Leave the orbit cutaway intact in the vicinity of the player.
        // At long range the door is the only opening. The panes are opaque.
        if to_eye.length_squared() < (14. + room.d.max(room.w) * 0.5).powi(2) {
            return true;
        }
        let eye = room.axis.rotate(to_eye);
        let depth = room.d * 0.5;
        let forward = eye.y - depth;
        if forward < -0.5 {
            return false;
        }
        if forward <= 0. || self.center.y + self.half.y >= depth {
            return true;
        }
        let radius = room.door * 0.5 + 0.25;
        // Intersect the two rays through the jambs with the item's box.
        // Reject only if every corner lies beyond the same jamb.
        for side in [-1., 1.] {
            let from = side * eye.x - radius;
            let closest = side * self.center.x - radius - self.half.x;
            if from * (depth - self.center.y) - from.abs() * self.half.y + closest * forward > 0. {
                return false;
            }
        }
        true
    }
}

pub struct Frustum([Vec4; 6]);
impl Frustum {
    pub fn new(vp: Mat4) -> Self {
        let [x, y, z, w] = vp.transpose().to_cols_array_2d().map(Vec4::from_array);
        Self([w + x, w - x, w + y, w - y, z, w - z])
    }
    pub fn sees_person(&self, feet: Vec3) -> bool {
        self.sees(Bounds {
            center: feet + Vec3::Y * 1.42,
            half: Vec3::splat(2.85),
        })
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
    fn angled_open_doors_keep_visible_edges_even_when_the_centre_is_hidden() {
        for angle in [0., 0.283, 1.52, 2.96, 4.117] {
            let axis = Vec2::from_angle(angle);
            let room = Room {
                id: 1,
                x: 0.,
                z: 0.,
                w: 10.,
                d: 8.,
                door: 3.12,
                axis,
                ceiling: 4.,
            };
            let world = |x, z| Vec2::new(axis.x, -axis.y).rotate(vec2(x, z));
            let chair = IndoorBounds {
                center: vec2(2.2, -2.83),
                half: vec2(1.0, 0.64),
            };
            assert!(chair.visible(room, world(0., 126.)));
            assert!(!chair.visible(room, world(43., 23.)));
            assert!(!chair.visible(room, world(0., -33.)));
            assert!(chair.visible(room, world(5.1, -3.)));
            for z in [8., 24., 67., 111., 150.] {
                for i in -120..=120 {
                    let x = i as f32 * 0.52;
                    if chair.visible(room, world(x, z)) {
                        continue;
                    }
                    for dx in [-1., 0., 1.] {
                        for dz in [-1., 0., 1.] {
                            let target = chair.center + chair.half * vec2(dx, dz);
                            let at_door = x + (target.x - x) * (z - 4.) / (z - target.y);
                            assert!(at_door.abs() > room.door * 0.5);
                        }
                    }
                }
            }
        }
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
