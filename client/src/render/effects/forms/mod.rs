//! One drawing per way of casting. An ability names its form in the shared
//! rules, so a new spell can borrow a form with another light.
mod ember;
mod shade;
mod star;
mod sun;
mod thorn;
mod wind;
use super::brush::*;
use crate::content::Ability;
use glam::Vec3;
pub(super) use ember::flutter;
pub(super) use shade::{glint, strike};
pub(super) use star::dial;
pub(super) use wind::hawk;

pub(super) struct Cast<'a> {
    pub spell: &'a Ability,
    /// Seconds since the spell left the hand.
    pub t: f32,
    pub hand: Vec3,
    /// Where the caster stood, before any leap.
    pub feet: Vec3,
    pub foot: Vec3,
    pub body: Vec3,
    /// The way a blade was going as it landed. Zero without a blade.
    pub edge: Vec3,
    pub r: f32,
    /// Share of the class resource that went into it, up to one.
    pub spent: f32,
    pub c: Vec3,
    pub heart: Vec3,
}
impl Cast<'_> {
    /// Progress of the flight, one from the moment it lands.
    pub fn flown(&self) -> f32 {
        if self.spell.flight > 0. {
            (self.t / self.spell.flight).min(1.)
        } else {
            1.
        }
    }
    /// Seconds since it landed.
    pub fn after(&self) -> f32 {
        self.t - self.spell.flight
    }
    pub fn way(&self) -> Vec3 {
        (self.body - self.hand).normalize_or_zero()
    }
    pub fn at(&self, u: f32) -> Vec3 {
        self.hand.lerp(self.body, u.clamp(0., 1.))
    }
    pub fn school(&self) -> usize {
        self.spell.c
    }
    /// A point driven straight in, not an edge drawn across.
    pub fn stabbed(&self) -> bool {
        let into = (self.foot - self.feet).normalize_or_zero();
        self.edge.dot(into) > 0.8
    }
    /// The cut as the camera sees it.
    pub fn stroke(&self, b: &Brush) -> Vec3 {
        let flat = self.edge - b.forward * self.edge.dot(b.forward);
        if flat.length_squared() > 0.12 {
            flat.normalize()
        } else {
            (b.right * 0.8 - b.up * 0.6).normalize()
        }
    }
}
pub(super) type Form = fn(&mut Brush, &Cast);
pub(super) fn find(name: &str) -> Option<Form> {
    Some(match name {
        "lance" => sun::lance,
        "mirror" => sun::mirror,
        "sunfall" => sun::sunfall,
        "bless" => sun::bless,
        "chain" => sun::chain,
        "rush" => sun::rush_in,
        "relay" => sun::relay,
        "needle" => sun::needle,
        "halo" => sun::halo,
        "wheel" => sun::wheel,
        "ward" => sun::ward,
        "toll" => sun::toll,
        "impact" => sun::impact,
        "phoenix" => sun::phoenix,
        "zenith" => sun::zenith,
        "bind" => sun::bind,
        "disc" => sun::disc,
        "standard" => sun::standard,
        "rampart" => sun::rampart,
        "javelin" => sun::javelin,
        "kiln" => sun::kiln,
        "fireball" => ember::fireball,
        "flash" => ember::flash,
        "blast" => ember::blast,
        "fan" => ember::fan,
        "moth" => ember::moth,
        "bolt" => star::bolt,
        "sigil" => star::sigil,
        "unwind" => star::unwind,
        "comet" => star::comet,
        "thread" => star::thread,
        "clock" => star::clock,
        "blink" => star::blink,
        "chorus" => star::chorus,
        "ripple" => star::ripple,
        "horizon" => star::horizon,
        "beam" => star::beam,
        "meteor" => star::meteor,
        "lash" => thorn::lash,
        "strangle" => thorn::strangle,
        "lily" => thorn::lily,
        "wolfcall" => thorn::wolfcall,
        "harvest" => thorn::harvest,
        "briarbed" => thorn::briarbed,
        "vines" => thorn::vines,
        "swarm" => thorn::swarm,
        "roots" => thorn::roots,
        "maw" => thorn::maw,
        "bouquet" => thorn::bouquet,
        "balm" => thorn::balm,
        "wrap" => shade::wrap,
        "grove" => thorn::grove,
        "petals" => thorn::petals,
        "claws" => thorn::claws,
        "howl" => thorn::howl,
        "arrow" => wind::arrow,
        "pierce" => wind::pierce,
        "crane" => wind::crane,
        "fork" => wind::fork,
        "gale" => wind::gale,
        "wing" => wind::wing,
        "tumble" => wind::tumble,
        "snare" => wind::snare,
        "compass" => wind::compass,
        "evade" => wind::evade,
        "arrowrain" => wind::arrowrain,
        "whirl" => wind::whirl,
        "gust" => wind::gust,
        "mine" => wind::mine,
        "nest" => wind::nest,
        "slash" => shade::slash,
        "backstab" => shade::backstab,
        "cross" => shade::cross,
        "vein" => shade::vein,
        "sever" => shade::sever,
        "guard" => shade::guard,
        "flurry" => shade::flurry,
        "vanish" => shade::vanish,
        "edge" => shade::edge,
        "bar" => shade::bar,
        "coin" => shade::coin,
        "clang" => shade::clang,
        "smoke" => shade::smoke,
        "vial" => shade::vial,
        "swig" => shade::swig,
        "whistle" => shade::whistle,
        _ => return None,
    })
}
