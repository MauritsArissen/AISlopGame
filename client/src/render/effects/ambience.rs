//! Tiny local details have world-space anchors. Turning the camera cannot
//! drag snowflakes, fireflies or falling leaves along with the player.
use super::{Camera, brush::*};
use crate::game::{Game, actors::Role};
use crate::render::landscape::ground::YARD;
use glam::{Vec2, Vec3, Vec3Swizzles, vec2, vec3};
use std::f32::consts::{PI, TAU};

// Dust hangs in the air of the vault and shows where a lamp shines through
// it. The foundry still throws sparks, the garth has spores.
fn stale(brush: &mut Brush, cam: &Camera, quality: usize) {
    let (eye, time) = (cam.eye.truncate(), brush.time);
    let base = (eye.xz() / 6.).floor().as_ivec2();
    for x in base.x - 3..=base.x + 3 {
        for z in base.y - 3..=base.y + 3 {
            let cell = vec2(x as f32 + 0.5, z as f32 + 0.5) * 6.;
            if (cell - eye.xz()).dot(brush.forward.xz()) < -4. {
                continue;
            }
            let Some(hall) = brush.t.vault.hall(cell).map(|h| h.id.as_str()) else {
                continue;
            };
            let tile = ((x + 512) * 257 + z + 512) as usize;
            for k in 0..[2, 4, 7, 9][quality] {
                let id = tile.wrapping_mul(53).wrapping_add(k).wrapping_mul(11);
                let spot = cell + (vec2(hash(id), hash(id + 1)) - 0.5) * 6.;
                let Some(top) = brush.t.vault.ceiling(spot) else {
                    continue;
                };
                let floor = brush.t.sample(spot, true);
                let (phase, size) = (hash(id + 2), hash(id + 3));
                let angle = time * (0.21 + 0.2 * hash(id + 4)) + TAU * phase;
                let sway = vec3(angle.sin(), 0.4 * (angle * 1.3).sin(), angle.cos()) * 0.7;
                let (tint, rise, wide) = match hall {
                    "foundry" if k % 2 == 0 => {
                        let u = (phase + time * (0.16 + 0.1 * size)).fract();
                        (vec3(1., 0.42, 0.11) * (u * PI).sin(), u * 5.2, 0.02)
                    }
                    "garth" => (vec3(0.42, 0.72, 0.21) * 0.5, 0.4 + 3. * phase, 0.03),
                    "silence" => (vec3(0.30, 0.55, 1.) * 0.4, 0.3 + 7. * phase, 0.024),
                    _ => (vec3(0.86, 0.62, 0.36) * 0.26, 0.3 + 5. * phase, 0.02),
                };
                let at = vec3(spot.x, floor + rise.min(top - floor - 1.2), spot.y) + sway;
                let d = at.distance(eye);
                let near = ((d - 1.4) * 0.5).clamp(0., 1.) * ((21. - d) * 0.2).clamp(0., 1.);
                let glint = 0.62 + 0.38 * (angle * 3.7).sin();
                brush.flare(at, wide * (2.2 + size), tint * near * glint);
            }
        }
    }
}

// The night comes in through a cracked vault as a few pale shafts side by
// side. They breathe a little, as if leaves were moving far above.
fn moonbeams(brush: &mut Brush, cam: &Camera, quality: usize) {
    const COLD: Vec3 = vec3(0.30, 0.43, 0.72);
    let (eye, time) = (cam.eye.truncate(), brush.time);
    for (n, o) in brush.t.vault.openings.iter().enumerate() {
        let fall = o.to - o.from;
        let near = eye.distance(o.from + fall * 0.5);
        if near > 62. {
            continue;
        }
        let way = fall.normalize();
        let side = way.cross(Vec3::Z).normalize();
        let deep = way.cross(side);
        let far = ((62. - near) * 0.06).min(1.);
        for k in 0..[3, 4, 6, 7][quality] {
            let id = n * 31 + k;
            let a = k as f32 * 2.4 + n as f32;
            let off =
                (side * a.sin() + deep * a.cos()) * o.r * 0.56 * (k as f32 * 0.37 + 0.2).sin();
            let breath = 0.66 + 0.34 * (time * (0.23 + 0.11 * hash(id)) + TAU * hash(id + 3)).sin();
            let wide = o.r * (0.34 + 0.42 * hash(id + 5));
            // Standing in the light, it is no longer a shaft but the air itself.
            let shaft: [_; 7] = std::array::from_fn(|i| {
                let u = i as f32 / 6.;
                let at = o.from + off + fall * u + off * u * 0.5;
                let close = ((at.distance(eye) - 1.2) * 0.32).clamp(0., 1.);
                let ends = (u * 7. + 0.25).min(1.) * ((1. - u) * 5.).min(1.);
                (
                    at,
                    wide * (0.8 + 0.5 * u),
                    COLD * 0.27 * breath * far * ends * close,
                )
            });
            brush.ribbon(&shaft, -58.);
        }
        for k in 0..[0, 10, 18, 26][quality] {
            let id = n * 97 + k * 7;
            let u = (hash(id) + time * (0.012 + 0.012 * hash(id + 1))).fract();
            let a = TAU * hash(id + 2) + time * (0.10 + 0.16 * hash(id + 3));
            let r = o.r * hash(id + 4).sqrt() * 0.95;
            let at = o.from + fall * u + (side * a.sin() + deep * a.cos()) * r;
            let d = at.distance(eye);
            let show =
                (u * PI).sin() * ((d - 1.2) * 0.6).clamp(0., 1.) * ((40. - d) * 0.1).clamp(0., 1.);
            let glint = 0.55 + 0.45 * (time * (0.9 + hash(id + 5)) + a * 3.).sin();
            brush.flare(
                at,
                0.030 + 0.030 * hash(id + 6),
                vec3(0.62, 0.78, 1.) * 0.6 * show * glint,
            );
        }
    }
}

// The yard of the lych gate. Mist creeps over the graves towards the door,
// and now and then somebody walks up the way without any feet.
fn vigil(brush: &mut Brush, cam: &Camera, quality: usize) {
    const SOUL: Vec3 = vec3(0.30, 0.60, 1.);
    let (eye, time, door) = (cam.eye.truncate(), brush.time, brush.t.vault.door);
    if eye.xz().distance(door) > 62. {
        return;
    }
    for i in 0..[0, 16, 28, 38][quality] {
        let u = (hash(i * 7) + time * (0.009 + 0.008 * hash(i + 90))).fract();
        let from = door
            + vec2(0., 13.)
            + Vec2::from_angle(TAU * hash(i * 5 + 1)) * (3. + 21. * hash(i * 3 + 2).sqrt());
        let at = from + (door - from).normalize_or_zero() * u * 6.5;
        let floor = brush.t.sample(at, false);
        // It lies on the flat and never climbs the cliff.
        if floor > brush.t.sample(door + vec2(0., 5.), false) + 1.4 {
            continue;
        }
        let size = 2.3 + 2.4 * hash(i + 40);
        // A slope would cut straight through it.
        let level = |d: Vec2| (brush.t.sample(at + d * size, false) - floor).abs() < 0.5;
        if ![Vec2::X, Vec2::Y, -Vec2::X, -Vec2::Y]
            .into_iter()
            .all(level)
        {
            continue;
        }
        let p = vec3(at.x, floor + size * 0.22, at.y);
        let d = p.distance(eye);
        let near = ((d - 3.) * 0.2).clamp(0., 1.) * ((56. - d) * 0.08).clamp(0., 1.);
        let k = 0.62 * (u * PI).sin() * near;
        brush.haze(p, size, vec3(0.36, 0.43, 0.58), i, k);
    }
    for i in 0..[0, 4, 6, 8][quality] {
        let seed = i * 13 + 5;
        let pace = 0.017 + 0.009 * hash(seed);
        let walk = |s: f32| {
            let v = 25. * (1. - s);
            let side = 1.6 * (hash(seed + 1) - 0.5) + 0.42 * (s * 21. + seed as f32).sin();
            let at = door + vec2(-0.0047 * v * v + side * (v * 0.2).min(1.), v + 0.6);
            let bob = 1.25 + 0.55 * hash(seed + 2) + 0.17 * (s * 33. + seed as f32).sin();
            vec3(at.x, brush.t.sample(at, false) + bob, at.y)
        };
        let u = (hash(seed + 3) + time * pace).fract();
        let head = walk(u);
        let d = head.distance(eye);
        let show = (u * 9.).min(1.) * ((1. - u) * 22.).min(1.) * ((d - 1.6) * 0.5).clamp(0., 1.);
        if (head - eye).dot(brush.forward) < 0. || show <= 0. {
            continue;
        }
        let path: [Vec3; 7] = std::array::from_fn(|j| walk((u - 0.012 * j as f32).max(0.)));
        let c = SOUL * show * (0.8 + 0.2 * (time * 2.1 + seed as f32).sin());
        for (j, p) in path.iter().enumerate() {
            let k = 1. - j as f32 / 7.;
            brush.flare(*p, 0.10 + 0.13 * k, c * 0.36 * k * k);
        }
        brush.flare(head, 0.11, c.lerp(FOAM, 0.45) * show);
        brush.flare(head, 0.62, c * 0.13);
    }
}

pub(super) fn draw(brush: &mut Brush, cam: &Camera, g: &Game, water: f32) {
    let centre = g.driver.pos;
    let eye = cam.eye.truncate();
    let time = brush.time;
    let quality = g.options.quality;
    // A circular disturbance follows the feet while wading. It disappears
    // on the raised deck, even when the channel passes directly below it.
    for a in g.actors.all.values() {
        if !matches!(a.role, Role::Player | Role::Foe | Role::Pet)
            || a.pos.distance_squared(centre) > 21. * 21.
            || a.y + a.lift >= water - 0.034
            || !a.active()
        {
            continue;
        }
        let at = vec3(a.pos.x, water + 0.019, a.pos.y);
        let speed = a.motion.speed;
        for ring in 0..2 {
            let phase = (time * (0.62 + speed * 0.49) + ring as f32 * 0.5).fract();
            let radius = 0.28 + phase * (0.68 + 0.29 * speed);
            let foam = vec3(0.65, 0.93, 0.96);
            for i in 0..21 {
                let angle = TAU * i as f32 / 21.;
                let ripple = (angle * 3. + time * 3.47).sin();
                let width = 0.029 * (phase * PI).sin() * (0.56 + 0.41 * ripple);
                let r = radius + ripple * 0.024;
                brush.strip(
                    at + radial(angle) * r,
                    at + radial(angle + 0.27) * r,
                    width,
                    width,
                    foam,
                    false,
                );
            }
        }
        if speed > 0.42 {
            let direction = vec3(a.angle.sin(), 0., a.angle.cos());
            let side = vec3(-direction.z, 0., direction.x);
            for i in 0..9 {
                let u = (time * 2.85 + hash(13 * i)).fract();
                let p = at + side * (if i % 2 == 0 { 1. } else { -1. }) * (0.26 + u * 0.42)
                    - direction * u * 0.6
                    + Vec3::Y * (0.869 * u * (1. - u));
                brush.flare(p, 0.081, FOAM * (1. - u) * 0.63)
            }
        }
    }
    if quality == 0 {
        return;
    }
    let base = (centre / 8.).floor().as_ivec2();
    let night = cam.params[1];
    for (p, color, radius) in cam.lighting.halos() {
        let d = p.distance(eye);
        if d < 1.6 || (p - eye).dot(brush.forward) < 0. {
            continue;
        }
        let fade = ((d - 1.6) * 0.63).min(1.);
        let at = p + (eye - p) * (0.22 / d);
        brush.flare(at, radius * 0.202, color * 0.16 * fade);
    }
    if cam.buried() {
        moonbeams(brush, cam, quality);
        return stale(brush, cam, quality);
    }
    vigil(brush, cam, quality);
    let span = if quality >= 2 { 3 } else { 2 };
    for x in base.x - span..=base.x + span {
        for z in base.y - span..=base.y + span {
            let cell = vec2(x as f32 + 0.5, z as f32 + 0.5) * 8.;
            let delta = cell - eye.xz();
            if delta.length_squared() > 32. * 32. || delta.dot(brush.forward.xz()) < -6. {
                continue;
            }
            let zone = brush.t.at(cell).zone();
            let count = match zone {
                8 | 17 => 17,
                4 | 9 | 12 | 15 => 5,
                14 => 6,
                16 => 4,
                6 | 7 => 4,
                YARD => 7,
                _ if night > 0.4 => 2,
                _ => continue,
            };
            let tile = ((x + 128) * 257 + (z + 128)) as usize;
            for k in 0..count {
                let id = tile.wrapping_mul(53).wrapping_add(k).wrapping_mul(11);
                let origin = cell + (vec2(hash(id), hash(id + 1)) - 0.5) * 8.;
                let distance = origin.distance(eye.xz());
                if !(1.65..29.).contains(&distance) {
                    continue;
                }
                let fade = ((29. - distance) * 0.142).min(1.) * ((distance - 1.6) * 0.46).min(1.);
                let h = brush.t.sample(origin, false);
                if h < water || brush.t.room(origin) != 0 {
                    continue;
                }
                let at = vec3(origin.x, h, origin.y);
                let phase = hash(id + 2);
                let size = hash(id + 3);
                let angle = time * (0.95 + hash(id + 4) * 0.43) + TAU * phase;
                match zone {
                    8 | 17 => {
                        let u = (phase + time * (0.13 + size * 0.058)).fract();
                        let p = at
                            + vec3(
                                u * 2.84 + angle.sin() * 0.72,
                                10.64 * (1. - u),
                                0.42 * angle.cos(),
                            );
                        let scale = (0.017 + size * 0.029) * (u * PI).sin() * fade;
                        let v = brush.up * scale;
                        let w = brush.right * scale;
                        brush
                            .solid
                            .quad([p - v, p + w, p + v, p - w], [0.83, 0.935, 1.], -21.);
                    }
                    // Ash that has been on its way down for two centuries.
                    YARD => {
                        let u = (phase + time * (0.036 + 0.022 * size)).fract();
                        let p = at
                            + vec3(
                                u * 1.9 + 0.6 * angle.sin(),
                                5.4 * (1. - u),
                                0.5 * angle.cos(),
                            );
                        let scale = (0.012 + size * 0.020) * (u * PI).sin() * fade;
                        let v = (radial(angle) + Vec3::Y * (angle * 1.7).sin()) * scale;
                        let w = radial(angle + 1.57) * scale;
                        brush
                            .solid
                            .quad([p - v, p + w, p + v, p - w], [0.42, 0.44, 0.52], -21.);
                    }
                    6 | 7 | 14 => {
                        let u = (phase + time * (0.116 + 0.032 * size)).fract();
                        let p =
                            at + vec3(u * 2.42 + angle.sin(), 6.48 * (1. - u), 0.76 * angle.cos());
                        let scale = 0.089 * (u * PI).sin() * fade;
                        let v = (radial(angle * 2.16) + Vec3::Y * (angle * 3.49).sin()) * scale;
                        let w = radial(angle * 2.16 + 1.57) * scale * 0.472;
                        let tint = if zone == 14 {
                            vec3(0.99, 0.23 + size * 0.23, 0.38 + size * 0.24)
                        } else if zone == 6 {
                            vec3(0.97, 0.61, 0.09)
                        } else {
                            vec3(0.79, 0.26, 0.116)
                        };
                        brush.solid.quad(
                            [p - v, p + w, p + v, p - w],
                            (tint * (0.81 + 0.16 * angle.sin())).to_array(),
                            -21.,
                        );
                    }
                    9 => {
                        let u = (phase + time * (0.24 + size * 0.084)).fract();
                        let p = at
                            + vec3(
                                u * 0.861 + angle.sin() * 0.25,
                                4.14 * u,
                                0.238 * angle.cos(),
                            );
                        let color = BLUSH.lerp(SUN, size) * fade * (u * PI).sin();
                        brush.flare(p, 0.142, color * 0.64);
                        brush.strip(p, p + Vec3::Y * 0.062, 0.008, 0.003, color, true)
                    }
                    _ => {
                        let p = at
                            + vec3(
                                angle.sin() * 0.63,
                                1.37 + 0.64 * (angle * 0.79).sin() + 0.22 * size,
                                0.72 * angle.cos(),
                            );
                        let tint = match zone {
                            4 => SILVER,
                            12 => vec3(0.39, 0.92, 0.89),
                            15 => vec3(0.36, 0.96, 0.67),
                            16 => vec3(0.94, 0.63, 0.26) * 0.45,
                            _ => vec3(0.93, 0.758, 0.126) * night,
                        };
                        let color = tint * fade * (0.55 + 0.41 * (angle * 2.16).sin());
                        brush.flare(p, 0.23, color * 0.42);
                        brush.flare(p, 0.069, color)
                    }
                }
            }
        }
    }
    // A small flock banks around a few regular roosts above the coast.
    for (n, (x, z)) in [
        (108., 55.),
        (22., 463.),
        (49., -446.),
        (237., -8.),
        (12., 162.),
        (221., 164.),
        (-64., 4.),
        // Crows, over the lych gate.
        (67., -168.),
    ]
    .into_iter()
    .enumerate()
    {
        let perch = vec2(x, z);
        if centre.distance_squared(perch) > 78. * 78. {
            continue;
        }
        let height = brush.t.sample(perch, false)
            + match n {
                4 => 8.85,
                7 => 17.2,
                _ => 13.47,
            };
        for i in 0..5 {
            let a = i as f32;
            let turn = time * 0.338 + a * 0.375 + n as f32 * 1.67;
            let p = vec3(x, height, z)
                + radial(turn) * (12.7 + hash(i + 1) * 6.72)
                + Vec3::Y * (2.192 * (turn * 0.726).sin() + a * 0.52);
            if (p - eye).dot(brush.forward) <= 1. {
                continue;
            }
            let wing = radial(turn);
            let face = radial(turn + PI * 0.5);
            let beat = (time * 9.78 + a * 2.137).sin() * (0.516 + 0.474 * (time * 1.767 + a).sin());
            let hue = match n {
                0 => vec3(0.397, 0.526, 0.652),
                7 => vec3(0.085, 0.088, 0.118),
                _ => vec3(0.949, 0.907, 0.786),
            };
            let root = p + face * 0.16;
            for s in [-1., 1.] {
                let elbow = p + wing * s * 0.535 + Vec3::Y * (beat * 0.273 + 0.116 + s * 0.096);
                let tip =
                    p + wing * s * 0.908 - face * 0.324 + Vec3::Y * (beat * 0.722 + s * 0.184);
                brush.solid.quad(
                    [
                        root,
                        elbow + face * 0.083,
                        elbow - face * 0.172,
                        p - face * 0.164,
                    ],
                    hue.to_array(),
                    -21.,
                );
                brush.solid.quad(
                    [
                        elbow + face * 0.083,
                        tip,
                        tip - wing * s * 0.153 - face * 0.08,
                        elbow - face * 0.172,
                    ],
                    (hue * 0.493).to_array(),
                    -21.,
                );
            }
            brush.strip(
                p - face * 0.32,
                root + face * 0.086,
                0.036,
                0.088,
                hue,
                true,
            )
        }
    }
}
