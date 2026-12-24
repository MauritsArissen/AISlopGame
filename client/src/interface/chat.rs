//! What people say to each other, over the world in the lower left corner.
use super::{hud::Hud, layout, skin::*};
use crate::game::Game;
use egui::Key;

/// What goes over each channel and the name on its button.
const CHANNELS: [(&str, &str); 3] = [("world", "World"), ("local", "Nearby"), ("party", "Party")];
const TEXT: f32 = 14.5;
/// Height of the line somebody types on.
const LINE: f32 = 32.;

impl Hud {
    pub(super) fn whisper(&mut self, name: &str) {
        self.chat = format!("/w {name} ");
        self.chatting = true;
        self.focus_chat = true;
        self.chat_offset = 0;
    }
    /// The corner next to the hero. On a small sheet it moves up instead,
    /// because the bars need the whole width.
    fn corner(screen: Rect) -> Rect {
        let free = screen.center().x - layout::APART - layout::UNIT.x - 34.;
        let (w, bottom) = if free >= 270. {
            (free.min(380.), screen.bottom() - 18.)
        } else {
            (330., screen.bottom() - 262.)
        };
        let h = if free >= 270. { 184. } else { 128. };
        box_at(22., bottom - h, w, h)
    }
    pub fn chat_bar(&mut self, ui: &mut Ink, g: &mut Game) {
        let compact = Self::corner(ui.screen);
        let expanded = Rect::from_min_max(compact.min - v(0., 84.), compact.max);
        let show = self.chatting
            || !ui.busy
                && !self.drag_world
                && ui.under(if self.chat_expanded {
                    expanded
                } else {
                    compact
                });
        self.chat_expanded = show;
        let log = if show { expanded } else { compact };
        // Words float over the world. A sheet slides under them for whoever
        // wants to read back or say something.
        if show {
            ui.leather(log, Color::from_white_alpha(226), Color::from_white_alpha(246));
            ui.border(log.expand(1.), 1.2, BRASS);
        } else {
            ui.haze(log.expand2(v(70., 50.)), 120., 130);
        }
        // The words keep their place when the sheet appears, or a name would
        // slip away from under the pointer.
        let floor = log.bottom() - LINE - 12.;
        if !show {
            let at = pt(log.left() + 9., log.bottom() - LINE * 0.5 - 6.);
            ui.edged(at, LEFT, "Enter to chat", body(13.), alpha(MUTED, 190));
        }
        let clip = ui.p().with_clip_rect(Rect::from_min_max(
            log.min + v(4., 4.),
            pt(log.right() - 4., floor + 2.),
        ));
        let mut y = floor;
        for entry in g.notices.iter().rev().skip(self.chat_offset) {
            let c = match entry.kind.as_str() {
                "world" => Color::WHITE,
                "party" => AQUA,
                "whisper" => rgb(0xe9a7ff),
                "quest" | "level" | "announce" => GOLD,
                "loot" => GREEN,
                "warden" | "emote" => rgb(0xffb08a),
                _ => PALE,
            };
            let badge = if entry.master { "[GM] " } else { "" };
            let prefix = format!("[{}] {badge}", entry.label());
            let line = if let Some(contact) = &entry.contact {
                format!("{prefix}{contact}   {}", entry.text)
            } else {
                entry.text.clone()
            };
            let galley = clip.layout(line, body(TEXT), c, log.width() - 18.);
            let latest = y == floor;
            y -= galley.size().y + 3.;
            if !latest && y < log.top() + 5. {
                break;
            }
            let top = pt(log.left() + 9., y);
            for shift in [v(1., 1.), v(-1., 0.), v(0., -1.)] {
                let ink = Color::from_black_alpha(if show { 120 } else { 190 });
                clip.galley_with_override_text_color(top + shift, galley.clone(), ink);
            }
            clip.galley(top, galley, c);
            if let Some(contact) = &entry.contact
                && contact != &g.snapshot.me.name
                && y >= log.top() + 4.
            {
                let left = clip.layout_no_wrap(prefix, body(TEXT), c).size().x;
                let size = clip
                    .layout_no_wrap(contact.to_owned(), body(TEXT), c)
                    .size();
                let rect = Rect::from_min_size(top + v(left, 0.), size);
                let name = ui.sense(rect, false);
                #[cfg(test)]
                SEEN.with_borrow_mut(|v| v.push((format!("from {contact}"), rect)));
                let c = if name.hovered() { GOLD } else { alpha(c, 125) };
                ui.line(rect.left_bottom(), rect.right_bottom(), 1., c);
                if name.clicked() {
                    self.whisper(contact)
                }
            }
        }
        if show && ui.under(log) {
            let scroll = ui.ui.input(|i| i.raw_scroll_delta.y);
            if scroll != 0. {
                self.chat_offset = (self.chat_offset as i32 + scroll.signum() as i32 * 3)
                    .clamp(0, g.notices.len().saturating_sub(1) as i32)
                    as usize
            }
            ui.block(log);
        }
        if show {
            self.speak(ui, g, log)
        }
    }
    /// The line somebody types on, with the channel in front of it.
    fn speak(&mut self, ui: &mut Ink, g: &mut Game, log: Rect) {
        let y = log.bottom() - LINE - 6.;
        let channel = box_at(log.left() + 7., y, 76., LINE);
        if ui.button(channel, CHANNELS[self.channel].1, false, true) {
            self.channel = (self.channel + 1) % CHANNELS.len()
        }
        if self.chatting
            && let Some(line) = self.prompting(ui, g)
        {
            self.chat = line;
            self.focus_chat = true;
        }
        let r = Rect::from_min_max(pt(channel.right() + 5., y), log.max - v(7., 6.));
        ui.p().rect_filled(r, 4., alpha(SHADE, 212));
        ui.border(r, 1., if self.chatting { GOLD } else { BRASS });
        let response = ui.ui.put(
            r.shrink2(v(8., 3.)),
            egui::TextEdit::singleline(&mut self.chat)
                .id_salt("say")
                .desired_width(r.width() - 16.)
                .font(body(TEXT))
                .frame(false)
                .vertical_align(egui::Align::Center)
                .hint_text("Press Enter to chat")
                .lock_focus(true)
                .char_limit(200),
        );
        if self.focus_chat {
            response.request_focus();
            if let Some(mut state) = egui::TextEdit::load_state(ui.ui.ctx(), response.id) {
                state
                    .cursor
                    .set_char_range(Some(egui::text::CCursorRange::one(
                        egui::text::CCursor::new(self.chat.chars().count()),
                    )));
                state.store(ui.ui.ctx(), response.id);
            }
            self.focus_chat = false;
            self.chatting = true
        } else if response.lost_focus() {
            if ui.ui.input(|i| i.key_pressed(Key::Enter)) {
                g.chat(&self.chat, CHANNELS[self.channel].0);
                self.chat.clear();
                self.chat_offset = 0;
            }
            self.chatting = false
        } else if response.has_focus() {
            self.chatting = true
        }
    }
    /// Where the suggestions stand: on top of the line.
    pub(super) fn speech(&self, screen: Rect) -> Rect {
        let log = Self::corner(screen);
        Rect::from_min_max(pt(log.left(), log.bottom() - LINE - 12.), log.max)
    }
}
