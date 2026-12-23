//! The hour, the weather and the province decide the light of a frame. The
//! realm clock drives the sun and moon, so every player shares one evening.
use super::landscape::ground::YARD;
use crate::terrain::Terrain;
use bytemuck::{Pod, Zeroable};
use glam::{Vec2, Vec3, Vec4, vec2, vec3};
use std::f32::consts::TAU;

/// One realm day. Zero is high noon.
pub const DAY: f32 = crate::game::clock::DAY as f32;

#[repr(C)]
#[derive(Clone, Copy, Pod, Zeroable, Default, Debug)]
pub struct Sky {
    pub light: Vec4,
    pub key: Vec4,
    pub fill: Vec4,
    pub bounce: Vec4,
    pub zenith: Vec4,
    pub horizon: Vec4,
    pub glow: Vec4,
    pub sun: Vec4,
    pub moon: Vec4,
    pub haze: Vec4,
    pub mist: Vec4,
    pub weather: Vec4,
    pub grade: Vec4,
    pub shadows: Vec4,
    pub lights: Vec4,
}

/// Air and water of a province. Neighbours blend around the hero.
#[derive(Clone, Copy, Debug)]
pub struct Climate {
    haze: Vec3,
    density: f32,
    mist: f32,
    cover: f32,
    beams: f32,
    aurora: f32,
    water: Vec3,
    murk: f32,
    warmth: f32,
    /// Daylight that never arrives.
    pall: f32,
}
const FAIR: Climate = Climate {
    haze: Vec3::ONE,
    density: 0.0034,
    mist: 0.0007,
    cover: 0.44,
    beams: 1.,
    aurora: 0.,
    water: vec3(0.09, 0.43, 0.49),
    murk: 0.14,
    warmth: 0.,
    pall: 0.,
};
impl Climate {
    fn of(zone: usize) -> Self {
        let mut c = FAIR;
        match zone {
            1 | 3 => {
                c.mist = 0.0014;
                c.beams = 1.45;
            }
            2 => {
                c.haze = vec3(1.08, 0.97, 0.89);
                c.density = 0.0042;
                c.warmth = 0.3;
            }
            4 => {
                c.haze = vec3(0.98, 0.86, 1.15);
                c.density = 0.0049;
                c.mist = 0.0023;
                c.cover = 0.62;
                c.beams = 1.3;
                c.warmth = -0.25;
            }
            6 | 13 => {
                c.haze = vec3(1.07, 1., 0.89);
                c.warmth = 0.35;
                c.cover = 0.36;
            }
            7 => {
                c.haze = vec3(1.03, 0.93, 0.84);
                c.density = 0.0058;
                c.mist = 0.0041;
                c.cover = 0.62;
                c.beams = 1.5;
                c.water = vec3(0.27, 0.31, 0.19);
                c.murk = 0.85;
                c.warmth = 0.2;
            }
            8 | 17 => {
                c.haze = vec3(0.97, 1., 1.05);
                c.density = 0.0043;
                c.mist = 0.0018;
                c.cover = 0.5;
                c.aurora = 1.;
                c.water = vec3(0.10, 0.37, 0.52);
                c.warmth = -0.35;
            }
            9 => {
                c.haze = vec3(1.13, 0.87, 0.72);
                c.density = 0.0064;
                c.mist = 0.0031;
                c.cover = 0.66;
                c.warmth = 0.45;
            }
            12 => {
                c.haze = vec3(0.89, 0.97, 1.13);
                c.mist = 0.0033;
                c.density = 0.0046;
                c.beams = 1.6;
                c.warmth = -0.2;
            }
            14 => {
                c.haze = vec3(1.06, 0.97, 1.02);
                c.beams = 1.25;
                c.warmth = 0.15;
            }
            15 => {
                c.haze = vec3(0.80, 1.02, 1.07);
                c.density = 0.0052;
                c.mist = 0.0043;
                c.beams = 1.8;
                c.water = vec3(0.06, 0.40, 0.43);
                c.warmth = -0.3;
            }
            16 => {
                c.haze = vec3(1.10, 1., 0.86);
                c.density = 0.0039;
                c.cover = 0.22;
                c.water = vec3(0.07, 0.53, 0.56);
                c.warmth = 0.4;
            }
            // The yard of the lych gate keeps its own weather.
            YARD => {
                c.haze = vec3(0.86, 0.98, 1.16);
                c.density = 0.0105;
                c.mist = 0.0085;
                c.cover = 0.88;
                c.beams = 1.2;
                c.warmth = -0.75;
                c.pall = 1.35;
            }
            _ => (),
        }
        c
    }
    fn mix(self, b: Self, k: f32) -> Self {
        let f = |a: f32, b: f32| a + (b - a) * k;
        Self {
            haze: self.haze.lerp(b.haze, k),
            density: f(self.density, b.density),
            mist: f(self.mist, b.mist),
            cover: f(self.cover, b.cover),
            beams: f(self.beams, b.beams),
            aurora: f(self.aurora, b.aurora),
            water: self.water.lerp(b.water, k),
            murk: f(self.murk, b.murk),
            warmth: f(self.warmth, b.warmth),
            pall: f(self.pall, b.pall),
        }
    }
    /// Weigh the districts within a short walk. Open sea keeps the air of
    /// the coast next to it.
    pub fn around(t: &Terrain, at: Vec2) -> Option<Self> {
        let mut sum: Option<(Self, f32)> = None;
        for z in -2..=2 {
            for x in -2..=2 {
                let offset = vec2(x as f32, z as f32);
                let cell = t.at(at + offset * 15.);
                if cell.floor() < -1.5 {
                    continue;
                }
                let w = (-0.33 * offset.length_squared()).exp();
                let here = Self::of(cell.zone());
                sum = Some(match sum {
                    None => (here, w),
                    Some((c, total)) => (c.mix(here, w / (total + w)), total + w),
                });
            }
        }
        sum.map(|(c, _)| c)
    }
    pub fn water(&self) -> Vec4 {
        self.water.extend(self.murk)
    }
    /// How far lamps come out by day.
    pub fn dusk(&self) -> f32 {
        self.pall.min(1.) * 0.62
    }
}

struct Hour {
    // Height of the sun. One at noon, zero as it touches the horizon.
    at: f32,
    zenith: Vec3,
    horizon: Vec3,
    glow: Vec4,
    key: Vec3,
    fill: Vec3,
    bounce: Vec3,
    exposure: f32,
}
const HOURS: [Hour; 6] = [
    Hour {
        at: -0.36,
        zenith: vec3(0.0030, 0.0085, 0.034),
        horizon: vec3(0.012, 0.036, 0.088),
        glow: Vec4::new(0.03, 0.05, 0.11, 0.25),
        key: Vec3::ZERO,
        fill: vec3(0.050, 0.081, 0.168),
        bounce: vec3(0.016, 0.022, 0.036),
        exposure: 1.95,
    },
    Hour {
        at: -0.15,
        zenith: vec3(0.012, 0.024, 0.088),
        horizon: vec3(0.105, 0.082, 0.175),
        glow: Vec4::new(0.36, 0.115, 0.135, 0.8),
        key: Vec3::ZERO,
        fill: vec3(0.122, 0.134, 0.245),
        bounce: vec3(0.030, 0.028, 0.044),
        exposure: 1.7,
    },
    Hour {
        at: 0.015,
        zenith: vec3(0.040, 0.082, 0.225),
        horizon: vec3(0.40, 0.215, 0.205),
        glow: Vec4::new(1.16, 0.37, 0.10, 0.95),
        key: vec3(2.0, 0.62, 0.17),
        fill: vec3(0.239, 0.211, 0.316),
        bounce: vec3(0.090, 0.060, 0.052),
        exposure: 1.10,
    },
    Hour {
        at: 0.17,
        zenith: vec3(0.052, 0.162, 0.430),
        horizon: vec3(0.70, 0.57, 0.42),
        glow: Vec4::new(1.22, 0.70, 0.31, 0.82),
        key: vec3(2.75, 1.42, 0.60),
        fill: vec3(0.285, 0.315, 0.425),
        bounce: vec3(0.150, 0.105, 0.070),
        exposure: 1.05,
    },
    Hour {
        at: 0.46,
        zenith: vec3(0.040, 0.190, 0.560),
        horizon: vec3(0.64, 0.75, 0.80),
        glow: Vec4::new(1.25, 1.06, 0.78, 0.42),
        key: vec3(2.26, 1.80, 1.24),
        fill: vec3(0.325, 0.390, 0.525),
        bounce: vec3(0.165, 0.142, 0.100),
        exposure: 1.,
    },
    Hour {
        at: 1.,
        zenith: vec3(0.032, 0.185, 0.590),
        horizon: vec3(0.56, 0.74, 0.86),
        glow: Vec4::new(1.10, 1.02, 0.86, 0.30),
        key: vec3(2.12, 1.86, 1.46),
        fill: vec3(0.335, 0.405, 0.550),
        bounce: vec3(0.190, 0.168, 0.124),
        exposure: 1.,
    },
];
fn ease(a: f32, b: f32, x: f32) -> f32 {
    let t = ((x - a) / (b - a)).clamp(0., 1.);
    t * t * (3. - 2. * t)
}
fn bearing(azimuth: f32, elevation: f32) -> Vec3 {
    let (s, c) = azimuth.sin_cos();
    let (y, flat) = elevation.sin_cos();
    vec3(-s * flat, y, c * flat)
}
/// Height of the sun. The day is a little longer than the night.
pub fn altitude(time: f32) -> f32 {
    ((time * TAU / DAY).cos() + 0.27) / 1.27
}
/// How far the lamps, windows and stars have come out.
pub fn darkness(time: f32) -> f32 {
    1. - ease(-0.2, 0.14, altitude(time))
}

/// What the frame knows besides the clock.
pub struct Moment<'a> {
    /// Seconds after high noon in Greenwich.
    pub time: f32,
    pub climate: &'a Climate,
    pub indoors: f32,
    pub horizon: f32,
    pub wind: f32,
}

impl Sky {
    pub fn over(m: Moment) -> Self {
        let h = altitude(m.time);
        let i = HOURS
            .iter()
            .rposition(|hour| hour.at <= h)
            .unwrap_or(0)
            .min(HOURS.len() - 2);
        let (a, b) = (&HOURS[i], &HOURS[i + 1]);
        let k = ((h - a.at) / (b.at - a.at)).clamp(0., 1.);
        let c = m.climate;
        let turn = (m.time + DAY * 0.5).rem_euclid(DAY) - DAY * 0.5;
        // The arc leans south. Noon stays below sixty degrees, which keeps
        // shadows long enough to shape a face or a wall.
        let climb = if h > 0. { h.powf(0.78) } else { h };
        let sun = bearing(turn * TAU / DAY * 0.95, climb * 0.98);
        let opposite = m.time.rem_euclid(DAY) - DAY * 0.5;
        let rise = ease(-0.02, -0.34, h);
        let moon = bearing(opposite * TAU / DAY * 0.9 + 0.35, 0.16 + 0.62 * rise);
        let day = ease(-0.015, 0.05, h);
        let moonlit = ease(-0.05, -0.27, h);
        let overcast = ease(0.45, 0.8, c.cover);
        let low_sun = vec3(sun.x, sun.y.max(0.055), sun.z).normalize();
        let (light, key) = if h > -0.03 {
            (low_sun, a.key.lerp(b.key, k) * day * (1. - 0.3 * overcast))
        } else {
            (moon, vec3(0.215, 0.325, 0.585) * moonlit)
        };
        let fill = a.fill.lerp(b.fill, k) * (1. + 0.18 * overcast);
        // Under a pall the day is the colour of slate. The night was dark
        // enough already.
        let pall = c.pall.min(1.) * (1. - ease(0.02, -0.12, h));
        let key = key.lerp(
            vec3(0.46, 0.60, 0.86) * key.max_element() * 0.42,
            0.84 * pall,
        );
        let fill = fill * (1. - 0.30 * pall);
        let slate = |c: Vec3| {
            let grey = c.dot(vec3(0.21, 0.72, 0.07));
            c.lerp(vec3(0.62, 0.80, 1.10) * grey * 0.62, 0.86 * pall)
        };
        let warm = c.warmth;
        let tint = vec3(1. + 0.045 * warm, 1. + 0.008 * warm, 1. - 0.055 * warm);
        let night = darkness(m.time);
        let exposure = a.exposure + (b.exposure - a.exposure) * k;
        // Noon and moonlight wash out pigments. A low sun and a hearth bring
        // plenty of colour of their own.
        let vivid = 0.99 + (0.15 * ease(0.06, 0.42, h) + 0.09 * night) * (1. - m.indoors);
        // Eyes adapt to a room. Daylight behind the panes stays brighter.
        let adapted = exposure + (1.42 - exposure) * m.indoors * 0.85;
        Self {
            light: light.extend(0.),
            key: (key * tint).extend((0.34 + 0.26 * c.cover) * (1. - 0.45 * night)),
            fill: fill.extend(0.),
            bounce: a.bounce.lerp(b.bounce, k).extend(0.),
            zenith: slate(a.zenith.lerp(b.zenith, k)).extend(0.),
            horizon: slate(a.horizon.lerp(b.horizon, k)).extend(c.aurora),
            glow: a.glow.lerp(b.glow, k) * (1. - 0.7 * pall),
            sun: sun.extend(ease(-0.08, 0.03, h)),
            moon: moon.extend(ease(-0.06, -0.22, h)),
            haze: c.haze.extend(c.density),
            mist: Vec4::new(
                c.mist * (1. + 0.55 * ease(0.4, 0.05, h)),
                -0.5,
                15.,
                m.horizon,
            ),
            weather: Vec4::new(
                c.cover,
                m.wind,
                c.beams * (0.30 + 0.32 * ease(0.62, 0.1, h)) * (1. - 0.75 * m.indoors),
                0.,
            ),
            grade: Vec4::new(adapted, 1.065, vivid, 0.17 + 0.07 * m.indoors),
            shadows: (vec3(0.965, 0.99, 1.06) - vec3(0.05, 0.01, -0.05) * night).extend(0.95),
            lights: (vec3(1.022, 1.003, 0.965) * tint).extend(0.11),
        }
    }
    /// Deep below the ground there is no sun, no moon and no hour. A breath of
    /// cold light keeps the stone readable; everything else is lamps, and the
    /// far end of a hall is lost in the dark.
    pub fn below(horizon: f32, air: &Gloom, floor: f32) -> Self {
        Self {
            light: MOONFALL.normalize().extend(0.),
            key: air.key.extend(0.),
            fill: air.fill.extend(air.wet),
            bounce: air.bounce.extend(air.dust),
            zenith: (air.fill * 0.09).extend(0.),
            horizon: (air.damp * 0.16).extend(0.),
            // No glow around a sun: its colour is that of the mist.
            glow: air.damp.extend(0.),
            sun: Vec4::new(0., -1., 0., 0.),
            moon: Vec4::new(0., -1., 0., 0.),
            haze: Vec4::new(1., 1., 1., 0.0165),
            mist: Vec4::new(0.0032, floor, 9., horizon),
            weather: Vec4::new(0., 0., air.mist.max(0.01), 0.),
            grade: Vec4::new(1.62, 1.12, 1.03, 0.30),
            shadows: Vec4::new(0.90, 0.97, 1.13, 1.),
            lights: Vec4::new(1.04, 1., 0.94, 0.11),
        }
    }
    /// A quiet north room with one large window, for portraits and fittings.
    pub fn studio() -> Self {
        let light = vec3(-0.57, 0.71, 0.65).normalize();
        Self {
            light: light.extend(0.),
            key: Vec4::new(2.28, 1.98, 1.60, 0.),
            fill: Vec4::new(0.42, 0.47, 0.62, 0.),
            bounce: Vec4::new(0.27, 0.205, 0.185, 0.),
            zenith: Vec4::new(0.16, 0.26, 0.52, 0.),
            horizon: Vec4::new(0.92, 0.82, 0.70, 0.),
            glow: Vec4::new(1.2, 0.95, 0.66, 0.35),
            sun: light.extend(0.),
            moon: Vec4::Y,
            haze: Vec4::new(1., 1., 1., 0.),
            mist: Vec4::new(0., 0., 15., 400.),
            weather: Vec4::ZERO,
            grade: Vec4::new(1., 1.06, 1.05, 0.),
            shadows: Vec4::new(0.98, 0.99, 1.04, 0.),
            lights: Vec4::new(1.02, 1., 0.975, 0.),
        }
    }
}

/// Where the pale light comes from that falls through a crack in a vault.
pub const MOONFALL: Vec3 = vec3(-0.28, 0.93, 0.24);
/// The air of a hall under the ground: what little light it has of its own,
/// and what hangs in it for the lamps to shine on.
#[derive(Clone, Copy)]
pub struct Gloom {
    key: Vec3,
    fill: Vec3,
    bounce: Vec3,
    damp: Vec3,
    mist: f32,
    dust: f32,
    wet: f32,
}
impl Gloom {
    fn of(hall: &str) -> Self {
        let night = Self {
            key: vec3(0.052, 0.074, 0.128),
            fill: vec3(0.017, 0.024, 0.044),
            bounce: vec3(0.010, 0.010, 0.014),
            damp: vec3(0.0110, 0.0154, 0.0264),
            mist: 0.30,
            dust: 0.013,
            wet: 0.7,
        };
        match hall {
            "nave" => Self {
                key: vec3(0.050, 0.076, 0.140),
                mist: 0.34,
                wet: 0.85,
                ..night
            },
            "chandlery" => Self {
                key: vec3(0.062, 0.056, 0.070),
                fill: vec3(0.030, 0.023, 0.026),
                bounce: vec3(0.022, 0.013, 0.007),
                damp: vec3(0.0231, 0.0154, 0.0099),
                mist: 0.10,
                dust: 0.017,
                wet: 0.35,
            },
            "foundry" => Self {
                key: vec3(0.060, 0.048, 0.062),
                fill: vec3(0.026, 0.018, 0.026),
                bounce: vec3(0.030, 0.011, 0.005),
                damp: vec3(0.0308, 0.0132, 0.0066),
                mist: 0.22,
                dust: 0.019,
                wet: 0.25,
            },
            "garth" => Self {
                key: vec3(0.050, 0.092, 0.116),
                fill: vec3(0.014, 0.029, 0.036),
                bounce: vec3(0.008, 0.013, 0.009),
                damp: vec3(0.0124, 0.0205, 0.0220),
                mist: 0.50,
                dust: 0.014,
                wet: 0.9,
            },
            "gallery" => Self {
                key: vec3(0.054, 0.068, 0.110),
                mist: 0.20,
                dust: 0.018,
                wet: 0.5,
                ..night
            },
            "silence" => Self {
                key: vec3(0.050, 0.082, 0.168),
                fill: vec3(0.015, 0.026, 0.060),
                bounce: vec3(0.008, 0.013, 0.028),
                damp: vec3(0.0100, 0.0200, 0.0420),
                mist: 0.45,
                dust: 0.012,
                wet: 1.,
            },
            _ => night,
        }
    }
    fn mix(self, o: Self, k: f32) -> Self {
        let f = |a: f32, b: f32| a + (b - a) * k;
        Self {
            key: self.key.lerp(o.key, k),
            fill: self.fill.lerp(o.fill, k),
            bounce: self.bounce.lerp(o.bounce, k),
            damp: self.damp.lerp(o.damp, k),
            mist: f(self.mist, o.mist),
            dust: f(self.dust, o.dust),
            wet: f(self.wet, o.wet),
        }
    }
}

/// Eases the air from one province to the next, and in through a doorway.
#[derive(Default)]
pub struct Weather {
    climate: Option<Climate>,
    indoors: f32,
    gloom: Option<(Gloom, f32)>,
}
impl Weather {
    /// The same for the halls below: one air runs into the next.
    pub fn descend(&mut self, t: &Terrain, at: Vec2, dt: f32) -> (Gloom, f32) {
        let hall = t.vault.hall(at).map(|h| Gloom::of(&h.id));
        let floor = t.sample(at, true);
        let next = hall.or(self.gloom.map(|g| g.0)).unwrap_or(Gloom::of(""));
        let settled = dt <= 0. || dt >= 0.15;
        let now = match self.gloom {
            Some((air, level)) if !settled && (level - floor).abs() < 3. => {
                let k = |rate: f32| 1. - (-dt * rate).exp();
                (air.mix(next, k(0.9)), level + (floor - level) * k(2.4))
            }
            _ => (next, floor),
        };
        self.gloom = Some(now);
        now
    }
    pub fn advance(&mut self, t: &Terrain, at: Vec2, room: bool, dt: f32) -> (Climate, f32) {
        let next = Climate::around(t, at).or(self.climate).unwrap_or(FAIR);
        let room = room as u8 as f32;
        // The first frame, a warp or a still picture settles at once.
        let settled = self.climate.is_none() || dt <= 0. || dt >= 0.15;
        let k = |rate: f32| if settled { 1. } else { 1. - (-dt * rate).exp() };
        let climate = self.climate.unwrap_or(next).mix(next, k(0.55));
        self.climate = Some(climate);
        self.indoors += (room - self.indoors) * k(2.6);
        (climate, self.indoors)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    const HOUR: f32 = 3600.;
    fn sky(time: f32) -> Sky {
        Sky::over(Moment {
            time,
            climate: &FAIR,
            indoors: 0.,
            horizon: 400.,
            wind: 1.,
        })
    }
    #[test]
    fn the_clock_carries_the_sun_from_east_to_west_and_hands_over_to_the_moon() {
        assert!((altitude(0.) - 1.).abs() < 1e-5);
        assert!(sky(-5. * HOUR).sun.x > 0.3 && sky(5. * HOUR).sun.x < -0.3);
        assert!(sky(0.).sun.y > 0.7 && sky(12. * HOUR).sun.y < -0.1);
        assert_eq!(darkness(0.), 0.);
        assert_eq!(darkness(12. * HOUR), 1.);
        // Lamps come out in the evening and go out again after breakfast.
        assert!(darkness(8. * HOUR) > 0.9 && darkness(6. * HOUR) < 0.1);
        assert!(darkness(16. * HOUR) > 0.9 && darkness(18. * HOUR) < 0.1);
        for i in 0..2400 {
            let s = sky(i as f32 * 36.);
            assert!((s.light.truncate().length() - 1.).abs() < 1e-4);
            assert!(s.light.y > 0.05, "Light from below at {i}");
            let next = sky((i + 1) as f32 * 36.);
            // The light may only swing from sun to moon while it is dark.
            let jump = s.light.truncate().distance(next.light.truncate());
            let glare = s
                .key
                .truncate()
                .max_element()
                .max(next.key.truncate().max_element());
            assert!(jump < 0.02 || glare < 0.02, "Shadows jump at {i}: {glare}");
            for (a, b) in [
                (s.key, next.key),
                (s.fill, next.fill),
                (s.horizon, next.horizon),
            ] {
                assert!((a - b).abs().max_element() < 0.12, "Sudden light at {i}");
            }
        }
    }
    #[test]
    fn every_night_stays_readable() {
        for i in 0..240 {
            let s = sky(i as f32 * 360.);
            let light = s.key.truncate() * s.light.y + s.fill.truncate();
            let seen = light.dot(vec3(0.21, 0.72, 0.07)) * s.grade.x;
            assert!(seen > 0.25, "Too dark at {} minutes: {seen}", i * 6);
        }
    }
}
