// Shared by every pass that looks at the world. Pigments are authored in
// display space. They become linear light once, right before shading, and
// return to display space in the last pass of finish.wgsl.
diagnostic(off, derivative_uniformity);
const PI=3.14159265;
struct Lamp {
    position: vec4f, // world position and inverse squared range
    color: vec4f, // linear energy and ceiling height
    walls: vec4f, // horizontal centre and half extents of the enclosing room
    axis: vec4f, // inverse rotation into local room coordinates
}
struct Sky {
    light: vec4f, // direction to the sun or the moon that casts shadows
    key: vec4f, // its colour, and the depth of the cloud shadows
    fill: vec4f, // light from the open sky, and how wet a cellar floor is
    bounce: vec4f, // light returned by the ground, and the dust below it
    zenith: vec4f,
    horizon: vec4f, // and the strength of the northern lights
    glow: vec4f, // colour around a low sun, and how far it spreads
    sun: vec4f, // direction of the disc and its brightness
    moon: vec4f,
    haze: vec4f, // tint of the distance and density per metre
    mist: vec4f, // density, base height, falloff, end of the drawn world
    weather: vec4f, // cloud cover, wind, light shafts, wetness
    grade: vec4f, // exposure, contrast, saturation, vignette
    shadows: vec4f, // tint of the darks, bloom
    lights: vec4f, // tint of the brights, sharpening
}
struct Scene {
    vp: mat4x4<f32>,
    eye: vec4f,
    right: vec4f,
    up: vec4f,
    forward: vec4f,
    params: vec4f, // clock, night, studio lighting, shadow cascades
    detail: vec4f, // material relief, reflections, soft shadows, cloud steps
    view: vec4f, // size in pixels and its inverse
    room: vec4f, // centre and half extents of the room around the hero
    room_axis: vec4f, // rotation, ceiling, floor
    water: vec4f, // colour within the water and its murkiness
    levels: vec4f, // surface of the water, reach and density of the grass
    texels: vec4f, // width of a shadow texel in metres
    cascades: array<mat4x4<f32>,4>,
    sky: Sky,
    movers: array<vec4f,8>, // feet and reach of whoever parts the grass
    clearings: array<vec4f,12>, // centre, radius and strength of ground marks
    lamp_count: vec4u,
    lamps: array<Lamp,24>,
}
struct Instance {
    world: mat4x4<f32>,
    tint: vec4f,
    info: vec4f,
}
@group(0) @binding(0) var<uniform> scene: Scene;
@group(0) @binding(1) var<storage,read> instances: array<Instance>;
@group(0) @binding(2) var<storage,read> joints: array<mat4x4<f32>>;
@group(0) @binding(3) var atlas: texture_2d_array<f32>;
@group(0) @binding(4) var paint_sampler: sampler;
@group(0) @binding(5) var relief_atlas: texture_2d_array<f32>;
@group(0) @binding(6) var grain: texture_2d<f32>;
@group(0) @binding(7) var vapour: texture_3d<f32>;
@group(0) @binding(8) var wrap_sampler: sampler;
@group(0) @binding(9) var sprays: texture_2d_array<f32>;
@group(0) @binding(10) var spray_sampler: sampler;

fn linear(c:vec3f)->vec3f{
    let x=max(c,vec3f(0.));
    return x*(x*(x*.305306011+.682171111)+.012522878);
}
// Deep below the ground: no sky, no sea, only lamps and what they shine on.
fn buried()->bool{return scene.levels.x< -900.;}
fn luma(c:vec3f)->f32{return dot(c,vec3f(.2126,.7152,.0722));}
fn sq(x:f32)->f32{return x*x;}
fn hash(p:vec2f)->f32{
    var v=fract(p.xyx*vec3f(.1031,.103,.0973));
    v+=vec3f(dot(v,v.yzx+vec3f(33.33)));
    return fract((v.x+v.y)*v.z);
}
// An ordered pattern whose average over any 4 by 4 block is constant.
fn dither(p:vec2f)->f32{
    return fract(52.982919*fract(dot(floor(p),vec2f(.06711056,.00583715))));
}
// Sixteen even steps. A 4 by 4 box over the result removes them entirely.
fn weave(p:vec2f)->f32{
    let a=floor(p);
    let b=floor(a*.5);
    let fine=fract(a.x*.5+a.y*a.y*.75);
    let wide=fract(b.x*.5+b.y*b.y*.75);
    return wide*.25+fine+.03125;
}
fn field(p:vec2f)->vec4f{return textureSampleLevel(grain,wrap_sampler,p,0.);}

const WIND=vec2f(.866,.5);
// Broad fronts of air cross the land. Trees, grass and water all read the
// same wave, so a gust visibly travels from one to the next.
fn gust(p:vec2f)->f32{
    let t=scene.params.x;
    let a=field(p*.0117-WIND*t*.052).x;
    let b=field(p.yx*.031-WIND.yx*t*.083).z;
    return clamp((a*.72+b*.42-.3)*1.75,0.,1.)*scene.sky.weather.y;
}
fn cover(p:vec2f)->f32{
    let drift=WIND*scene.params.x*.00062;
    let broad=field(p*.00019+drift*.6).z;
    let small=field(p*.00053+drift*1.7).z;
    return broad*.66+small*.34;
}
// Shade of the clouds on the ground, from the same field as the sky.
fn cloud_shade(pos:vec3f)->f32{
    let k=scene.sky.key.w;
    if(k<=0.){return 1.;}
    let l=scene.sky.light.xyz;
    let p=pos.xz+l.xz/max(l.y,.2)*(330.-pos.y);
    let edge=.66-.33*scene.sky.weather.x;
    return 1.-k*smoothstep(edge,edge+.17,cover(p));
}

// The clear air behind everything. Distance fades towards this colour, so
// a mountain dissolves into the exact piece of sky it stands in front of.
fn heavens(v:vec3f)->vec3f{return air(v,1.);}
fn air(v:vec3f,halo:f32)->vec3f{
    let s=scene.sky;
    let y=max(v.y,0.);
    var c=mix(s.zenith.rgb,s.horizon.rgb,exp(-y*4.9));
    c=mix(c,s.horizon.rgb*1.06,.45*exp(-y*17.));
    let flat_view=normalize(v.xz+vec2f(1e-5,0.));
    let flat_sun=normalize(s.sun.xz+vec2f(1e-5,0.));
    let toward=max(.5+.5*dot(flat_view,flat_sun),0.);
    c=mix(c,s.glow.rgb,s.glow.w*pow(toward,3.2)*exp(-y*7.6)*.86);
    let mu=max(dot(v,s.sun.xyz),0.);
    c+=s.glow.rgb*s.glow.w*(.15*pow(mu,9.)+.22*pow(mu,52.))*halo;
    return c;
}
fn atmosphere(c:vec3f,pos:vec3f)->vec3f{
    if(scene.params.z>.5){return c;}
    let s=scene.sky;
    let ray=pos-scene.eye.xyz;
    let d=length(ray);
    let v=ray/max(d,.001);
    // Air close to the ground is thicker. Integrate it along the ray.
    let rise=ray.y/s.mist.z;
    let base=exp(-clamp((scene.eye.y-s.mist.y)/s.mist.z,-2.,30.));
    let column=select((1.-exp(-rise))/rise,1.,abs(rise)<.001);
    let low=s.mist.x*base*clamp(column,0.,8.)*max(d-16.,0.);
    let far=pow(max(d-26.,0.)*s.haze.w,1.45);
    let clear=exp(-low-far)*(1.-smoothstep(.70,.985,d/s.mist.w));
    let up=vec3f(v.x,max(v.y,.012),v.z);
    let tint=air(normalize(up),.35)*s.haze.rgb*(1.-.22*s.glow.w);
    return mix(tint,c,clear);
}
fn inside(pos:vec3f)->f32{
    if(scene.room.z<=0.){return 0.;}
    let p=pos.xz-scene.room.xy;
    let a=scene.room_axis;
    let q=abs(vec2f(a.x*p.x-a.y*p.y,a.y*p.x+a.x*p.y));
    let edge=min(scene.room.zw-q,vec2f(a.z-pos.y));
    return smoothstep(-.06,.12,min(edge.x,edge.y))*step(a.w-.6,pos.y);
}

// Meadow pigments of every province, before roads, rock or snow. Blades of
// grass call this at their root and grow out of exactly that colour.
// biome.x is frost or silk, .y morrow or downs, .z rose or amber, .w fen or veil.
fn unevenness(p:vec2f)->f32{
    return clamp(.48+.24*sin(p.x*.4+p.y*.24)+.24*cos(p.y*.7-p.x*.15),0.,1.);
}
// How deep in the dead yard of the lych gate this is. Straw and veil meet
// nowhere else.
fn ashen(biome:vec4f)->f32{return smoothstep(.05,.8,min(max(-biome.y,0.),max(-biome.w,0.)));}
fn cinder(c:vec3f,ash:f32)->vec3f{return mix(c,dot(c,vec3f(.35,.5,.15))*vec3f(.66,.68,.79)+c*.12,ash*.82);}
// What a province lays over its grass: straw on the uplands, fallen leaves
// in the great woods, peat in the fens. The number of the paint and how much.
fn wilds(biome:vec4f)->vec2f{
    let straw=max(max(-biome.y,0.)*(1.-ashen(biome)),max(-biome.z,0.)*.75);
    let woods=max(biome.y,0.);
    let fen=max(biome.w,0.);
    if(straw>=max(woods,fen)){return vec2f(18.,straw-max(woods,fen));}
    if(woods>=fen){return vec2f(16.,woods-max(straw,fen));}
    return vec2f(17.,fen-max(straw,woods));
}
// It comes and goes in long swathes, so no meadow is one even colour.
fn swathe(p:vec2f)->f32{
    let a=field(p*vec2f(.0083,.0117)+.71);
    return .12+.88*smoothstep(.40,.60,a.z*.62+a.x*.38);
}
fn meadow_tone(meadow:vec3f,moss:vec3f,dirt:vec3f,p:vec2f,patches:vec4f,biome:vec4f)->vec3f{
    let noise=unevenness(p);
    let plain=mix(meadow,moss,clamp(noise*.5+patches.z*.55-.08,0.,1.))*vec3f(.83,.96,1.10);
    let amber=max(-biome.z,0.);
    let fen=max(biome.w,0.);
    let veil=max(-biome.w,0.);
    let downs=max(-biome.y,0.);
    var c=mix(plain,plain*vec3f(1.16,.99,.86)+vec3f(.045,.018,.0),amber);
    c=mix(c,c*vec3f(1.13,.77,.71)+vec3f(.04,.01,.03),fen*.68);
    c=mix(c,mix(c*vec3f(1.24,1.14,.62),dirt*vec3f(1.19,1.11,.86),.24+noise*.22),downs);
    let orchard=mix(meadow*vec3f(1.09,.79,.78)+vec3f(.12,.06,.02),moss*vec3f(1.13,1.03,.82),noise);
    let grove=mix(meadow*vec3f(.59,.83,1.14),moss*vec3f(.56,.83,1.12),noise)+vec3f(.024,.043,.049)+veil*vec3f(.116,.011,.158);
    c=mix(c,orchard,max(biome.z,0.));
    c=mix(c,grove,max(biome.y,0.));
    // Ash is the grass of a yard where nothing has flowered for two hundred
    // years, over soil that was turned too often.
    let straw=dot(meadow,vec3f(.35,.5,.15));
    c=mix(c,mix(straw*vec3f(.72,.75,.80),dirt*vec3f(.56,.55,.62),.16+.42*noise),ashen(biome)*.95);
    // Linear light deepens every hue. Rest the greens a little.
    return mix(vec3f(dot(c,vec3f(.3,.55,.15))),c,.72)*vec3f(1.0,.965,.95);
}
