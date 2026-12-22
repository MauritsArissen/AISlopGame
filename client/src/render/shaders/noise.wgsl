// Runs once at launch. Both volumes repeat seamlessly in every direction.
@group(0) @binding(0) var plane: texture_storage_2d<rgba8unorm,write>;
@group(0) @binding(1) var volume: texture_storage_3d<rgba8unorm,write>;
fn scatter(p:vec3i,period:i32)->vec3f{
    var v=vec3u(((p%period)+period)%period)+vec3u(17u,59u,83u);
    v=v*1664525u+1013904223u;
    v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;
    v^=v>>vec3u(16u);
    v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;
    return vec3f(v>>vec3u(8u))/16777216.;
}
fn slope(cell:vec3i,at:vec3f,corner:vec3i,period:i32)->f32{
    let g=scatter(cell+corner,period)*2.-1.;
    return dot(normalize(g+vec3f(1e-4)),at-vec3f(corner));
}
fn perlin(p:vec3f,period:i32)->f32{
    let c=vec3i(floor(p));
    let f=fract(p);
    let u=f*f*f*(f*(f*6.-15.)+10.);
    let a=mix(slope(c,f,vec3i(0,0,0),period),slope(c,f,vec3i(1,0,0),period),u.x);
    let b=mix(slope(c,f,vec3i(0,1,0),period),slope(c,f,vec3i(1,1,0),period),u.x);
    let d=mix(slope(c,f,vec3i(0,0,1),period),slope(c,f,vec3i(1,0,1),period),u.x);
    let e=mix(slope(c,f,vec3i(0,1,1),period),slope(c,f,vec3i(1,1,1),period),u.x);
    return mix(mix(a,b,u.y),mix(d,e,u.y),u.z);
}
fn cells(p:vec3f,period:i32)->vec2f{
    let c=vec3i(floor(p));
    let f=fract(p);
    var near=vec2f(9.);
    for(var z=-1;z<=1;z++){for(var y=-1;y<=1;y++){for(var x=-1;x<=1;x++){
        let o=vec3i(x,y,z);
        let d=vec3f(o)+scatter(c+o,period)-f;
        let q=dot(d,d);
        if(q<near.x){near=vec2f(q,near.x);}else if(q<near.y){near.y=q;}
    }}}
    return sqrt(near);
}
fn octaves(p:vec3f,period:i32)->f32{return layered(p,period,5);}
fn layered(p:vec3f,period:i32,count:i32)->f32{
    var sum=0.;
    var amp=.54;
    var k=1;
    for(var i=0;i<count;i++){
        sum+=amp*perlin(p*f32(k)+vec3f(0.,0.,f32(i)*7.31),period*k);
        amp*=.5;k*=2;
    }
    return clamp(sum*.92+.5,0.,1.);
}
@compute @workgroup_size(8,8) fn flat_noise(@builtin(global_invocation_id) id:vec3u){
    let p=vec3f((vec2f(id.xy)+.5)/256.,0.);
    let soft=octaves(vec3f(p.xy*4.,.5),4);
    let web=cells(vec3f(p.xy*9.,.5),9);
    // Two octaves only. Broad swells without any grain of their own.
    let other=layered(vec3f(p.yx*6.,3.5),6,2)*1.16-.08;
    // The bright net of light on a river bed.
    let net=1.-smoothstep(0.,.34,web.y-web.x);
    textureStore(plane,id.xy,vec4f(soft,1.-web.x,other,net));
}
@compute @workgroup_size(4,4,4) fn deep_noise(@builtin(global_invocation_id) id:vec3u){
    let p=(vec3f(id)+.5)/64.;
    let puffs=1.-cells(p*4.,4).x;
    let mid=1.-cells(p*8.,8).x;
    let fine=1.-cells(p*16.,16).x;
    let base=octaves(p*4.,4);
    let billow=puffs*.625+mid*.25+fine*.125;
    let shape=clamp((base-(billow-1.))/(2.-billow),0.,1.);
    textureStore(volume,id,vec4f(shape,billow,mid*.625+fine*.375,base));
}
