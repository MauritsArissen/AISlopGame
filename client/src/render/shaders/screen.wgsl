// Passes over the whole frame. The slots hold different pictures per pass.
@group(2) @binding(0) var first: texture_2d<f32>;
@group(2) @binding(1) var reach: texture_2d<f32>; // distance along the view axis
@group(2) @binding(2) var second: texture_2d<f32>;
@group(2) @binding(3) var clamp_sampler: sampler;
struct Screen {
    @builtin(position) clip: vec4f,
    @location(0) uv: vec2f,
}
@vertex fn screen_vs(@builtin(vertex_index) id:u32)->Screen{
    let xy=vec2f(select(-1.,3.,id==1u),select(-1.,3.,id==2u));
    return Screen(vec4f(xy,0.,1.),vec2f(xy.x*.5+.5,.5-xy.y*.5));
}
fn view_ray(uv:vec2f)->vec3f{
    return scene.forward.xyz+scene.right.xyz*(uv.x*2.-1.)+scene.up.xyz*(1.-uv.y*2.);
}
fn reach_at(uv:vec2f)->f32{
    let size=vec2f(textureDimensions(reach));
    return textureLoad(reach,vec2i(clamp(uv*size,vec2f(0.),size-1.)),0).x;
}
fn lobe(mu:f32,g:f32)->f32{
    return (1.-g*g)/pow(1.+g*g-2.*g*mu,1.5)*.25;
}
