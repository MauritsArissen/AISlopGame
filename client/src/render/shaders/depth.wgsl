// Sun and moon shadows, one slice of the view per pass.
@group(1) @binding(0) var<uniform> cascade: vec4u;
@vertex fn depth_vs(v:Vertex)->Fragment {
    var f=animated(v,v.index);
    f.clip=scene.cascades[cascade.x]*vec4f(f.pos,1.);
    return f;
}
@fragment fn depth_fs(f:Fragment){
    if(f.kind>=16 && textureSampleLevel(sprays,spray_sampler,f.uv,f.kind-16,1.).a<.42){discard;}
}
