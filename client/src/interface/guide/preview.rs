use super::{Hero, Item};
use crate::interface::skin::*;
pub(super) fn preview(
    ui: &mut Ink,
    p: &Hero,
    id: &str,
    item: &Item,
    room: Rect,
    angle: &mut f32,
    entire: &mut bool,
) {
    let mut look = p.look();
    if let Some(c) = item.c {
        look.class = c
    }
    // The figure gets the whole height, the numbers stand next to it.
    let image = Rect::from_min_size(room.min, v((room.height() * 0.85).min(250.), room.height()));
    let left = image.right() + 16.;
    let width = room.right() - left;
    let set = !item.set.is_empty();
    let toggle = box_at(left, room.bottom() - 34., width, 32.);
    let label = if *entire { "Show one piece" } else { "Show the entire set" };
    if set && ui.button(toggle, label, *entire, true) {
        *entire = !*entire;
    }
    let full = set && *entire;
    if full {
        for (key, it) in &ui.rules.items {
            if it.set == item.set {
                look.gear.insert(it.slot.clone(), key.clone());
            }
        }
    }
    if (item.slot == "head" || full)
        && let Some(a) = &mut look.appearance
    {
        a.hide = false
    }
    look.gear.insert(item.slot.clone(), id.into());
    let after = ui.rules.outfit(&look.gear);
    if item.slot == "shirt" && !full {
        look.gear.remove("chest");
    }
    ui.niche(image);
    super::super::stylist::rotate(ui, image, angle);
    let texture = ui.requests.request(&look, Some(*angle));
    // The picture of a figure is as wide as it is high.
    let side = image.width().min(image.height());
    let share = side / image.height();
    let figure = if share < 1. {
        let cut = (1. - image.width() / image.height()) * 0.5;
        (image, Rect::from_min_max(pt(cut, 0.), pt(1. - cut, 1.)))
    } else {
        (image, UV)
    };
    ui.p().image(texture, figure.0, figure.1, Color::WHITE);
    ui.border(image, 1.6, BRASS);
    let foot = image.center_bottom() - v(0., 12.);
    ui.edged(foot, CENTER, "Drag to turn", body(13.), PALE);

    let name = if full { "The whole set" } else { slot_name(&item.slot) };
    ui.section(pt(left, room.top() + 8.), width, name);
    if look.class != p.c {
        let text = format!("Shown on a {}.", ui.rules.classes[look.class].name);
        ui.label(pt(left, room.top() + 32.), LEFT, text, 14., PALE);
        return;
    }
    let text = "Against what you wear";
    ui.label(pt(left, room.top() + 30.), LEFT, text, 13.5, MUTED);
    let before = ui.rules.outfit(&p.gear);
    let names = ["Health", "Strength", "Armor", "Bag slots", "Agility", "Intellect"];
    for (i, key) in names.into_iter().enumerate() {
        let delta = after[i] as i64 - before[i] as i64;
        let y = room.top() + 53. + i as f32 * 20.;
        ui.label(pt(left, y), LEFT, key, 14., PALE);
        let c = match delta {
            1.. => GREEN,
            0 => MUTED,
            _ => RED,
        };
        ui.label(pt(left + width, y), RIGHT, format!("{delta:+}"), 14.5, c);
    }
}
