// The same indexed surface flows through the body, neck, feet and tail.
// Profiles trace the dorsal and ventral silhouette independently. A patch
// cut from that surface becomes the first edge loop of a limb.
import {TAU,T,chain,add,times,I} from '../../render/math.mjs'
import {feather,ease} from '../../render/weights.mjs'
import {Mesh} from '../../render/mesh.mjs'
import {Cage,inverseBind,paintWeights} from '../../render/cage.mjs'
import {surface,hue,ink,eye,shade,cream,band,stud,lock,hair} from '../people/sculpt.mjs'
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
 finish(paint,levels=1){
  const sculpture=this.c.finish(levels)
  if(this.soft)feather(sculpture,this.soft,.252,.199)
  sculpture.draw(this.m,paint)
  return {mesh:this.m,sculpture,joints:this.joints,bind:this.joints.map(p=>inverseBind(T(...p)))}
 }
}
// A lens and iris sit under a drawn upper lid. The canthi taper sharply
// into the cheek and brow. The eye follows the skull through every pose.
export function gaze(m,w,color,soft=false){
 const form=(k,h,z=0)=>[w*k*1.14,w*(h+.17*k),w*(.443*(1-k*k)-.18*h*h+z)]
 const high=k=>Math.pow(Math.max(0,1-k*k),.727)*(soft?.841:.578)
 const low=k=>-Math.pow(Math.max(0,1-k*k),.684)*.647
 surface(m,12,5,(u,v)=>{
  const k=2*u-1
  return form(k,(1-v)*low(k)+v*high(k))
 },(u,v)=>shade(color,.56+.52*(1-v)),eye)
 const ellipse=(x,y,r,d,color,z)=>surface(m,12,3,(u,v)=>{
  const a=u*TAU
  return form(x+r*v*sin(a),y+d*v*cos(a),z+.087*(1-v*v))
 },()=>color,eye)
 ellipse(-.034,-.012,.394,.53,'1e1625',.065)
 ellipse(-.223,.238,.139,.144,'fff8de',.161)
 ellipse(.297,-.277,.046,.069,cream,.133)
 for(const s of [-1,1])band(m,steps(11,(a)=>{
  const k=a*2-1;return [...form(k,s>0?high(k):low(k),.035),.49+.51*(1-k*k)]
 }),w*(s>0?.193:.102),'261a24',ink,6)
}
// Tufts taper to a single hooked tip. The rake of each ridge follows the
// grain of the hair or the barbs of the leading flight feather.
export function tuft(m,path,c,front=[0,0,1]){
 lock(m,path.map(([x,y,z,w])=>[x,y,z,w,w*.414]),c,front,hair)
}
