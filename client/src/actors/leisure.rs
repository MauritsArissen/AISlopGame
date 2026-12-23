//! How residents stand when nobody needs them. The weight rests on one hip,
//! the other knee gives, the ribs lean back over the standing foot and the
//! head stays level. Each stand gives the two hands somewhere to be.
use super::pose::*;
use crate::content::Rig;
use glam::{Mat4, Vec3, vec3};

/// Where a hand rests, in the space of the ribs.
pub struct Rest {
    pub wrist: Vec3,
    /// How far the elbow points away from the body.
    pub open: f32,
    /// Turn of the palm on the end of the forearm.
    pub palm: Mat4,
    pub curl: f32,
}
pub struct Leisure {
    /// Hands, body and gaze belong to somebody off duty. Fades on the move.
    pub share: f32,
    /// -1 rests on the left leg, 1 on the right.
    pub weight: f32,
    /// The leg this person prefers.
    pub side: f32,
    pub nod: f32,
}
impl Leisure {
    /// `free` is an adventurer with nothing in either hand.
    pub fn of(rig: &Rig, m: Motion, free: bool) -> Self {
        let calm = (free || !rig.job.is_empty()) && !m.mounted && m.work.is_none() && !m.fighting;
        let calm = calm && !matches!(rig.job.as_str(), "sentinel" | "spectre" | "cantor" | "king");
        if !calm {
            return Self {
                share: 0.,
                weight: 0.,
                side: 1.,
                nod: 0.,
            };
        }
        // Nobody on a street shifts their feet in step with a neighbour.
        let seed = (rig.stature * 71.3 + rig.width * 37.7).fract();
        // A tool belongs to the side that carries the weight.
        let tool = !free
            && rig.job != "courier"
            && (!rig.carry.is_empty() || matches!(rig.stand.as_str(), "hip" | "belt" | "hang"));
        let side = if tool || seed < 0.5 { -1. } else { 1. };
        let slow = m.t * (0.31 + 0.09 * seed) + seed * 40.;
        let shift = if m.portrait {
            1.
        } else {
            0.72 + 0.28 * (slow.sin() * 2.4).tanh()
        };
        Self {
            share: (1. - m.speed)
                * (1. - smooth(0., 0.1, m.jump))
                * if free { 1. - m.cast.min(0.2) * 5. } else { 1. },
            weight: side * shift,
            side,
            nod: seed,
        }
    }
    /// Whether a hand holds the tool of the trade.
    pub fn busy(&self, rig: &Rig, i: usize) -> bool {
        if rig.job.is_empty() || rig.job == "courier" {
            return false;
        }
        let empty = matches!(rig.stand.as_str(), "fold" | "clasp" | "behind" | "easy");
        i == 0 && (!rig.carry.is_empty() || !empty) || rig.stand == "read"
    }
    /// One foot under the hip, the other a little ahead and turned out.
    pub fn foot(&self, side: f32, fine: bool) -> (Vec3, f32, f32) {
        let planted = smooth(-0.3, 0.3, self.side * side);
        let narrow = if fine { 0.82 } else { 1. };
        let lerp = |a: f32, b: f32| a + (b - a) * planted;
        (
            vec3(
                side * lerp(0.208, 0.132) * narrow,
                lerp(0.0165, 0.),
                lerp(0.092, -0.046),
            ),
            lerp(0.095, 0.),
            side * lerp(0.43, 0.13),
        )
    }
    pub fn hand(&self, rig: &Rig, build: &Build, side: f32, m: Motion) -> Rest {
        let i = usize::from(side > 0.);
        let slow = (m.t * 0.83 + self.nod * 9.).sin();
        let breath = (m.t * 2.169).sin();
        let hang = Rest {
            // Straight down from the shoulder with a little give at the elbow.
            wrist: vec3(
                side * (build.shoulder * rig.width + 0.083),
                -0.128 + 0.004 * breath,
                0.052 + 0.012 * slow * side,
            ),
            open: 0.12,
            palm: ry(side * 0.42) * rz(side * 0.05) * rx(-0.08),
            curl: 0.42 + 0.04 * slow,
        };
        let free = -self.side == side;
        match (rig.stand.as_str(), i) {
            // A fist or an open hand on the hip of the relaxed leg.
            ("hip", _) if free => Rest {
                wrist: vec3(side * (0.283 * rig.width + 0.052), 0.087, 0.055),
                open: 1.35,
                palm: rz(side * 0.92) * ry(side * 0.5) * rx(-0.35),
                curl: 0.5,
            },
            // Forearms folded high on the chest.
            ("fold", 0) => Rest {
                wrist: vec3(0.112, 0.207 + 0.004 * breath, 0.262),
                open: 0.55,
                palm: rx(-0.12) * ry(0.5),
                curl: 0.3,
            },
            ("fold", _) => Rest {
                wrist: vec3(-0.128, 0.149 + 0.004 * breath, 0.232),
                open: 0.55,
                palm: rx(0.1) * ry(-0.4),
                curl: 0.62,
            },
            // One hand folded over the other in front of the belt.
            ("clasp", _) => Rest {
                wrist: vec3(side * 0.082, 0.004 + 0.022 * side, 0.243 + 0.017 * side),
                open: 0.42,
                palm: ry(side * 0.7) * rx(0.14),
                curl: 0.36,
            },
            // Hands held in the small of the back, chest open.
            ("behind", _) => Rest {
                wrist: vec3(side * 0.071, 0.012 + 0.03 * side, -0.232),
                open: 0.95,
                palm: ry(-side * 0.9),
                curl: 0.5,
            },
            // A thumb hooked behind the belt buckle.
            ("belt", _) if free => Rest {
                wrist: vec3(side * (0.13 * rig.width + 0.072), -0.012, 0.208),
                open: 0.72,
                palm: ry(side * 0.35) * rx(-0.1),
                curl: 0.66,
            },
            _ => hang,
        }
    }
}
