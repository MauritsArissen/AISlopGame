//! Tells a warden of the vault what to act out. The realm says what is being
//! cast and what lies on the floor. Each of those has a move that goes with it.
use super::actors::Actor;
use crate::{actors::wardens::Deed, net::replication::Snapshot};

#[derive(Default)]
pub(super) struct Cues {
    /// The cast it is busy with, and how much of it was left when last seen.
    title: String,
    left: f32,
    /// The youngest danger it has already answered.
    seen: u32,
    helpers: usize,
    angry: bool,
    met: bool,
}
pub const WARDENS: [&str; 3] = ["tallow", "sexton", "unrung"];

fn cast(title: &str) -> Option<Deed> {
    Some(match title {
        "Boiling over" | "Turn the soil" | "Clapper swing" => Deed::Sweep,
        "Toll" => Deed::Toll,
        "Toll and answer" => Deed::Answer,
        "Come closer" => Deed::Beckon,
        _ => return None,
    })
}
/// What it does to put this on the floor, and in how many seconds. A danger
/// that ends with the blow itself takes as long as its own clock.
fn hazard(title: &str, left: f32) -> Option<(Deed, f32)> {
    Some(match title {
        "Hot drip" => (Deed::Fling, 0.95),
        "Shared grave" | "Open grave" => (Deed::Point, 0.7),
        "Your own plot" | "Hold it down" => (Deed::Thump, 1.1),
        "Falling bell" | "Discord" => (Deed::Point, 1.),
        "The bell closes" | "The bell comes down" => (Deed::Crush, left),
        _ => return None,
    })
}

/// Whether this is one of the three. If so, it now knows what to do.
pub(super) fn follow(a: &mut Actor, s: &Snapshot, dt: f32) -> bool {
    let warden = |kind: &str| WARDENS.contains(&kind);
    if !a.look.as_ref().is_some_and(|l| warden(&l.kind)) {
        return false;
    }
    let (act, cues) = (&mut a.motion.act, &mut a.cues);
    act.fall = a.fall;
    act.advance(dt, a.motion.fighting);
    let blow = std::mem::take(&mut a.motion.cast) > 0.;
    a.motion.windup = 0.;
    let Some(foe) = s.foes.get(&a.id).filter(|f| f.hp > 0.) else {
        cues.title.clear();
        return true;
    };

    // Whatever was there when we walked in needs no announcement.
    let newest = s.me.hazards.iter().map(|h| h.id).max().unwrap_or(0);
    let helpers = s.foes.values().filter(|f| f.kind == "votive" && f.hp > 0.);
    let helpers = helpers.count();
    if !cues.met {
        cues.met = true;
        cues.seen = newest;
        cues.helpers = helpers;
        cues.angry = a.motion.fighting;
    }
    let mut next = None;
    match &foe.cast {
        Some(c) if c.title != cues.title || c.left > cues.left + 0.3 => {
            cues.title.clone_from(&c.title);
            next = cast(&c.title).map(|deed| (deed, c.duration, c.duration - c.left));
        }
        None if !cues.title.is_empty() => {
            cues.title.clear();
            // Broken off, or it came to nothing.
            if act.busy() && act.time < act.lands * 0.8 && cues.left > 0.5 {
                next = Some((Deed::Rest, 0., 0.));
            }
        }
        _ => {}
    }
    cues.left = foe.cast.as_ref().map_or(0., |c| c.left);
    if next.is_none() && newest > cues.seen {
        let fresh = s.me.hazards.iter().filter(|h| h.id > cues.seen);
        next = fresh
            .filter_map(|h| hazard(&h.title, h.left(s.seconds)))
            .find(|(deed, _)| {
                // The last blow of the peal is part of the peal.
                (*deed == Deed::Crush || act.free() && !foe.immune) && foe.cast.is_none()
            })
            .map(|(deed, lands)| (deed, lands, 0.));
    }
    cues.seen = cues.seen.max(newest);
    if next.is_none() && helpers > cues.helpers && act.free() {
        next = Some((Deed::Rite, 1.1, 0.));
    }
    cues.helpers = helpers;
    if next.is_none() {
        let engaged = a.motion.fighting && !cues.angry;
        next = match act.deed {
            Deed::Peal if !foe.immune => Some((Deed::Rest, 0., 0.)),
            Deed::Peal | Deed::Crush => None,
            _ if foe.immune => Some((Deed::Peal, 1.6, 0.)),
            _ if engaged && act.free() => Some((Deed::Rouse, 0.95, 0.)),
            _ if blow && act.free() => {
                cues.left = 0.;
                a.swings = a.swings.wrapping_add(1);
                Some((Deed::Blow(a.swings.is_multiple_of(2)), 0.3, 0.))
            }
            _ => None,
        };
    }
    cues.angry = a.motion.fighting;
    if let Some((deed, lands, since)) = next {
        act.begin(deed, lands);
        act.time = since.clamp(0., lands);
    }
    true
}

#[cfg(test)]
mod tests {
    use super::*;
    /// Every title the wardens use on the realm has a move of its own.
    #[test]
    fn nothing_a_warden_does_goes_without_a_move() {
        let realm = include_str!("../../../server/simulation/wardens.mjs");
        let named = |key: &str| -> Vec<String> {
            let parts = realm.split(key).skip(1);
            let word = parts.filter_map(|p| p.split('\'').next());
            word.map(String::from).collect()
        };
        let titles = named("title:'");
        assert!(titles.len() > 8);
        // The peal is one long deed. Its parts need no gesture.
        let quiet = ["Burning down", "The Long Peal", "Rolling bells", "Toll"];
        for title in titles {
            let known = hazard(&title, 2.).is_some() || quiet.contains(&title.as_str());
            assert!(known, "Nobody acts out {title}");
        }
        for title in named("strike(a,p,'") {
            assert_eq!(cast(&title), Some(Deed::Sweep), "{title}");
        }
        for title in ["Toll", "Toll and answer", "Come closer"] {
            assert!(realm.contains(title) && cast(title).is_some());
        }
    }
}
