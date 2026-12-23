// The fitting room. Every garment is drawn once, on a tailor's dummy in its
// rest pose. From there it is carried to the person who wears it: moved along
// with the body beneath it, bent around the curve of that body, and made to
// move with the skin wherever it lies close. Each point keeps its place above
// the dummy, so layers stay in order and a tucked rim stays tucked.
import {point,norm,cross,sub,dot,times} from '../../render/math.mjs'
import {inverseBind,paintWeights,encode} from '../../render/cage.mjs'
import {ease} from '../../render/weights.mjs'
import {stride} from '../../render/mesh.mjs'
import {restFrames,figure,dummy} from './body.mjs'

const {exp,floor,hypot,max,min,round}=Math
const frames=restFrames(dummy)

// Skin around a garment. An arm never answers for the ribs beside it.
const zones={
 trunk:(cut,name)=>cut==='chest'||cut==='pants'&&name==='seat'||cut==='shirt'&&name==='yoke',
 cape:(cut,name)=>cut==='chest'||cut==='shirt'||cut==='pants'&&name==='seat',
 skirt:(cut,name)=>cut==='chest'||cut==='pants',
 armL:(cut,name,x)=>(cut==='shirt'||cut==='hands')&&x<0,armR:(cut,name,x)=>(cut==='shirt'||cut==='hands')&&x>0,
 legL:(cut,name,x)=>(cut==='pants'||cut==='feet')&&x<.001,legR:(cut,name,x)=>(cut==='pants'||cut==='feet')&&x>-.001
}
const cell=.06
const hash=(x,y,z)=>floor(x/cell)+64+128*(floor(y/cell)+64)+16384*(floor(z/cell)+64)
class Skin{
 constructor(sculpture,zone){
  const {v,faces}=sculpture,ids=new Set()
  for(const {group,vertices} of faces){
   const [cut,name]=group.split(':')
   const x=vertices.reduce((n,i)=>n+v[i].pos[0],0)/vertices.length
   if(zones[zone](cut,name,x))for(const i of vertices)ids.add(i)
  }
  this.v=v;this.cells=new Map();this.known=new Map()
  for(const i of ids){
   const key=hash(...v[i].pos)
   if(!this.cells.has(key))this.cells.set(key,[])
   this.cells.get(key).push(i)
  }
 }
 // The nearest patch of skin, each vertex with a share that fades smoothly.
 around([x,y,z],spread=.026){
  let best=Infinity
  const seen=[]
  for(let r=0;r<9;r++){
   if((r-1)*cell>best+spread*2.2)break
   for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++)for(let c=-r;c<=r;c++){
    if(max(a<0?-a:a,b<0?-b:b,c<0?-c:c)!==r)continue
    const list=this.cells.get(hash(x+a*cell,y+b*cell,z+c*cell))
    if(list)for(const i of list){
     const [u,v,w]=this.v[i].pos,d=hypot(u-x,v-y,w-z)
     if(d<best)best=d
     seen.push([i,d])
    }
   }
  }
  let total=0
  const near=[],wide=spread*(1+best*7)
  for(const [i,d] of seen){
   const t=(d-best)/wide
   if(t<2.2){const w=exp(-t*t*1.6);near.push([i,w]);total+=w}
  }
  for(const n of near)n[1]/=total
  return {near,distance:best}
 }
 // Height above a smooth plane through the skin, and which way is out.
 above(p){
  const {near}=this.around(p,.016),n=[0,0,0]
  let h=0
  for(const [i,w] of near){
   const {pos,normal}=this.v[i]
   h+=w*(normal[0]*(p[0]-pos[0])+normal[1]*(p[1]-pos[1])+normal[2]*(p[2]-pos[2]))
   for(let j=0;j<3;j++)n[j]+=w*normal[j]
  }
  const size=hypot(...n)||1
  return {h:h/size,n:n.map(v=>v/size),near}
 }
 // The dummy meets the same garments again for every person.
 recall(p,key){
  let out=this.known.get(key)
  if(!out){
   if(this.known.size>150000)this.known.clear()
   this.known.set(key,out={near:this.around(p).near,h:this.above(p).h})
  }
  return out
 }
}
const skins=new Map()
export function skinOf(sculpture,zone){
 if(!skins.has(sculpture)){
  if(skins.size>18)for(const k of skins.keys())if(k!==figure(dummy)){skins.delete(k);break}
  skins.set(sculpture,{})
 }
 return skins.get(sculpture)[zone]??=new Skin(sculpture,zone)
}
const spot=p=>round(p[0]*2e4)+','+round(p[1]*2e4)+','+round(p[2]*2e4)

// Finish the vertices drawn since `start` and the triangles since `first`.
// They stand in the dummy's rest pose. `bones` names the influences a piece
// was designed with, `follow` how much of the skin's own it takes over.
function tailor(m,a,start,first,zone,bones,{follow=1,margin=.004,snug=0}={}){
 const from=skinOf(figure(dummy),zone),to=skinOf(figure(a),zone)
 const memo=new Map()
 const carry=p=>{
  const key=spot(p)
  let out=memo.get(key)
  if(out)return out
  const {near,h:over}=from.recall(p,key),q=[...p]
  for(const [i,w] of near)for(let j=0;j<3;j++)q[j]+=w*(to.v[i].pos[j]-from.v[i].pos[j])
  const {h,n,near:skin}=to.above(q)
  // Rims dip below the skin on purpose. What rests on it keeps a small gap.
  // Hanging cloth and the far side of a solid piece only follow loosely.
  // Press out the air between the layers without changing their order.
  const drop=snug*max(0,min(over,.06)-.006)*(1-ease((over-.12)/.13)),low=over-drop
  const wanted=low>0?hypot(low,margin*ease(low/.003)):low
  const near1=1-ease((Math.abs(over)-.07)/.07),rise=(wanted-h)*near1-drop*(1-near1)
  for(let j=0;j<3;j++)q[j]+=n[j]*rise
  out={p:q,h:h+rise,skin}
  memo.set(key,out)
  return out
 }
 const at=i=>m.v.slice(i*stride,i*stride+3)
 // Bend wide faces: halve an edge while its middle would leave the curve
 // that its two ends follow. Both faces along an edge decide alike.
 for(let pass=0;pass<2;pass++){
  const split=new Map(),tris=m.idx.splice(first)
  const middle=(i,j)=>{
   const p=at(i),q=at(j),x=spot(p),y=spot(q),key=x<y?x+'|'+y:y+'|'+x
   if(!split.has(key)){
    const d=hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])
    let need=false
    if(d>.045){
     const u=carry(p),v=carry(q)
     if(u.h>0&&v.h>0&&min(u.h,v.h)<.05){
      const mid=[0,1,2].map(k=>(u.p[k]+v.p[k])/2),{h}=to.above(mid)
      need=(u.h+v.h)/2-h>min(.004,.0015+min(u.h,v.h)*.5)
     }
    }
    split.set(key,need)
   }
   return split.get(key)
  }
  const cuts=new Map(),half=(i,j)=>{
   const key=i<j?i*1048576+j:j*1048576+i
   if(!cuts.has(key)){
    cuts.set(key,m.v.length/stride)
    const u=m.v.slice(i*stride,i*stride+stride),v=m.v.slice(j*stride,j*stride+stride)
    m.v.push(...u.map((n,k)=>k===11||k>11?n:(n+v[k])/2))
   }
   return cuts.get(key)
  }
  let changed=false
  for(let t=0;t<tris.length;t+=3){
   const [i,j,k]=tris.slice(t,t+3),x=middle(i,j),y=middle(j,k),z=middle(k,i),n=x+y+z
   if(!n){m.idx.push(i,j,k);continue}
   changed=true
   const a=x&&half(i,j),b=y&&half(j,k),c=z&&half(k,i)
   if(n===3)m.idx.push(i,a,c,a,j,b,c,b,k,a,b,c)
   else if(n===1)m.idx.push(...(x?[i,a,k,a,j,k]:y?[i,j,b,i,b,k]:[i,j,c,c,j,k]))
   else m.idx.push(...(!x?[c,b,k,i,j,b,i,b,c]:!y?[i,a,c,a,j,k,a,k,c]:[a,j,b,i,a,b,i,b,k]))
  }
  if(!changed)break
 }
 // Bend the whole piece, then light it from its new shape. Creases that were
 // sharp on the table stay sharp.
 const count=m.v.length/stride,normals=new Map(),name=new Array(count)
 for(let i=start/stride;i<count;i++){
  const o=i*stride,p=at(i),n=m.v.slice(o+3,o+6)
  name[i]=spot(p)+'/'+n.map(v=>round(v*20)).join()
  normals.set(name[i],[0,0,0])
  const {p:q,h,skin}=carry(p),own=bones(p,m.v[o+12]),weights={}
  const share=follow*(1-ease((h-.028)/.05))
  for(const [j,w] of Object.entries(own))weights[j]=w*(1-share)
  if(share)for(const [i,w] of skin)for(const [j,u] of Object.entries(to.v[i].weights))weights[j]=(weights[j]||0)+w*u*share
  for(let j=0;j<3;j++)m.v[o+j]=q[j]
  ;[m.v[o+12],m.v[o+13]]=encode(weights)
 }
 for(let t=first;t<m.idx.length;t+=3){
  const [i,j,k]=m.idx.slice(t,t+3),p=at(i)
  let n=cross(sub(at(j),p),sub(at(k),p))
  const old=[0,1,2].map(d=>m.v[i*stride+3+d]+m.v[j*stride+3+d]+m.v[k*stride+3+d])
  if(dot(n,old)<0)n=times(n,-1)
  for(const v of [i,j,k]){const s=normals.get(name[v]);for(let d=0;d<3;d++)s[d]+=n[d]}
 }
 for(let i=start/stride;i<count;i++){
  const n=normals.get(name[i]),size=hypot(...n)
  if(size>1e-9)for(let d=0;d<3;d++)m.v[i*stride+3+d]=n[d]/size
 }
}
// Move drawn vertices from the space of a bone to the dummy and back.
function pose(m,start,mat){
 for(let i=start;i<m.v.length;i+=stride){
  const p=point(mat,m.v.slice(i,i+3)),n=norm(point(mat,m.v.slice(i+3,i+6),0))
  for(let j=0;j<3;j++){m.v[i+j]=p[j];m.v[i+j+3]=n[j]}
 }
}
const snug=[.15,.3,0,.22,.35,.2,.22,.35,.2,.35,.4,.15,.35,.4,.15]
export function fit(m,a,bone,draw,options){
 const start=m.v.length,first=m.idx.length
 m.part(bone,draw)
 if(start===m.v.length)return
 const rest=frames[bone],local=inverseBind(rest)
 pose(m,start,rest)
 // The point along the original limb decides how much the adjoining bone
 // pulls on it. Metallic faces retain one rigid centre between seams.
 const mix=(other,k)=>paintWeights(bone,other,k)
 const zone=bone<2?'trunk':(bone<9?'arm':'leg')+(Math.floor(bone/3)%2?'L':'R')
 tailor(m,a,start,first,zone,p=>{
  const [x,y]=point(local,p)
  switch(bone){
   case 0: return mix(1,.065+.462*ease((y+.096)/.152))
   case 1:{
    if(y<.216)return mix(0,.62*ease((.216-y)/.218))
    if(y>.53)return mix(2,.27*ease((y-.53)/.095))
    return mix(x<0?3:6,.195*ease((Math.abs(x)-.15)/.126)*ease((y-.245)/.14))
   }
   case 3:case 6:{
    const inward=(bone===3?x:-x)
    return mix(1,.51*ease((inward+.028)/.174)*ease((y+.166)/.184))
   }
   case 4:case 7:
    return y>-.14?mix(bone-1,.37*ease((y+.106)/.127)):mix(bone+1,.34*ease((-y-.219)/.103))
   case 9:case 12:
    return y>-.21?mix(0,.43*ease((y+.17)/.189)):mix(bone+1,.39*ease((-y-.33)/.124))
   case 10:case 13:
    return y>-.21?mix(bone-1,.45*ease((y+.068)/.097)):mix(bone+1,.29*ease((-y-.339)/.108))
   default: return {[bone]:1}
  }
 },{snug:snug[bone],...options})
}
// Cloth that hangs from a bone of its own keeps that bone. `frame` is where
// the bone stands on the resting body.
export function drape(m,a,zone,frame,draw,options){
 const start=m.v.length,first=m.idx.length
 draw()
 if(start===m.v.length)return
 pose(m,start,frame)
 tailor(m,a,start,first,zone,(p,bone)=>({[bone]:1}),{follow:0,...options})
 const back=inverseBind(frame)
 for(let i=start;i<m.v.length;i+=stride){
  const p=point(back,m.v.slice(i,i+3)),n=norm(point(back,m.v.slice(i+3,i+6),0))
  for(let j=0;j<3;j++){m.v[i+j]=p[j];m.v[i+j+3]=n[j]}
 }
}
