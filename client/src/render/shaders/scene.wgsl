// Every solid thing in the world. The number a mesh carries per triangle
// chooses its material, 0 to 19 are painted tiles.
@vertex fn world_vs(v:Vertex)->Fragment{return animated(v,v.index);}

fn paint(uv:vec2f,layer:i32)->vec4f{
    return textureSample(atlas,paint_sampler,uv,layer);
}
// Slopes recovered from the brushwork. Mirrored repeats reverse them.
fn relief(uv:vec2f,layer:i32)->vec4f{
    var r=textureSample(relief_atlas,paint_sampler,uv,layer);
    let turn=1.-2.*vec2f(vec2i(floor(uv))&vec2i(1));
    return vec4f((r.xy*2.-1.)*turn,r.z,r.w);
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
fn land(f:Fragment,n:vec3f)->Ground{
    let pos=f.pos;
    let fine=scene.detail.x>.5;
    // Two scales of the same brushwork and a slow drift between them hide
    // the repeat of the tile across an open field.
    let macro_=field(pos.xz*.0061);
    let patches=field(pos.zx*.023+.37);
    let noise=unevenness(pos.xz);
    let near=paint(pos.xz*.19,0).rgb;
    let turned=paint(vec2f(pos.x*.061+pos.z*.043,pos.z*.061-pos.x*.043),0).rgb;
    let meadow=mix(near,turned,smoothstep(.35,.68,patches.x)*.62);
    let moss=paint(pos.xz*.127,3).rgb;
    let dirt=mix(paint(pos.xz*.22,1).rgb,paint(pos.zx*.083,1).rgb,.34);
    let pave=paint(pos.xz*.28,2).rgb;
    let biome=vec4f(f.uv,f.district);
    var grass=meadow_tone(meadow,moss,dirt,pos.xz,patches,biome);

    var r_grass=vec4f(0.,0.,.5,1.);var r_dirt=r_grass;var r_pave=r_grass;
    var r_top=r_grass;var r_xy=r_grass;var r_zy=r_grass;
    let steep=1.-smoothstep(.48,.86,n.y+(noise-.5)*.11);
    let shear=vec2f(.099*sin(pos.y*.64+pos.x*.177+pos.z*.113),
                    .086*cos(pos.x*.4-pos.z*.385+pos.y*.142));
    // Look along the axis a slope faces most. Nothing stretches that way.
    let top_uv=pos.xz*.14+shear*.52;
    let xy=pos.xy*vec2f(.142,-.147)+shear;
    let zy=pos.zy*vec2f(.137,-.143)+shear.yx;
    var axis=max(abs(n)-.22,vec3f(0.));
    axis*=axis*axis;
    axis/=axis.x+axis.y+axis.z;
    if(fine){
        r_grass=relief(pos.xz*.19,0);
        r_dirt=relief(pos.xz*.22,1);
        r_pave=relief(pos.xz*.28,2);
        r_top=relief(top_uv,10);
        r_xy=relief(xy,10);
        r_zy=relief(zy,10);
    }
    let rock=paint(top_uv,10).rgb*axis.y+paint(xy,10).rgb*axis.z+paint(zy,10).rgb*axis.x;
    // The same strata again, five times larger, for the shape of a hillside.
    let broad=paint(top_uv*.21+.3,10).rgb*axis.y+paint(xy*.21,10).rgb*axis.z+paint(zy*.21,10).rgb*axis.x;
    let r_rock=r_top*axis.y+r_xy*axis.z+r_zy*axis.x;
    let stratum=sin(pos.y*1.77+pos.x*.19+pos.z*.14+noise*.88);
    let face=mix(rock,rock*(.35+broad*1.45),.72)*vec3f(.78,.72,.84)*(1.+steep*(stratum*.06+noise*.12));
    let frost=max(biome.x,0.);
    let silk=max(-biome.x,0.);
    let grove=meadow_tone(meadow,moss,dirt,pos.xz,patches,vec4f(0.,1.,0.,0.));
    let crag=clamp(max(f.col.z,steep)+(r_rock.z-.5)*.35*f.col.z,0.,1.);
    var cliff=mix(face,face*vec3f(1.21,.97,1.06),max(biome.z,0.));
    cliff=mix(cliff,face*vec3f(.69,1.06,1.09),max(biome.y,0.));
    grass=mix(grass,cliff,crag);

    // Wind-blown ripples run across the dunes.
    let bend=pos.x*1.18+pos.z*2.41+4.*sin(pos.x*.107+pos.z*.483)+noise*3.1;
    let ripple=sin(bend*2.2+macro_.x*9.);
    // Hand-high combing and loose grain, only where the eye can follow it.
    let close=silk*(1.-smoothstep(9.,38.,distance(scene.eye.xyz,pos)));
    let wave=field(pos.xz*.031+.13);
    let comb=(pos.x*.83+pos.z*2.02)*5.6+17.*wave.x+5.*wave.z;
    let ridge=pow(.5+.5*sin(comb),1.7);
    let grain=field(pos.xz*2.3).x*.6+field(pos.zx*5.9+.4).x*.4;
    let sand=mix(dirt,vec3f(.78,.61,.36),.68)*vec3f(1.,.97,.84)+vec3f(.03*ripple+.06*noise)
        +vec3f(.95,.9,.8)*close*((ridge-.42)*.075+(grain-.5)*.16);
    let sandstone=mix(vec3f(.99,.48,.34),vec3f(1.32,.93,.49),smoothstep(-.6,.79,stratum*.61+sin(pos.y*.52)))*rock;
    let oasis=1.-smoothstep(.19,.85,pos.y+noise*.269);
    grass=mix(grass,mix(mix(sand,grove,oasis),sandstone,steep),silk);

    // Snow keeps its own soft drifts. Only a hint of the stone shows.
    let drift=field(pos.xz*.017+.2).x;
    let snow=vec3f(.665,.725,.80)+vec3f(.13)*(drift-.5)+(rock-vec3f(.45))*vec3f(.10,.09,.07);
    let elevation=pos.y+noise*5.7+rock.r*3.1;
    let peak=smoothstep(67.,83.,elevation)*(1.-silk);
    let white=max(frost,peak)*smoothstep(.39,.8,n.y+noise*.09-(r_rock.z-.5)*.3);
    grass=mix(grass,snow,white);
    let bank=(1.-smoothstep(-.49,.045,pos.y))*(1.-f.col.y);
    grass=mix(grass,dirt*vec3f(1.16,1.13,1.18),.96*bank);

    // Grass creeps into the joints first and leaves the crowns of stones.
    let road=mix(dirt*vec3f(.9,.89,.94),dirt*vec3f(.89,.68,.44),silk);
    let court=mix(pave,pave*vec3f(1.14,.955,.826),silk);
    let track=mix(road,court,f.col.y);
    let crown=mix(r_dirt.z,r_pave.z,f.col.y)-r_grass.z*.6;
    let mask=clamp(f.col.x+(noise-.5)*.3+(patches.x-.5)*.34+(crown-.2)*.42*(1.-abs(2.*f.col.x-1.)),0.,1.);
    let lane=smoothstep(.18,.82,mask)*(1.-steep*.79);
    var c=mix(grass,mix(track,snow,frost*.37),lane);
    c*=.93+.055*cos(pos.z*.57+pos.x*.23)+.05*sin(pos.x*.35-pos.z*.24);
    c*=.9+.21*macro_.x+(macro_.z-.5)*vec3f(.13,.02,-.10);

    var g:Ground;
    var slope=vec3f(0.);
    let stone=max(crag,0.)*(1.-lane)*(1.-white*.8);
    let flat_part=(1.-stone);
    let turf=vec2f(r_grass.xy)*.55*(1.-lane)*(1.-white)*(1.-silk*.8);
    let way=mix(r_dirt.xy*.75,r_pave.xy*1.25,f.col.y)*max(lane,bank*.7);
    slope+=vec3f(turf.x+way.x,0.,turf.y+way.y)*flat_part;
    // The sheets on a cliff run upwards while the picture runs down.
    slope+=(vec3f(r_top.x,0.,r_top.y)*axis.y+vec3f(r_xy.x,-r_xy.y,0.)*axis.z+vec3f(0.,-r_zy.y,r_zy.x)*axis.x)*stone*1.15;
    let dune=cos(bend*2.2+macro_.x*9.)*.17*silk*(1.-steep)*(1.-oasis)*(1.-lane);
    slope-=vec3f(.44,0.,.9)*dune;
    slope-=vec3f(.38,0.,.92)*cos(comb)*.2*close*(1.-steep)*(1.-oasis)*(1.-lane)*(.35+.65*smoothstep(.35,.6,wave.y));
    let e=.6;
    let ds=vec2f(field((pos.xz+vec2f(e,0.))*.047).x-field((pos.xz-vec2f(e,0.))*.047).x,
                 field((pos.xz+vec2f(0.,e))*.047).x-field((pos.xz-vec2f(0.,e))*.047).x);
    slope-=vec3f(ds.x,0.,ds.y)*3.4*white;
    g.slope=slope;
    let soaked=1.-smoothstep(-.42,-.12,pos.y+noise*.09);
    g.color=linear(c)*(1.-.45*soaked*(1.-frost));
    let paved=lane*f.col.y;
    g.rough=mix(mix(.95,.74,paved),.32,soaked*.85);
    g.rough=mix(g.rough,.62,white);
    g.sparkle=white*(1.-lane)+silk*.35*(1.-steep)*(1.-oasis);
    let crease=mix(r_grass.w,mix(r_dirt.w,r_pave.w,f.col.y),lane);
    g.hollow=mix(crease,r_rock.w,stone);
    g.hollow=mix(g.hollow,1.,white);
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
        var iris=mix(f.col*1.5,f.col*.42,smoothstep(-.7,.74,uv.y));
        iris*=.88+.24*smoothstep(-.2,.9,sin(atan2(uv.x,uv.y)*17.));
        iris=mix(iris,vec3f(.09,.052,.09),smoothstep(.72-w,.97+w,radius));
        iris=mix(vec3f(.045,.037,.086),iris,smoothstep(.43-w,.54+w,radius));
        let white=mix(vec3f(.97,.9,.8),vec3f(.5,.41,.46),smoothstep(.12,1.08,uv.y));
        var c=linear(mix(iris,white,smoothstep(.98-w,1.04+w,radius)));
        let day=luma(ambient(n0,f.pos))+luma(s.key.rgb)*.34*(.45+.55*shade)*cloud_shade(f.pos)*(1.-.7*inside(f.pos));
        let lamp=lamplight(f.pos,n0,v,1.).diffuse;
        c*=vec3f(day)+lamp*.8;
        // A moist highlight and its softer twin below.
        let spark=1.-smoothstep(.13-w,.24+w,length(uv-vec2f(-.26,.33)));
        let twin=(1.-smoothstep(.08,.3,length(uv-vec2f(.24,-.34))))*.22;
        c+=vec3f(1.,.97,.9)*(spark*1.1+twin)*clamp(day+luma(lamp),.25,1.3);
        return vec4f(c,.35);
    }
    var albedo=linear(f.col);
    if(layer == -13){
        let day=ambient(n0,f.pos)*1.1+s.key.rgb*.42*shade*max(dot(n0,l)*.5+.5,0.);
        return vec4f(albedo*(day+lamplight(f.pos,n0,v,1.).diffuse),.4);
    }
    var n=n0;
    var m=matte(albedo,n,.82);
    if(layer == -11 || layer == -16 || layer == -14){
        let tile=select(14,15,layer == -11);
        let brush=dot(paint(uv*1.62,tile).rgb,vec3f(.3,.55,.15));
        m.albedo=linear(f.col*(.865+.28*brush));
        if(scene.detail.x>.5){
            let r=relief(uv*1.62,tile);
            n=tangent(n0,f.pos,uv*1.62,r.xy*select(.2,.34,layer == -16));
            m.hollow=mix(1.,r.w,.5);
        }
        m.rough=select(.86,.58,layer == -16);
    }
    if(layer == -12){
        m.metal=1.;m.rough=.31;
        let brush=dot(paint(uv*1.1,13).rgb,vec3f(.33));
        m.rough=clamp(.27+(brush-.4)*.34,.2,.55);
        m.albedo=linear(min(f.col*1.12,vec3f(1.)));
    }
    if(layer == -17){m.rough=.9;}
    m.n=n;

    let nl=dot(n,l);
    let nv=clamp(dot(n,v),0.,1.);
    let room=inside(f.pos);
    let clear=mix(.0,1.,shade)*cloud_shade(f.pos)*(1.-room*.82);
    var c:vec4f;
    if(layer == -12){
        c=illuminate(m,f.pos,shade);
    }else{
        // Broad painted planes of light with one soft terminator. Blood under
        // the skin carries red a little further into the shade.
        let skin=layer == -10;
        let wrap=select(vec3f(.12,.12,.13),vec3f(.38,.2,.15),skin);
        let ramp=clamp((vec3f(nl)+wrap)/(1.+wrap),vec3f(0.),vec3f(1.));
        let plane=smoothstep(vec3f(.0),vec3f(.62),ramp)*.6+ramp*.4;
        let core=mix(clear,clear*.78+.12*step(.01,clear),.4);
        var direct=m.albedo*s.key.rgb*plane*core*.93;
        var fill=ambient(n,f.pos)*select(1.1,1.2,skin);
        var soft=m.albedo*fill*m.hollow;
        if(skin){
            soft+=m.albedo*vec3f(.13,.05,.035)*(.4+.6*nv)*luma(fill);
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
        }else{
            soft+=(m.albedo+vec3f(.02))*fill*pow(1.-nv,3.5)*.9;
            direct+=s.key.rgb*clear*.05*glossy(n,v,l,m.rough);
        }
        let lamps=lamplight(f.pos,n,v,.62);
        let near=m.albedo*lamps.diffuse+lamps.shine*.035;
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
    return c;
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
    if(layer == -25 || layer == -26){
        let flicker=sin(11.82*t+6.37*pos.x+pos.z*7.9);
        let heart=mix(vec3f(1.,.66,.2)*7.5,linear(f.col)*vec3f(5.2,3.3,2.2),smoothstep(.03,.81,uv.y));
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
        let brush=paint(uv,layer);
        var c=f.col;
        if(layer>=16){
            let bloom=layer==16 && f.col.r>f.col.g*1.8 && pos.x< -1590.;
            c*=brush.rgb*vec3f(.96,.915,1.);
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
            }
            m.albedo=linear(c);
            if(scene.detail.x>.5){
                let r=relief(uv,layer);
                let depth=select(select(.9,.55,layer==5 || layer==6),.35,layer>=12);
                m.n=tangent(facing,pos,uv,r.xy*depth);
                m.hollow=r.w;
                m.rough=clamp(m.rough+(.5-r.z)*.24,.18,1.);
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
        let a=textureSample(atlas,paint_sampler,f.uv,f.kind).a;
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
    if(layer == -6 || layer == -7 || layer == -8){
        let r=length(uv*2.-vec2f(1.));
        let a=select(pow(max(0.,1.-r),2.),1.,layer == -7);
        return vec4f(own*show*select(2.1,1.75,layer == -7),select(a,.33,layer == -8));
    }
    return vec4f(own*show,1.);
}
