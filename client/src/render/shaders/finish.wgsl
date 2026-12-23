// From depth to the finished photograph.
@group(3) @binding(0) var depths: texture_depth_multisampled_2d;
@group(3) @binding(1) var samples: texture_multisampled_2d<f32>;

@fragment fn reach_fs(f:Screen)->@location(0) vec4f{
    let d=textureLoad(depths,vec2i(f.clip.xy),0);
    return vec4f(select(60000.,.06/d,d>.000001),0.,0.,1.);
}

// The nearest of four keeps a thin post or branch in the soft passes.
@fragment fn thin_fs(f:Screen)->@location(0) vec4f{
    let at=vec2i(f.clip.xy)*2;
    let end=vec2i(textureDimensions(reach))-1;
    let odd=(vec2i(f.clip.xy).x+vec2i(f.clip.xy).y)&1;
    let a=textureLoad(reach,min(at,end),0).x;
    let b=textureLoad(reach,min(at+vec2i(1,1),end),0).x;
    return vec4f(select(min(a,b),max(a,b),odd==1),0.,0.,1.);
}

// Contact shadows. Search the horizon in a few directions and measure how
// much of the sky above each point stays open.
fn eye_space(uv:vec2f,z:f32)->vec3f{
    let k=vec2f(length(scene.right.xyz),length(scene.up.xyz));
    return vec3f((uv.x*2.-1.)*k.x*z,(1.-uv.y*2.)*k.y*z,z);
}
@fragment fn occlusion_fs(f:Screen)->@location(0) vec4f{
    let z=reach_at(f.uv);
    if(z>170.){return vec4f(1.,z,0.,1.);}
    let size=vec2f(textureDimensions(reach));
    let px=1./size;
    let p=eye_space(f.uv,z);
    let l=eye_space(f.uv-vec2f(px.x,0.),reach_at(f.uv-vec2f(px.x,0.)));
    let r=eye_space(f.uv+vec2f(px.x,0.),reach_at(f.uv+vec2f(px.x,0.)));
    let u=eye_space(f.uv-vec2f(0.,px.y),reach_at(f.uv-vec2f(0.,px.y)));
    let b=eye_space(f.uv+vec2f(0.,px.y),reach_at(f.uv+vec2f(0.,px.y)));
    let dx=select(r-p,p-l,abs(l.z-p.z)<abs(r.z-p.z));
    let dy=select(p-b,u-p,abs(u.z-p.z)<abs(b.z-p.z));
    var n=normalize(cross(dx,dy));
    let v=-normalize(p);
    if(dot(n,v)<0.){n=-n;}
    let world=1.35;
    let radius=clamp(world/(z*length(scene.up.xyz)*2.),.006,.17);
    let aspect=vec2f(size.y/size.x,1.);
    let turn=dither(f.clip.xy);
    let nudge=fract(dither(f.clip.yx+vec2f(31.,7.))+.37);
    var open=0.;
    const SLICES=3;
    const STEPS=5;
    for(var i=0;i<SLICES;i++){
        let phi=(f32(i)+turn)*PI/f32(SLICES);
        let dir=vec2f(cos(phi),sin(phi));
        let axis=vec3f(dir.x,-dir.y,0.);
        let flat_=axis-v*dot(axis,v);
        let side=normalize(cross(axis,v));
        let np=n-side*dot(n,side);
        let len=max(length(np),.0001);
        let g=sign(dot(flat_,np))*acos(clamp(dot(np,v)/len,-1.,1.));
        var horizon=vec2f(-1.);
        for(var j=0;j<STEPS;j++){
            let t=(f32(j)+nudge)/f32(STEPS);
            let o=dir*radius*(t*t*.96+.012)*aspect;
            for(var s=0;s<2;s++){
                let q=f.uv+o*select(-1.,1.,s==0);
                let delta=eye_space(q,reach_at(q))-p;
                let far=length(delta);
                let cosine=dot(delta,v)/max(far,.0001);
                let keep=clamp(1.6-far/world*1.1,0.,1.);
                horizon[s]=max(horizon[s],mix(-1.,cosine,keep));
            }
        }
        let a=g+max(-acos(clamp(horizon.y,-1.,1.))-g,-PI*.5);
        let e=g+min(acos(clamp(horizon.x,-1.,1.))-g,PI*.5);
        let arc=.25*(-cos(2.*a-g)+cos(g)+2.*a*sin(g))+.25*(-cos(2.*e-g)+cos(g)+2.*e*sin(g));
        open+=len*arc;
    }
    let ao=clamp(open/f32(SLICES),0.,1.);
    return vec4f(mix(ao,1.,smoothstep(110.,170.,z)),z,0.,1.);
}
fn smear(uv:vec2f,axis:vec2f)->vec4f{
    // Average along one axis, never across the outline of an object.
    let px=axis/vec2f(textureDimensions(first));
    let c=textureSampleLevel(first,clamp_sampler,uv,0.);
    var sum=c.rgb;
    var total=1.;
    for(var i=-3;i<=3;i++){
        if(i==0){continue;}
        let s=textureSampleLevel(first,clamp_sampler,uv+px*f32(i),0.);
        let w=exp(-f32(i*i)*.09)*exp(-abs(s.a-c.a)/(c.a*.022+.03));
        sum+=s.rgb*w;total+=w;
    }
    return vec4f(sum/total,c.a);
}
fn smear_ao(uv:vec2f,axis:vec2f)->vec4f{
    let px=axis/vec2f(textureDimensions(first));
    let c=textureSampleLevel(first,clamp_sampler,uv,0.);
    var sum=c.r;
    var total=1.;
    for(var i=-3;i<=3;i++){
        if(i==0){continue;}
        let s=textureSampleLevel(first,clamp_sampler,uv+px*f32(i),0.);
        let w=exp(-f32(i*i)*.09)*exp(-abs(s.g-c.g)/(c.g*.02+.02));
        sum+=s.r*w;total+=w;
    }
    return vec4f(sum/total,c.g,0.,1.);
}
@fragment fn across_ao_fs(f:Screen)->@location(0) vec4f{return smear_ao(f.uv,vec2f(1.,0.));}
@fragment fn down_ao_fs(f:Screen)->@location(0) vec4f{return smear_ao(f.uv,vec2f(0.,1.));}
@fragment fn across_fs(f:Screen)->@location(0) vec4f{return smear(f.uv,vec2f(1.,0.));}
@fragment fn down_fs(f:Screen)->@location(0) vec4f{return smear(f.uv,vec2f(0.,1.));}

// Multiplied over the opaque scene. Direct sunlight stays untouched.
@fragment fn contact_fs(f:Screen)->@location(0) vec4f{
    let z=reach_at(f.uv);
    if(z>170.){return vec4f(1.);}
    let size=vec2f(textureDimensions(second));
    let at=f.uv*size-.5;
    let base=floor(at);
    let k=at-base;
    var sum=0.;
    var total=.0001;
    for(var i=0;i<4;i++){
        let o=vec2f(f32(i&1),f32(i>>1));
        let s=textureLoad(second,vec2i(clamp(base+o,vec2f(0.),size-1.)),0);
        let b=abs(1.-o-k);
        let w=b.x*b.y*exp(-abs(s.g-z)/(z*.015+.02))+.00002;
        sum+=s.r*w;total+=w;
    }
    let share=textureLoad(first,vec2i(f.clip.xy),0).a;
    let ao=pow(clamp(sum/total,0.,1.),1.45);
    // Light bounces between pale surfaces, so the dark keeps some colour.
    return vec4f(mix(vec3f(1.),mix(vec3f(ao),pow(vec3f(ao),vec3f(.86,.95,1.)),.6),share),1.);
}

// Under the ground the lamps light the air itself: a halo of dust around
// every flame, in closed form, and a mist that creeps over the floor.
fn cellar(f:Screen,z:f32)->vec4f{
    let s=scene.sky;
    let ray=view_ray(f.uv);
    let size=length(ray);
    let v=ray/size;
    let far=min(z,90.)*size;
    let eye=scene.eye.xyz;
    let t=scene.params.x;
    var glow=vec3f(0.);
    for(var i=0u;i<scene.lamp_count.x;i++){
        let lamp=scene.lamps[i];
        if(lamp.axis.w<0.){continue;}
        let to=lamp.position.xyz-eye;
        let b=dot(to,v);
        let off=max(dot(to,to)-b*b,0.);
        // A flame shines a third as far through dust as onto stone.
        let x=off*lamp.position.w*4.2;
        if(x>=1.){continue;}
        let c=sqrt(off+.16);
        let seen=(atan((far-b)/c)+atan(b/c))/c;
        let at=eye+v*clamp(b,0.,far);
        let cloud=textureSampleLevel(vapour,wrap_sampler,at*.13+vec3f(t*.007,-t*.012,t*.004),0.).w;
        glow+=lamp.color.xyz*sq(1.-x)*max(seen,0.)*smoothstep(-.4,2.6,b)*(.4+1.5*smoothstep(.3,.72,cloud));
    }
    glow*=s.bounce.w*.55;
    // Only the layer over the floor is worth walking through.
    let base=s.mist.y;
    var near_=0.;
    var to_=min(far,46.);
    if(abs(v.y)>.0005){
        let p=(base+2.1-eye.y)/v.y;
        let q=(base-1.4-eye.y)/v.y;
        near_=max(near_,min(p,q));
        to_=min(to_,max(p,q));
    }else if(eye.y>base+2.1){to_=0.;}
    var mist=vec3f(0.);
    if(to_>near_){
        let steps=clamp(i32(scene.levels.w*.5),5,10);
        let dt=(to_-near_)/f32(steps);
        let jitter=dither(f.clip.xy);
        let lit=min(scene.lamp_count.x,10u);
        var clear=1.;
        for(var i=0;i<steps;i++){
            let p=eye+v*(near_+(f32(i)+jitter)*dt);
            let a=textureSampleLevel(vapour,wrap_sampler,p*vec3f(.052,.11,.052)+vec3f(t*.0065,0.,t*.0041),0.).w;
            let b=textureSampleLevel(vapour,wrap_sampler,p*vec3f(.17,.26,.17)-vec3f(t*.011,t*.006,-t*.008),0.).w;
            let y=p.y-base;
            let thick=smoothstep(.36,.70,a*.64+b*.36)*exp(-abs(y)*select(1.55,4.,y<0.))*s.weather.z;
            if(thick<.002){continue;}
            var light=s.glow.rgb;
            for(var j=0u;j<lit;j++){
                let lamp=scene.lamps[j];
                let to=lamp.position.xyz-p;
                let x=dot(to,to)*lamp.position.w;
                if(x<1.){light+=lamp.color.xyz*sq(1.-x)/(1.+9.*x)*.055;}
            }
            let k=1.-exp(-thick*dt);
            mist+=light*k*clear;
            clear*=1.-k;
        }
    }
    return vec4f(glow+mist,z);
}
// Sunbeams. Where the air between eye and scene is lit, it glows.
@fragment fn shafts_fs(f:Screen)->@location(0) vec4f{
    let s=scene.sky;
    let z=reach_at(f.uv);
    if(buried()){return cellar(f,z);}
    let count=i32(scene.params.w);
    if(count==0 || s.weather.z<=0.){return vec4f(0.,0.,0.,z);}
    let ray=view_ray(f.uv);
    let far=min(z,92.);
    let steps=i32(scene.levels.w);
    let dt=far/f32(steps);
    let jitter=dither(f.clip.xy);
    let size=length(ray);
    var sum=0.;
    for(var i=0;i<steps;i++){
        let t=(f32(i)+jitter)*dt;
        let pos=scene.eye.xyz+ray*t;
        var lit=1.;
        for(var k=0;k<count;k++){
            let c=scene.cascades[k]*vec4f(pos,1.);
            if(max(abs(c.x),abs(c.y))<.97 && c.z>0. && c.z<1.){
                lit=textureSampleCompareLevel(shadow_map,shadow_sampler,vec2f(c.x*.5+.5,.5-c.y*.5),k,c.z-.0001);
                break;
            }
        }
        let low=exp(-max(pos.y-s.mist.y,0.)/(s.mist.z*1.6));
        sum+=lit*(.32+low)*exp(-t*.012);
    }
    let mu=dot(ray/size,s.light.xyz);
    let phase=min(lobe(mu,.7)*.8+lobe(mu,.2)*.22,1.15);
    let power=sum*dt*size*phase*s.weather.z*.0062;
    return vec4f(s.key.rgb*power*(1.-inside(scene.eye.xyz)*.7),z);
}

// Average the four samples by brightness, so a dark twig in front of the
// sun keeps a smooth outline after the tone curve.
@fragment fn gather_fs(f:Screen)->@location(0) vec4f{
    let at=vec2i(f.clip.xy);
    var sum=vec3f(0.);
    var total=0.;
    for(var i=0;i<4;i++){
        let c=max(textureLoad(samples,at,i).rgb,vec3f(0.));
        let w=1./(1.+max(max(c.r,c.g),c.b));
        sum+=c*w;total+=w;
    }
    var c=sum/total;
    if(scene.sky.weather.z>0. && scene.params.w>0.){
        let z=reach_at(f.uv);
        let size=vec2f(textureDimensions(second));
        let at2=f.uv*size-.5;
        let base=floor(at2);
        let k=at2-base;
        var beam=vec3f(0.);
        var weight=.00001;
        for(var i=0;i<4;i++){
            let o=vec2f(f32(i&1),f32(i>>1));
            let s=textureLoad(second,vec2i(clamp(base+o,vec2f(0.),size-1.)),0);
            let b=abs(1.-o-k);
            let w=b.x*b.y*exp(-abs(min(s.a,300.)-min(z,300.))/(min(z,300.)*.05+.05))+.00001;
            beam+=s.rgb*w;weight+=w;
        }
        c+=beam/weight;
    }
    return vec4f(min(c,vec3f(400.)),1.);
}

// The lens. Each step halves the picture with a filter that never flickers.
fn halve(uv:vec2f)->vec3f{
    let px=1./vec2f(textureDimensions(first));
    let a=textureSampleLevel(first,clamp_sampler,uv+px*vec2f(-1.,-1.),0.).rgb;
    let b=textureSampleLevel(first,clamp_sampler,uv+px*vec2f(1.,-1.),0.).rgb;
    let c=textureSampleLevel(first,clamp_sampler,uv+px*vec2f(-1.,1.),0.).rgb;
    let d=textureSampleLevel(first,clamp_sampler,uv+px*vec2f(1.,1.),0.).rgb;
    let e=textureSampleLevel(first,clamp_sampler,uv,0.).rgb;
    return (a+b+c+d)*.2+e*.2;
}
fn soft_weight(c:vec3f)->f32{return 1./(1.+luma(c));}
@fragment fn bright_fs(f:Screen)->@location(0) vec4f{
    let px=1./vec2f(textureDimensions(first));
    var sum=vec3f(0.);
    var total=0.;
    for(var y=-1;y<=1;y++){for(var x=-1;x<=1;x++){
        var c=textureSampleLevel(first,clamp_sampler,f.uv+px*vec2f(f32(x),f32(y))*1.4,0.).rgb*scene.sky.grade.x;
        let top=max(max(c.r,c.g),c.b);
        c*=.045+.955*smoothstep(.95,2.3,top);
        let w=soft_weight(c);
        sum+=c*w;total+=w;
    }}
    return vec4f(min(sum/total,vec3f(24.)),1.);
}
@fragment fn halve_fs(f:Screen)->@location(0) vec4f{return vec4f(halve(f.uv),1.);}
@fragment fn spread_fs(f:Screen)->@location(0) vec4f{
    let px=1./vec2f(textureDimensions(first));
    var c=textureSampleLevel(first,clamp_sampler,f.uv,0.).rgb*4.;
    for(var i=0;i<4;i++){
        let o=vec2f(select(-1.,1.,(i&1)==1),select(-1.,1.,i>1));
        c+=textureSampleLevel(first,clamp_sampler,f.uv+px*o,0.).rgb;
        c+=textureSampleLevel(first,clamp_sampler,f.uv+px*select(vec2f(o.x,0.),vec2f(0.,o.x),i>1),0.).rgb*2.;
    }
    return vec4f(c/16.,1.);
}

// Leaves pigments alone up to a bright white, then rolls off. Strong
// lights bleach gently instead of clipping to a flat primary.
fn curve(c0:vec3f)->vec3f{
    var c=c0;
    let start=.70;
    let top=max(max(c.r,c.g),c.b);
    if(top<start){return c;}
    let d=1.-start;
    let capped=1.-d*d/(top+d-start);
    c*=capped/top;
    let bleach=1.-1./(.16*(top-capped)+1.);
    return mix(c,vec3f(capped),bleach);
}
fn encode(c:vec3f)->vec3f{
    let x=clamp(c,vec3f(0.),vec3f(1.));
    return select(1.055*pow(x,vec3f(1./2.4))-.055,x*12.92,x<vec3f(.0031308));
}
fn develop(c0:vec3f,vignette:f32)->vec3f{
    let s=scene.sky;
    var c=c0*s.grade.x*vignette;
    let l=luma(c);
    // Contrast pivots on middle grey, in log light like a print.
    c=pow(max(c,vec3f(0.))/.18,vec3f(s.grade.y))*.18;
    let g=luma(c);
    c=max(mix(vec3f(g),c,s.grade.z),vec3f(0.));
    let dark=1.-smoothstep(.0,.34,g);
    let bright=smoothstep(.22,1.1,g);
    c*=mix(vec3f(1.),s.shadows.rgb,dark);
    c*=mix(vec3f(1.),s.lights.rgb,bright);
    return encode(curve(c));
}
fn tame(c:vec3f)->vec3f{return c/(1.+max(max(c.r,c.g),c.b));}
@fragment fn develop_fs(f:Screen)->@location(0) vec4f{
    let px=1./vec2f(textureDimensions(first));
    var c=textureSampleLevel(first,clamp_sampler,f.uv,0.).rgb;
    let k=scene.sky.lights.w;
    if(k>0.){
        let m=tame(c);
        let a=tame(textureSampleLevel(first,clamp_sampler,f.uv+vec2f(px.x,0.),0.).rgb);
        let b=tame(textureSampleLevel(first,clamp_sampler,f.uv-vec2f(px.x,0.),0.).rgb);
        let d=tame(textureSampleLevel(first,clamp_sampler,f.uv+vec2f(0.,px.y),0.).rgb);
        let e=tame(textureSampleLevel(first,clamp_sampler,f.uv-vec2f(0.,px.y),0.).rgb);
        let low=min(m,min(min(a,b),min(d,e)));
        let high=max(m,max(max(a,b),max(d,e)));
        let s=clamp(m+(m*4.-a-b-d-e)*k,low,high);
        c=s/max(1.-max(max(s.r,s.g),s.b),.0025);
    }
    c+=textureSampleLevel(second,clamp_sampler,f.uv,0.).rgb*scene.sky.shadows.w/max(scene.sky.grade.x,.05);
    let q=(f.uv*2.-1.)*vec2f(.92,.86);
    let vignette=1.-scene.sky.grade.w*smoothstep(.35,1.65,dot(q,q));
    let out=develop(c,vignette);
    // Break up the last bit so a clear evening sky shows no bands.
    let noise=(hash(f.clip.xy)+hash(f.clip.yx+71.)-1.)/255.;
    return vec4f(out+noise,1.);
}
// Portraits keep their transparent backdrop.
@fragment fn portrait_fs(f:Screen)->@location(0) vec4f{
    let c=textureSampleLevel(first,clamp_sampler,f.uv,0.);
    if(c.a<=.001){return vec4f(0.);}
    return vec4f(develop(c.rgb/c.a,1.)*c.a,c.a);
}
