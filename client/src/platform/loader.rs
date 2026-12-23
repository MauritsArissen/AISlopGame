//! The first start of a new game. The program is small and arrives without
//! its art. This window fetches what is missing and then starts the game.
use super::{input::Input, open_window};
use crate::{
    interface::skin::*,
    net::VERSION,
    render::gpu::{Gpu, view},
    render::gui::Painter,
};
use anyhow::{Context as _, Result};
use everchime_update::content::Content;
use std::{
    sync::{
        Arc,
        mpsc::{Receiver, channel},
    },
    time::{Duration, Instant},
};
use winit::{
    application::ApplicationHandler,
    dpi::LogicalSize,
    event::WindowEvent,
    event_loop::{ActiveEventLoop, ControlFlow, EventLoop},
    window::{Window, WindowId},
};

const SIZE: [f32; 2] = [640., 336.];

enum Notice {
    Progress(u64, u64),
    Done(Box<Content>, Result<()>),
}
#[derive(Default)]
struct Status {
    done: u64,
    total: u64,
    /// Bytes per second, averaged over the last few seconds.
    speed: f64,
    error: String,
}
#[derive(PartialEq, Clone, Copy)]
enum Press {
    None,
    Retry,
    Quit,
}

fn megabytes(n: u64) -> f64 {
    n as f64 / 1048576.
}
fn button(ui: &mut egui::Ui, r: Rect, label: &str, main: bool) -> bool {
    let res = ui
        .interact(r, ui.id().with(label), egui::Sense::click())
        .on_hover_cursor(egui::CursorIcon::PointingHand);
    let p = ui.painter();
    p.rect_filled(r, 4, rgb(if res.hovered() { 0x7a4a24 } else { 0x4b2d1c }));
    p.rect_stroke(
        r,
        4,
        (1.4, if main { GOLD } else { BRASS }),
        StrokeKind::Inside,
    );
    p.text(r.center(), CENTER, label, body(17.), WHITE);
    res.clicked()
}
fn draw(ui: &mut egui::Ui, s: &Status) -> Press {
    let r = ui.max_rect();
    let shade = |ui: &egui::Ui, r: Rect, top: Color, bottom: Color| {
        let mut m = Mesh::default();
        for (p, c) in [
            (r.left_top(), top),
            (r.right_top(), top),
            (r.right_bottom(), bottom),
            (r.left_bottom(), bottom),
        ] {
            m.colored_vertex(p, c);
        }
        m.indices.extend([0, 1, 2, 0, 2, 3]);
        ui.painter().add(m);
    };
    shade(ui, r, rgb(0x223148), rgb(0x0b0e17));
    shade(
        ui,
        box_at(r.left(), r.top(), r.width(), 120.),
        alpha(rgb(0x8a5a36), 90),
        Color::TRANSPARENT,
    );
    let p = ui.painter();
    p.rect_stroke(r.shrink(7.), 3, (1.4, RIM), StrokeKind::Inside);
    p.rect_stroke(
        r.shrink(11.),
        3,
        (1., alpha(BRASS, 170)),
        StrokeKind::Inside,
    );
    let x = r.center().x;
    p.text(pt(x, r.top() + 72.), CENTER, "Everchime", serif(46.), GOLD);
    p.text(
        pt(x, r.top() + 111.),
        CENTER,
        format!("The Broken Choir   ·   {VERSION}"),
        body(15.),
        MUTED,
    );
    let failed = !s.error.is_empty();
    let line = if failed {
        s.error.as_str()
    } else if s.total == 0 {
        "Looking at what this computer already has…"
    } else {
        "Fetching the world of Everchime. Later updates only fetch what changed."
    };
    let text = p.layout(
        line.into(),
        body(16.),
        if failed { RED } else { PALE },
        r.width() - 90.,
    );
    p.galley(
        pt(
            x - text.size().x * 0.5,
            r.top() + 166. - text.size().y * 0.5,
        ),
        text,
        PALE,
    );
    let bar = center(x, r.top() + 214., r.width() - 96., 24.);
    p.rect_filled(bar.expand(2.), 2, SHADE);
    p.rect_filled(bar, 0, rgb(0x16141c));
    if s.total > 0 {
        let part = (s.done as f64 / s.total as f64).clamp(0., 1.) as f32;
        let fill = box_at(bar.left(), bar.top(), bar.width() * part, bar.height());
        shade(ui, fill, rgb(0x3999aa), rgb(0x164981));
    }
    let p = ui.painter();
    p.rect_stroke(bar.expand(2.), 2, (1.2, RIM), StrokeKind::Inside);
    if s.total > 0 {
        let mut text = format!(
            "{:.0} of {:.0} MB",
            megabytes(s.done),
            megabytes(s.total).max(1.)
        );
        if s.speed > 1e4 && !failed {
            text += &format!("   ·   {:.1} MB/s", s.speed / 1048576.);
        }
        p.text(bar.center(), CENTER, text, body(14.5), WHITE);
    }
    let y = r.bottom() - 52.;
    if failed {
        if button(ui, center(x - 88., y, 160., 38.), "Try again", true) {
            return Press::Retry;
        }
        if button(ui, center(x + 88., y, 160., 38.), "Quit", false) {
            return Press::Quit;
        }
    } else if button(ui, center(x, y, 160., 38.), "Quit", false) {
        return Press::Quit;
    }
    Press::None
}
fn screen(ctx: &Context, input: egui::RawInput, s: &Status) -> (egui::FullOutput, Press) {
    let mut press = Press::None;
    let out = ctx.run(input, |ctx| {
        egui::CentralPanel::default()
            .frame(egui::Frame::NONE)
            .show(ctx, |ui| press = draw(ui, s));
    });
    (out, press)
}

struct Pane {
    window: Arc<Window>,
    surface: wgpu::Surface<'static>,
    config: wgpu::SurfaceConfiguration,
    gpu: Gpu,
    painter: Painter,
    input: Input,
}
struct Loader {
    ctx: Context,
    pane: Option<Pane>,
    status: Status,
    rx: Receiver<Notice>,
    idle: Option<Box<Content>>,
    mark: (Instant, u64),
    ready: bool,
    hidden: bool,
    error: Option<anyhow::Error>,
}
fn work(mut content: Box<Content>) -> Receiver<Notice> {
    let (tx, rx) = channel();
    std::thread::spawn(move || {
        let result = content.fetch(&mut |a, b| {
            let _ = tx.send(Notice::Progress(a, b));
        });
        let _ = tx.send(Notice::Done(content, result));
    });
    rx
}
impl Loader {
    fn tick(&mut self, loop_: &ActiveEventLoop) -> Result<()> {
        while let Ok(notice) = self.rx.try_recv() {
            match notice {
                Notice::Progress(a, b) => (self.status.done, self.status.total) = (a, b),
                Notice::Done(_, Ok(())) => {
                    self.ready = true;
                    loop_.exit();
                    return Ok(());
                }
                Notice::Done(_, Err(e)) if self.hidden => return Err(e),
                Notice::Done(content, Err(e)) => {
                    self.status.error = e.to_string();
                    self.idle = Some(content);
                }
            }
        }
        let (at, bytes) = self.mark;
        let seconds = at.elapsed().as_secs_f64();
        if seconds > 1. {
            let now = self.status.done.saturating_sub(bytes) as f64 / seconds;
            let s = &mut self.status.speed;
            *s = if *s == 0. { now } else { *s * 0.7 + now * 0.3 };
            self.mark = (Instant::now(), self.status.done);
        }
        let Some(p) = &mut self.pane else {
            return Ok(());
        };
        let (w, h) = (p.config.width, p.config.height);
        let output = match p.surface.get_current_texture() {
            Ok(frame) => frame,
            Err(wgpu::SurfaceError::Timeout) => return Ok(()),
            Err(wgpu::SurfaceError::Outdated | wgpu::SurfaceError::Lost) => {
                p.surface.configure(&p.gpu.d, &p.config);
                return Ok(());
            }
            Err(e) => return Err(e.into()),
        };
        let scale = p.window.scale_factor() as f32;
        let (mut out, press) = screen(&self.ctx, p.input.take(0.03, scale), &self.status);
        let platform = std::mem::take(&mut out.platform_output);
        p.painter
            .finish(&p.gpu, &self.ctx, out, w, h, &view(&output.texture));
        p.input.output(&p.window, platform);
        output.present();
        match press {
            Press::Quit => loop_.exit(),
            Press::Retry => {
                if let Some(content) = self.idle.take() {
                    self.status = Status::default();
                    self.mark = (Instant::now(), 0);
                    self.rx = work(content);
                }
            }
            Press::None => (),
        }
        Ok(())
    }
}
impl ApplicationHandler for Loader {
    fn resumed(&mut self, loop_: &ActiveEventLoop) {
        if self.pane.is_some() {
            return;
        }
        let attributes = Window::default_attributes()
            .with_title("Everchime")
            .with_inner_size(LogicalSize::new(SIZE[0], SIZE[1]))
            .with_resizable(false)
            .with_visible(false);
        match open_window(loop_, attributes) {
            Ok((window, surface, config, gpu)) => {
                let painter = Painter::new(&gpu, config.format);
                window.set_visible(!self.hidden);
                self.pane = Some(Pane {
                    window,
                    surface,
                    config,
                    gpu,
                    painter,
                    input: Default::default(),
                });
            }
            Err(e) => {
                self.error = Some(e);
                loop_.exit()
            }
        }
    }
    fn window_event(&mut self, loop_: &ActiveEventLoop, _: WindowId, event: WindowEvent) {
        let Some(p) = &mut self.pane else { return };
        match event {
            WindowEvent::CloseRequested => loop_.exit(),
            WindowEvent::Resized(size) if size.width > 0 && size.height > 0 => {
                (p.config.width, p.config.height) = (size.width, size.height);
                p.surface.configure(&p.gpu.d, &p.config);
            }
            _ => p.input.event(&event, p.window.scale_factor() as f32),
        }
    }
    fn about_to_wait(&mut self, loop_: &ActiveEventLoop) {
        if let Err(e) = self.tick(loop_) {
            self.error = Some(e);
            loop_.exit();
        }
        loop_.set_control_flow(ControlFlow::WaitUntil(
            Instant::now() + Duration::from_millis(30),
        ))
    }
}
/// Fetch the missing art. True when the game can start.
pub fn run(content: Content, hidden: bool) -> Result<bool> {
    let ctx = Context::default();
    typefaces(&ctx);
    let mut loader = Loader {
        ctx,
        pane: None,
        status: Status::default(),
        rx: work(Box::new(content)),
        idle: None,
        mark: (Instant::now(), 0),
        ready: false,
        hidden,
        error: None,
    };
    EventLoop::new()?.run_app(&mut loader)?;
    match loader.error {
        Some(e) => Err(e).context("The download window could not open"),
        None => Ok(loader.ready),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::render::gpu::Target;

    fn frame(ctx: &Context, s: &Status, events: Vec<egui::Event>) -> (egui::FullOutput, Press) {
        let input = egui::RawInput {
            screen_rect: Some(box_at(0., 0., SIZE[0], SIZE[1])),
            events,
            ..Default::default()
        };
        screen(ctx, input, s)
    }
    #[test]
    fn a_failed_download_can_be_tried_again() {
        let ctx = Context::default();
        typefaces(&ctx);
        let mut s = Status {
            done: 5 << 20,
            total: 9 << 20,
            ..Default::default()
        };
        let click = |s: &Status, x: f32| {
            let pos = pt(SIZE[0] * 0.5 + x, SIZE[1] - 52.);
            let button = |pressed| egui::Event::PointerButton {
                pos,
                button: egui::PointerButton::Primary,
                pressed,
                modifiers: Default::default(),
            };
            frame(&ctx, s, vec![egui::Event::PointerMoved(pos)]);
            frame(&ctx, s, vec![button(true)]);
            frame(&ctx, s, vec![button(false)]).1
        };
        assert!(click(&s, 0.) == Press::Quit);
        assert!(click(&s, -110.) == Press::None);
        s.error = "Unable to reach the Everchime download server".into();
        assert!(click(&s, -110.) == Press::Retry);
        assert!(click(&s, 110.) == Press::Quit);
    }
    /// EVERCHIME_LOADER_PROOF=folder keeps a picture of both states.
    #[test]
    #[ignore = "needs a graphics adapter"]
    fn pictures_of_the_loader() -> Result<()> {
        let dir = std::path::PathBuf::from(std::env::var_os("EVERCHIME_LOADER_PROOF").unwrap());
        let gpu = Gpu::new(&Gpu::instance(), None)?;
        for (name, error) in [
            ("loading", ""),
            ("failed", "Unable to reach the Everchime download server"),
        ] {
            let ctx = Context::default();
            typefaces(&ctx);
            let s = Status {
                done: 97 << 20,
                total: 251 << 20,
                speed: 11.4 * 1048576.,
                error: error.into(),
            };
            let (w, h) = (SIZE[0] as u32, SIZE[1] as u32);
            let target = Target::new(&gpu, w, h);
            let mut painter = Painter::new(&gpu, crate::render::gpu::FORMAT);
            for _ in 0..2 {
                let (out, _) = frame(&ctx, &s, vec![]);
                painter.finish(&gpu, &ctx, out, w, h, &target.image);
            }
            gpu.capture(target.texture(), &dir.join(format!("{name}.png")))?;
        }
        Ok(())
    }
}
