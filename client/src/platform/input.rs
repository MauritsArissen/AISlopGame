//! Convert window events into logical UI coordinates. The game reads the same
//! key edges and pointer state as text fields and draggable character previews.
use egui::{Event, Key, Modifiers, MouseWheelUnit, OutputCommand, PointerButton, Pos2, RawInput};
use winit::{
    event::{ElementState, MouseButton, MouseScrollDelta, WindowEvent},
    keyboard::{KeyCode, PhysicalKey},
    window::{CursorIcon, Window},
};

fn key(code: KeyCode) -> Option<Key> {
    use KeyCode as K;
    Some(match code {
        K::Escape => Key::Escape,
        K::Enter | K::NumpadEnter => Key::Enter,
        K::Backspace => Key::Backspace,
        K::Delete => Key::Delete,
        K::Tab => Key::Tab,
        K::Space => Key::Space,
        K::Home => Key::Home,
        K::End => Key::End,
        K::Insert => Key::Insert,
        K::PageUp => Key::PageUp,
        K::PageDown => Key::PageDown,
        K::ArrowUp => Key::ArrowUp,
        K::ArrowDown => Key::ArrowDown,
        K::ArrowRight => Key::ArrowRight,
        K::ArrowLeft => Key::ArrowLeft,
        K::KeyA => Key::A,
        K::KeyB => Key::B,
        K::KeyC => Key::C,
        K::KeyD => Key::D,
        K::KeyE => Key::E,
        K::KeyF => Key::F,
        K::KeyG => Key::G,
        K::KeyH => Key::H,
        K::KeyI => Key::I,
        K::KeyJ => Key::J,
        K::KeyK => Key::K,
        K::KeyL => Key::L,
        K::KeyM => Key::M,
        K::KeyN => Key::N,
        K::KeyO => Key::O,
        K::KeyP => Key::P,
        K::KeyQ => Key::Q,
        K::KeyR => Key::R,
        K::KeyS => Key::S,
        K::KeyT => Key::T,
        K::KeyU => Key::U,
        K::KeyV => Key::V,
        K::KeyW => Key::W,
        K::KeyX => Key::X,
        K::KeyY => Key::Y,
        K::KeyZ => Key::Z,
        K::Digit0 | K::Numpad0 => Key::Num0,
        K::Digit1 | K::Numpad1 => Key::Num1,
        K::Digit2 | K::Numpad2 => Key::Num2,
        K::Digit3 | K::Numpad3 => Key::Num3,
        K::Digit4 | K::Numpad4 => Key::Num4,
        K::Digit5 | K::Numpad5 => Key::Num5,
        K::Digit6 | K::Numpad6 => Key::Num6,
        K::Digit7 | K::Numpad7 => Key::Num7,
        K::Digit8 | K::Numpad8 => Key::Num8,
        K::Digit9 | K::Numpad9 => Key::Num9,
        K::F1 => Key::F1,
        K::F2 => Key::F2,
        K::F3 => Key::F3,
        K::F4 => Key::F4,
        K::F5 => Key::F5,
        K::Backquote => Key::Backtick,
        K::NumLock => Key::F13,
        K::F10 => Key::F10,
        K::F11 => Key::F11,
        K::F12 => Key::F12,
        _ => return None,
    })
}
pub struct Input {
    pub look: super::look::MouseLook,
    raw: RawInput,
    pos: Pos2,
    inside: bool,
    last_scale: f32,
    pub focus: bool,
    clipboard: Option<arboard::Clipboard>,
    start: std::time::Instant,
}
impl Default for Input {
    fn default() -> Self {
        Self {
            raw: Default::default(),
            look: Default::default(),
            pos: Pos2::ZERO,
            inside: false,
            last_scale: 1.,
            focus: true,
            clipboard: None,
            start: std::time::Instant::now(),
        }
    }
}
impl Input {
    fn sync_scale(&mut self, scale: f32) {
        if self.last_scale == scale || self.look.grabbed {
            return;
        }
        self.last_scale = scale;
        if self.inside && self.focus {
            self.pos = egui::pos2(
                self.look.pointer.x as f32 / scale,
                self.look.pointer.y as f32 / scale,
            );
            self.raw.events.push(Event::PointerMoved(self.pos));
        }
    }
    pub fn event(&mut self, ev: &WindowEvent, scale: f32) {
        self.sync_scale(scale);
        let modifiers = self.raw.modifiers;
        let dest = &mut self.raw.events;
        match ev {
            WindowEvent::Focused(focus) => {
                self.focus = *focus;
                if !*focus {
                    self.inside = false;
                    self.raw.modifiers = Modifiers::default();
                    dest.push(Event::PointerGone)
                }
                dest.push(Event::WindowFocused(*focus))
            }
            WindowEvent::ModifiersChanged(m) => {
                let m = m.state();
                self.raw.modifiers = Modifiers {
                    alt: m.alt_key(),
                    ctrl: m.control_key(),
                    shift: m.shift_key(),
                    mac_cmd: cfg!(target_os = "macos") && m.super_key(),
                    command: if cfg!(target_os = "macos") {
                        m.super_key()
                    } else {
                        m.control_key()
                    },
                };
            }
            WindowEvent::CursorMoved { position, .. } => {
                self.look.pointer = *position;
                if self.look.grabbed {
                    return;
                }
                self.inside = true;
                self.pos = egui::pos2(position.x as f32 / scale, position.y as f32 / scale);
                dest.push(Event::PointerMoved(self.pos));
            }
            WindowEvent::CursorLeft { .. } if !self.look.grabbed => {
                self.inside = false;
                dest.push(Event::PointerGone)
            }
            WindowEvent::MouseInput { state, button, .. } => {
                self.look.button(*button, *state == ElementState::Pressed);
                let button = match button {
                    MouseButton::Left => PointerButton::Primary,
                    MouseButton::Right => PointerButton::Secondary,
                    MouseButton::Middle => PointerButton::Middle,
                    _ => return,
                };
                dest.push(Event::PointerButton {
                    pos: self.pos,
                    button,
                    pressed: *state == ElementState::Pressed,
                    modifiers,
                })
            }
            WindowEvent::MouseWheel { delta, .. } => {
                let delta = match delta {
                    MouseScrollDelta::LineDelta(x, y) => egui::vec2(*x, *y) * 36.,
                    MouseScrollDelta::PixelDelta(pos) => {
                        egui::vec2(pos.x as f32, pos.y as f32) / scale
                    }
                };
                dest.push(Event::MouseWheel {
                    unit: MouseWheelUnit::Point,
                    delta,
                    modifiers,
                });
            }
            WindowEvent::KeyboardInput { event, .. } => {
                let pressed = event.state == ElementState::Pressed;
                if let PhysicalKey::Code(code) = event.physical_key
                    && let Some(key) = key(code)
                {
                    if pressed && modifiers.command && !modifiers.alt {
                        match key {
                            Key::C => dest.push(Event::Copy),
                            Key::X => dest.push(Event::Cut),
                            Key::V => {
                                if self.clipboard.is_none() {
                                    self.clipboard = arboard::Clipboard::new().ok()
                                }
                                if let Some(text) =
                                    self.clipboard.as_mut().and_then(|v| v.get_text().ok())
                                {
                                    dest.push(Event::Paste(text.chars().take(512).collect()))
                                }
                            }
                            _ => {}
                        }
                    }
                    dest.push(Event::Key {
                        key,
                        physical_key: Some(key),
                        pressed,
                        repeat: event.repeat,
                        modifiers,
                    });
                }
                if pressed
                    && (!modifiers.command || modifiers.alt)
                    && let Some(s) = &event.text
                    && !s.chars().any(|c| c.is_control())
                {
                    dest.push(Event::Text(s.to_string()))
                }
            }
            _ => {}
        }
    }
    pub fn take(&mut self, dt: f32, scale: f32) -> RawInput {
        self.sync_scale(scale);
        self.raw.focused = self.focus;
        self.raw.predicted_dt = dt.clamp(1. / 300., 0.15);
        self.raw.time = Some(self.start.elapsed().as_secs_f64());
        self.raw.take()
    }
    pub fn output(&mut self, window: &Window, o: egui::PlatformOutput) {
        use egui::CursorIcon as Icon;
        let cursor = match o.cursor_icon {
            Icon::Text => CursorIcon::Text,
            Icon::PointingHand => CursorIcon::Pointer,
            Icon::Crosshair => CursorIcon::Crosshair,
            Icon::Grab => CursorIcon::Grab,
            Icon::Grabbing => CursorIcon::Grabbing,
            Icon::ResizeHorizontal => CursorIcon::EwResize,
            _ => CursorIcon::Default,
        };
        if !self.look.grabbed {
            window.set_cursor_visible(!self.focus || o.cursor_icon != Icon::None);
        }
        window.set_cursor(cursor);
        for cmd in o.commands {
            if let OutputCommand::CopyText(text) = cmd {
                if self.clipboard.is_none() {
                    self.clipboard = arboard::Clipboard::new().ok()
                }
                if let Some(cb) = &mut self.clipboard {
                    let _ = cb.set_text(text);
                }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn cursor_tracks_a_scale_change_without_mouse_motion() {
        let mut input = Input {
            inside: true,
            ..Default::default()
        };
        input.look.pointer = winit::dpi::PhysicalPosition::new(768., 432.);
        let first = input.take(0.016, 1.5);
        assert!(
            matches!(first.events.as_slice(),[Event::PointerMoved(p)] if *p==Pos2::new(512.,288.))
        );
        assert!(input.take(0.016, 1.5).events.is_empty());
        input.look.grabbed = true;
        assert!(input.take(0.016, 2.).events.is_empty());
        input.look.grabbed = false;
        assert_eq!(
            input.take(0.016, 2.).events,
            vec![Event::PointerMoved(Pos2::new(384., 216.))]
        );
        input.inside = false;
        assert!(input.take(0.016, 1.).events.is_empty());
    }
}
