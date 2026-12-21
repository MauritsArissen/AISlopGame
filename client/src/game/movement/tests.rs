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
