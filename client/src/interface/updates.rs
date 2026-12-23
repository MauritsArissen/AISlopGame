//! Download never blocks the event loop. A server-announced stable tag takes
//! precedence over a speculative check for a newer published release.
use super::{skin::*, units::meter};
use crate::game::{Game, Mode};
use everchime_update::{Package, Staged, newer};
use std::sync::mpsc::{Receiver, channel};

enum Notice {
    Found(Option<Package>),
    Progress(u64, u64),
    Ready(Staged),
    Failed(String),
    Installed,
}
#[derive(Default)]
enum State {
    #[default]
    Idle,
    Checking,
    Current,
    Available(Package),
    Working(u64, u64),
    Installing,
    Error(String),
    Waiting,
}
#[derive(Default)]
pub struct Updates {
    state: State,
    rx: Option<Receiver<Notice>>,
    required: String,
    next: f32,
}
impl Updates {
    fn query(&mut self, required: &str) {
        self.required = required.into();
        let tag = (!required.is_empty()).then(|| required.to_owned());
        if tag.as_ref().is_some_and(|s| !newer(s)) {
            self.state = State::Waiting;
            self.rx = None;
            return;
        }
        self.state = State::Checking;
        let (tx, rx) = channel();
        self.rx = Some(rx);
        std::thread::spawn(move || {
            let result = everchime_update::check(tag.as_deref());
            let _ = tx.send(match result {
                Ok(p) => Notice::Found(p),
                Err(e) => Notice::Failed(e.to_string()),
            });
        });
    }
    fn download(&mut self, p: Package) {
        self.state = State::Working(0, p.size());
        let (tx, rx) = channel();
        self.rx = Some(rx);
        std::thread::spawn(move || {
            let result = everchime_update::download(p, |a, b| {
                let _ = tx.send(Notice::Progress(a, b));
            });
            // The new program then fetches the art it adds or changes.
            let result = result.and_then(|staged| {
                staged.prepare(|a, b| {
                    if b > 0 {
                        let _ = tx.send(Notice::Progress(a, b));
                    }
                })?;
                Ok(staged)
            });
            let _ = tx.send(match result {
                Ok(staged) => Notice::Ready(staged),
                Err(e) => Notice::Failed(e.to_string()),
            });
        });
    }
    fn tick(&mut self, g: &mut Game, quit: &mut bool) {
        if self.required != g.required
            && !matches!(self.state, State::Working(..) | State::Installing)
        {
            self.query(&g.required);
            self.next = g.time + 9.;
        }
        if matches!(self.state, State::Idle) {
            self.query(&g.required)
        }
        while let Some(notice) = self.rx.as_ref().and_then(|v| v.try_recv().ok()) {
            match notice {
                Notice::Found(Some(p)) if self.required == p.version() => self.download(p),
                Notice::Found(Some(p)) => self.state = State::Available(p),
                Notice::Found(None) => self.state = State::Current,
                Notice::Progress(a, b) => self.state = State::Working(a, b),
                Notice::Ready(staged) => {
                    if !g.required.is_empty() && g.required != staged.version() {
                        self.query(&g.required);
                        return;
                    }
                    self.state = State::Installing;
                    let (tx, rx) = channel();
                    self.rx = Some(rx);
                    g.options.save();
                    std::thread::spawn(move || {
                        let _ = tx.send(match staged.install() {
                            Ok(()) => Notice::Installed,
                            Err(e) => Notice::Failed(e.to_string()),
                        });
                    });
                }
                Notice::Installed => *quit = true,
                Notice::Failed(message) => {
                    self.state = State::Error(message);
                    self.next = g.time + 75.
                }
            }
        }
        if matches!(self.state, State::Waiting) && g.time > self.next {
            g.required.clear();
            g.reconnect();
            self.next = g.time + 9.;
            self.state = State::Current;
            self.required.clear()
        }
        if matches!(self.state, State::Error(_)) && !g.required.is_empty() && g.time > self.next {
            self.query(&g.required)
        }
    }
    pub fn show(&mut self, ui: &mut Ink, g: &mut Game, quit: &mut bool) {
        if g.link.endpoint.local() {
            return;
        }
        self.tick(g, quit);
        if g.mode != Mode::Login {
            return;
        }
        let x = ui.screen.center().x - 245.;
        let y = ui.screen.bottom() - 93.;
        if matches!(
            self.state,
            State::Working(..) | State::Installing | State::Waiting
        ) || !g.required.is_empty()
        {
            let r = center(x, ui.screen.center().y + 66., 559., 203.);
            ui.panel(r);
            let label = if self.required.is_empty() {
                "Updating Everchime".to_string()
            } else {
                format!("Realm version   {}", self.required)
            };
            ui.title(r.center_top() + v(0., 38.), CENTER, label, 24., GOLD);
            let (message, retry) = match &self.state {
                State::Working(now, total) => {
                    let bar = center(r.center().x, r.center().y + 30., 462., 25.);
                    meter(
                        ui,
                        bar,
                        *now as f32,
                        *total as f32,
                        rgb(0x3999aa),
                        rgb(0x164981),
                        &format!(
                            "{:.1} / {:.1} MiB",
                            *now as f64 / 1048576.,
                            *total as f64 / 1048576.
                        ),
                    );
                    ui.border(bar.expand(2.), 1., RIM);
                    (
                        "Downloading from the Everchime server. The game will restart.",
                        false,
                    )
                }
                State::Installing => ("Verifying the new client and restarting…", false),
                State::Error(e) => (e.as_str(), true),
                State::Waiting => (
                    "The realm is still on an older version. Waiting for the server to finish updating…",
                    false,
                ),
                _ => ("Asking the Everchime server for this version…", false),
            };
            ui.wrap(
                r.min + v(36., 74.),
                487.,
                message,
                body(17.),
                if retry { RED } else { PALE },
            );
            if retry
                && ui.button(
                    center(x, r.bottom() - 41., 162., 40.),
                    "Retry update",
                    true,
                    true,
                )
            {
                self.query(&g.required)
            }
            return;
        }
        let text = match &self.state {
            State::Checking => "Checking for updates…",
            State::Error(_) => "Check for updates",
            State::Current => "Up to date",
            State::Available(p) => {
                let title = format!("Everchime {} available", p.version());
                if g.online {
                    ui.label(
                        pt(x, y),
                        CENTER,
                        format!("{title}   ·   Waiting for realm"),
                        16.,
                        GOLD,
                    );
                } else if ui.button(
                    center(x, y, 327., 43.),
                    &format!("Install {}", p.version()),
                    true,
                    true,
                ) {
                    self.download(p.clone())
                }
                return;
            }
            _ => return,
        };
        if matches!(self.state, State::Error(_)) {
            if ui.button(center(x, y, 222., 36.), text, false, true) {
                self.query("")
            }
        } else {
            ui.label(pt(x, y), CENTER, text, 14., MUTED);
        }
    }
}
