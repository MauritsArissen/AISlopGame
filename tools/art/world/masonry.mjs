// The builder's kit. Everything a mason, carpenter or roofer would set by
// hand is a separate piece here: each stone, plank, shingle and bundle of
// straw has its own size, lean and stain, with the shade under it painted in.
import {dye} from '../render/mesh.mjs'
import {T,X,Y,chain,TAU,PI,add,sub,times,cross,norm} from '../render/math.mjs'
const {sin,cos,abs,min,max,round,floor,ceil,hypot}=Math
const sides=[-1,1]

// Repeatable irregularity. The same house always has the same crooked beam.
export function chance(a,b=0,c=0){
 const s=sin(a*12.9898+b*78.233+c*37.719)*43758.5453
 return s-floor(s)
}
const mix=(a,b,t)=>a+(b-a)*t

// Whole blocks and whole slates inside the painted tiles. A piece of stone
// takes one block's brushwork, so no printed joint crosses its face.
const blocks=[[.33,.44,.78,.625],[.15,.19,.52,.385],[.09,.695,.51,.87]]
const slates=[[.16,.375,.52,.6],[.35,.145,.73,.365],[.35,.61,.74,.835]]
const planks=[[.245,.41],[.45,.605],[.645,.81]]

function quad(m,p,n,uv,c,tex){
 const ids=p.map((v,i)=>m.vertex(v,n,uv[i],c[i]??c[0],tex))
 m.tri(ids[0],ids[1],ids[2]);m.tri(ids[0],ids[2],ids[3])
}
const flat=(a,b,c)=>norm(cross(sub(b,a),sub(c,a)))

// An adzed timber along a path. Sections swell and wander a little, sharp
// corners are worn pale and the ends soak up damp.
export function hewn(m,path,w,d,c,{tex=6,worn=1.34,facing,ends=true,taper=1,seed=0,fit=false}={}){
 const pts=[],s0=path[0][0]*3.1+path[0][1]*7.7+path[0][2]*5.3+seed
 for(let i=0;i<path.length-1;i++){
  const a=path[i],b=path[i+1],l=hypot(...sub(b,a)),n=path.length>3?1:max(1,min(4,round(l/1.25)))
  for(let j=0;j<n;j++)pts.push(a.map((v,k)=>mix(v,b[k],j/n)))
 }
 pts.push(path.at(-1).slice())
 const last=pts.length-1,plank=planks[floor(chance(s0)*3)]
 let run=chance(s0,2)
 const rings=pts.map((p,j)=>{
  const axis=norm(sub(pts[min(j+1,last)],pts[max(0,j-1)]))
  const guide=facing||(abs(axis[2])>.8?[0,1,0]:[0,0,1])
  const side=norm(cross(axis,guide)),out=cross(side,axis)
  const swell=(j===0||j===last?1.035:.955+.06*chance(s0,j,1))*mix(1,taper,j/last)
  const a=w*.5*swell,b=d*.5*(swell*.4+.6),e=min(a,b)*(.27+.1*chance(s0,j,2))
  const wander=j===0||j===last?0:(chance(s0,j,3)-.5)*.1*min(w,d)
  const at=(x,z)=>add(add(p,times(side,x+wander)),times(out,z))
  if(j)run+=hypot(...sub(p,pts[j-1]))/1.86
  return {v:run,axis,ring:[[a-e,b],[a,b-e],[a,e-b],[a-e,-b],[e-a,-b],[-a,e-b],[-a,b-e],[e-a,b]].map(([x,z])=>at(x,z))}
 })
 for(let j=0;j<last;j++)for(let i=0;i<8;i++){
  const k=(i+1)%8,p=[rings[j].ring[i],rings[j].ring[k],rings[j+1].ring[k],rings[j+1].ring[i]]
  const edge=i%2===0,tone=edge?worn-.13*chance(s0,i,j):.93+.12*chance(s0,i,j+5)
  const end=q=>q===0||q===last?.76:1
  const u=edge?[plank[0]+.01,plank[0]+.035]:[plank[0],plank[1]]
  // Cut stone has no grain to follow: it lies on its side in the paint.
  const l=hypot(...sub(p[1],p[0]))*.3,at=.33+.2*chance(s0,j,i)
  quad(m,p,flat(...p),fit?[[rings[j].v*.56,at],[rings[j].v*.56,at+l],[rings[j+1].v*.56,at+l],[rings[j+1].v*.56,at]]:[[u[0],rings[j].v],[u[1],rings[j].v],[u[1],rings[j+1].v],[u[0],rings[j+1].v]],
   [dye(c,tone*end(j)),dye(c,tone*end(j)),dye(c,tone*end(j+1)),dye(c,tone*end(j+1))],tex)
 }
 if(ends)for(const j of [0,last]){
  const n=times(rings[j].axis,j?1:-1)
  const ids=rings[j].ring.map(([x,y,z],i)=>m.vertex([x,y,z],n,[plank[0]+.08*(1+sin(i*TAU/8)),.3+.08*cos(i*TAU/8)],dye(c,1.17),tex))
  for(let i=2;i<8;i++)j?m.tri(ids[0],ids[i],ids[i-1]):m.tri(ids[0],ids[i-1],ids[i])
 }
}
// A brace with a natural bow, as cut from a bent limb.
export function brace(m,a,b,w,d,c,bow=.12,o){
 const mid=times(add(a,b),.5),axis=norm(sub(b,a)),side=norm(cross(axis,[0,0,1])),l=hypot(...sub(b,a))
 const p=k=>add(add(times(a,1-k),times(b,k)),times(side,sin(PI*k)*bow*l))
 hewn(m,[a,p(.27),add(mid,times(side,bow*l)),p(.73),b],w,d,c,o)
}

// One dressed stone standing proud of the plane z, rounded off by weather.
export function stone(m,x0,x1,y0,y1,z,proud,c,seed=0,tex=4,fit=false){
 const r=k=>chance(x0*3.7+seed,y0*5.1,k)-.5
 const w=x1-x0,h=y1-y0,b=min(.075,h*.2,w*.2),f=z+proud*(1+.34*r(1)),j=min(w,h)*.075
 const base=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(([x,y])=>[x,y,z-.03])
 const face=[[x0+b,y0+b],[x1-b,y0+b],[x1-b,y1-b],[x0+b,y1-b]].map(([x,y],i)=>[x+r(2+i)*j,y+r(6+i)*j,f+r(10+i)*proud*.26])
 const tone=.87+.29*chance(x0*9.1+seed,y0*2.3)
 let [u0,v0,u1,v1]=blocks[floor(chance(y0*7+seed,x0*3)*3)]
 // A tall or a long stone takes only as much of the painted block as its own
 // shape allows, or the brushwork stretches into a grain like wood.
 if(fit){
  const du=u1-u0,dv=v1-v0,k=w/h/(du/dv)
  if(k<1){u0+=du*(1-k)*chance(x0,seed,3);u1=u0+du*k}else{v0+=dv*(1-1/k)*chance(y0,seed,4);v1=v0+dv/k}
 }
 const turn=chance(x0,y1,seed)>.5,ua=turn?u1:u0,ub=turn?u0:u1
 const n=norm([r(20)*.22,.1+r(21)*.2,1])
 const col=dye(c,tone)
 quad(m,face,n,[[ua,v1],[ub,v1],[ub,v0],[ua,v0]],[dye(col,.86),dye(col,.86),dye(col,1.09),dye(col,1.09)],tex)
 const lip=[.62,.86,1.25,.95]
 for(let i=0;i<4;i++){
  const k=(i+1)%4,p=[base[i],base[k],face[k],face[i]]
  quad(m,p,flat(...p),[[ua,v1],[ub,v1],[ub,v1-.05],[ua,v1-.05]],[dye(col,lip[i]*.78),dye(col,lip[i]*.78),dye(col,lip[i]),dye(col,lip[i])],tex)
 }
}
// Coursed rubble between x0 and x1. Dark mortar lies behind the joints.
export function masonry(m,x0,x1,y0,y1,z,proud,c,{high=.36,wide=.66,seed=0,back=true,keep=1}={}){
 if(x1-x0<.05||y1-y0<.05)return
 const rows=max(1,round((y1-y0)/high)),gap=.016
 if(back)m.face([x0,y0,z+proud*.3],[x1,y0,z+proud*.3],[x1,y1,z+proud*.3],[x0,y1,z+proud*.3],dye(c,.36),-17)
 let y=y0
 for(let j=0;j<rows;j++){
  const top=j===rows-1?y1:y0+(j+1+(chance(j,seed,4)-.5)*.3)*(y1-y0)/rows
  let x=x0
  for(let i=0;x<x1-.01;i++){
   let to=x+wide*(.62+.86*chance(i*1.7+seed,j*3.1,x0))
   if(x1-to<wide*.42)to=x1
   if(keep===1||chance(i,j,seed+7)<keep)stone(m,x+gap,to-gap,y+gap,top-gap,z,proud,c,seed+j)
   x=to
  }
  y=top
 }
}
// Long and short corner stones up one end of a wall. `s` is the side.
export function quoins(m,x,y0,y1,z,s,proud,c,{high=.46,long=.78,short=.47,seed=0}={}){
 const n=max(1,round((y1-y0)/high)),h=(y1-y0)/n
 for(let i=0;i<n;i++){
  const w=(i%2?long:short)*(.93+.14*chance(i,seed))
  const a=x+s*proud*.93,b=x-s*w
  stone(m,min(a,b),max(a,b),y0+i*h+.014,y0+(i+1)*h-.014,z,proud*(.93+.2*chance(i,seed,2)),c,seed+i*3)
 }
}
// Stones wrapped around a drum. `radius` gives the wall at each height.
export function drum(m,radius,y0,y1,c,{high=.52,wide=1.02,proud=.1,keep=1,seed=0,twist=0}={}){
 const rows=max(1,round((y1-y0)/high)),h=(y1-y0)/rows
 for(let j=0;j<rows;j++){
  const y=y0+j*h,r=radius(y+h*.5),n=max(5,round(TAU*r/wide)),lean=Math.atan2(radius(y)-radius(y+h),h)
  for(let i=0;i<n;i++){
   if(keep<1&&chance(i,j,seed+3)>=keep)continue
   const a=(i+(j%2)*.5+(chance(i,j,seed)-.5)*.13)*TAU/n+twist,w=r*2*Math.tan(PI/n)*(.95-.05*chance(i,j,1))
   m.at(chain(Y(a),T(0,y,radius(y)),X(-lean)),()=>stone(m,-w/2,w/2,.012,h-.012,-.015,proud,c,seed+i*2.7+j))
  }
 }
}

// Arc length of a roof at mid-span, so courses keep an even exposure over a
// curve. `surf(t,u)` runs ridge to eave in t and end to end in u.
function measure(surf,from,to,u=0){
 const n=48,at=[0]
 let p=surf(from,u)
 for(let i=1;i<=n;i++){
  const q=surf(mix(from,to,i/n),u)
  at.push(at[i-1]+hypot(...sub(q,p)));p=q
 }
 return {length:at[n],t(l){
  if(l<=0)return from
  if(l>=at[n])return to
  let i=1;while(at[i]<l)i++
  return mix(from,to,(i-1+(l-at[i-1])/(at[i]-at[i-1]))/n)
 }}
}
function skin(surf,from,to,wrap=false){
 const e=.004,edge=wrap?9:1
 return (t,u,h=0)=>{
  const p=surf(t,u)
  const a=sub(surf(min(to,t+e),u),surf(max(from,t-e),u)),b=sub(surf(t,min(edge,u+e*2)),surf(t,max(-edge,u-e*2)))
  let n=norm(cross(a,b))
  if(n[1]<0)n=times(n,-1)
  return {p:h?add(p,times(n,h)):p,n}
 }
}
// Individually hung shingles. Every course is thick at its lip and tucks
// under the one above it, where it stays dark.
export function shingles(m,surf,c,{wide=.94,high=.68,lift=.1,tex=8,from=0,to=1,cut=.2,tip=.19,wrap=false,seed=0,lost=.012,over=.05}={}){
 const run=measure(surf,from,to),at=skin(surf,from,to,wrap)
 const rows=max(1,round(run.length/high)),step=run.length/rows
 for(let r=0;r<rows;r++){
  const low=run.length-r*step,t1=run.t(low),t0=run.t(max(0,low-step*1.24)),tm=run.t(low-step*cut*.62)
  const across=wrap?0:hypot(...sub(surf((t0+t1)/2,1),surf((t0+t1)/2,-1)))
  const span=wrap?TAU*hypot(surf(t1,0)[0]-surf(t1,1)[0],surf(t1,0)[2]-surf(t1,1)[2])*.5:across
  const n=max(wrap?6:1,round(span/wide)),shift=r%2?.5:0
  for(let i=wrap?0:-1;i<n+(wrap?0:1);i++){
   const wob=(chance(i,r,seed)-.5)*.16
   let a=(i+shift+(i<=0&&!wrap?0:wob))/n*2-1,b=(i+1+shift+(chance(i+1,r,seed)-.5)*.16)/n*2-1
   if(!wrap){a=max(-1,a);b=min(1,b);if(b-a<.16/n)continue}
   if(lost&&chance(i,r,seed+9)<lost&&r)continue
   const gap=.02*(b-a),l=lift*(.82+.42*chance(i,r,seed+1)),drop=over*(chance(i,r,seed+2)-.35)*step/run.length
   const ta=min(to+.02,t1+drop),k=tip*(b-a)
   const tone=(.83+.3*chance(i,r,seed+4))*(chance(i,r,seed+5)>.93?.7:1)
   const warm=[1+.09*(chance(i,r,seed+6)-.5),1,1-.1*(chance(i,r,seed+6)-.5)]
   const col=dye(c,tone).map((v,j)=>v*warm[j])
   const [u0,v0,u1,v1]=slates[floor(chance(i,r,seed+8)*3)],turn=chance(r,i,seed)>.5
   const U=x=>turn?mix(u1,u0,x):mix(u0,u1,x)
   const top=[at(t0,a+gap,.012),at(t0,b-gap,.012)]
   const rim=[at(tm,b-gap,l*.88),at(ta,b-gap-k,l),at(ta,a+gap+k,l),at(tm,a+gap,l*.88)]
   const all=[...top,...rim],xs=[0,1,1,1-tip,tip,0],ys=[0,0,1-cut*.5,1,1,1-cut*.5],shade=[.5,.5,1,1.16,1.16,1]
   const ids=all.map((q,j)=>m.vertex(q.p,q.n,[U(xs[j]),mix(v0,v1,ys[j])],dye(col,shade[j]),tex))
   // Seen from outside the roof, the head runs left to right or back again.
   const up=flat(all[0].p,all[1].p,all[3].p),flip=up[0]*all[0].n[0]+up[1]*all[0].n[1]+up[2]*all[0].n[2]<0
   const tri=(x,y,z)=>flip?m.tri(x,z,y):m.tri(x,y,z)
   tri(ids[0],ids[1],ids[2]);tri(ids[0],ids[2],ids[5]);tri(ids[5],ids[2],ids[3]);tri(ids[5],ids[3],ids[4])
   for(let j=0;j<3;j++){
    const p=rim[j],q=rim[j+1],pl=add(p.p,times(p.n,-l*1.05)),ql=add(q.p,times(q.n,-l*1.05))
    const f=flip?[p.p,q.p,ql,pl]:[q.p,p.p,pl,ql]
    quad(m,f,flat(...f),[[U(.2),v1-.02],[U(.8),v1-.02],[U(.8),v1],[U(.2),v1]],[dye(col,.86),dye(col,.86),dye(col,.4),dye(col,.4)],tex)
   }
  }
 }
}
// Overlapping coats of straw with a trimmed, slightly uneven hem.
export function thatch(m,surf,c,{coats=4,thick=.32,from=0,to=1,seed=0,wide=.3}={}){
 const run=measure(surf,from,to),at=skin(surf,from,to),step=run.length/coats
 for(let r=0;r<coats;r++){
  const low=run.length-r*step,high_=max(0,low-step*1.2)
  const n=max(4,round(hypot(...sub(surf(1,1),surf(1,-1)))/wide))
  const lines=[]
  for(let i=0;i<=n;i++){
   const u=i/n*2-1,hem=(chance(i,r,seed)-.5)*.36+.09*sin(i*.7+r),fat=thick*(r===0?1.2:.8)*(.86+.28*chance(i,r,seed+1))
   const tone=.76+.46*chance(i,r,seed+2),rows=[[high_,.02,.55],[mix(high_,low,.42),fat*.62,.95],[low-.13+hem,fat,1.13],[low+.02+hem,fat*.62,.94],[low-.03+hem,-.02,.4]]
   lines.push(rows.map(([l,h,s],j)=>{
    const t=run.t(l),q=at(t,u,h),over=max(0,l-run.length)
    const tail=over?norm(sub(surf(1,u),surf(.97,u))):[0,0,0]
    return {p:add(q.p,times(tail,over)),n:j>2?norm(add(q.n,[0,-1.2*(j-2),0])):q.n,c:dye(c,tone*s),v:l}
   }))
  }
  for(let i=0;i<n;i++)for(let j=0;j<4;j++){
   const quad_=[lines[i][j],lines[i+1][j],lines[i+1][j+1],lines[i][j+1]],xs=[i,i+1,i+1,i]
   const up=flat(quad_[0].p,quad_[1].p,quad_[2].p),mean=quad_[0].n
   const flip=up[0]*mean[0]+up[1]*mean[1]+up[2]*mean[2]<0
   const ids=quad_.map((q,k)=>m.vertex(q.p,q.n,[xs[k]*wide*2.6,q.v*1.1+r*3.1],q.c,-14))
   if(flip){m.tri(ids[0],ids[2],ids[1]);m.tri(ids[0],ids[3],ids[2])}else{m.tri(ids[0],ids[1],ids[2]);m.tri(ids[0],ids[2],ids[3])}
  }
 }
}
// Snow settled over part of a roof, melted back to an uneven edge.
export function snow(m,surf,{from=0,to=.4,deep=.2,seed=0,c='e9f1fb',both=false}={}){
 const at=skin(surf,0,1),n=max(6,round(hypot(...sub(surf(1,1),surf(1,-1)))/.62)),rows=5,lines=[]
 for(let i=0;i<=n;i++){
  const u=i/n*2-1,edge=(chance(floor(i/2),seed)-.5)*.17+.05*sin(i*1.27+seed)
  const a=both?from+edge*.8:from,b=min(1.015,to+edge)
  lines.push(Array.from({length:rows+1},(_,j)=>{
   const k=j/rows,t=mix(a,b,k),h=deep*(j===rows?-.05:both&&j===0?-.05:(.72+.36*sin(PI*min(1,k*1.1)))*(.86+.3*chance(i,j,seed+1)))
   const q=at(min(1,t),u,h)
   return {...q,p:t>1?add(q.p,[0,-.02,0]):q.p,s:j===rows?.72:j===rows-1?.93:1}
  }))
 }
 for(let i=0;i<n;i++)for(let j=0;j<rows;j++){
  const q=[lines[i][j],lines[i+1][j],lines[i+1][j+1],lines[i][j+1]],up=flat(q[0].p,q[1].p,q[2].p)
  const flip=up[0]*q[0].n[0]+up[1]*q[0].n[1]+up[2]*q[0].n[2]<0
  const ids=q.map(v=>m.vertex(v.p,norm(add(v.n,times(up,flip?-.6:.6))),[0,0],dye(c,v.s),-17))
  if(flip){m.tri(ids[0],ids[2],ids[1]);m.tri(ids[0],ids[3],ids[2])}else{m.tri(ids[0],ids[1],ids[2]);m.tri(ids[0],ids[2],ids[3])}
 }
}

// A plastered or stone-faced wall with grime at its foot and the shade of
// the eaves painted into the top. `hole` is an arched doorway.
export function panel(m,x0,x1,y0,y1,z,c,tex,{out=1,scale=.37,foot=.62,head=.66,seed=0,ground=y0,sky=y1}={}){
 const cols=max(1,round((x1-x0)/1.3)),ys=[y0]
 for(const y of [ground+.4,ground+1,ground+1.9,sky-1.2,sky-.55,sky-.12])if(y>ys.at(-1)+.09&&y<y1-.05)ys.push(y)
 ys.push(y1)
 const light=(x,y)=>{
  const low=max(0,1-(y-ground)/1.15),high=max(0,1-(sky-y)/1.1)
  return (1-(1-foot)*low*low)*(1-(1-head)*high*high)*(1+.07*(chance(round(x*2.1),round(y*1.7),seed)-.5))
 }
 const ids=ys.map(y=>Array.from({length:cols+1},(_,i)=>{
  const x=mix(x0,x1,i/cols),l=light(x,y),damp=max(0,1-(y-ground)/.9)
  return m.vertex([x,y,z],[0,0,out],[x*scale,-y*scale],dye(c,l).map((v,k)=>v*(1-damp*[.05,0,.11][k])),tex)
 }))
 for(let j=0;j<ys.length-1;j++)for(let i=0;i<cols;i++){
  const a=ids[j][i],b=ids[j][i+1],d=ids[j+1][i+1],e=ids[j+1][i]
  if(out>0){m.tri(a,b,d);m.tri(a,d,e)}else{m.tri(a,d,b);m.tri(a,e,d)}
 }
}

// A profile of [height, radius] rows turned about its axis, crown at t=0.
export const crown=(profile,r=1,h=1)=>(t,u)=>{
 const k=(1-t)*(profile.length-1),i=max(0,min(profile.length-2,floor(k))),f=k-i
 const y=mix(profile[i][0],profile[i+1][0],f)*h,w=mix(profile[i][1],profile[i+1][1],f)*r
 return [w*sin(PI*u),y,w*cos(PI*u)]
}
// A closed plank door in a ring of stone, for buildings nobody enters.
export function portal(m,r,h,z,c,boards='7a4a30',iron='4e4553'){
 const n=max(4,round(r*2/.27)),top=x=>h+Math.sqrt(max(0,r*r-x*x))*.8
 for(let i=0;i<n;i++){
  const x=((i+.5)/n*2-1)*r
  hewn(m,[[x,-.15,z],[x,top(x)-.02,z]],r*2/n-.012,.12,dye(boards,.88+.26*chance(i,h,r)),{seed:i})
 }
 for(const y of [h*.24,h*.86]){
  m.timber(-r*.12,y,z+.085,r*1.6,.11,.045,iron,13)
  for(let i=0;i<4;i++)m.loft([[-.045,.035],[.045,.035]].map(([a,b])=>[y+a,b,b,-r*.76+i*r*.42,z+.12]),6,iron,13)
 }
 m.loop(r*.62,h*.52,z+.13,.1,.022,iron,13,12)
 for(const s of sides)for(let i=0,k=max(3,round(h/.42));i<k;i++){
  const a=s*(r-.02),b=a+s*.36*(i%2?1.35:1)
  stone(m,min(a,b),max(a,b),h*i/k+.01,h*(i+1)/k-.01,z-.05,.26,c,i+s)
 }
 for(let i=0;i<9;i++){
  const a=PI*i/9+.01,b=PI*(i+1)/9-.01,p=(t,q)=>[-cos(t)*(r+q),h+(r*.8+q)*sin(t),0],crownStone=i===4
  const o=z+.2+.05*chance(i,r)+(crownStone?.07:0),q=.36*(crownStone?1.4:1),tone=dye(c,.88+.25*chance(i,h))
  const face=[p(a+.02,.03),p(b-.02,.03),p(b-.02,q-.04),p(a+.02,q-.04)].map(v=>[v[0],v[1],o])
  const rim=[p(a,0),p(b,0),p(b,q),p(a,q)].map(v=>[v[0],v[1],o-.05])
  m.face(...face,tone,4,.4,.36,[0,0,1])
  for(let j=0;j<4;j++){
   const k=(j+1)%4
   m.face(rim[j],rim[k],face[k],face[j],dye(tone,[.6,.9,1.25,.95][j]),4,.4,.1)
   m.face([rim[j][0],rim[j][1],z-.2],[rim[k][0],rim[k][1],z-.2],rim[k],rim[j],dye(tone,[.5,.6,.95,.6][j]),4,.4,.3)
  }
 }
}

// Clay pots over a corbelled stack of rough stone.
export function chimney(m,w,d,h,c,{pots=2,lean=.02,cap='5a4a4e',seed=0,ground=0}={}){
 const taper=y=>1-.2*min(1,max(0,(y-ground)/(h*.62)))
 for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{
  const a=(i%2?d:w)/2,b=(i%2?w:d)/2,rows=max(3,round((h-ground)/.42)),step=(h-ground)/rows
  for(let j=0;j<rows;j++){
   const y=ground+j*step,k=taper(y),crown=j===rows-2?.09:j===rows-1?.05:0
   const split=(j%2?.36:.62)+.08*(chance(i,j,seed)-.5)
   const x0=-a*k-crown,x1=a*k+crown,x=mix(x0,x1,split),z=b*k+crown-.04
   m.at(T(lean*y,0,0),()=>{
    stone(m,x0-.03,x-.012,y+.012,y+step-.012,z,.08,c,seed+i*5)
    stone(m,x+.012,x1+.03,y+.012,y+step-.012,z,.08,c,seed+i*5+2)
   })
  }
 })
 m.at(T(lean*h,0,0),()=>{
  m.timber(0,h+.055,0,w*.92+.16,.13,d*.92+.16,dye(c,.8),4,.2)
  for(let i=0;i<pots;i++){
   const x=pots===1?0:(i-(pots-1)/2)*w*.43,k=.94+.12*chance(i,seed)
   m.loft([[h+.08,.17],[h+.21,.15],[h+.62*k,.118],[h+.7*k,.17],[h+.8*k,.155],[h+.76*k,.1]].map(([y,r])=>[y,r,r,x,.02]),9,'c0653f',-17)
  }
 })
}
// Carved verge boards with a curled foot, laid along the edge of a gable.
export function verge(m,path,w,d,c,trim,curl=1){
 hewn(m,path,d,w,c,{facing:[0,0,1],worn:1.42})
 const [a,b]=path.slice(-2),t=norm(sub(b,a))
 const end=path.at(-1),s=Math.sign(end[0])||1
 if(curl)m.tube([[...add(end,times(t,-.22)),w*.52],[...add(end,times(t,.09)),w*.5],[...add(end,[s*.27,-.02,0]),w*.42],[...add(end,[s*.4,.15,0]),w*.33],[...add(end,[s*.35,.33,0]),w*.23],[...add(end,[s*.21,.35,0]),w*.12]],c,6,7,d/w*.72)
 if(trim)m.tube(path.map(([x,y,z])=>[x,y+w*.47,z+d*.34,.05]),trim,6,5)
}
// Exposed rafter feet below an eave from a to b.
export function rafters(m,a,b,out,c,{space=.95,size=.17}={}){
 const l=hypot(...sub(b,a)),n=max(2,round(l/space))
 for(let i=0;i<n;i++){
  const p=times(add(times(a,n-i-.5),times(b,i+.5)),1/n)
  hewn(m,[add(p,[-out[0]*.52,.2,-out[2]*.52]),add(p,[out[0]*.12,-.05,out[2]*.12])],size,size*1.3,c,{facing:[0,1,0]})
 }
}
export {sides,mix,quad,flat,measure,skin,planks}
