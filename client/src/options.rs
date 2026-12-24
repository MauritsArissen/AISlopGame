use serde::{Deserialize, Serialize};
use std::path::PathBuf;

/// When the bar beside the screen is there.
#[derive(Clone, Copy, Debug, Default, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum Side {
    /// As soon as something stands on it.
    #[default]
    Used,
    Always,
    Never,
}
// Only presentation preferences live on disk here. Credentials and reconnect
// tickets never enter the settings file.
#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq)]
#[serde(default)]
pub struct Options {
    // Each top-left position is a fraction of the available travel.
    // Leaving an anchor empty uses its responsive default.
    pub anchors: [Option<[f32; 2]>; 16],
    /// The interface these places were chosen for.
    pub design: u32,
    pub link_frames: bool,
    pub frame_basis: Option<[f32; 2]>,
    pub show_trail: bool,
    /// Size of the interface in percent of what suits the display.
    pub ui_size: u32,
    /// Quests stay folded away beside the world.
    pub fold_quests: bool,
    pub sound: [f32; 5],
    pub mute: bool,
    pub quality: usize,
    pub fullscreen: bool,
    pub camera_speed: f32,
    pub show_fps: bool,
    /// The row above the main bar, pressed with Shift.
    pub second_bar: bool,
    pub third_bar: Side,
    /// Keys stay where they are until this is off again.
    pub lock_bars: bool,
}
impl Default for Options {
    fn default() -> Self {
        Self {
            anchors: [None; 16],
            design: 0,
            link_frames: true,
            frame_basis: None,
            show_trail: true,
            ui_size: 100,
            fold_quests: false,
            sound: [0.64, 0.54, 0.51, 0.8, 0.66],
            mute: false,
            quality: 2,
            fullscreen: false,
            camera_speed: 1.,
            show_fps: false,
            second_bar: true,
            third_bar: Side::Used,
            lock_bars: false,
        }
    }
}
fn file() -> Option<PathBuf> {
    if std::env::var_os("EVERCHIME_TEST_SILENT").is_some() {
        return None;
    }
    let root = std::env::var_os("LOCALAPPDATA")
        .or_else(|| std::env::var_os("XDG_CONFIG_HOME"))
        .map(PathBuf::from)
        .or_else(|| std::env::var_os("HOME").map(|v| PathBuf::from(v).join(".config")))?;
    Some(root.join("Everchime").join("settings.json"))
}
/// Goes up when windows and frames get a new shape.
const DESIGN: u32 = 2;
impl Options {
    pub fn load() -> Self {
        let mut result: Self = file()
            .and_then(|f| std::fs::read(f).ok())
            .and_then(|s| serde_json::from_slice(&s).ok())
            .unwrap_or_default();
        // Places in an older interface mean nothing in this one.
        if result.design != DESIGN {
            result.anchors.fill(None);
            result.frame_basis = None;
            result.design = DESIGN;
        }
        for s in &mut result.sound {
            *s = s.clamp(0., 1.)
        }
        let sizes = crate::interface::layout::SIZES;
        result.ui_size = result.ui_size.clamp(*sizes.start(), *sizes.end());
        result.quality = result.quality.min(3);
        result.camera_speed = result.camera_speed.clamp(0.25, 2.);
        result
    }
    pub fn save(self) {
        if let Some(path) = file() {
            if let Some(parent) = path.parent() {
                let _ = std::fs::create_dir_all(parent);
            }
            if let Ok(data) = serde_json::to_string_pretty(&self) {
                let temp = path.with_extension("tmp");
                if std::fs::write(&temp, data).is_ok() {
                    let _ = std::fs::rename(temp, path);
                }
            }
        }
    }
}
