//! Shader modules share their common parts by plain concatenation, in the
//! order listed. Debug builds can read them from disk to try a new look
//! without compiling the client again.
use super::gpu::Gpu;
use std::borrow::Cow;
use wgpu::{ShaderModule, ShaderModuleDescriptor, ShaderSource};

macro_rules! parts {
    ($($name:ident),*) => {
        &[$((stringify!($name), include_str!(concat!("shaders/", stringify!($name), ".wgsl")))),*]
    };
}
type Parts = &'static [(&'static str, &'static str)];
pub const DEPTH: Parts = parts!(shared, vertex, depth);
pub const SCENE: Parts = parts!(shared, vertex, light, scene);
pub const HEAVENS: Parts = parts!(shared, screen, heavens);
pub const WATER: Parts = parts!(shared, light, screen, water);
pub const TURF: Parts = parts!(shared, light, turf);
pub const FINISH: Parts = parts!(shared, light, screen, finish);
pub const NOISE: Parts = parts!(noise);

fn text(name: &str, built_in: &'static str) -> Cow<'static, str> {
    #[cfg(debug_assertions)]
    if let Some(dir) = std::env::var_os("EVERCHIME_PREVIEW_SHADERS") {
        let path = std::path::Path::new(&dir).join(format!("{name}.wgsl"));
        return std::fs::read_to_string(&path)
            .unwrap_or_else(|e| panic!("{}: {e}", path.display()))
            .into();
    }
    let _ = name;
    built_in.into()
}
pub fn module(g: &Gpu, label: &str, parts: Parts) -> ShaderModule {
    let source: String = parts.iter().map(|(name, code)| text(name, code)).collect();
    g.d.create_shader_module(ShaderModuleDescriptor {
        label: Some(label),
        source: ShaderSource::Wgsl(source.into()),
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use wgpu::naga::{
        Binding, BuiltIn, Expression, TypeInner,
        front::wgsl::parse_str,
        valid::{Capabilities, ValidationFlags, Validator},
    };
    #[test]
    fn every_module_is_valid_and_counts_instances_in_its_entry_point() {
        for (name, parts) in [
            ("depth", DEPTH),
            ("scene", SCENE),
            ("heavens", HEAVENS),
            ("water", WATER),
            ("turf", TURF),
            ("finish", FINISH),
            ("noise", NOISE),
        ] {
            let source: String = parts.iter().map(|p| p.1).collect();
            let m = parse_str(&source).unwrap_or_else(|e| panic!("{name}: {e}"));
            Validator::new(ValidationFlags::all(), Capabilities::all())
                .validate(&m)
                .unwrap_or_else(|e| panic!("{name}: {e:?}"));
            // On DirectX a helper that reads the index of its caller's input
            // gets the number within the draw, and so the wrong instance.
            for (_, f) in m.functions.iter() {
                for (_, e) in f.expressions.iter() {
                    let Expression::AccessIndex { base, index } = *e else {
                        continue;
                    };
                    let Expression::FunctionArgument(i) = f.expressions[base] else {
                        continue;
                    };
                    let TypeInner::Struct { members, .. } =
                        &m.types[f.arguments[i as usize].ty].inner
                    else {
                        continue;
                    };
                    let binding = &members[index as usize].binding;
                    assert!(
                        !matches!(
                            binding,
                            Some(Binding::BuiltIn(
                                BuiltIn::InstanceIndex | BuiltIn::VertexIndex
                            ))
                        ),
                        "{name}: {} must take the index as an argument",
                        f.name.as_deref().unwrap_or("A helper")
                    );
                }
            }
        }
    }
}
