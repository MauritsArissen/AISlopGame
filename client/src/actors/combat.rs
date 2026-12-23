//! The server accepts an instant action. These phases control only the
//! performance, with a common clock for pose, weapon, sound and projectile.
use super::pose::*;
use crate::content::Act;
use glam::{Mat4, Quat, Vec3, vec3};
use std::f32::consts::FRAC_PI_2;

pub const DURATION: f32 = 0.61;
pub const LOOSE: f32 = 0.46;
/// The gesture for an ability in this stance. Stances follow the weapon:
/// lance, staff, bough, bow, humanoid foe, knives, tidefork and maul.
pub fn slot(act: Act, stance: usize) -> usize {
    match (act, stance) {
        (Act::Strike | Act::Shot, _) | (Act::Channel, 3) => 0,
        (Act::Ward | Act::Raise | Act::Leap | Act::Channel | Act::Finish, 5) => 1,
        (Act::Finish, _) => 0,
        (Act::Ward, 0 | 7) => 1,
        (Act::Ward, _) => 8,
        (Act::Raise | Act::Leap, 3) => 3,
        _ => 4,
    }
}
pub fn release(class: usize, slot: usize) -> f32 {
    match class {
        3 if !matches!(slot, 3 | 8) => LOOSE,
        0 if slot == 0 => 0.37,
        1 | 2 | 6 => 0.405,
        7 => 0.472,
        _ => 0.316,
    }
}
/// How long the whole gesture takes.
pub fn span(m: &Motion) -> f32 {
    if m.gesture == 0 {
        DURATION
    } else {
        super::moves::get(m.gesture).span
    }
}
/// Where the gesture waits while a spell is being cast or channelled.
pub fn brace(act: Act, stance: usize) -> f32 {
    match act {
        Act::Channel => 0.45,
        _ if release(stance, slot(act, stance)) == LOOSE => 0.42,
        _ => 0.185,
    }
}
/// Seconds from the realm's packet to the moment the spell leaves the hand.
/// A spell with a cast time is already wound up when that packet arrives.
pub fn launch(act: Act, stance: usize, held: f32) -> f32 {
    DURATION * (release(stance, slot(act, stance)) - held).max(0.03)
}
pub fn ease(a: f32, b: f32, c: f32, d: f32, t: f32) -> f32 {
    smooth(a, b, t) * (1. - smooth(c, d, t))
}
pub fn facing(angle: f32, m: Motion) -> f32 {
    let Some(target) = m.bearing else {
        return angle;
    };
    let d = target - angle;
    angle + d.sin().atan2(d.cos()) * ease(0., 0.19, 0.65, 1., 1. - m.cast)
}
fn blend(a: Mat4, b: Mat4, k: f32) -> Mat4 {
    Mat4::from_quat(Quat::from_mat4(&a).slerp(Quat::from_mat4(&b), k))
}

#[derive(Clone, Copy)]
pub struct Archery {
    pub phase: f32,
    pub raise: f32,
    pub draw: f32,
    pub recoil: f32,
    pub tilt: f32,
}
impl Archery {
    pub fn new(m: Motion) -> Self {
        let phase = 1. - m.cast;
        let attack = f32::from(m.gesture == 0 && !matches!(m.spell, 3 | 8));
        let raise = attack * ease(0., 0.32, 0.63, 1., phase);
        Self {
            phase,
            raise,
            draw: attack * ease(0.13, 0.397, LOOSE, 0.548, phase),
            recoil: attack * ease(LOOSE, 0.55, 0.59, 0.87, phase),
            tilt: m.elevation.clamp(-0.49, 0.49) * raise,
        }
    }

    // The bow was sculpted with its limbs pointing along +X and its
    // string at -X. Actor forward is +Z. Unwind the torso yaw before
    // aligning the riser so the shot stays true throughout the draw.
    pub fn hands(self, i: usize, torso: Mat4, goal: &mut Vec3, handle: &mut Mat4) -> Option<Mat4> {
        let k = self.raise;
        let plane = rx(-self.tilt);
        let push = plane.transform_vector3(Vec3::Z);
        let up = plane.transform_vector3(Vec3::Y);
        let anchor = vec3(0.076, 0.561, 0.27);
        let nock = anchor
            + push * (0.296 * (1. - self.draw) - 0.098 * self.recoil)
            + vec3(0.162, -0.051, -0.044) * self.recoil;
        let hold = anchor + push * (0.517 + 0.081 * self.draw + 0.029 * self.recoil)
            - up * 0.094
            - Vec3::X * 0.061;
        if i == 0 {
            let at_rest = ry(-1.43) * rx(-0.38) * glam::Mat4::from_rotation_z(-0.114);
            let aligned = plane * ry(-FRAC_PI_2);
            *handle = torso * blend(at_rest, aligned, k);
            // The hand wraps around the grip, with knuckles parallel to
            // the shaft. Cant the relaxed bow away from the thigh.
            let grip = *handle * ry(1.43 + 0.14 * k) * rx(-FRAC_PI_2);
            *goal = goal.lerp(torso.transform_point3(hold) - vec3(0., -0.067, 0.044), k);
            Some(grip)
        } else if k > 0. {
            *goal = goal.lerp(torso.transform_point3(nock) - vec3(0., -0.067, 0.044), k);
            Some(blend(rx(-0.15), torso * ry(-0.87) * rx(-1.81), k))
        } else {
            None
        }
    }

    pub fn string(self, b: &mut Pose) {
        let home = b[20].transform_point3(vec3(-0.211, 0., 0.));
        let hand = b[21].w_axis.truncate();
        let k = self.raise * (1. - smooth(LOOSE, LOOSE + 0.054, self.phase));
        let nock = home.lerp(hand, k);
        // Keep the ribbon aligned to the bow even after it springs back.
        b[22] = Mat4 {
            w_axis: nock.extend(1.),
            ..b[20]
        };
        let rest = b[20].transform_point3(vec3(0., 0.094, -0.061));
        let y = (rest - nock).normalize_or_zero();
        let x = y.cross(Vec3::Y).normalize_or_zero();
        let frame = Mat4::from_cols(
            x.extend(0.),
            y.extend(0.),
            x.cross(y).extend(0.),
            nock.extend(1.),
        );
        // The rear of the arrow is at -0.191 in its authored mesh. It
        // follows the string until the moving arrow takes over on release.
        let visible = smooth(0.036, 0.174, self.phase)
            * self.raise
            * (1. - smooth(LOOSE, LOOSE + 0.014, self.phase));
        b[21] = frame * scale(1.51 * visible) * tr(0., 0.191, 0.);
    }
}
