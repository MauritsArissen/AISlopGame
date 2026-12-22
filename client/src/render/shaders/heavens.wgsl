const BASE=340.;
const ROOF=690.;
fn vapours(p:vec3f,fine:bool)->f32{
    let h=(p.y-BASE)/(ROOF-BASE);
    if(h<=0. || h>=1.){return 0.;}
    let edge=.66-.33*scene.sky.weather.x;
    let bulk=smoothstep(edge-.05,edge+.21,cover(p.xz));
    if(bulk<=.02){return 0.;}
    // Flat below, heaped above. The thick middle of a bank rises highest.
    let crown=.14+.86*bulk*(2.-bulk);
    let share=(.3+.7*bulk)*smoothstep(0.,.05,bulk)*smoothstep(0.,.07,h)*(1.-smoothstep(crown*.3,crown,h));
    if(share<=.02){return 0.;}
    let q=p+vec3f(WIND.x,.0,WIND.y)*scene.params.x*2.1;
    // Lean each tower a little downwind so that no two keep the same outline.
    let lean=vec3f(WIND.x,0.,WIND.y)*h*96.;
    let puff=textureSampleLevel(vapour,wrap_sampler,(q+lean)*vec3f(.86,1.12,1.)/610.,0.);
    let heap=puff.y*.66+puff.x*.34;
    var d=heap-(1.-share*.92);
    if(d<=0.){return 0.;}
    if(fine){
        let rise=vec3f(.0,scene.params.x*.002,.0);
        let curl=textureSampleLevel(vapour,wrap_sampler,q/233.+rise,0.).z;
        let fray=textureSampleLevel(vapour,wrap_sampler,q.zxy/91.+rise*2.,0.).z;
        // Thin banks come apart into rags. Thick ones only roughen.
        let torn=mix(.46,.25,smoothstep(.15,.7,bulk));
        d-=((1.-curl)*.68+(1.-fray)*.32)*torn*(1.-smoothstep(.0,.46,d));
    }
    // Crisp shoulders, a dense heart.
    return smoothstep(.0,.26,d)*mix(.8,1.35,h);
}
@fragment fn clouds_fs(f:Screen)->@location(0) vec4f{
    let v=normalize(view_ray(f.uv));
    // Skip whatever a hill, wall or roof already hides.
    let px=1.5/vec2f(textureDimensions(reach));
    let open=max(max(reach_at(f.uv+px*vec2f(1.,1.)),reach_at(f.uv-px*vec2f(1.,1.))),
                 max(reach_at(f.uv+px*vec2f(-1.,1.)),reach_at(f.uv+px*vec2f(1.,-1.))));
    if(v.y<.012 || open<50000.){return vec4f(0.);}
    let eye=scene.eye.xyz;
    let near=(BASE-eye.y)/v.y;
    let far=min((ROOF-eye.y)/v.y,15000.);
    if(near>13000.){return vec4f(0.);}
    let count=i32(scene.detail.w);
    let stride=(far-near)/f32(count);
    let l=scene.sky.light.xyz;
    let mu=dot(v,l);
    let phase=mix(lobe(mu,.62),lobe(mu,-.18),.45)*2.6+.42;
    let s=scene.sky;
    var t=near+stride*fract(weave(f.clip.xy));
    var clear=1.;
    var sum=vec3f(0.);
    for(var i=0;i<count;i++){
        let p=eye+v*t;
        let d=vapours(p,true);
        if(d>.004){
            var tau=0.;
            var reach_l=26.;
            for(var k=0;k<4;k++){
                tau+=vapours(p+l*reach_l,false)*reach_l*.9;
                reach_l*=1.9;
            }
            let ext=d*.021;
            let beam=max(exp(-tau*.017),.36*exp(-tau*.0045));
            let rim=1.-.62*exp(-d*7.);
            let h=clamp((p.y-BASE)/(ROOF-BASE),0.,1.);
            let sky=mix(s.fill.rgb*.62+s.horizon.rgb*.12,s.fill.rgb*1.05+s.zenith.rgb*.2,h);
            let c=s.key.rgb*beam*phase*rim*.62+sky*(.55+.5*h);
            let step_clear=exp(-ext*min(stride,190.));
            sum+=clear*(1.-step_clear)*c;
            clear*=step_clear;
            if(clear<.02){break;}
        }
        t+=stride;
    }
    // Banks near the horizon take on the colour of the air in between.
    let air=1.-exp(-near/5200.);
    let opacity=(1.-clear)*(1.-smoothstep(6500.,12800.,near));
    let tone=sum/max(1.-clear,.0001);
    return vec4f(mix(tone,heavens(v)*1.04,air)*opacity,opacity);
}

// Average exactly one period of the pattern that offsets the steps.
@fragment fn soften_fs(f:Screen)->@location(0) vec4f{
    let px=1./vec2f(textureDimensions(first));
    var c=vec4f(0.);
    for(var i=0;i<4;i++){
        let o=vec2f(f32(i&1)*2.-.5,f32(i>>1)*2.-.5);
        c+=textureSampleLevel(first,clamp_sampler,f.uv+px*o,0.)*.25;
    }
    return c;
}

fn stars(v:vec3f)->vec3f{
    var sum=vec3f(0.);
    let river=pow(max(1.-abs(dot(v,normalize(vec3f(.43,.31,.85)))*1.9+.16*(field(v.xz*.6).x-.5)),0.),3.);
    let cloud=field(v.xz*1.3+v.y).x*field(v.zx*2.7).z;
    sum+=vec3f(.34,.41,.72)*river*cloud*.36+vec3f(.5,.32,.5)*river*river*cloud*.16;
    for(var k=0;k<2;k++){
        let p=v*select(92.,171.,k==1);
        let cell=floor(p);
        let a=hash(cell.xy+cell.z*37.1);
        if(a>.80-river*.16){
            let o=vec3f(hash(cell.yz+3.1),hash(cell.zx+7.7),hash(cell.xy+11.3))*.6+.2;
            let r=length(p-cell-o);
            let beat=.72+.28*sin(scene.params.x*(1.4+3.*a)+a*91.);
            let tone=mix(vec3f(.62,.76,1.),vec3f(1.,.82,.62),hash(cell.zy+1.7));
            sum+=tone*(1.-smoothstep(.02,.17,r))*beat*pow(hash(cell.xz+5.),4.)*2.6;
        }
    }
    return sum;
}
fn curtains(v:vec3f)->vec3f{
    // Ribbons of northern light, sheared upwards in thin sheets.
    var sum=vec3f(0.);
    let t=scene.params.x;
    var haze=0.;
    for(var i=0;i<18;i++){
        let h=(.8+pow(f32(i),1.35)*.026)/(v.y*2.+.36);
        let p=v.xz*h;
        let bend=field(p*.11+vec2f(t*.0021,0.)).x*2.-1.;
        let fold=field(p*.047+vec2f(bend*.21,t*.0013));
        // Two folds of cloth, one bright and one behind it.
        let near=pow(1.-min(abs(fold.z-.5)*19.,1.),2.2);
        let far=pow(1.-min(abs(fold.x-.44)*24.,1.),2.2)*.5;
        let ray=(near+far)*(.25+1.5*smoothstep(.3,.75,field(p*.83+t*.004).x));
        haze=mix(haze,ray,.5);
        let tone=mix(vec3f(.08,1.,.52),vec3f(.62,.2,.95),smoothstep(4.,17.,f32(i)));
        sum+=haze*tone*exp(-f32(i)*.105)*.062;
    }
    return sum*smoothstep(.06,.34,v.y);
}
@fragment fn sky_fs(f:Screen)->@location(0) vec4f{
    let v=normalize(view_ray(f.uv));
    let s=scene.sky;
    let night=scene.params.y;
    var c=heavens(v);
    let low=smoothstep(-.01,.14,v.y);
    if(night>.02){
        c+=stars(v)*night*night*low*.55;
        if(s.horizon.w>.01){c+=curtains(v)*s.horizon.w*night;}
        // A large painted moon with quiet seas and a soft limb.
        let m=dot(v,s.moon.xyz);
        if(m>.998 && s.moon.w>0.){
            let a=normalize(cross(s.moon.xyz,vec3f(.13,1.,.21)));
            let b=cross(a,s.moon.xyz);
            let p=vec2f(dot(v,a),dot(v,b))/.036;
            let r=length(p);
            let disc=1.-smoothstep(.96,1.02,r);
            let seas=field(p*.085+.31).x*.6+field(p*.21+.7).y*.4;
            let ball=sqrt(max(1.-r*r,0.));
            let lit=clamp(p.x*.55+p.y*.3+ball*.85+.16,0.,1.);
            let face=vec3f(.92,.95,1.)*(.62+.62*smoothstep(.34,.62,seas))*lit;
            c=mix(c,face*1.55*s.moon.w+c*.2,disc);
        }
        c+=vec3f(.42,.55,.9)*s.moon.w*(.14*pow(max(m,0.),420.)+.05*pow(max(m,0.),30.));
    }
    // Combed ice clouds far above the weather.
    let p=v.xz/(max(v.y,0.)+.11);
    let combed=field(vec2f(dot(p,WIND)*.045,dot(p,vec2f(-WIND.y,WIND.x))*.19)+scene.params.x*.0003).x;
    let veil=smoothstep(.5,.78,combed+.1*field(p*.37).z)*low*.34;
    let mu=max(dot(v,s.light.xyz),0.);
    let ice=s.key.rgb*mix(.13,.3,smoothstep(.1,.5,s.light.y))*(1.+2.2*pow(mu,6.))+s.fill.rgb*.75;
    c=mix(c,ice,veil*(1.-.55*night));
    let disc=smoothstep(.99977,.99990,dot(v,s.sun.xyz))*smoothstep(-.03,.0,v.y);
    c+=vec3f(1.,.78,.47)*s.sun.w*disc*26.;
    let cloud=textureSampleLevel(second,clamp_sampler,f.uv,0.);
    c=c*(1.-cloud.a)+cloud.rgb;
    // The rim of the world melts into the same haze as the last hill.
    return vec4f(c,0.);
}
