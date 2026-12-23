use super::{Effect, Game, Rules, Terrain, n, s};
use crate::actors::{
    combat, moves,
    pose::{ry, scale},
};
use glam::{Mat4, Vec3, vec3};

impl Effect {
    pub fn start(&self, t: &Terrain) -> Vec3 {
        self.origin
            .unwrap_or_else(|| t.point(self.from) + Vec3::Y * (1.47 + n(&self.data["sourceLift"])))
    }
    pub fn end(&self, t: &Terrain) -> Vec3 {
        t.point(self.to) + Vec3::Y * n(&self.data["targetLift"])
    }
}

impl Game {
    // Packets for instant hits follow their cast in the same realm tick.
    // Only defer the presentation. Health, threat and rewards stay live.
    pub(crate) fn effect_delay(&self, m: &serde_json::Value, r: &Rules) -> f32 {
        let flight = |m: &serde_json::Value| {
            r.ability(n(&m["k"]) as usize)
                .map_or(0., |spell| spell.flight)
        };
        match s(&m["type"]) {
            "begin" => n(&m["time"]),
            "cast" => self
                .actors
                .all
                .get(s(&m["a"]))
                .map_or(0.19, |actor| actor.launch),
            "hit" | "death" | "heal" | "arc" => self
                .effects
                .iter()
                .rev()
                .take_while(|fx| fx.age < 0.064)
                .find(|fx| s(&fx.data["type"]) == "cast" && fx.data["a"] == m["a"])
                .map_or(0., |fx| (fx.delay + flight(&fx.data) - fx.age).max(0.)),
            _ => 0.,
        }
    }

    // Follow the moving focus while charging. Sample the release pose
    // exactly once when crossing it, even at a low or variable frame rate.
    pub(crate) fn cast_origins(&mut self, r: &Rules, dt: f32) {
        for fx in &mut self.effects {
            let delay = fx.delay;
            let begin = match s(&fx.data["type"]) {
                "cast" => false,
                "begin" => true,
                _ => continue,
            };
            if fx.origin.is_some() && fx.age - dt >= delay {
                continue;
            }
            let Some(actor) = self.actors.all.get(s(&fx.data["a"])) else {
                continue;
            };
            let Some(look) = actor.look.as_ref() else {
                continue;
            };
            if look.npc.is_some() || !look.kind.is_empty() {
                continue;
            }
            let mut m = actor.motion;
            let phase = fx.age.min(delay) / combat::span(&m);
            m.cast = 1.
                - if begin {
                    phase.min(fx.held)
                } else {
                    fx.held + phase
                };
            let pose = look.animate(r, m);
            let root = Mat4::from_translation(actor.location())
                * ry(combat::facing(actor.angle, m))
                * scale(look.size(r));
            let (joint, offset) = match look.gear.get("weapon") {
                None => (5, vec3(0., -0.123, 0.)),
                // Whatever the off hand throws leaves the off hand.
                Some(_) if m.gesture > 0 && moves::get(m.gesture).from == 1 => {
                    (8, vec3(0., -0.12, 0.03))
                }
                Some(_) if look.arm() == 3 && m.gesture == 0 => (20, vec3(0.293, 0.094, -0.061)),
                Some(_) if look.arm() == 3 => (8, vec3(0., -0.12, 0.)),
                Some(_) if look.arm() == 0 && m.gesture == 0 && matches!(m.spell, 1 | 8) => {
                    (21, vec3(0.06, 0.06, 0.21))
                }
                Some(_) => (20, Vec3::Y * look.edge().1),
            };
            fx.origin = Some((root * pose[joint]).transform_point3(offset));
            if begin || m.gesture == 0 {
                continue;
            }
            // The mark a blow leaves runs the way the edge was travelling.
            let act = moves::get(m.gesture);
            let Some((hand, _, _)) = moves::cuts(act).find(|c| c.2 > act.release) else {
                continue;
            };
            let tip = |phase: f32| {
                let pose = look.animate(
                    r,
                    crate::actors::pose::Motion {
                        cast: 1. - phase,
                        ..m
                    },
                );
                (root * pose[20 + hand]).transform_point3(Vec3::Y * look.edge().1)
            };
            let release = 1. - m.cast;
            fx.edge = (tip(release + 0.02) - tip(release - 0.05)).normalize_or_zero();
        }
    }
}
