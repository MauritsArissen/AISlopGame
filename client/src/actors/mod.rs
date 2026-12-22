mod animal;
mod bench;
pub mod combat;
mod limb;
mod scabbard;
pub use animal::{HORSE_SCALE, graze, reins};
pub mod pose;
pub mod stride;
pub mod trades;
mod wilds;
pub use wilds::pace;
#[cfg(test)]
mod tests;

use crate::{
    content::{Appearance, Gear, Rules, Site},
    render::mesh::{Batch, Instance, Library},
};
use glam::{Vec3, vec3};
use pose::{Motion, Pose};

#[derive(Clone, Copy, Eq, PartialEq)]
pub enum Display {
    Portrait,
    Armed,
    Stowed,
}

#[derive(Clone, Debug, Hash, Eq, PartialEq, Default)]
pub struct Look {
    pub class: usize,
    pub style: usize,
    pub appearance: Option<Appearance>,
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
    pub fn preset(&self) -> usize {
        if self.class < 4 {
            self.class + 4 * self.style
        } else {
            8 + (self.class - 4) * 2 + self.style
        }
    }
    pub fn identity(&self) -> usize {
        // Body shapes are shared across classes. NPCs retain their
        // authored identity numbers, which start at 8.
        let body = match self.class {
            4 => 3,
            5 => 2,
            6 => 0,
            c => c,
        };
        self.npc.unwrap_or(body + 4 * self.style)
    }
    pub fn size(&self, rules: &Rules) -> f32 {
        if self.kind == "thorn" {
            return 1.77;
        }
        if self.npc.is_some() {
            return 1.075;
        }
        match rules.skin(&self.kind) {
            "vespers" => 1.43,
            "highking" => 1.57,
            "boreal" => 1.09,
            "brash" => 1.18,
            "whiteout" => 1.66,
            "sungold" => 1.56,
            "hourglass" => 1.77,
            "rootsong" => 1.52,
            "whisk" => 0.94,
            "bronzeax" => 1.19,
            "widow" => 0.97,
            "emberasp" => 1.18,
            "doe" => 0.946,
            "roe" => 1.32,
            "memoria" => 1.446,
            "vixen" => 1.052,
            "marten" => 0.934,
            "silverfox" => 1.142,
            "mayor" => 1.633,
            "fisher" => 1.193,
            "lutra" => 1.712,
            "plume" => 0.929,
            "lancer" => 1.023,
            "pretender" => 1.347,
            "bailiff" => 1.734,
            "silkback" => 0.912,
            "vine" => 1.096,
            "krait" => 1.008,
            "mirage" => 1.273,
            "ouro" => 1.771,
            "reeve" => 1.35,
            "gander" => 0.92,
            "crab" => 0.88,
            "hermit" => 1.46,
            "fiddler" => 1.09,
            "moth" | "lanternfly" => 0.89,
            "couture" => 1.31,
            "ram" | "copperhorn" => 1.08,
            "flue" => 1.52,
            "wolf" => 0.91,
            "dire" => 1.13,
            "boar" => 1.06,
            "spirit" => 0.82,
            "alpha" => 1.55,
            "guard" => 1.12,
            "cantor" => 1.38,
            "king" => 1.86,
            "shade" => 1.01,
            "horse" => animal::HORSE_SCALE,
            _ => 1.,
        }
    }
    pub fn beast(&self, rules: &Rules) -> bool {
        !self.kind.is_empty() && !rules.rigs.contains_key(&self.kind)
    }
    pub fn animate(&self, rules: &Rules, m: Motion) -> Pose {
        if self.beast(rules) {
            if let Some(pivots) = rules.pivots.get(&self.kind) {
                let family = rules.beasts.get(&self.kind).map_or(12, |a| a.1);
                return wilds::pose(family, pivots, m);
            }
            debug_assert_eq!(self.kind, "horse");
            return animal::gait(m);
        }
        let id = self.identity().to_string();
        let key = if self.kind.is_empty() {
            &id
        } else {
            &self.kind
        };
        let unarmed =
            self.npc.is_none() && self.kind.is_empty() && !self.gear.contains_key("weapon");
        // Stance 4 is reserved for humanoid opponents.
        let stance = if self.class >= 4 && self.kind.is_empty() {
            self.class + 1
        } else {
            self.class
        };
        pose::stance(&rules.rigs[key], stance, m, unarmed)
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
        lib: &Library,
        b: &mut Batch,
        instance: Instance,
        pose: &Pose,
        flash: f32,
        display: Display,
    ) {
        let portrait = display == Display::Portrait;
        let rig = if self.kind.is_empty() {
            self.identity().to_string()
        } else {
            self.kind.clone()
        };
        let instance = instance.skin(lib.skeleton(b, &rig, pose), flash);
        if let Some(id) = self.npc {
            b.add(lib.id(&format!("npc/{id}")), instance);
            return;
        }
        if !self.kind.is_empty() {
            b.add(lib.id(&self.kind), instance);
            return;
        }
        let fit = if self.gear.contains_key("chest") {
            "cloak"
        } else {
            "light"
        };
        if !portrait {
            if let Some(id) = self.gear.get("ring") {
                b.add(lib.id(&format!("ring/{id}")), instance);
            }
            if let Some(id) = self.gear.get("charm") {
                let chest = self.gear.get("chest").map(String::as_str).unwrap_or("base");
                b.add(lib.id(&format!("charm/{chest}/{id}")), instance);
            }
            let bag = self.gear.get("bag");
            if let Some(id) = bag {
                b.add(lib.id(&format!("bag/{fit}/{id}")), instance);
            }
            let packed = bag.is_some_and(|id| id != "buckle");
            if display == Display::Stowed {
                let carrier = if packed || self.class == 3 {
                    "carrier/loops"
                } else if fit == "cloak" {
                    "carrier/cloak"
                } else {
                    "carrier/light"
                };
                b.add(lib.id(carrier), instance);
            }
            if self.class == 3 && self.gear.contains_key("weapon") {
                let mount = if packed { "packed" } else { "strapped" };
                b.add(lib.id(&format!("arrows/{fit}/{mount}")), instance);
            }
        }
        let id = self.identity();
        let colors = &lib.styles;
        let prefs = self
            .appearance
            .filter(|p| p.valid(colors))
            .unwrap_or(colors.presets[self.preset()]);
        let painted = instance.pigments(
            colors.skin[prefs.skin].1,
            colors.hair[prefs.hair].1,
            colors.iris[prefs.iris].1,
        );
        let covered = !prefs.hide && self.gear.contains_key("head");
        if prefs.cut != colors.shaved {
            let cut = format!("cut/{}/{}/{}", lib.fine[id] as u8, covered as u8, prefs.cut);
            b.add(lib.id(&cut), painted);
        }
        for (prefix, index) in [("beard", prefs.beard), ("marks", prefs.marks)] {
            if index > 0 {
                b.add(lib.id(&format!("{prefix}/{id}/{index}")), painted);
            }
        }
        for slot in ["head", "shirt", "chest", "hands", "feet", "pants", "weapon"] {
            if portrait && matches!(slot, "hands" | "feet" | "pants" | "weapon") {
                continue;
            }
            let id = if slot != "weapon" {
                self.identity()
            } else {
                self.class
            };
            let equipped = self.gear.get(slot).map(String::as_str);
            let item = match (slot, equipped) {
                ("head", _) if !covered => "base",
                ("chest", None) => self.gear.get("shirt").map(String::as_str).unwrap_or("base"),
                ("weapon", None) => continue,
                ("weapon", Some(v)) if v.starts_with("starter") => "starter",
                ("weapon", Some(v)) if v.starts_with("star") => "star",
                (
                    "weapon",
                    Some("lance" | "wand" | "bough" | "bow" | "knives" | "trident" | "maul"),
                ) => "dawn",
                (_, Some(v)) => v,
                (_, None) => "base",
            };
            let variant = if item == "homespun" && self.class >= 4 {
                format!("homespun{}", self.class)
            } else {
                item.to_owned()
            };
            b.add(
                lib.id(&format!("{id}/{slot}/{variant}")),
                if slot == "weapon" { instance } else { painted },
            );
        }
    }
}
