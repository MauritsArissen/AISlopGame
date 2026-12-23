//! The work animation is timed by the same start and duration the realm
//! uses to award materials. The tool follows the solved hand positions.
use super::pose::{Pose, rx, ry, smooth};
use crate::content::Site;
use glam::{Mat4, Vec2, Vec3, vec3};
use std::f32::consts::TAU;

#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Trade {
    Fishing,
    Mining,
    Herbalism,
    Woodcutting,
    Excavation,
    Smithing,
    Alchemy,
    Cooking,
    Woodworking,
    Tailoring,
    Leatherworking,
    Jewelcrafting,
}
impl Trade {
    pub fn tools(self) -> (&'static str, Option<&'static str>) {
        use Trade::*;
        match self {
            Fishing => ("tool/rod", None),
            Mining => ("tool/pick", None),
            Herbalism => ("tool/sickle", None),
            Woodcutting => ("tool/axe", None),
            Excavation => ("tool/brush", Some("tool/spade")),
            Smithing => ("tool/hammer", Some("tool/tongs")),
            Alchemy => ("tool/cruet", Some("tool/alembic")),
            Cooking => ("tool/turner", Some("tool/pan")),
            Woodworking => ("tool/knife", Some("tool/stick")),
            Tailoring => ("tool/needle", Some("tool/hoop")),
            Leatherworking => ("tool/awl", Some("tool/hide")),
            Jewelcrafting => ("tool/file", Some("tool/dop")),
        }
    }
}

#[derive(Clone, Copy)]
pub struct Activity {
    pub kind: Trade,
    pub node: Vec2,
    pub elapsed: f32,
    pub duration: f32,
}
impl Activity {
    pub fn new(node: &Site, duration: f32, elapsed: f32) -> Self {
        let kind = match if node.station.is_empty() {
            node.trade.as_str()
        } else {
            node.station.as_str()
        } {
            "Mining" => Trade::Mining,
            "Fishing" => Trade::Fishing,
            "Woodcutting" => Trade::Woodcutting,
            "Excavation" => Trade::Excavation,
            "Smithing" => Trade::Smithing,
            "Alchemy" => Trade::Alchemy,
            "Cooking" => Trade::Cooking,
            "Woodworking" => Trade::Woodworking,
            "Leatherworking" => Trade::Leatherworking,
            "Jewelcrafting" => Trade::Jewelcrafting,
            "Tailoring" => Trade::Tailoring,
            _ => Trade::Herbalism,
        };
        Self {
            kind,
            node: node.pos(),
            elapsed,
            duration,
        }
    }
    pub fn progress(self) -> f32 {
        (self.elapsed / self.duration.max(0.01)).clamp(0., 1.)
    }
    pub(super) fn cycles(self) -> f32 {
        self.progress() * if self.duration > 1.17 { 2. } else { 1. }
    }
    fn cycle(self) -> f32 {
        self.cycles().min(1.99999).fract()
    }
    // Monotonic contact count. The audio thread may miss a single frame
    // of a strike, especially with a fast pick or a delayed snapshot.
    pub fn contacts(self) -> u8 {
        match self.kind {
            Trade::Mining | Trade::Woodcutting | Trade::Smithing => {
                (self.cycles() + 0.336).floor() as u8
            }
            Trade::Fishing => (self.progress() >= 0.301) as u8,
            Trade::Alchemy => (self.progress() >= 0.453) as u8,
            Trade::Cooking => [0.24, 0.704]
                .into_iter()
                .filter(|t| self.progress() >= *t)
                .count() as u8,
            Trade::Tailoring | Trade::Leatherworking => {
                (self.progress() * 3. + 0.327).floor() as u8
            }
            Trade::Woodworking | Trade::Jewelcrafting | Trade::Excavation => {
                (self.progress() * 4. + 0.48).floor() as u8
            }
            Trade::Herbalism => [0.272, 0.686]
                .into_iter()
                .filter(|t| self.progress() >= *t)
                .count() as u8,
        }
    }
    // A pick rises slowly, accelerates and rebounds on impact. The angle
    // and weight shift are functions of one phase so the stroke connects.
    pub(super) fn pick(self) -> f32 {
        let t = self.cycle();
        let lift = smooth(0., 0.38, t);
        let hit = smooth(0.4, 0.68, t);
        let rebound = smooth(0.68, 0.772, t);
        0.51 - 0.51 * lift + hit - 0.11 * rebound - 0.38 * smooth(0.845, 1., t)
    }
    pub fn impact(self) -> Option<f32> {
        let k = self.cycle();
        (matches!(
            self.kind,
            Trade::Mining | Trade::Woodcutting | Trade::Smithing
        ) && k >= 0.664)
            .then_some((k - 0.664) / 0.336)
    }
    pub(super) fn gather(self) -> f32 {
        smooth(0., 0.26, self.progress()) * (1. - smooth(0.84, 1., self.progress()))
    }
    pub fn lean(self) -> f32 {
        match self.kind {
            Trade::Fishing => 0.12 + 0.052 * (self.progress() * TAU).cos(),
            Trade::Mining => self.pick() - 0.15,
            Trade::Herbalism => self.gather() * 1.42,
            Trade::Excavation => self.gather() * 1.61,
            Trade::Woodcutting => self.pick() * 1.23 - 0.26,
            Trade::Smithing => self.pick() * 0.495 - 0.085,
            Trade::Alchemy => 0.09 + self.gather() * 0.128,
            Trade::Cooking => 0.33 - self.flip() * 0.244,
            Trade::Woodworking | Trade::Jewelcrafting => 0.408 - 0.081 * self.stroke(),
            Trade::Tailoring | Trade::Leatherworking => 0.384 - 0.21 * self.stitch(),
        }
    }
    pub fn crouch(self) -> f32 {
        match self.kind {
            Trade::Fishing => 0.,
            Trade::Mining => self.pick() * 0.06,
            Trade::Herbalism => self.gather() * 0.289,
            Trade::Excavation => self.gather() * 0.264,
            Trade::Woodcutting => self.pick() * 0.103,
            Trade::Smithing => self.pick() * 0.038,
            _ => 0.,
        }
    }
    pub fn wrist(self, i: usize) -> Vec3 {
        let t = self.progress();
        if self.kind.tools().1.is_some() {
            return self.bench_wrist(i);
        }
        if self.kind == Trade::Herbalism {
            let lean = self.gather();
            let swing = (t * TAU * 2.35).cos();
            let (rest, reach) = if i == 0 {
                (
                    vec3(-0.26, 0.006, 0.329),
                    vec3(-0.086 + 0.07 * swing, 0.191, 0.645 - 0.025 * swing),
                )
            } else {
                (
                    vec3(0.307, 0.045, 0.299),
                    vec3(0.128, 0.195, 0.607 + 0.034 * swing),
                )
            };
            return rest.lerp(reach, lean);
        }
        let (grip, pitch) = match self.kind {
            Trade::Fishing => {
                let cast = smooth(0.064, 0.257, t) - 0.25 * smooth(0.304, 0.458, t);
                let reel = smooth(0.716, 0.943, t);
                (
                    vec3(
                        0.154,
                        0.168 + 0.027 * (self.elapsed * 6.4).sin() + reel * 0.082,
                        0.373,
                    ),
                    0.16 + 1.178 * cast - 0.492 * reel,
                )
            }
            Trade::Woodcutting => {
                let d = self.pick();
                (
                    vec3(-0.127 + 0.233 * d, 0.451 - 0.337 * d, 0.419 - 0.063 * d),
                    -0.204 + 2.036 * d,
                )
            }
            _ => {
                let down = self.pick();
                (
                    vec3(
                        -0.027 + 0.147 * down,
                        0.406 - 0.35 * down,
                        0.436 - 0.061 * down,
                    ),
                    0.076 + 1.589 * down,
                )
            }
        };
        if i == 0 {
            grip + vec3(-0.122, 0.211 * pitch.cos(), 0.211 * pitch.sin())
        } else {
            grip
        }
    }
    pub(super) fn hand_axis(self, i: usize) -> Vec3 {
        if self.kind.tools().1.is_some() {
            return self.bench_rotation(i).y_axis.truncate();
        }
        if self.kind == Trade::Herbalism {
            return Vec3::Z;
        }
        (self.wrist(0) - self.wrist(1)).normalize()
    }
    pub fn transform(self, pose: &Pose) -> Mat4 {
        if self.kind.tools().1.is_some() {
            return self.bench_tool(pose, 0);
        }
        let grip = |k: usize| pose[k].transform_point3(super::pose::palm_center((k - 5) / 3));
        if self.kind == Trade::Herbalism {
            return Mat4::from_translation(grip(5))
                * ry(0.47 * (self.progress() * TAU * 2.35).sin())
                * rx(1.524);
        }
        let lower = grip(8);
        let y = (grip(5) - lower).normalize_or_zero();
        let z = Vec3::X.cross(y).normalize_or_zero();
        Mat4::from_cols(
            y.cross(z).extend(0.),
            y.extend(0.),
            z.extend(0.),
            lower.extend(1.),
        )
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
    fn harvest_cues_follow_the_actual_contacts() {
        for d in [0.65, 1.1, 1.2, 1.8, 2.7] {
            for kind in [
                Trade::Mining,
                Trade::Fishing,
                Trade::Woodcutting,
                Trade::Herbalism,
            ] {
                let mut count = 0;
                for i in 0..=200 {
                    let work = Activity {
                        kind,
                        node: Vec2::ZERO,
                        elapsed: d * i as f32 / 200.,
                        duration: d,
                    };
                    let next = work.contacts();
                    assert!(next >= count);
                    if kind == Trade::Mining && next > count {
                        assert!(work.impact().is_some());
                    }
                    count = next;
                }
                let expected = match kind {
                    Trade::Herbalism => 2,
                    Trade::Mining | Trade::Woodcutting if d > 1.17 => 2,
                    _ => 1,
                };
                assert_eq!(count, expected);
            }
        }
    }
    #[test]
    fn shaft_goes_through_both_grips_during_the_stroke() {
        for stature in [0.94, 1., 1.08] {
            let model = Rig {
                width: 0.87,
                stature,
                fine: false,
                job: String::new(),
                carry: String::new(),
                stand: String::new(),
            };
            for kind in [
                Trade::Fishing,
                Trade::Mining,
                Trade::Woodcutting,
                Trade::Herbalism,
            ] {
                for i in 0..=120 {
                    let job = Activity {
                        kind,
                        node: Vec2::Y,
                        duration: 1.55,
                        elapsed: i as f32 * 1.55 / 120.,
                    };
                    let pose = stance(
                        &model,
                        2,
                        Motion {
                            work: Some(job),
                            ..Default::default()
                        },
                        true,
                    );
                    let tool = job.transform(&pose);
                    assert!(tool.is_finite() && tool.determinant() > 0.99);
                    if kind == Trade::Herbalism {
                        continue;
                    }
                    let face = pose[2].transform_point3(vec3(0., 0.116, 0.054));
                    let local = tool.inverse().transform_point3(face);
                    let d = local.distance(vec3(0., local.y.clamp(-0.26, 1.14), 0.));
                    assert!(d > 0.26, "{kind:?} phase {i} reaches the head at {d}m");
                    for bone in [5, 8] {
                        let hand = pose[bone]
                            .transform_point3(crate::actors::pose::palm_center((bone - 5) / 3));
                        let local = tool.inverse().transform_point3(hand);
                        assert!(local.x.abs() + local.z.abs() < 0.0001);
                        assert!((-0.01..0.35).contains(&local.y))
                    }
                }
            }
        }
    }
}
