mod input;
pub mod loader;
mod look;

use crate::{
    assets::Assets,
    content::Rules,
    game::{Game, Mode},

    net::{Endpoint, VERSION},
    options::Options,
    render::{
        Display,
        gpu::{Gpu, view},
    },
    terrain::Terrain,
};
use anyhow::{Context, Result, bail};
use std::{
    sync::Arc,
    time::{Duration, Instant},
};
use winit::{
    application::ApplicationHandler,
    dpi::LogicalSize,
    event::{DeviceEvent, DeviceId, WindowEvent},
    event_loop::{ActiveEventLoop, ControlFlow, EventLoop},
    window::{Fullscreen, Window, WindowId},
};

type Canvas = (
    Arc<Window>,
    wgpu::Surface<'static>,
    wgpu::SurfaceConfiguration,
    Gpu,
);
fn open_window(
    loop_: &ActiveEventLoop,
    attributes: winit::window::WindowAttributes,
) -> Result<Canvas> {
    let window = Arc::new(loop_.create_window(attributes)?);
    let instance = Gpu::instance();
    let surface = instance.create_surface(window.clone())?;
    let gpu = Gpu::new(&instance, Some(&surface))?;
    let size = window.inner_size();
    let mut config = surface
        .get_default_config(&gpu.adapter, size.width.max(1), size.height.max(1))
        .context("This graphics device cannot present game frames")?;
    let caps = surface.get_capabilities(&gpu.adapter);
    config.format = caps
        .formats
        .into_iter()
        .find(|f| {
            matches!(
                f,
                wgpu::TextureFormat::Bgra8Unorm | wgpu::TextureFormat::Rgba8Unorm
            )
        })
        .context("This graphics device needs an 8-bit RGB output")?;
    config.present_mode = wgpu::PresentMode::AutoVsync;
    config.desired_maximum_frame_latency = 2;
    surface.configure(&gpu.d, &config);
    Ok((window, surface, config, gpu))
}

struct Viewport {
    window: Arc<Window>,
    surface: wgpu::Surface<'static>,
    config: wgpu::SurfaceConfiguration,
    gpu: Gpu,
    display: Display,
    input: input::Input,
    fullscreen: bool,
    occluded: bool,
}
impl Viewport {
    fn create(loop_: &ActiveEventLoop, app: &App) -> Result<Self> {
        let attributes = Window::default_attributes()
            .with_title(format!("Everchime   ·   The Broken Choir     {VERSION}"))
            .with_inner_size(LogicalSize::new(1360., 765.))
            .with_min_inner_size(LogicalSize::new(928., 566.))
            .with_visible(false);
        let (window, surface, config, gpu) = open_window(loop_, attributes)?;
        let display = Display::new(&gpu, &app.assets, config.format, &app.rules, &app.terrain)?;
        if !app.hidden {
            window.set_visible(true)
        }
        Ok(Self {
            window,
            surface,
            config,
            gpu,
            display,
            input: Default::default(),
            fullscreen: false,
            occluded: false,
        })
    }
    fn configure(&mut self, w: u32, h: u32) {
        if w == 0 || h == 0 {
            return;
        }
        self.config.width = w;
        self.config.height = h;
        self.surface.configure(&self.gpu.d, &self.config);
    }
    fn paint(&mut self, g: &mut Game, r: &Rules, t: &Terrain, dt: f32) -> Result<bool> {
        if self.fullscreen != g.options.fullscreen {
            self.fullscreen = g.options.fullscreen;
            self.window
                .set_fullscreen(self.fullscreen.then_some(Fullscreen::Borderless(None)));
        }
        let output = match self.surface.get_current_texture() {
            Ok(frame) => frame,
            Err(wgpu::SurfaceError::Outdated | wgpu::SurfaceError::Lost) => {
                let size = self.window.inner_size();
                self.configure(size.width, size.height);
                return Ok(false);
            }
            Err(wgpu::SurfaceError::Timeout) => return Ok(false),
            Err(e) => bail!("Cannot draw frame. {e}"),
        };
        self.display.ui.dpi = self.window.scale_factor() as f32;
        let input = self.input.take(
            dt,
            self.display
                .ui
                .scale(self.config.width, self.config.height, &g.options),
        );
        let platform = self.display.frame(
            &self.gpu,
            &view(&output.texture),
            self.config.width,
            self.config.height,
            input,
            g,
            r,
            t,
        );
        let world_look = g.mode == Mode::World && g.online && self.display.ui.hud.drag_world;
        self.input
            .look
            .update(&self.window, world_look, self.input.focus && !self.occluded);
        self.input.output(&self.window, platform);
        self.window.pre_present_notify();
        output.present();
        Ok(true)
    }
}
struct App {
    audio: Option<crate::audio::Audio>,
    assets: Assets,
    rules: Rules,
    terrain: Terrain,
    game: Game,
    viewport: Option<Viewport>,
    at: Instant,
    next: Instant,
    started: Instant,
    hidden: bool,
    frames: u64,
    mode: Mode,
    error: Option<anyhow::Error>,
}
impl App {
    fn tick(&mut self, loop_: &ActiveEventLoop) -> Result<()> {
        let now = Instant::now();
        let Some(v) = &mut self.viewport else {
            return Ok(());
        };
        let dt = now.duration_since(self.at).as_secs_f32();
        self.at = now;
        let active = v.input.focus && !v.occluded;
        let interval = if self.hidden {
            0.01
        } else if !active {
            0.065
        } else if self.game.mode == Mode::World {
            1. / 165.
        } else {
            1. / 60.
        };
        self.next = now + Duration::from_secs_f32(interval);
        let g = &mut self.game;
        if !active {
            g.controls = Default::default();
            g.view.auto = false;
            g.cancel_cast();
            v.display.ui.hud.auto_run = false;
        }
        if active && v.display.ui.hud.drag_world && g.mode == Mode::World {
            let [x, y] = v.input.look.take();
            v.display.ui.hud.orbit(g, x, y);
        }
        g.update(dt.min(0.28), &self.rules, &self.terrain);
        if dt > 0.0001 {
            g.fps += (dt.recip().min(500.) - g.fps) * (dt * 4.).min(1.);
        }
        if self.mode != g.mode {
            if g.mode == Mode::Login || g.mode == Mode::World {
                v.display.ui.hud = Default::default();
                v.display.ui.entrance = Default::default();
                v.display.ui.ctx.memory_mut(|m| m.stop_text_input());
            }
            self.mode = g.mode;
        }
        if (self.hidden
            || (!v.occluded && v.window.inner_size().width > 0 && v.window.inner_size().height > 0))
            && v.paint(g, &self.rules, &self.terrain, dt)?
        {
            self.frames += 1;
            if self.frames == 1 && !self.hidden && !g.link.endpoint.local() {
                let assets = self.assets.clone();
                std::thread::spawn(move || {
                    if let Some(hash) = std::env::args()
                        .skip_while(|a| a != "--updated-from")
                        .nth(1)
                    {
                        let _ = everchime_update::cleanup(&hash);
                    }
                    assets.tidy();
                });
            }
        }
        if !active {
            g.controls = Default::default()
        }
        if let Some(audio) = &mut self.audio {
            audio.tick(g, &self.terrain, &self.rules, dt, active)
        }
        g.sound.clear();
        if self.hidden && self.frames >= 5 {
            println!(
                "Native surface, input and {} silent presented frames passed in {} s.",
                self.frames,
                self.started.elapsed().as_secs()
            );
            loop_.exit()
        } else if self.hidden {
            // Without a graphics card the shaders of the first frame alone
            // take minutes.
            let software = v.gpu.adapter.get_info().device_type == wgpu::DeviceType::Cpu;
            let limit = if software { 600 } else { 60 };
            if self.started.elapsed().as_secs() > limit {
                bail!(
                    "Window presented {} of five frames in {limit} s",
                    self.frames
                )
            }
        }
        if v.display.ui.quit {
            loop_.exit()
        }
        Ok(())
    }
    fn stop(&mut self, loop_: &ActiveEventLoop, e: anyhow::Error) {
        self.error = Some(e);
        loop_.exit();
    }
}
impl ApplicationHandler for App {
    fn resumed(&mut self, loop_: &ActiveEventLoop) {
        if self.viewport.is_none() {
            match Viewport::create(loop_, self) {
                Ok(v) => {
                    self.at = Instant::now();
                    self.viewport = Some(v);
                }
                Err(e) => self.stop(loop_, e),
            }
        }
    }
    fn window_event(&mut self, loop_: &ActiveEventLoop, _: WindowId, event: WindowEvent) {
        let Some(v) = &mut self.viewport else { return };
        if matches!(
            event,
            WindowEvent::Focused(false) | WindowEvent::Occluded(true) | WindowEvent::CloseRequested
        ) {
            v.display.ui.hud.drag_world = false;
            v.input.look.update(&v.window, false, false);
        }
        match event {
            WindowEvent::CloseRequested => loop_.exit(),
            WindowEvent::Resized(size) => v.configure(size.width, size.height),
            WindowEvent::Occluded(value) => v.occluded = value,
            WindowEvent::RedrawRequested => {}
            _ => {
                let ui = &v.display.ui;
                let scale = ui.scale(v.config.width, v.config.height, &self.game.options);
                v.input.event(&event, scale)
            }
        }
    }
    fn device_event(&mut self, _: &ActiveEventLoop, _: DeviceId, event: DeviceEvent) {
        if let DeviceEvent::MouseMotion { delta: (x, y) } = event
            && let Some(v) = self.viewport.as_mut()
            && v.input.focus
        {
            v.input.look.motion(x, y)
        }
    }
    fn about_to_wait(&mut self, loop_: &ActiveEventLoop) {
        if self.viewport.is_none() || loop_.exiting() {
            return;
        }
        if Instant::now() >= self.next
            && let Err(e) = self.tick(loop_)
        {
            self.stop(loop_, e);
            return;
        }
        loop_.set_control_flow(ControlFlow::WaitUntil(self.next))
    }
    fn exiting(&mut self, _: &ActiveEventLoop) {
        if let Some(v) = self.viewport.as_mut() {
            v.input.look.update(&v.window, false, v.input.focus);
        }
        if !self.hidden {
            self.game.options.save()
        }
    }
}
pub fn run(
    assets: Assets,
    rules: Rules,
    terrain: Terrain,
    endpoint: Endpoint,
    hidden: bool,
) -> Result<()> {
    let event_loop = EventLoop::new()?;
    let mut game = Game::new(endpoint);
    if !hidden {
        game.options = Options::load()
    }
    let start = Instant::now();
    let audio = if hidden
        || std::env::var_os("EVERCHIME_TEST_SILENT").is_some()
        || std::env::args().any(|a| a == "--mute")
    {
        None
    } else {
        crate::audio::Audio::start(&assets)
            .map_err(|e| eprintln!("Audio unavailable. {e}"))
            .ok()
    };
    let mut app = App {
        assets,
        rules,
        terrain,
        game,
        audio,
        viewport: None,
        at: start,
        next: start,
        started: start,
        hidden,
        frames: 0,
        mode: Mode::Login,
        error: None,
    };
    event_loop.run_app(&mut app)?;
    if let Some(e) = app.error {
        return Err(e);
    }
    Ok(())
}
