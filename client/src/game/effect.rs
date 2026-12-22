use super::{Effect, Game, Rules, Terrain, n, s};
use crate::actors::{
    combat,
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
    pub(crate) fn effect_delay(&self, m: &serde_json::Value) -> f32 {
        match s(&m["type"]) {
            "cast" => combat::launch(n(&m["k"]) as usize),
            "hit" | "death" | "heal" | "arc" => self
                .effects
                .iter()
                .rev()
                .take_while(|fx| fx.age < 0.064)
                .find(|fx| s(&fx.data["type"]) == "cast" && fx.data["a"] == m["a"])
                .map_or(0., |fx| {
                    (fx.delay + combat::flight(n(&fx.data["k"]) as usize) - fx.age).max(0.)
                }),
            _ => 0.,
        }
    }

    // Follow the moving focus while charging. Sample the release pose
    // exactly once when crossing it, even at a low or variable frame rate.
    pub(crate) fn cast_origins(&mut self, r: &Rules, dt: f32) {
        for fx in &mut self.effects {
            let delay = fx.delay;
            if s(&fx.data["type"]) != "cast" || fx.origin.is_some() && fx.age - dt >= delay {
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
            m.cast = 1. - fx.age.min(delay) / combat::DURATION;
            let pose = look.animate(r, m);
            let root = Mat4::from_translation(actor.location())
                * ry(combat::facing(actor.angle, m))
                * scale(look.size(r));
            let (joint, offset) = match look.gear.get("weapon") {
                None => (5, vec3(0., -0.123, 0.)),
                Some(_) if look.class == 3 && !matches!(m.spell, 3 | 8) => {
                    (20, vec3(0.293, 0.094, -0.061))
                }
                Some(_) if look.class == 3 => (8, vec3(0., -0.12, 0.)),
                Some(_) if look.class == 0 && matches!(m.spell, 1 | 8) => {
                    (21, vec3(0.06, 0.06, 0.21))
                }
                Some(w) => {
                    let length = match (look.class, w.starts_with("starter")) {
                        (1, true) => 0.69,
                        (1, false) => 0.92,
                        (2, true) => 0.81,
                        (2, false) => 0.98,
                        (4, _) => 0.54,
                        (5, _) => 0.98,
                        (6, _) => 0.62,
                        _ => 1.03,
                    };
                    (20, Vec3::Y * length)
                }
            };
            fx.origin = Some((root * pose[joint]).transform_point3(offset));
        }
    }
}
