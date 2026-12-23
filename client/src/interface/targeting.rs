use super::{hud::Hud, skin::*};
use crate::{
    game::{Game, actions::Reticle},
    render::camera::Camera,
    terrain::Terrain,
};
use glam::{Vec2 as Point, Vec3Swizzles};

// Trace the perspective ray through the cursor to terrain or a bridge deck.
// A short bisection keeps the point stable on uneven or steep terrain.
fn intersect(camera: Camera, pointer: Pos2, screen: Rect, t: &Terrain) -> Option<Point> {
    let x = (pointer.x - screen.left()) * 2. / screen.width() - 1.;
    let y = 1. - (pointer.y - screen.top()) * 2. / screen.height();
    let dir = (camera.forward.truncate() + camera.right.truncate() * x + camera.up.truncate() * y)
        .try_normalize()?;
    let origin = camera.eye.truncate();
    let point = |d: f32| origin + dir * d;
    let above = |d: f32| {
        let a = point(d);
        a.y > t.sample(a.xz(), true)
    };
    let mut lo = 0.06;
    for i in 1..=240 {
        let mut hi = i as f32 * 0.25;
        if !above(hi) {
            for _ in 0..9 {
                let mid = (hi + lo) * 0.5;
                if above(mid) { lo = mid } else { hi = mid }
            }
            return Some(point(hi).xz());
        }
        lo = hi;
    }
    None
}
impl Hud {
    pub fn aim_ground(&self, ui: &mut Ink, g: &mut Game, t: &Terrain, cam: Camera) {
        g.view.reticle = None;
        let (Some(id), Some(mouse)) = (g.view.aiming, ui.pointer) else {
            return;
        };
        if ui.busy || !ui.ui.input(|i| i.focused) {
            return;
        }
        ui.ui.ctx().set_cursor_icon(egui::CursorIcon::Crosshair);
        let Some(at) = intersect(cam, mouse, ui.screen, t) else {
            return;
        };
        let spell = &g.snapshot.me.path(ui.rules).spells[id];
        let own = g.snapshot.me.lesson(spell);
        let distance = at.distance(g.driver.pos);
        let reach = g.snapshot.me.reach(spell);
        let valid = distance <= reach
            && t.bounds.contains(at)
            && !t.blocked(at, 0.12, f32::NEG_INFINITY)
            && t.sight(g.driver.pos, g.driver.lift, at);
        g.view.reticle = Some(Reticle {
            at,
            radius: own.radius(),
            valid,
        });
        let color = if valid { GREEN } else { RED };
        let label = if distance > reach {
            "Out of range"
        } else if !valid {
            "Blocked"
        } else {
            "Place"
        };
        let badge = center(
            mouse.x.clamp(80., ui.screen.right() - 80.),
            (mouse.y + 35.).min(ui.screen.bottom() - 15.),
            151.,
            25.,
        );
        ui.p().rect_filled(badge, 4., alpha(SHADE, 206));
        ui.label(
            badge.center(),
            CENTER,
            format!("{label}  ·  {distance:.1} m"),
            15.,
            color,
        );
    }
}
