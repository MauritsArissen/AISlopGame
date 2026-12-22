//! Exercise the native poses used by the GPU. An opt-in file lets
//! tools/art/check-motion.mjs analyse the same poses in Blender.
use super::{
    Look,
    pose::{Motion, Pose, palm_center},
    trades::{Activity, Trade},
};
use crate::{assets::Assets, content::Rules};
use std::collections::BTreeMap;
use std::f32::consts::TAU;

use Trade::*;
const TRADES: [(&str, Trade); 12] = [
    ("fish", Fishing),
    ("mine", Mining),
    ("herb", Herbalism),
    ("wood", Woodcutting),
    ("dig", Excavation),
    ("forge", Smithing),
    ("brew", Alchemy),
    ("cook", Cooking),
    ("carve", Woodworking),
    ("sew", Tailoring),
    ("tan", Leatherworking),
    ("cut", Jewelcrafting),
];

#[test]
fn animated_bones_stay_finite() {
    let rules = Rules::read(&Assets::bundled().unwrap()).unwrap();
    let mut actors: BTreeMap<_, _> = rules
        .pivots
        .keys()
        .map(|k| (k.clone(), Look::creature(k)))
        .collect();
    actors.insert("horse".into(), Look::creature("horse"));
    for i in 0..8 {
        let mut a = Look::hero(i % 4, i / 4);
        actors.insert(format!("hero{i}"), a.clone());
        a.gear.insert("weapon".into(), format!("starter{}", i % 4));
        actors.insert(format!("armed{i}"), a.clone());
        actors.insert(format!("work{i}"), a);
    }
    let mut map = BTreeMap::new();
    let path = std::env::var_os("EVERCHIME_RIG_CAPTURE");
    for (id, look) in actors {
        let mut frames = BTreeMap::new();
        let hero = look.kind.is_empty();
        let horse = id == "horse";
        for i in 0..16 {
            let time = i as f32 / 16.;
            let mut add = |clip: &str, m: Motion| {
                let pose: Pose = look.animate(&rules, m);
                for (j, b) in pose.iter().enumerate() {
                    assert!(b.is_finite(), "{id} {clip} {i} joint {j}");
                    // The released arrow shrinks to zero once it leaves
                    // the bow. Its separate world projectile takes over.
                    if !(hero && look.class == 3 && j == 21) {
                        assert!(b.determinant().abs() > 0.0001, "{id} {clip} {i} joint {j}");
                    }
                }
                if id.starts_with("armed") && !m.mounted {
                    let grip = pose[5].transform_point3(palm_center(0));
                    assert!(grip.distance(pose[20].w_axis.truncate()) < 0.0001);
                    let axis = pose[5].z_axis.truncate().normalize();
                    let handle = pose[20].y_axis.truncate().normalize();
                    assert!(
                        axis.distance(handle) < 0.0001,
                        "{id} {clip} fingers follow the shaft"
                    );
                }
                if path.is_some() {
                    // Capture the same physical size used for the mounted
                    // actor so Blender can also test the two surfaces together.
                    let world = if horse {
                        super::pose::scale(super::animal::HORSE_SCALE)
                    } else {
                        glam::Mat4::IDENTITY
                    };
                    frames.insert(
                        format!("{clip}{i:02}"),
                        pose.map(|m| (world * m).to_cols_array()),
                    );
                }
            };
            let rest = Motion {
                t: 8. * time,
                phase: TAU * time,
                pace: rules
                    .beasts
                    .get(&id)
                    .map_or(1.934, |b| super::wilds::pace(b.1)),
                ..Default::default()
            };
            if id.starts_with("work") {
                for (clip, kind) in TRADES {
                    let job = Activity {
                        kind,
                        node: glam::Vec2::ZERO,
                        elapsed: time * 3.,
                        duration: 3.,
                    };
                    add(
                        clip,
                        Motion {
                            work: Some(job),
                            ..rest
                        },
                    );
                }
                continue;
            }
            if i == 0 {
                add("rest", rest);
            }
            let run = Motion { speed: 1., ..rest };
            add("run", run);
            add("walk", Motion { slow: 1., ..run });
            if !horse {
                add(
                    "cast",
                    Motion {
                        cast: 1. - time,
                        fighting: true,
                        ..rest
                    },
                );
                if !hero {
                    add(
                        "ready",
                        Motion {
                            windup: time,
                            fighting: true,
                            ..rest
                        },
                    );
                }
            }
            if hero || horse {
                add(
                    "jump",
                    Motion {
                        jump: time * 0.75,
                        ..run
                    },
                );
                if hero {
                    add(
                        "trot",
                        Motion {
                            mounted: true,
                            slow: 1.,
                            ..run
                        },
                    );
                    add(
                        "fence",
                        Motion {
                            mounted: true,
                            jump: time * 0.75,
                            ..run
                        },
                    );
                    add(
                        "ride",
                        Motion {
                            mounted: true,
                            ..run
                        },
                    );
                }
            }
        }
        map.insert(id, frames);
    }
    if let Some(file) = path {
        std::fs::write(file, serde_json::to_vec(&map).unwrap()).unwrap();
    }
}

#[test]
fn work_wrists_do_not_flip_during_fine_motion() {
    let rules = Rules::read(&Assets::bundled().unwrap()).unwrap();
    for i in [0, 1, 5, 6] {
        let look = Look::hero(i % 4, i / 4);
        for (clip, kind) in TRADES {
            let mut last: Option<Pose> = None;
            for k in 0..=192 {
                let t = k as f32 / 64.;
                let job = Activity {
                    kind,
                    node: glam::Vec2::ZERO,
                    elapsed: t,
                    duration: 3.,
                };
                let pose = look.animate(
                    &rules,
                    Motion {
                        t,
                        work: Some(job),
                        ..Default::default()
                    },
                );
                for j in [5, 8] {
                    let forearm = pose[j - 1].y_axis.truncate().normalize();
                    let palm = pose[j].y_axis.truncate().normalize();
                    let bend = forearm.dot(palm);
                    assert!(
                        bend > 0.42,
                        "class {i} {clip} {k} hand {j} bend {}",
                        bend.acos().to_degrees()
                    );
                    if let Some(prior) = last {
                        for n in j - 2..=j {
                            let a = prior[n].to_scale_rotation_translation().1;
                            let b = pose[n].to_scale_rotation_translation().1;
                            let turn = a.angle_between(b);
                            assert!(
                                turn < 0.548,
                                "class {i} {clip} {k} joint {n} moved {} degrees",
                                turn.to_degrees()
                            );
                        }
                    }
                }
                last = Some(pose);
            }
        }
    }
}
