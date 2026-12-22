// The same indexed surface flows through the body, neck, feet and tail.
// Profiles trace the dorsal and ventral silhouette independently. A patch
// cut from that surface becomes the first edge loop of a limb.
import {TAU,T,X,Y,S,chain} from '../../render/math.mjs'
import {feather,ease} from '../../render/weights.mjs'
import {Mesh} from '../../render/mesh.mjs'
import {Cage,inverseBind,paintWeights} from '../../render/cage.mjs'
import {surface,ink,hue,leather,shade,eye,band,lock,hair} from '../people/sculpt.mjs'
const {cos,sin,abs}=Math
export const mix=paintWeights
export const arc=(n,fn)=>Array.from({length:n},(_,i)=>fn(i*TAU/n,i))
export const steps=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/(n-1),i))
export const fall=(x,s)=>Math.exp(-((x/s)**2))
export const sat=x=>Math.max(0,Math.min(1,x))
export function socket(c,rows,from,to,col,width,start,direction){
 let rim=c.rim(rows,from,to,col,width)
 if(direction<0)rim.reverse()
 const k=rim.indexOf(start)
 if(k<0)throw Error('Missing socket edge')
 return [...rim.slice(k),...rim.slice(0,k)]
}
export function trunk(c,profiles,n,holes=[],adjust=(point)=>point){
 const rows=profiles.map(([group,w,y,z,lo,front,bone=0,x=0],j)=>arc(n,(t,i)=>{
  const up=(1-cos(t))*.5
  const p=[x+w*sin(t),lo+(y-lo)*up,front+(z-front)*up]
  return c.vertex(adjust(p,j,t),typeof bone==='function'?bone(t,i):bone,.842+.243*up)
 }))
 c.face(rows[0],profiles[0][0])
 for(let j=1;j<rows.length;j++){
  c.join(rows[j-1],rows[j],profiles[j][0],i=>holes.some(([a,b,col,w])=>j>a&&j<=b&&i>=col&&i<col+w))
 }
 c.face(rows.at(-1),profiles.at(-1)[0])
 return rows
}
export class Creature {
 constructor(kind){
  this.kind=kind;this.c=new Cage();this.m=new Mesh();this.joints=[]
 }
 eyes([x,y,z,r,axis,pitch],color,soft,arches){
  for(const s of [-1,1]){
   const joint=s<0?26:27
   const frame=chain(T(s*x,y,z),Y(s*axis),X(-pitch),S(s,1,1))
   this.joint(joint,s*x,y,z)
   this.attach(joint,m=>m.at(frame,()=>gaze(m,r,color,soft,s)))
   if(arches)this.attach(1,m=>m.at(frame,()=>arches(m,s)))
  }
 }
 soften(){
  this.soft=(x,y)=>{
   const ear=ease((y-.98)*5)*ease((abs(x)-.242)*6)
   return .252*(1-ear)*ease((y-.045)*4.9)
  }
 }
 joint(id,x,y,z){
  while(this.joints.length<=id)this.joints.push([0,0,0])
  this.joints[id]=[x,y,z]
 }
 attach(id,fn){
  if(!this.joints[id])throw Error('Missing wildlife joint '+id)
  const [x,y,z]=this.joints[id]
  this.m.part(id,()=>this.m.at(T(-x,-y,-z),()=>fn(this.m)))
 }
 finish(paint,levels=1,sculpt){
  const sculpture=this.c.finish(levels,sculpt)
  if(this.soft)feather(sculpture,this.soft,.252,.199)
  sculpture.draw(this.m,paint)
  return {mesh:this.m,sculpture,joints:this.joints,bind:this.joints.map(p=>inverseBind(T(...p)))}
 }
}
// A lens and iris sit under a drawn upper lid. The canthi taper sharply
// into the cheek and brow. The eye follows the skull through every pose.
export function gaze(m,w,color,soft=false,side=1){
 const form=(k,h,z=0)=>[w*k*1.14,w*(h+.17*k),w*(.344-.566*k*k-.189*h*h+z)]
 const high=k=>Math.pow(Math.max(0,1-k*k),.727)*(soft?.842:.621)
 const low=k=>-Math.pow(Math.max(0,1-k*k),.684)*(soft?.719:.534)
 // Material -15 paints a single circular iris and the reflected sky.
 // Ease both corners down into the face. The lid follows that curvature.
 const radius=w*(soft?.915:.838)
 surface(m,14,6,(u,v)=>{
  const k=2*u-1
  return form(k,(1-v)*low(k)+v*high(k))
 },color,eye,{flip:side,uv:(u,v,[x,y])=>[side*(x+w*.087)/radius,(y-w*.019)/radius]})
 for(const s of [-1,1])band(m,steps(13,a=>{
  const k=a*2-1;return [...form(k,s>0?high(k):low(k),.035),.45+.55*(1-k*k)]
 }),w*(s>0?.168:.097),'261a24',ink,6)
}
// Tufts taper to a single hooked tip. The rake of each ridge follows the
// grain of the hair or the barbs of the leading flight feather.
export function tuft(m,path,c,front=[0,0,1]){
 lock(m,path.map(([x,y,z,w])=>[x,y,z,w,w*.414]),c,front,hair)
}


// A cleft at the upper lip, a saddle across the bridge and two curled,
// recessed nostrils. These follow the receding sides of the snout.
export function muzzle(m,y,z,w,h,coat,split=false){
 const radius=(a,v)=>v*(1+.064*cos(a*4+.26)-.053*sin(3*a))
 const form=(u,v)=>{
  const a=u*TAU,k=radius(a,v)
  const l=sin(a)*k,b=cos(a)*k
  const x=l*(1+.239*b-.1*fall(b+.617,.282))
  const dy=b+.14*x*x-.135*fall(x,.157)*fall(b-1,.687)
  const crease=fall(abs(x)-.638,.177)*fall(dy-.04-.255*abs(x),.31)
  return [x*w,y+h*dy,z+w*(.262-.706*v**3.25-.113*crease+.086*dy)]
 }
 const color=(u,v,p)=>{
  const x=abs(p[0]/w),a=(p[1]-y)/h
  const vLine=fall(x,.073)*fall(a+.581,.568)
  return shade(coat,.939+.333*a-.415*vLine)
 }
 surface(m,28,10,form,color,split?leather:ink,{closed:true})
 for(const s of [-1,1]){
  const pore=(u,v)=>{
   const a=TAU*u,t=v+.067*v*cos(2*a)
   const x=.599+.274*cos(a)*t,b=.047+.279*sin(a)*t+.571*(x-.599)+.053*sin(a*2)
   const d=(x/(1+.24*b))**2+(b-.14*x*x)**2
   return [s*w*x,y+b*h,z+w*(.288-.671*d*d+.081*b+.096*t*t)]
  }
  surface(m,16,5,pore,(u,v)=>hue('100d19',coat,sat(3.83*v-2.846)),ink,{flip:-s,closed:true})
  const glint=steps(8,k=>{
   const [x,b,d]=pore(.093+.394*k,.965)
   return [x,b,d+.001,.17+.94*sin(k*Math.PI)]
  })
  band(m,glint,.049*w,split?'cf8261':'735267',leather,5)
 }
}
