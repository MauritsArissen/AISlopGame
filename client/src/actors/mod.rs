mod animal;
mod bench;
mod brutes;
pub mod combat;
mod leisure;
mod limb;
pub mod moves;
mod scabbard;
pub use animal::{HORSE_SCALE, graze, reins};
mod flock;
pub mod pose;
pub mod stride;
pub mod trades;
pub mod wardens;
mod wilds;
pub use flock::Moment;
pub use wilds::{pace, pose as creature};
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
    /// Across the square: a resident's light figure will do.
    Distant,
}

/// How far a creature's sculpture is scaled up or down in the world.
pub fn bulk(kind: &str, rules: &Rules) -> f32 {
    if kind == "thorn" {
        return 1.77;
    }
    if let Some(wight) = rules.wights.get(kind) {
        return wight.1;
    }
    match rules.skin(kind) {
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
        "alpha" => 1.55,
        "guard" => 1.12,
        "cantor" => 1.38,
        "king" => 1.86,
        "shade" => 1.01,
        "horse" => animal::HORSE_SCALE,
        "bramble" | "ridge" | "snowlynx" | "gloam" => 1.06,
        "grizzle" | "ashbear" | "jungle" | "bison" | "muskox" => 1.2,
        "floe" | "sabre" | "hoarspinner" | "goldspinner" => 1.28,
        "matriarch" | "thunder" => 1.62,
        "regent" => 1.7,
        "thaw" | "grin" | "thimble" => 1.94,
        "snapper" => 0.92,
        "basker" => 1.1,
        "tunnelrat" => 0.95,
        "foreman" => 1.22,
        "howler" => 1.05,
        "tatterqueen" => 1.3,
        "gill" | "deepgill" => 1.24,
        "brinejaw" => 1.85,
        "squire" | "oarsman" => 1.04,
        "halfgone" => 1.24,
        "ogre" | "mireogre" => 1.46,
        "frostogre" | "cairn" | "clinker" => 1.54,
        "rootkin" | "frostbark" => 1.6,
        "ogrelord" => 1.86,
        "colossus" => 2.45,
        "grandfather" => 2.3,
        "slatewing" | "frostwing" | "emberwing" => 1.34,
        "valdrenoth" => 1.98,
        "mourner" | "acolyte" => 1.06,
        "verger" => 1.3,
        "bearer" => 1.46,
        "digger" => 1.12,
        "tollhound" => 1.14,
        "tallow" => 2.,
        "sexton" => 1.8,
        "unrung" => 2.35,
        _ => 1.,
    }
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
    /// Whose weapon is in the hand. Two schools closed, their tideforks and
    /// kiln mauls are still carried by the classes that took them in.
    pub fn arm(&self) -> usize {
        match self.gear.get("weapon").map(String::as_str) {
            Some("starter5" | "trident" | "star5") => 5,
            Some("starter6" | "maul" | "star6") => 6,
            Some(id) if id.starts_with("relic5") => 5,
            Some(id) if id.starts_with("relic6") => 6,
            _ => self.class,
        }
    }
    /// Where the cutting part of the held weapon begins and ends, measured
    /// from the grip along the shaft.
    pub fn edge(&self) -> (f32, f32) {
        let first = self
            .gear
            .get("weapon")
            .is_some_and(|w| w.starts_with("starter"));
        match (self.arm(), first) {
            (1, true) => (0.42, 0.69),
            (1, false) => (0.58, 0.92),
            (2, true) => (0.4, 0.81),
            (2, false) => (0.5, 0.98),
            (3, _) => (0.3, 0.92),
            (4, _) => (0.13, 0.54),
            (5, _) => (0.6, 0.98),
            (6, _) => (0.4, 0.62),
            _ => (0.52, 1.03),
        }
    }
    /// Stance 4 is reserved for humanoid opponents.
    pub fn stance(&self) -> usize {
        match self.arm() {
            arm if arm >= 4 && self.kind.is_empty() => arm + 1,
            arm => arm,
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
        self.npc.unwrap_or(self.class.min(3) + 4 * self.style)
    }
    pub fn size(&self, rules: &Rules) -> f32 {
        if self.npc.is_some() {
            return 1.075;
        }
        bulk(&self.kind, rules)
    }
    pub fn beast(&self, rules: &Rules) -> bool {
        !self.kind.is_empty() && !rules.rigs.contains_key(&self.kind)
    }
    pub fn animate(&self, rules: &Rules, m: Motion) -> Pose {
        if self.beast(rules) {
            if let Some(pivots) = rules.pivots.get(&self.kind) {
                let family = rules.family(&self.kind);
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
        let unarmed = self.npc.is_none()
            && self.kind.is_empty()
            && (!self.gear.contains_key("weapon") || m.sheathed > 0.5);
        pose::stance(&rules.rigs[key], self.stance(), m, unarmed)
    }
    pub fn joint(&self, rules: &Rules, pose: &Pose) -> Vec3 {
        if self.beast(rules) {
            pose[1].transform_point3(vec3(0., 0.01, 0.129))
        } else {
            pose[2].transform_point3(vec3(0., 0.205, 0.048))
        }
    }
    /// How straps and bags sit over the chest, and how far that moves them
    /// back from a shirt. Keep in step with tools/art/models/people/luggage.mjs.
    pub fn fit(&self) -> (&'static str, f32) {
        match self.gear.get("chest").map(String::as_str) {
            None => ("light", 0.),
            Some("mail" | "rosenchest" | "cinderchest" | "briarchest") => ("cloak", 0.087),
            Some(_) => ("coat", 0.048),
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
            b.add(lib.person(id, display != Display::Distant), instance);
            return;
        }
        if !self.kind.is_empty() {
            b.add(lib.id(&self.kind), instance);
            return;
        }
        let fit = self.fit().0;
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
                } else {
                    &format!("carrier/{fit}")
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
        // Hats and helmets press the hair flat. A crown leaves it free.
        let covered = !prefs.hide && self.gear.contains_key("head");
        let crowned = matches!(
            self.gear.get("head").map(String::as_str),
            Some("cinderhead" | "regent")
        );
        let pressed = covered && !crowned;
        if prefs.cut != colors.shaved {
            let cut = format!("cut/{}/{}/{}", lib.fine[id] as u8, pressed as u8, prefs.cut);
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
            // A coat brings its own sleeves.
            let coat = matches!(
                self.gear.get("chest").map(String::as_str),
                Some("robe" | "silkenchest" | "nightchest")
            );
            if coat && slot == "shirt" {
                continue;
            }
            let id = if slot != "weapon" {
                self.identity()
            } else {
                self.arm()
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
            let variant = if item == "homespun" && self.class == 4 {
                "homespun4".to_owned()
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
