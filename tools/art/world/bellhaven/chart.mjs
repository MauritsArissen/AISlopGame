// The surveyor's chart covers 224 metres around Bellhaven with eight
// pixels per metre. Derived from the roads, stoops, bank and real doors.
// A transparent margin lets the atlas crossfade into the local survey.
import {buildings,ground,bridgeAt,trees,rocks,fences,railSpacing,pathDistance,streetEdge,water,smooth,roomAt,rng,river} from '../../../../shared/world.mjs'
import {quay,pontoon,ramp,gangway,posts,hull,mast} from '../../../../shared/world/bellhaven/quay.mjs'
import {facing} from '../../../../shared/world/plan.mjs'
const {abs,min,max,hypot,floor,ceil,round,sin,cos,PI}=Math
export const extent=112,scale=8,size=extent*scale*2
const ink=v=>[v>>16,v>>8&255,v&255]
const shade=(c,f)=>c.map(k=>k*f)
const mix=(c,d,f)=>[c[0]+(d[0]-c[0])*f,c[1]+(d[1]-c[1])*f,c[2]+(d[2]-c[2])*f]
const near=(x,z)=>abs(x)<extent+9&&abs(z)<extent+9
const sienna=ink(0xa87842),coal=ink(0x482d21),gold=ink(0xe4b459),cream=ink(0xffe6a3),lake=ink(0x296172)
const roofs={cup:0xb5412a,hours:0x237a92,key:0x754261,watch:0x863446,fletchers:0xb87939,
 print:0x974535,kiln:0x953222,flour:0xb26137,boat:0x286a77,sound:0x29828b,needle:0xab4260,
 saddle:0x78652b,briar:0x299673,wort:0x588047,facet:0x3e968b,elm:0x456372,copper:0x5e7181}
export function localSurvey(){
 const out=Buffer.alloc(size*size*4),rand=rng(257)
 const pixel=(i,j,c,f=1)=>{
  if(i<0||j<0||i>=size||j>=size)return
  const n=4*(j*size+i)
  for(let k=0;k<3;k++)out[n+k]=max(0,min(255,round(out[n+k]*(1-f)+c[k]*f)))
 }
 const to=v=>(v+extent)*scale-.5,from=i=>(i+.5)/scale-extent
 function spot(x,z,r,c,f=1){
  const u=to(x),v=to(z),radius=r*scale
  for(let j=floor(v-radius);j<=ceil(v+radius);j++)for(let i=floor(u-radius);i<=ceil(u+radius);i++){
   const k=min(1,radius+.5-hypot(u-i,v-j))
   if(k>0)pixel(i,j,c,k*f)
  }
 }
 function line([x,z],[a,b],w,c,f=1){
  const n=max(1,ceil(hypot(a-x,b-z)*scale*.86))
  for(let i=0;i<=n;i++)spot(x+(a-x)*i/n,z+(b-z)*i/n,w,c,f)
 }
 function fill(ps,c,f=1){
  const points=ps.map(([x,z])=>[to(x),to(z)])
  const ys=points.map(p=>p[1])
  for(let j=ceil(min(...ys));j<=max(...ys);j++){
   const xs=[]
   points.forEach(([x,z],i)=>{
    const [a,b]=points[(i+1)%points.length]
    if((z<=j)===(b<=j))return
    xs.push(x+(a-x)*(j-z)/(b-z))
   })
   xs.sort((a,b)=>a-b)
   for(let k=1;k<xs.length;k+=2)for(let i=ceil(xs[k-1]);i<=xs[k];i++)pixel(i,j,c,f)
  }
 }
 for(let j=0;j<size;j++){
  const z=from(j),channel=river(z)
  for(let i=0;i<size;i++){
   const x=from(i),y=ground(x,z),d=abs(x-channel)
   const edge=min(pathDistance(x,z)-2.36,streetEdge(x,z))
   const paper=sin((x+z)*.68)*.024+.018*cos(1.63*x)+.021*sin(z*1.03-x*.19)+.06*(rand()-.5)
   let c=mix(ink(0x94a25c),ink(0xc5b96e),smooth(-.2,3.8,y))
   const grade=(ground(x-.33,z-.43)-ground(x+.33,z+.43))*.43
   if(y<water){
    c=mix(lake,ink(0x8bc4b2),.9*smooth(1.97,6.21,d))
    if(sin(z*11.312+sin(x*1.739)*1.23)>.94&&cos(x*.992+z*2.351)>.47)c=mix(c,cream,.28)
   }else{
    c=mix(c,ink(0xdec889),1-smooth(water,.01,y))
    const wash=edge+.057*sin(2.81*x+3*z)+.115*paper
    c=mix(c,sienna,1-smooth(.047,.69,wash))
    c=mix(c,ink(0xf3d79a),1-smooth(-.203,.05,wash))
   }
   pixel(i,j,shade(c,1+paper+grade))
   out[(j*size+i)*4+3]=round(255*smooth(extent-1,86,max(abs(x),abs(z))))
  }
 }
 // Plank bridges with picked out parapets and an arched cross-street.
 for(const z of [-78,3,112]){
  const a=bridgeAt(river(z),z)
  if(!a)continue
  for(let i=-a.half;i<a.half;i+=.513){
   line([a.x+i,z-2.37],[a.x+i,z+2.37],.293,sienna)
   line([a.x+i+.17,z-2.37],[a.x+i+.17,z+2.37],.132,ink(0xd79c5b))
  }
  for(const s of [-1,1]){
   const h=z+s*2.45
   line([a.x-a.half,h],[a.x+a.half,h],.219,coal)
   for(let i=-a.half;i<=a.half;i+=2.5)spot(a.x+i,h,.314,gold)
  }
 }
 // Outline the walkable landing. Trace the hull separately so the
 // passage from the ramp to the gangplank stays legible at map scale.
 const xy=(u,v)=>[quay.x+u,quay.z+v]
 for(const [a,b,x,z] of [...pontoon,ramp,gangway]){
  fill([xy(a,b),xy(x,b),xy(x,z),xy(a,z)],sienna)
  for(let v=b+.166;v<=z;v+=.347)line(xy(a+.094,v),xy(x-.094,v),.099,ink(0xe4b978))
 }
 for(const [x,z] of posts)spot(...xy(x,z),.196,coal)
 const rim=k=>[...Array.from({length:26},(_,j)=>{
  const t=(j>=13?19-j:j-6)/6
  return xy(hull.x+hull.half*t*k,hull.z+(j<13?1:-1)*k*hull.beam*(1-abs(t)**3.65))
 })]
 fill(rim(1),ink(0x144043))
 fill(rim(.83),ink(0xc78145))
 line(xy(mast.x,mast.z),xy(mast.x-2.713,mast.z+.154),.128,cream)
 spot(...xy(mast.x,mast.z),.212,gold)
 for(const [x,z,n,dx,dz] of fences){
  const p=t=>[x+t*dx*railSpacing,z+t*dz*railSpacing]
  line(p(0),p(n-1),.124,coal)
  for(let i=0;i<n;i++)spot(...p(i),.171,sienna)
 }
 for(const r of rocks)if(near(r.x,r.z))spot(r.x,r.z,.94,sienna,.57)
 for(const t of trees)if(near(t.x,t.z)){
  const {x,z}=t,r=t.s*(t.variant===4?2.16:3.37)
  const c=ink(t.variant===4?0x9b7c28:t.pine?0x295a4b:0x567636)
  spot(x+r*.36,z+r*.24,r,coal,.37)
  for(let i=0;i<8;i++){
   const a=PI*i*.25,u=x+.536*r*cos(a),v=z+.536*r*sin(a)
   const w=r*(.371+.154*rand())
   spot(u,v,w+.126,coal)
   spot(u,v,w,shade(c,.941-.36*sin(a+.79)))
  }
  spot(x,z,r*.674,c)
  spot(x-r*.087,z-r*.211,r*.541,shade(c,1.35))
  for(let i=0;i<12;i++){
   const a=rand()*6.28,f=rand()*.681
   spot(x+r*f*cos(a),z+r*f*sin(a),r*(.031+rand()*.145),cream,.2)
  }
 }
 const rose=(x,z,r)=>{
  spot(x,z,r+.058,sienna)
  spot(x,z,r-.14,cream)
  for(let i=0;i<8;i++){
   const a=i*PI/4,p=(k,t=0)=>[x+r*k*sin(a+t),z+r*k*cos(a+t)]
   fill([p(.306,-.49),p(i%2?.719:.908),p(.306,.49),p(.11)],i%2?sienna:coal)
  }
  spot(x,z,r*.274,sienna);spot(x,z,r*.169,gold)
 }
 rose(0,3,3.64)
 const turret=(x,z,r,c)=>{
  spot(x+.29,z+.47,r+.17,coal,.63)
  spot(x,z,r+.18,coal)
  for(let j=0;j<12;j++){
   const p=i=>[x+r*cos(i*PI/6),z+r*sin(i*PI/6)]
   fill([[x-.21*r,z-.21*r],p(j),p(j+1)],shade(c,1.06-.472*cos(j*PI/6-.84)))
  }
  spot(x-r*.21,z-r*.21,r*.145,gold)
 }
 for(const [kind,x,z,q,w,d,r,job,plot] of buildings)if(near(x,z)){
  const [c,s]=facing(q)
  const pos=(u,v)=>[x+c*u+s*v,z-s*u+c*v]
  const at=(u,v)=>pos(u*w*.5,v*d*.5)
  const box=(a,b)=>[at(-a,-b),at(a,-b),at(a,b),at(-a,b)]
  const tile=ink(roofs[plot]??(r===9?0xa64c2d:0x286a81))
  if(kind==='belfry'||kind==='gate'){
   for(const f of [-1,1]){
    const h=f*(kind==='gate'?5:4.75)
    if(kind==='gate')turret(...pos(h,0),2.407,tile)
    else{
     line(pos(h,-2.36),pos(h,2.36),1.75,coal)
     for(const z of [-2.4,2.4])turret(...pos(h,z),1.834,tile)
    }
   }
   for(const f of [-1,1])line(pos(-3.87,f*1.81),pos(3.87,f*1.81),.113,coal,.38)
   continue
  }
  if(kind==='mill'||kind==='well'||kind==='tower'){
   turret(x,z,w*.51,tile)
   if(kind==='mill')for(let j=0;j<4;j++){
    const dx=cos(j*PI/2-.65),dz=sin(j*PI/2-.65)
    const p=f=>[x+dx*f,z+dz*f]
    line(p(0),p(4.141),.288,coal);line(p(.656),p(4.04),.156,cream)
   }
   continue
  }
  const shadeA=.946-.324*(c-s),shadeB=1.073+.269*(c-s)
  fill(box(1.082,1.101).map(([x,z])=>[x+.516,z+.551]),coal,.512)
  fill(box(1.09,1.104),coal)
  fill(box(1.037,1.018),sienna)
  if(kind==='stall'){
   for(let j=0;j<7;j++){
    const a=2*j/7-1,b=2*(j+1)/7-1
    fill([at(a,-1),at(a,1),at(b,1),at(b,-1)],j%2?cream:tile)
   }
   continue
  }
  const shape=roomAt(x,z)?.shape
  if(shape==='foundry'||shape==='parapet'||shape==='observatory'){
   fill(box(.958,.951),ink(0xc99d62))
   fill(box(.863,.849),shade(coal,1.553))
   if(shape==='foundry')for(const u of [-.584,0,.587]){
    spot(...at(u,-.28),1.23,sienna)
    spot(...at(u,-.28),.813,coal)
    spot(...at(u,-.28),.47,ink(0xe75425))
   }
   else turret(x,z,d*(shape==='parapet'?.316:.401),tile)
  }else{
   const h=shape==='gabled'?.99:.549
   fill(box(1,1),tile)
   for(const f of [-1,1]){
    fill([at(f,-1),at(0,-h),at(0,h),at(f,1)],shade(tile,f>0?shadeA:shadeB))
    for(let i=1;i<6;i++)line(at(f*i/6,-h-(1-h)*i/6),at(f*i/6,h+(1-h)*i/6),.065,coal,.177)
    line(at(f,-1),at(0,-h),.089,cream,.61)
    line(at(f,1),at(0,h),.092,coal,.594)
   }
   line(at(0,h),at(0,-h),.153,cream,.73)
   if(plot==='cup'||job==='kitchen'||kind==='forge')turret(...at(-.31,-.48),.564,coal)
  }
  // The cut-out faces the threshold, never geographical south.
  const e=d*.5
  line(pos(-1.32,e+.212),pos(1.32,e+.212),.414,cream)
  fill([pos(-1.12,e+.21),pos(0,e-1.159),pos(1.12,e+.21)],coal)
  fill([pos(-.65,e+.37),pos(0,e-.614),pos(.65,e+.37)],cream)
 }
 return out
}
