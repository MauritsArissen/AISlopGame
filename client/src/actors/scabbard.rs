//! Carry the same equipment on the rider's back when both hands are busy.
//! Hands, tools and reins keep their own wrist transforms.
use super::{Look, pose::*};
use std::f32::consts::PI;

impl Look {
    pub fn stow(&self, joints: &mut Pose) -> bool {
        let Some(weapon) = self.gear.get("weapon") else {
            return false;
        };
        let starter = weapon.starts_with("starter");
        let cloak = self.gear.contains_key("chest");
        let bag = self.gear.get("bag").map(String::as_str);
        let packed = bag.is_some_and(|id| id != "buckle");
        let mut depth = match (bag, cloak) {
            (Some("pack"), true) => 0.627,
            (Some("pack"), false) => 0.481,
            (Some("satchel"), true) => 0.578,
            (Some("satchel"), false) => 0.445,
            (_, true) if packed => 0.642,
            (_, false) if packed => 0.49,
            (_, true) => 0.475,
            (_, false) => 0.236,
        };
        let torso = joints[1];
        if self.class == 3 && !packed {
            depth += if cloak { 0.076 } else { 0.138 };
        }
        let back = torso * tr(0., 0.311, -depth);
        // Keep the butt above the hindquarters and the spear clear of the ear.
        joints[20] = back * rz(0.974) * ry(PI) * scale(0.886);
        match self.class {
            0 => {
                // Undo the grip angle used when carrying the shield on the arm.
                let origin = if starter {
                    tr(-0.047, -0.031, -0.138)
                } else {
                    tr(-0.036, -0.049, -0.153)
                };
                joints[21] = back
                    * tr(0., -0.007, -0.119)
                    * ry(PI)
                    * scale(0.845)
                    * rz(0.07)
                    * ry(-0.64)
                    * origin;
            }
            1 if !starter => {
                // Place the spellbook on the outside of the strap.
                let grip = rz(0.15) * ry(-0.56) * tr(0., -0.013, -0.101);
                joints[21] = back * tr(-0.137, -0.131, -0.052) * ry(PI) * rz(-0.126) * grip;
            }
            4 => {
                joints[20] = back * tr(-0.177, -0.101, 0.) * rz(0.56) * ry(PI);
                joints[21] = back * tr(0.177, -0.101, 0.) * rz(-0.56) * ry(PI);
            }
            3 => {
                // Settle the draw arrow into the quiver, then relax the string.
                let z = if cloak { -0.406 } else { -0.232 };
                let mount = if packed {
                    tr(0.221, 0.161, z - 0.134) * rz(-0.295)
                } else {
                    tr(0., 0.184, z) * rz(-0.615)
                };
                joints[21] =
                    torso * mount * rx(-0.137) * tr(0.012, 0.427, -0.068) * rz(PI) * scale(0.94);
                joints[22] = joints[20] * tr(-0.211, 0., 0.);
            }
            _ => {}
        }
        true
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use glam::{Mat4, Vec3, vec3};

    #[test]
    fn stowing_only_moves_the_held_pieces() {
        let mut joints = [Mat4::IDENTITY; JOINTS];
        let before = joints;
        assert!(!Look::hero(0, 0).stow(&mut joints));
        assert_eq!(before, joints);
        for class in 0..4 {
            for bag in ["buckle", "satchel", "pack"] {
                for tier in ["starter", "dawn", "star"] {
                    let mut hero = Look::hero(class, 0);
                    hero.gear.insert("weapon".into(), format!("{tier}{class}"));
                    hero.gear.insert("bag".into(), bag.into());
                    hero.gear.insert("chest".into(), "mail".into());
                    let mut pose = [ry(0.54) * rx(0.18); JOINTS];
                    let prev = pose;
                    assert!(hero.stow(&mut pose));
                    assert_eq!(&pose[..20], &prev[..20]);
                    let local = pose[1].inverse() * pose[20];
                    assert!(local.transform_point3(Vec3::ZERO).z < -0.40);
                    assert!(local.transform_point3(vec3(0., -0.89, 0.)).y > -0.15);
                    if class == 3 {
                        let socket = pose[20].transform_point3(vec3(-0.211, 0., 0.));
                        assert!(socket.distance(pose[22].transform_point3(Vec3::ZERO)) < 0.001);
                    }
                }
            }
        }
    }
}
