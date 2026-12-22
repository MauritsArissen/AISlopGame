use super::{Hero, Item};
use crate::interface::skin::*;
pub(super) fn preview(
    ui: &mut Ink,
    p: &Hero,
    id: &str,
    item: &Item,
    at: Pos2,
    angle: &mut f32,
    entire: &mut bool,
) {
    let mut look = p.look();
    if let Some(c) = item.c {
        look.class = c
    }
    let right = at + v(267., 0.);
    let set = !item.set.is_empty();
    if set
        && ui.button(
            Rect::from_min_size(right + v(87., 0.), v(136., 35.)),
            if *entire { "One piece" } else { "Entire set" },
            *entire,
            true,
        )
    {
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
    let image = Rect::from_min_size(at, v(248., 286.));
    ui.gradient(image, rgb(0x313e52), SHADE, false);
    super::super::stylist::rotate(ui, image, angle);
    let texture = ui.requests.request(&look, Some(*angle));
    ui.p().image(texture, image, UV, Color::WHITE);
    ui.border(image, 1.3, BRASS);

    ui.title(
        right + v(0., 18.),
        LEFT,
        if full { "Set" } else { slot_name(&item.slot) },
        19.,
        GOLD,
    );
    if look.class != p.c {
        ui.label(
            right + v(0., 51.),
            LEFT,
            format!("{} model", ui.rules.classes[look.class].name),
            15.,
            GOLD,
        );
    } else {
        ui.label(
            right + v(0., 51.),
            LEFT,
            "Change from equipped gear",
            15.,
            MUTED,
        );
        let before = ui.rules.outfit(&p.gear);
        for (i, key) in [
            "Health",
            "Strength",
            "Armor",
            "Bag slots",
            "Agility",
            "Intellect",
        ]
        .into_iter()
        .enumerate()
        {
            let delta = after[i] as i64 - before[i] as i64;
            let pos = right + v(0., 76. + i as f32 * 20.);
            ui.label(pos, LEFT, key, 15., PALE);
            ui.label(
                pos + v(213., 0.),
                RIGHT,
                format!("{delta:+}"),
                16.,
                if delta > 0 {
                    GREEN
                } else if delta < 0 {
                    RED
                } else {
                    MUTED
                },
            );
        }
        ui.label(
            right + v(0., 200.),
            LEFT,
            "Includes set bonuses",
            14.,
            MUTED,
        );
    }
    ui.rule(right.x, right.y + 216., 220.);
    ui.label(
        right + v(109., 246.),
        CENTER,
        "‹  Drag to rotate  ›",
        15.,
        PALE,
    );
    ui.label(right + v(109., 271.), CENTER, "Preview only", 14., MUTED);
}
