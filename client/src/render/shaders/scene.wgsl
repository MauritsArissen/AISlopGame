// Every solid thing in the world. The number a mesh carries per triangle
// chooses its material, 0 to 15 are painted surfaces, 16 to 35 plants.
@vertex fn world_vs(v:Vertex)->Fragment{return animated(v,v.index);}

fn paint(uv:vec2f,layer:i32)->vec4f{
    return textureSample(atlas,paint_sampler,uv,layer);
}
// Numbers from 16 are leaves and plants, cut out of their own sheets.
fn brushed(uv:vec2f,layer:i32)->vec4f{
    let x=dpdx(uv);let y=dpdy(uv);
    if(layer>=16){return textureSampleGrad(sprays,spray_sampler,uv,layer-16,x,y);}
    return textureSampleGrad(atlas,paint_sampler,uv,layer,x,y);
}
// Slopes recovered from the brushwork.
fn relief(uv:vec2f,layer:i32)->vec4f{
    let r=textureSample(relief_atlas,paint_sampler,uv,layer);
    return vec4f(r.xy*2.-1.,r.z,r.w);
}
fn tangent(n:vec3f,pos:vec3f,uv:vec2f,slope:vec2f)->vec3f{
    let px=dpdx(pos);let py=dpdy(pos);
    let ux=dpdx(uv);let uy=dpdy(uv);
    let a=cross(py,n);let b=cross(n,px);
    let t=a*ux.x+b*uy.x;
    let w=a*ux.y+b*uy.y;
    let k=inverseSqrt(max(max(dot(t,t),dot(w,w)),1e-18));
    return normalize(n+(t*slope.x+w*slope.y)*k);
}
fn matte(albedo:vec3f,n:vec3f,rough:f32)->Surface{
    return Surface(albedo,n,rough,0.,0.,1.);
}

struct Ground { color: vec3f, slope: vec3f, rough: f32, sparkle: f32, hollow: f32 }
// How the ground is painted. Two copies of a picture share every spot, each
// with its corner at a random place, and the brushwork itself decides which
// of them lies on top. Nothing repeats, however far the eye can see.
struct Lay { a:vec2f, b:vec2f, k:f32 }
fn lay(p:vec2f)->Lay{
    let l=field(p*.0131+.19).z*7.+field(p*.041+.63).x*1.6;
    let i=floor(l);
    return Lay(sin(vec2f(3.1,7.3)*i)*7.7,sin(vec2f(3.1,7.3)*(i+1.))*7.7,l-i);
}
// Paint, slope, height and crevice of one material.
struct Coat { c:vec3f, s:vec2f, h:f32, w:f32 }
struct Spot { at:vec2f, x:vec2f, y:vec2f, lay:Lay, fine:bool }
fn coat(q:Spot,scale:f32,layer:i32,sharp:f32)->Coat{
    let uv=q.at*scale;let ux=q.x*scale;let uy=q.y*scale;
    let a=textureSampleGrad(atlas,paint_sampler,uv+q.lay.a,layer,ux,uy).rgb;
    let b=textureSampleGrad(atlas,paint_sampler,uv+q.lay.b,layer,ux,uy).rgb;
    let k=smoothstep(.5-sharp,.5+sharp,q.lay.k+(luma(b)-luma(a))*.9*(1.-abs(2.*q.lay.k-1.)));
    var r=vec4f(.5,.5,.5,1.);
    if(q.fine){
        r=mix(textureSampleGrad(relief_atlas,paint_sampler,uv+q.lay.a,layer,ux,uy),
              textureSampleGrad(relief_atlas,paint_sampler,uv+q.lay.b,layer,ux,uy),k);
    }
    return Coat(mix(a,b,k),r.xy*2.-1.,r.z,r.w);
}
fn over(a:Coat,b:Coat,k:f32)->Coat{
    return Coat(mix(a.c,b.c,k),mix(a.s,b.s,k),mix(a.h,b.h,k),mix(a.w,b.w,k));
}
// One material creeps over another through its low places first.
fn creep(k:f32,low:f32,high:f32)->f32{
    return smoothstep(.22,.78,k+(high-low)*1.1*(1.-abs(2.*k-1.)));
}
fn land(f:Fragment,n:vec3f)->Ground{
    let pos=f.pos;
    let d=distance(scene.eye.xyz,pos);
    let fine=scene.detail.x>.5 && d<120.;
    let macro_=field(pos.xz*.0061);
    let patches=field(pos.zx*.023+.37);
    let noise=unevenness(pos.xz);
    let dx=dpdx(pos);let dy=dpdy(pos);
    let spot=Spot(pos.xz,dx.xz,dy.xz,lay(pos.xz),fine);
    let biome=vec4f(f.uv,f.district);
    let ash=ashen(biome);
    let frost=max(biome.x,0.);
    let silk=max(-biome.x,0.);
    // Below zero the channel of the pavement tells how deep the leaves lie.
    let paving=clamp(f.col.y,0.,1.);
    let litter=clamp(-f.col.y,0.,1.);
    let steep=1.-smoothstep(.48,.86,n.y+(noise-.5)*.11);
    let oasis=1.-smoothstep(.19,.85,pos.y+noise*.269);
    let bank=(1.-smoothstep(-.49,.045,pos.y))*(1.-paving);

    // Grass and moss, and from afar the same grass four times as large.
    var green=coat(spot,.24,0,.3);
    let moss=coat(spot,.17,3,.3);
    let turned=textureSampleGrad(atlas,paint_sampler,vec2f(pos.x*.061+pos.z*.043,pos.z*.061-pos.x*.043),0,
        vec2f(dx.x*.061+dx.z*.043,dx.z*.061-dx.x*.043),vec2f(dy.x*.061+dy.z*.043,dy.z*.061-dy.x*.043)).rgb;
    let earth_=coat(spot,.2,1,.25);
    let dirt=cinder(earth_.c,ash);
    green=over(green,moss,creep(clamp(noise*.5+patches.z*.55-.08,0.,1.),green.h,moss.h));
    let sward=mix(green.c,turned,smoothstep(18.,70.,d)*.5);
    green.c=meadow_tone(sward,sward,dirt,pos.xz,patches,biome);
    let wild=wilds(biome);
    if(wild.y>.02){
        let own=coat(spot,.21,i32(wild.x),.3);
        let much=wild.y*swathe(pos.xz);
        green=over(green,own,creep(much,green.h,own.h));
    }
    // Under every crown lie its leaves of many years.
    if(litter>.01){
        var fallen=coat(spot,.26,16,.3);
        fallen.c=cinder(fallen.c,ash);
        green=over(green,fallen,creep(litter*(.75+.5*patches.y)*(1.-silk),green.h,fallen.h));
    }

    var g:Ground;
    if(silk>.004){
        var sand=coat(spot,.17,21,.34);
        let bend=pos.x*1.18+pos.z*2.41+4.*sin(pos.x*.107+pos.z*.483)+noise*3.1;
        sand.c=mix(sand.c,vec3f(luma(sand.c)),.12)*vec3f(1.,.99,.95)*(.97+.06*sin(bend*2.2+macro_.x*9.));
        let grove=meadow_tone(sward,sward,dirt,pos.xz,patches,vec4f(0.,1.,0.,0.));
        green=over(sand,Coat(mix(green.c,grove,.8),green.s,green.h,green.w),mix(1.,creep(oasis,sand.h,green.h),silk));
    }

    // The bones of the land. Look along the axis a slope faces most, so
    // nothing stretches that way.
    let shear=vec2f(.099*sin(pos.y*.64+pos.x*.177+pos.z*.113),
                    .086*cos(pos.x*.4-pos.z*.385+pos.y*.142));
    let stratum=sin(pos.y*1.77+pos.x*.19+pos.z*.14+noise*.88);
    let elevation=pos.y+noise*5.7+patches.y*3.1;
    let peak=smoothstep(67.,83.,elevation)*(1.-silk);
    var crag=max(f.col.z,steep);
    var upright_=vec3f(0.);
    var stony=.5;
    if(crag>.004){
        let stone=select(10,22,silk+(noise-.5)*.3>.5);
        let sk=select(vec3f(.12,.118,.115),vec3f(.082,.08,.078),stone==22);
        let top_uv=pos.xz*sk.x+shear*.52;
        let xy=pos.xy*vec2f(sk.y,-sk.y)+shear;
        let zy=pos.zy*vec2f(sk.z,-sk.z)+shear.yx;
        let tx=dx.xz*sk.x;let ty=dy.xz*sk.x;
        let fx=dx.xy*vec2f(sk.y,-sk.y);let fy=dy.xy*vec2f(sk.y,-sk.y);
        let zx=dx.zy*vec2f(sk.z,-sk.z);let zy_=dy.zy*vec2f(sk.z,-sk.z);
        var axis=max(abs(n)-.22,vec3f(0.));
        axis*=axis*axis;
        axis/=axis.x+axis.y+axis.z;
        let rock=textureSampleGrad(atlas,paint_sampler,top_uv,stone,tx,ty).rgb*axis.y
            +textureSampleGrad(atlas,paint_sampler,xy,stone,fx,fy).rgb*axis.z
            +textureSampleGrad(atlas,paint_sampler,zy,stone,zx,zy_).rgb*axis.x;
        // The same strata again, five times larger, for the shape of a hillside.
        let broad=textureSampleGrad(atlas,paint_sampler,top_uv*.21+.3,stone,tx*.21,ty*.21).rgb*axis.y
            +textureSampleGrad(atlas,paint_sampler,xy*.21,stone,fx*.21,fy*.21).rgb*axis.z
            +textureSampleGrad(atlas,paint_sampler,zy*.21,stone,zx*.21,zy_*.21).rgb*axis.x;
        var r_top=vec4f(.5,.5,.5,1.);var r_xy=r_top;var r_zy=r_top;
        if(fine){
            r_top=textureSampleGrad(relief_atlas,paint_sampler,top_uv,stone,tx,ty);
            r_xy=textureSampleGrad(relief_atlas,paint_sampler,xy,stone,fx,fy);
            r_zy=textureSampleGrad(relief_atlas,paint_sampler,zy,stone,zx,zy_);
        }
        let a=r_top.xy*2.-1.;let b=r_xy.xy*2.-1.;let c_=r_zy.xy*2.-1.;
        // The sheets on a cliff run upwards while the picture runs down.
        upright_=vec3f(a.x,0.,a.y)*axis.y+vec3f(b.x,-b.y,0.)*axis.z+vec3f(0.,-c_.y,c_.x)*axis.x;
        stony=r_top.z*axis.y+r_xy.z*axis.z+r_zy.z*axis.x;
        let crease=r_top.w*axis.y+r_xy.w*axis.z+r_zy.w*axis.x;
        var face=mix(rock,rock*(.4+luma(broad)*1.35),.6)*(1.+steep*(stratum*.05+noise*.1));
        face*=mix(vec3f(1.),vec3f(1.16,.97,1.05),max(biome.z,0.));
        face*=mix(vec3f(1.),vec3f(.78,1.03,1.05),max(biome.y,0.));
        face*=mix(vec3f(1.),vec3f(1.06,.92,.84),max(biome.w,0.));
        crag=creep(clamp(crag,0.,1.),green.h,stony);
        // Grass keeps a hold on every ledge.
        crag*=1.-.55*smoothstep(.62,.9,n.y)*smoothstep(.45,.62,patches.y)*(1.-silk);
        green=over(green,Coat(face,vec2f(0.),stony,crease),crag);
    }else{crag=0.;}

    let rime=max(frost,peak);
    var white=0.;
    if(rime>.004){
        var snow=coat(spot,.105,19,.36);
        let far=textureSampleGrad(atlas,paint_sampler,pos.zx*.027+.31,19,dx.zx*.027,dy.zx*.027).rgb;
        snow.c=mix(snow.c,far,.38)*vec3f(.835,.845,.855);
        white=rime*smoothstep(.39,.8,n.y+noise*.09-(stony-.5)*.3)*(1.-.7*litter*smoothstep(.35,.6,patches.y+green.h*.2));
        green=over(green,snow,white);
        if(frost>.01 && bank>.01){
            var ice=coat(spot,.13,24,.3);
            ice.c*=.86;
            green=over(green,ice,creep(frost*bank,green.h,ice.h));
        }
    }
    green=over(green,Coat(dirt*vec3f(.93,.94,.98),earth_.s,earth_.h,earth_.w),.96*bank*(1.-frost));

    // Roads. Grass creeps into the joints first and leaves the crowns of
    // stones, and what the wheels throw aside gathers along both edges.
    var lane=0.;
    if(f.col.x>.02){
        var way=Coat(dirt,earth_.s,earth_.h,earth_.w);
        let fen=max(biome.w,0.);
        way.c*=mix(vec3f(1.),vec3f(.74,.70,.72),fen);
        way.c=mix(way.c,way.c*vec3f(1.18,1.0,.78)+vec3f(.10,.05,.0),silk);
        if(frost>.01){
            var pressed=coat(spot,.19,20,.3);
            pressed.c*=.9;
            way=over(way,pressed,creep(frost*.93,way.h,pressed.h));
        }
        let edge=1.-abs(2.*clamp(f.col.x,0.,1.)-1.);
        let strewn=(edge*.62+smoothstep(.5,.68,patches.z)*.55)*(1.-paving)*(1.-frost*.8)*(1.-silk*.6);
        if(strewn>.02){
            var chips=coat(spot,.27,23,.2);
            chips.c=cinder(chips.c,ash);
            way=over(way,chips,creep(clamp(strewn,0.,1.),way.h,chips.h));
        }
        if(paving>.004){
            var court=coat(spot,.235,2,.09);
            court.c=cinder(court.c,ash)*mix(vec3f(1.),vec3f(1.14,.955,.826),silk);
            way=over(way,court,creep(paving,way.h,court.h));
        }
        let mask=clamp(f.col.x+(noise-.5)*.3+(patches.x-.5)*.34+(way.h-green.h*.6-.2)*.42*edge,0.,1.);
        let crisp=mix(.27,.14,paving);
        lane=smoothstep(.5-crisp,.5+crisp,mask)*(1.-steep*.79);
        way.s*=mix(.8,1.25,paving);
        green.s*=.55;
        // Snow drifts back over a road that nobody shovels.
        green=over(green,way,lane*(1.-.3*frost*smoothstep(.5,.64,patches.z)));
    }else{green.s*=.55;}
    var c=green.c;
    c*=.93+.055*cos(pos.z*.57+pos.x*.23)+.05*sin(pos.x*.35-pos.z*.24);
    c*=.9+.21*macro_.x+(macro_.z-.5)*vec3f(.13,.02,-.10);

    let stone_=crag*(1.-lane)*(1.-white*.8);
    var slope=vec3f(green.s.x,0.,green.s.y)*(1.-stone_)*(1.+.5*max(white,silk*(1.-oasis))*(1.-lane));
    slope+=upright_*stone_*1.15;
    let bend=pos.x*1.18+pos.z*2.41+4.*sin(pos.x*.107+pos.z*.483)+noise*3.1;
    let dune=cos(bend*2.2+macro_.x*9.)*.13*silk*(1.-steep)*(1.-oasis)*(1.-lane);
    slope-=vec3f(.44,0.,.9)*dune;
    g.slope=slope;
    let soaked=1.-smoothstep(-.42,-.12,pos.y+noise*.09);
    g.color=linear(c)*(1.-.45*soaked*(1.-frost));
    g.rough=mix(mix(.95,.74,lane*paving),.32,soaked*.85);
    g.rough=mix(g.rough,.62,white);
    g.rough=mix(g.rough,.24,frost*bank*(1.-lane));
    g.sparkle=white*(1.-lane)+silk*.35*(1.-steep)*(1.-oasis);
    g.hollow=mix(green.w,1.,white*.6);
    return g;
}
@fragment fn ground_fs(f:Fragment)->@location(0) vec4f{
    let n=normalize(f.normal);
    let g=land(f,n);
    let bent=normalize(n+g.slope-n*dot(g.slope,n));
    var m=matte(g.color,bent,g.rough);
    m.hollow=g.hollow;
    let shade=sunlit(f.pos,n);
    var c=illuminate(m,f.pos,shade);
    if(g.sparkle>.02){
        // Single crystals that happen to face the sun. Each one winks out
        // again after a few steps.
        let v=normalize(scene.eye.xyz-f.pos);
        let d=distance(scene.eye.xyz,f.pos);
        let p=f.pos.xz*21.;
        let cell=floor(p);
        let spot=vec2f(hash(cell+5.),hash(cell+61.))*.6+.2;
        let size=clamp(.05+d*.011,.05,.2);
        let dot_=1.-smoothstep(size*.4,size,distance(p-cell,spot));
        let turn=fract(hash(cell)+dot(v,vec3f(3.1,2.3,3.7)));
        let flash=smoothstep(.94,.985,turn)*step(.55,hash(cell+37.))*dot_;
        c=vec4f(c.rgb+scene.sky.key.rgb*shade*flash*(1.-smoothstep(9.,17.,d))*g.sparkle*1.5,c.a);
        // Light scatters within the drift and leaves it slightly blue.
        c=vec4f(c.rgb+g.color*scene.sky.fill.rgb*vec3f(.0,.03,.11)*g.sparkle*(1.-shade*.5),c.a);
    }
    return vec4f(atmosphere(c.rgb,f.pos),c.a);
}

// Paint on people belongs to the garment and not to the pose. It is laid
// over the sculpted shape in three dimensions, so no seam or stretch shows.
fn dapple(p:vec3f)->vec4f{return textureSampleLevel(vapour,wrap_sampler,p,0.);}
fn ridge(x:f32)->f32{return 1.-abs(x*2.-1.);}
fn drape(p:vec3f)->f32{
    // Cloth hangs in long folds that bend around the body, crossed by a few
    // shorter pulls.
    let bend=dapple(p*.79+.31).w-.5;
    let q=p*vec3f(2.9,.88,2.9)+vec3f(bend*.62,bend*.22,-bend*.57);
    let long_=smoothstep(.34,1.,ridge(dapple(q).w));
    let pull=ridge(dapple(p.yxz*vec3f(3.1,1.7,2.3)+vec3f(.17,bend*.5,.4)).w);
    return long_*.66+.34*pull*pull;
}
fn hide(p:vec3f)->f32{
    let a=dapple(p*4.6+.23);
    return a.z*.62+.38*ridge(a.w);
}
fn beaten(p:vec3f)->f32{return dapple(p*3.7+.41).y*.7+dapple(p.zxy*9.1).w*.3;}
fn flesh(p:vec3f)->f32{return dapple(p*3.9+.11).w*.6+dapple(p.yzx*11.).w*.4;}
// Turn a normal by a height in metres and its value one pixel away.
fn emboss(n:vec3f,pos:vec3f,h:f32,hx:f32,hy:f32,tall:f32)->vec3f{
    let px=dpdx(pos);let py=dpdy(pos);
    let a=cross(py,n);let b=cross(n,px);
    let area=dot(px,a);
    let slope=(a*(hx-h)+b*(hy-h))*sign(area)*tall;
    return normalize(n*max(abs(area),1e-9)-slope);
}

// Wax, old bronze and grave goods. Their pigment may be brighter than one:
// the surplus is the light within, in the hue of the paint. It pales as it
// gets hotter and beats like a slow heart.
fn within(f:Fragment)->vec3f{
    let top=max(f.col.r,max(f.col.g,f.col.b));
    let e=max(top-1.,0.);
    let t=scene.params.x;
    let slow=field(vec2f(f.rest.x*.21+f.rest.z*.13,f.rest.y*.19-t*.043)).x;
    let beat=.74+.6*smoothstep(.3,.7,slow)+.08*sin(t*5.1+f.rest.y*3.);
    let hue=pow(f.col/max(top,.001),vec3f(2.3-min(e*.85,1.1)));
    return hue*e*sqrt(e)*2.1*beat*f.district.x;
}
fn figure(f:Fragment,n0:vec3f,shade:f32)->vec4f{
    let layer=f.kind;
    let uv=f.uv;
    let studio=scene.params.z>.5;
    let s=scene.sky;
    let v=normalize(scene.eye.xyz-f.pos);
    let l=s.light.xyz;
    if(layer == -15){
        let radius=length(uv);
        let w=clamp(fwidth(radius)*.6,.02,.28);
        var iris=mix(f.col*1.36,f.col*.34,smoothstep(-.7,.62,uv.y));
        iris*=.88+.24*smoothstep(-.2,.9,sin(atan2(uv.x,uv.y)*17.));
        iris=mix(iris,vec3f(.09,.052,.09),smoothstep(.72-w,.97+w,radius));
        iris=mix(vec3f(.045,.037,.086),iris,smoothstep(.43-w,.54+w,radius));
        let white=mix(vec3f(.83,.78,.72),vec3f(.3,.24,.29),smoothstep(-.1,.86,uv.y));
        var c=linear(mix(iris,white,smoothstep(.98-w,1.04+w,radius)));
        let day=luma(ambient(n0,f.pos))+luma(s.key.rgb)*.34*(.45+.55*shade)*cloud_shade(f.pos)*(1.-.7*inside(f.pos));
        let lamp=lamplight(f.pos,n0,v,1.).diffuse;
        c*=vec3f(day)+lamp*.8;
        // A moist highlight and its softer twin below.
        let spark=1.-smoothstep(.07-w,.17+w,length(uv-vec2f(-.25,.3)));
        let twin=(1.-smoothstep(.08,.3,length(uv-vec2f(.24,-.34))))*.14;
        c+=vec3f(1.,.97,.9)*(spark*.8+twin)*clamp(day+luma(lamp),.25,1.3);
        return vec4f(c,.35);
    }
    var albedo=linear(f.col);
    if(layer == -13){
        let day=ambient(n0,f.pos)*1.1+s.key.rgb*.42*shade*max(dot(n0,l)*.5+.5,0.);
        return vec4f(albedo*(day+lamplight(f.pos,n0,v,1.).diffuse),.4);
    }
    var n=n0;
    var m=matte(albedo,n,.82);
    let rest=f.rest;
    let ex=dpdx(rest);let ey=dpdy(rest);
    let grainy=max(length(ex),length(ey));
    let relief_=scene.detail.x>.5;
    let far=1.-smoothstep(.014,.05,grainy);
    let close=1.-smoothstep(.003,.011,grainy);
    if(layer == -11 || layer == -16 || layer == -14){
        let tile=select(14,15,layer == -11);
        let brush=dot(paint(uv*1.62,tile).rgb,vec3f(.3,.55,.15));
        m.albedo=linear(f.col*(.865+.28*brush));
        if(scene.detail.x>.5){
            let r=relief(uv*1.62,tile);
            n=tangent(n0,f.pos,uv*1.62,r.xy*select(.13,.34,layer == -16));
            m.hollow=mix(1.,r.w,.5);
        }
        m.rough=select(.86,.58,layer == -16);
        if(layer == -11){
            let h=drape(rest);
            if(relief_ && far>0.){n=emboss(n,f.pos,h,drape(rest+ex),drape(rest+ey),.0046*far);}
            // Folds sink into a cooler, deeper dye. Their backs are sun-bleached.
            let sunk=1.-smoothstep(.1,.72,h);
            let worn=smoothstep(.66,.97,h);
            m.albedo*=mix(vec3f(1.04,1.03,1.02),vec3f(.79,.78,.85),sunk*sunk);
            m.albedo=mix(m.albedo,m.albedo*1.17+vec3f(.01),worn*.7);
            m.hollow*=1.-.17*sunk;
        }else if(layer == -16){
            let h=hide(rest);
            if(relief_ && close>0.){n=emboss(n,f.pos,h,hide(rest+ex),hide(rest+ey),.0042*close);}
            let scuff=smoothstep(.56,.74,dapple(rest*2.7+.4).w);
            m.albedo*=mix(vec3f(.6,.54,.54),vec3f(1.2,1.16,1.1),smoothstep(.28,.72,h));
            m.albedo=mix(m.albedo,m.albedo*1.55+vec3f(.018,.012,.007),scuff*.5);
            m.rough=mix(.5,.74,scuff);
        }else{
            // Single strands run the length of every lock.
            let a=field(vec2f(uv.x*1.27,uv.y*.085+uv.x*.21)).x;
            let b=field(vec2f(uv.x*4.3,uv.y*.17)).x;
            let strands=mix(.5,a*.62+b*.38,.35+.65*far);
            m.albedo*=mix(vec3f(.5,.46,.5),vec3f(1.42,1.38,1.3),smoothstep(.27,.75,strands));
        }
    }
    if(layer == -12){
        m.metal=1.;m.rough=.31;
        let brush=dot(paint(uv*1.1,13).rgb,vec3f(.33));
        m.rough=clamp(.27+(brush-.4)*.34,.2,.55);
        m.albedo=linear(min(f.col*1.12,vec3f(1.)));
        // Hammered plate. Soot stays in the low places, wear polishes the rest.
        let h=beaten(rest);
        if(relief_ && far>0.){n=emboss(n,f.pos,h,beaten(rest+ex),beaten(rest+ey),.0034*far);}
        let soot=1.-smoothstep(.27,.56,dapple(rest*3.4+.62).w+(h-.5)*.5);
        let nick=smoothstep(.7,.86,dapple(rest.yzx*vec3f(13.,3.,13.)).w)*close;
        m.albedo*=mix(vec3f(1.06),vec3f(.5,.47,.48),soot*.5);
        m.albedo=mix(m.albedo,min(m.albedo*1.5+.05,vec3f(1.)),nick*.6);
        m.rough=clamp(m.rough+soot*.16-nick*.06,.17,.78);
        m.hollow=1.-.22*soot;
    }
    if(layer == -10){
        let h=flesh(rest);
        if(relief_ && close>0.){n=emboss(n,f.pos,h,flesh(rest+ex),flesh(rest+ey),.0016*close);}
        let warm_=smoothstep(.42,.68,dapple(rest*2.3+.7).w);
        m.albedo*=mix(vec3f(.9,.87,.89),vec3f(1.07,1.05,1.03),smoothstep(.36,.64,h));
        m.albedo*=mix(vec3f(1.),vec3f(1.05,.95,.93),warm_*.6);
        // Living skin is less orange than its paint.
        m.albedo=mix(m.albedo,luma(m.albedo)*vec3f(1.1,.99,.93),.2);
    }
    if(layer == -17){m.rough=.9;}
    let kept=layer<=-18 && layer>=-20;
    if(kept){
        m.albedo=linear(f.col/max(1.,max(f.col.r,max(f.col.g,f.col.b))));
        let a=dapple(rest*2.9+.17);
        if(layer == -18){
            // Wax set in runs. Its skin is smooth, with a bloom on top.
            let h=dapple(rest*vec3f(5.1,1.3,5.1)+.3).w;
            if(relief_ && close>0.){n=emboss(n,f.pos,h,dapple((rest+ex)*vec3f(5.1,1.3,5.1)+.3).w,dapple((rest+ey)*vec3f(5.1,1.3,5.1)+.3).w,.006*close);}
            m.albedo*=mix(vec3f(.93,.87,.8),vec3f(1.05,1.05,1.04),smoothstep(.34,.66,a.w));
            m.rough=.46+.2*smoothstep(.4,.7,a.y);
        }else if(layer == -19){
            let h=beaten(rest*.8);
            if(relief_ && far>0.){n=emboss(n,f.pos,h,beaten((rest+ex)*.8),beaten((rest+ey)*.8),.0052*far);}
            // Where the paint is green the metal has gone.
            let green=clamp((m.albedo.g-m.albedo.r*1.04)*9.,0.,1.);
            let soot=1.-smoothstep(.28,.58,dapple(rest*2.3+.62).w+(h-.5)*.5);
            m.albedo*=mix(vec3f(1.08),vec3f(.52,.48,.5),soot*.55);
            m.metal=mix(.96,.12,green);
            m.rough=clamp(mix(.36,.8,green)+soot*.2,.2,.9);
            m.hollow=1.-.25*soot;
        }else{
            let b=dapple(rest*7.3+.4);
            let h=a.z*.7+b.w*.3;
            if(relief_ && far>0.){
                let q=dapple((rest+ex)*2.9+.17).z*.7+dapple((rest+ex)*7.3+.4).w*.3;
                let r=dapple((rest+ey)*2.9+.17).z*.7+dapple((rest+ey)*7.3+.4).w*.3;
                n=emboss(n,f.pos,h,q,r,.008*far);
            }
            m.albedo*=mix(vec3f(.72,.7,.74),vec3f(1.16,1.13,1.08),smoothstep(.3,.68,h));
            m.rough=.88;
        }
    }
    m.n=n;

    let nl=dot(n,l);
    let nv=clamp(dot(n,v),0.,1.);
    let room=inside(f.pos);
    let clear=mix(.0,1.,shade)*cloud_shade(f.pos)*(1.-room*.82);
    var c:vec4f;
    if(layer == -12 || layer == -19){
        c=illuminate(m,f.pos,shade);
    }else{
        // Broad painted planes of light with one soft terminator. Blood under
        // the skin carries red a little further into the shade.
        let skin=layer == -10;
        let wrap=select(vec3f(.12,.12,.13),vec3f(.4,.3,.26),skin);
        let ramp=clamp((vec3f(nl)+wrap)/(1.+wrap),vec3f(0.),vec3f(1.));
        let plane=smoothstep(vec3f(.0),vec3f(.62),ramp)*.6+ramp*.4;
        let core=mix(clear,clear*.78+.12*step(.01,clear),.4);
        var direct=m.albedo*s.key.rgb*plane*core;
        var fill=ambient(n,f.pos)*select(1.1,1.2,skin);
        var soft=m.albedo*fill*m.hollow;
        if(skin){
            soft+=m.albedo*vec3f(.1,.05,.04)*(.4+.6*nv)*luma(fill);
            direct+=s.key.rgb*clear*.05*glossy(n,v,l,.52);
        }else if(layer == -14){
            // Two bands of light follow the crown of the head.
            let h=normalize(l+v);
            let strand=(dot(paint(uv*vec2f(3.1,.4),14).rgb,vec3f(.33))-.35)*.35;
            let a=dot(n,h)+strand;
            direct+=(m.albedo*1.9+vec3f(.03))*s.key.rgb*clear*(smoothstep(.86,.98,a)*.42+smoothstep(.7,.95,a)*.14);
            let crown=smoothstep(.57,.76,dot(n,normalize(vec3f(-.25,.78,.42)))+strand*.6);
            soft+=(m.albedo*.9+vec3f(.012))*fill*crown*.65;
        }else if(layer == -17){
            soft+=m.albedo*s.fill.rgb*smoothstep(.3,.95,n.y)*.45;
        }else if(layer == -18){
            // Light sinks into wax and comes out warmer on the other side.
            let warm_=m.albedo*vec3f(1.04,.82,.50);
            soft+=warm_*(lamplight(f.pos,-n,v,1.).diffuse*.34+fill*.3);
            soft+=(m.albedo+vec3f(.03))*fill*pow(1.-nv,3.)*.9;
            direct+=s.key.rgb*clear*.09*glossy(n,v,l,m.rough);
        }else{
            soft+=(m.albedo+vec3f(.02))*fill*pow(1.-nv,3.5)*.9;
            direct+=s.key.rgb*clear*.05*glossy(n,v,l,m.rough);
        }
        let lamps=lamplight(f.pos,n,v,.62);
        let near=m.albedo*lamps.diffuse+lamps.shine*select(.035,.07,layer == -18);
        let all=direct+soft+near;
        c=vec4f(all,clamp(luma(soft)/max(luma(all),.0001),0.,1.));
    }
    // A rim from the open sky, strongest against the light, lifts each
    // figure off the scenery behind it.
    let edge=pow(1.-nv,3.2);
    if(studio){
        let back=smoothstep(.0,.8,dot(n,normalize(vec3f(.72,.38,-.62))));
        let cool=smoothstep(.1,.9,dot(n,normalize(vec3f(-.8,.2,-.5))));
        c=vec4f(c.rgb+(vec3f(1.,.66,.36)*back*1.5+vec3f(.35,.55,1.)*cool*.7)*edge*(m.albedo*.7+.12),c.a);
    }else{
        let against=.35+.65*clamp(-dot(v,l),0.,1.);
        let lit=s.key.rgb*clear*smoothstep(-.35,.5,nl)*.75*against+heavens(vec3f(n.x,max(n.y,.05),n.z))*.32*(1.-room*.75);
        c=vec4f(c.rgb+lit*edge*(m.albedo*.65+.05)*smoothstep(-.5,.25,n.y),c.a);
    }
    if(kept){
        let own=within(f);
        c=vec4f(c.rgb+own,c.a/(1.+luma(own)*4.));
    }
    return c;
}

// Years of weather on walls and roofs, in broad strokes that ignore the
// joints. Rain draws plaster downwards, lichen and soot settle in patches.
fn weather(c:vec3f,pos:vec3f,layer:i32)->vec3f{
    let broad=dapple(pos*.093+.37).w;
    let patch_=dapple(pos*.41+.11).w;
    if(layer==5){
        let rain=dapple(pos*vec3f(.83,.071,.83)+.63).w;
        let wash=smoothstep(.27,.72,rain*.55+broad*.45);
        let chalky=smoothstep(.55,.75,patch_);
        return mix(c*mix(vec3f(.74,.71,.77),vec3f(1.09,1.06,1.),wash),c*.9+vec3f(.075,.068,.055),chalky*.4);
    }
    let tone=mix(vec3f(.76,.77,.87),vec3f(1.15,1.09,1.),smoothstep(.27,.73,broad*.55+patch_*.45));
    if(layer==4 || layer==8 || layer==9){
        let moss=smoothstep(.6,.76,dapple(pos*.23+.71).w)*smoothstep(.4,.62,patch_);
        return mix(c*tone,c*vec3f(.78,.94,.55)+vec3f(.012,.03,.0),moss*.5);
    }
    return c*mix(vec3f(1.),tone,.75);
}

fn surface(f:Fragment,facing:vec3f)->vec4f{
    let t=scene.params.x;
    let night=scene.params.y;
    let uv=f.uv;
    let pos=f.pos;
    let layer=f.kind;
    let d=distance(scene.eye.xyz,pos);
    let v=(scene.eye.xyz-pos)/max(d,.001);
    let level=clamp(luma(scene.sky.key.rgb)*.3+luma(scene.sky.fill.rgb)*.9,.05,1.);
    if(layer == -24){
        // Old glass. The two diagonal cuts alternate broad, uneven panes.
        // Soften the leading as it falls below a pixel at street distance.
        let diamond=vec2f(uv.x*1.55+uv.y*4.9,uv.x*1.55-uv.y*4.9);
        let rag=fract(diamond+.018*sin(diamond.yx*6.28));
        let lead=min(rag,1.-rag);
        let px=max(fwidth(diamond.x),fwidth(diamond.y));
        let edge=1.-smoothstep(.021,.055+min(.18,px),min(lead.x,lead.y));
        let pane=floor(diamond);
        let daub=.5+.5*sin(dot(pane,vec2f(9.23,31.54)));
        let center=(1.-abs(uv.x))*(1.-abs(uv.y-.44));
        let bar=edge*(1.-smoothstep(.065,.25,px))*.8;
        // Each pane sits a little crooked in its lead and catches its own
        // piece of the sky.
        let tilt=vec3f(hash(pane)-.5,hash(pane+9.)-.5,hash(pane+23.)-.5)*.13;
        let n=normalize(facing+tilt);
        let r=reflect(-v,n);
        let fres=.07+.93*pow(1.-clamp(dot(n,v),0.,1.),5.);
        let mirror=mix(scene.sky.bounce.rgb,heavens(vec3f(r.x,abs(r.y),r.z)),smoothstep(-.2,.15,r.y));
        let warm=linear(f.col*mix(vec3f(.94,.79,.74),vec3f(1.),clamp(uv.y+center,.04,1.)))*(.7+.5*daub);
        let room=inside(pos-facing*.3);
        let home=warm*(.16+.9*center*.4+night*2.6);
        // Seen from within, the panes glow with the daylight outside.
        let day=(warm*.42+(warm*.5+.5)*heavens(normalize(vec3f(-v.x,.28,-v.z)))*.95)*(1.-night*.9);
        var c=mix(home+mirror*fres*1.1+mirror*.16,day,step(.5,room));
        c+=scene.sky.key.rgb*glossy(n,v,scene.sky.light.xyz,.16)*.05*(1.-room);
        c=mix(c,linear(vec3f(.21,.152,.162))*level,bar);
        return vec4f(atmosphere(c,pos),.1);
    }
    if(layer == -28){
        // Metal that still runs. A dark skin forms, tears and closes again.
        let bend=field(uv*vec2f(.23,.09)+vec2f(.2,-t*.013)).xy-.5;
        let skin=field(uv*vec2f(.31,.12)+bend*.22+vec2f(0.,-t*.021)).x;
        let fine_=field(uv*vec2f(.83,.37)+bend*.3-vec2f(0.,t*.034)).x;
        let open=smoothstep(.40,.66,skin*.68+fine_*.32+.10*abs(uv.x));
        let own=linear(f.col);
        let hot=mix(own*vec3f(.34,.16,.12),mix(own*2.2,vec3f(1.,.60,.20)*3.0,open*open),open);
        return vec4f(atmosphere(hot*(.93+.07*sin(t*2.3+uv.y*1.7)),pos),0.);
    }
    if(layer == -25 || layer == -26){
        let flicker=sin(11.82*t+6.37*pos.x+pos.z*7.9);
        // Fire is yellow at the wick. What burns for the dead is blue all through.
        let own=linear(f.col);
        let wick=select(vec3f(1.,.66,.2)*7.5,own*vec3f(6.,4.6,4.2),f.col.b>f.col.r*2.);
        let heart=mix(wick,own*vec3f(5.2,3.3,2.2),smoothstep(.03,.81,uv.y));
        return vec4f(atmosphere(heart*(1.+.13*flicker),pos),0.);
    }
    if(layer == -2){
        // Lantern glass and glowing caps carry their own light after dark.
        let own=linear(f.col);
        let power=mix(1.35,3.7,max(night,inside(pos)*.45));
        return vec4f(atmosphere(own*(level*.35+power),pos),0.);
    }
    let shade=sunlit(pos,facing);
    if(layer<=-10){
        var c=figure(f,facing,shade);
        c=vec4f(mix(c.rgb,vec3f(1.05,.68,.42)*max(level,.4),f.flash*.8),c.a);
        return vec4f(atmosphere(c.rgb,pos),c.a);
    }
    var m=matte(linear(f.col),facing,.84);
    if(layer>=0){
        let brush=brushed(uv,layer);
        var c=f.col;
        if(layer>=16){
            let bloom=layer==16 && f.col.r>f.col.g*1.8 && pos.x< -1590.;
            // Leaves of a crown shade each other. What grows below is painted whole.
            c*=brush.rgb*select(vec3f(.96,.915,1.),vec3f(.74,.79,.74),layer>=20);
            if(bloom){
                c=mix(vec3f(.52,.095,.15),vec3f(1.24,.827,.907),clamp(brush.g*1.1-.08,0.,1.));
                c*=(.93+.18*cos(pos.x*3.+pos.y*3.1+pos.z*2.7))*clamp(f.col.r,.6,1.1);
            }
            let winter=pos.z< -862. && pos.x< -910. && (pos.x< -2232. || pos.z< -1192.);
            if(winter && layer==17){
                c=mix(c,vec3f(.811,.898,1.)*(.6+.59*brush.g),smoothstep(.16,.66,brush.g));
            }
            c=mix(vec3f(dot(c,vec3f(.3,.55,.15))),c,.88);
            m.albedo=linear(c)*1.24;
            m.through=select(.62,.4,layer==17);
            // Without shadows nothing holds back the sun behind a leaf.
            if(scene.params.w<.5){
                m.through*=.3;
                m.albedo*=select(.86,.6,layer==18);
            }
            m.rough=.72;
            m.hollow=.55+.45*smoothstep(.08,.5,luma(brush.rgb));
        }else{
            if(layer>=12){
                let l=dot(brush.rgb,vec3f(.3,.5,.2));
                c*=mix(vec3f(.75+l*.55),brush.rgb*1.65,.32);
                if(layer<14){c=mix(vec3f(dot(c,vec3f(.4,.5,.1))),c,.8)*1.12;}
                m.metal=select(0.,.92,layer<14);
                m.rough=select(.62,clamp(.5-l*.35,.2,.5),layer<14);
            }else if(layer==4){
                // Preserve the builders' local stone under the mortar texture.
                let value=dot(brush.rgb,vec3f(.26,.56,.18));
                c*=mix(brush.rgb,vec3f(.21+value*.93),.55);
                m.rough=.82;
            }else{
                c*=brush.rgb;
                m.rough=select(.86,.56,layer==8 || layer==9);
                if(layer==6){m.rough=.66;}
                if(layer==2){m.rough=.74;}
                if(layer==5){c=mix(c,f.col*vec3f(.93,.87,.78),.42);}
            }
            if(layer>=4 && layer<=9 && layer!=7 && f.flash==0.){c=weather(c,pos,layer);}
            m.albedo=linear(c);
            if(scene.detail.x>.5){
                let r=relief(uv,layer);
                let depth=select(select(.9,select(.55,.36,layer==5),layer==5 || layer==6),.35,layer>=12);
                m.n=tangent(facing,pos,uv,r.xy*depth);
                m.hollow=r.w;
                m.rough=clamp(m.rough+(.5-r.z)*.24,.18,1.);
                if(layer==4 && facing.y>.8 && buried()){
                    // Water stands in the joints and the worn hollows of the
                    // slabs, and every lamp finds itself in it.
                    let lie=field(pos.xz*.041).x*.58+field(pos.zx*.113+.3).x*.42;
                    let pool=smoothstep(.50,.60,lie+(.5-r.z)*.30)*scene.sky.fill.w;
                    let film=smoothstep(.36,.62,lie)*scene.sky.fill.w;
                    m.albedo*=1.-.34*film-.22*pool;
                    m.n=normalize(mix(m.n,facing,.88*pool));
                    m.rough=mix(mix(m.rough,.50,film*.8),.25,pool);
                    m.hollow=mix(m.hollow,1.,pool*.7);
                }
            }
        }
    }
    let c=illuminate(m,pos,shade);
    let hit=mix(c.rgb,vec3f(1.05,.64,.38)*max(level,.4),f.flash*.8);
    return vec4f(atmosphere(hit,pos),c.a*select(1.,.75,layer>=16));
}
fn upright(f:Fragment)->vec3f{
    return normalize(f.normal+vec3f(0.,.000001,0.));
}
// Portraits have no contact pass. Their alpha is plain coverage.
fn drawn(f:Fragment)->vec4f{
    let c=surface(f,upright(f));
    return vec4f(c.rgb,select(c.a,1.,scene.params.z>.5));
}
@fragment fn object_fs(f:Fragment)->@location(0) vec4f{
    return drawn(f);
}

struct Cut { @location(0) color: vec4f, @builtin(sample_mask) mask: u32 }
@fragment fn cutout_fs(f:Fragment)->Cut{
    // Objects between the camera and hero recede smoothly near the centre
    // of the frame. The shadow pass and authoritative collision stay intact.
    let pos=f.pos;
    let d=distance(scene.eye.xyz,pos);
    var keep=1.;
    if(f.cutaway < -0.5){
        // Share the screen-space threshold between all layers, so stacked
        // clothing and armour don't get more opaque with every overdraw.
        keep=1.-max(-1.-f.cutaway,1.-smoothstep(.76,1.62,d));
    }else if(f.cutaway>.5 || f.kind>=16){
        let near=dot(pos-scene.eye.xyz,scene.forward.xyz);
        let centre=length(cross(pos-scene.eye.xyz,scene.forward.xyz));
        let end=scene.forward.w;
        let width=mix(.85,1.65,clamp(near/end,0.,1.));
        let shoulderY=scene.eye.y+end*scene.forward.y;
        let aboveFeet=smoothstep(shoulderY-1.08,shoulderY-.60,pos.y);
        let gap=(1.-smoothstep(width,width+.36,centre))*(1.-smoothstep(end-.14,end+.095,near))*aboveFeet;
        keep=1.-max(gap,1.-smoothstep(.85,1.38,d));
    }
    var solid=1.;
    if(f.kind>=16){
        // Sharpen the painted edge to one pixel. The four samples of that
        // pixel then resolve into an even outline at any distance.
        let a=textureSample(sprays,spray_sampler,f.uv,f.kind-16).a;
        solid=clamp((a-.45)/max(fwidth(a),.0001)+.5,0.,1.);
        // A card seen from its edge is a line of smeared leaves.
        let side=normalize(cross(dpdx(pos),dpdy(pos)));
        solid*=smoothstep(.05,.22,abs(dot(side,normalize(scene.eye.xyz-pos))));
    }
    // Fade by quarters of a pixel. The resolve blends the four samples, so
    // a receding branch looks like glass and not like a sieve. All layers
    // keep the same samples and stay equally clear however many overlap.
    let left=floor(keep*4.+dither(f.clip.xy)*.999);
    let n=select(4.,floor(solid*4.+mix(.25,.75,dither(f.clip.yx+17.))),f.kind>=16);
    let count=u32(clamp(min(left,n),0.,4.));
    if(count==0u || solid<.02){discard;}
    var out:Cut;
    out.mask=(1u<<count)-1u;
    out.color=drawn(f);
    return out;
}

// Seals are drawn on the ground, or in the air, where a spell takes hold.
// Every school signs with its own: sun, star clock, wreath, wind rose, lock.
fn stroke(d:f32,w:f32,px:f32)->f32{return 1.-smoothstep(w,w+px*1.6,abs(d));}
fn spoke(a:f32,n:f32,r:f32)->vec2f{
    let s=a*n/6.2831853+n;
    return vec2f((fract(s)-.5)*6.2831853/n*r,floor(s));
}
fn even(x:f32)->bool{return fract(x*.5)<.25;}
fn seal(p:vec2f,school:i32)->f32{
    let r=length(p);
    let px=max(fwidth(p.x)+fwidth(p.y),.002);
    let a=atan2(p.y,p.x);
    var ink=stroke(r-.95,.011,px)+.05*max(0.,1.-r)+.26*exp(-sq((r-.94)*17.));
    if(school==0){
        let ray=spoke(a,16.,r);
        let tip=select(.61,.81,even(ray.y));
        let k=(r-.45)/(tip-.45);
        if(k>0.){ink+=(1.-smoothstep(0.,px*1.6,abs(ray.x)-.052*(1.-k)))*step(k,1.);}
        let bead=spoke(a,32.,r);
        ink+=.8*stroke(length(vec2f(bead.x,r-.9)),.012,px);
        ink+=.7*stroke(r-.85,.004,px)+.9*stroke(r-.4,.009,px)+.6*stroke(r-.12,.02,px);
    }else if(school==1){
        for(var i=0;i<8;i++){
            let t=(f32(i)+.5)*.7853982;
            ink+=.62*stroke(dot(p,vec2f(cos(t),sin(t)))-.306,.0045,px)*step(r,.8);
        }
        let hour=spoke(a,12.,r);
        ink+=stroke(hour.x,select(.009,.017,fract(hour.y/3.)<.2),px)*step(abs(r-.86),.045);
        ink+=.45*stroke(spoke(a,60.,r).x,.0035,px)*step(abs(r-.925),.018);
        ink+=.6*stroke(r-.8,.005,px)+.7*stroke(r-.306,.005,px);
    }else if(school==2){
        let leaf=spoke(a,14.,r);
        let q=vec2f(leaf.x*.72+(r-.74)*.69,(r-.74)*.72-leaf.x*.69);
        let blade=abs(q.y)-.047*(1.-sq(q.x/.135));
        if(abs(q.x)<.135){ink+=.36*(1.-smoothstep(0.,px*1.6,blade))+.8*stroke(blade,.004,px);}
        ink+=.75*stroke((r-.5*sqrt(abs(cos(a*3.))))*.7,.0065,px);
        ink+=.5*stroke(r-.86+.011*sin(a*28.),.004,px)+.5*stroke(r-.56,.004,px);
    }else if(school==3){
        let point=spoke(a,8.,r);
        let tip=select(.5,.83,even(point.y));
        let edge=.12*(1.-r/tip)*min(1.,r*5.);
        ink+=select(.26,1.,point.x>0.)*(1.-smoothstep(0.,px*1.6,abs(point.x)-edge))*step(r,tip);
        let curl=fract(a*.7957747+r*2.1)-.5;
        ink+=.72*stroke(curl*r*.72,.0065,px)*smoothstep(.5,.64,r)*(1.-smoothstep(.8,.89,r));
        ink+=.5*stroke(r-.88,.004,px);
    }else{
        let tooth=spoke(a,10.,r);
        ink+=.85*stroke(tooth.x,.031,px)*step(select(.84,.79,even(tooth.y)),r)*step(r,.9);
        ink+=.7*stroke(r-.76,.004,px);
        let moon=max(length(p)-.46,.37-length(p-vec2f(.17,.1)));
        ink+=.3*(1.-smoothstep(0.,px*1.6,moon))+.9*stroke(moon,.006,px);
        let gem=spoke(a,5.,r);
        ink+=.9*(1.-smoothstep(0.,px*1.6,abs(gem.x)+abs(r-.62)-.045));
        let hole=min(length(p-vec2f(.13,.1))-.075,max(abs(p.x-.13)-.018-.2*max(0.,.08-p.y),abs(p.y+.02)-.1));
        ink+=.9*(1.-smoothstep(0.,px*1.6,hole));
    }
    return ink*(1.-smoothstep(.985,1.,r));
}
// Smoke and flame share one shape. The seed hides in the whole part of u.
fn wisp(uv:vec2f)->f32{
    let seed=floor(uv.x);
    let p=vec2f(fract(uv.x),uv.y)*2.-1.;
    let t=scene.params.x;
    let drift=field(p*.13+vec2f(seed*.37,t*.031+seed*.71)).xy-.5;
    let r=length(p+drift*1.35);
    let body=field(p*.21+vec2f(seed*.61,t*.058)).x;
    return pow(max(0.,1.-r),1.25)*smoothstep(.3,.68,body)*(1.-smoothstep(.8,1.,length(p)));
}

// Lightning finds its own way inside a straight card and never twice alike.
fn lightning(uv:vec2f,seed:f32)->f32{
    let beat=floor(scene.params.x*24.+seed*7.);
    let row=vec2f(fract(seed*.379+beat*.217),fract(beat*.113));
    let y=uv.y*.11;
    let free=min(1.,uv.y*2.2);
    let bend=(field(row+vec2f(y*.31,0.)).x-.5)*1.15+(field(row.yx+vec2f(y*1.7,.4)).x-.5)*.5+(field(row+vec2f(y*6.,.7)).x-.5)*.16;
    let x=(uv.x*2.-1.)-bend*free;
    let core=exp(-sq(x*30.))*1.5+exp(-abs(x)*8.5)*.36;
    // One thinner arm leaves the main channel and dies out.
    let fork=(uv.x*2.-1.)-bend*free-(field(row.yx+vec2f(y*2.3,.8)).x-.42)*1.6*smoothstep(.3,1.4,uv.y);
    return (core+.5*exp(-sq(fork*42.)))*(1.-smoothstep(.8,1.,abs(uv.x*2.-1.)));
}

// Decals, telegraphs and motes. They draw after the water, over the scene.
@fragment fn veil_fs(f:Fragment)->@location(0) vec4f{
    let uv=f.uv;
    let layer=f.kind;
    let own=linear(f.col);
    let level=clamp(luma(scene.sky.key.rgb)*.34+luma(scene.sky.fill.rgb),.1,1.);
    let show=1./max(scene.sky.grade.x,.2);
    if(layer == -5){
        let a=clamp(1.-length(uv*2.-vec2f(1.)),0.,1.);
        let k=select(1.,.42,scene.params.w>0.);
        return vec4f(.004,.003,.01,a*a*f.col.r*k);
    }
    if(layer == -21 || layer == -22){
        let c=own*mix(level,show,.62)*1.15;
        return vec4f(atmosphere(c,f.pos),select(.9,.21,layer == -22));
    }
    if(layer == -23){
        let a=1.-abs(uv.x*2.-1.);
        return vec4f(own*show*1.7,a*a);
    }
    if(layer<=-40 && layer>=-44){
        return vec4f(own*show*1.55,min(1.3,seal(uv*2.-1.,-40-layer)));
    }
    if(layer == -45){
        // A pressure wave. Its front is sharp and drags torn streaks along.
        let p=uv*2.-1.;
        let r=length(p);
        let streak=field(vec2f(atan2(p.y,p.x)*.4775,r*.21)).x;
        let tail=smoothstep(.5,.95,r);
        let front=.8*pow(tail,7.)*(1.-smoothstep(.95,1.,r));
        let rim=.42*exp(-sq((r-.945)*44.))*(.5+streak);
        return vec4f(own*show*1.7,front*(.16+.8*smoothstep(.36,.7,streak))+rim);
    }
    if(layer == -46){return vec4f(own*show*2.3,wisp(uv)*1.5);}
    if(layer == -47){
        // The path of a blade. Bright along the edge, frayed behind it.
        let streak=field(vec2f(uv.y*.35,uv.x*.62)).x;
        let edge=smoothstep(0.,.8,uv.x)*(1.-smoothstep(.93,1.,uv.x));
        let along=uv.y*(1.-smoothstep(.94,1.,uv.y));
        let glint=exp(-sq((uv.x-.87)*17.));
        return vec4f(own*show*2.2,along*(edge*edge*(.25+1.2*smoothstep(.34,.66,streak))+glint));
    }
    if(layer == -50){
        // Steel through the air. A hard bright line where the tip went and
        // thin torn streaks behind it.
        let streak=field(vec2f(uv.x*1.35,uv.y*.16+.2)).x;
        let age=uv.y*uv.y;
        let tip=exp(-sq((uv.x-.955)*mix(8.,26.,uv.y)));
        let body=pow(uv.x,1.9)*(.3+1.1*smoothstep(.36,.62,streak));
        return vec4f(own*show*2.4,age*(1.-smoothstep(.985,1.,uv.y)*.5)*(body+2.1*tip));
    }
    if(layer == -51){
        // A shell of force, brightest where the eye skims along it.
        let p=uv*2.-1.;
        let r=length(p);
        if(r>1.){return vec4f(0.);}
        let t=scene.params.x;
        let z=sqrt(1.-r*r);
        let rim=pow(1.-z,3.4);
        let a=atan2(p.y,p.x);
        let flow=field(vec2f(a*.1592+f.normal.y,z*.42-t*.13)).x;
        let vein=smoothstep(.47,.63,flow);
        let shine=exp(-sq(length(p-vec2f(-.36,.47))*4.6))*.55;
        let skin=(rim*(.45+1.15*vein)+.07*vein+.012+shine*(.25+.6*vein))*smoothstep(-1.,-.45,p.y);
        return vec4f(own*show*1.75,f.normal.x*skin*(1.-smoothstep(.965,1.,r)));
    }
    if(layer == -52 || layer == -57){
        // A leaf, petal, feather or splinter with a rib along its middle.
        let y=clamp(uv.y,0.,1.);
        let x=abs(uv.x*2.-1.)/max(pow(sin(3.1416*pow(y,f.normal.y)),.75),.02);
        let rib=exp(-sq((uv.x*2.-1.)*13.));
        let shade=mix(.66,1.18,y)*(1.-.26*min(x,1.))+.3*rib;
        let c=own*mix(level,show,f.normal.z)*shade*1.15;
        let a=f.normal.x*(1.-smoothstep(.8,1.,x));
        if(layer == -57){return vec4f(own*show*shade*1.5,a);}
        return vec4f(atmosphere(c,f.pos),a);
    }
    if(layer == -53){
        // Ground that has been struck. The fissures glow and cool down.
        let p=uv*2.-1.;
        let r=length(p);
        let px=max(fwidth(p.x)+fwidth(p.y),.003);
        let a=atan2(p.y,p.x)+f.normal.y*6.28;
        var ink=0.;
        for(var i=0;i<2;i++){
            let n=select(9.,17.,i==1);
            let ray=spoke(a+f32(i)*.21,n,r);
            let k=fract(ray.y*.4131+f.normal.y*3.7);
            let end=select(.52+.46*k,.34+.4*k,i==1);
            let wob=(field(vec2f(r*.74+k,k*3.1)).x-.5)*.34*r;
            let w=select(.042,.022,i==1)*max(0.,1.-r/end);
            let d=abs(ray.x-wob);
            ink+=(1.-smoothstep(w*.4,w+px,d))*step(r,end)*1.3+.34*exp(-d*24.)*max(0.,1.-r/end);
        }
        ink+=.5*exp(-r*r*15.);
        return vec4f(own*show*2.,min(1.4,ink)*f.normal.x);
    }
    if(layer == -54){
        // Dust pushed outwards over the ground.
        let p=uv*2.-1.;
        let r=length(p);
        let a=atan2(p.y,p.x);
        let torn=field(vec2f(a*.4775+f.normal.y,r*.24)).x;
        let fine=field(p*.31+f.normal.y).x;
        let body=smoothstep(.22,.8,r)*(1.-smoothstep(.72,1.,r+.22*(torn-.5)));
        let c=own*mix(level,show,.25)*(.8+.4*fine);
        return vec4f(atmosphere(c,f.pos),f.normal.x*body*smoothstep(.3,.66,torn*.6+fine*.4));
    }
    if(layer == -55){return vec4f(mix(own,vec3f(1.),.35)*show*2.4,f.normal.x*lightning(uv,f.normal.y));}
    if(layer == -56){
        // A gleam: white hot along the middle, coloured where it ends.
        let y=abs(uv.y*2.-1.);
        let d=abs(uv.x*2.-1.)/max(1.-y*y,.02);
        let core=1.-smoothstep(.1,.34,d);
        let halo=sq(max(0.,1.-d));
        return vec4f(mix(own*1.7,vec3f(2.1),core*.85)*show,f.normal.x*max(core,halo*.6));
    }
    if(layer == -48){
        // A shaft of power with light boiling along it.
        let x=1.-abs(uv.x*2.-1.);
        let boil=field(vec2f(uv.x*.17+.31,uv.y*.23-scene.params.x*.61)).x;
        return vec4f(own*show*2.1,x*x*(.35+1.1*smoothstep(.32,.7,boil))+.8*pow(x,9.));
    }
    if(layer == -58){
        // Moonlight through a crack: no core, only slow streaks of dust.
        let x=1.-abs(uv.x*2.-1.);
        let t=scene.params.x;
        let streak=field(vec2f(uv.x*.21+f.col.b*3.+t*.006,uv.y*.016-t*.004)).x;
        let drift=field(vec2f(uv.x*.09-t*.011,uv.y*.055+t*.013)).y;
        return vec4f(own*show*2.1,smoothstep(0.,1.,x)*x*(.30+.95*smoothstep(.3,.72,streak))*(.55+.75*drift));
    }
    if(layer == -49){
        let c=own*mix(level,show,.2);
        return vec4f(atmosphere(c,f.pos),min(.86,wisp(uv)*2.1)*f.normal.x);
    }
    if(layer == -6 || layer == -7 || layer == -8){
        let r=length(uv*2.-vec2f(1.));
        let a=select(pow(max(0.,1.-r),2.),1.,layer == -7);
        return vec4f(own*show*select(2.1,1.75,layer == -7),select(a,.33,layer == -8));
    }
    return vec4f(own*show,1.);
}
