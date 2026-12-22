//! Windows and frame groups use stable input ids while their screen
//! coordinates change. Store travel fractions so a move to a smaller
//! monitor can never strand a window beyond the viewport.
use super::{controller::Panel, hud::Hud, skin::*};
use crate::{game::Game, options::Options};
pub(super) const PLAYER: usize = 0;
pub(super) const TARGET: usize = 1;
pub(super) const PARTY: usize = 2;
pub(super) const GEAR: usize = 3;
pub(super) const BAG: usize = 4;
const MARGIN: f32 = 12.;
const BASE: [(f32, f32, f32, f32); 3] = [
    (24., 25., 271., 130.),
    (333., 25., 271., 130.),
    (21., 166., 218., 444.),
];

fn area(screen: Rect, size: Vec2) -> Rect {
    let low = screen.min + Vec2::splat(MARGIN);
    Rect::from_min_max(low, (screen.max - size - Vec2::splat(MARGIN)).max(low))
}

fn resolve(screen: Rect, options: &Options, key: usize, base: Rect) -> Rect {
    let available = area(screen, base.size());
    let pos = if let Some([x, y]) = options.anchors[key] {
        available.min + available.size() * v(x.clamp(0., 1.), y.clamp(0., 1.))
    } else {
        base.min.clamp(available.min, available.max)
    };
    Rect::from_min_size(pos, base.size())
}
fn place(screen: Rect, options: &mut Options, key: usize, rect: Rect) {
    let available = area(screen, rect.size());
    let delta = (rect.min - available.min) / available.size().max(Vec2::splat(1.));
    options.anchors[key] = Some([delta.x.clamp(0., 1.), delta.y.clamp(0., 1.)]);
}
fn drag(ui: &mut Ink, key: usize, handle: Rect) -> Vec2 {
    ui.block(handle);
    let response = ui
        .ui
        .interact(handle, egui::Id::new(("anchor", key)), egui::Sense::drag());
    if response.dragged_by(egui::PointerButton::Primary) {
        ui.busy = true;
        ui.ui.ctx().set_cursor_icon(egui::CursorIcon::Grabbing);
        return response.drag_delta();
    }
    if response.hovered() {
        ui.ui.ctx().set_cursor_icon(egui::CursorIcon::Grab)
    }
    Vec2::ZERO
}
pub(super) fn pane(ui: &mut Ink, options: &mut Options, key: usize, base: Rect, grip: f32) -> Rect {
    let screen = ui.screen;
    let rect = resolve(screen, options, key, base);
    let header = Rect::from_min_size(rect.min + v(7., 6.), v(grip.min(rect.width() - 72.), 51.));
    let delta = drag(ui, key, header);
    if delta != Vec2::ZERO {
        place(screen, options, key, rect.translate(delta));
        return resolve(screen, options, key, base);
    }
    rect
}
pub(super) fn window(ui: &mut Ink, options: &mut Options, panel: Panel, base: Rect) -> Rect {
    let (key, grip) = match panel {
        Panel::Journal => (5, 254.),
        Panel::Guide => (5, 183.),
        Panel::Book => (6, 722.),
        Panel::Trades | Panel::Guild => (7, 334.),
        Panel::Social => (8, 800.),
        Panel::Map => (9, 613.),
        Panel::Menu => (10, 860.),
        Panel::Talk | Panel::Mirror => (11, 540.),
        Panel::Paths => (12, 626.),
        Panel::Inspect => (13, 710.),
        _ => return base,
    };
    pane(ui, options, key, base, grip)
}
pub(super) fn equipment(ui: &mut Ink, options: &mut Options, withdraw: bool) -> (Rect, Rect) {
    let (x, y) = (ui.screen.center().x, ui.screen.center().y - 313.);
    let left = box_at(x - 577., y, 551., 622.);
    let right = box_at(x - 8., y, 581., 622.);
    let old_left = options.anchors[GEAR];
    let mut hero = pane(ui, options, GEAR, left, 550.);
    let mut bag = pane(ui, options, BAG, right, if withdraw { 190. } else { 581. });
    // The preview and bag are independently draggable. Keep both sets of
    // item slots reachable when they meet or the desktop shrinks.
    if hero.expand(8.).intersects(bag) {
        let s = ui.screen;
        let wanted = if options.anchors[GEAR] != old_left {
            hero.right() + 9.
        } else {
            bag.left()
        };
        let divider = wanted.clamp(
            s.left() + MARGIN + hero.width() + 9.,
            s.right() - MARGIN - bag.width(),
        );
        hero = hero.translate(v(divider - 9. - hero.right(), 0.));
        bag = bag.translate(v(divider - bag.left(), 0.));
        place(s, options, GEAR, hero);
        place(s, options, BAG, bag);
    }
    (hero, bag)
}
fn frame_rects(screen: Rect, options: &Options) -> [Rect; 3] {
    std::array::from_fn(|i| {
        let (x, y, w, h) = BASE[i];
        resolve(screen, options, i, box_at(x, y, w, h))
    })
}
fn bounds(boxes: &[Rect; 3]) -> Rect {
    boxes[0].union(boxes[1]).union(boxes[2])
}
pub(super) fn frames(screen: Rect, options: &Options) -> [Rect; 3] {
    // Individual anchors are responsive. A linked set instead has one
    // responsive anchor with the original spacing inside the group.
    let Some([w, h]) = options.frame_basis.filter(|_| options.link_frames) else {
        return frame_rects(screen, options);
    };
    if !(1.0..=65536.).contains(&w) || !(1.0..=65536.).contains(&h) {
        return frame_rects(screen, options);
    }
    let old = Rect::from_min_size(screen.min, v(w, h));
    let mut boxes = frame_rects(old, options);
    if screen.size() == old.size() {
        return boxes;
    }
    let group = bounds(&boxes);
    let room = area(old, group.size());
    let fraction = (group.min - room.min) / room.size().max(Vec2::splat(1.));
    // A customized layout might span the full width of a second display.
    // Preserve it for later, using compact spacing until it fits again.
    if group.width() + MARGIN * 2. > screen.width()
        || group.height() + MARGIN * 2. > screen.height()
    {
        boxes = frame_rects(screen, &Options::default());
    }
    let group = bounds(&boxes);
    let room = area(screen, group.size());
    let shift = room.min + room.size() * fraction.clamp(Vec2::ZERO, Vec2::splat(1.)) - group.min;
    boxes.map(|r| r.translate(shift))
}
fn remember(screen: Rect, options: &mut Options, boxes: [Rect; 3]) {
    for (i, b) in boxes.iter().enumerate() {
        place(screen, options, i, *b)
    }
    options.frame_basis = Some([screen.width(), screen.height()]);
}
pub(super) fn reset(options: &mut Options) {
    options.anchors.fill(None);
    options.frame_basis = None
}
impl Hud {
    pub(super) fn begin_edit(&mut self, g: &mut Game) {
        self.open(g, Panel::None);
        self.editing = true;
        self.drag_world = false;
        g.view.auto = false;
        g.controls = Default::default();
        g.cancel_cast();
    }
    pub(super) fn frame_editor(&mut self, ui: &mut Ink, g: &mut Game) {
        ui.busy = true;
        ui.tip = None;
        let screen = ui.screen;
        let boxes = frames(screen, &g.options);
        for (i, name) in ["Player", "Target", "Party  ·  4 members"]
            .into_iter()
            .enumerate()
        {
            let rect = boxes[i];
            let dy = drag(ui, i, rect);
            ui.flat(rect, alpha(rgb(0x10385e), 94));
            ui.border(rect, 1.8, AQUA);
            ui.p().rect_filled(
                center(rect.center().x, rect.center().y, 194., 34.),
                5.,
                alpha(SHADE, 213),
            );
            ui.title(rect.center(), CENTER, name, 16., AQUA);
            if dy == Vec2::ZERO {
                continue;
            }
            if g.options.link_frames {
                let group = bounds(&boxes);
                let room = area(screen, group.size());
                let shift = (group.min + dy).clamp(room.min, room.max) - group.min;
                remember(screen, &mut g.options, boxes.map(|r| r.translate(shift)));
            } else {
                place(screen, &mut g.options, i, rect.translate(dy));
            }
        }
        let r = center(screen.center().x, screen.bottom() - 169., 817., 63.);
        ui.panel(r);
        ui.title(
            r.left_center() + v(20., 0.),
            LEFT,
            "Drag a highlighted frame",
            17.,
            GOLD,
        );
        let x = r.left() + 263.;
        if ui.button(
            center(x + 84., r.center().y, 165., 37.),
            if g.options.link_frames {
                "Unlink frames"
            } else {
                "Link frames"
            },
            false,
            true,
        ) {
            remember(screen, &mut g.options, boxes);
            g.options.link_frames = !g.options.link_frames
        }
        if ui.button(
            center(x + 268., r.center().y, 174., 37.),
            "Reset positions",
            false,
            true,
        ) {
            reset(&mut g.options)
        }
        if ui.button(
            center(x + 449., r.center().y, 168., 37.),
            "Lock frames",
            true,
            true,
        ) {
            self.editing = false;
            g.options.save()
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn linked_units_keep_their_spacing_when_the_monitor_changes() {
        let wide = box_at(0., 0., 3740., 1140.);
        let small = box_at(0., 0., 1600., 900.);
        let mut options = Options::default();
        let original = frames(wide, &options);
        let moved = original.map(|r| r.translate(v(2790., 296.)));
        remember(wide, &mut options, moved);
        let resized = frames(small, &options);
        assert!(small.contains_rect(bounds(&resized)));
        for i in [1, 2] {
            let gap = resized[i].min - resized[0].min;
            assert!((gap - (moved[i].min - moved[0].min)).length() < 0.001)
        }
        let mut custom = moved;
        custom[0] = original[0];
        custom[2] = original[2];
        remember(wide, &mut options, custom);
        let fallback = frames(small, &options);
        assert!(small.contains_rect(bounds(&fallback)));
        assert!(!fallback[0].intersects(fallback[1]));
        assert!((frames(wide, &options)[1].min - custom[1].min).length() < 0.001);
        reset(&mut options);
        assert_eq!(frames(wide, &options), original);
    }
    #[test]
    fn windows_and_frame_groups_fit_small_and_ultrawide_displays() {
        let mut options = Options::default();
        for (w, h) in [
            (1280, 720),
            (1366, 768),
            (1920, 1080),
            (2560, 1440),
            (3440, 1440),
            (3840, 2160),
            (5120, 1440),
            (1024, 768),
        ] {
            for pct in [0, 70, 90, 100] {
                let scale = super::super::Desktop::scale(w, h, pct);
                let screen = box_at(0., 0., w as f32 / scale, h as f32 / scale);
                assert!(screen.width() >= 1599.9 && screen.height() >= 899.9);
                for (id, b) in frames(screen, &options).into_iter().enumerate() {
                    assert!(screen.contains_rect(b));
                    place(screen, &mut options, id, b.translate(v(65535., 65535.)));
                    assert!(screen.contains_rect(frames(screen, &options)[id]));
                    options.anchors[id] = None;
                }
                let rect = resolve(screen, &options, 9, box_at(0., 0., 854., 850.));
                assert!(screen.contains_rect(rect));
            }
        }
    }
}
