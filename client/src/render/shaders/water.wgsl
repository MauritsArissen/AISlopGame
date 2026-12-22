struct Sea {
    @builtin(position) clip: vec4f,
    @location(0) pos: vec3f,
}
@vertex fn water_vs(@builtin(vertex_index) id:u32)->Sea{
    let corner=vec2f(select(-1.,1.,id==1u || id==2u || id==4u),select(-1.,1.,id==2u || id==4u || id==5u));
    let span=scene.sky.mist.w+40.;
    let p=vec3f(scene.eye.x+corner.x*span,scene.levels.x,scene.eye.z+corner.y*span);
    return Sea(scene.vp*vec4f(p,1.),p);
}
fn swell(uv:vec2f)->vec2f{
    let r=textureSample(relief_atlas,paint_sampler,uv,11);
    let turn=1.-2.*vec2f(vec2i(floor(uv))&vec2i(1));
    return (r.xy*2.-1.)*turn;
}
fn mirrored(start:vec3f,r:vec3f,jitter:f32)->vec4f{
    // March the reflected ray through the picture itself.
    var step_=.32;
    var t=.12+step_*jitter;
    var last=0.;
    for(var i=0;i<30;i++){
        let p=start+r*t;
        let q=scene.vp*vec4f(p,1.);
        if(q.w<.1){break;}
        let uv=vec2f(q.x/q.w*.5+.5,.5-q.y/q.w*.5);
        if(any(uv<vec2f(0.)) || any(uv>vec2f(1.))){break;}
        let z=reach_at(uv);
        let gap=q.w-z;
        if(gap>0. && gap<step_*2.2+.35){
            var a=last;
            var b=t;
            var hit=uv;
            for(var k=0;k<5;k++){
                let mid=(a+b)*.5;
                let m=scene.vp*vec4f(start+r*mid,1.);
                hit=vec2f(m.x/m.w*.5+.5,.5-m.y/m.w*.5);
                if(m.w>reach_at(hit)){b=mid;}else{a=mid;}
            }
            let y=scene.eye.y+view_ray(hit).y*reach_at(hit);
            if(y<scene.levels.x-.04){return vec4f(0.);}
            let edge=min(min(hit.x,1.-hit.x)*7.,min(hit.y,1.-hit.y)*9.);
            let fade=clamp(edge,0.,1.)*(1.-smoothstep(120.,190.,t));
            return vec4f(textureSampleLevel(first,clamp_sampler,hit,0.).rgb,fade);
        }
        last=t;
        t+=step_;
        step_*=1.19;
    }
    return vec4f(0.);
}
@fragment fn water_fs(f:Sea)->@location(0) vec4f{
    let s=scene.sky;
    let t=scene.params.x;
    let pos=f.pos;
    let size=scene.view.xy;
    let uv=f.clip.xy*scene.view.zw;
    let ray=view_ray(uv);
    let z=dot(pos-scene.eye.xyz,scene.forward.xyz);
    let d=distance(scene.eye.xyz,pos);
    let v=(scene.eye.xyz-pos)/d;
    let breeze=gust(pos.xz);

    let far=1./(1.+d*.021);
    var w=swell(pos.xz*.083+vec2f(t*.013,-t*.021))*.62;
    w+=swell(pos.zx*vec2f(.171,.163)+vec2f(-t*.031,t*.019))*.42;
    w+=swell(pos.xz*.41+vec2f(t*.049,t*.043))*.2*(.4+breeze);
    let n=normalize(vec3f(w.x*(.27+.14*breeze)*far,1.,w.y*(.27+.14*breeze)*far));

    let floor_z=reach_at(uv);
    let still=max(scene.levels.x-(scene.eye.y+ray.y*floor_z),0.);
    let shift=n.xz*.055*clamp(still*1.4,0.,1.)*vec2f(size.y/size.x,1.)/(1.+z*.06);
    var bent=uv+shift;
    var bottom_z=reach_at(bent);
    if(bottom_z<z){bent=uv;bottom_z=floor_z;}
    var bed=scene.eye.xyz+view_ray(bent)*bottom_z;
    let deep=max(scene.levels.x-bed.y,0.);
    let path=clamp(distance(bed,pos),0.,60.);
    var below=textureSampleLevel(first,clamp_sampler,bent,0.).rgb;

    let shade=sunlit(pos,vec3f(0.,1.,0.))*cloud_shade(pos);
    // Bright nets of light play over the shallows.
    let flow=vec2f(t*.021,t*.013);
    let net=min(field(bed.xz*.115+flow).w,field(bed.zx*.137-flow*1.3+.4).w);
    below*=1.+s.key.rgb*1.5*net*shade*smoothstep(.02,.4,deep)*exp(-deep*.62);

    let murk=scene.water.w;
    let absorb=vec3f(.52,.135,.105)*(1.+murk*1.7);
    let light=s.key.rgb*.33*(.35+.65*shade)*max(s.light.y,.15)+s.fill.rgb*.75;
    let body=linear(scene.water.rgb)*light;
    let clear=exp(-absorb*path*.85);
    let milky=1.-exp(-path*(.17+murk*.33));
    var c=mix(below*clear,body,milky);
    // Sun shines through the back of each small crest.
    let paintwork=textureSample(atlas,paint_sampler,pos.xz*.083+vec2f(t*.013,-t*.021),11).rgb;
    c+=body*smoothstep(.36,.8,paintwork.g)*(.35+.9*pow(max(dot(-v,s.light.xyz),0.),4.))*smoothstep(.1,.9,deep);

    let nv=max(dot(n,v),0.);
    let fresnel=(.03+.97*pow(1.-nv,4.6))*smoothstep(.0,.16,still);
    var r=reflect(-v,n);
    r.y=abs(r.y)+.004;
    r=normalize(r);
    var mirror=heavens(r);
    let bank=cover(pos.xz+r.xz/max(r.y,.06)*330.);
    let edge=.66-.33*s.weather.x;
    mirror=mix(mirror,s.key.rgb*.42+s.fill.rgb*.72,smoothstep(edge,edge+.17,bank)*.7*smoothstep(.02,.2,r.y));
    if(scene.detail.y>.5){
        let hit=mirrored(pos,normalize(reflect(-v,normalize(vec3f(n.x*.55,1.,n.z*.55)))),dither(f.clip.xy));
        mirror=mix(mirror,hit.rgb,hit.a);
    }
    c=mix(c,mirror,clamp(fresnel,0.,1.));
    c+=s.key.rgb*shade*min(glossy(normalize(vec3f(n.x*1.9,1.,n.z*1.9)),v,s.light.xyz,.17)*.085,3.5);

    // Foam gathers where the water runs out, in two slow breaths.
    let lace=field(pos.xz*.27+vec2f(t*.009,-t*.006)).y*.62+field(pos.zx*.61-t*.011).y*.38;
    let breath=.5+.5*sin(t*.83+field(pos.xz*.03).x*15.);
    let rim=1.-smoothstep(.03,.13+.11*breath,still+(lace-.5)*.2);
    let line_=smoothstep(.055,.0,abs(still-.24-.16*breath-(lace-.5)*.2))*.55;
    let caps=smoothstep(.73,.93,paintwork.g+breeze*.13)*smoothstep(.5,1.6,deep)*.4*far;
    let foam=clamp((rim+line_)*smoothstep(.36,.62,lace)+caps,0.,1.)*(1.-smoothstep(60.,150.,d));
    c=mix(c,vec3f(.83,.9,.92)*(s.key.rgb*.42*shade+s.fill.rgb*.9),foam*.86);
    c+=lamplight(pos,n,v,.24).shine*.12;
    return vec4f(atmosphere(c,pos),1.);
}
