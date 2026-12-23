//! What a boon looks like on the body that carries it. Short ones that change
//! a fight are drawn. The quiet ones that last an hour are not.
use super::{brush::*, forms};
use glam::{Vec3, vec3};
use std::{collections::BTreeMap, f32::consts::TAU};

const FIRE: Vec3 = vec3(1., 0.42, 0.1);
const GLOW: Vec3 = vec3(1., 0.88, 0.56);
const VIOLET: Vec3 = vec3(0.56, 0.3, 1.);
const GREEN: Vec3 = vec3(0.36, 0.62, 0.18);
const ROSE: Vec3 = vec3(0.92, 0.42, 0.56);
const INK: Vec3 = vec3(0.1, 0.06, 0.16);

/// The body as the drawings need it: its feet, its height and who is looking.
pub(super) struct Bearer {
    pub base: Vec3,
    pub tall: f32,
    pub own: bool,
    pub angle: f32,
}

impl Brush<'_> {
    pub(super) fn boons(&mut self, who: &Bearer, buffs: &BTreeMap<String, f32>) {
        let (base, time) = (who.base, self.time);
        let chest = base + Vec3::Y * who.tall * 0.62;
        for (id, &left) in buffs {
            // The last second fades, so the end never comes as a surprise.
            let k = left.clamp(0., 1.);
            match id.as_str() {
                "burningwings" | "phoenixvigil" => {
                    let c = if id == "burningwings" { FIRE } else { SUN };
                    let at = base + Vec3::Y * who.tall * 0.78 + self.forward * 0.28;
                    self.wing(at, 1.2, c * 0.8 * k, (time * 4.8).cos() * 0.6);
                    self.embers(base, 0.6, 2.2, c, GLOW, (time * 0.7).fract(), 11);
                }
                "zenith" | "thelongmorning" | "endlessnoon" | "greatbear" => {
                    // A small sun stands behind the head.
                    let c = if id == "greatbear" { MOON } else { SUN };
                    let at = base + Vec3::Y * who.tall * 0.86 + self.forward * 0.3;
                    let (x, y) = (self.right * 0.42, self.up * 0.42);
                    self.slash(at, x, y, 0.13, c * 0.9 * k, time * 0.6, TAU);
                    for i in 0..12 {
                        let a = i as f32 * TAU / 12. + time * 0.25;
                        let d = self.right * a.cos() + self.up * a.sin();
                        let long = if i % 2 == 0 { 0.3 } else { 0.17 };
                        self.plume(at + d * 0.46, d, (long, 0.035), c, 0.75 * k, 1.6);
                    }
                    self.motes(base, 0.6, 2.1, GLOW * 0.6 * k, time * 0.6, 7);
                }
                "moltenbulwark" | "hearthskin" | "furnaceheart" | "embershell" => {
                    for i in 0..9 {
                        let u = (time * 0.9 + hash(i)).fract();
                        let a = i as f32 * 2.39996 + time * 0.8;
                        let at = base + radial(a) * (0.62 - 0.22 * u) + Vec3::Y * who.tall * u;
                        self.puff(at, 0.36 * pulse(u), FIRE.lerp(GLOW, 0.4 * fade(u)) * k, i);
                    }
                    self.embers(base, 0.6, 2.1, FIRE, GLOW, (time * 0.8).fract(), 8);
                }
                "aegis" | "secondaegis" | "wallofdawn" | "morningafter" => {
                    for i in 0..3 {
                        let a = i as f32 * TAU / 3. + time * 1.1;
                        let at = chest + radial(a) * 0.86;
                        self.plume(at - Vec3::Y * 0.34, Vec3::Y, (0.6, 0.17), SUN, 0.36 * k, 1.35);
                        self.plume(at - Vec3::Y * 0.2, Vec3::Y, (0.36, 0.07), GLOW, 0.45 * k, 1.35);
                    }
                }
                "sanctuary" => {
                    self.shell(chest, 1.05, who.tall * 0.72, SUN.lerp(FOAM, 0.4), k, 4);
                    self.motes(base, 0.8, 2.2, GLOW * k, time * 0.5, 10);
                }
                "nowhere" => {
                    self.shell(chest, 0.9, who.tall * 0.66, VIOLET, 0.8 * k, 8);
                    for i in 0..9 {
                        let u = (time * 0.5 + hash(i)).fract();
                        let at = base + radial(i as f32 * 2.39996 - time) * 0.6 * (1. - u);
                        self.haze(at + Vec3::Y * who.tall * u, 0.5, INK, i, 0.7 * pulse(u) * k);
                    }
                }
                "borrowedtime" => {
                    let plane = (Vec3::X * 0.95, Vec3::Z * 0.95);
                    // It runs too fast. That is the point.
                    let turn = [time * 7., time * 1.1];
                    let at = base + Vec3::Y * 0.12;
                    forms::dial(self, at, plane, [SUN, GLOW], 0.7 * k, turn);
                }
                "opensky" => {
                    for i in 0..9 {
                        let a = i as f32 * 2.39996 + time * 0.5;
                        let d = radial(a) * (0.35 + 0.4 * hash(i));
                        let at = base + d + Vec3::Y * (who.tall + 0.25 + 0.4 * hash(i + 4));
                        let wink = 0.5 + 0.5 * (time * 5. + i as f32 * 1.9).sin();
                        forms::glint(self, at, 0.2 + 0.14 * wink, FOAM.lerp(VIOLET, 0.35), k);
                    }
                }
                "pocketrift" => {
                    // It keeps to the left shoulder like a badly trained bird.
                    let side = radial(who.angle + 2.4) * 0.8;
                    let bob = Vec3::Y * (who.tall * 0.86 + 0.09 * (time * 2.3).sin());
                    let at = base + side + bob;
                    self.haze(at, 0.36, vec3(0.03, 0.015, 0.07), 2, k);
                    for i in 0..3 {
                        let r = 0.2 + 0.09 * i as f32;
                        let (x, y) = (self.right * r, self.up * r * 1.25);
                        let c = VIOLET.lerp(FOAM, 0.2 * i as f32) * 0.9 * k;
                        self.slash(at, x, y, 0.2, c, time * (4. - i as f32) + i as f32, 3.6);
                    }
                }
                "hotwind" | "openroad" | "fairwind" | "thistledown" | "dancingfeet"
                | "heathaze" | "tempo" | "quickstep" => {
                    let c = match id.as_str() {
                        "hotwind" | "heathaze" => FIRE,
                        "openroad" => SUN,
                        "thistledown" => FOAM,
                        _ => SKY.lerp(FOAM, 0.4),
                    };
                    for i in 0..2 {
                        let r = 0.5 + 0.12 * i as f32;
                        let at = base + Vec3::Y * (0.14 + 0.2 * i as f32);
                        let spin = time * (7. - i as f32) + i as f32 * 2.1;
                        self.slash(at, Vec3::X * r, Vec3::Z * r, 0.14, c * 0.45 * k, spin, 2.2);
                    }
                }
                "ghostfeather" => {
                    for i in 0..7 {
                        let a = i as f32 * TAU / 7. + time * 2.6;
                        let at = base + radial(a) * 0.8 + Vec3::Y * (0.5 + 1.1 * hash(i));
                        self.petal(at, radial(a + 1.5), (0.34, 0.07), FOAM, 0.9 * k, 0.8);
                    }
                    self.shell(chest, 0.8, who.tall * 0.64, SILVER, 0.35 * k, 6);
                }
                "hornetseason" | "beekeeper" => {
                    let wide = if id == "beekeeper" { 2.3 } else { 0.85 };
                    let n = if id == "beekeeper" { 16 } else { 8 };
                    for i in 0..n {
                        self.insect(base, i, wide, k);
                    }
                }
                "foxfire" => {
                    for i in 0..6 {
                        let a = i as f32 * TAU / 6. + time * 0.9;
                        let at = base + radial(a) * 1.5 + Vec3::Y * (0.7 + 0.25 * (a * 2.).sin());
                        self.puff(at, 0.4, SKY * k, i);
                        self.puff(at + Vec3::Y * 0.16, 0.24, FOAM.lerp(SKY, 0.4) * k, i + 5);
                        self.flare(at, 0.7, SKY * 0.4 * k);
                    }
                }
                "hawkeye" => {
                    let a = time * 1.6;
                    let at = base + radial(a) * 1.3 + Vec3::Y * (who.tall + 1.1);
                    let flap = (time * 9.).sin() * 0.4;
                    forms::hawk(self, at, radial(a + TAU / 4.), 0.34 * k, SUN.lerp(FOAM, 0.4), flap);
                }
                "lily" | "flower" | "ripe" => self.lantern(who, id, k),
                "ripened" | "evergreen" | "wildhunt" => {
                    for i in 0..5 {
                        let turn = i as f32 * TAU * 0.2 + time;
                        let lift = Vec3::Y * (0.89 + turn.sin() * 0.28);
                        let c = if i % 2 == 0 { ROSE } else { GREEN };
                        let lean = radial(turn + 1.6) + Vec3::Y * (turn * 2.).sin() * 0.5;
                        self.petal(base + radial(turn) * 0.84 + lift, lean, (0.22, 0.075), c, 0.95 * k, 0.8);
                    }
                }
                "elderbark" => {
                    for i in 0..6 {
                        let a = i as f32 * TAU / 6. + time * 0.7;
                        let at = base + radial(a) * 0.72 + Vec3::Y * (0.45 + 0.5 * (i % 3) as f32);
                        let bark = vec3(0.3, 0.2, 0.12) * (0.8 + 0.5 * hash(i));
                        self.petal(at, Vec3::Y + radial(a + 1.) * 0.2, (0.5, 0.13), bark, 0.95 * k, 1.1);
                        self.gleam(at, at + Vec3::Y * 0.42, 0.02, LEAF, 0.5 * k);
                    }
                }
                "briarcage" => {
                    for i in 0..3 {
                        let coil = |u: f32| {
                            let a = u * TAU + i as f32 * 2.1 + time * 0.5;
                            base + radial(a) * 0.86 + Vec3::Y * (0.4 + 0.5 * i as f32 + 0.16 * (u * TAU * 2.).sin())
                        };
                        for j in 0..14 {
                            let (a, z) = (coil(j as f32 / 14.), coil((j + 1) as f32 / 14.));
                            self.strip(a, z, 0.032 * k, 0.032 * k, vec3(0.2, 0.33, 0.12), false);
                            if j % 2 == 0 {
                                let out = (a - base - Vec3::Y * (a.y - base.y)).normalize_or(Vec3::Y);
                                self.gem(a, out + Vec3::Y * 0.3, 0.16 * k, 0.03, vec3(0.6, 0.5, 0.32));
                            }
                        }
                    }
                }
                "wintersleep" => {
                    for i in 0..14 {
                        let u = (time * 0.35 + hash(i)).fract();
                        let a = i as f32 * 2.39996 + time * 0.4;
                        let at = base + radial(a) * 1.1 * hash(i + 3).sqrt() + Vec3::Y * 2.2 * (1. - u);
                        self.flare(at, 0.11, FOAM * pulse(u) * k);
                    }
                    self.dust(base, 1.2, 0.25 * k, 4);
                }
                "heartseed" | "unbrokendawn" => {
                    let c = if id == "heartseed" { LEAF } else { SUN };
                    let beat = 0.75 + 0.25 * (time * 5.2).sin().max(0.);
                    let at = chest - self.forward * 0.3;
                    self.flare(at, 0.55 * beat, c * 0.8 * k);
                    self.plume(at - Vec3::Y * 0.12, Vec3::Y, (0.26, 0.08), GLOW, beat * k, 1.4);
                }
                "twinflower" => {
                    for side in [-1., 1.] {
                        let at = base + self.right * side * 0.55;
                        self.blossom(at, 0.5, k, ROSE, time * 0.4 * side);
                    }
                }
                "redmist" => {
                    for i in 0..9 {
                        let u = (time * 0.6 + hash(i)).fract();
                        let at = base + radial(i as f32 * 2.39996 + time) * 0.6;
                        let mist = vec3(0.42, 0.03, 0.05);
                        self.haze(at + Vec3::Y * 1.6 * u, 0.5, mist, i, 0.55 * pulse(u) * k);
                    }
                }
                "athousandcuts" => {
                    for i in 0..5 {
                        let clock = time * 6. + i as f32 * 0.37;
                        let a = hash(i + clock as usize * 5) * TAU;
                        let way = self.right * a.cos() + self.up * a.sin();
                        let at = chest + radial(a * 3.) * 0.7;
                        self.cut(at, way, 1.1, 0.07, FOAM.lerp(BLUSH, 0.3), clock.fract());
                    }
                }
                "lightsdown" | "deathbyshadow" | "violetcloak" => {
                    let c = if id == "violetcloak" { VIOLET * 0.4 } else { INK };
                    for i in 0..9 {
                        let u = (time * 0.6 + hash(i)).fract();
                        let at = base + radial(i as f32 * 2.39996 + time * 0.9) * 0.55;
                        self.haze(at + Vec3::Y * (0.1 + 1.5 * u), 0.46, c, i, 0.7 * pulse(u) * k);
                    }
                }
                // Only the one who hides sees the shadow at their boots.
                "fade" | "shadowed" if who.own => {
                    for i in 0..7 {
                        let u = (time * 0.45 + hash(i)).fract();
                        let at = base + radial(i as f32 * 2.39996 + time * 0.7) * 0.5;
                        self.haze(at + Vec3::Y * (0.1 + 0.5 * u), 0.42, INK, i, 0.6 * pulse(u) * k);
                    }
                }
                "smokepot" => {
                    for i in 0..5 {
                        let at = base + radial(i as f32 * 2.39996 + time * 0.4) * 0.5;
                        let gray = vec3(0.22, 0.2, 0.26);
                        self.haze(at + Vec3::Y * 0.7, 0.55, gray, i, 0.4 * k);
                    }
                }
                "tonic" | "thegoodstuff" => {
                    let c = if id == "tonic" { LEAF } else { SUN };
                    self.motes(base, 0.45, 1.9, c * 0.55 * k, time * 0.8, 6);
                }
                _ => {}
            }
        }
    }
    /// A small striped thing with somewhere to be.
    pub(super) fn insect(&mut self, base: Vec3, i: usize, wide: f32, k: f32) {
        let clock = self.time * (2.2 + 1.4 * hash(i)) + i as f32 * 2.39996;
        let path = |c: f32| {
            let r = wide * (0.55 + 0.45 * (c * 0.7 + i as f32).sin());
            base + radial(c) * r + Vec3::Y * (1. + 0.5 * (c * 1.7 + i as f32).sin())
        };
        let (at, back) = (path(clock), path(clock - 0.07));
        let way = (at - back).normalize_or(Vec3::X);
        self.petal(at - way * 0.06, way, (0.13, 0.03), vec3(0.95, 0.66, 0.1), k, 1.);
        self.petal(at - way * 0.03, way, (0.05, 0.026), vec3(0.1, 0.07, 0.05), k, 1.);
        let beat = (self.time * 60. + i as f32).sin();
        self.plume(at, self.up * 0.8 + self.right * beat, (0.09, 0.03), FOAM, 0.6 * k, 0.8);
        self.gleam(back, at, 0.014, SUN, 0.35 * k);
    }
    /// The Lantern Lily. Whoever tends it has to see from across a room
    /// whether it is a bud, an open flower or ripe for picking.
    fn lantern(&mut self, who: &Bearer, stage: &str, k: f32) {
        let time = self.time;
        let sway = self.right * 0.04 * (time * 1.9).sin();
        let foot = who.base + self.right * 0.42 + Vec3::Y * who.tall * 0.55;
        let head = foot + Vec3::Y * who.tall * 0.52 + sway;
        self.strip(foot, head, 0.016 * k, 0.012 * k, vec3(0.2, 0.42, 0.15), false);
        let leaf = self.right * 0.8 + self.up * 0.4;
        self.petal(foot.lerp(head, 0.45), leaf, (0.17, 0.05), GREEN, k, 0.8);
        let (open, c, light) = match stage {
            "lily" => (0.18, vec3(0.62, 0.78, 0.42), 0.),
            "flower" => (0.62, ROSE, 0.3),
            _ => (1., vec3(1., 0.74, 0.3), 1.),
        };
        let beat = 1. + 0.12 * light * (time * 5.).sin();
        for i in 0..6 {
            let a = (i as f32 / 5. - 0.5) * 2.5 * open;
            let way = self.right * a.sin() + self.up * a.cos();
            self.petal(head, way, (0.25 * beat, 0.075), c * (0.85 + 0.2 * hash(i)), k, 0.8);
        }
        if light > 0. {
            self.flare(head + self.up * 0.1, 0.75 * light * beat, c * 0.6 * light * k);
        }
        if light == 1. {
            self.motes(head - Vec3::Y * 0.1, 0.22, 0.8, c * k, time * 0.7, 6);
        }
    }
}
