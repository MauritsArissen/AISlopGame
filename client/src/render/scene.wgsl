// Material ids are flat across each triangle.
diagnostic(off, derivative_uniformity);
struct Lamp {
    position: vec4f, // world position and inverse squared range
    color: vec4f, // energy and ceiling height
    walls: vec4f, // horizontal centre and half extents of the enclosing room
}
struct Scene {
    vp: mat4x4<f32>,
    sun_vp: mat4x4<f32>,
    eye: vec4f,
    light: vec4f,
    right: vec4f,
    up: vec4f,
    forward: vec4f,
    params: vec4f, // clock, night, studio lighting, shadows
    lamp_count: vec4u,
    lamps: array<Lamp,10>,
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
@group(1) @binding(0) var shadow_map: texture_depth_2d;
@group(1) @binding(1) var shadow_sampler: sampler_comparison;

struct Vertex {
    @location(0) pos: vec3f,
    @location(1) normal: vec3f,
    @location(2) uv: vec2f,
    @location(3) color: vec3f,
    @location(4) attributes: vec3f,
    @builtin(instance_index) index: u32,
}
struct Fragment {
    @builtin(position) clip: vec4f,
    @location(0) pos: vec3f,
    @location(1) normal: vec3f,
    @location(2) uv: vec2f,
    @location(3) col: vec3f,
    @location(4) @interpolate(flat) kind: i32,
    @location(5) sun_pos: vec3f,
    @location(6) flash: f32,
    @location(7) @interpolate(flat) cutaway: f32,
}
fn pigment(rgb:f32)->vec3f{
    return vec3f((vec3u(u32(rgb))>>vec3u(16,8,0))&vec3u(255))/255.;
}
fn animated(v: Vertex) -> Fragment {
    let inst=instances[v.index];
    var object=inst.world;
    if(v.attributes.z<0. && inst.info.x>0.){
        // Weighted surfaces live in the common bind pose. Props, eyes,
        // blades and other joint-local meshes use the first palette.
        let base=u32(inst.info.x)+30u;
        let ids=(vec4u(u32(v.attributes.y))>>vec4u(0,5,10,15))&vec4u(31);
        let packed=u32(-v.attributes.z-1.);
        let w=vec3f((vec3u(packed)>>vec3u(0,8,16))&vec3u(255));
        let weights=vec4f(w,255.-w.x-w.y-w.z)/255.;
        var skin=joints[base+ids.x]*weights.x;
        if(weights.y>0.){skin+=joints[base+ids.y]*weights.y;}
        if(weights.z>0.){skin+=joints[base+ids.z]*weights.z;}
        if(weights.w>0.){skin+=joints[base+ids.w]*weights.w;}
        object=object*skin;
    }else if(inst.info.x>0.){
        object=object*joints[u32(inst.info.x+v.attributes.y)];
    }
    var out: Fragment;
    var local=v.pos;
    var normal=v.normal;
    if(v.attributes.x == -27.){
        // A two-second pendulum. Rotate glass, bob and rod together from
        // the pivot in the assembled clock, independent of house bearing.
        let a=.146*sin(3.14159265*scene.params.x+object[3].x*.72);
        let turn=mat2x2f(cos(a),sin(a),-sin(a),cos(a));
        let pivot=vec2f(0.,1.489);
        local=vec3f(pivot+turn*(local.xy-pivot),local.z);
        normal=vec3f(turn*normal.xy,normal.z);
    }
    var pos=(object*vec4f(local,1.)).xyz;
    let wind=v.attributes.z;
    if(wind!=0. && inst.info.x==0.){
        let t=scene.params.x;
        let w=sin(t*1.72+pos.x*.62+pos.z*.43)+.4*sin(t*3.1+pos.z*1.3);
        pos+=wind*w*vec3f(.083,.017,.037);
    }
    if(v.attributes.x == -25. || v.attributes.x == -26.){
        // Candle and hearth flames stay attached to the wick or ember.
        // Taper the displacement towards the root of each authored tongue.
        let phase=scene.params.x*9.5+pos.x*6.37+pos.z*7.9;
        let amp=select(.079,.014,v.attributes.x == -26.)*v.uv.y*v.uv.y;
        pos+=amp*vec3f(sin(phase*1.41),1.46*cos(phase)+sin(phase*2.39),cos(phase*.79));
    }
    out.pos=pos;
    out.normal=(object*vec4f(normal,0.)).xyz;
    out.clip=scene.vp*vec4f(pos,1.);
    out.uv=v.uv;
    out.kind=select(i32(v.attributes.x),12,v.attributes.x == -27.);
    if(inst.info.w>.5){
        var tone=vec3f(1.);
        if(out.kind == -10){tone=pigment(inst.tint.x);}
        if(out.kind == -14){tone=pigment(inst.tint.y);}
        if(out.kind == -15){tone=pigment(inst.tint.z);}
        if(out.kind == -30){
            tone=mix(pigment(inst.tint.x),pigment(inst.tint.y),.46);
            out.kind=-10;
        }
        out.col=v.color*tone;
    }else{
        out.col=v.color*inst.tint.rgb;
    }
    out.flash=inst.info.y;
    out.cutaway=inst.info.z;
    out.sun_pos=(scene.sun_vp*vec4f(pos,1.)).xyz;
    return out;
}
@vertex fn object_vs(v:Vertex)->Fragment {return animated(v);}
@vertex fn depth_vs(v:Vertex)->Fragment {
    var f=animated(v);
    f.clip=vec4f(f.sun_pos,1.);
    return f;
}
@fragment fn depth_fs(f:Fragment){
    if(f.kind>=16 && textureSampleLevel(atlas,paint_sampler,f.uv,f.kind,0.).a<.45){discard;}
}
fn shade_at(f:Fragment,n:vec3f)->f32{
    if(scene.params.w<.5){return 1.;}
    let p=f.sun_pos*vec3f(.5,-.5,1.)+vec3f(.5,.5,0.);
    let edge=max(abs(p.x-.5),abs(p.y-.5));
    if(edge>.497 || p.z<=0. || p.z>=1.){return 1.;}
    let bias=.00026+.00071*(1.-max(0.,dot(n,scene.light.xyz)));
    let d=.00039;
    let v=(textureSampleCompareLevel(shadow_map,shadow_sampler,p.xy+vec2f(d,d),p.z-bias)+
           textureSampleCompareLevel(shadow_map,shadow_sampler,p.xy+vec2f(-d,d),p.z-bias)+
           textureSampleCompareLevel(shadow_map,shadow_sampler,p.xy+vec2f(-d,-d),p.z-bias)+
           textureSampleCompareLevel(shadow_map,shadow_sampler,p.xy+vec2f(d,-d),p.z-bias))*.25;
    return mix(v,1.,smoothstep(.404,.498,edge));
}
fn fog(c:vec3f,d:f32)->vec3f{
    let amount=smoothstep(8.,159.,d)*.86;
    let tint=mix(vec3f(.79,.852,.89),vec3f(.22,.29,.45),scene.params.y);
    return select(mix(c,tint,amount),c,scene.params.z>.5);
}
fn paint(uv:vec2f,layer:i32)->vec4f{
    return textureSample(atlas,paint_sampler,uv,layer);
}
fn character(f:Fragment,n:vec3f,dir:vec3f,shade:f32)->vec3f{
    let layer=f.kind;
    let uv=f.uv;
    let studio=scene.params.z>.5;
    let col=f.col;
    if(layer == -15){
        let radius=length(uv);
        let w=clamp(fwidth(radius)*.6,.02,.28);
        var iris=mix(col*1.36,col*.46,smoothstep(-.7,.74,uv.y));
        iris=mix(iris,vec3f(.09,.052,.09),smoothstep(.72-w,.97+w,radius));
        iris=mix(vec3f(.045,.037,.086),iris,smoothstep(.43-w,.54+w,radius));
        iris=mix(iris,vec3f(1.,.972,.84),1.-smoothstep(.13-w,.24+w,length(uv-vec2f(-.26,.33))));
        let white=mix(vec3f(.99,.9,.76),vec3f(.54,.44,.49),smoothstep(.12,1.08,uv.y));
        return mix(iris,white,smoothstep(.98-w,1.04+w,radius))*(.91+.09*shade);
    }
    let key=select(scene.light.xyz,normalize(vec3f(-.57,.71,.65)),studio);
    let nl=dot(n,key);
    let up=.5+.5*n.y;
    let ndv=clamp(dot(n,dir),0.,1.);
    let wrap=select(.06,.19,layer == -10);
    let v=clamp((nl+wrap)/(1.+wrap),0.,1.);
    let bands=.37*smoothstep(-.04,.21,nl+wrap)+.3*smoothstep(.39,.66,v)+.33*v;
    let direct=bands*(.32+.68*shade);
    let bounce=mix(vec3f(.57,.4,.4),vec3f(.68,.75,.88),up);
    var tint=bounce+vec3f(.53,.44,.285)*direct;
    var albedo=col;
    if(layer == -10){
        tint+=vec3f(.14,.08,.04)*(.56+.44*ndv);
        tint=mix(tint,vec3f(.93,.88,.95),.21)*vec3f(.985,1.005,1.05);
    }else if(layer == -11 || layer == -16 || layer == -14){
        let tile=select(14,15,layer == -11);
        let brush=dot(paint(uv*1.62,tile).rgb,vec3f(.3,.55,.15));
        albedo*=.865+.28*brush;
        if(layer == -14){
            tint+=vec3f(.11,.08,.096)*smoothstep(.57,.74,dot(n,normalize(vec3f(-.25,.78,.42))));
        }
    }else if(layer == -13){return col*(.87+.16*direct);}
    var c=tint*albedo;
    if(layer == -12){
        let refl=reflect(-dir,n);
        let spec=dot(n,normalize(key+dir));
        let bevel=smoothstep(.81,.985,spec);
        let glint=smoothstep(.947,.97,spec);
        let sky=smoothstep(-.2,.09,refl.y);
        c*=.78+.22*sky+.09*smoothstep(.56,.74,refl.y);
        c+=vec3f(.92,.8,.55)*shade*(bevel*.168+glint*.093);
        c+=vec3f(.032,.077,.14)*smoothstep(.85,1.,refl.y);
        c-=.47*max(c-vec3f(.82),vec3f(0.));
    }else if(layer == -14){
        let excess=max(vec3f(0.),c-.71);
        c=c-excess+excess/(1.+excess*3.1);
    }else if(layer == -17){
        c=albedo*(.6+.6*up+.44*direct)+vec3f(.18,.19,.17)*smoothstep(.71,.81,n.y);
    }
    let edge=pow(1.-ndv,3.);
    c*=1.-edge*.24;
    c+=vec3f(1.,.73,.43)*pow(1.-ndv,2.)*smoothstep(.25,.78,dot(n,normalize(vec3f(.69,.49,-.53))))*select(.29,.51,studio);
    return c*mix(vec3f(1.),vec3f(.64,.74,.98),scene.params.y);
}

fn lamplight(pos:vec3f,n:vec3f,c:vec3f,d:f32)->vec3f{
    if(scene.lamp_count.x==0u || d>46.){return c;}
    var glow=vec3f(0.);
    for(var i=0u;i<scene.lamp_count.x;i++){
        let lamp=scene.lamps[i];
        let to=lamp.position.xyz-pos;
        let d2=dot(to,to);
        let x=d2*lamp.position.w;
        if(x>=1.){continue;}
        var amount=1.;
        if(lamp.walls.z>0.){
            let edges=lamp.walls.zw-abs(pos.xz-lamp.walls.xy);
            let edge=min(min(edges.x,edges.y),lamp.color.w-pos.y);
            amount=smoothstep(.04,.31,edge);
        }
        let facing=max(0.,dot(n,to)*inverseSqrt(.04+d2));
        let intensity=(1.-x)*(1.-x)/(1.+2.77*x);
        glow+=lamp.color.xyz*amount*(.163+.837*facing)*intensity;
    }
    // A broad, soft ramp keeps the local colour of paint and metal at the
    // wick. Keep the brightest parts of the painting below the white point.
    let bounce=glow/(1.+.69*glow);
    return c+max(vec3f(0.),1.-c)*bounce*(.123+.97*c);
}

@fragment fn object_fs(f:Fragment)->@location(0) vec4f{
    let t=scene.params.x;
    let night=scene.params.y;
    let sun=scene.light.xyz;
    let d=distance(scene.eye.xyz,f.pos);
    let uv=f.uv;
    let pos=f.pos;
    let layer=f.kind;
    // Objects between the camera and hero recede smoothly near the centre
    // of the frame. The shadow pass and authoritative collision stay intact.
    if(f.cutaway < -0.5){
        // Share the screen-space threshold between all layers, so stacked
        // clothing and armour don't get more opaque with every overdraw.
        let grain=fract(52.982*fract(dot(f.clip.xy,vec2f(.06711,.00583))));
        if(grain<max(-1.-f.cutaway,1.-smoothstep(.76,1.62,d))){discard;}
    }else if(f.cutaway>.5 || layer==16 || layer==17){
        let near=dot(pos-scene.eye.xyz,scene.forward.xyz);
        let centre=length(cross(pos-scene.eye.xyz,scene.forward.xyz));
        let end=scene.forward.w;
        let width=mix(.85,1.65,clamp(near/end,0.,1.));
        let shoulderY=scene.eye.y+end*scene.forward.y;
        let aboveFeet=smoothstep(shoulderY-1.08,shoulderY-.60,pos.y);
        let gap=(1.-smoothstep(width,width+.36,centre))*(1.-smoothstep(end-.14,end+.095,near))*aboveFeet;
        let grain=fract(52.982*fract(dot(f.clip.xy,vec2f(.06711,.00583))));
        if(grain<max(gap,1.-smoothstep(.85,1.38,d))){discard;}
    }
    if(layer == -21 || layer == -22){
        return vec4f(f.col,select(.84,.16,layer == -22));
    }
    if(layer == -23){
        let a=1.-abs(uv.x*2.-1.);
        return vec4f(f.col,a*a);
    }
    if(layer == -5){
        let a=clamp(1.-length(uv*2.-vec2f(1.)),0.,1.);
        return vec4f(.051,.025,.085,a*a*f.col.r);
    }
    if(layer == -6 || layer == -7 || layer == -8){
        let r=length(uv*2.-vec2f(1.));
        let a=select(pow(max(0.,1.-r),2.),1.,layer == -7);
        return vec4f(f.col,select(a,.33,layer == -8));
    }
    if(layer == -24){
        // Old glass. The two diagonal cuts alternate broad, uneven panes.
        // Soften the leading as it falls below a pixel at street distance.
        let diamond=vec2f(uv.x*1.55+uv.y*4.9,uv.x*1.55-uv.y*4.9);
        let rag=fract(diamond+.018*sin(diamond.yx*6.28));
        let lead=min(rag,1.-rag);
        let px=max(fwidth(diamond.x),fwidth(diamond.y));
        let edge=1.-smoothstep(.021,.055+min(.18,px),min(lead.x,lead.y));
        let daub=.5+.5*sin(dot(floor(diamond),vec2f(9.23,31.54)));
        let center=(1.-abs(uv.x))*(1.-abs(uv.y-.44));
        let warm=mix(f.col*vec3f(.91,.67,.67),f.col,clamp(uv.y+center,.04,1.));
        let cool=mix(vec3f(.18,.28,.36),vec3f(.68,.77,.78),uv.y);
        let reflected=mix(cool,warm,.45+.37*center+.18*night);
        let color=reflected*(.81+.16*daub+.26*night+.11*center);
        let bar=edge*(1.-smoothstep(.065,.25,px));
        return vec4f(fog(mix(color,vec3f(.21,.152,.162),bar*.72),d),1.);
    }
    if(layer == -25 || layer == -26){
        let flicker=sin(11.82*t+6.37*pos.x+pos.z*7.9);
        let glow=mix(vec3f(1.,.844,.425),f.col,smoothstep(.03,.81,uv.y));
        return vec4f(fog(glow*(1.12+.071*flicker),d),1.);
    }
    if(layer == -2){return vec4f(fog(f.col*1.16,d),1.);}
    var n=normalize(f.normal+vec3f(0.,.000001,0.));
    let dir=normalize(scene.eye.xyz-pos);
    let shade=shade_at(f,n);
    if(layer<=-10){
        let model=lamplight(pos,n,character(f,n,dir,shade),d);
        return vec4f(fog(mix(model,vec3f(1.,.85,.68),f.flash),d),1.);
    }
    var c=f.col;
    var metal=false;
    if(layer == -3){
        let meadow=paint(pos.xz*.19,0).rgb;
        let moss=paint(pos.xz*.127,3).rgb;
        let noise=.48+.24*sin(pos.x*.4+pos.z*.24)+.24*cos(pos.z*.7-pos.x*.15);
        let mask=clamp(f.col.x+(noise-.5)*.49,0.,1.);
        let dirt=paint(pos.xz*.22,1).rgb;
        let pave=paint(pos.xz*.28,2).rgb;
        var grass=mix(meadow,moss,clamp(noise*.68+.2,0.,1.))*vec3f(.83,.96,1.14);
        // Project painted stone down cliffs so the brush strokes keep their
        // width on the vertical faces. The high ridges have pale exposed ledges.
        let steep=1.-smoothstep(.48,.86,n.y+(noise-.5)*.11);
        // The source tile wraps by reflection. Break up the axis of symmetry
        // with long, oblique seams and an offset, coarser scale of pigment.
        let shear=vec2f(.099*sin(pos.y*.64+pos.x*.177+pos.z*.113),
                        .086*cos(pos.x*.4-pos.z*.385+pos.y*.142));
        let top=paint(pos.xz*.14+shear*.52,10).rgb;
        let xy=pos.xy*vec2f(.142,-.147)+pos.yx*vec2f(.052,.031)+shear;
        let zy=pos.zy*vec2f(.137,-.143)+pos.yz*vec2f(-.053,-.031)+shear;
        let face_blend=smoothstep(-.42,.42,abs(n.x)-abs(n.z));
        let veins=paint((pos.xz*.72+pos.zx*.38+pos.yy*vec2f(.18,-.94))*.074,10).rgb;
        let side=mix(mix(paint(xy,10).rgb,paint(zy,10).rgb,face_blend),veins,.31);
        let rock=mix(top,side,steep);
        let stratum=sin(pos.y*1.77+pos.x*.19+pos.z*.14+noise*.88);
        let face=rock*vec3f(.74,.67,.82)*(1.+steep*(stratum*.072+noise*.12));
        grass=mix(grass,face,max(f.col.z,steep));
        // Broad changes in pigment follow the same passes as the world map.
        let u=pos.x-15.*sin(pos.z*.039)-7.*cos(pos.z*.083);
        let v=pos.z-15.*sin(pos.x*.034)-8.*cos(pos.x*.073)+10.*sin((pos.x+pos.z)*.017);
        let estuary=pos.z-7.*cos(pos.x*.08);
        // Blend over the actual watersheds at the edge of the old map.
        // On the south coast, the rivers separate the dunes from the fen.
        let rose=smoothstep(-21.,21.,-323.+12.*sin(pos.x*.034)+9.*cos(pos.x*.068)-.34*max(0.,abs(pos.x)-274.)-126.*smoothstep(530.,636.,abs(pos.x))-pos.z);
        let west=smoothstep(-25.,26.,-318.+15.*sin(pos.z*.039)+8.*cos(pos.z*.083)-pos.x);
        let east=smoothstep(-29.,27.,pos.x-316.-14.*cos(pos.z*.043)-9.*sin(pos.z*.093));
        let westBank=-84.-6.*sin((pos.z-3.)*.06)-2.*sin(pos.z*.12);
        let eastBank=153.+9.*sin(pos.z*.046)-6.*cos(pos.z*.021);
        let morrow=max(west,smoothstep(295.,357.,pos.z-18.*cos(pos.x*.046))*smoothstep(-16.,12.,westBank-pos.x))*(1.-rose);
        let silk=max(east,smoothstep(293.,338.,pos.z+14.*sin(pos.x*.035))*smoothstep(-14.,14.,pos.x-eastBank))*(1.-rose);
        let frontier=max(rose,max(morrow,silk));
        let frost=smoothstep(102.,149.,-v)*(1.-smoothstep(92.,141.,abs(u)))*(1.-frontier);
        let ash=smoothstep(98.,148.,u)*smoothstep(83.,142.,-v);
        let amber=smoothstep(91.,156.,-u)*(1.-smoothstep(51.,109.,abs(v)));
        let fen=smoothstep(94.,164.,-u)*smoothstep(39.,102.,-v);
        let veil=smoothstep(101.,141.,estuary)*smoothstep(48.,125.,-u);
        let salt=smoothstep(103.,168.,estuary)*smoothstep(121.,188.,u);
        grass=mix(grass,grass*vec3f(1.32,1.02,.71)+vec3f(.09,.033,.0),amber);
        grass=mix(grass,grass*vec3f(1.13,.77,.71)+vec3f(.04,.01,.03),fen);
        grass=mix(grass,grass*vec3f(.96,.85,1.51)+vec3f(.074,.006,.136),veil);
        grass=mix(grass,(grass*.31+rock*.69)*vec3f(1.12,.64,.59),ash);
        grass=mix(grass,mix(dirt,rock,.38)*vec3f(1.13,1.17,1.21),salt*.77);
        let orchard=mix(meadow*vec3f(1.09,.79,.78)+vec3f(.12,.06,.02),moss*vec3f(1.13,1.03,.82),noise);
        let grove=mix(meadow*vec3f(.41,.70,1.36),moss*vec3f(.56,.93,1.31),noise)+vec3f(.014,.045,.112);
        grass=mix(grass,mix(orchard,face*vec3f(1.21,.97,1.06),steep),rose);
        grass=mix(grass,mix(grove,face*vec3f(.69,1.06,1.09),steep),morrow);
        let wave=sin(pos.x*1.18+pos.z*2.41+4.*sin(pos.x*.107+pos.z*.483)+noise*3.1);
        let sand=dirt*vec3f(1.12,.91,.7)+vec3f(.108,.077,.034)+vec3f(.027*wave+.103*noise);
        let sandstone=mix(vec3f(.99,.48,.34),vec3f(1.32,.93,.49),smoothstep(-.6,.79,stratum*.61+sin(pos.y*.52)))*rock;
        let oasis=1.-smoothstep(.19,.85,pos.y+noise*.269);
        grass=mix(grass,mix(mix(sand,grove,oasis),sandstone,steep),silk);
        let snow=rock*vec3f(.39,.43,.48)+vec3f(.54,.56,.59);
        let elevation=pos.y+noise*5.7+rock.r*3.1;
        let peak=smoothstep(27.,36.,elevation)*(1.-ash)*(1.-frontier);
        grass=mix(grass,snow,max(frost,peak)*smoothstep(.39,.8,n.y+noise*.09));
        grass=mix(grass,dirt*vec3f(1.16,1.13,1.18),.96*(1.-smoothstep(-.49,.045,pos.y))*(1.-f.col.y));
        let road=mix(dirt*vec3f(.9,.89,.94),dirt*vec3f(.89,.68,.44),silk);
        let court=mix(pave,pave*vec3f(1.14,.955,.826),silk);
        let track=mix(road,court,f.col.y);
        c=mix(grass,mix(track,snow,frost*.37),mask*(1.-steep*.79));
        c*=.93+.055*cos(pos.z*.57+pos.x*.23)+.05*sin(pos.x*.35-pos.z*.24);
    }else if(layer == -4){
        let wave=paint(pos.xz*.08+vec2f(t*.013,-t*.025),11).rgb;
        let wave2=paint(pos.zx*.14+vec2f(-t*.04,t*.021),11).rgb;
        let water=mix(wave,wave2,.46)*vec3f(.77,1.15,1.08);
        let fres=pow(max(0.,1.-abs(dir.y)),3.);
        let reflected=mix(water,vec3f(.56,.82,.96),.13+fres*.7)+vec3f(.7,.5,.3)*smoothstep(.62,.85,wave.g*wave2.g);
        return vec4f(fog(reflected*(1.-night*.5)*(.7+.3*shade),d),.89);
    }else if(layer>=0){
        let brush=paint(uv,layer);
        if(layer>=16){
            if(brush.a<.42){discard;}
            n=normalize(n*.35+vec3f(.15,.83,0.));
            let bloom=layer==16 && f.col.r>1.02 && f.col.g<.5 && pos.z < -284.;
            c*=brush.rgb*vec3f(.96,.915,1.);
            if(bloom){
                c=mix(vec3f(.52,.095,.15),vec3f(1.24,.827,.907),clamp(brush.g*1.1-.08,0.,1.));
                c*=.93+.18*cos(pos.x*3.+pos.y*3.1+pos.z*2.7);
            }
            let hoarfrost=smoothstep(114.,178.,-pos.z)*(1.-smoothstep(89.,126.,abs(pos.x)))*(1.-smoothstep(289.,329.,-pos.z));
            c=mix(c,vec3f(.811,.898,1.)*(.6+.59*brush.g),hoarfrost*smoothstep(.16,.66,brush.g));
            let indigo=smoothstep(119.,158.,pos.z)*smoothstep(61.,141.,-pos.x)*(1.-smoothstep(298.,343.,max(-pos.x,pos.z)));
            c=mix(c,c.zxy*vec3f(1.05,.82,1.12)+vec3f(.12,.06,.12),indigo*.74);
        }else if(layer>=12){
            let l=dot(brush.rgb,vec3f(.3,.5,.2));
            c*=mix(vec3f(.75+l*.55),brush.rgb*1.65,.32);
            metal=layer<14;
        }else if(layer==4){
            // Preserve the builders' local stone under the mortar texture.
            let value=dot(brush.rgb,vec3f(.26,.56,.18));
            c*=mix(brush.rgb,vec3f(.21+value*.93),.55);
        }else{c*=brush.rgb;}
    }
    let lambert=max(0.,dot(n,sun));
    let sky=clamp(n.y*.5+.5,0.,1.);
    let ambient=mix(vec3f(.43,.335,.37),vec3f(.72,.79,.93),sky);
    var lit=ambient+vec3f(.66,.546,.35)*shade*lambert;
    lit*=mix(vec3f(1.),vec3f(.51,.61,.85),night);
    if(scene.params.z>.5){lit=vec3f(.41,.39,.49)+vec3f(.66,.62,.49)*max(0.,dot(n,normalize(vec3f(-.63,.65,.66))))+vec3f(.31*sky);}
    c*=lit;
    let rim=pow(1.-clamp(dot(dir,n),0.,1.),3.)*max(0.,n.y+.4);
    c+=vec3f(.99,.74,.38)*rim*select(.12,.34,scene.params.z>.5)*shade;
    if(metal){
        let spec=pow(max(0.,dot(n,normalize(sun+dir))),24.);
        c*=.77+.22*sky+.14*sin(n.y*13.);
        c+=mix(vec3f(.07,.04,.05),vec3f(.25,.36,.48),sky)*.29+spec*vec3f(1.,.85,.56)*shade;
    }
    c=mix(lamplight(pos,n,c,d),vec3f(1.,.79,.65),f.flash);
    return vec4f(fog(c,d),1.);
}

struct SkyOut {
    @builtin(position) clip: vec4f,
    @location(0) view: vec2f,
}
@vertex fn sky_vs(@builtin(vertex_index) id:u32)->SkyOut{
    let xy=vec2f(select(-1.,3.,id==1),select(-1.,3.,id==2));
    return SkyOut(vec4f(xy,0.,1.),xy);
}
fn hash(p:vec2f)->f32{
    var v=fract(p.xyx*vec3f(.1031,.103,.0973));
    v+=vec3f(dot(v,v.yzx+vec3f(33.33)));
    return fract((v.x+v.y)*v.z);
}
fn noise(p:vec2f)->f32{
    let i=floor(p);
    var f=fract(p); f=f*f*(vec2f(3.)-2.*f);
    return mix(mix(hash(i),hash(i+vec2f(1.,0.)),f.x),mix(hash(i+vec2f(0.,1.)),hash(i+vec2f(1.)),f.x),f.y);
}
@fragment fn sky_fs(f:SkyOut)->@location(0) vec4f{
    let v=normalize(scene.forward.xyz+scene.right.xyz*f.view.x+scene.up.xyz*f.view.y);
    let night=scene.params.y;
    let y=max(.001,v.y);
    var day=mix(vec3f(1.,.895,.738),vec3f(.21,.59,.85),smoothstep(-.05,.44,y));
    day=mix(day,vec3f(.09,.26,.56),smoothstep(.37,.95,y));
    var c=mix(day,vec3f(.09,.135,.29)+vec3f(.18*(1.-y)),night);
    let p=v.xz/(y+.07)*1.23+vec2f(scene.params.x*.006);
    let n=.53*noise(p)+.24*noise(p*2.7)+.13*noise(p*5.2)+.066*noise(p*12.)+.032*noise(p*25.);
    let light=max(0.,dot(v,scene.light.xyz));
    let clouds=mix(vec3f(1.,.966,.88),vec3f(.68,.76,.9),smoothstep(.56,.84,n));
    c=mix(c,clouds*(1.-.56*night),smoothstep(.51,.66,n)*smoothstep(.005,.12,y));
    c+=vec3f(1.,.72,.35)*(pow(light,12.)*.34+pow(light,180.)*.54+smoothstep(.9991,.9995,light));
    c+=vec3f(smoothstep(.9982,1.,hash(floor(v.xz/y*350.)))*night*smoothstep(.04,.3,y));
    return vec4f(c,1.);
}
