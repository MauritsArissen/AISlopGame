//! One-handed work. The free hand bears the workpiece. Motions start at
//! the shoulders and the two attachments always use the solved grip points.
use super::{
    pose::{Pose, rx, ry, rz, smooth},
    trades::{Activity, Trade::*},
};
use glam::{Mat4, Vec3, vec3};
use std::f32::consts::TAU;

impl Activity {
    pub(super) fn flip(self) -> f32 {
        let t = self.progress();
        smooth(0.449, 0.64, t) * (1. - smooth(0.69, 0.872, t))
    }
    pub(super) fn stroke(self) -> f32 {
        (TAU * 4. * self.progress()).cos()
    }
    pub(super) fn stitch(self) -> f32 {
        let k = (self.progress() * 3.).fract();
        1. - smooth(0.22, 0.66, k) + smooth(0.68, 0.982, k)
    }
    pub fn tip(self) -> f32 {
        let t = self.progress();
        smooth(0.21, 0.466, t) * (1. - smooth(0.702, 0.901, t))
    }
    pub fn turn(self) -> f32 {
        let t = self.progress();
        match self.kind {
            Woodcutting => -0.398 + 0.65 * self.pick(),
            Mining | Smithing => -0.161 + 0.32 * self.pick(),
            Excavation => 0.047 * self.stroke(),
            Woodworking => 0.098 * self.stroke(),
            Tailoring => -0.133 * self.stitch(),
            Cooking => 0.083 * (t * TAU * 2.).sin(),
            _ => 0.,
        }
    }

    pub(super) fn bench_wrist(self, i: usize) -> Vec3 {
        let t = self.progress();
        let k = self.stroke();
        let w = (t * 4. * TAU).sin();
        let s = self.stitch();
        let d = self.pick();
        let f = self.flip();
        let p = self.tip();
        match (self.kind, i) {
            (Excavation, 0) => vec3(-0.091 + 0.079 * k, 0.227 + 0.031 * w, 0.633 - 0.031 * w),
            (Excavation, _) => vec3(0.148, 0.206 + 0.021 * k, 0.463 + 0.182 * self.gather()),
            (Smithing, 0) => vec3(-0.267 + 0.14 * d, 0.528 - 0.235 * d, 0.429 + 0.021 * d),
            (Smithing, _) => vec3(0.205, 0.184 + 0.016 * (1. - d), 0.402),
            (Alchemy, 0) => vec3(-0.276 + 0.07 * p, 0.17 + 0.284 * p, 0.32 + 0.074 * p),
            (Alchemy, _) => vec3(0.089 + 0.061 * (1. - p), 0.148 + 0.038 * p, 0.386),
            (Cooking, 0) => vec3(
                -0.187 - 0.13 * f,
                0.318 + 0.075 * f + 0.031 * k,
                0.432 - 0.051 * w,
            ),
            (Cooking, _) => vec3(0.164, 0.138 + 0.106 * f, 0.357 - 0.019 * k + 0.051 * f),
            (Woodworking, 0) => vec3(-0.176 + 0.102 * k, 0.26 + 0.041 * w, 0.398 - 0.04 * k),
            (Woodworking, _) => vec3(0.182 - 0.008 * k, 0.197 + 0.012 * w, 0.34 + 0.018 * w),
            (Jewelcrafting, 0) => vec3(-0.166 + 0.074 * k, 0.291 + 0.018 * w, 0.351 - 0.044 * w),
            (Jewelcrafting, _) => vec3(0.068, 0.231 + 0.011 * k, 0.394),
            (Tailoring, 0) => vec3(-0.073 - 0.252 * s, 0.264 + 0.163 * s, 0.489 - 0.061 * s),
            (Tailoring, _) => vec3(0.155 + 0.042 * s, 0.192 + 0.012 * s, 0.415 + 0.043 * s),
            (Leatherworking, 0) => vec3(-0.108 - 0.064 * s, 0.288 + 0.118 * s, 0.379 + 0.015 * k),
            (Leatherworking, _) => vec3(0.153, 0.172 + 0.011 * s, 0.364 + 0.025 * k),
            _ => Vec3::ZERO,
        }
    }
    pub fn bench_tool(self, pose: &Pose, i: usize) -> Mat4 {
        let grip = pose[5 + 3 * i].transform_point3(crate::actors::pose::palm_center(i));
        // A tool turns with the chest but never stretches with it.
        let size = pose[0].y_axis.length();
        let along = |axis: glam::Vec4| axis.normalize_or_zero() * size;
        let frame = Mat4::from_cols(
            along(pose[1].x_axis),
            along(pose[1].y_axis),
            along(pose[1].z_axis),
            grip.extend(1.),
        );
        frame * self.bench_rotation(i)
    }
    pub(super) fn bench_rotation(self, i: usize) -> Mat4 {
        let k = self.stroke();
        let s = self.stitch();
        let f = self.flip();
        match (self.kind, i) {
            (Excavation, 0) => ry(0.42 + 0.371 * k) * rx(1.81),
            (Excavation, _) => ry(-0.372) * rx(1.466),
            (Smithing, 0) => ry(0.185) * rx(0.13 + 1.529 * self.pick()),
            (Smithing, _) => ry(-0.953) * rx(1.595),
            (Alchemy, 0) => rz(-1.919 * self.tip()),
            (Alchemy, _) => rz(0.088),
            (Cooking, 0) => ry(0.65) * rx(2.074 - 0.945 * f - 0.082 * k),
            (Cooking, _) => ry(-0.54) * rx(1.453 - 0.417 * f + 0.095 * k),
            (Woodworking, 0) => ry(1.007) * rx(1.86 + 0.18 * k),
            (Woodworking, _) => ry(-1.194) * rx(1.533),
            (Jewelcrafting, 0) => ry(1.382) * rx(1.319 + 0.052 * k),
            (Jewelcrafting, _) => rz(0.179 + 0.097 * k),
            (Tailoring, 0) => ry(0.737) * rx(2.332 - 1.6 * s),
            (Tailoring, _) => ry(-1.183) * rx(1.424) * rz(0.04 + 0.166 * s),
            (Leatherworking, 0) => rz(2.857 + 0.187 * s),
            (Leatherworking, _) => ry(-1.297) * rx(1.542),
            _ => Mat4::IDENTITY,
        }
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    use crate::{
        actors::pose::{Motion, stance},
        content::Rig,
    };
    #[test]
    fn bench_tools_are_locked_to_their_palms_and_cues_do_not_repeat() {
        let model = Rig {
            width: 0.87,
            stature: 1.,
            fine: false,
            job: String::new(),
            carry: String::new(),
            stand: String::new(),
        };
        for kind in [
            Excavation,
            Smithing,
            Woodworking,
            Alchemy,
            Cooking,
            Tailoring,
            Leatherworking,
            Jewelcrafting,
        ] {
            let mut last = 0;
            for step in 0..=180 {
                let job = Activity {
                    kind,
                    node: glam::Vec2::Y,
                    duration: 1.8,
                    elapsed: step as f32 * 0.01,
                };
                assert!(job.contacts() >= last);
                last = job.contacts();
                let pose = stance(
                    &model,
                    1,
                    Motion {
                        work: Some(job),
                        ..Default::default()
                    },
                    true,
                );
                for i in 0..2 {
                    let tool = job.bench_tool(&pose, i);
                    let handle = tool.transform_point3(Vec3::ZERO);
                    assert!(tool.is_finite() && tool.determinant() > 0.99);
                    assert!(
                        handle.distance(
                            pose[5 + 3 * i].transform_point3(crate::actors::pose::palm_center(i))
                        ) < 0.0001
                    );
                    assert!(
                        handle.distance(pose[2].transform_point3(vec3(0., 0.116, 0.054))) > 0.222
                    );
                }
            }
            assert!(last > 0);
        }
    }
}
