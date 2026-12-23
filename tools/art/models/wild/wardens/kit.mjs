// What the three wardens of Tollgrave have in common: a skeleton of thirty
// joints, big hands, wax and cloth that follow whatever lies below them, and
// paint that knows where a body is worn, closed in or glowing.
import {T,X,Y,Z,chain,point,TAU,PI} from '../../../render/math.mjs'
import {Clay,lay,noise,cloud,ball,egg,cone,rope,join,brick,torus,spun,plate,sections,set,rough,twin,both,cut,shared,smin} from '../../../render/clay.mjs'
import {Creature} from '../sculpt.mjs'
import {inverseBind,encode} from '../../../render/cage.mjs'
import {hue,shade,spline} from '../../people/sculpt.mjs'
export {T,X,Y,Z,chain,point,TAU,PI,Clay,lay,noise,cloud,ball,egg,cone,rope,join,brick,torus,spun,plate,sections,set,rough,twin,both,cut,shared,smin,hue,shade,spline}
const {abs,min,max,sqrt,hypot,sin,cos,floor}=Math
// Paint that the shader knows by number. A pigment brighter than one glows.
export const wax=-18,bronze=-19,husk=-20,cloth=-11,leather=-16,steel=-12
export const sat=x=>max(0,min(1,x))
export const ramp=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)}
export const fall=(x,s)=>Math.exp(-((x/s)**2))
export const wild=(a,b=0,c=0)=>{const q=sin(a*127.1+b*311.7+c*74.7+1.3)*43758.5453;return q-floor(q)}
export const steps=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/(n-1),i))
export const sides=[-1,1]
export const pair=(i,j,u)=>u<=0?{[i]:1}:u>=1?{[j]:1}:{[i]:1-u,[j]:u}
export const blend=(a,b,u)=>{const o={};for(const j in a)o[j]=a[j]*(1-u);for(const j in b)o[j]=(o[j]||0)+b[j]*u;return o}

export class Warden extends Creature{
 constructor(kind,joints,style){
  super(kind)
  this.skins=[]
  for(let j=0;j<30;j++)this.joint(j,...(joints[j]||joints[0]))
  this.joint(21,style,1,0)
  this.lumps=[];this.lines=[]
 }
 // Model with clay and take off the skin. Later lumps throw shade on it too.
 lump(cell,build,paint){const c=new Clay();build(c);this.lumps.push({c,cell,paint});return c}
 fire(){
  const all=this.lumps.map(l=>l.c)
  for(const {c,cell,paint} of this.lumps){
   const skin=c.skin(cell,{among:all.filter(o=>o!==c)})
   lay(this.m,skin,paint);this.skins.push(skin)
  }
  for(const l of this.lines)this.draw({...l,paint:l.paint||this.lumps[0].paint})
 }
 // A round moulding, wire or welt. Too fine for clay, so it is drawn along
 // its path: [x, y, z, radius]. A closed one joins up with itself.
 line(path,o){this.lines.push({path,...o})}
 // A ring of radius `r` in the plane across y of a frame, `w` thick. It
 // leaves out the angles for which `skip` is true.
 hoop(frame,r,w,{n=64,skip,squash=1,...o}){
  const at=i=>{const t=i*TAU/n;return [...point(frame,[r*sin(t),0,r*squash*cos(t)]),w]}
  if(!skip)return this.line(steps(n,(_,i)=>at(i)),{closed:true,...o})
  let run=[]
  const first=steps(n,(_,i)=>i).find(i=>skip(i*TAU/n))??0
  const flush=()=>{if(run.length>2)this.line(run.map((p,i)=>i&&i<run.length-1?p:[...p.slice(0,3),p[3]*.55]),o);run=[]}
  for(let i=1;i<=n;i++){const j=(first+i)%n;if(skip(j*TAU/n))flush();else run.push(at(j))}
  flush()
 }
 draw({path,closed=false,bone=0,tone,round=8,flat=1,out,paint}){
  const n=path.length,rows=[],unit=v=>{const l=hypot(...v)||1;return v.map(a=>a/l)},cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d]
  const middle=[0,1,2].map(k=>path.reduce((a,p)=>a+p[k],0)/n)
  let guide=null
  for(let j=0;j<n;j++){
   const p=path[j],q=path[closed?(j+1)%n:min(j+1,n-1)],o=path[closed?(j+n-1)%n:max(j-1,0)],axis=unit([0,1,2].map(k=>q[k]-o[k]))
   // Rings look away from their middle, so the brush knows their outside.
   const away=out?out(p):closed?[0,1,2].map(k=>p[k]-middle[k]):guide||(abs(axis[2])<.9?[0,0,1]:[1,0,0])
   const x=unit(cross(axis,away)),z=cross(x,axis);guide=z
   const id=typeof bone==='function'?bone(...p.slice(0,3)):bone,code=encode(typeof id==='number'?{[id]:1}:id),row=[]
   for(let i=0;i<=round;i++){
    const a=TAU*i/round,s=sin(a),c=cos(a),normal=unit([0,1,2].map(k=>x[k]*s+z[k]*c/flat)),pos=[0,1,2].map(k=>p[k]+p[3]*(x[k]*s+z[k]*c*flat))
    const [col,mat]=paint({pos,normal,tone,open:sat(.62+.38*c),edge:.75*c-.1})
    const v=this.m.vertex(pos,normal,[pos[0]+pos[2]*.31,pos[1]+pos[2]*.15],col,mat);this.m.v[v*14+12]=code[0];this.m.v[v*14+13]=code[1];row.push(v)
   }
   rows.push(row)
  }
  const join=(a,b)=>{for(let i=0;i<round;i++){this.m.tri(a[i],a[i+1],b[i+1]);this.m.tri(a[i],b[i+1],b[i])}}
  for(let j=1;j<n;j++)join(rows[j-1],rows[j])
  if(closed)join(rows[n-1],rows[0])
  else for(const [r,k] of [[rows[0],0],[rows[n-1],1]])for(let i=2;i<round;i++)k?this.m.tri(r[0],r[i-1],r[i]):this.m.tri(r[0],r[i],r[i-1])
 }
 // A few solid pieces in the space of the whole body, carried by one joint.
 piece(id,fn){this.attach(id,fn)}
 done(){
  this.fire()
  return {mesh:this.m,skins:this.skins,joints:this.joints,bind:this.joints.map(p=>inverseBind(T(...p)))}
 }
}
// Broad painted planes: cool or warm in the hollows, pale along the edges.
export function brushed(p,base,dark,light,{wear=.55,deep=1.25,grain=.16,size=3.1,top=.13}={}){
 const [x,y,z]=p.pos,[,ny,nz]=p.normal
 let c=hue(base,dark,sat((1-p.open)*deep+sat(-p.edge*.55)*.6))
 c=hue(c,light,sat(p.edge*wear*1.1-.12))
 return shade(c,1+top*ny+.06*nz+grain*2*(cloud(x*size,y*size,z*size)-.5))
}
// Self-lit pigment. `k` above zero makes it burn.
export const burn=(c,k)=>hue(c,c,0).map(v=>v*(1+k))
export const embers=(c,glow,k)=>times3(hue(c,glow,sat(k*1.6)),1+max(0,k-.3)*1.9)
const times3=(a,k)=>a.map(v=>v*k)

// Where a ray first enters the clay.
export function touch(c,[x,y,z],[u,v,w],far=3){
 const l=hypot(u,v,w);u/=l;v/=l;w/=l
 let t=0
 for(let i=0;i<160&&t<far;i++){const d=c.value(x+u*t,y+v*t,z+w*t);if(d<.001)return [x+u*t,y+v*t,z+w*t];t+=max(d*.8,.002)}
 return null
}
export function outward(c,[x,y,z],h=.012){
 const a=c.value(x+h,y,z)-c.value(x-h,y,z),b=c.value(x,y+h,z)-c.value(x,y-h,z),d=c.value(x,y,z+h)-c.value(x,y,z-h),l=hypot(a,b,d)||1
 return [a/l,b/l,d/l]
}
// Something thick that runs down over a body, falls free at an overhang and
// ends in a bead.
export function trickle(c,from,length,r,{sink=.25,bead=1.35,step=.035}={}){
 const n=max(3,Math.round(length/step)),path=[]
 let p=from,free=false,loose=n
 for(let i=0;i<=n;i++){
  const k=i/n,g=r*(k<.12?1.15-k:k>.86?.78+bead*.42*sin((k-.86)/.14*PI*.8):.92+.1*sin(i*1.9+r*90))
  path.push([...p,g])
  const o=outward(c,p)
  if(!free&&o[1]<-.45){free=true;loose=i}
  if(free){p=[p[0],p[1]-step,p[2]];continue}
  // Gravity along the skin.
  let d=[o[0]*o[1],o[1]*o[1]-1,o[2]*o[1]]
  const l=hypot(...d)
  if(l<.12)d=[o[0],-.4,o[2]]
  const m=hypot(...d)
  p=[p[0]+d[0]/m*step,p[1]+d[1]/m*step,p[2]+d[2]/m*step]
  for(let j=0;j<2;j++){const e=c.value(...p)-r*sink,q=outward(c,p);p=[p[0]-q[0]*e,p[1]-q[1]*e,p[2]-q[2]*e]}
 }
 return Object.assign(rope(path,r*.5),{path,loose})
}
// Every bead goes where its own spot on the body goes. Once it hangs free it
// follows the last place it touched, whatever happens to be next to it.
export function ride(drop,under){
 const known=[]
 return (x,y,z)=>{
  let best=0,far=1e9
  for(const [i,[a,b,c]] of drop.path.entries()){const d=(x-a)**2+(y-b)**2+(z-c)**2;if(d<far){far=d;best=i}}
  best=min(best,drop.loose)
  return known[best]??=under(...drop.path[best].slice(0,3))
 }
}
// A belt or a strap: the body itself, a little thicker between two planes.
// `at` gives the height on the band of any point, from -1 to 1 across it.
// `around` picks the parts it goes round, so a hanging arm stays outside.
export const strap=(c,grow,at,o={})=>{
 const parts=c.parts.filter(o.around||(()=>true)),box=o.box||[-1.5,0,-1.5,1.5,3,1.5]
 return {box,d:(x,y,z)=>{
  const edge=at(x,y,z),lip=o.lip?o.lip*fall(abs(edge)-.82,.16):0
  return max(c.value(x,y,z,parts)-grow-lip,(abs(edge)-1)*(o.half||.05))
 }}
}
// Hands -----------------------------------------------------------------------
// The wrist is the origin and the fingers point down. A haft would pass along
// z through [-s*.36, -.92] of the size.
export function hand(c,frame,s,h,{bone,tone='hand',nail='nail',fingers=4,open=0,claw=.35,k=.02,fat=1,spread=0}={}){
 const put=q=>set(frame,q),o={bone,tone,k:h*.1,soft:.02}
 c.add(put(egg(s*-.02*h,-h*.42,0,h*.27*fat,h*.52,h*.46)),o)
 c.add(put(egg(s*.1*h,-h*.62,0,h*.17*fat,h*.32,h*.42)),o)
 const shut=[[.03,-.72,.2],[.13,-1.0,.185],[.02,-1.27,.17],[-.3,-1.38,.155],[-.6,-1.22,.14],[-.62,-1.0,.115]]
 const free=[[.05,-.72,.2],[.1,-1.02,.18],[.08,-1.3,.165],[-.05,-1.56,.15],[-.24,-1.76,.13],[-.38,-1.84,.09]]
 for(let i=0;i<fingers;i++){
  const u=fingers>1?i/(fingers-1)*2-1:0,l=1-.13*abs(u+.15)
  const at=(q,j)=>shut[j].map((v,n)=>v+(free[j][n]-v)*open)
  const line=shut.map((q,j)=>{const [x,y,r]=at(q,j);return [s*x*h,-h*.6+(y+.6)*h*l,-u*h*.36*(1+(.1+spread)*j*open*.4),r*h*4/fingers*fat*(1-.08*abs(u))]})
  // Knuckles.
  c.add(put(rope(spline(line,2),h*.03)),o)
  for(const j of [1,2,4])c.add(put(ball(line[j][0]+s*.012*h,line[j][1],line[j][2],line[j][3]*1.12)),o)
  if(claw){const [x,y,z,r]=line[5],[a,b]=line[4],n=hypot(x-a,y-b)||1;c.add(put(cone([x-(x-a)*.2,y-(y-b)*.2,z],[x+(x-a)/n*h*claw,y+(y-b)/n*h*claw,z],r*.82,r*.2)),{bone,tone:nail,k:.004,soft:.02})}
 }
 const thumb=[[.0,-.2,.36,.2],[-.12,-.42,.56,.19],[-.34,-.66,.56,.17],[-.56,-.78,.44,.15],[-.64,-.82,.3,.12]]
 const loose=[[.0,-.2,.36,.2],[-.14,-.4,.6,.19],[-.24,-.64,.72,.17],[-.34,-.86,.76,.15],[-.42,-1.0,.74,.11]]
 const line=thumb.map((q,j)=>q.map((v,n)=>v+(loose[j][n]-v)*open)).map(([x,y,z,r])=>[s*x*h,y*h,z*h,r*h*fat])
 c.add(put(rope(spline(line,2),h*.03)),o)
 if(claw){const p=line.at(-1),q=line.at(-2),n=hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);c.add(put(cone(p.slice(0,3),p.slice(0,3).map((v,i)=>v+(v-q[i])/n*h*claw*.8),p[3]*.8,p[3]*.2)),{bone,tone:nail,k:.004,soft:.02})}
}
// Weights along an arm or a leg: `chain` lists [joint, x, y, z] from the root.
export function limbWeights(root,chain,ease=[.1,.08,.05]){
 return (x,y,z)=>{
  let best=root,all={[root]:1}
  for(const [i,[j,a,b,c]] of chain.entries()){
   const [,u,v,w]=chain[i+1]||chain[i],[p,q,r]=i?chain[i-1].slice(1):[a-(u-a),b-(v-b),c-(w-c)]
   // The plane between two bones leans half way.
   const d1=[a-p,b-q,c-r],d2=chain[i+1]?[u-a,v-b,w-c]:d1,l1=hypot(...d1)||1,l2=hypot(...d2)||1
   const n=[0,1,2].map(m=>d1[m]/l1+d2[m]/l2),l=hypot(...n)||1
   const t=((x-a)*n[0]+(y-b)*n[1]+(z-c)*n[2])/l,k=ramp(-ease[i],ease[i],t)
   if(k>0)all=blend(all,{[j]:1},k)
  }
  return all
 }
}
// Living fire on a wick. The shader makes it sway; u runs along the flame.
export function flame(m,x,y,z,h,r,c='ff9b3c',seed=0,sidesOf=8){
 const k=seed*2.4,tone=hue(c,c,0);tone[2]+=.07*wild(seed,3)
 const path=[[0,.05],[.05,.55],[.13,.9],[.24,1],[.36,.93],[.5,.72],[.64,.48],[.78,.27],[.9,.11],[1,.008]]
 m.tube(path.map(([t,q])=>[x+r*.5*t*t*sin(k),y+h*t,z+r*.5*t*t*cos(k),r*q]),tone,-25,sidesOf)
}
// Skin that follows whatever clay is there now. Used by drips, straps, moss.
export function carry(c,soft=.05){
 const parts=c.parts.filter(p=>!p.hole)
 return (x,y,z)=>{
  let least=1e9;const list=[]
  for(const p of parts){const b=p.box,far=max(b[0]-x,x-b[3],b[1]-y,y-b[4],b[2]-z,z-b[5]);if(far>least+soft*4)continue;const d=p.d(x,y,z);if(d<least)least=d;list.push([p,d])}
  const out={};let sum=0
  for(const [p,d] of list){
   const w=Math.exp(-(d-least)/soft);if(w<.02)continue
   const bone=typeof p.bone==='function'?p.bone(x,y,z):p.bone,all=typeof bone==='number'?{[bone]:1}:bone
   for(const j in all){out[j]=(out[j]||0)+w*all[j];sum+=w*all[j]}
  }
  for(const j in out)out[j]/=sum||1
  return out
 }
}
// A sheet that hangs in space. `depth` bends it: cloth, leather or sheet iron.
export function sheet(points,half,depth,r=.006,reach=.5){
 const s=plate(points,half,r),b=s.box,mid=depth((b[0]+b[3])/2,(b[1]+b[4])/2)
 return {box:[b[0],b[1],mid-reach,b[3],b[4],mid+reach],d:(x,y,z)=>s.d(x,y,z-depth(x,y))*.72}
}
// A torn edge between two corners.
export const torn=(x0,x1,y,n,deep,seed)=>Array.from({length:n+1},(_,i)=>[x0+(x1-x0)*i/n,y-deep*(i%2?.25+.75*wild(seed,i):.3*wild(seed,i,2))])
export function orb(m,x,y,z,r,c,mat=wax,[a,b,d]=[1,1,1]){
 m.loft(steps(9,t=>{const q=-Math.cos(t*PI);return [y+r*b*q,max(.0004,r*a*sin(t*PI)),max(.0004,r*d*sin(t*PI)),x,z]}),14,c,mat,{cap:false})
}
export const add3=(a,b)=>a.map((v,i)=>v+b[i])
// Where a haft crosses the palm of a hand of this size, from its wrist.
export const palm=(s,h)=>[-s*.36*h,-.92*h,0]
// A frame at a point, its z along `normal` and its y as near `up` as it gets.
export function facing(at,normal,up=[0,1,0]){
 const unit=v=>{const l=hypot(...v)||1;return v.map(a=>a/l)},cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d]
 const z=unit(normal),x=unit(cross(up,z)),y=cross(z,x)
 return new Float32Array([...x,0,...y,0,...z,0,...at,1])
}
export const stretch=(a,b,c)=>{const m=T(0,0,0);m[0]=a;m[5]=b;m[10]=c;return m}
