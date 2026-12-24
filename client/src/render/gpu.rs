use anyhow::{Context, Result};
use std::path::Path;
use wgpu::{util::DeviceExt, *};

pub const FORMAT: TextureFormat = TextureFormat::Rgba8Unorm;
pub const DEPTH: TextureFormat = TextureFormat::Depth32Float;

pub struct Gpu {
    pub adapter: Adapter,
    pub d: Device,
    pub q: Queue,
}
impl Drop for Gpu {
    /// wgpu gives the last frame six seconds to finish and then panics. A
    /// machine without a graphics card may still be busy with the models by
    /// then, for example when a damaged picture ends the start early.
    fn drop(&mut self) {
        let _ = self.d.poll(PollType::wait_indefinitely());
    }
}
/// Times the work between two marks on the graphics card itself.
pub struct Stopwatch {
    set: QuerySet,
    buf: Buffer,
    out: Buffer,
    ballast: [Buffer; 2],
}
impl Stopwatch {
    const BALLAST: u64 = 128 << 20;
    const NEEDS: Features =
        Features::TIMESTAMP_QUERY.union(Features::TIMESTAMP_QUERY_INSIDE_ENCODERS);
    pub fn new(g: &Gpu) -> Option<Self> {
        g.d.features().contains(Self::NEEDS).then(|| Self {
            set: g.d.create_query_set(&QuerySetDescriptor {
                label: Some("Stopwatch"),
                ty: QueryType::Timestamp,
                count: 2,
            }),
            buf: g.data_buffer(
                "Ticks",
                BufferUsages::QUERY_RESOLVE | BufferUsages::COPY_SRC,
                16,
            ),
            out: g.data_buffer("Read ticks", BufferUsages::MAP_READ, 16),
            ballast: [(); 2]
                .map(|_| g.data_buffer("Ballast", BufferUsages::COPY_SRC, Self::BALLAST)),
        })
    }
    /// Milliseconds the card spent on whatever `work` submits.
    pub fn time(&self, g: &Gpu, work: impl FnOnce()) -> Result<f32> {
        // Keep the card busy until the whole frame is queued. The clock then
        // starts on work alone, without the gaps in which the card waits.
        let mut first = g.encoder();
        for i in 0..64 {
            let [a, b] = [&self.ballast[i % 2], &self.ballast[1 - i % 2]];
            first.copy_buffer_to_buffer(a, 0, b, 0, Self::BALLAST);
        }
        first.write_timestamp(&self.set, 0);
        g.q.submit([first.finish()]);
        work();
        let mut last = g.encoder();
        last.write_timestamp(&self.set, 1);
        last.resolve_query_set(&self.set, 0..2, &self.buf, 0);
        last.copy_buffer_to_buffer(&self.buf, 0, &self.out, 0, 16);
        g.q.submit([last.finish()]);
        self.out.slice(..).map_async(MapMode::Read, |_| {});
        g.d.poll(PollType::wait_indefinitely())?;
        let ticks: [u64; 2] = *bytemuck::from_bytes(&self.out.slice(..).get_mapped_range());
        self.out.unmap();
        Ok(ticks[1].saturating_sub(ticks[0]) as f32 * g.q.get_timestamp_period() * 1e-6)
    }
}

impl Gpu {
    pub fn instance() -> Instance {
        Instance::new(&InstanceDescriptor {
            // WGPU_BACKEND=dx12 or vulkan overrides the choice of driver.
            backends: Backends::from_env()
                .unwrap_or(Backends::VULKAN | Backends::DX12 | Backends::METAL),
            ..Default::default()
        })
    }
    pub fn new(instance: &Instance, surface: Option<&Surface<'_>>) -> Result<Self> {
        futures_lite::future::block_on(async {
            let adapter = instance
                .request_adapter(&RequestAdapterOptions {
                    power_preference: PowerPreference::HighPerformance,
                    // EVERCHIME_SOFTWARE=1 draws on the processor, like a build
                    // machine without a graphics card.
                    force_fallback_adapter: std::env::var_os("EVERCHIME_SOFTWARE").is_some(),
                    compatible_surface: surface,
                })
                .await
                .context("A DirectX 12 or Vulkan adapter is required")?;
            let info = adapter.get_info();
            eprintln!("Rendering on {} ({:?})", info.name, info.backend);
            let (d, q) = adapter
                .request_device(&DeviceDescriptor {
                    label: Some("Everchime"),
                    required_features: adapter.features() & Stopwatch::NEEDS,
                    ..Default::default()
                })
                .await?;
            Ok(Self { adapter, d, q })
        })
    }
    pub fn encoder(&self) -> CommandEncoder {
        self.d.create_command_encoder(&Default::default())
    }
    pub fn buffer(&self, label: &str, usage: BufferUsages, bytes: &[u8]) -> Buffer {
        self.d
            .create_buffer_init(&wgpu::util::BufferInitDescriptor {
                label: Some(label),
                contents: bytes,
                usage,
            })
    }
    pub fn data_buffer(&self, label: &str, usage: BufferUsages, size: u64) -> Buffer {
        self.d.create_buffer(&BufferDescriptor {
            label: Some(label),
            usage: usage | BufferUsages::COPY_DST,
            size,
            mapped_at_creation: false,
        })
    }
    pub fn target(
        &self,
        label: &str,
        w: u32,
        h: u32,
        format: TextureFormat,
        samples: u32,
    ) -> Texture {
        let mut usage = TextureUsages::RENDER_ATTACHMENT | TextureUsages::TEXTURE_BINDING;
        if samples == 1 {
            usage |= TextureUsages::COPY_SRC
        }
        self.d.create_texture(&TextureDescriptor {
            label: Some(label),
            size: extent(w, h),
            mip_level_count: 1,
            sample_count: samples,
            dimension: TextureDimension::D2,
            format,
            usage,
            view_formats: &[],
        })
    }
    pub fn capture(&self, texture: &Texture, path: &Path) -> Result<()> {
        let image = self.readback(texture)()?;
        if let Some(dir) = path.parent() {
            std::fs::create_dir_all(dir)?
        }
        image.save(path)?;
        Ok(())
    }
    // Queue the copy during this frame so subsequent frames can reuse the
    // target. The returned work can wait for the GPU on a background thread.
    pub(super) fn readback(
        &self,
        texture: &Texture,
    ) -> impl FnOnce() -> Result<image::RgbaImage> + Send + 'static + use<> {
        debug_assert_eq!(texture.format(), FORMAT);
        let (w, h) = (texture.width(), texture.height());
        let pitch = (w * 4).next_multiple_of(COPY_BYTES_PER_ROW_ALIGNMENT);
        let dst = self.d.create_buffer(&BufferDescriptor {
            label: Some("Image readback"),
            size: (pitch * h) as u64,
            usage: BufferUsages::MAP_READ | BufferUsages::COPY_DST,
            mapped_at_creation: false,
        });
        let mut encoder = self.encoder();
        encoder.copy_texture_to_buffer(
            texture.as_image_copy(),
            TexelCopyBufferInfo {
                buffer: &dst,
                layout: TexelCopyBufferLayout {
                    offset: 0,
                    bytes_per_row: Some(pitch),
                    rows_per_image: None,
                },
            },
            extent(w, h),
        );
        self.q.submit([encoder.finish()]);
        let (sender, receiver) = std::sync::mpsc::channel();
        dst.slice(..).map_async(MapMode::Read, move |r| {
            let _ = sender.send(r);
        });
        let device = self.d.clone();
        move || {
            device.poll(PollType::wait_indefinitely())?;
            receiver.recv()??;
            let buf = dst.slice(..).get_mapped_range();
            let bytes: Vec<u8> = buf
                .chunks_exact(pitch as usize)
                .flat_map(|row| row[..w as usize * 4].iter().copied())
                .collect();
            drop(buf);
            dst.unmap();
            image::RgbaImage::from_raw(w, h, bytes).context("Incomplete frame")
        }
    }
}
pub fn extent(w: u32, h: u32) -> Extent3d {
    Extent3d {
        width: w,
        height: h,
        depth_or_array_layers: 1,
    }
}
pub fn view(t: &Texture) -> TextureView {
    t.create_view(&Default::default())
}

/// A finished picture. The renderer owns the buffers that lead up to it.
pub struct Target {
    pub(super) color: Texture,
    pub image: TextureView,
    pub width: u32,
    pub height: u32,
}
impl Target {
    pub fn new(g: &Gpu, w: u32, h: u32) -> Self {
        let color = g.target("Scene", w, h, FORMAT, 1);
        Self {
            image: view(&color),
            color,
            width: w,
            height: h,
        }
    }
    #[cfg(test)]
    pub fn texture(&self) -> &Texture {
        &self.color
    }
    pub fn size(&self) -> [u32; 2] {
        [self.width, self.height]
    }
}
