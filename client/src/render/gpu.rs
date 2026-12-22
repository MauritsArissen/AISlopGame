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
impl Gpu {
    pub fn instance() -> Instance {
        Instance::new(&InstanceDescriptor {
            backends: Backends::VULKAN | Backends::DX12 | Backends::METAL,
            ..Default::default()
        })
    }
    pub fn new(instance: &Instance, surface: Option<&Surface<'_>>) -> Result<Self> {
        futures_lite::future::block_on(async {
            let adapter = instance
                .request_adapter(&RequestAdapterOptions {
                    power_preference: PowerPreference::HighPerformance,
                    force_fallback_adapter: false,
                    compatible_surface: surface,
                })
                .await
                .context("A DirectX 12 or Vulkan adapter is required")?;
            let info = adapter.get_info();
            eprintln!("Rendering on {} ({:?})", info.name, info.backend);
            let (d, q) = adapter
                .request_device(&DeviceDescriptor {
                    label: Some("Everchime"),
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
        let usage = TextureUsages::RENDER_ATTACHMENT
            | if samples == 1 {
                TextureUsages::TEXTURE_BINDING | TextureUsages::COPY_SRC
            } else {
                TextureUsages::empty()
            };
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

pub struct Target {
    pub(super) color: Texture,
    pub image: TextureView,
    pub depth: TextureView,
    pub multi: Option<TextureView>,
    pub width: u32,
    pub height: u32,
}
impl Target {
    pub fn new(g: &Gpu, w: u32, h: u32, samples: u32) -> Self {
        let color = g.target("Scene", w, h, FORMAT, 1);
        let image = view(&color);
        let depth = view(&g.target("Depth", w, h, DEPTH, samples));
        let multi = (samples > 1).then(|| view(&g.target("MSAA", w, h, FORMAT, samples)));
        Self {
            color,
            image,
            depth,
            multi,
            width: w,
            height: h,
        }
    }
    pub fn aspect(&self) -> f32 {
        self.width as f32 / self.height as f32
    }
    pub fn attachment(&self, clear: Color) -> RenderPassColorAttachment<'_> {
        RenderPassColorAttachment {
            view: self.multi.as_ref().unwrap_or(&self.image),
            resolve_target: self.multi.as_ref().map(|_| &self.image),
            depth_slice: None,
            ops: Operations {
                load: LoadOp::Clear(clear),
                store: if self.multi.is_some() {
                    StoreOp::Discard
                } else {
                    StoreOp::Store
                },
            },
        }
    }
}
