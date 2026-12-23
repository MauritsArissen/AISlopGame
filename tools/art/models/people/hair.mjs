// Hair grows on the skull. Every lock runs from a root to a tip along the
// curve of the head and keeps a chosen height above it, so a style can have
// direction and depth without turning into a helmet.
import {PI,TAU,T,X,chain,add,times,norm,sub,cross} from '../../render/math.mjs'
import {mix,smooth,clamp} from '../../../../shared/world.mjs'
import {surface,spline,hair,shade,band,metal,gold,ring,profile} from './sculpt.mjs'
import {contour} from './face.mjs'
import {pressed} from './hats.mjs'
import {tress,bun,plait,crownBraid} from './tresses.mjs'
export {beard} from './whiskers.mjs'
const {cos,sin,abs,pow,max,min,sign,sqrt,acos}=Math

// A place on the head: yaw from the nose, then 0 at the crown, 1 level with
// the brow and further down the side of the neck beyond that.
const level=.285,crown=.446,fall=.3
export function skull(a){
 const {shape}=contour(a)
 return (dir,drop,lift)=>{
  const [x,up,z]=dir,flat=max(.0001,Math.hypot(x,z))
  const y=level+(crown-level)*up-drop*fall
  // Below the ears the hair hangs free of the narrow neck.
  const [,r,d,back]=profile(shape,max(y,.24)),narrow=1-.1*clamp((.2-y)/.3,0,1)
  const n=norm([x/.173,up/.162,z/.187])
  return {p:[x/flat*r*narrow+n[0]*lift,y+n[1]*lift,z/flat*d*narrow+back+n[2]*lift],n}
 }
}
export const toward=(yaw,t)=>{const k=min(t,1)*PI/2;return [sin(yaw)*sin(k),cos(k),cos(yaw)*sin(k)]}
const slerp=(a,b,u)=>{
 const q=clamp(a[0]*b[0]+a[1]*b[1]+a[2]*b[2],-1,1),w=acos(q)
 if(w<.001)return a
 return add(times(a,sin((1-u)*w)/sin(w)),times(b,sin(u*w)/sin(w)))
}
// One combed lock. It is flat underneath, ridged on top and closes in a
// point. Paint darkens its root and both edges so neighbours stay apart.
function ribbon(m,rows,c,low){
 const last=rows.length-1
 surface(m,low?5:8,last,(u,v,i,j)=>{
  const {p,n,w,h}=rows[j]
  const along=norm(sub(rows[min(last,j+1)].p,rows[max(0,j-1)].p))
  const x=norm(cross(along,n)),out=norm(cross(x,along)),q=u*TAU,f=cos(q)
  return add(p,add(times(x,sin(q)*max(.0003,w)),times(out,f*max(.0003,f>0?h:h*.4))))
 },(u,v)=>{
  const q=u*TAU,ridge=max(0,cos(q))
  return shade(c,(.5+.5*smooth(0,.22,v)+.1*smooth(.4,.95,v))*(.72+.3*pow(ridge,.7)+.075*cos(5*q+2*v)*ridge+.05*sin(3*q-v*3)*ridge))
 },hair,{closed:true})
}
function lock(m,g,{from,to,lift=[.004,.012,.004],w=.034,h=.42,sway=0,turns=1,kick=0,tone=1,blunt=0}){
 const A=toward(...from),B=toward(...to),d0=max(0,from[1]-1),d1=max(0,to[1]-1)
 const arc=acos(clamp(A[0]*B[0]+A[1]*B[1]+A[2]*B[2],-1,1))*.17,drop=(d1-d0)*fall
 const share=arc/(arc+abs(drop)+.0001),steps=g.low?5:7
 const rows=Array.from({length:steps},(_,i)=>{
  const u=i/(steps-1),k=min(1,u/max(.001,share)),deep=share>.999?0:max(0,(u-share)/(1-share))
  const [l0,l1,l2]=lift,height=(1-u)**2*l0+2*u*(1-u)*(2*l1-.5*(l0+l2))+u*u*l2
  const {p,n}=g.on(slerp(A,B,k),d0+(d1-d0)*(share>.999?u:deep),height)
  const x=norm(cross(B[1]>.9?[0,0,1]:[0,1,0],n)),swing=sway*sin(u*PI*2*turns)+kick*u**3
  return [...add(p,times(x,swing)),...n]
 })
 const fine=spline(rows,g.low?1:2)
 ribbon(m,fine.map((r,i)=>{
  const u=i/(fine.length-1),body=.5+.5*sin(PI*min(.5,u*.9+.06)),tip=blunt?sqrt(max(0,1-max(0,(u-.8)/.2)**2)):1-max(0,(u-.42)/.58)**1.7
  const width=w*body*tip*(g.low?1.5:1)
  return {p:r.slice(0,3),n:norm(r.slice(3)),w:width,h:width*h}
 }),shade(g.c,tone),g.low)
}
// The hairline, from the forehead over the ear and down to the nape.
function brim(yaw){
 const q=abs(yaw)
 return mix(mix(mix(.755,.86,smooth(.55,1.02,q)),.965,smooth(1.02,1.3,q)),1.6,smooth(1.85,2.75,q))
}
const spread=(n,f)=>{for(let i=0;i<n;i++)f(n===1?.5:i/(n-1),i)}
const wobble=i=>sin(i*4.7)*.5+sin(i*2.13+1)*.5

function scalp(m,g,a,shorn){
 const {shape}=contour(a),width=shorn?.0075:.0065,grey=a.cut==='elder'
 surface(m,a.low?23:48,a.low?6:12,(u,t)=>{
  const yaw=u*TAU,q=yaw>PI?yaw-TAU:yaw,x=sin(yaw),front=cos(yaw)
  const at=brim(q),edge=(at<=1?level+(crown-level)*cos(at*PI/2):level-(at-1)*fall)+.0045*sin(9*yaw)+(grey?.06*smooth(.2,.9,front):0)
  const y=mix(edge,crown,sin(t*PI*.498))
  const [,r,d,z]=profile(shape,y),w=smooth(0,.12,t)*width*cos(t*PI*.5)+.0012
  return [x*(r+w),y+width*smooth(.28,.92,t),front*(d+w)+z]
 },(u,t)=>shade(g.c,(shorn?.74:.5)+.13*t+.07*cos(u*TAU*23-5*t)),hair,{closed:true})
 if(g.fine)return
 // Sideburns taper in front of the ear.
 for(const s of [-1,1])lock(m,g,{from:[s*1.17,.93],to:[s*1.24,1.42],lift:[.003,.006,.002],w:.019,tone:.9})
}
// Overlapping rows from the nape to the crown, like shingles.
function layers(m,g,{rows,start=1.12,lift=.009,w=.036,messy=0,back=.12}){
 for(const [k,[root,tip,count]] of rows.entries())spread(g.low?Math.ceil(count*.6):count,(u,i)=>{
  const yaw=mix(start,TAU-start,u),side=sign(PI-yaw),q=PI-abs(PI-yaw),j=i+k*5
  const end=min(tip,brim(q)+.02+.03*wobble(j))
  if(end<root+.12)return
  lock(m,g,{from:[yaw-side*back*(1-u*0),root],to:[yaw+side*back*(1-smooth(2.1,PI,q))+messy*.12*wobble(j),end+messy*.09*wobble(j+3)],
   lift:[.003,lift+k*.0022,.002+messy*.012*max(0,wobble(j))],w:w*(1+.12*wobble(j)),tone:.86+.05*k+.07*wobble(j)})
 })
}
// Strands drawn from the whole hairline to one tie.
// Loose strands in front of the ears soften a face with its hair tied back.
function framing(m,g,{side=[-1,1],low=1.62,w=.021}={}){
 if(!g.fine)return
 for(const s of side)for(let i=0;i<3;i++)lock(m,g,{from:[s*(.42+.17*i),.7+.03*i],to:[s*(1.1+.07*i),low-.24*i],lift:[.005,.021-.004*i,.013-.003*i],w:w*(1-.16*i),kick:-s*.009,sway:s*.005,tone:1.1-.08*i})
}
function gather(m,g,{tie,count=19,lift=.008,w=.034,from=PI,rope=false}){
 // Hair drawn back over the crown keeps some body.
 if(g.fine&&!rope)lift+=.009
 spread(g.low?Math.ceil(count*.6):count,(u,i)=>{
  const yaw=mix(-from,from,u)
  const root=brim(yaw)-.03
  lock(m,g,{from:[yaw,root],to:tie,lift:[.002,lift,.011],w:rope?w:w*(1+.14*wobble(i)),h:rope?.95:.36,tone:.93+.09*wobble(i),blunt:1})
 })
}
// Both sides of a parting, combed down to the ends of the hair.
function curtain(m,g,{part=0,ends,wave=0,lift=.012,count=9,w=.042,tuck=0}){
 for(const s of [-1,1])for(let layer=0;layer<2;layer++)spread(g.low?Math.ceil(count*.55):count,(u,i)=>{
  if(layer&&i===count-1)return
  const v=u+layer*.5/(count-1),yaw=s*mix(.98,2.98,v),j=i+layer*7+(s>0?3:0)
  const end=ends(abs(yaw))+.05*wobble(j)-layer*.16
  const root=[mix(part,PI*.99*s,pow(v,.8)),mix(.62,.2,smooth(0,.55,v))]
  // Tucked hair passes behind the ear instead of over the cheek.
  const to=abs(yaw)<1.5?s*mix(abs(yaw),1.62,tuck):yaw
  lock(m,g,{from:root,to:[to,end],lift:[.003,lift+layer*.006,.004+.012*wave],w:w*(1-.12*layer),sway:wave*.016*(i%2?1:-1),turns:1+wave*.4,kick:.01*wobble(j),tone:.86+.13*layer+.07*wobble(j)})
 })
}
// The long part of a style moves with the hair joint.
const tail=(m,draw)=>m.part(19,draw)

// Hair combed from the forehead towards the back or to one side.
function quiff(m,g,{count=9,side=0,rise=.03,reach=.62,w=.036,width=.72}){
 for(let layer=0;layer<2;layer++)spread(g.low?Math.ceil(count*.6):count-layer,(u,i)=>{
  const x=mix(-width,width,u+layer*.5/count),root=brim(x)-.02-layer*.17
  lock(m,g,{from:[x,root],to:[PI-x*1.1+side,reach-layer*.08+.05*wobble(i)],lift:[.004,rise*(1-.55*abs(x/width)**2)-layer*.002,.005],
   w:w*(1+.1*wobble(i+layer*3)),h:.5,tone:1+.08*wobble(i)+layer*.06})
 })
}
// A fringe crosses the forehead from its parting.
function fringe(m,g,{part=.3,side=-1,count=5,low=.95,rise=.013,w=.03}){
 spread(count,(u,i)=>lock(m,g,{from:[part*(1-.5*u),.5-.13*u],to:[part+side*mix(.42,1.28,u),low+.05*wobble(i)-.03*u],
  lift:[.004,rise+.006*u,.007],w:w*(1-.1*u),kick:side*.006,tone:1.06+.06*wobble(i)}))
}
function sweep(m,g,{part=.42,rise=.018,light=.009,low=.98,count=8,w=.04,messy=0}){
 // The heavy side covers the crown, the light side lies flat.
 for(const [s,n,l] of [[1,count-1,light],[-1,count,rise]])for(let layer=0;layer<2;layer++)spread(g.low?Math.ceil(n*.6):n,(u,i)=>{
  const j=i+layer*4,v=min(1,u+layer*.06)
  lock(m,g,{from:[mix(part,PI*s*.97,pow(v,1.1)),mix(.66,.18,smooth(0,.7,v))],to:[s*mix(.86,2.75,v)+messy*.1*wobble(j),low-layer*.17+messy*.07*wobble(j+2)],
   lift:[.004,l+layer*.004,.004+messy*.014*max(0,wobble(j))],w:w*(1+.1*wobble(j)),tone:.92+.08*layer+.08*wobble(j)})
 })
}

function curls(m,g,{size=.03,rows=[[.12,5],[.32,9],[.53,13],[.74,16],[.95,17],[1.18,13],[1.4,9]],lift=.012}){
 for(const [k,[t,n]] of rows.entries())spread(g.low?Math.ceil(n*.55):n,(u,i)=>{
  const yaw=(u+k*.37/n)*TAU*(n-1)/n,q=yaw>PI?yaw-TAU:yaw
  if(t>brim(q)+.02)return
  const s=i%2?1:-1,{p,n:out}=g.on(toward(q,t),max(0,t-1),lift*.5)
  const x=norm(cross([0,1,.001],out)),y=cross(out,x),r=size*(1+.18*wobble(i+k))
  // A loose whorl that lies on the head and lifts at its heart.
  const path=Array.from({length:g.low?5:9},(_,j,l=g.low?4:8)=>{
   const v=j/l,q=s*(v*TAU*1.15+i),d=r*(1-.68*v)
   return [...add(p,add(times(x,cos(q)*d),add(times(y,sin(q)*d),times(out,lift*(.2+.9*v))))),r*.46*sin(PI*min(1,.24+v*.78)),r*.34*sin(PI*min(1,.24+v*.78))]
  })
  tress(m,path,shade(g.c,.94+.09*wobble(i+k*3)),out,true)
 })
}
function ponytail(m,g,a,{at:[x,y,z],length=.5,w=.05,out=.12}){
 m.at(chain(T(x,y,z),X(1.2)),()=>ring(m,[[-.022,.05,.05],[0,.054,.054],[.024,.049,.049]],gold))
 for(let j=0;j<(a.low?4:7);j++){
  const q=j*TAU/7,s=sin(q),k=.5+.5*cos(q),l=length*(1-.16*k+.07*wobble(j))
  tress(m,[[x,y,z-.005,.026],[x+s*.022,y+.03-.02*k,z-out*.55-.02*k,w*.72],[x+s*.045,y-l*.22,z-out-.025*k,w*.86],
   [x+s*.046,y-l*.6,z-out*.92-.018*k,w*.72],[x+s*.03+.012*wobble(j),y-l*.86,z-out*1.02,w*.42],[x+s*.02,y-l,z-out*1.15,.001]],shade(g.c,.92+.13*k),[s*.5,0,-1],a.low)
 }
}
const petals=(m,x,y,z,c,low)=>{
 for(let j=0;j<5;j++){
  const u=j*TAU/5,h=.022*sin(u),v=.022*cos(u)
  tress(m,[[x,y,z,.004],[x+h,y+v,z+.01,.012],[x+h*1.21,y+v*1.24,z+.013,.001]],c,[0,0,1],low)
 }
}
const straight=(front,back)=>q=>mix(front,back,smooth(1.2,2.3,q))

const styles={
 crest(m,g){
  layers(m,g,{rows:[[1.02,1.7,11],[.72,1.36,13],[.5,1.02,13]],lift:.007,w:.032})
  quiff(m,g,{count:9,side:.22,rise:.034,reach:.66})
 },
 short(m,g){
  layers(m,g,{rows:[[1.02,1.7,11],[.74,1.36,13],[.52,1.04,11]],lift:.007,w:.032})
  sweep(m,g,{part:.46,rise:.017,low:.92,count:8})
  fringe(m,g,{part:.44,count:4,low:.84,rise:.022,w:.032})
 },
 swept(m,g){
  layers(m,g,{rows:[[1.05,1.95,11],[.78,1.6,13]],lift:.011,w:.036,back:.3,messy:.5})
  quiff(m,g,{count:11,rise:.02,reach:1.02,w:.038,width:1.02})
 },
 windswept(m,g){
  layers(m,g,{rows:[[1.05,1.8,11],[.75,1.5,13],[.55,1.16,11]],lift:.011,w:.036,messy:1.2,back:.26})
  sweep(m,g,{part:.38,rise:.027,light:.013,low:1.04,count:9,messy:1})
  fringe(m,g,{part:.34,count:4,low:.98,rise:.026,w:.03})
 },
 elder(m,g){
  layers(m,g,{rows:[[1.04,1.75,11],[.86,1.45,13],[.74,1.16,13]],lift:.011,w:.034,back:.3,messy:.6,start:1.02})
 },
 brush(m,g){
  layers(m,g,{rows:[[1.02,1.65,13],[.8,1.32,15],[.62,1.05,15]],lift:.005,w:.026})
  for(let k=0;k<5;k++)spread(g.low?5:9,(u,i)=>{
   const x=mix(-1,1,u),t=.72-k*.15,{p,n}=g.on(toward(x*(.75+k*.42),max(.05,t)),0,.002)
   const tip=add(p,add(times(n,.034+.006*wobble(i+k*3)),[0,.006,-.012]))
   tress(m,[[...p,.017,.014],[...mix3(p,tip,.55),.018,.014],[...tip,.001]],shade(g.c,.98+.1*wobble(i+k*2)),[0,.3,1],true)
  })
 },
 ridge(m,g){
  spread(g.low?6:11,(u,i)=>{
   const t=mix(.74,1.35,u),front=t<.75,yaw=u<.42?0:PI,at=u<.42?mix(.74,.02,u/.42):mix(.02,1.36,(u-.42)/.58)
   const {p,n}=g.on(toward(yaw,at),max(0,at-1),.001),rise=.075*sin(PI*mix(.24,.9,u))
   for(const s of [-1,0,1]){
    const tip=add(p,add(times(n,rise*(s?0.82:1)),[s*.014,.008,-.04-.018*u]))
    tress(m,[[p[0]+s*.017,p[1],p[2],.024,.019],[...mix3([p[0]+s*.017,p[1],p[2]],tip,.5),.026,.018],[...tip,.001]],shade(g.c,1+.1*wobble(i*3+s)+(s?-.08:.05)),[s*.7,.2,1],g.low)
   }
  })
 },
 curly(m,g){curls(m,g,{size:.034,lift:.02})},
 bob(m,g){
  curtain(m,g,{part:.3,ends:straight(1.78,1.98),lift:.015,count:9,w:.044})
  fringe(m,g,{part:.3,count:4,low:.94,rise:.018,w:.03})
 },
 silk(m,g){
  curtain(m,g,{part:0,ends:straight(1.98,1.62),lift:.017,count:10,w:.04,tuck:.3})
  tail(m,()=>curtain(m,g,{part:0,ends:straight(2.3,2.9),lift:.021,count:10,w:.046,tuck:.45,wave:.35}))
  for(const s of [-1,1])for(let i=0;i<3;i++)lock(m,g,{from:[s*(.04+.05*i),.62-.1*i],to:[s*(1.02+.13*i),2.5-.22*i],lift:[.004,.022+.003*i,.017],w:.026-.002*i,kick:-s*.014,sway:.006*s,tone:1.12-.07*i})
 },
 cascade(m,g){
  curtain(m,g,{part:.24,ends:straight(1.7,1.6),lift:.015,count:9,w:.044,wave:.6})
  tail(m,()=>curtain(m,g,{part:.24,ends:straight(2.7,3.0),lift:.019,count:9,w:.05,wave:1.3}))
  fringe(m,g,{part:.24,count:3,low:1.02,rise:.02,w:.028})
 },
 mane(m,g){
  layers(m,g,{rows:[[1.0,1.9,13],[.72,1.55,13]],lift:.014,w:.04,messy:1.1,back:.22})
  quiff(m,g,{count:11,rise:.026,reach:1.12,w:.04,width:1.1})
  tail(m,()=>layers(m,g,{rows:[[1.05,2.62,13],[.9,2.35,11]],lift:.02,w:.044,messy:1.3,start:1.75}))
 },
 crestfall(m,g){
  layers(m,g,{rows:[[1.02,1.66,11],[.78,1.32,13]],lift:.005,w:.03})
  spread(g.low?5:9,(u,i)=>lock(m,g,{from:[mix(.6,PI,u),mix(.74,.5,u)],to:[-mix(.72,2.4,u),mix(1.24,1.42,u)+.05*wobble(i)],lift:[.006,.03,.014],w:.042,kick:-.014,tone:1+.1*wobble(i)}))
 },
 rook(m,g,a){
  layers(m,g,{rows:[[1.02,1.72,11],[.78,1.36,13]],lift:.006,w:.03})
  spread(g.low?5:9,(u,i)=>lock(m,g,{from:[-mix(.6,PI,u),mix(.74,.5,u)],to:[mix(.76,2.4,u),mix(1.3,1.5,u)+.05*wobble(i)],lift:[.006,.028,.012],w:.04,kick:.016,tone:1+.1*wobble(i)}))
  for(let j=0;j<3;j++)lock(m,g,{from:[-1.02-j*.16,.72],to:[-2.5,1.2+j*.08],lift:[.003,.011,.008],w:.013,h:1,sway:.003,turns:4,tone:.8})
 },
 pony(m,g,a){
  gather(m,g,{tie:[PI,.62],lift:.009})
  framing(m,g,{low:1.5})
  fringe(m,g,{part:.2,count:2,low:.98,rise:.016,w:.022})
  tail(m,()=>ponytail(m,g,a,{at:[0,.372,-.182],length:.47}))
 },
 braid(m,g,a){
  gather(m,g,{tie:[PI,1.02],lift:.009})
  framing(m,g,{low:1.7})
  crownBraid(m,g.c,g.low)
  tail(m,()=>{bun(m,0,.286,-.196,.052,shade(g.c,.8),g.low);plait(m,a,[0,.276,-.214],g.c,7,.94,1,true)})
 },
 bun(m,g,a){
  gather(m,g,{tie:[PI,.56],lift:.011})
  framing(m,g,{low:1.66,w:.024})
  bun(m,0,.415,-.176,.078,g.c,g.low)
  m.at(chain(T(0,.392,-.15),X(-.95)),()=>ring(m,[[-.016,.058,.058],[.002,.064,.062],[.018,.058,.057]],'39777a',-11))
  for(const s of [-1,1])lock(m,g,{from:[s*.8,.8],to:[s*1.1,1.66],lift:[.003,.008,.008],w:.011,sway:.006,tone:1.08})
 },
 buns(m,g){
  for(const s of [-1,1]){
   spread(g.low?7:12,(u,i)=>{
    const yaw=s*mix(.06,PI*.98,u)
    lock(m,g,{from:[yaw,brim(yaw)-.03],to:[s*1.75,.5],lift:[.002,.009,.012],w:.033,tone:.93+.09*wobble(i),blunt:1})
   })
   bun(m,s*.137,.421,-.034,.066,shade(g.c,1.02),g.low)
  }
  fringe(m,g,{part:.1,count:2,low:.94,rise:.014,w:.02})
 },
 trails(m,g,a){
  gather(m,g,{tie:[PI,1.06],lift:.009})
  framing(m,g,{low:1.58})
  for(const s of [-1,1])tail(m,()=>plait(m,a,[s*.095,.262,-.178],g.c,6,.82,s,true))
  fringe(m,g,{part:.25,count:3,low:.94,rise:.016,w:.024})
 },
 siren(m,g){
  gather(m,g,{tie:[PI,.92],lift:.011})
  framing(m,g,{low:1.74})
  for(let i=0;i<(g.low?3:5);i++)tress(m,Array.from({length:12},(_,j)=>{
   const u=j/11,t=u*TAU*1.15-.6,r=.085-.062*u
   return [.012+cos(t)*r,.31+sin(t)*r,-.188-.011*i+.012*u,j===11?.002:.025]
  }),shade(g.c,.94+.04*i),[0,0,-1],g.low)
  fringe(m,g,{part:.36,count:4,low:.94,rise:.021,w:.03})
 },
 coils(m,g,a){
  // Tight ropes start at the hairline, meet behind and hang over the nape.
  gather(m,g,{tie:[PI,.72],count:17,w:.016,lift:.011,rope:true})
  bun(m,0,.375,-.178,.056,shade(g.c,.95),g.low)
  m.at(chain(T(0,.37,-.165),X(-1.2)),()=>ring(m,[[-.014,.052,.052],[.002,.057,.056],[.016,.052,.051]],gold))
  for(let i=0;i<(g.low?4:7);i++){
   const s=(i-3)/3,x=s*.082
   tress(m,[[x*.4,.365,-.19,.013],[x,.32,-.222,.016],[x*1.25,.19,-.206,.0165],[x*1.4,.05+.02*abs(s),-.19,.015],[x*1.4,-.03+.05*abs(s),-.196,.009],[x*1.4,-.05+.05*abs(s),-.198,.001]],shade(g.c,.94+.1*wobble(i)),[0,0,-1],g.low)
  }
  for(const s of [-1,1])plait(m,a,[s*.158,.262,.066],g.c,a.job==='herbalist'?4:5,.6,s)
 },
 wreath(m,g){
  curtain(m,g,{part:0,ends:straight(1.95,2.15),lift:.012,count:9,w:.042,wave:.5})
  for(let i=-3;i<=3;i++){
   const {p}=g.on(toward(i*.43,.62),0,.017)
   petals(m,...p,i%2?'f5ab82':'f45264',g.low)
  }
  band(m,Array.from({length:19},(_,i)=>g.on(toward((i/18-.5)*PI*1.5,.64),0,.012).p),.006,'49663a',-11,5)
 }
}
const mix3=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
const long={silk:2.7,cascade:2.8,mane:2.4,bob:1.9,wreath:2.05,swept:1.8}

// Under a hood the hair is drawn back flat from the brow.
function combed(m,g){
 spread(g.low?9:17,(u,i)=>{const x=mix(-1.05,1.05,u);lock(m,g,{from:[x,brim(x)-.012],to:[PI-x*1.4,.62+.06*wobble(i)],lift:[.002,.009,.003],w:.027,h:.34,tone:1+.08*wobble(i),blunt:1})})
}
export function haircut(m,a){
 const {cut,hood,job,low}=a
 if(cut==='bare')return
 const g={on:skull(a),c:a.hair,low,fine:a.fine}
 const tucked=a.turban||a.crown||a.set||hood||pressed(a)||job==='courier'||a.gear.head==='visor'||a.gear.head==='regent'
 scalp(m,g,a,cut==='cropped'||cut==='ridge')
 if(cut==='cropped')return
 if(tucked){
  // Only what shows below a brim: the nape, the temples and long ends.
  if(cut==='ridge')return
  layers(m,g,{rows:[[1.02,1.62,11]],lift:.006,w:.03})
  if(!a.folk&&!a.foe)combed(m,g)
  if(a.fine)for(const s of [-1,1])for(let i=0;i<3;i++)lock(m,g,{from:[s*(.62+.17*i),.84],to:[s*(1.1+.07*i),1.72-.2*i],lift:[.004,.015-.003*i,.012-.003*i],w:.021*(1-.14*i),kick:-s*.008,sway:s*.005,tone:1.1-.08*i})
  const end=long[cut]
  if(end)tail(m,()=>layers(m,g,{rows:[[1.1,end,11]],lift:.01,w:.04,messy:cut==='silk'?.2:.7,start:1.75}))
  if(end>2)for(const s of [-1,1])lock(m,g,{from:[s*1.02,.92],to:[s*1.12,end-.3],lift:[.003,.008,.01],w:.021,tone:1.05})
  if(cut==='braid'||cut==='trails')tail(m,()=>cut==='braid'?plait(m,a,[0,.18,-.19],g.c,6,.9,1,true):[-1,1].forEach(s=>plait(m,a,[s*.095,.2,-.17],g.c,5,.8,s,true)))
  if(cut==='coils')for(const s of [-1,1])plait(m,a,[s*.158,.24,.066],g.c,5,.6,s)
  return
 }
 styles[cut](m,g,a)
 // A herbalist ties a cloth around the brow.
 if(cut==='coils'&&job==='herbalist'&&!a.folk){
  const wrap=[.012,.018].map(lift=>Array.from({length:25},(_,i)=>g.on(toward(i/24*TAU,.72),0,lift).p))
  surface(m,24,3,(u,v)=>{const {p}=g.on(toward(u*TAU,mix(.62,.78,v)),0,.013+.006*sin(PI*v));return p},'687866',-11,{closed:true,flip:1})
  band(m,wrap[1].slice(0,7).concat(wrap[1].slice(-6)).slice(0,7),.006,'b89b43',metal)
 }
}
