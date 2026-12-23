//! Bend an authored limb towards a moving footfall. A fixed pole gives
//! a continuous plane of flexion, even when the leg is at full reach.
//! Length corrections act along the bone so wrists keep their thickness.
use glam::{Mat3, Mat4, Quat, Vec3};

pub(super) fn span(origin: Vec3, bind: Vec3, length: Vec3) -> Mat4 {
    let axis = bind.normalize();
    let turn = Quat::from_rotation_arc(axis, length.normalize());
    Mat4::from_rotation_translation(turn, origin) * longer(axis, length.length() / bind.length())
}
/// Draws a bone out along its own axis and leaves its girth alone.
pub(super) fn longer(axis: Vec3, by: f32) -> Mat4 {
    let correction = axis * (by - 1.);
    let stretch = Mat3::IDENTITY
        + Mat3::from_cols(
            correction * axis.x,
            correction * axis.y,
            correction * axis.z,
        );
    Mat4::from_mat3(stretch)
}

// Authored joints can be far from the midpoint (notably the short legs
// of otters). A rigid triangle would lock up under compression, forcing
// the ankle below the ground. Distribute that compression between the
// joints and ease the bend towards straight at full extension.
pub(super) fn solve(
    upper: Vec3,
    lower: Vec3,
    start: Vec3,
    end: Vec3,
    pole: Vec3,
    flex: f32,
) -> [Mat4; 2] {
    let rest = upper + lower;
    let length = rest.length();
    let delta = end - start;
    let axis = delta.normalize();
    let plane = (pole - axis * axis.dot(pole)).normalize();
    let portion = upper.dot(rest) / (length * length);
    let arch = (upper - portion * rest).length();
    let take_up = length - delta.length();
    let extension = (upper.length() + lower.length() - length).max(0.01);
    let reach = (-take_up / extension).clamp(0., 1.);
    let coil = take_up.max(0.);
    let bow = arch * (1. - 0.74 * reach) + flex * coil;
    let hinge = start + delta * portion + plane * bow;
    [
        span(start, upper, hinge - start),
        span(hinge, lower, end - hinge),
    ]
}

#[cfg(test)]
mod tests {
    use super::*;
    use glam::vec3;
    #[test]
    fn short_ankles_plant_even_at_full_compression() {
        let a = vec3(0., -0.464, -0.071);
        let b = vec3(0., -0.153, 0.118);
        let start = vec3(0., 0.641, -0.3);
        for i in 0..64 {
            let end = vec3(0.03, i as f32 * 0.007, -0.38);
            let [hip, knee] = solve(a, b, start, end, Vec3::NEG_Z, 0.31);
            assert!(hip.transform_point3(a).distance(knee.w_axis.truncate()) < 1e-5);
            assert!(knee.transform_point3(b).distance(end) < 1e-5);
            assert!((hip.transform_vector3(Vec3::X).length() - 1.).abs() < 1e-5);
        }
    }
}
