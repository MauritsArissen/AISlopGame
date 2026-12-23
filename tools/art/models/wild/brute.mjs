// Upright monsters. One skin runs from the crotch over the crown to the
// lips, and the arms and legs grow out of openings in it. Every kind brings
// its own mass: a paunch, a hunch, a keel of fins or a slab of stone.
import {TAU,PI,T,X,Y,Z,S,chain,point} from '../../render/math.mjs'
import {surface,spline,hue,shade,lock,band,stud,hair,leather,ink,cream,metal,fabric,gold} from '../people/sculpt.mjs'
import {arc,mix,sat,fall,steps,socket,Creature,trunk,tuft} from './sculpt.mjs'
import {mandible,spikes,ease,sides} from './fourfoot.mjs'
export {arc,mix,sat,fall,steps,tuft,mandible,spikes,ease,sides,TAU,PI,T,X,Y,Z,S,chain,surface,hue,shade,lock,band,stud,hair,leather,ink,cream,metal,fabric,gold}
const {cos,sin,abs,max,min}=Math

// A hanging arm is drawn straight down from the shoulder, then turned out.
export const armFrame=(cfg,s)=>{
 const {shoulder:[x,y,z],spread=.5}=cfg.arm
 return chain(T(s*x,y,z),Z(s*spread))
}
export const armLength=cfg=>cfg.arm.upper+cfg.arm.lower
// The middle of the closed fist, where a haft goes through.
export const gripFrame=(cfg,s)=>{
 const {size,reach=.92}=cfg.arm.hand
 return chain(armFrame(cfg,s),T(-s*size*.36,-armLength(cfg)-size*reach,size*.04))
}
export function arm(a,cfg,rows,i){
 const s=i*2-1,{rows:[r0,r1],upper:U,lower:L,hand,bulk,cols=[2,4],cuff=99}=cfg.arm
 const col=s>0?cols[0]:16-cols[0]-cols[1],width=cols[1],mid=Math.floor((r0+r1)/2)
 let prev=socket(a.c,rows,r0,r1,col,width,rows[mid][s>0?col:(col+width)%16],-1)
 const rim=prev.map(j=>a.c.v[j].pos),frame=armFrame(cfg,s),j=3+3*i,h=hand.size
 const put=d=>point(frame,[0,-d,0])
 a.joint(j,...put(0));a.joint(j+1,...put(U));a.joint(j+2,...put(U+L))
 // Distance down the arm, outward and forward radii, outward and forward
 // offset, position on the skeleton. Muscle swells between the joints.
 const [ball,biceps,elbow,fore,wrist]=bulk
 const path=[
  [U*.2,ball*.98,ball*1.02,.012,0,-.4],[U*.4,ball*.9,ball*.95,.014,.004,-.82],
  [U*.62,biceps,biceps*1.08,.004,.012,.06],[U*.84,(biceps+elbow)*.5,(biceps+elbow)*.5,0,.004,.27],
  [U*.98,elbow,elbow*1.05,.004,-.008,.5],[U+L*.14,elbow*1.05,elbow*1.08,.004,0,.74],
  [U+L*.34,fore,fore*1.06,.008,.004,1],[U+L*.6,fore*.86,fore*.9,.004,.004,1.12],
  [U+L*.86,wrist*1.04,wrist*1.08,0,0,1.5],[U+L,wrist*.98,wrist*1.06,0,0,1.82],
  [U+L+h*.34,h*.27,h*.42,0,0,2],[U+L+h*.72,h*.26,h*.5,0,0,2],[U+L+h*.98,h*.17,h*.42,-.1*h,0,2]
 ]
 for(const [k,[d,w,f,out,front,q]] of path.entries()){
  const ring=arc(12,(t,n)=>{
   const l=sin(t),u=cos(t)
   let p=point(frame,[s*out+w*l,-d,front+f*u])
   const pull=k<2?[.42,.14][k]:0,[x,y,z]=rim[Math.round(n/12*rim.length)%rim.length]
   if(pull)p=[p[0]+(x-p[0])*pull,p[1]+(y-p[1])*pull,p[2]+(z-p[2])*pull]
   const weights=q<0?mix(2,j,-q):q<1?mix(j,j+1,q):mix(j+1,j+2,q-1)
   return a.c.vertex(p,weights,.9+.11*l*s+.04*u)
  })
  a.c.join(prev,ring,k>=cuff?'glove':k>9?'hand':k>5?'forearm':'arm');prev=ring
 }
 a.c.face(prev,'hand')
 const {fingers=4,nail,skin,claw=0,closed=1}=hand,out=[]
 for(let n=0;n<fingers;n++){
  const u=fingers>1?n/(fingers-1)*2-1:0
  out.push({z:-u*h*.36,r:h*(.66/fingers+.012)*(1-.1*abs(u-.2)),l:h*(1-.13*abs(u+.15)),u})
 }
 a.attach(j+2,m=>m.at(chain(frame,T(0,-U-L-h*.86,0)),()=>{
  for(const {z,r,l,u} of out){
   const curl=closed?[[.03,.12],[.12,-.12],[.04,-.36],[-.26,-.47],[-.56,-.34],[-.6,-.12]]:[[.03,.12],[.09,-.14],[.09,-.4],[.02,-.62],[-.1,-.78],[-.16,-.86]]
   const line=curl.map(([x,y],k)=>[s*x*h,y*l,z*(1+.2*k/5*(closed?-.3:1)),r*[1,1.08,1,.95,.84,.5][k]])
   m.tube(spline(line,2),skin,hair,8,.94)
   if(nail||claw){
    const [x,y,q]=line.at(-1),[x1,y1,q1]=line.at(-2),n=Math.hypot(x-x1,y-y1)||1,len=claw||r*.9
    m.tube([[x1*.4+x*.6,y1*.4+y*.6,q,r*.62],[x+(x-x1)/n*len*.5,y+(y-y1)/n*len*.5,q,r*.42],[x+(x-x1)/n*len+(closed?0:-s*.02),y+(y-y1)/n*len,q,.003]],nail||cream,leather,6)
   }
  }
  // The thumb closes over the front of the haft.
  const r=h*.15,thumb=closed?[[.02,.34,.3],[-.08,.12,.5],[-.3,-.02,.54],[-.5,-.1,.44],[-.56,-.12,.34]]:[[.02,.36,.3],[-.06,.14,.5],[-.12,-.08,.6],[-.15,-.24,.62]]
  const line=thumb.map(([x,y,z],k)=>[s*x*h,y*h,z*h,r*[1,1.12,1,.85,.5][k+(closed?0:1)]])
  m.tube(spline(line,2),skin,hair,8,.94)
  if(claw)m.tube([[...line.at(-1).slice(0,3),r*.5],[line.at(-1)[0]-s*claw*.3,line.at(-1)[1]-claw*.7,line.at(-1)[2],.003]],nail||cream,leather,6)
 }))
}
function leg(a,cfg,rows,i){
 const s=i*2-1,{rows:[r0,r1],hip,knee,ankle,bulk,foot,cols=[2,4]}=cfg.leg
 const col=s>0?cols[0]:16-cols[0]-cols[1],width=cols[1],mid=Math.floor((r0+r1)/2)
 let prev=socket(a.c,rows,r0,r1,col,width,rows[mid][s>0?col:(col+width)%16],-1)
 const rim=prev.map(j=>a.c.v[j].pos),j=9+3*i
 const at=([x,y,z])=>[s*x,y,z]
 a.joint(j,...at(hip));a.joint(j+1,...at(knee));a.joint(j+2,...at(ankle))
 const between=(p,q,k)=>p.map((v,n)=>v+(q[n]-v)*k)
 const [thigh,above,cap,calf,shin]=bulk,{length:len,wide,pad=ankle[1],heel=.3}=foot
 const run=[
  [between(hip,knee,.24),thigh,thigh*1.08,-.42],[between(hip,knee,.42),thigh*.97,thigh*1.05,-.85],
  [between(hip,knee,.66),(thigh+above)*.5,(thigh+above)*.53,.08],[between(hip,knee,.86),above,above*1.05,.3],
  [knee,cap,cap*1.1,.55],[between(knee,ankle,.2),(cap+calf)*.5,(cap+calf)*.53,.82],
  [between(knee,ankle,.42),calf,calf*1.08,1],[between(knee,ankle,.72),(calf+shin)*.5,(calf+shin)*.53,1.12],
  [between(knee,ankle,.93),shin,shin*1.08,1.5]
 ].map(([p,w,d,q])=>[p[1],w,d,p[0],p[2],q])
 const sole=[
  [pad*.78,wide*.82,len*.3+shin*.5,ankle[0],ankle[2]+len*(.16-heel*.1),1.8],
  [pad*.46,wide*.98,len*.43,ankle[0],ankle[2]+len*(.4-heel*.3),2],
  [.03,wide*1.05,len*.52,ankle[0],ankle[2]+len*(.5-heel*.4),2],
  [.006,wide,len*.51,ankle[0],ankle[2]+len*(.5-heel*.4),2],[.002,wide*.5,len*.3,ankle[0],ankle[2]+len*(.5-heel*.4),2]
 ]
 for(const [k,[y,w,d,x,z,q]] of [...run,...sole].entries()){
  const ring=arc(12,(t,n)=>{
   const l=sin(t),u=cos(t)
   let p=[s*x+w*l,y,z+d*u]
   // The top of the foot slopes from the shin to the toes.
   if(k>8&&k<11)p[1]*=1-.45*max(0,u)*(k===9?.9:.4)
   const pull=k<2?[.4,.12][k]:0,[a0,b0,c0]=rim[Math.round(n/12*rim.length)%rim.length]
   if(pull)p=[p[0]+(a0-p[0])*pull,min(p[1]+(b0-p[1])*pull,b0-.01),p[2]+(c0-p[2])*pull]
   const weights=q<0?mix(0,j,-q):q<1?mix(j,j+1,q):mix(j+1,j+2,q-1)
   return a.c.vertex(p,weights,.88+.12*l*s+.04*u)
  })
  a.c.join(prev,ring,k>8?'foot':k>5?'shin':'leg');prev=ring
 }
 a.c.face(prev,'foot')
 const {toes=0,nail=cream,claw=0,skin}=foot
 if(toes)a.attach(j+2,m=>{
  for(let n=0;n<toes;n++){
   const u=toes>1?n/(toes-1)*2-1:0,r=wide*(1.02/toes+.02)*(n===(s>0?0:toes-1)?1.22:1)
   const x=s*ankle[0]+u*wide*.74,front=ankle[2]+len*(1.02-heel*.4-.13*u*u)
   m.tube([[x,pad*.34,front-r*2,r*.95],[x+u*.004,pad*.36,front-r*.6,r],[x+u*.01,r*.72,front+r*.35,r*.72],[x+u*.012,r*.62,front+r*.7,r*.4]],skin,hair,8,.86)
   m.tube([[x+u*.012,r*1.1,front+r*.12,r*.55],[x+u*.014,r*.95,front+r*.7+claw*.4,r*.42],[x+u*.018,claw?.01:r*.6,front+r*.95+claw,claw?.004:r*.2]],nail,leather,6,.7)
  }
 })
}
function pinna(a,cfg,rows,side){
 const {row,col=5,at:[x,y,z],axis,shape}=cfg.ear,first=side>0?col:14-col,last=shape.length-1
 const start=cfg.torso.length+row
 let prev=socket(a.c,rows,start,start+2,first,2,rows[start+2][first+1],1)
 const b=side>0?18:19
 a.joint(b,side*x,y,z)
 for(const [k,[dx,dy,dz,w,h]] of shape.entries()){
  const ring=arc(10,t=>{
   const l=sin(t)*w,fold=.05*w*8*max(0,cos(t))**4*fall(k-last*.5,1.2)
   return a.c.vertex([side*(x+dx)+l*cos(axis),y+dy-l*sin(axis)*side,z+dz+cos(t)*h-fold],mix(1,b,min(1,.27+k*.425)),.973+cos(t)*.066-3*fold)
  })
  a.c.join(prev,ring,j=>k&&k<=last&&(j===0||j===9)?'ear':k?'rim':'cheek');prev=ring
 }
 a.c.face(prev,'rim')
}
// A tail in three links, sewn over the seat.
export function brush(a,path,color,mat=hair,ratio=.9){
 const joints=[16,22,23],n=path.length
 for(const [i,j] of joints.entries())a.joint(j,...path[Math.min(n-1,Math.round(i*(n-1)/3))].slice(0,3))
 const line=spline(path,3)
 for(const [i,j] of joints.entries()){
  const from=Math.floor(i*(line.length-1)/3),to=i===2?line.length-1:Math.ceil((i+1)*(line.length-1)/3)+1
  a.attach(j,m=>m.tube(line.slice(max(0,from-1),to+1),typeof color==='function'?color(i):color,mat,10,ratio))
 }
}
export function brute(kind,cfg){
 const a=new Creature(kind),holes=[],n=cfg.torso.length
 for(const {rows:[from,to],cols=[2,4]} of [cfg.arm,cfg.leg])for(const c of [cols[0],16-cols[0]-cols[1]])holes.push([from,to,c,cols[1]])
 if(cfg.ear){const {row,col=5}=cfg.ear;for(const c of [col,14-col])holes.push([n+row,n+row+2,c,2])}
 const rows=trunk(a.c,[...cfg.torso.map(([w,by,bz,fy,fz,bone,group='body'])=>[group,w,by,bz,fy,fz,bone]),...cfg.head],16,holes,cfg.shape)
 a.joint(0,0,cfg.root,0);a.joint(2,0,...cfg.chest);a.joint(17,0,...cfg.neck);a.joint(1,0,...cfg.crown)
 a.joint(20,0,...(cfg.jaw||cfg.crown));a.joint(15,0,cfg.root,.1);a.joint(16,0,cfg.root,-.1)
 a.joint(21,cfg.style||0,cfg.heavy||0,0)
 for(let i=0;i<2;i++){arm(a,cfg,rows,i);leg(a,cfg,rows,i)}
 if(cfg.ear)for(const s of sides)pinna(a,cfg,rows,s)
 if(cfg.eye)a.eyes(cfg.eye,cfg.iris,cfg.soft,cfg.brow)
 a.survey(cfg.levels||1,cfg.sculpt)
 cfg.dress(a,cfg)
 const [reach,low,high]=cfg.blend||[.15,.12,cfg.neck[0]]
 a.soft=(x,y)=>reach*ease((y-low)*5)*(1-ease((y-high)*6))
 return a.finish((group,v)=>{
  const {pos:[x,y,z],normal:[nx,ny,nz],light}=v
  const grain=cfg.bald===false?.044*cos(41*y+12*x-13*z)+.039*sin(48*x+22*z+17*y):.02*sin(31*z+9*y)+.016*cos(47*x+23*y)
  const p=cfg.paint(group,{x,y,z,nx,ny,nz}),[c,mat=hair,lum=1]=Array.isArray(p)&&(typeof p[0]==='string'||Array.isArray(p[0]))?p:[p]
  // Daylight falls on the chest and the brow, not down the back.
  // A glow brings its own light into the socket.
  return [shade(c,mat===-2?lum:(light*.6+.42+.09*nz+.1*ny+grain)*lum),mat]
 },cfg.levels||1,cfg.sculpt)
}
// Clothing and gear -------------------------------------------------------
// A line around the body between two rows of the torso.
export function hoop(cfg,k,grow=0,lift=0){
 const i=min(cfg.torso.length-2,Math.floor(k)),u=k-i
 const [w,by,bz,fy,fz]=cfg.torso[i].slice(0,5).map((v,n)=>v+(cfg.torso[i+1][n]-v)*u)
 return t=>{
  const up=(1-cos(t))*.5
  let p=[(w+grow)*sin(t),fy+(by-fy)*up+lift,fz+(bz-fz)*up+grow*cos(t)]
  if(cfg.shape)p=cfg.shape(p,Math.round(k),t)
  return p
 }
}
export function strap(m,cfg,k,width,color,{grow=.022,mat=leather,lift=0,turns=[0,TAU],n=40,ratio}={}){
 const at=hoop(cfg,k,grow,lift),[from,to]=turns
 const low=hoop(cfg,k,grow,lift-width),high=hoop(cfg,k,grow,lift+width)
 surface(m,n,4,(u,v)=>{
  const t=from+(to-from)*u,a=low(t),b=high(t),k=v,puff=.012*sin(v*PI)
  return [a[0]+(b[0]-a[0])*k+puff*sin(t),a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k+puff*cos(t)]
 },(u,v)=>shade(color,.82+.26*sin(v*PI)+.05*sin(u*90)),mat,{})
 return at
}
// A hanging strip of hide or cloth with folds and a torn hem. `top` is the
// line it hangs from. Both faces are drawn.
export function hanging(m,top,length,color,{out=.03,torn=.05,folds=3,mat=fabric,trim,taper=.1,seed=1,cols=18}={}){
 const form=(u,v)=>{
  const [x,y,z]=top(u),edge=torn*(.5+.5*sin(u*17*seed+seed)+.5*sin(u*41+seed*3))
  const fold=out*sin(u*PI*2*folds+seed)*v
  return [x*(1-taper*v)+.3*fold*Math.sign(x||1),y-(length-edge)*v,z+(z<0?-1:1)*(out*.6*v+fold*.5)]
 }
 const paint=(u,v)=>{
  if(trim&&v>.88)return shade(trim,.9+.16*sin(u*PI*2*folds+seed))
  return shade(color,(1.04-.26*v)*(.93+.15*sin(u*PI*2*folds+seed+.6))+.05*sin(v*37+u*9))
 }
 for(const flip of [1,-1])surface(m,cols,9,form,paint,mat,{flip})
}
// A domed plate with a rolled edge, for shoulders and knees. The dome looks
// along +Y with its lower lip towards +X.
export function dome(m,[w,h,d],color,{trim,mat=metal,ridges=0,open=.2,rivets=0}={}){
 const form=(u,v)=>{
  const t=u*TAU,k=v*(PI*.5+open),r=sin(k),crease=ridges?1+.035*cos(t*ridges):1
  return [w*r*sin(t)*crease,h*cos(k),d*r*cos(t)*crease]
 }
 surface(m,24,8,form,(u,v)=>shade(color,.84+.3*(1-v)+.07*cos(u*TAU*max(1,ridges))),mat,{closed:true})
 surface(m,24,3,(u,v)=>form(u,1-v*.06).map((p,i)=>i===1?p-.004:p*.96),shade(color,.42),mat,{closed:true,flip:-1})
 if(trim)band(m,Array.from({length:25},(_,i)=>form(i/24,.985)),min(w,d)*.075,trim,metal)
 for(let i=0;i<rivets;i++){const [x,y,z]=form((i+.5)/rivets,.86);stud(m,x*1.02,y,z*1.02,min(w,d)*.075,trim||gold)}
}
// Wrapped cord or bandage along a limb in the arm's own frame.
export function wraps(m,from,to,r0,r1,color,turns=6){
 m.tube(Array.from({length:turns*12+1},(_,i)=>{
  const k=i/(turns*12),t=k*turns*TAU,r=r0+(r1-r0)*k
  return [r*sin(t),from+(to-from)*k,r*1.06*cos(t),abs(to-from)/turns*.44]
 }),color,fabric,5,.5)
}
