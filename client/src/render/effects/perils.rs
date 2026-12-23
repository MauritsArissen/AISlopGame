//! The dangers of the vault, drawn from the numbers the realm judges them by.
//! Red hurts, blue is the sound of the bell, green wants you to come closer.
use super::{brush::*, telegraph::ground};
use crate::{
    game::Game,
    net::replication::{Hazard, Peril},
};
use glam::{Vec2, Vec3, Vec3Swizzles, vec3};
use std::f32::consts::{PI, TAU};

const TOLL: Vec3 = vec3(0.24, 0.62, 1.);
const WAX: Vec3 = vec3(1., 0.47, 0.10);
const GATHER: Vec3 = vec3(0.30, 0.95, 0.42);

pub(super) fn draw(brush: &mut Brush, g: &Game) {
    let plan: &crate::terrain::vault::Plan = &brush.t.vault;
    let doors = [
        (vec3(plan.door.x, 0., plan.door.y - 0.33), TOLL),
        (
            vec3(plan.exit.x, 0., plan.exit.y + 0.62),
            vec3(1., 0.66, 0.30),
        ),
    ];
    for (at, c) in doors {
        if at.xz().distance(g.driver.pos) < 46. {
            brush.doorway(ground(brush.t, at.xz(), 1.9), c);
        }
    }
    let now = g.realm_seconds();
    for h in &g.snapshot.me.hazards {
        let at = g.middle(h);
        let k = h.share(now);
        match h.kind {
            Peril::Pool => brush.wax(h, now),
            Peril::Ring => brush.toll(h, now),
            Peril::Arms => brush.arms(h, now),
            Peril::Roll => brush.rolling(h, now),
            Peril::Blast => brush.blast(h, at, k, h.left(now)),
            Peril::Share => {
                brush.pad(at, h.radius, GATHER, k);
                brush.chevrons(at, h.radius, GATHER, true);
            }
            Peril::Spread => {
                brush.pad(at, h.radius, BLUSH, k);
                brush.chevrons(at, h.radius, BLUSH, false);
            }
            Peril::Mound => {
                let own = &g.snapshot.me.id;
                let ids = std::iter::once(own).chain(g.snapshot.users.keys());
                let held = ids
                    .filter_map(|id| g.standing(id))
                    .any(|p| p.distance(at) < h.radius);
                brush.mound(h, at, k, if held { GATHER } else { SUN });
            }
            Peril::Tether => {
                if let (Some(a), Some(b)) = (g.standing(&h.target), g.standing(&h.other)) {
                    brush.discord(a, b, h.far(), h.id as usize)
                }
            }
        }
    }
}

impl Brush<'_> {
    /// The air in the arch turns slowly, and whatever drifts by is drawn in.
    fn doorway(&mut self, at: Vec3, c: Vec3) {
        for i in 0..9 {
            let u = (i as f32 / 9. + self.time * 0.045).fract();
            let r = 1. - u;
            let turn = self.time * (0.5 + 0.9 * u) + i as f32 * 2.4;
            let light = c.lerp(FOAM, 0.5 * u) * (u * PI).sin() * 0.85;
            let (x, y) = (Vec3::X * 1.34 * r, Vec3::Y * 1.72 * r);
            self.slash(at, x, y, 0.42, light, turn, 3.6);
        }
        for i in 0..14 {
            let u = (hash(i * 3) + self.time * (0.10 + 0.08 * hash(i))).fract();
            let a = TAU * hash(i * 7 + 1) + u * 4.;
            let r = 1. - u;
            let d = vec3(a.cos() * 1.3 * r, a.sin() * 1.7 * r, 0.05);
            self.flare(at + d, 0.05 + 0.06 * u, c.lerp(FOAM, 0.4) * (u * PI).sin());
        }
        self.flare(at, 1.5, c * (0.16 + 0.03 * (self.time * 1.3).sin()));
    }
    /// A flat, faint disc that follows the floor.
    fn disc(&mut self, at: Vec2, r: f32, c: Vec3, opaque: bool) {
        let rings = (r / 1.6).ceil().max(1.) as usize;
        let tex = if opaque { -21. } else { -22. };
        for i in 0..rings {
            let (lo, hi) = (
                r * i as f32 / rings as f32,
                r * (i + 1) as f32 / rings as f32,
            );
            let mut last = [Vec3::ZERO; 2];
            for j in 0..=30 {
                let d = Vec2::from_angle(TAU * j as f32 / 30.);
                let p = ground(self.t, at + d * lo, 0.045);
                let q = ground(self.t, at + d * hi, 0.045);
                if j > 0 {
                    self.solid.quad([last[0], last[1], q, p], c.to_array(), tex);
                }
                last = [p, q];
            }
        }
    }
    fn pad(&mut self, at: Vec2, r: f32, c: Vec3, k: f32) {
        let origin = ground(self.t, at, 0.);
        self.disc(at, r, c * 0.55, false);
        self.ring(origin, r, 0.15, c, 1.);
        self.ring(origin, r * (1. - k), 0.08, c, 1.);
        self.ring(origin, r - 0.24, 0.07, c.lerp(FOAM, 0.5), 1. - k);
    }
    /// Arrows on the floor, towards the middle or away from it.
    fn chevrons(&mut self, at: Vec2, r: f32, c: Vec3, inwards: bool) {
        let step = (self.time * 1.1).fract();
        for i in 0..8 {
            let d = Vec2::from_angle(TAU * i as f32 / 8. + 0.2);
            let side = d.perp() * 0.42;
            for j in 0..2 {
                let u = (step + j as f32) * 0.5;
                let along = r * if inwards {
                    1. - 0.8 * u
                } else {
                    0.25 + 0.8 * u
                };
                let tip = if inwards { -d } else { d } * 0.36;
                let light = c * (u * PI).sin().max(0.12);
                for s in [-1., 1.] {
                    self.stripe(at + d * along + side * s, tip - side * s, 0.05, light);
                }
            }
        }
    }
    // Hot wax spreads, bubbles and sets.
    fn wax(&mut self, h: &Hazard, now: f64) {
        let grown = rush((h.age(now) + 0.7) * 1.6) * (h.left(now) * 0.9).min(1.);
        let r = h.radius * grown;
        if r < 0.1 {
            return;
        }
        let seed = h.id as usize;
        for i in 0..4 {
            let d = Vec2::from_angle(i as f32 * 2.4 + seed as f32) * r * 0.24;
            let tone = vec3(0.72, 0.30, 0.05) * (0.8 + 0.12 * i as f32);
            self.disc(h.at() + d, r * (0.66 + 0.1 * hash(seed + i)), tone, true);
        }
        let origin = ground(self.t, h.at(), 0.);
        self.ring(origin, r, 0.1, WAX, 1.);
        for i in 0..11 {
            let u = (self.time * (0.5 + 0.4 * hash(seed + i)) + hash(seed * 3 + i)).fract();
            let turn = (self.time * 0.5 + i as f32 * 0.37).floor() as usize;
            let d = Vec2::from_angle(TAU * hash(seed + i * 7 + turn)) * r * 0.85;
            let at = ground(self.t, h.at() + d * hash(seed + i * 5 + turn).sqrt(), 0.06);
            let size = 0.17 * (u * PI).sin();
            self.gem(at, Vec3::Y, size, size * 0.8, vec3(1., 0.72, 0.30));
            self.flare(at + Vec3::Y * u * 0.7, 0.26 * (1. - u), WAX * 0.5);
        }
    }
    // One toll: a wall of sound, knee high, that runs to the end of the hall.
    fn toll(&mut self, h: &Hazard, now: f64) {
        let age = h.age(now);
        let origin = ground(self.t, h.at(), 0.);
        if age < 0. {
            let u = (self.time * 2.2).fract();
            self.ring(origin, 0.8 + 1.6 * u, 0.12 * (1. - u), TOLL, 1.);
            self.seal(origin + Vec3::Y * 0.06, 2.4, 0, TOLL * 0.7, self.time);
            return;
        }
        let r = age * h.speed;
        let last = (h.left(now) * 2.).min(1.);
        self.shock(origin + Vec3::Y * 0.07, r + h.radius, TOLL * 0.8 * last);
        for (off, w) in [(0., 0.3), (-0.55, 0.1), (-1.25, 0.06)] {
            if r + off > 0.2 {
                self.ring(origin, r + off, w * last, TOLL, 1.);
            }
        }
        let n = (r * 5.).clamp(24., 96.) as usize;
        let time = self.time;
        let high = |i: usize| 0.62 + 0.16 * (i as f32 * 1.7 + time * 19.).sin();
        for i in 0..n {
            let a = TAU * i as f32 / n as f32;
            let b = TAU * (i + 1) as f32 / n as f32;
            let p = ground(self.t, h.at() + Vec2::from_angle(a) * r, 0.05);
            let q = ground(self.t, h.at() + Vec2::from_angle(b) * r, 0.05);
            let (u, v) = (Vec3::Y * high(i), Vec3::Y * high((i + 1) % n));
            let c = TOLL * 0.36 * last;
            self.light
                .quad([p, q, q + v * 0.5, p + u * 0.5], c.to_array(), -7.);
            self.light
                .quad([p, q, q + v, p + u], (c * 0.6).to_array(), -7.);
            self.strip(p + u, q + v, 0.022, 0.022, FOAM.lerp(TOLL, 0.4), true);
        }
    }
    // The Long Peal: beams that turn about the bell like the hands of a clock.
    fn arms(&mut self, h: &Hazard, now: f64) {
        let age = h.age(now);
        let from = h.at();
        for i in 0..h.arms {
            let d = h.arm(i, now);
            let ahead = d.perp() * -h.spin.signum();
            let side = d.perp() * h.radius;
            if age < 0. {
                // The hands stand still for a breath before they turn.
                let k = (1. + age / 1.9).clamp(0., 1.);
                for s in [-1., 1.] {
                    self.stripe(from + side * s, d * h.far(), 0.05, TOLL);
                }
                self.stripe(from, d * h.far() * k, 0.16 * k, TOLL);
                self.leads(from, d, ahead, h, 0.5 + 0.5 * k);
                continue;
            }
            let steps = (h.far() / 1.05).ceil() as usize;
            let point = |j: usize, off: Vec2| {
                let along = h.far() * j as f32 / steps as f32;
                ground(self.t, from + d * along + off, 0.05)
            };
            for j in 0..steps {
                let beat = (j as f32 * 0.9 - self.time * 13.).sin();
                let quad = [
                    point(j, -side),
                    point(j, side),
                    point(j + 1, side),
                    point(j + 1, -side),
                ];
                self.solid.quad(quad, TOLL.to_array(), -22.);
                self.light
                    .quad(quad, (TOLL * (0.34 + 0.12 * beat)).to_array(), -7.);
                let (p, q) = (point(j, Vec2::ZERO), point(j + 1, Vec2::ZERO));
                let next = ((j + 1) as f32 * 0.9 - self.time * 13.).sin();
                let (u, w) = (Vec3::Y * (1.2 + 0.3 * beat), Vec3::Y * (1.2 + 0.3 * next));
                for part in [0.35, 0.7, 1.] {
                    let c = TOLL * (0.17 + 0.05 * beat);
                    let wall = [p, q, q + w * part, p + u * part];
                    self.light.quad(wall, c.to_array(), -7.);
                }
            }
            for s in [-1., 1.] {
                self.stripe(from + side * s, d * h.far(), 0.06, TOLL.lerp(FOAM, 0.35));
            }
            let end = ground(self.t, from + d * h.far(), 1.);
            self.bolt(
                ground(self.t, from, 1.),
                end,
                0.7,
                TOLL,
                0.8,
                h.id as usize + i,
            );
            self.leads(from, d, ahead, h, 0.8);
        }
    }
    // Small arrows on the side a beam is about to reach.
    fn leads(&mut self, from: Vec2, d: Vec2, ahead: Vec2, h: &Hazard, k: f32) {
        let u = (self.time * 1.7).fract();
        for j in 1..(h.far() / 3.2) as usize {
            let at = from + d * (j as f32 * 3.2) + ahead * (h.radius + 0.3 + 0.9 * u);
            for s in [-1., 1.] {
                let arm = d * 0.4 * s;
                self.stripe(at + arm, ahead * 0.36 - arm, 0.045, TOLL * k * (1. - u));
            }
        }
    }
    // Only the next stretch of its path: rows leave gaps to run through.
    fn rolling(&mut self, h: &Hazard, now: f64) {
        let age = h.age(now);
        let front = h.front(now);
        let rest = (h.left(now) * h.speed).min(h.speed * (h.until - h.from) as f32);
        let shown = if age < 0. { rest } else { rest.min(10.) };
        if shown > 0.4 {
            let c = vec3(1., 0.30, 0.10);
            let side = h.way().perp() * h.radius;
            let n = (shown / 1.4).ceil() as usize;
            for i in 0..n {
                let (a, b) = (
                    i as f32 / n as f32 * shown,
                    (i + 1) as f32 / n as f32 * shown,
                );
                let p =
                    |along: f32, s: f32| ground(self.t, front + h.way() * along + side * s, 0.05);
                let quad = [p(a, -1.), p(a, 1.), p(b, 1.), p(b, -1.)];
                self.solid.quad(quad, c.to_array(), -22.);
            }
            for s in [-1., 1.] {
                self.stripe(front + side * s, h.way() * shown, 0.05, c);
            }
        }
        if age > 0. && h.left(now) > 0. {
            let foot = ground(self.t, front, 0.05);
            let seed = h.id as usize;
            for i in 0..4 {
                let u = (self.time * 1.9 + i as f32 * 0.25).fract();
                let back = h.way() * -(0.6 + 2.2 * u);
                let at = foot + vec3(back.x, 0.2 + 0.5 * u, back.y);
                let tone = vec3(0.30, 0.29, 0.33);
                self.haze(at, 0.5 + 0.7 * u, tone, seed + i, 0.5 * (1. - u));
            }
        }
    }
    fn blast(&mut self, h: &Hazard, at: Vec2, k: f32, left: f32) {
        self.circle_warning(at, 0., h.radius, vec3(1., 0.45, 0.25), k);
        if h.title == "Hot drip" {
            // It lets go of the ceiling and lands as the ring closes.
            let floor = ground(self.t, at, 0.1);
            let top = self.t.vault.ceiling(at).unwrap_or(floor.y + 7.);
            let fall = (1. - left / 0.7).clamp(0., 1.);
            let y = top + (floor.y - top) * fall * fall;
            let drop = vec3(at.x, y, at.y);
            let size = 0.24 + 0.1 * k;
            self.strip(
                drop,
                drop + Vec3::Y * (0.6 + 2. * fall),
                size,
                0.02,
                WAX,
                false,
            );
            self.gem(drop, -Vec3::Y, size * 2., size, vec3(1., 0.72, 0.30));
            self.flare(drop, 0.9, WAX * 0.6);
        }
    }
    // Someone knocks from below. The arrow asks for a pair of boots.
    fn mound(&mut self, h: &Hazard, at: Vec2, k: f32, c: Vec3) {
        self.pad(at, h.radius, c, k);
        let foot = ground(self.t, at, 0.);
        let knock = (self.time * (2.4 + 5. * k)).sin().max(0.) * (0.3 + 0.7 * k);
        self.kick(foot, 0.8 + knock * 0.7, 0.4, 5);
        let up = foot + Vec3::Y * (1.7 + 0.2 * (self.time * 4.).sin());
        self.gem(up, -Vec3::Y, 0.62, 0.24, c);
        self.flare(up, 0.7, c * 0.6);
    }
    // Two heroes hum different notes. The string between them has to snap.
    fn discord(&mut self, a: Vec2, b: Vec2, reach: f32, seed: usize) {
        let far = (a.distance(b) / reach.max(0.1)).clamp(0., 1.);
        let c = vec3(1., 0.12, 0.42).lerp(vec3(1., 0.85, 0.5), far * far);
        let (p, q) = (ground(self.t, a, 1.15), ground(self.t, b, 1.15));
        let beat = 0.75 + 0.25 * (self.time * 21.).sin();
        self.bolt(p, q, 0.55, c, beat, seed);
        self.bolt(p, q, 0.3, FOAM, beat * 0.7, seed + 3);
        for end in [p, q] {
            self.flare(end, 0.8, c * 0.6);
            let foot = ground(self.t, end.xz(), 0.);
            self.ring(foot, 0.9 + 0.12 * beat, 0.09, c, far);
        }
    }
    /// Nothing gets through to the bell while it rings itself.
    pub(super) fn untouchable(&mut self, at: Vec3, high: f32, seed: usize) {
        let middle = at + Vec3::Y * high * 0.5;
        self.shell(middle, high * 0.62, high * 0.66, TOLL, 0.85, seed);
        for i in 0..3 {
            let u = (self.time * 0.7 + i as f32 / 3.).fract();
            let c = TOLL * (1. - u);
            self.ring(at, high * (0.4 + 0.7 * u), 0.1, c, 1.);
        }
    }
}
