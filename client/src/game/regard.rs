//! What the creatures think of us, as far as anybody can tell by looking:
//! who starts a fight, who is in one, and whose turn it is to be bitten.
use super::{Game, actors::Actor};
use crate::{content::Rules, net::replication::Foe};

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Regard {
    /// Minds its own business until somebody hurts it.
    Neutral,
    /// Attacks on sight, or is already at it.
    Hostile,
    /// Gave up and is walking back. Nothing can hurt it on the way.
    Evading,
}
/// How a level compares to ours, by what a victory still teaches.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Match {
    Trivial,
    Easy,
    Even,
    Hard,
    Deadly,
}
pub fn compare(own: u32, level: u32) -> Match {
    match level as i32 - own as i32 {
        ..=-5 => Match::Trivial,
        -4..=-2 => Match::Easy,
        -1..=2 => Match::Even,
        3..=4 => Match::Hard,
        _ => Match::Deadly,
    }
}
impl Foe {
    pub fn regard(&self, rules: &Rules) -> Regard {
        if self.evading {
            Regard::Evading
        } else if self.victim.is_empty() && rules.neutral.contains(&self.kind) {
            Regard::Neutral
        } else {
            Regard::Hostile
        }
    }
}
impl Game {
    pub fn regard(&self, a: &Actor, rules: &Rules) -> Regard {
        let foe = self.snapshot.foes.get(&a.id);
        foe.map_or(Regard::Hostile, |foe| foe.regard(rules))
    }
    /// Whether anything at all is after this member of the party.
    pub fn hunted(&self, id: &str) -> bool {
        let mut foes = self.snapshot.foes.values();
        foes.any(|foe| foe.hp > 0. && foe.victim == id)
    }
    /// Threat only matters while there is somebody to share it with.
    pub fn shares_threat(&self) -> bool {
        let me = self.snapshot.users.get(&self.snapshot.me.id);
        self.snapshot.party.len() > 1 || me.is_some_and(|me| !me.helpers.is_empty())
    }
    /// Who the creature is after, by name.
    pub fn quarry(&self, foe: &Foe) -> Option<String> {
        let users = &self.snapshot.users;
        if let Some(hero) = users.get(&foe.victim) {
            return Some(hero.name.clone());
        }
        // A helper carries the name of whoever called it behind a dot.
        let helper = self.actors.all.get(&foe.victim)?;
        Some(helper.name.clone())
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn a_level_is_judged_by_what_it_still_teaches() {
        for (own, level, expected) in [
            (10, 5, Match::Trivial),
            (10, 6, Match::Easy),
            (10, 8, Match::Easy),
            (10, 9, Match::Even),
            (10, 12, Match::Even),
            (10, 13, Match::Hard),
            (1, 6, Match::Deadly),
        ] {
            assert_eq!(compare(own, level), expected, "{level} for {own}");
        }
    }
}
