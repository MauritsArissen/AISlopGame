// egui uses premultiplied sRGB. Compose directly into a non-sRGB view.
struct Vertex {
 @builtin(position) pos: vec4f,
 @location(0) uv: vec2f,
 @location(1) color: vec4f,
}
@group(0) @binding(0) var<uniform> size: vec4f;
@group(1) @binding(0) var panel: texture_2d<f32>;
@group(1) @binding(1) var brush: sampler;
@vertex fn vertex(@location(0) p: vec2f,@location(1) uv: vec2f,@location(2) tint: vec4f)-> Vertex {
 var v:Vertex;
 v.pos=vec4f(p*size.xy*vec2f(2.,-2.)+vec2f(-1.,1.),0.,1.);
 v.uv=uv;
 v.color=tint;
 return v;
}
@fragment fn paint(v:Vertex)->@location(0) vec4f {
 // A little sharper than the plain halves, or paint turns to fog.
 return textureSampleBias(panel,brush,v.uv,-.55)*v.color;
}
