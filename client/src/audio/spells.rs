//! Every ability names one sound. A sound is a small chord of recordings,
//! each with its own strength, start and speed.
pub(super) struct Voice(pub &'static str, pub f32, pub f32, pub f32);
use Voice as V;

pub(super) fn chord(name: &str) -> Option<&'static [Voice]> {
    Some(match name {
        "dawn" => &[
            V("magic/dawn", 1.05, 0., 1.),
            V("foley/swoosh", 0.3, 0., 1.2),
        ],
        "shield" => &[
            V("magic/dawn", 0.6, 0., 0.86),
            V("foley/ring", 0.62, 0.05, 0.9),
        ],
        "verdict" => &[
            V("magic/verdict", 1.1, 0., 1.),
            V("foley/slam", 0.42, 0.13, 1.1),
        ],
        "mend" => &[
            V("magic/heal", 0.95, 0., 1.),
            V("magic/dawn", 0.26, 0.2, 1.2),
        ],
        "chain" => &[
            V("magic/oathchain", 1.1, 0., 1.),
            V("foley/chain-2", 0.5, 0.04, 1.),
        ],
        "rush" => &[
            V("foley/swoosh", 0.8, 0., 0.86),
            V("magic/verdict", 0.7, 0.12, 1.1),
        ],
        "break" => &[
            V("magic/prism", 0.92, 0., 1.16),
            V("foley/ice-2", 0.6, 0.16, 1.),
        ],
        "kiln" => &[
            V("magic/defiance", 0.8, 0., 0.82),
            V("foley/forge", 0.6, 0.12, 1.),
        ],
        "aegis" => &[
            V("magic/defiance", 0.88, 0., 1.),
            V("foley/ring", 0.32, 0.1, 0.8),
        ],
        "bell" => &[
            V("magic/toll", 1., 0., 1.),
            V("magic/toll", 0.32, 0.17, 1.34),
        ],
        "relay" => &[
            V("magic/bond", 0.9, 0., 1.),
            V("magic/sunrise", 0.45, 0.18, 1.12),
        ],
        "sunrise" => &[
            V("magic/sunrise", 1.12, 0., 1.),
            V("magic/dawn", 0.42, 0.26, 0.8),
        ],
        "thread" => &[V("magic/thread", 1.1, 0., 1.)],
        "rewind" => &[
            V("magic/afterimage", 0.72, 0., 0.9),
            V("magic/heal", 0.64, 0.2, 1.1),
        ],
        "comet" => &[
            V("magic/prism", 0.8, 0., 0.86),
            V("foley/slam", 0.56, 0.24, 1.),
        ],
        "blink" => &[V("magic/afterimage", 1.1, 0., 1.)],
        "storm" => &[
            V("magic/storm", 0.96, 0., 0.94),
            V("magic/prism", 0.36, 0.2, 0.8),
        ],
        "horizon" => &[V("magic/horizon", 1.12, 0., 1.)],
        "midnight" => &[
            V("magic/midnight", 1.12, 0., 1.),
            V("magic/toll", 0.24, 0.3, 0.7),
        ],
        "knife" => &[
            V("effects/knifeSlice", 1., 0., 1.),
            V("foley/swoosh", 0.4, 0., 1.35),
        ],
        "mask" => &[
            V("effects/knifeSlice2", 1., 0., 0.92),
            V("magic/afterimage", 0.44, 0.06, 1.3),
        ],
        "parry" => &[
            V("foley/ring", 0.88, 0., 1.),
            V("effects/metalLatch", 0.7, 0.07, 1.),
        ],
        "bottle" => &[
            V("foley/sip", 0.7, 0., 1.1),
            V("effects/impactGlass_light_000", 0.6, 0.18, 1.),
        ],
        "coin" => &[
            V("effects/handleCoins", 0.9, 0., 1.25),
            V("foley/ring", 0.4, 0.3, 1.7),
        ],
        "crows" => &[
            V("magic/feather", 0.86, 0., 0.78),
            V("foley/wraith", 0.32, 0.05, 1.5),
        ],
        "cloak" => &[
            V("effects/cloth2", 0.9, 0., 0.8),
            V("magic/midnight", 0.5, 0.05, 1.2),
        ],
        "glass" => &[
            V("effects/impactGlass_light_001", 0.95, 0., 1.),
            V("foley/ice-3", 0.6, 0.1, 1.1),
        ],
        "smoke" => &[
            V("foley/swoosh", 0.74, 0., 0.6),
            V("magic/midnight", 0.36, 0.08, 0.8),
        ],
        "hook" => &[
            V("foley/chain-1", 0.95, 0., 1.),
            V("foley/ring", 0.4, 0.16, 0.8),
        ],
        "needle" => &[V("magic/skyneedle", 1.1, 0., 1.)],
        "fork" => &[
            V("magic/fork", 1.1, 0., 1.),
            V("magic/storm", 0.24, 0.2, 1.3),
        ],
        "kite" => &[
            V("magic/feather", 0.9, 0., 1.16),
            V("magic/heal", 0.5, 0.24, 1.1),
        ],
        "wind" => &[
            V("magic/feather", 0.95, 0., 0.86),
            V("foley/swoosh", 0.46, 0.04, 0.7),
        ],
        "feather" => &[V("magic/feather", 1.1, 0., 1.)],
        "snare" => &[V("magic/snare", 1.1, 0., 1.)],
        "choir" => &[V("magic/tempest", 1.1, 0., 1.)],
        "hawk" => &[
            V("foley/gull", 0.46, 0., 0.7),
            V("magic/feather", 0.86, 0.05, 1.),
        ],
        "mine" => &[
            V("magic/skyneedle", 0.62, 0., 0.8),
            V("foley/ice-1", 0.6, 0.2, 0.9),
        ],
        "briar" => &[
            V("foley/swoosh", 0.52, 0., 1.1),
            V("magic/bond", 0.72, 0.05, 1.12),
        ],
        "lily" => &[V("magic/lily", 1.1, 0., 1.)],
        "fang" => &[V("magic/fang", 1., 0., 1.), V("foley/howl", 0.34, 0.08, 1.)],
        "harvest" => &[
            V("effects/knifeSlice", 0.8, 0., 0.74),
            V("foley/leaves-2", 0.64, 0.08, 1.),
        ],
        "roots" => &[V("magic/roots", 1.1, 0., 1.)],
        "moth" => &[
            V("magic/lily", 0.66, 0., 1.25),
            V("magic/feather", 0.42, 0.1, 1.4),
        ],
        "bloom" => &[
            V("magic/lily", 0.86, 0., 0.9),
            V("magic/heal", 0.52, 0.2, 1.),
        ],
        "bark" => &[
            V("effects/impactWood_heavy_000", 0.7, 0., 0.8),
            V("magic/bond", 0.7, 0.05, 0.86),
        ],
        "grove" => &[
            V("magic/rain", 0.6, 0., 1.),
            V("magic/lily", 0.68, 0.14, 0.8),
        ],
        "rain" => &[V("magic/rain", 1.1, 0., 1.)],
        _ => return None,
    })
}

#[cfg(test)]
mod tests {
    use crate::{assets::Assets, content::Rules};

    #[test]
    fn every_ability_can_be_heard() {
        let assets = Assets::bundled().unwrap();
        let rules = Rules::read(&assets).unwrap();
        for spell in &rules.arsenal {
            let chord = super::chord(&spell.sound);
            let chord = chord.unwrap_or_else(|| panic!("{} has no {}", spell.name, spell.sound));
            for voice in chord {
                let file = format!("audio/{}.ogg", voice.0);
                assert!(assets.get(&file).is_ok(), "{} needs {file}", spell.name);
            }
        }
    }
}
