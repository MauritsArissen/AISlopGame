mod animal;
pub mod pose;

use crate::{
    content::{Gear, Rules, Site},
    render::mesh::{Batch, Instance, Library},
};
use glam::{Mat4, Vec3, vec3};
use pose::{Motion, Pose};

#[derive(Clone, Debug, Hash, Eq, PartialEq, Default)]
pub struct Look {
    pub class: usize,
    pub style: usize,
    pub npc: Option<usize>,
    pub kind: String,
    pub gear: Gear,
}
impl Look {
    pub fn hero(class: usize, style: usize) -> Self {
        Self {
            class,
            style,
            gear: Gear::from([
                ("shirt".into(), "homespun".into()),
                ("pants".into(), "trousers".into()),
                ("feet".into(), "shoes".into()),
            ]),
            ..Self::default()
        }
    }
    pub fn npc(site: &Site) -> Self {
        Self {
            class: site.c,
            npc: Some(site.face),
            ..Self::default()
        }
    }
    pub fn creature(kind: &str) -> Self {
        Self {
            kind: kind.into(),
            class: 4,
            ..Self::default()
        }
    }
    pub fn identity(&self) -> usize {
        self.npc.unwrap_or(self.class + 4 * self.style)
    }
    pub fn size(&self, rules: &Rules) -> f32 {
        if self.kind == "thorn" {
            return 1.77;
        }
        match rules.skin(&self.kind) {
            "wolf" => 0.91,
            "dire" => 1.13,
            "boar" => 1.06,
            "spirit" => 0.82,
            "alpha" => 1.55,
            "guard" => 1.12,
            "cantor" => 1.38,
            "king" => 1.86,
            "shade" => 1.01,
            "horse" => 1.09,
            _ => 1.,
        }
    }
    pub fn beast(&self, rules: &Rules) -> bool {
        !self.kind.is_empty() && !rules.rigs.contains_key(rules.skin(&self.kind))
    }
    pub fn animate(&self, rules: &Rules, m: Motion) -> Pose {
        if self.beast(rules) {
            return animal::gait(rules.skin(&self.kind), m);
        }
        let id = self.identity().to_string();
        let key = if self.kind.is_empty() {
            &id
        } else {
            rules.skin(&self.kind)
        };
        let unarmed =
            self.npc.is_none() && self.kind.is_empty() && !self.gear.contains_key("weapon");
        pose::stance(&rules.rigs[key], self.class, m, unarmed)
    }
    pub fn joint(&self, rules: &Rules, pose: &Pose) -> Vec3 {
        if self.beast(rules) {
            pose[1].transform_point3(vec3(0., 0.01, 0.129))
        } else {
            pose[2].transform_point3(vec3(0., 0.205, 0.048))
        }
    }
    pub fn add(
        &self,
        rules: &Rules,
        lib: &Library,
        b: &mut Batch,
        world: Mat4,
        pose: &Pose,
        flash: f32,
        portrait: bool,
    ) {
        let instance = Instance::at(world).skin(b.pose(pose), flash);
        if let Some(id) = self.npc {
            b.add(lib.id(&format!("npc/{id}")), instance);
            return;
        }
        if !self.kind.is_empty() {
            let ink = match self.kind.as_str() {
                "tusker" | "orchard" | "honey" => [1.23, 1.12, 0.82],
                "warden" | "fenwolf" | "redmast" => [1.27, 0.79, 0.67],
                "rime" | "echo" | "index" => [0.96, 1.31, 1.48],
                "glass" | "slag" | "crucible" => [1.1, 0.78, 1.1],
                "raider" | "castaway" | "wickless" => [0.75, 1.27, 1.26],
                "dune" | "tide" | "surf" => [1.33, 1.14, 0.9],
                "weaver" | "dusk" | "thorn" => [1.04, 0.79, 1.42],
                "queen" | "ivory" | "choir" => [0.78, 1.18, 1.52],
                _ => [1.; 3],
            };
            b.add(lib.id(rules.skin(&self.kind)), instance.shade(ink));
            return;
        }
        for slot in [
            "head", "shirt", "chest", "hands", "feet", "pants", "weapon", "bag",
        ] {
            if portrait && matches!(slot, "hands" | "feet" | "pants" | "weapon" | "bag") {
                continue;
            }
            let id = if matches!(slot, "head" | "shirt" | "hands" | "chest") {
                self.identity()
            } else {
                self.class
            };
            let equipped = self.gear.get(slot).map(String::as_str);
            let item = match (slot, equipped) {
                ("head", Some("regent")) => "visor",
                ("chest", None) => self.gear.get("shirt").map(String::as_str).unwrap_or("base"),
                ("bag" | "weapon", None) => continue,
                ("weapon", Some(v)) if v.starts_with("starter") => "starter",
                ("weapon", Some(v)) if v.starts_with("star") => "star",
                ("weapon", Some(_)) => "dawn",
                (_, Some(v)) => v,
                (_, None) => "base",
            };
            let ins = if slot == "head" && equipped == Some("regent") {
                instance.shade([0.87, 1.14, 1.32])
            } else {
                instance
            };
            b.add(lib.id(&format!("{id}/{slot}/{item}")), ins);
        }
    }
}
