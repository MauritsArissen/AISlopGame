// Living grass. Each instance is one small clump of five curved blades.
struct Clump {
    @location(0) root: vec3f,
    @location(1) look: vec4f, // height, bearing, seed, order of disappearance
    @location(2) biome: vec4f,
    @location(3) soil: vec4f, // wear of the path, slope, dryness
    @builtin(vertex_index) id: u32,
}
struct Blade {
    @builtin(position) clip: vec4f,
    @location(0) pos: vec3f,
    @location(1) normal: vec3f,
    @location(2) color: vec3f,
    @location(3) tip: vec2f,
}
fn sampled(uv:vec2f,layer:i32)->vec3f{
    // Sixteen texels are left of the whole picture.
    return textureSampleLevel(atlas,paint_sampler,uv,layer,f32(textureNumLevels(atlas))-5.).rgb;
}
@vertex fn turf_vs(c:Clump)->Blade{
    var out:Blade;
    let eye=scene.eye.xyz;
    let to=c.root-eye;
    let d=length(to.xz);
    let reach_=scene.levels.y;
    // Clumps thin out with distance in a fixed random order, and the ones
    // that stay grow a little wider. Nothing pops as the camera moves.
    let share=1.-smoothstep(.22,1.,d/reach_)*.93;
    let grow=smoothstep(0.,.07,share-c.look.w)*(1.-smoothstep(.93,1.,d/reach_));
    let near=smoothstep(.5,1.7,length(to));
    let blade=c.id/7u;
    let k=c.id%7u;
    let t=f32(k/2u)/3.;
    let side=select(select(1.,-1.,(k&1u)==1u),0.,k==6u);
    let seed=c.look.z*61.+f32(blade)*7.31;
    let r=vec4f(hash(vec2f(seed,1.7)),hash(vec2f(seed,8.1)),hash(vec2f(seed,3.3)),hash(vec2f(seed,5.9)));
    let bearing=(c.look.y+f32(blade)*.2+r.x*.21)*2.*PI;
    let face=vec3f(cos(bearing),0.,sin(bearing));
    let base=c.root+vec3f(cos(bearing*1.7+r.y*6.),0.,sin(bearing*1.7+r.y*6.))*(.04+.17*r.z);
    let tall=(.13+c.look.x*.62)*(.62+.6*r.w)*grow*near;
    let breeze=gust(base.xz);
    let time=scene.params.x;
    let sway=sin(time*(1.9+r.x)+base.x*.9+base.z*.7+r.y*6.)*.07+sin(time*5.3+r.z*20.)*.028*breeze;
    var lean=face*(.17+.36*r.y)+vec3f(WIND.x,0.,WIND.y)*(breeze*.82+sway);
    var crush=0.;
    for(var i=0;i<8;i++){
        let m=scene.movers[i];
        if(m.w<=0.){continue;}
        let away=base.xz-m.xz;
        let q=length(away)/m.w;
        if(q<1. && abs(base.y-m.y)<.8){
            let push=(1.-q)*(1.-q*.35);
            lean+=vec3f(away.x,0.,away.y)/max(length(away),.02)*push*1.5;
            crush=max(crush,push*.62);
        }
    }
    var lay=1.;
    for(var i=0;i<12;i++){
        let m=scene.clearings[i];
        if(m.w<=0.){continue;}
        lay=min(lay,1.-m.w*.87*(1.-smoothstep(.0,.35,distance(base.xz,m.xy)-m.z)));
    }
    let height=tall*lay;
    let l=length(lean);
    let curve=lean*min(1.,1.05/max(l,.001));
    let stand=height*(1.-crush);
    let bend_=t*t;
    var p=base+vec3f(curve.x*bend_*height,stand*t*(1.-.32*min(l,1.)*t),curve.z*bend_*height);
    // Follow the ground under the clump.
    p.y+=dot(c.soil.yz*2.-1.,(p.xz-c.root.xz))*1.;
    var across=vec3f(-face.z,0.,face.x);
    let view=normalize(p-eye);
    let flat_view=normalize(cross(view,vec3f(0.,1.,0.)));
    across=normalize(mix(across*select(-1.,1.,dot(across,flat_view)>=0.),flat_view,.42));
    let pixel=length(to)*length(scene.up.xyz)*2.*scene.view.w;
    let full=(.013+.016*r.z)*(1.+1.5*smoothstep(.15,1.,d/reach_));
    let width=max(full,pixel*.62)*(1.-pow(t,2.3)*.86);
    p+=across*side*width;
    let along=normalize(vec3f(curve.x*2.*t,1.-.4*t,curve.z*2.*t));
    var n=normalize(cross(across,along));
    n*=select(-1.,1.,dot(n,view)<=0.);
    out.normal=normalize(mix(vec3f(0.,1.,0.),n,.40)+across*side*.32);
    out.pos=p;
    out.clip=scene.vp*vec4f(p,1.);

    let patches=field(c.root.zx*.023+.37);
    let macro_=field(c.root.xz*.0061);
    let q=c.root.xz;
    var tone=meadow_tone(sampled(q*.24,0),sampled(q*.17,3),sampled(q*.2,1),q,patches,c.biome);
    let wild=wilds(c.biome);
    if(wild.y>.02 && wild.x>17.5){tone=mix(tone,sampled(q*.21,18)*vec3f(.94,1.02,.86),wild.y*.8*swathe(q));}
    let ash=ashen(c.biome);
    var paint_=tone*(.9+.21*macro_.x+(macro_.z-.5)*vec3f(.13,.02,-.10));
    paint_*=mix(vec3f(.93,.98,1.08),vec3f(1.12,1.04,.83),(r.x*.7+c.soil.w*.5)*(1.-.8*ash));
    paint_=cinder(paint_,ash*.9);
    paint_*=.86+.28*r.w;
    // Silver backs flash where a gust presses the meadow down.
    let silver=smoothstep(.34,.95,breeze)*t;
    out.color=linear(paint_*mix(vec3f(.86,.89,.92),vec3f(1.17,1.15,1.0),t))*(1.+.42*silver);
    out.tip=vec2f(t,cloud_shade(c.root));
    if(grow<=.001){out.clip=vec4f(0.,0.,-1.,1.);}
    return out;
}
@fragment fn turf_fs(f:Blade)->@location(0) vec4f{
    let s=scene.sky;
    let n=normalize(f.normal);
    let v=normalize(scene.eye.xyz-f.pos);
    let l=s.light.xyz;
    let nl=dot(n,l);
    let root=.56+.44*smoothstep(-.05,.75,f.tip.x);
    let shade=sunlit(f.pos+vec3f(0.,.03,0.),vec3f(0.,1.,0.))*f.tip.y;
    let back=pow(clamp(dot(-v,l),0.,1.),3.);
    let direct=s.key.rgb*shade*(f.color*(max(nl,0.)*.88+.1)
        +f.color*vec3f(1.08,1.16,.66)*back*.85*f.tip.x
        +vec3f(.022)*glossy(n,v,l,.42)*f.tip.x);
    let fill=f.color*mix(s.bounce.rgb,s.fill.rgb,.42+.58*f.tip.x);
    let c=(direct+fill)*root+f.color*lamplight(f.pos,n,v,1.).diffuse*root;
    let share=clamp(luma(fill*root)/max(luma(c),.0001),0.,1.);
    return vec4f(atmosphere(c,f.pos),share*.55);
}
