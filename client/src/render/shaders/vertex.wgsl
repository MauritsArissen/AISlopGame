struct Vertex {
    @location(0) pos: vec3f,
    @location(1) normal: vec3f,
    @location(2) uv: vec2f,
    @location(3) color: vec4f, // pigment and the number of its material
    @location(4) bones: vec2f, // joints with their weights, or sway
    @builtin(instance_index) index: u32,
}
struct Fragment {
    @builtin(position) clip: vec4f,
    @location(0) pos: vec3f,
    @location(1) normal: vec3f,
    @location(2) uv: vec2f,
    @location(3) col: vec3f,
    @location(4) @interpolate(flat) kind: i32,
    @location(5) flash: f32,
    @location(6) @interpolate(flat) cutaway: f32,
    @location(7) district: vec2f,
    @location(8) rest: vec3f, // where the point was sculpted, before any pose
}
fn pigment(rgb:f32)->vec3f{
    return vec3f((vec3u(u32(rgb))>>vec3u(16,8,0))&vec3u(255))/255.;
}
// Read `v.index` in the entry point itself and hand it over. DirectX counts
// instances from zero in every draw, and the translated shader only adds the
// first one back where an entry point reads its own input.
fn animated(v: Vertex, index: u32) -> Fragment {
    let inst=instances[index];
    var object=inst.world;
    if(v.bones.y<0. && inst.info.x>0.){
        // Weighted surfaces live in the common bind pose. Props, eyes,
        // blades and other joint-local meshes use the first palette.
        let base=u32(inst.info.x)+30u;
        let ids=(vec4u(u32(v.bones.x))>>vec4u(0,5,10,15))&vec4u(31);
        let packed=u32(-v.bones.y-1.);
        let w=vec3f((vec3u(packed)>>vec3u(0,8,16))&vec3u(255));
        let weights=vec4f(w,255.-w.x-w.y-w.z)/255.;
        var skin=joints[base+ids.x]*weights.x;
        if(weights.y>0.){skin+=joints[base+ids.y]*weights.y;}
        if(weights.z>0.){skin+=joints[base+ids.z]*weights.z;}
        if(weights.w>0.){skin+=joints[base+ids.w]*weights.w;}
        object=object*skin;
    }else if(inst.info.x>0.){
        object=object*joints[u32(inst.info.x+v.bones.x)];
    }
    var out: Fragment;
    var local=v.pos;
    var normal=v.normal;
    if(v.color.w == -27.){
        // A two-second pendulum. Rotate glass, bob and rod together from
        // the pivot in the assembled clock, independent of house bearing.
        let a=.146*sin(3.14159265*scene.params.x+object[3].x*.72);
        let turn=mat2x2f(cos(a),sin(a),-sin(a),cos(a));
        let pivot=vec2f(0.,1.489);
        local=vec3f(pivot+turn*(local.xy-pivot),local.z);
        normal=vec3f(turn*normal.xy,normal.z);
    }
    var pos=(object*vec4f(local,1.)).xyz;
    out.district=v.bones;
    out.rest=v.pos;
    if(inst.info.x>0.){out.district=vec2f(inst.tint.w,v.bones.x);}
    let wind=select(v.bones.y,0.,v.color.w == -3.);
    if(wind!=0. && inst.info.x==0.){
        // The whole crown leans with a gust, each spray of leaves trembles.
        let t=scene.params.x;
        let g=gust(object[3].xz);
        let w=sin(t*1.72+pos.x*.62+pos.z*.43)+.4*sin(t*3.1+pos.z*1.3);
        let flutter=sin(t*(5.1+2.*g)+dot(pos,vec3f(3.1,2.3,2.7)));
        pos+=wind*(vec3f(WIND.x,-.06,WIND.y)*g*.115+w*vec3f(.05,.012,.026)
            +flutter*(.012+.028*g)*vec3f(.6,1.,.5));
    }
    if(v.color.w == -25. || v.color.w == -26.){
        // Candle and hearth flames stay attached to the wick or ember.
        // Taper the displacement towards the root of each authored tongue.
        let phase=scene.params.x*9.5+pos.x*6.37+pos.z*7.9;
        let amp=select(.079,.014,v.color.w == -26.)*v.uv.y*v.uv.y;
        pos+=amp*vec3f(sin(phase*1.41),1.46*cos(phase)+sin(phase*2.39),cos(phase*.79));
    }
    out.pos=pos;
    out.normal=(object*vec4f(normal,0.)).xyz;
    out.clip=scene.vp*vec4f(pos,1.);
    out.uv=v.uv;
    out.kind=select(i32(v.color.w),12,v.color.w == -27.);
    if(inst.info.w>.5){
        var tone=vec3f(1.);
        if(out.kind == -10){tone=pigment(inst.tint.x);}
        if(out.kind == -14){tone=pigment(inst.tint.y);}
        if(out.kind == -15){tone=pigment(inst.tint.z);}
        if(out.kind == -30){
            tone=mix(pigment(inst.tint.x),pigment(inst.tint.y),.46);
            out.kind=-10;
        }
        out.col=v.color.rgb*tone;
    }else{
        out.col=v.color.rgb*inst.tint.rgb;
    }
    if(inst.info.x>0. && (v.color.w == -25. || v.color.w == -26.)){
        // Flames a creature carries go out when it does, one after another.
        // The last bit of their blue tells them apart.
        let last=.1+.62*fract(v.color.b*83.);
        if(inst.tint.w<last){out.clip=vec4f(2.,2.,2.,1.);}
        out.col*=min(inst.tint.w,1.3);
    }
    out.flash=inst.info.y;
    out.cutaway=inst.info.z;
    return out;
}
