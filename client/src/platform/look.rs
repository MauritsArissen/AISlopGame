//! Relative mouse input for orbiting the game camera. OS cursor motion is
//! kept separate from egui hit testing so a drag cannot move the pointer
//! over a button or turn its release into a targeting click.
use winit::{
    dpi::PhysicalPosition,
    event::MouseButton,
    window::{CursorGrabMode, Window},
};

#[derive(Default)]
pub struct MouseLook {
    pub grabbed: bool,
    held: u8,
    anchor: PhysicalPosition<f64>,
    pub pointer: PhysicalPosition<f64>,
    delta: [f64; 2],
    distance: f64,
    pub rotated: bool,
    confined: bool,
}
impl MouseLook {
    pub fn button(&mut self, button: MouseButton, pressed: bool) {
        let bit = match button {
            MouseButton::Left => 1,
            MouseButton::Right => 2,
            _ => return,
        };
        if pressed {
            if self.held == 0 {
                self.anchor = self.pointer;
                self.rotated = false;
                self.delta = [0.; 2];
                self.distance = 0.;
            }
            self.held |= bit;
        } else {
            self.held &= !bit;
        }
    }
    pub fn motion(&mut self, dx: f64, dy: f64) {
        if self.held == 0 || !dx.is_finite() || !dy.is_finite() {
            return;
        }
        self.distance += dx.hypot(dy);
        self.delta[0] += dx;
        self.delta[1] += dy;
        if self.distance >= 4. {
            self.rotated = true;
        }
    }
    pub fn take(&mut self) -> [f32; 2] {
        if !self.grabbed || !self.rotated {
            return [0.; 2];
        }
        std::mem::take(&mut self.delta).map(|d| d as f32)
    }
    pub fn update(&mut self, window: &Window, want: bool, focus: bool) {
        let want = want && focus && self.held != 0;
        if want && !self.grabbed {
            self.grabbed = true;
            window.set_cursor_visible(false);
            self.confined = window.set_cursor_grab(CursorGrabMode::Locked).is_err();
            if self.confined {
                let _ = window.set_cursor_grab(CursorGrabMode::Confined);
            }
        }
        if self.grabbed && !want {
            self.grabbed = false;
            let _ = window.set_cursor_grab(CursorGrabMode::None);
            if focus {
                let _ = window.set_cursor_position(self.anchor);
                self.pointer = self.anchor;
            }
            window.set_cursor_visible(true);
            self.delta = [0.; 2];
        }
        if self.grabbed && self.confined {
            // Windows provides confinement. Raw device deltas still work at
            // the screen edge. Re-center the hidden OS cursor when necessary.
            let size = window.inner_size();
            let center =
                PhysicalPosition::new(f64::from(size.width / 2), f64::from(size.height / 2));
            if (self.pointer.x - center.x).abs() > size.width as f64 * 0.33
                || (self.pointer.y - center.y).abs() > size.height as f64 * 0.33
            {
                let _ = window.set_cursor_position(center);
            }
        }
        if !focus {
            *self = Self::default();
        }
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn both_buttons_keep_the_first_anchor_and_consume_deltas_once() {
        let mut m = MouseLook {
            pointer: PhysicalPosition::new(378., 502.),
            ..Default::default()
        };
        m.button(MouseButton::Left, true);
        m.grabbed = true;
        m.motion(1., 1.);
        assert!(!m.rotated);
        m.pointer = PhysicalPosition::new(154., 100.);
        m.button(MouseButton::Right, true);
        m.motion(90., -38.);
        m.button(MouseButton::Left, false);
        assert!(m.rotated && m.held != 0);
        assert_eq!(m.anchor, PhysicalPosition::new(378., 502.));
        assert_eq!(m.take(), [91., -37.]);
        assert_eq!(m.take(), [0., 0.]);
        m.button(MouseButton::Right, false);
        assert_eq!(m.held, 0);
        m.button(MouseButton::Right, true);
        assert!(!m.rotated);
    }
}
