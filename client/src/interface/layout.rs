//! Windows and frame groups use stable input ids while their screen
//! coordinates change. Store travel fractions so a move to a smaller
//! monitor can never strand a window beyond the viewport.
use super::{controller::Panel, hud::Hud, skin::*, window::RAIL};
use crate::{game::Game, options::Options};
pub(super) const PLAYER: usize = 0;
pub(super) const TARGET: usize = 1;
pub(super) const PARTY: usize = 2;
pub(super) const GEAR: usize = 3;
pub(super) const BAG: usize = 4;
pub(super) const GOODS: usize = 15;
const MARGIN: f32 = 12.;
/// The smallest sheet every window and bar has to fit on. A display is never
/// scaled so far that less than this remains.
pub const SHEET: Vec2 = v(1200., 675.);
/// How large somebody may make the interface, in percent of what suits the
/// display.
pub const SIZES: std::ops::RangeInclusive<u32> = 60..=200;
/// Size of a point in pixels. Text has to be read from the same chair on every
/// display, so a large one gets more room for the world and not only larger
/// letters. `dpi` is what Windows says about the density of the display.
pub fn scale(w: u32, h: u32, dpi: f32, percent: u32) -> f32 {
    let percent = percent.clamp(*SIZES.start(), *SIZES.end()) as f32;
    let most = most(w, h);
    (suits(w, h, dpi) * percent / 100.).max(0.5).min(most)
}
fn suits(w: u32, h: u32, dpi: f32) -> f32 {
    let fit = (w as f32 / 1600.).min(h as f32 / 900.);
    (0.46 + 0.54 * fit).max(0.92 * dpi)
}
fn most(w: u32, h: u32) -> f32 {
    (w as f32 / SHEET.x).min(h as f32 / SHEET.y).max(0.01)
}
/// The largest size, in percent, that still leaves room for every window.
pub fn largest(w: u32, h: u32, dpi: f32) -> u32 {
    let percent = most(w, h) / suits(w, h, dpi) * 100.;
    ((percent / 5.).ceil() as u32 * 5).min(*SIZES.end())
}
/// The unit frames flank the hero just above the keys, where the eyes are in a
/// fight. The party stands along the left edge.
pub(super) const UNIT: Vec2 = v(250., 64.);
/// Half the room between them, for the cast bar and what a path gathers.
pub(super) const APART: f32 = 152.;
pub(super) const MATE: Vec2 = v(200., 52.);
/// From one companion to the next, with room for what works on them.
pub(super) const PARTY_STEP: f32 = 80.;
fn base(screen: Rect, i: usize) -> Rect {
    let (x, y) = (screen.center().x, screen.bottom() - 250.);
    match i {
        PLAYER => Rect::from_min_size(pt(x - APART - UNIT.x, y), UNIT),
        TARGET => Rect::from_min_size(pt(x + APART, y), UNIT),
        _ => {
            let size = v(MATE.x, 4. * PARTY_STEP);
            let top = (screen.bottom() - 340. - size.y).clamp(20., 150.);
            Rect::from_min_size(pt(22., top), size)
        }
    }
}
/// What lies between the upper edge of the screen and the keys.
pub(super) fn room(screen: Rect) -> Rect {
    Rect::from_min_max(
        screen.min + v(22., 20.),
        pt(screen.right() - 22., screen.bottom() - 136.),
    )
}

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
/// Every window moves by its title rail, up to the button that closes it.
pub(super) fn pane(ui: &mut Ink, options: &mut Options, key: usize, base: Rect) -> Rect {
    let screen = ui.screen;
    let rect = resolve(screen, options, key, base);
    let header = Rect::from_min_size(rect.min, v(rect.width() - 44., RAIL));
    let delta = drag(ui, key, header);
    if delta != Vec2::ZERO {
        place(screen, options, key, rect.translate(delta));
        return resolve(screen, options, key, base);
    }
    // Whatever lies below the window keeps its notes to itself.
    if ui.under(rect) {
        ui.tip = None
    }
    rect
}
pub(super) fn window(ui: &mut Ink, options: &mut Options, panel: Panel, base: Rect) -> Rect {
    let key = match panel {
        Panel::Journal | Panel::Guide => 5,
        Panel::Book => 6,
        Panel::Trades | Panel::Guild => 7,
        Panel::Social => 8,
        Panel::Map => 9,
        Panel::Menu => 10,
        Panel::Talk | Panel::Mirror => 11,
        Panel::Paths => 12,
        Panel::Inspect | Panel::Dossier => 13,
        _ => return base,
    };
    pane(ui, options, key, base)
}
/// Windows open on the left, like a book taken from a shelf. The hero, the
/// minimap and the bag stay in view. No window is taller than its room.
pub(super) fn side(screen: Rect, w: f32, h: f32) -> Rect {
    let room = room(screen);
    // A window ends above the frame of the hero as long as that costs it
    // little. On a small sheet it is more use than the frame below it.
    let above = screen.bottom() - 250. - 10. - TABS - TOP;
    if above >= h * 0.86 {
        let h = h.min(above);
        let y = TOP + ((above - h) * 0.34).min(70.);
        return box_at(room.left() + 8., y, w, h);
    }
    let h = h.min(room.height() - TABS);
    let y = room.top() + ((room.height() - TABS - h) * 0.34).min(70.);
    box_at(room.left() + 8., y, w, h)
}
/// The highest a window opens.
const TOP: f32 = 14.;
/// Room for the tabs that hang from the lower edge of a window.
pub(super) const TABS: f32 = 26.;
/// A large window in the middle, clear of the keys.
pub(super) fn middle(screen: Rect, w: f32, h: f32) -> Rect {
    let room = room(screen);
    let size = v(w.min(room.width()), h.min(room.height() - TABS));
    let at = room.center() - v(0., TABS * 0.5) - size * 0.5;
    Rect::from_min_size(at, size)
}
fn frame_rects(screen: Rect, options: &Options) -> [Rect; 3] {
    std::array::from_fn(|i| resolve(screen, options, i, base(screen, i)))
}
/// The hero and the target move as a pair. The party keeps a place of its own.
fn pair(boxes: &[Rect; 3]) -> Rect {
    boxes[PLAYER].union(boxes[TARGET])
}
fn shift_pair(mut boxes: [Rect; 3], shift: Vec2) -> [Rect; 3] {
    for r in &mut boxes[..PARTY] {
        *r = r.translate(shift)
    }
    boxes
}
pub(super) fn frames(screen: Rect, options: &Options) -> [Rect; 3] {
    // Individual anchors are responsive. A linked pair instead has one
    // responsive anchor with the original spacing between the two.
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
    boxes[PARTY] = resolve(screen, options, PARTY, base(screen, PARTY));
    let group = pair(&boxes);
    let room = area(old, group.size());
    let fraction = (group.min - room.min) / room.size().max(Vec2::splat(1.));
    // A customized layout might span the full width of a second display.
    // Preserve it for later, using compact spacing until it fits again.
    if group.width() + MARGIN * 2. > screen.width()
        || group.height() + MARGIN * 2. > screen.height()
    {
        let compact = frame_rects(screen, &Options::default());
        boxes[..PARTY].copy_from_slice(&compact[..PARTY]);
    }
    let group = pair(&boxes);
    let room = area(screen, group.size());
    let shift = room.min + room.size() * fraction.clamp(Vec2::ZERO, Vec2::splat(1.)) - group.min;
    shift_pair(boxes, shift)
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
        for (i, name) in ["Player", "Target", "Party"]
            .into_iter()
            .enumerate()
        {
            let rect = boxes[i];
            let dy = drag(ui, i, rect);
            ui.flat(rect, alpha(rgb(0x10385e), 94));
            ui.border(rect, 1.8, AQUA);
            ui.p().rect_filled(
                center(rect.center().x, rect.center().y, 118., 30.),
                5.,
                alpha(SHADE, 213),
            );
            ui.title(rect.center(), CENTER, name, 16., AQUA);
            if dy == Vec2::ZERO {
                continue;
            }
            if g.options.link_frames && i != PARTY {
                let group = pair(&boxes);
                let room = area(screen, group.size());
                let shift = (group.min + dy).clamp(room.min, room.max) - group.min;
                remember(screen, &mut g.options, shift_pair(boxes, shift));
            } else {
                place(screen, &mut g.options, i, rect.translate(dy));
            }
        }
        let r = center(screen.center().x, screen.top() + 74., 817., 63.);
        ui.block(r);
        ui.slate(r, false);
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
        // A page of text is as large as before on the display it was made for.
        assert_eq!(scale(1600, 900, 1., 100), 1.);
        assert!(scale(3840, 2160, 1.5, 100) < 1.9);
        assert!(scale(1280, 720, 1., 100) * 14. > 12.);
        let wide = box_at(0., 0., 3740., 1140.);
        let small = box_at(0., 0., 1600., 900.);
        let mut options = Options::default();
        let original = frames(wide, &options);
        let moved = shift_pair(original, v(1190., -296.));
        assert_eq!(moved[PARTY], original[PARTY]);
        remember(wide, &mut options, moved);
        let resized = frames(small, &options);
        assert!(small.contains_rect(pair(&resized)));
        let gap = resized[TARGET].min - resized[PLAYER].min;
        assert!((gap - (moved[TARGET].min - moved[PLAYER].min)).length() < 0.001);
        let mut custom = moved;
        custom[PLAYER] = original[PLAYER];
        remember(wide, &mut options, custom);
        let fallback = frames(small, &options);
        assert!(small.contains_rect(pair(&fallback)));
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
            for (dpi, pct) in [(1., 100), (1.5, 100), (1., 60), (1., 150), (2.5, 200)] {
                let scale = scale(w, h, dpi, pct);
                let screen = box_at(0., 0., w as f32 / scale, h as f32 / scale);
                assert!(screen.width() >= SHEET.x - 0.1 && screen.height() >= SHEET.y - 0.1);
                let room = room(screen);
                assert!(room.height() > 500.);
                // Tabs hang below a window and never over the keys.
                let hung = |r: Rect| Rect::from_min_max(r.min, r.max + v(0., TABS));
                let free = Rect::from_min_max(pt(0., 0.), room.max + v(0., 0.1));
                for high in [420., 590., 900.] {
                    assert!(free.contains_rect(hung(side(screen, 860., high))));
                }
                assert!(room.contains_rect(middle(screen, 1400., 900.)));
                for (id, b) in frames(screen, &options).into_iter().enumerate() {
                    assert!(screen.contains_rect(b));
                    place(screen, &mut options, id, b.translate(v(65535., 65535.)));
                    assert!(screen.contains_rect(frames(screen, &options)[id]));
                    options.anchors[id] = None;
                }
                let rect = resolve(screen, &options, 9, box_at(0., 0., 854., 650.));
                assert!(screen.contains_rect(rect));
            }
        }
    }
}
