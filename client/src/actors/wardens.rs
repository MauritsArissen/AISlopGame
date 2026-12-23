//! How the three wardens of Tollgrave move. Each deed is a short score of
//! stances. A stance says where the weight, the head and the weapon are; the
//! arms and legs are solved from that, so hands stay on the haft and feet on
//! the floor. Whatever hangs from them follows the speed of the body.
use super::{brutes::stride_of, limb, pose::*};
use glam::{EulerRot, Mat3, Mat4, Quat, Vec3, vec3};
use std::f32::consts::{PI, TAU};

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Deed {
    #[default]
    Rest,
    /// An ordinary blow, from either side.
    Blow(bool),
    /// Somebody came in.
    Rouse,
    /// The long swing everybody has to walk away from.
    Sweep,
    Toll,
    /// Two tolls, the second right after the first.
    Answer,
    Beckon,
    Crush,
    Fling,
    Rite,
    Thump,
    Point,
    /// The bell rings itself and nobody can stop it.
    Peal,
}
impl Deed {
    /// For the gallery, which shows them one by one.
    pub fn named(name: &str) -> Option<Self> {
        Some(match name {
            "rest" => Deed::Rest,
            "blow" => Deed::Blow(false),
            "back" => Deed::Blow(true),
            "rouse" => Deed::Rouse,
            "sweep" => Deed::Sweep,
            "toll" => Deed::Toll,
            "answer" => Deed::Answer,
            "beckon" => Deed::Beckon,
            "crush" => Deed::Crush,
            "fling" => Deed::Fling,
            "rite" => Deed::Rite,
            "thump" => Deed::Thump,
            "point" => Deed::Point,
            "peal" => Deed::Peal,
            _ => return None,
        })
    }
    /// Seconds from the moment it lands until the body is at ease again.
    fn after(self) -> f32 {
        match self {
            Deed::Rest => 0.,
            Deed::Blow(_) => 0.85,
            Deed::Answer => 3.,
            Deed::Peal => 1e6,
            Deed::Sweep | Deed::Crush => 1.35,
            _ => 1.15,
        }
    }
}
/// What a warden is doing, what it did just before and how both blend.
#[derive(Clone, Copy, Debug, Default)]
pub struct Act {
    pub deed: Deed,
    pub time: f32,
    pub lands: f32,
    before: (Deed, f32),
    blend: f32,
    /// 1 once there is somebody to fight.
    pub alert: f32,
    pub wheel: f32,
    /// How far it has gone down for good.
    pub fall: f32,
}
impl Act {
    pub fn begin(&mut self, deed: Deed, lands: f32) {
        self.before = (self.deed, self.progress());
        self.blend = 0.;
        self.deed = deed;
        self.time = 0.;
        self.lands = lands.max(0.05);
    }
    /// One when it lands, two when it is over.
    fn progress(&self) -> f32 {
        if self.time < self.lands {
            self.time / self.lands
        } else {
            1. + (self.time - self.lands) / self.deed.after().max(0.01)
        }
    }
    pub fn busy(&self) -> bool {
        self.deed != Deed::Rest
    }
    pub fn free(&self) -> bool {
        !self.busy() || self.time > self.lands + self.deed.after() * 0.6
    }
    pub fn advance(&mut self, dt: f32, fighting: bool) {
        self.time += dt;
        self.blend = (self.blend + dt / 0.2).min(1.);
        self.alert += (f32::from(fighting) - self.alert) * (1. - (-dt * 3.4).exp());
        if self.busy() && self.time > self.lands + self.deed.after() {
            self.begin(Deed::Rest, 0.);
        }
        let since = (self.time - self.lands).max(0.);
        let spin = match self.deed {
            Deed::Peal => 4.6 * smooth(0., 1.8, self.time),
            Deed::Toll | Deed::Answer if self.time > self.lands => 6. * (-since * 1.7).exp(),
            Deed::Crush => 1.6,
            _ => 0.1 + 0.3 * self.alert,
        };
        self.wheel = (self.wheel + spin * dt * (1. - self.fall)).rem_euclid(TAU);
    }
    /// How hard the fire inside burns. The paint of the body follows it.
    pub fn glow(&self, t: f32) -> f32 {
        let x = self.progress();
        let gathers = smooth(0.1, 1., x) * (1. - smooth(1.1, 1.9, x));
        let extra = match self.deed {
            Deed::Rest => 0.,
            Deed::Peal => 0.8 + 0.4 * (t * 3.1).sin(),
            Deed::Blow(_) => 0.35 * gathers,
            _ => 1.05 * gathers,
        };
        (0.86 + 0.16 * self.alert + extra) * (1. - smooth(0.15, 0.95, self.fall))
    }
}
/// The three have a style of their own in joint 21, next to the brutes.
pub(super) fn style(p: &[Vec3; JOINTS]) -> Option<Kind> {
    match p[21].x.round() as i32 {
        11 => Some(Kind::Tallow),
        12 => Some(Kind::Sexton),
        13 => Some(Kind::Unrung),
        _ => None,
    }
}
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub(super) enum Kind {
    Tallow,
    Sexton,
    Unrung,
}
impl Kind {
    /// How far the head of the weapon is from the grip, and how thick it is.
    fn weapon(self) -> (f32, f32) {
        match self {
            Kind::Tallow => (1.12, 0.21),
            Kind::Sexton => (1.24, 0.02),
            Kind::Unrung => (0.98, 0.235),
        }
    }
}

/// Angles are yaw, roll and pitch. Places are metres in the sculpted body.
#[derive(Clone, Copy, Debug)]
struct Stance {
    hips: Vec3,
    turn: Vec3,
    chest: Vec3,
    head: Vec3,
    jaw: f32,
    grip: Vec3,
    held: Quat,
    /// The free hand, and how far it holds on to the weapon instead.
    free: Vec3,
    open: Quat,
    both: f32,
    slide: f32,
    feet: [Vec3; 2],
    toes: f32,
    spin: f32,
    lift: f32,
}
fn aim(dir: Vec3, up: Vec3) -> Quat {
    let z = dir.normalize();
    let x = up.cross(z).normalize();
    Quat::from_mat3(&Mat3::from_cols(x, z.cross(x), z))
}
/// The left hand: where the fingers point and what the palm looks at.
fn hand(fingers: Vec3, palm: Vec3) -> Quat {
    let y = -fingers.normalize();
    let x = -(palm - y * y.dot(palm)).normalize();
    Quat::from_mat3(&Mat3::from_cols(x, y, x.cross(y)))
}
impl Stance {
    fn mix(self, o: Self, k: f32) -> Self {
        let f = |a: f32, b: f32| lerp(a, b, k);
        let v = |a: Vec3, b: Vec3| a.lerp(b, k);
        Self {
            hips: v(self.hips, o.hips),
            turn: v(self.turn, o.turn),
            chest: v(self.chest, o.chest),
            head: v(self.head, o.head),
            jaw: f(self.jaw, o.jaw),
            grip: v(self.grip, o.grip),
            held: self.held.slerp(o.held, k),
            free: v(self.free, o.free),
            open: self.open.slerp(o.open, k),
            both: f(self.both, o.both),
            slide: f(self.slide, o.slide),
            feet: [v(self.feet[0], o.feet[0]), v(self.feet[1], o.feet[1])],
            toes: f(self.toes, o.toes),
            spin: f(self.spin, o.spin),
            lift: f(self.lift, o.lift),
        }
    }
    fn body(mut self, hips: [f32; 3], turn: [f32; 3], chest: [f32; 3], head: [f32; 3]) -> Self {
        self.hips = hips.into();
        self.turn = turn.into();
        self.chest = chest.into();
        self.head = head.into();
        self
    }
    fn arm(mut self, grip: [f32; 3], dir: [f32; 3], up: [f32; 3]) -> Self {
        self.grip = grip.into();
        self.held = aim(dir.into(), up.into());
        self
    }
    fn palm(mut self, at: [f32; 3], fingers: [f32; 3], palm: [f32; 3]) -> Self {
        self.free = at.into();
        self.open = hand(fingers.into(), palm.into());
        self
    }
    fn two(mut self, both: f32, slide: f32) -> Self {
        self.both = both;
        self.slide = slide;
        self
    }
    fn step(mut self, right: [f32; 3], left: [f32; 3]) -> Self {
        self.feet = [right.into(), left.into()];
        self
    }
    fn mouth(mut self, jaw: f32) -> Self {
        self.jaw = jaw;
        self
    }
    fn spun(mut self, by: f32) -> Self {
        self.spin = by;
        self
    }
}
/// How a stretch of the score is played.
#[derive(Clone, Copy)]
enum Ease {
    Soft,
    /// Falls into the next stance, like a blow.
    Fall,
    /// Arrives fast and settles.
    Settle,
}
use Ease::*;
type Score = Vec<(f32, Ease, Stance)>;
fn play(score: &Score, x: f32) -> Stance {
    let last = score.len() - 1;
    if x <= score[0].0 {
        return score[0].2;
    }
    for i in 1..=last {
        let (end, ease, to) = score[i];
        if x < end {
            let (start, _, from) = score[i - 1];
            let k = (x - start) / (end - start).max(1e-4);
            let k = match ease {
                Soft => k * k * (3. - 2. * k),
                Fall => k * k * (0.55 + 0.45 * k),
                Settle => 1. - (1. - k).powi(3),
            };
            return from.mix(to, k);
        }
    }
    score[last].2
}

/// Standing, breathing and walking. Every deed starts and ends here.
fn ease(kind: Kind, m: &Motion) -> Stance {
    let (t, s, a) = (m.t, m.speed, m.act.alert);
    let breath = (t * 1.5).sin();
    let sway = (t * 0.57).sin();
    let step = m.phase.sin();
    let bob = (2. * m.phase).cos();
    let still = 1. - s;
    let glance = (t * 0.71 + 0.9 * (t * 1.23).sin()).sin() * (1. - 0.7 * a) * still;
    let none = Stance {
        hips: Vec3::ZERO,
        turn: Vec3::ZERO,
        chest: Vec3::ZERO,
        head: Vec3::ZERO,
        jaw: 0.03 + 0.03 * breath,
        grip: Vec3::ZERO,
        held: Quat::IDENTITY,
        free: Vec3::ZERO,
        open: Quat::IDENTITY,
        both: 0.,
        slide: 0.5,
        feet: [Vec3::ZERO; 2],
        toes: 0.,
        spin: 0.,
        lift: 0.,
    };
    match kind {
        // Each step is a decision. The belly arrives a little later.
        Kind::Tallow => none
            .body(
                [
                    0.035 * sway * still - 0.075 * s * step,
                    0.008 * breath + 0.028 * s * bob - 0.02 * a,
                    0.02 * a,
                ],
                [-0.10 * s * step, 0.02 * sway + 0.085 * s * step, 0.05 * s],
                [
                    0.17 * s * step,
                    -0.03 * sway - 0.06 * s * step,
                    0.05 + 0.025 * breath + 0.07 * a,
                ],
                [0.32 * glance, 0.05 * sway, -0.05 - 0.02 * breath - 0.06 * a],
            )
            .arm(
                [
                    -0.89,
                    0.70 + 0.012 * breath + 0.02 * bob * s,
                    0.32 + 0.10 * s * step,
                ],
                [-0.10 + 0.12 * a, -0.13 + 0.06 * step * s, 1.],
                [0., 1., 0.1],
            )
            .palm(
                [
                    0.88,
                    0.66 + 0.012 * breath + 0.12 * a,
                    0.16 - 0.24 * s * step + 0.18 * a,
                ],
                [0.06, -1., 0.25 + 0.3 * a],
                [-1., -0.1, 0.1],
            ),
        // He goes bent, both hands on the spade.
        Kind::Sexton => {
            let body = none.body(
                [
                    0.03 * sway * still - 0.035 * s * step,
                    0.006 * breath + 0.022 * s * bob - 0.045 * a,
                    0.03 * a,
                ],
                [-0.13 * s * step, 0.03 * s * step, 0.05 + 0.07 * a],
                [
                    0.20 * s * step - 0.14 * a,
                    -0.02 * sway - 0.03 * s * step,
                    0.17 + 0.022 * breath + 0.10 * a + 0.05 * s,
                ],
                [
                    0.38 * glance + 0.12 * a,
                    0.10 * (t * 0.43).sin() * still,
                    -0.13 - 0.02 * breath - 0.14 * a,
                ],
            );
            let lean = body
                .arm(
                    [-0.23, 1.16 + 0.006 * breath, 0.62],
                    [-0.04, -1., 0.05],
                    [-0.25, 0.1, -1.],
                )
                .two(1., -0.17);
            let ready = body
                .arm(
                    [
                        -0.47,
                        0.92 + 0.012 * breath + 0.02 * s * bob,
                        0.62 + 0.05 * s * step,
                    ],
                    [-0.52, -0.46, 0.72],
                    [0.05, 1., 0.45],
                )
                .two(1., 0.46)
                .step([-0.05, 0., -0.07 * still], [0.05, 0., 0.10 * still]);
            lean.mix(ready, a.max(s))
        }
        // It does not walk so much as let itself fall forward, and stop.
        Kind::Unrung => {
            let stamp = (1. - (m.phase).cos().abs()).powi(3);
            none.body(
                [
                    0.02 * sway * still - 0.06 * s * step,
                    0.004 * breath - 0.030 * s * (1. - stamp),
                    0.02 * a,
                ],
                [-0.09 * s * step, 0.05 * s * step, 0.03 * s],
                [
                    0.13 * s * step,
                    -0.018 * sway - 0.075 * s * step,
                    0.025 + 0.012 * breath + 0.05 * a + 0.05 * s,
                ],
                [
                    0.28 * glance,
                    0.04 * (t * 0.37).sin(),
                    0.02 + 0.015 * breath + 0.05 * a,
                ],
            )
            .arm(
                [
                    -1.06,
                    0.86 + 0.01 * breath + 0.015 * s * bob,
                    0.26 + 0.14 * s * step,
                ],
                [-0.16 + 0.16 * a, -0.42 + 0.30 * a + 0.05 * s * step, 0.9],
                [0., 1., 0.35],
            )
            .palm(
                [
                    1.04,
                    0.90 + 0.01 * breath + 0.10 * a,
                    0.12 - 0.26 * s * step + 0.20 * a,
                ],
                [0.05, -1., 0.2 + 0.35 * a],
                [-1., -0.05, 0.15],
            )
        }
    }
}

fn score(kind: Kind, deed: Deed, r: Stance, t: f32) -> Score {
    let shake = (t * 47.).sin();
    let end = |s: Score| {
        let mut s = s;
        s.insert(0, (0., Soft, r));
        s.push((2., Soft, r));
        s
    };
    match (kind, deed) {
        (_, Deed::Rest) => vec![(0., Soft, r)],

        // ------------------------------------------------------- Old Tallow
        (Kind::Tallow, Deed::Blow(false)) => {
            let up = r
                .body(
                    [0., 0.03, -0.08],
                    [-0.16, 0., -0.05],
                    [-0.42, 0.06, -0.20],
                    [0.35, 0., 0.05],
                )
                .arm(
                    [-0.92, 1.92, 0.08],
                    [-0.10, 0.78, -0.62],
                    [-0.2, -0.5, -0.8],
                )
                .mouth(0.3);
            let hit = r
                .body(
                    [0., -0.12, 0.14],
                    [0.12, 0., 0.13],
                    [0.36, -0.04, 0.42],
                    [-0.25, 0., -0.22],
                )
                .arm([-0.52, 0.90, 0.92], [0.05, -0.52, 0.85], [0., 0.85, 0.5])
                .step([0., 0., 0.], [0.02, 0., 0.16])
                .mouth(0.5);
            end(vec![
                (0.55, Settle, up),
                (1., Fall, hit),
                (1.25, Settle, hit),
            ])
        }
        (Kind::Tallow, Deed::Blow(true)) => {
            let back = r
                .body(
                    [0., 0.01, -0.05],
                    [0.22, 0., 0.],
                    [0.55, 0.05, -0.05],
                    [-0.45, 0., 0.],
                )
                .palm([1.18, 1.36, -0.20], [0.55, 0.55, -0.3], [-0.2, 0.1, 1.])
                .mouth(0.25);
            let slap = r
                .body(
                    [-0.05, -0.08, 0.13],
                    [-0.22, 0., 0.06],
                    [-0.55, -0.04, 0.26],
                    [0.35, 0., -0.12],
                )
                .palm([0.05, 1.02, 0.92], [-0.75, -0.1, 0.65], [-0.75, 0., -0.7])
                .step([-0.03, 0., -0.06], [0., 0., 0.14])
                .mouth(0.45);
            end(vec![
                (0.5, Settle, back),
                (1., Fall, slap),
                (1.2, Settle, slap),
            ])
        }
        (Kind::Tallow, Deed::Rouse) => {
            let heave = r
                .body(
                    [0., -0.10, 0.04],
                    [0., 0., 0.12],
                    [0.2, 0., 0.34],
                    [-0.1, 0., 0.22],
                )
                .palm([0.55, 0.86, 0.52], [-0.75, -0.5, 0.3], [-0.6, 0.2, -0.8]);
            let roar = r
                .body(
                    [0., 0.05, -0.05],
                    [0., 0., -0.14],
                    [0., 0.02 * shake, -0.34],
                    [0., 0.02 * shake, -0.30],
                )
                .arm([-1.22, 1.62, 0.22], [-0.55, 0.62, 0.55], [-0.3, 0.6, -0.8])
                .palm([1.24, 1.60, 0.24], [0.55, 0.75, 0.35], [-0.2, 0.2, 1.])
                .step([-0.07, 0., -0.03], [0.07, 0., 0.03])
                .mouth(0.85);
            end(vec![
                (0.55, Soft, heave),
                (1., Fall, roar),
                (1.55, Soft, roar),
            ])
        }
        // A ladle out of his own belly, and then the whole hall gets some.
        (Kind::Tallow, Deed::Sweep) => {
            let dip = r
                .body(
                    [0., -0.05, -0.03],
                    [0.05, 0., 0.02],
                    [0.25, 0., 0.20],
                    [-0.1, 0., 0.30],
                )
                .arm([-0.92, 1.12, 0.92], [0.90, -0.20, -0.44], [0.1, 1., 0.])
                .palm([0.62, 1.04, 0.62], [-0.7, -0.35, 0.3], [-0.6, 0.1, -0.7]);
            let lift = dip
                .body(
                    [0., 0.02, -0.06],
                    [-0.10, 0., -0.06],
                    [-0.15, 0., -0.10],
                    [0.12, 0., -0.05],
                )
                .arm([-1.02, 1.46, 0.66], [0.62, 0.20, -0.10], [0., 1., 0.1])
                .palm([0.90, 1.05, 0.45], [0.2, -0.6, 0.6], [-0.8, -0.2, 0.2]);
            let far = r
                .body(
                    [-0.10, -0.03 + 0.004 * shake, -0.12],
                    [-0.38, 0.05, -0.05],
                    [-0.72, 0.10, -0.18],
                    [0.72, 0., 0.02],
                )
                .arm([-1.26, 1.48, -0.34], [-0.62, 0.30, -0.72], [0.1, 1., 0.25])
                .palm([0.82, 1.22, 0.62], [0.2, 0.35, 0.85], [-0.5, -0.6, 0.3])
                .step([-0.10, 0., -0.20], [0.06, 0., 0.10])
                .mouth(0.35);
            let mid = r
                .body(
                    [0., -0.12, 0.12],
                    [0.02, 0., 0.07],
                    [0.05, 0., 0.22],
                    [0., 0., -0.16],
                )
                .arm([-0.62, 1.12, 0.98], [0.10, -0.12, 1.], [0.5, 1., 0.1])
                .palm([1.12, 1.12, 0.02], [0.75, -0.2, -0.3], [-0.1, -0.7, 0.7])
                .step([-0.04, 0., 0.02], [0.08, 0., 0.05])
                .mouth(0.9);
            let through = r
                .body(
                    [0.08, -0.10, 0.10],
                    [0.42, -0.04, 0.05],
                    [0.78, -0.06, 0.16],
                    [-0.62, 0., -0.06],
                )
                .arm([0.34, 1.26, 0.98], [0.95, 0.10, 0.10], [-0.2, 0.6, 0.8])
                .palm([1.18, 1.02, -0.30], [0.7, -0.4, -0.5], [-0.2, -0.6, 0.7])
                .step([0.02, 0., 0.12], [0.08, 0., -0.04])
                .mouth(0.7);
            end(vec![
                (0.26, Soft, dip),
                (0.36, Soft, dip),
                (0.54, Soft, lift),
                (0.76, Soft, far),
                (0.86, Soft, far),
                (1., Fall, mid),
                (1.15, Settle, through),
                (1.40, Soft, through),
            ])
        }
        (Kind::Tallow, Deed::Fling) => {
            let dip = r
                .body(
                    [0., -0.05, -0.02],
                    [0., 0., 0.03],
                    [0.2, 0., 0.20],
                    [-0.1, 0., 0.25],
                )
                .arm([-0.92, 1.10, 0.92], [0.90, -0.22, -0.44], [0.1, 1., 0.]);
            let toss = r
                .body(
                    [0., 0.05, -0.03],
                    [-0.05, 0., -0.08],
                    [-0.10, 0.05, -0.30],
                    [0.05, 0., -0.38],
                )
                .arm([-0.72, 2.06, 0.42], [0.06, 0.95, 0.28], [0.1, 0.3, -1.])
                .palm([1.12, 0.98, 0.10], [0.6, -0.6, 0.2], [-0.5, -0.7, 0.3])
                .mouth(0.6);
            end(vec![
                (0.45, Soft, dip),
                (0.55, Soft, dip),
                (1., Fall, toss),
                (1.35, Settle, toss),
            ])
        }
        (Kind::Tallow, _) => {
            let low = r
                .body(
                    [0., -0.12, 0.02],
                    [0., 0., 0.10],
                    [0., 0., 0.36],
                    [0., 0., 0.30],
                )
                .palm([0.60, 0.80, 0.60], [-0.4, -0.7, 0.5], [-0.8, 0.5, 0.]);
            let raise = r
                .body(
                    [0., 0.06, -0.04],
                    [0., 0., -0.10],
                    [0., 0.015 * shake, -0.30],
                    [0., 0., -0.36],
                )
                .arm([-0.98, 1.98, 0.22], [-0.25, 0.92, 0.10], [-0.3, 0.1, -1.])
                .palm([1.02, 1.98, 0.22], [0.3, 0.92, 0.1], [-0.5, 0.1, 0.8])
                .mouth(0.7);
            end(vec![
                (0.35, Soft, low),
                (1., Soft, raise),
                (1.5, Soft, raise),
            ])
        }

        // --------------------------------------------------- Sexton Grimble
        (Kind::Sexton, Deed::Blow(false)) => {
            let up = r
                .body(
                    [0., 0.02, -0.06],
                    [-0.10, 0., -0.10],
                    [-0.22, 0., -0.24],
                    [0.15, 0., 0.02],
                )
                .arm(
                    [-0.40, 1.82, 0.24],
                    [-0.05, 0.72, -0.68],
                    [0., -0.68, -0.72],
                )
                .two(1., 0.42)
                .mouth(0.3);
            let hit = r
                .body(
                    [0., -0.20, 0.16],
                    [0.10, 0., 0.26],
                    [0.18, 0., 0.52],
                    [-0.1, 0., -0.38],
                )
                .arm([-0.24, 0.72, 0.98], [0.06, -0.55, 0.82], [0., 0.82, 0.55])
                .two(1., 0.44)
                .step([-0.04, 0., -0.16], [0.06, 0., 0.24])
                .mouth(0.45);
            end(vec![
                (0.55, Settle, up),
                (1., Fall, hit),
                (1.3, Settle, hit),
            ])
        }
        (Kind::Sexton, Deed::Blow(true)) => {
            let back = r
                .body(
                    [-0.06, -0.10, -0.06],
                    [-0.24, 0., 0.05],
                    [-0.62, 0.05, 0.16],
                    [0.6, 0., -0.12],
                )
                .arm([-0.86, 0.96, 0.10], [-0.72, -0.30, -0.42], [-0.2, 1., -0.3])
                .two(1., 0.40);
            let cut = r
                .body(
                    [0.05, -0.10, 0.12],
                    [0.30, 0., 0.10],
                    [0.62, -0.05, 0.22],
                    [-0.45, 0., -0.12],
                )
                .arm([0.10, 1.20, 0.86], [0.78, 0.18, 0.52], [-0.3, 0.9, 0.2])
                .two(1., 0.38)
                .step([-0.02, 0., 0.20], [0.06, 0., -0.08])
                .mouth(0.4);
            end(vec![
                (0.5, Settle, back),
                (1., Fall, cut),
                (1.25, Settle, cut),
            ])
        }
        (Kind::Sexton, Deed::Rouse) => {
            // He spits in his hands first. There is a proper way to do this.
            let spit = r
                .body(
                    [0., -0.02, 0.],
                    [0., 0., 0.08],
                    [0.18, 0., 0.24],
                    [-0.25, 0.08, 0.42],
                )
                .arm([-0.40, 1.04, 0.56], [-0.30, -0.90, 0.30], [0., 0.3, 1.])
                .palm([0.20, 1.36, 0.56], [-0.6, 0.3, 0.4], [-0.1, 0.9, -0.5])
                .two(0., 0.4)
                .mouth(0.25);
            let spread = r
                .body(
                    [0., 0.03, -0.05],
                    [0., 0., -0.10],
                    [0.05, 0., -0.26],
                    [0., 0.12, -0.26],
                )
                .arm([-0.98, 1.50, 0.34], [-0.38, 0.86, 0.15], [-0.4, 0.1, -0.9])
                .palm([1.02, 1.42, 0.40], [0.6, 0.45, 0.55], [-0.2, 0.75, 0.5])
                .two(0., 0.4)
                .mouth(0.7);
            end(vec![
                (0.42, Soft, spit),
                (0.58, Soft, spit),
                (1., Fall, spread),
                (1.5, Soft, spread),
            ])
        }
        // In goes the blade, up comes the floor, all the way round.
        (Kind::Sexton, Deed::Sweep) => {
            let up = r
                .body(
                    [0., 0.05, -0.05],
                    [0., 0., -0.10],
                    [0.05, 0., -0.28],
                    [0., 0., 0.10],
                )
                .arm(
                    [-0.16, 1.72, 0.52],
                    [0.02, -0.92, 0.38],
                    [-0.15, 0.35, 0.93],
                )
                .two(1., 0.40);
            let dug = r
                .body(
                    [0., -0.22, 0.10],
                    [0., 0., 0.26],
                    [0.08, 0., 0.42],
                    [-0.05, 0., -0.12],
                )
                .arm(
                    [-0.20, 0.96, 0.74],
                    [-0.04, -0.94, 0.33],
                    [-0.15, 0.35, 0.93],
                )
                .two(1., 0.38)
                .step([-0.08, 0., -0.12], [0.06, 0., 0.14]);
            let heave = r
                .body(
                    [0., -0.27, -0.02],
                    [0., 0.01 * shake, 0.12],
                    [-0.16, 0.012 * shake, 0.30],
                    [0.1, 0.02 * shake, -0.05],
                )
                .arm(
                    [-0.24, 0.84, 0.76],
                    [-0.05, -0.72, 0.68],
                    [-0.1, 0.68, 0.72],
                )
                .two(1., 0.38)
                .step([-0.12, 0., -0.14], [0.10, 0., 0.14])
                .mouth(0.3);
            let whirl = r
                .body(
                    [0., -0.12, 0.06],
                    [0.05, 0., 0.08],
                    [0.30, 0., 0.16],
                    [-0.3, 0., -0.1],
                )
                .arm([-0.36, 1.12, 0.92], [-0.24, 0.02, 0.95], [-0.4, 0.9, 0.])
                .two(1., 0.42)
                .step([-0.12, 0., 0.02], [0.12, 0., 0.04])
                .mouth(0.75);
            vec![
                (0., Soft, r),
                (0.26, Soft, up),
                (0.38, Fall, dug),
                (0.46, Settle, dug),
                (0.90, Soft, heave),
                (1., Fall, whirl.spun(0.9)),
                (1.22, Soft, whirl.spun(3.8)),
                (1.52, Settle, whirl.spun(TAU)),
                (2., Soft, r.spun(TAU)),
            ]
        }
        (Kind::Sexton, Deed::Point) => {
            let look = r
                .body(
                    [-0.02, -0.02, 0.05],
                    [-0.08, 0., 0.02],
                    [-0.32, 0., 0.10],
                    [0.30, 0.16, -0.10],
                )
                .arm([-0.72, 1.12, 0.36], [-0.06, -1., 0.08], [-0.5, 0.1, -0.8])
                .palm([0.52, 1.52, 0.82], [-0.15, 0.10, 1.], [-0.3, -1., 0.])
                .two(0., 0.2)
                .mouth(0.4);
            end(vec![(0.7, Settle, look), (1.5, Soft, look)])
        }
        (Kind::Sexton, _) => {
            // Knock, knock. Those below know the sound.
            let up = r
                .body(
                    [0., 0.05, -0.02],
                    [0., 0., -0.08],
                    [0., 0., -0.22],
                    [0., 0., 0.05],
                )
                .arm([-0.15, 1.74, 0.56], [0., -1., 0.06], [-0.2, 0.05, -1.])
                .two(1., -0.17)
                .mouth(0.2);
            let down = r
                .body(
                    [0., -0.20, 0.08],
                    [0., 0., 0.20],
                    [0., 0., 0.36],
                    [0., 0., -0.30],
                )
                .arm([-0.15, 1.20, 0.66], [0., -1., 0.06], [-0.2, 0.05, -1.])
                .two(1., -0.17)
                .step([-0.08, 0., -0.05], [0.08, 0., 0.05])
                .mouth(0.6);
            end(vec![
                (0.24, Soft, up),
                (0.40, Fall, down),
                (0.52, Settle, down),
                (0.80, Soft, up),
                (1., Fall, down),
                (1.4, Settle, down),
            ])
        }

        // ------------------------------------------------------- The Unrung
        (Kind::Unrung, Deed::Blow(false)) => {
            let up = r
                .body(
                    [0., 0.03, -0.08],
                    [-0.12, 0., -0.06],
                    [-0.30, 0.05, -0.14],
                    [0.25, 0., 0.05],
                )
                .arm(
                    [-0.98, 2.06, 0.06],
                    [-0.05, 0.80, -0.60],
                    [-0.2, -0.5, -0.8],
                )
                .mouth(0.15);
            let hit = r
                .body(
                    [0., -0.16, 0.14],
                    [0.14, 0., 0.10],
                    [0.28, -0.04, 0.26],
                    [-0.2, 0., -0.05],
                )
                .arm([-0.62, 0.86, 1.04], [0.08, -0.60, 0.80], [0., 0.8, 0.6])
                .step([0., 0., -0.05], [0.04, 0., 0.16])
                .mouth(0.35);
            end(vec![
                (0.55, Settle, up),
                (1., Fall, hit),
                (1.3, Settle, hit),
            ])
        }
        (Kind::Unrung, Deed::Blow(true)) => {
            let back = r
                .body(
                    [0., 0., -0.05],
                    [-0.18, 0., 0.],
                    [-0.46, 0., -0.02],
                    [0.4, 0., 0.05],
                )
                .palm([0.05, 1.42, 0.92], [-0.85, 0.2, 0.3], [-0.3, 0., -1.]);
            let out = r
                .body(
                    [0.04, -0.06, 0.10],
                    [0.26, 0., 0.05],
                    [0.56, -0.05, 0.12],
                    [-0.4, 0., 0.],
                )
                .palm([1.28, 1.30, 0.72], [0.62, -0.1, 0.75], [-0.75, 0., 0.6])
                .step([0., 0., 0.10], [0.05, 0., 0.04])
                .mouth(0.3);
            end(vec![
                (0.5, Settle, back),
                (1., Fall, out),
                (1.2, Settle, out),
            ])
        }
        (Kind::Unrung, Deed::Rouse) => {
            let bow = r.body(
                [0., -0.08, 0.03],
                [0., 0., 0.08],
                [0., 0., 0.22],
                [0., 0., 0.35],
            );
            let rise = r
                .body(
                    [0., 0.05, -0.05],
                    [0., 0., -0.05],
                    [0., 0.012 * shake, -0.20],
                    [0., 0., -0.30],
                )
                .arm([-1.40, 1.66, 0.34], [-0.45, 0.80, 0.30], [-0.4, 0.3, -0.9])
                .palm([1.42, 1.62, 0.34], [0.62, 0.62, 0.40], [-0.2, 0.3, 0.9])
                .step([-0.06, 0., 0.], [0.06, 0., 0.])
                .mouth(0.6);
            end(vec![(0.5, Soft, bow), (1., Soft, rise), (1.55, Soft, rise)])
        }
        (Kind::Unrung, Deed::Sweep) => {
            let hold = r
                .body(
                    [0., -0.04, 0.],
                    [-0.12, 0., 0.02],
                    [-0.28, 0., 0.05],
                    [0.25, 0., 0.04],
                )
                .arm([-0.62, 1.10, 1.02], [-0.60, -0.10, 0.72], [0.1, 1., 0.2])
                .two(1., 0.34);
            let far = r
                .body(
                    [-0.12, -0.08 + 0.004 * shake, -0.12],
                    [-0.52, 0.05, -0.03],
                    [-0.70, 0.08, -0.06],
                    [0.95, 0., 0.05],
                )
                .arm([-1.32, 1.42, -0.10], [-0.70, 0.36, -0.60], [0., 1., 0.4])
                .two(0.96, 0.34)
                .step([-0.12, 0., -0.22], [0.08, 0., 0.12])
                .mouth(0.2);
            let mid = r
                .body(
                    [0., -0.16, 0.12],
                    [0.02, 0., 0.06],
                    [0.05, 0., 0.14],
                    [0., 0., 0.],
                )
                .arm([-0.52, 1.02, 1.16], [0.05, -0.22, 0.97], [0.5, 1., 0.2])
                .two(1., 0.34)
                .step([-0.06, 0., 0.], [0.10, 0., 0.08])
                .mouth(0.5);
            let through = r
                .body(
                    [0.10, -0.10, 0.08],
                    [0.50, -0.05, 0.03],
                    [0.74, -0.08, 0.04],
                    [-0.85, 0., 0.05],
                )
                .arm([0.42, 1.30, 1.08], [0.92, 0.22, -0.05], [-0.2, 0.7, 0.7])
                .two(1., 0.32)
                .step([0., 0., 0.14], [0.10, 0., -0.05])
                .mouth(0.4);
            end(vec![
                (0.20, Soft, hold),
                (0.58, Soft, far),
                (0.82, Soft, far),
                (1., Fall, mid),
                (1.24, Settle, through),
                (1.50, Soft, through),
            ])
        }
        // It strikes itself, and the hall is the rest of the instrument.
        (Kind::Unrung, Deed::Toll | Deed::Answer) => {
            let out = r
                .body(
                    [0., 0., -0.03],
                    [-0.10, 0., -0.02],
                    [-0.34, 0.05, -0.12],
                    [0.2, 0., -0.05],
                )
                .arm([-1.30, 1.52, 0.72], [-0.62, 0.50, 0.55], [-0.2, 0.8, -0.5])
                .palm([1.30, 1.28, 0.20], [0.7, -0.35, 0.3], [-0.4, -0.5, 0.7])
                .step([-0.07, 0., -0.02], [0.07, 0., 0.02]);
            let ring = |by: f32| {
                r.body(
                    [0., -0.04, -0.06],
                    [0.04, 0.03 * by, -0.03],
                    [0.10, 0.085 * by, -0.16],
                    [0., 0.05 * by, -0.32],
                )
                .arm([-0.90, 1.25, 0.83], [0.99, -0.08, -0.10], [0.1, 1., 0.2])
                .palm([1.34, 1.40, 0.24], [0.8, 0.2, 0.3], [-0.2, -0.5, 0.8])
                .step([-0.07, 0., -0.02], [0.07, 0., 0.02])
                .mouth(0.8)
            };
            // One long shiver through the metal.
            let hum = |x: f32| (x * 60.).sin() * (-(x) * 7.).exp();
            let mut s = vec![(0.35, Soft, out), (0.80, Soft, out), (1., Fall, ring(0.))];
            if deed == Deed::Answer {
                let second = 1. + 1.4 / 3.;
                for i in 1..=6 {
                    let x = i as f32 * 0.035;
                    s.push((1. + x, Soft, ring(hum(x * 2.6))))
                }
                s.push((second - 0.18, Soft, out));
                s.push((second, Fall, ring(0.)));
                for i in 1..=6 {
                    let x = i as f32 * 0.035;
                    s.push((second + x, Soft, ring(-hum(x * 2.6))))
                }
            } else {
                for i in 1..=9 {
                    let x = i as f32 * 0.055;
                    s.push((1. + x, Soft, ring(hum(x))))
                }
            }
            end(s)
        }
        (Kind::Unrung, Deed::Beckon) => {
            let wide = r
                .body(
                    [0., 0.02, -0.08],
                    [0., 0., -0.06],
                    [0., 0.01 * shake, -0.18],
                    [0., 0., -0.06],
                )
                .arm([-1.46, 1.46, 0.30], [-0.45, 0.35, 0.80], [-0.3, 0.9, -0.3])
                .palm([1.48, 1.44, 0.34], [0.75, 0.05, 0.65], [-0.6, 0.1, 0.8])
                .step([-0.08, 0., 0.04], [0.08, 0., -0.02])
                .mouth(0.7);
            let pull = r
                .body(
                    [0., -0.08, -0.05],
                    [0., 0., 0.03],
                    [0., 0., 0.12],
                    [0., 0., 0.18],
                )
                .arm([-0.98, 1.20, 0.78], [0.10, 0.84, 0.50], [-0.5, 0.4, -0.7])
                .palm([0.52, 1.36, 0.86], [-0.65, 0.35, 0.10], [-0.3, 0., -1.])
                .step([-0.08, 0., 0.04], [0.08, 0., -0.02])
                .mouth(0.25);
            end(vec![
                (0.5, Soft, wide),
                (0.88, Soft, wide),
                (1., Fall, pull),
                (1.5, Settle, pull),
            ])
        }
        (Kind::Unrung, Deed::Crush) => {
            let high = r
                .body(
                    [0., 0.015, -0.10],
                    [0., 0., -0.08],
                    [0., 0.014 * shake, -0.24],
                    [0., 0.01 * shake, 0.10],
                )
                .arm([-0.46, 2.40, 0.34], [0.12, 0.72, -0.66], [0., -0.66, -0.72])
                .two(1., 0.32)
                .step([-0.10, 0., -0.12], [0.10, 0., 0.10])
                .mouth(0.35);
            let down = r
                .body(
                    [0., -0.36, 0.16],
                    [0., 0., 0.16],
                    [0., 0., 0.34],
                    [0., 0., -0.12],
                )
                .arm([-0.24, 0.66, 1.12], [0.10, -0.42, 0.90], [0., 0.9, 0.42])
                .two(1., 0.34)
                .step([-0.12, 0., -0.20], [0.12, 0., 0.20])
                .mouth(0.75);
            end(vec![
                (0.45, Soft, high),
                (0.90, Soft, high),
                (1., Fall, down),
                (1.5, Settle, down),
            ])
        }
        // It hangs in the air as if there were a tower round it.
        (Kind::Unrung, Deed::Peal) => {
            let beat = (t * 2.6).sin();
            let mut up = r
                .body(
                    [0., 0., 0.],
                    [0., 0., 0.],
                    [0.05 * beat, 0., -0.10],
                    [0., -0.10 * beat, -0.26],
                )
                .arm([-1.36, 1.42, 0.20], [-0.42, -0.70, 0.45], [-0.5, 0.6, 0.4])
                .palm([1.46, 1.48, 0.24], [0.85, 0.12, 0.35], [-0.1, -0.6, 0.8])
                .step(
                    [0.05, -0.10, -0.10 + 0.06 * beat],
                    [-0.05, -0.10, -0.10 + 0.06 * beat],
                )
                .mouth(0.75);
            up.lift = 0.62 + 0.05 * (t * 1.3).sin();
            up.toes = 0.55;
            up.turn.y = 0.17 * beat;
            vec![(0., Soft, r), (1., Soft, up)]
        }
        (Kind::Unrung, _) => {
            let reach = r
                .body(
                    [0.02, 0.03, -0.04],
                    [0.06, 0., -0.05],
                    [0.22, -0.05, -0.18],
                    [-0.1, 0., -0.40],
                )
                .palm([0.92, 2.42, 0.34], [0.05, 0.92, 0.25], [-0.2, 0.2, 1.])
                .mouth(0.5);
            let drop = r
                .body(
                    [0., -0.06, 0.04],
                    [-0.05, 0., 0.05],
                    [-0.18, 0., 0.14],
                    [0.1, 0., 0.02],
                )
                .palm([1.04, 1.12, 0.74], [0.1, -0.5, 0.85], [-0.2, -0.85, -0.3])
                .mouth(0.3);
            end(vec![
                (0.6, Soft, reach),
                (0.8, Soft, reach),
                (1., Fall, drop),
                (1.4, Settle, drop),
            ])
        }
    }
}
/// The last thing each of them does.
fn last(kind: Kind, r: Stance, k: f32) -> Stance {
    match kind {
        // Melts where he stands. The rest is done to his outline below.
        Kind::Tallow => {
            let sag = r
                .body(
                    [0., -0.10, 0.02],
                    [0.05, 0.06, 0.05],
                    [0.10, 0.10, 0.30],
                    [0.1, 0.25, 0.42],
                )
                .arm([-0.98, 0.44, 0.40], [-0.25, -0.16, 1.], [0., 1., 0.1])
                .palm([0.94, 0.50, 0.30], [0.1, -1., 0.3], [-1., 0., 0.])
                .mouth(0.7);
            let gone = r
                .body(
                    [0., -0.30, 0.0],
                    [0.05, 0.05, 0.04],
                    [0.08, 0.06, 0.16],
                    [0.10, 0.10, 0.08],
                )
                .arm([-1.02, 0.12, 0.42], [-0.45, -0.04, 0.9], [0., 1., 0.])
                .palm([0.98, 0.10, 0.36], [0.35, -0.9, 0.3], [-1., 0., 0.])
                .mouth(0.9);
            play(&vec![(0., Soft, r), (0.4, Soft, sag), (1., Soft, gone)], k)
        }
        // Goes down on his knees, looks at the hole, and gets in.
        Kind::Sexton => {
            let kneel = r
                .body(
                    [0., -0.46, 0.02],
                    [0., 0., 0.10],
                    [0., 0., 0.34],
                    [0., 0.1, 0.34],
                )
                .arm([-0.20, 0.98, 0.58], [0., -1., 0.05], [-0.2, 0.05, -1.])
                .two(1., -0.17)
                .step([-0.05, 0., -0.36], [0.05, 0., -0.36]);
            let sit = r
                .body(
                    [0., -0.74, -0.32],
                    [0., 0., -0.62],
                    [0., 0., 0.10],
                    [0., 0., 0.20],
                )
                .arm([-0.14, 0.62, 0.30], [0.02, -0.35, 0.94], [0., 0.94, 0.35])
                .two(1., 0.20)
                .step([-0.05, 0.02, 0.36], [0.05, 0.02, 0.36]);
            let mut lie = r
                .body(
                    [0., -0.80, -0.36],
                    [0., 0., -1.50],
                    [0., 0., -0.12],
                    [0.12, 0., 0.10],
                )
                .arm([-0.09, 0.62, -0.62], [0.01, -0.06, 1.], [0., 1., 0.06])
                .two(1., 0.20)
                .step([-0.04, 0.06, 0.52], [0.04, 0.06, 0.52]);
            lie.toes = -1.25;
            play(
                &vec![
                    (0., Soft, r),
                    (0.34, Fall, kneel),
                    (0.5, Soft, kneel),
                    (0.72, Soft, sit),
                    (1., Soft, lie),
                ],
                k,
            )
        }
        // The lip meets the floor, it rocks, and that was the last note.
        Kind::Unrung => {
            let rock = |by: f32| {
                r.body(
                    [0.02 * by, -0.875, 0.],
                    [0., 0.13 * by, 0.05 * by],
                    [0., 0., 0.],
                    [0.1, 0.2, 0.62],
                )
                .arm([-1.10, 0.30, 0.42], [-0.35, -0.10, 0.92], [0., 1., 0.1])
                .palm([1.02, 0.34, 0.34], [0.25, -0.8, 0.6], [-0.9, -0.3, 0.])
                .step([0.12, 0., -0.05], [-0.12, 0., -0.05])
            };
            let reel = r
                .body(
                    [0.05, -0.05, -0.10],
                    [0.1, 0.10, -0.08],
                    [0.2, 0.08, -0.16],
                    [0., 0.2, -0.30],
                )
                .palm([1.28, 1.30, 0.40], [0.7, 0., 0.6], [-0.4, -0.4, 0.7])
                .mouth(0.8);
            play(
                &vec![
                    (0., Soft, r),
                    (0.24, Settle, reel),
                    (0.44, Fall, rock(0.)),
                    (0.54, Settle, rock(1.)),
                    (0.66, Soft, rock(-0.6)),
                    (0.79, Soft, rock(0.3)),
                    (0.90, Soft, rock(-0.1)),
                    (1., Soft, rock(0.)),
                ],
                k,
            )
        }
    }
}
fn stance(kind: Kind, m: &Motion, back: f32) -> Stance {
    let a = &m.act;
    let mut now = *m;
    now.t -= back;
    now.phase -= back * 3. * m.speed;
    let r = ease(kind, &now);
    if a.fall > 0. {
        return last(kind, r, (a.fall - back * 0.4).max(0.));
    }
    let x = |a: &Act| {
        let mut a = *a;
        a.time = (a.time - back).max(0.);
        a.progress()
    };
    let to = play(&score(kind, a.deed, r, now.t), x(a));
    let k = smooth(0., 1., a.blend - back / 0.2);
    if a.blend >= 1. || k >= 1. {
        return to;
    }
    let mut from = play(&score(kind, a.before.0, r, now.t), a.before.1);
    // A turn all the way round ends where it began.
    from.spin -= (from.spin / TAU).round() * TAU;
    from.mix(to, k)
}

fn yrx(a: Vec3) -> Quat {
    Quat::from_euler(EulerRot::YZX, a.x, a.y, a.z)
}
/// Two bones with a hinge between them. Both keep their girth and their roll,
/// even straight overhead. The lower one gives in to half a twist of the hand.
fn bend(
    p: &[Vec3; JOINTS],
    j: usize,
    start: Vec3,
    goal: Vec3,
    pole: Vec3,
    rest_pole: Vec3,
    end: Option<Quat>,
) -> [Mat4; 2] {
    let (upper, lower) = (p[j + 1] - p[j], p[j + 2] - p[j + 1]);
    let (a, b) = (upper.length(), lower.length());
    let delta = goal - start;
    let d = delta.length().max(0.05);
    let axis = delta / d;
    let plane = (pole - axis * axis.dot(pole)).normalize_or(Vec3::Z);
    let reach = d.clamp((a - b).abs() + 0.02, a + b);
    let x = (a * a - b * b + reach * reach) / (2. * reach);
    let h = (a * a - x * x).max(0.).sqrt();
    let hinge = start + axis * x * (d / reach) + plane * h;
    let whole = (upper + lower).normalize();
    let rest_plane = (rest_pole - whole * whole.dot(rest_pole)).normalize();
    let frame = |dir: Vec3, side: Vec3| {
        let y = -dir.normalize();
        let x = (side - y * y.dot(side)).normalize();
        Mat3::from_cols(x, y, x.cross(y))
    };
    let (rest_side, side) = (whole.cross(rest_plane), axis.cross(plane));
    let set = |bind: Vec3, from: Vec3, to: Vec3, twist: f32| {
        let length = to - from;
        let dir = length.normalize();
        let turn = frame(dir, side) * frame(bind, rest_side).transpose();
        Mat4::from_translation(from)
            * Mat4::from_quat(Quat::from_axis_angle(dir, twist))
            * Mat4::from_mat3(turn)
            * limb::longer(bind.normalize(), length.length() / bind.length())
    };
    let mut fore = set(lower, hinge, goal, 0.);
    if let Some(end) = end {
        let dir = (goal - hinge).normalize();
        let flat = |v: Vec3| (v - dir * dir.dot(v)).normalize_or_zero();
        let have = flat(fore.transform_vector3(Vec3::Z));
        let want = flat(end * Vec3::Z);
        let twist = have.cross(want).dot(dir).atan2(have.dot(want));
        fore = set(lower, hinge, goal, 0.55 * twist.clamp(-1.9, 1.9));
    }
    [set(upper, start, hinge, 0.), fore]
}

pub(super) fn perform(b: &mut Pose, p: &[Vec3; JOINTS], kind: Kind, mut m: Motion) {
    if m.portrait {
        m.act = Act {
            alert: 0.6,
            ..Default::default()
        };
    }
    const LAG: f32 = 0.09;
    let mut s = stance(kind, &m, 0.);
    let was = stance(kind, &m, LAG);
    let link = |b: &Pose, parent: usize, child: usize| {
        b[parent] * Mat4::from_translation(p[child] - p[parent])
    };
    // A pendulum as long as the tower was high.
    let swing = if m.act.deed == Deed::Peal {
        s.turn.y
    } else {
        0.
    };
    s.turn.y -= swing;
    let root = tr(0., s.lift, 0.) * ry(s.spin) * tr(0., 2.9, 0.) * rz(swing) * tr(0., -2.9, 0.);
    b[0] = root * Mat4::from_rotation_translation(yrx(s.turn), p[0] + s.hips);
    b[2] = link(b, 0, 2) * Mat4::from_quat(yrx(s.chest));
    b[17] = link(b, 2, 17) * Mat4::from_quat(yrx(s.head * 0.42));
    b[1] = link(b, 17, 1) * Mat4::from_quat(yrx(s.head * 0.58));
    b[20] = link(b, 1, 20) * rx(s.jaw * 0.62);

    // The weapon leads and the arms follow it. It never sinks into the floor.
    let palm = p[22] - p[5];
    let (far, thick) = kind.weapon();
    let ahead = s.held * Vec3::Z;
    let mut grip = s.grip + s.hips * 0.7;
    grip.y += (thick - (grip.y + ahead.y * far)).max(0.);
    let turn = |q: Quat| Quat::from_mat4(&root) * q;
    let (held, at) = (turn(s.held), root.transform_point3(grip));
    let shoulder = |b: &Pose, j: usize| link(b, 2, j).w_axis.truncate();
    let length = |j: usize| (p[j + 1] - p[j]).length() + (p[j + 2] - p[j + 1]).length();
    let (right, left) = (shoulder(b, 3), shoulder(b, 6));
    let wrist = |at: Vec3| at - held * palm;
    let other = vec3(-palm.x, palm.y, palm.z);
    let second = |at: Vec3| at + held * (vec3(0., 0., -s.slide) - other);
    // Out of reach means closer to the body, for whichever hand needs it.
    let mut at = at;
    for _ in 0..3 {
        let v = wrist(at) - right;
        at -= v.normalize() * (v.length() - 0.985 * length(3)).max(0.);
        if s.both > 0.5 {
            let v = second(at) - left;
            at -= v.normalize() * (v.length() - 0.985 * length(6)).max(0.) * 0.8;
        }
    }
    let v = wrist(at) - right;
    at -= v.normalize() * (v.length() - length(3)).max(0.);
    b[22] = Mat4::from_rotation_translation(held, at);
    b[5] = Mat4::from_rotation_translation(held, wrist(at));
    let mut free = root.transform_point3(s.free + s.hips * 0.7);
    free = free.lerp(second(at), s.both);
    let v = free - left;
    free -= v.normalize() * (v.length() - length(6)).max(0.);
    let open = turn(s.open).slerp(held, s.both);
    b[8] = Mat4::from_rotation_translation(open, free);
    for (i, j, start, end) in [(0, 3, right, held), (1, 6, left, open)] {
        let side = i as f32 * 2. - 1.;
        let back = vec3(side * 0.75, -0.42, -0.62);
        let goal = b[j + 2].w_axis.truncate();
        let pole = b[2].transform_vector3(back);
        let [upper, lower] = bend(
            p,
            j,
            start,
            goal,
            pole,
            vec3(side * 0.3, 0., -1.),
            Some(end),
        );
        b[j] = upper;
        b[j + 1] = lower;
    }

    let grounded = 1. - m.act.fall;
    for i in 0..2 {
        let side = i as f32 * 2. - 1.;
        let j = 9 + 3 * i;
        let share = if kind == Kind::Tallow { 0.8 } else { 1. };
        let (z, y) = stride_of(m, m.phase + if i == 0 { 0. } else { PI }, share);
        let walk = m.speed * grounded;
        let floor = 0.5 * (m.hooves[i] + m.hooves[i + 2]);
        let raise = 0.10 * y * walk;
        let place = p[j + 2] + s.feet[i] * (1. - walk) + vec3(0., floor + raise, z * walk);
        let toe = Quat::from_rotation_x((2.6 * raise).min(0.5) + s.toes);
        let goal = root.transform_point3(place);
        b[j + 2] = Mat4::from_rotation_translation(turn(toe), goal);
        let start = link(b, 0, j).w_axis.truncate();
        let pole = root.transform_vector3(vec3(side * 0.34, 0.12, 1.));
        let [thigh, shin] = bend(p, j, start, goal, pole, vec3(side * 0.2, 0., 1.), None);
        b[j] = thigh;
        b[j + 1] = shin;
    }

    // Everything loose: it wants to hang straight down and arrives late.
    let speed = (s.chest - was.chest + s.turn - was.turn) / LAG;
    let whirl = (s.spin - was.spin) / LAG;
    let push = (s.hips - was.hips) / LAG;
    let step = (m.phase - 0.8).sin() * m.speed;
    let t = m.t;
    let drift = |i: f32| {
        let yaw = (speed.x + whirl).clamp(-9., 9.);
        vec3(
            0.05 * (t * 1.7 + i * 1.9).sin() + 0.13 * step - 0.05 * speed.z - 0.09 * push.z,
            0.,
            0.04 * (t * 1.3 + i * 2.7).cos() - 0.055 * yaw - 0.05 * speed.y + 0.05 * step,
        )
        .clamp(Vec3::splat(-1.1), Vec3::splat(1.1))
    };
    let upright = turn(Quat::IDENTITY);
    let hang = |b: &Pose, parent: usize, j: usize, loose: f32, i: f32| {
        let at = link(b, parent, j);
        let (_, own, place) = at.to_scale_rotation_translation();
        let d = drift(i);
        let sway = Quat::from_rotation_x(d.x) * Quat::from_rotation_z(d.z);
        Mat4::from_rotation_translation(own.slerp(upright, loose) * sway, place)
    };
    let fly = whirl.abs().min(9.) * 0.09;
    match kind {
        Kind::Tallow => {
            let breath = (t * 1.5).sin();
            let bounce = 0.05 * (2. * m.phase - 1.1).sin() * m.speed - 0.022 * speed.z;
            b[15] = link(b, 0, 15)
                * Mat4::from_quat(yrx(s.chest * 0.42))
                * tr(
                    -0.012 * speed.x,
                    0.006 * breath + bounce.clamp(-0.07, 0.07),
                    0.010 * breath,
                )
                * rx(0.6 * bounce.clamp(-0.12, 0.12));
            b[16] = hang(b, 0, 16, 0.6, 0.) * rx(-0.10 * m.speed);
            b[18] = hang(b, 0, 18, 0.6, 1.) * rx(0.12 * m.speed);
            b[28] = hang(b, 0, 28, 0.95, 2.);
            b[29] = hang(b, 0, 29, 0.95, 3.);
            b[24] = hang(b, 20, 24, 0.62, 4.);
            b[25] = hang(b, 24, 25, 0.35, 4.6);
            b[19] = link(b, 2, 19);
            b[23] = link(b, 1, 23);
            // Heat takes him from the top. Nothing of it goes through the floor.
            let k = smooth(0.2, 1., m.act.fall);
            if k > 0. {
                let melt = Mat4::from_scale(vec3(1. + 0.42 * k, 1. - 0.70 * k, 1. + 0.42 * k));
                for j in (0..21).chain(23..30) {
                    b[j] = melt * b[j];
                }
            }
        }
        Kind::Sexton => {
            let lying = smooth(0.5, 1., m.act.fall);
            let loose = 1. - lying;
            b[15] = hang(b, 0, 15, 0.8 * loose, 0.);
            b[16] = hang(b, 0, 16, 0.55 * loose, 1.) * rx(0.10 + 0.16 * m.speed + fly);
            b[23] = hang(b, 16, 23, 0.30 * loose, 1.7) * rx(0.12 * m.speed + 0.5 * fly);
            b[18] = hang(b, 0, 18, 0.55 * loose, 2.) * rz(-0.05 - fly);
            b[19] = hang(b, 0, 19, 0.55 * loose, 3.) * rz(0.05 + fly);
            b[24] = hang(b, 20, 24, 0.60 * loose, 4.);
            b[25] = hang(b, 24, 25, 0.40 * loose, 4.7);
            b[28] = hang(b, 0, 28, 0.95, 5.) * rz(0.06 + fly);
            b[29] = hang(b, 0, 29, 0.95, 6.) * rz(-0.06 - fly);
        }
        Kind::Unrung => {
            b[15] = link(b, 2, 15) * ry(t * 0.7) * tr(0., 0.03 * (t * 1.9).sin(), 0.);
            b[16] = link(b, 2, 16) * rz(m.act.wheel);
            b[18] = hang(b, 2, 18, 0.95, 0.);
            b[19] = hang(b, 2, 19, 0.95, 1.);
            b[23] = hang(b, 22, 23, 0.9, 2.);
            b[24] = hang(b, 2, 24, 0.8, 3.);
            b[25] = hang(b, 2, 25, 0.8, 4.);
            b[28] = hang(b, 4, 28, 0.9, 5.);
            b[29] = hang(b, 7, 29, 0.9, 6.);
        }
    }
    b[21] = b[2];
}

#[cfg(test)]
mod tests {
    use super::*;
    const DEEDS: [Deed; 14] = [
        Deed::Rest,
        Deed::Blow(false),
        Deed::Blow(true),
        Deed::Rouse,
        Deed::Sweep,
        Deed::Toll,
        Deed::Answer,
        Deed::Beckon,
        Deed::Crush,
        Deed::Fling,
        Deed::Rite,
        Deed::Thump,
        Deed::Point,
        Deed::Peal,
    ];
    #[test]
    fn wardens_keep_their_weapons_in_hand_and_their_feet_on_the_floor() {
        let r = crate::content::Rules::read(&crate::assets::Assets::bundled().unwrap()).unwrap();
        for id in ["tallow", "sexton", "unrung"] {
            let points = &r.pivots[id];
            let mut p = [Vec3::ZERO; JOINTS];
            for (a, b) in p.iter_mut().zip(points) {
                *a = Vec3::from_array(*b)
            }
            let kind = style(&p).unwrap();
            let show = |act: Act, speed: f32, t: f32, name: &str| -> Pose {
                let m = Motion {
                    t,
                    speed,
                    phase: t * 3.,
                    pace: super::super::pace(26),
                    act,
                    ..Default::default()
                };
                let b = super::super::wilds::pose(26, points, m);
                assert!(b.iter().all(|q| q.is_finite()), "{name}");
                assert!(b.iter().all(|q| q.determinant() > 0.02), "{name}");
                b
            };
            for deed in DEEDS {
                let mut act = Act::default();
                act.begin(Deed::Rouse, 0.4);
                act.advance(0.3, true);
                // The shortest clock the realm ever gives each of them. An
                // ordinary blow is over before anybody can follow the hand.
                let (lands, leap) = match deed {
                    Deed::Blow(_) => (0.3, 1.1),
                    Deed::Rouse => (0.95, 0.75),
                    Deed::Sweep => (2.1, 0.75),
                    Deed::Toll | Deed::Answer => (1.7, 0.75),
                    Deed::Beckon => (1.9, 0.75),
                    Deed::Crush => (3., 0.75),
                    _ => (1.1, 0.75),
                };
                act.begin(deed, lands);
                let mut last: Option<Pose> = None;
                for frame in 0..(lands * 110.) as usize + 20 {
                    act.advance(1. / 50., true);
                    let speed = if frame % 2 == 0 { 0. } else { 0.4 };
                    let name = format!("{id} {deed:?} {frame}");
                    let b = show(act, speed, frame as f32 / 50., &name);
                    // Both hands and the haft agree.
                    let grip = b[5].transform_point3(p[22] - p[5]);
                    let haft = b[22].w_axis.truncate();
                    assert!(grip.distance(haft) < 0.002, "{name} lost its weapon");
                    for j in [3, 6, 9, 12] {
                        let knee = b[j].transform_point3(p[j + 1] - p[j]);
                        assert!(
                            knee.distance(b[j + 1].w_axis.truncate()) < 0.002,
                            "{name} {j}"
                        );
                        let end = b[j + 1].transform_point3(p[j + 2] - p[j + 1]);
                        assert!(
                            end.distance(b[j + 2].w_axis.truncate()) < 0.003,
                            "{name} {j}"
                        );
                        let long = (b[j + 1].w_axis - b[j].w_axis).truncate().length();
                        let rest = (p[j + 1] - p[j]).length();
                        assert!(long < rest * 1.12, "{name} limb {j} is {}", long / rest);
                    }
                    if deed != Deed::Peal && act.deed == deed {
                        for j in [11, 14] {
                            let y = b[j].w_axis.y - p[j].y;
                            assert!((-0.001..0.2).contains(&y), "{name} foot {j} at {y}");
                        }
                        let (far, thick) = kind.weapon();
                        let tip = b[22].transform_point3(Vec3::Z * far).y;
                        assert!(tip > thick - 0.16, "{name} weapon at {tip}");
                    }
                    if let Some(prior) = last.filter(|_| speed == 0.) {
                        let moved = prior[22].w_axis.distance(b[22].w_axis);
                        assert!(moved < leap, "{name} weapon jumped {moved}");
                    }
                    if speed == 0. {
                        last = Some(b)
                    }
                }
            }
            for k in 0..=40 {
                let fall = k as f32 / 40.;
                let act = Act {
                    fall,
                    alert: 1.,
                    ..Default::default()
                };
                let b = show(act, 0., 2., &format!("{id} falls {k}"));
                assert!(b[1].w_axis.y > 0.1);
                if fall == 1. {
                    assert!(b[1].w_axis.y < p[1].y * 0.62, "{id} is still up");
                }
            }
        }
    }
}
