use super::*;
fn hero() -> Hero {
    Hero {
        hp: 100.,
        ..Hero::default()
    }
}
#[test]
fn prediction_replays_only_unconfirmed_movement_and_stops_cleanly() {
    let t = Terrain::level_ground();
    for fps in [30usize, 60, 144, 240] {
        let mut d = Driver::default();
        let mut p = hero();
        let dt = 1. / fps as f32;
        d.sync(Sample::default(), &t);
        let mut acks = VecDeque::new();
        let mut elapsed = 0.;
        let mut sent = 0;
        for frame in 0..fps * 3 {
            if let Some((at, _)) = acks.front()
                && frame >= *at
            {
                let (_, sample) = acks.pop_front().unwrap();
                d.sync(sample, &t);
            }
            let axis = if frame < fps * 2 { Vec2::Y } else { Vec2::ZERO };
            let packet = d.step(
                Controls {
                    axis,
                    steer: true,
                    ..Default::default()
                },
                0.,
                dt,
                &p,
                &t,
            );
            if frame == fps * 2 {
                assert!(packet.is_some());
            }
            if let Some(packet) = packet {
                sent += 1;
                let steps = packet["steps"].as_array().unwrap();
                assert!(steps.len() <= 5);
                // Drop every third movement datagram. The final stop is reliable.
                if frame < fps * 2 && sent % 3 == 0 {
                    continue;
                }
                for h in steps {
                    let seq = h[0].as_u64().unwrap();
                    if seq <= p.seq {
                        continue;
                    }
                    let seconds = h[1].as_f64().unwrap() as f32;
                    p.z += 5.7 * seconds * h[3].as_f64().unwrap() as f32;
                    p.seq = seq;
                }
                p.angle = packet["angle"].as_f64().unwrap() as f32;
                elapsed += 0.05;
                acks.push_back((frame + fps / 7, Sample::from_hero(&p, elapsed)));
            }
            let want = -((frame + 1).min(2 * fps) as f32) * dt * 5.7;
            assert!(
                (d.pos.y - want).abs() < 0.002,
                "{fps} Hz, frame {frame}, {} instead of {want}",
                d.pos.y
            );
        }
        assert!((40..=42).contains(&sent), "{sent} inputs at {fps} Hz");
        assert_eq!(d.seq, p.seq);
        assert!((d.pos.y - p.z).abs() < 0.001);
        let last = d.pos;
        d.sync(
            Sample {
                time: 0.1,
                seq: 1,
                z: 5.,
                ..Default::default()
            },
            &t,
        );
        assert_eq!(d.pos, last);
        d.sync(
            Sample {
                time: 4.,
                seq: p.seq,
                warp: 1,
                x: 4.,
                ..Default::default()
            },
            &t,
        );
        assert_eq!(d.pos, vec2(4., 0.));
    }
}
#[test]
fn predicted_running_jump_clears_the_west_rail_and_walks_the_cottage_pitch() {
    let a = crate::assets::Assets::bundled().unwrap();
    let r = crate::content::Rules::read(&a).unwrap();
    let t = Terrain::load(&a, &r).unwrap();
    let p = hero();
    let rampart = r
        .waystones
        .iter()
        .find(|s| s.id == "way_rose")
        .unwrap()
        .pos()
        + Vec2::new(-36., 30.15);
    for fps in [30, 60, 144] {
        let mut d = Driver::default();
        d.sync(
            Sample {
                x: rampart.x,
                z: rampart.y,
                ..Default::default()
            },
            &t,
        );
        for i in 0..fps * 2 {
            d.step(
                Controls {
                    axis: Vec2::Y,
                    steer: true,
                    jump: i == 0,
                    ..Default::default()
                },
                0.,
                1. / fps as f32,
                &p,
                &t,
            );
            let floor = t.sample(d.pos, true);
            if i >= fps * 6 / 5 {
                let roof = t.roof(d.pos).unwrap();
                assert_eq!(d.air, 0., "{fps} Hz frame {i}");
                assert!((d.lift + floor - roof.top).abs() < 0.003);
                assert_eq!(t.interior(d.pos, floor + d.lift), 0);
                assert_eq!(t.interior(d.pos, floor), roof.room);
            }
        }
        assert!(
            (d.pos.y - rampart.y + 11.4).abs() < 0.01,
            "{fps} Hz {:?}",
            d.pos
        );
        assert!(t.roof_blocks(d.pos, t.roof(d.pos).unwrap().bottom, 0));
        for _ in 0..fps * 2 {
            d.step(
                Controls {
                    axis: Vec2::NEG_X,
                    ..Default::default()
                },
                0.,
                1. / fps as f32,
                &p,
                &t,
            );
        }
        assert_eq!(d.lift, 0.);
        assert_eq!(d.air, 0.);
    }
}
#[test]
fn jumping_reaches_a_physical_apex_then_lands() {
    let t = Terrain::level_ground();
    let mut d = Driver::default();
    d.sync(Sample::default(), &t);
    let mut apex = 0f32;
    for i in 0..92 {
        d.step(
            Controls {
                jump: i == 0 || i == 15,
                ..Default::default()
            },
            0.,
            1. / 120.,
            &hero(),
            &t,
        );
        apex = apex.max(d.lift);
    }
    assert!((apex - 1.4625).abs() < 0.01);
    assert_eq!(d.lift, 0.);
    assert_eq!(d.air, 0.);
    assert_eq!(d.seq, 1);
}

#[test]
fn late_bridge_ack_does_not_change_the_jump_or_the_camera() {
    let assets = crate::assets::Assets::bundled().unwrap();
    let rules = crate::content::Rules::read(&assets).unwrap();
    let t = Terrain::load(&assets, &rules).unwrap();
    let mut driver = Driver::default();
    let crate::content::Bridge { x, z, dx, .. } = rules.bridges[0];
    assert_eq!(dx, 1.);
    driver.sync(
        Sample {
            x,
            z: z + 0.93,
            ..Default::default()
        },
        &t,
    );
    let altitude = |d: &Driver| t.sample(d.pos, true) + d.visible_lift(&t);
    let y0 = altitude(&driver);
    let dt = 1. / 120.;
    let mut late = None;
    for frame in 1..=144 {
        let packet = driver.step(
            Controls {
                axis: if frame <= 65 { Vec2::Y } else { Vec2::ZERO },
                steer: true,
                jump: frame == 1,
                ..Default::default()
            },
            std::f32::consts::PI,
            dt,
            &hero(),
            &t,
        );
        if packet.is_some() && driver.seq == 4 {
            assert!(driver.pos.y < z + 2.59);
            late = Some(Sample {
                x: driver.pos.x,
                z: driver.pos.y,
                lift: driver.lift,
                vy: driver.velocity,
                jump: driver.air,
                seq: driver.seq,
                time: frame as f32 * dt,
                ..Default::default()
            });
        }
        if frame == 46 {
            assert!(driver.pos.y > z + 2.6);
            assert!(driver.lift > 3.9);
            let before = altitude(&driver);
            driver.sync(late.unwrap(), &t);
            assert!((altitude(&driver) - before).abs() < 0.001);
        }
        if frame < 100 {
            let time = frame as f32 * dt;
            let expected = y0 + IMPULSE * time - 0.5 * GRAVITY * time * time;
            assert!(
                (altitude(&driver) - expected).abs() < 0.002,
                "frame {frame}: {} vs {expected}",
                altitude(&driver)
            );
        }
    }
    assert_eq!(driver.lift, 0.);
    assert_eq!(driver.air, 0.);
    assert!(altitude(&driver) < y0 - 2.);
}

#[test]
fn dodge_hints_follow_vertical_motion_until_impact() {
    let terrain = Terrain::level_ground();
    let mut driver = Driver::default();
    let p = hero();
    driver.sync(Sample::default(), &terrain);
    assert!(!driver.clears_low_attack(0.32));
    for n in 0..50 {
        driver.step(
            Controls {
                jump: n == 0,
                ..Default::default()
            },
            0.,
            0.01,
            &p,
            &terrain,
        );
        assert!(driver.clears_low_attack(0.5 - (n + 1) as f32 * 0.01));
        assert!(!driver.clears_low_attack(0.81 - (n + 1) as f32 * 0.01));
    }
    for _ in 0..30 {
        driver.step(Controls::default(), 0., 0.01, &p, &terrain);
    }
    assert!(!driver.clears_low_attack(0.08));
}

#[test]
fn a_hero_strafes_backs_up_slowly_and_turns_without_moving() {
    use std::f32::consts::{FRAC_PI_2, PI};
    let t = Terrain::level_ground();
    let run = |axis: Vec2, steer: bool, yaw: f32| {
        let mut d = Driver::default();
        d.sync(Sample::default(), &t);
        d.face = FRAC_PI_2;
        for _ in 0..100 {
            let c = Controls {
                axis,
                steer,
                ..Default::default()
            };
            d.step(c, yaw, 0.01, &hero(), &t);
        }
        d
    };
    // Facing east, whatever the camera looks at.
    assert!(run(Vec2::Y, false, 2.).pos.distance(vec2(5.7, 0.)) < 0.01);
    assert!(run(Vec2::X, false, 2.).pos.distance(vec2(0., 5.7)) < 0.01);
    assert!(run(Vec2::NEG_X, false, 2.).pos.distance(vec2(0., -5.7)) < 0.01);
    let back = run(Vec2::NEG_Y, false, 2.);
    assert!(back.pos.distance(vec2(-5.7 * BACKPEDAL, 0.)) < 0.01);
    assert_eq!(back.face, FRAC_PI_2);
    assert!(run(vec2(1., -1.), false, 0.).pos.length() < 5.7 * BACKPEDAL + 0.01);
    // The right mouse button turns the hero with the camera.
    assert!(run(Vec2::Y, true, 0.).pos.distance(vec2(0., -5.7)) < 0.01);

    // Standing still, the realm hears about a turn ten times a second and
    // its late answer does not turn the hero back.
    let mut d = Driver::default();
    d.sync(Sample::default(), &t);
    let mut told = vec![];
    for _ in 0..100 {
        let c = Controls {
            turn: PI,
            ..Default::default()
        };
        if let Some(packet) = d.step(c, 0., 0.01, &hero(), &t) {
            assert_eq!(packet["x"], 0.);
            told.push(packet["angle"].as_f64().unwrap() as f32);
        }
    }
    assert!((8..=10).contains(&told.len()), "{}", told.len());
    let late = Sample {
        time: 1.,
        seq: d.seq,
        angle: *told.last().unwrap(),
        ..Default::default()
    };
    d.sync(late, &t);
    assert!((d.face - PI).abs() < 0.01);
    assert_eq!(d.pos, Vec2::ZERO);
    // Kneeling at a herb does turn the hero.
    d.sync(
        Sample {
            time: 2.,
            angle: 0.4,
            ..late
        },
        &t,
    );
    assert_eq!(d.face, 0.4);
}
