//! Exercise the native poses used by the GPU. An opt-in file lets
//! tools/art/check-motion.mjs analyse the same poses in Blender.
use super::{
    Look,
    pose::{Motion, Pose, palm_center},
    trades::{Activity, Trade},
};
use crate::{
    assets::Assets,
    content::{Act, Rules},
};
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
    for c in 4..rules.classes.len() {
        for style in 0..2 {
            let mut a = Look::hero(c, style);
            a.gear.insert("weapon".into(), format!("starter{c}"));
            actors.insert(format!("armed{}", 2 * c + style), a);
        }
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
                    if look.class == 4 {
                        let offhand = pose[8].transform_point3(palm_center(1));
                        assert!(offhand.distance(pose[21].w_axis.truncate()) < 0.0001);
                        for forearm in [4, 7] {
                            let down = |i: usize| pose[i].y_axis.truncate().normalize();
                            assert!(
                                down(forearm).dot(down(forearm + 1)) > 0.15,
                                "{id} {clip} {i} knife wrist folded"
                            );
                        }
                    }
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
                if id.starts_with("armed") {
                    for (label, spell) in [("ward", 1), ("rally", 4)] {
                        add(
                            label,
                            Motion {
                                cast: 1. - time,
                                fighting: true,
                                spell,
                                ..rest
                            },
                        );
                    }
                }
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
fn a_drawn_arrow_tracks_the_bow_hand_and_string_until_release() {
    use super::combat::{self, DURATION, LOOSE};
    use glam::{Vec3, vec3};
    let r = Rules::read(&Assets::bundled().unwrap()).unwrap();
    for style in 0..2 {
        let mut hero = Look::hero(3, style);
        hero.gear.insert("weapon".into(), "bow".into());
        let pose = |phase: f32, elevation: f32| {
            hero.animate(
                &r,
                Motion {
                    cast: 1. - phase,
                    elevation,
                    fighting: true,
                    ..Default::default()
                },
            )
        };
        let idle = pose(0., 0.);
        assert!(idle[20].x_axis.z > 0.88);
        assert!(idle[21].determinant().abs() < 1e-6);
        for elevation in [-0.38, 0., 0.38] {
            let at = pose(LOOSE - 0.01, elevation);
            let nock = at[22].w_axis.truncate();
            let hand = at[8].transform_point3(palm_center(1));
            let axis = vec3(0., elevation.sin(), elevation.cos());
            assert!(hand.distance(nock) < 0.001);
            assert!(at[20].x_axis.truncate().normalize().dot(axis) > 0.996);
            assert!(at[21].y_axis.truncate().normalize().dot(axis) > 0.975);
            assert!(at[21].transform_point3(-Vec3::Y * 0.191).distance(nock) < 0.001);
            let after = pose(LOOSE + 0.12, elevation);
            assert!(after[21].determinant().abs() < 1e-6);
            assert!(
                after[20]
                    .transform_point3(-Vec3::X * 0.211)
                    .distance(after[22].w_axis.truncate())
                    < 0.001
            );
        }
    }
    for act in [Act::Strike, Act::Shot, Act::Channel] {
        assert_eq!(combat::launch(act, 3, 0.), LOOSE * DURATION);
    }
}

#[test]
fn every_act_leaves_the_hand_in_time_and_turns_by_the_short_arc() {
    use super::combat::{self, DURATION};
    let acts = [
        Act::Strike,
        Act::Ward,
        Act::Raise,
        Act::Leap,
        Act::Finish,
        Act::Shot,
        Act::Channel,
    ];
    for stance in 0..8 {
        for act in acts {
            assert!(combat::slot(act, stance) < 10);
            let quick = combat::launch(act, stance, 0.);
            assert!(quick > 0.1 && quick < DURATION, "{act:?} {stance}");
            // A spell that was already held up leaves sooner.
            let held = combat::brace(act, stance);
            assert!(combat::launch(act, stance, held) < quick);
            let m = Motion {
                bearing: Some(-3.1),
                cast: 1. - quick / DURATION,
                ..Default::default()
            };
            assert!((combat::facing(3.1, m) - 3.1 - 0.083185).abs() < 0.001);
            assert_eq!(combat::facing(3.1, Motion { cast: 0., ..m }), 3.1);
        }
    }
}

#[test]
fn an_adventurer_at_ease_keeps_both_hands_free_and_both_feet_down() {
    let rules = Rules::read(&Assets::bundled().unwrap()).unwrap();
    for class in 0..rules.classes.len() {
        for style in 0..2 {
            let mut hero = Look::hero(class, style);
            hero.gear.insert("weapon".into(), format!("starter{class}"));
            let pose = |sheathed, fighting| {
                hero.animate(
                    &rules,
                    Motion {
                        sheathed,
                        fighting,
                        ..Default::default()
                    },
                )
            };
            let (calm, ready) = (pose(1., false), pose(0., true));
            // Hands hang beside the thighs until the weapon is needed.
            for j in [5, 8] {
                let hand = calm[j].transform_point3(palm_center(usize::from(j == 8)));
                assert!(hand.y < calm[0].w_axis.y + 0.05, "class {class} hand {j}");
            }
            assert!(!calm[5].abs_diff_eq(ready[5], 0.05));
            let lowest = |p: &Pose, j: usize| p[j].w_axis.y;
            assert!((lowest(&calm, 11) - lowest(&calm, 14)).abs() < 0.09);
            // Nothing jumps while the weapon travels over the shoulder.
            let mut last = calm;
            for i in (0..=60).rev() {
                let now = pose(i as f32 / 60., false);
                if i != 30 {
                    for j in 3..9 {
                        let moved = now[j].w_axis.distance(last[j].w_axis);
                        assert!(moved < 0.3, "class {class} joint {j} step {i}: {moved}");
                    }
                }
                last = now;
            }
        }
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

#[test]
fn deliveries_stay_in_hand_through_walk_and_pause() {
    let rules = Rules::read(&Assets::bundled().unwrap()).unwrap();
    assert!(rules.walkers.len() >= 6);
    for local in &rules.walkers {
        let look = Look::npc(local);
        let id = local.face.to_string();
        assert!(!rules.rigs[&id].carry.is_empty());
        for frame in 0..48 {
            let time = frame as f32 / 48.;
            let motion = Motion {
                t: time * 3.,
                phase: time * TAU,
                speed: if frame < 32 { 1. } else { 0. },
                slow: 1.,
                ..Default::default()
            };
            let at = look.animate(&rules, motion);
            let held = at[20];
            let grip = at[5].transform_point3(palm_center(0));
            assert!(
                held.is_finite() && grip.distance(held.w_axis.truncate()) < 0.0001,
                "{}",
                local.name
            );
            let up = held.y_axis.truncate().normalize();
            assert!(up.y > 0.86, "Dropped {} at {frame}", local.name);
        }
    }
}
