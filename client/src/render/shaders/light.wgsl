@group(1) @binding(0) var shadow_map: texture_depth_2d_array;
@group(1) @binding(1) var shadow_sampler: sampler_comparison;

fn slice_shade(k:i32,p:vec3f,bias:f32)->f32{
    // A five texel wide tent from nine bilinear comparisons.
    let size=f32(textureDimensions(shadow_map).x);
    let uv=p.xy*size;
    let base=floor(uv+.5);
    let s=uv.x+.5-base.x;
    let t=uv.y+.5-base.y;
    let o=(base-vec2f(.5))/size;
    let z=p.z-bias;
    if(scene.detail.z<.5){
        let d=.75/size;
        return .25*(textureSampleCompareLevel(shadow_map,shadow_sampler,p.xy+vec2f(d,d),k,z)
            +textureSampleCompareLevel(shadow_map,shadow_sampler,p.xy+vec2f(-d,d),k,z)
            +textureSampleCompareLevel(shadow_map,shadow_sampler,p.xy+vec2f(-d,-d),k,z)
            +textureSampleCompareLevel(shadow_map,shadow_sampler,p.xy+vec2f(d,-d),k,z));
    }
    let u=vec3f((3.*s-4.),7.,-(3.*s+1.));
    let v=vec3f((3.*t-4.),7.,-(3.*t+1.));
    let uw=vec3f(4.-3.*s,7.,1.+3.*s);
    let vw=vec3f(4.-3.*t,7.,1.+3.*t);
    let us=vec3f((3.-2.*s)/uw.x-2.,(3.+s)/uw.y,s/uw.z+2.)/size;
    let vs=vec3f((3.-2.*t)/vw.x-2.,(3.+t)/vw.y,t/vw.z+2.)/size;
    var sum=0.;
    for(var i=0;i<3;i++){
        sum+=vw[i]*(uw.x*textureSampleCompareLevel(shadow_map,shadow_sampler,o+vec2f(us.x,vs[i]),k,z)
            +uw.y*textureSampleCompareLevel(shadow_map,shadow_sampler,o+vec2f(us.y,vs[i]),k,z)
            +uw.z*textureSampleCompareLevel(shadow_map,shadow_sampler,o+vec2f(us.z,vs[i]),k,z));
    }
    return sum/144.;
}
fn slice(k:i32,pos:vec3f)->vec3f{
    let p=scene.cascades[k]*vec4f(pos,1.);
    return vec3f(p.x*.5+.5,.5-p.y*.5,p.z);
}
fn sunlit(pos:vec3f,n:vec3f)->f32{
    let count=i32(scene.params.w);
    if(count==0){return 1.;}
    let nl=dot(n,scene.sky.light.xyz);
    let slope=clamp(1.-nl,0.,1.);
    var shade=1.;
    for(var k=0;k<count;k++){
        // Step off the surface along its normal, in units of the texel.
        let texel=scene.texels[k];
        let p=slice(k,pos+n*texel*(.6+1.9*slope));
        let edge=max(abs(p.x-.5),abs(p.y-.5));
        if(edge>.492 || p.z<=0. || p.z>=1.){continue;}
        shade=slice_shade(k,p,.00004);
        let seam=smoothstep(.43,.49,edge);
        if(seam>0.){
            var next=1.;
            if(k+1<count){
                let q=slice(k+1,pos+n*scene.texels[k+1]*(.6+1.9*slope));
                next=slice_shade(k+1,q,.00004);
            }
            shade=mix(shade,next,seam);
        }
        break;
    }
    return shade;
}

struct Surface {
    albedo: vec3f, // linear
    n: vec3f,
    rough: f32,
    metal: f32,
    through: f32, // thin leaves and petals pass on the light behind them
    hollow: f32, // painted crevices
}
fn glossy(n:vec3f,v:vec3f,l:vec3f,rough:f32)->f32{
    let h=normalize(l+v);
    let nh=max(dot(n,h),0.);
    let a=rough*rough;
    let a2=a*a;
    let d=a2/(PI*sq(nh*nh*(a2-1.)+1.));
    let nl=max(dot(n,l),0.);
    let nv=max(dot(n,v),.03);
    let k=a*.5;
    return min(d*nl/(4.*(nl*(1.-k)+k)*(nv*(1.-k)+k)),24.);
}
fn schlick(f0:vec3f,x:f32)->vec3f{
    return f0+(vec3f(1.)-f0)*pow(clamp(1.-x,0.,1.),5.);
}
fn ambient(n:vec3f,pos:vec3f)->vec3f{
    let s=scene.sky;
    let up=n.y*.5+.5;
    var fill=mix(s.bounce.rgb,s.fill.rgb,up*up*(3.-2.*up));
    let side=max(dot(normalize(n.xz+vec2f(1e-4)),normalize(s.sun.xz+vec2f(1e-4))),0.)*(1.-abs(n.y));
    fill+=s.glow.rgb*s.glow.w*side*.055;
    let room=inside(pos);
    if(room>0.){
        // Plaster and timber return the warm light of the hearth.
        let warm=mix(vec3f(.34,.245,.185),vec3f(.49,.42,.36),up)*(.62-.2*scene.params.y);
        fill=mix(fill,warm,room);
    }
    return fill;
}
struct Glow { diffuse: vec3f, shine: vec3f }
fn lamplight(pos:vec3f,n:vec3f,v:vec3f,rough:f32)->Glow{
    var g=Glow(vec3f(0.),vec3f(0.));
    if(distance(scene.eye.xyz,pos)>74.){return g;}
    for(var i=0u;i<scene.lamp_count.x;i++){
        let lamp=scene.lamps[i];
        let to=lamp.position.xyz-pos;
        let d2=dot(to,to);
        let x=d2*lamp.position.w;
        if(x>=1.){continue;}
        var amount=1.;
        if(lamp.walls.z>0.){
            let relative=pos.xz-lamp.walls.xy;
            let edges=lamp.walls.zw-abs(vec2f(dot(relative,lamp.axis.xy),dot(relative,lamp.axis.zw)));
            let edge=min(min(edges.x,edges.y),lamp.color.w-pos.y);
            amount=smoothstep(.04,.31,edge);
        }
        let l=to*inverseSqrt(.04+d2);
        let facing=max(0.,dot(n,l)*.86+.14);
        let e=lamp.color.xyz*amount*sq(1.-x*x)/(1.+9.*x);
        g.diffuse+=e*facing;
        if(rough<.7){g.shine+=e*glossy(n,v,normalize(to),max(rough,.24))*.5;}
    }
    return g;
}
// Returns the light that leaves a surface. Alpha carries the share of it
// that came from the sky and room, the only part contact shadows may dim.
fn illuminate(m:Surface,pos:vec3f,shade:f32)->vec4f{
    let s=scene.sky;
    let v=normalize(scene.eye.xyz-pos);
    let l=s.light.xyz;
    let nl=dot(m.n,l);
    let nv=clamp(dot(m.n,v),0.,1.);
    let f0=mix(vec3f(.04),m.albedo,m.metal);
    let matte=m.albedo*(1.-m.metal*.86);
    let clear=shade*cloud_shade(pos)*(1.-inside(pos)*.82);
    var direct=matte*max(nl,0.);
    if(m.through>0.){
        let back=pow(clamp(dot(-v,l),0.,1.),3.);
        direct+=m.albedo*vec3f(1.12,1.18,.55)*m.through*(max(-nl,0.)*.55+.16+1.35*back);
    }
    if(m.rough<.93){
        direct+=schlick(f0,max(dot(v,normalize(l+v)),0.))*glossy(m.n,v,l,m.rough);
    }
    direct*=s.key.rgb*clear;
    let fill=ambient(m.n,pos);
    var soft=matte*fill*m.hollow;
    let r=reflect(-v,m.n);
    let sheen=schlick(f0,nv)*(1.-m.rough)*(1.-m.rough*.5);
    if(m.rough<.72){
        var mirror=mix(s.bounce.rgb*.9,heavens(vec3f(r.x,abs(r.y),r.z)),smoothstep(-.32,.2,r.y));
        // A dark treeline between ground and sky gives polish its bite.
        mirror*=1.-.55*m.metal*smoothstep(.2,.02,abs(r.y+.02));
        mirror=mix(mirror,fill*1.35,inside(pos));
        // Steel greys the sky it mirrors instead of turning blue with it.
        mirror=mix(mirror,luma(mirror)*vec3f(1.05,1.,.93),.68*m.metal);
        // Worked metal always finds something bright to mirror.
        let polished=m.albedo*(mirror*1.15+fill*.5)*m.metal*(1.-m.rough*.6);
        soft+=(mirror*sheen*(1.-m.metal)+polished)*m.hollow;
    }
    // Painted characters and props keep a readable lit edge at any hour.
    soft+=matte*fill*pow(1.-nv,3.)*max(m.n.y+.35,0.)*.75;
    let lamps=lamplight(pos,m.n,v,m.rough);
    let near=matte*lamps.diffuse+lamps.shine*mix(vec3f(.05),m.albedo,m.metal);
    let c=direct+soft+near;
    return vec4f(c,clamp((luma(soft)+.45*luma(near))/max(luma(c),.0001),0.,1.));
}
