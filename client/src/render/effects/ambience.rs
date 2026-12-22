//! Tiny local details have world-space anchors. Turning the camera cannot
//! drag snowflakes, fireflies or falling leaves along with the player.
use super::{Camera, brush::*};
use crate::game::{Game, actors::Role};
use glam::{Vec3, Vec3Swizzles, vec2, vec3};
use std::f32::consts::{PI, TAU};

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
    ]
    .into_iter()
    .enumerate()
    {
        let perch = vec2(x, z);
        if centre.distance_squared(perch) > 78. * 78. {
            continue;
        }
        let height = brush.t.sample(perch, false) + if n == 4 { 8.85 } else { 13.47 };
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
            let hue = if n == 0 {
                vec3(0.397, 0.526, 0.652)
            } else {
                vec3(0.949, 0.907, 0.786)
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
