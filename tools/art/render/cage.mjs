// Catmull–Clark control surfaces for bodies, soft goods and carved wood.
// Seam vertices stay welded through subdivision, normal generation and skin
// weighting. Only the final draw ranges split at changes of cloth or equipment.
import {add,sub,cross,dot,norm,point,times} from './math.mjs'

const blend=(points,amount=1/points.length)=>{
 const p={pos:[0,0,0],weights:{},light:0}
 for(const a of points)accumulate(p,a,amount)
 return p
}
function accumulate(p,a,t){
 for(let i=0;i<3;i++)p.pos[i]+=a.pos[i]*t
 p.light+=a.light*t
 for(const j in a.weights)p.weights[j]=(p.weights[j]||0)+a.weights[j]*t
}
export function paintWeights(i,j,u){
 return {[i]:1-u,[j]:u}
}
// Four 5-bit joint indices, three 8-bit weights and an implicit remainder.
// A negative wind value identifies a rest-space point. Both packed integers
// round trip exactly in f32, keeping the scenery on the 56-byte vertex format.
export function encode(weights){
 const w=Object.entries(weights).filter(([j,t])=>t>1e-6).sort((a,b)=>b[1]-a[1]||a[0]-b[0]).slice(0,4)
 const total=w.reduce((n,[,t])=>n+t,0)
 if(!total||w.some(([id,t])=>!(id>=0&&id<28&&Number.isFinite(t))))throw Error('Invalid joint influence')
 let ids=0,packed=0,left=255
 for(let k=0;k<4;k++){
  const [id,t]=w[k]||[0,0]
  ids+=Number(id)<<(5*k)
  const n=k===w.length-1?left:Math.min(left,Math.round(t*255/total))
  if(k<3)packed+=n<<(k*8)
  left-=n
 }
 return [ids,-1-packed]
}
export function inverseBind(mat){
 // Inverse of an orthogonal frame, allowing non-uniform bone scales.
 const b=Array(16).fill(0)
 b[15]=1
 for(let i=0;i<3;i++){
  const axis=mat.slice(4*i,4*i+3),d=dot(axis,axis)
  for(let j=0;j<3;j++)b[i+4*j]=axis[j]/d
  b[12+i]=-dot(axis,mat.slice(12,15))/d
 }
 return b
}
export function skinRange(m,start,mat,weights){
 // Dress an accessory on a moving surface while keeping the same bind space.
 for(let i=start;i<m.v.length;i+=14){
  const pos=point(mat,m.v.slice(i,i+3)),n=norm(point(mat,m.v.slice(i+3,i+6),0))
  const [ids,w]=encode(weights(pos,m.v[i+12]))
  for(let j=0;j<3;j++){m.v[i+j]=pos[j];m.v[i+j+3]=n[j]}
  m.v[i+12]=ids;m.v[i+13]=w
 }
}
const edgeId=(a,b)=>Math.min(a,b)*1048576+Math.max(a,b)
export class Cage{
 constructor(){this.v=[];this.faces=[]}
 vertex(pos,weights=0,light=1){
  if(typeof weights==='number')weights={[weights]:1}
  if(pos.length!==3||!pos.every(Number.isFinite)||!Number.isFinite(light))throw Error('Invalid control point')
  this.v.push({pos,weights,light})
  return this.v.length-1
 }
 face(vertices,group){
  if(vertices.length<3||new Set(vertices).size!==vertices.length)throw Error('Invalid '+group+' polygon')
  this.faces.push({vertices,group})
 }
 // Connect any two closed rings. Increases and decreases in edge count
 // become triangle fans interleaved with quads, then subdivide into quads.
 join(a,b,group,skip=()=>false){
  let i=0,j=0
  while(i<a.length||j<b.length){
   const di=(i+1)*b.length,dj=(j+1)*a.length
   const x=a[i%a.length],y=b[j%b.length],ni=a[(i+1)%a.length],nj=b[(j+1)%b.length]
   if(!skip(i,j))this.face(di===dj?[x,ni,nj,y]:di<dj?[x,ni,y]:[x,nj,y],typeof group==='function'?group(i,j):group)
   if(di<=dj)i++
   if(dj<=di)j++
  }
 }
 // Return a patch boundary, starting at its lower left and walking the rim.
 rim(rows,from,to,col,width){
  const loop=[]
  const at=(i,k)=>rows[i][(k+rows[i].length)%rows[i].length]
  for(let j=0;j<width;j++)loop.push(at(from,col+j))
  for(let i=from;i<to;i++)loop.push(at(i,col+width))
  for(let j=width;j>0;j--)loop.push(at(to,col+j))
  for(let i=to;i>from;i--)loop.push(at(i,col))
  return loop
 }
 topology(){
  const corners=this.v.map(()=>({faces:[],edges:[]})),edges=new Map()
  for(const [k,{vertices:f}] of this.faces.entries())for(let j=0;j<f.length;j++){
   const a=f[j],b=f[(j+1)%f.length],id=edgeId(a,b)
   corners[a].faces.push(k)
   if(!edges.has(id)){
    edges.set(id,{a,b,faces:[]})
    corners[a].edges.push(id);corners[b].edges.push(id)
   }
   edges.get(id).faces.push([k,a===edges.get(id).a?1:-1])
  }
  for(const e of edges.values())if(e.faces.length!==2)throw Error('Surface is open or non-manifold at '+[e.a,e.b]+', '+e.faces.map(([i])=>this.faces[i].group))
  return {corners,edges}
 }
 orient(){
  // Walk shared edges so mirrored limbs, palms, hocks and end caps all
  // have consistent winding. Require a single connected closed surface.
  const {edges}=this.topology(),sign=new Int8Array(this.faces.length)
  sign[0]=1
  const queue=[0]
  let volume=0
  for(const k of queue){
   const {vertices:f}=this.faces[k]
   for(let j=0;j<f.length;j++){
    const edge=edges.get(edgeId(f[j],f[(j+1)%f.length]))
    const [[a,s],[b,t]]=edge.faces,h=k===a?b:a,d=-s*t*sign[k]
    if(sign[h]&&sign[h]!==d)throw Error('Twisted patch '+this.faces[h].group)
    if(!sign[h]){sign[h]=d;queue.push(h)}
   }
   const a=this.v[f[0]].pos
   for(let i=2;i<f.length;i++)volume+=sign[k]*dot(a,cross(this.v[f[i-1]].pos,this.v[f[i]].pos))
  }
  if(queue.length!==this.faces.length)throw Error('Disconnected sculpt')
  for(const [i,f] of this.faces.entries())if(sign[i]*volume<0)f.vertices.reverse()
  return this
 }
 refine(){
  const {corners,edges}=this.topology(),out=new Cage()
  const fp=this.faces.map(f=>blend(f.vertices.map(i=>this.v[i])))
  out.v.push(...fp)
  for(const e of edges.values()){
   e.index=out.v.length
   out.v.push(blend([this.v[e.a],this.v[e.b],...e.faces.map(([i])=>fp[i])]))
  }
  for(const [i,c] of corners.entries()){
   const n=c.edges.length
   if(!n)continue // a control point excised when opening a patch
   if(n<3||c.faces.length!==n)throw Error('Non-manifold corner '+i)
   const p=blend([this.v[i]],(n-2)/n)
   for(const k of c.faces)accumulate(p,fp[k],1/(n*n))
   for(const edge of c.edges){
    const {a,b}=edges.get(edge)
    accumulate(p,this.v[a===i?b:a],1/(n*n))
   }
   c.index=out.v.length;out.v.push(p)
  }
  for(const [k,{vertices:f,group}] of this.faces.entries()){
   const es=f.map((a,i)=>edges.get(edgeId(a,f[(i+1)%f.length])).index)
   for(let j=0;j<f.length;j++)out.face([corners[f[j]].index,es[j],k,es.at(j-1)],group)
  }
  return out
 }
 finish(levels=1,sculpt){
  let out=this.orient()
  for(let i=0;i<levels;i++)out=out.refine()
  for(const v of out.v){
   if(sculpt)sculpt(v)
   v.normal=[0,0,0]
   v.binding=encode(v.weights)
  }
  // Angle-weighted normals prevent seams at valency changes.
  for(const {vertices:f} of out.faces)for(let i=0;i<f.length;i++){
   const a=out.v[f[i]],b=out.v[f[(i+1)%f.length]],c=out.v[f.at(i-1)]
   const x=norm(sub(b.pos,a.pos)),y=norm(sub(c.pos,a.pos))
   a.normal=add(a.normal,times(norm(cross(x,y)),Math.acos(Math.max(-1,Math.min(1,dot(x,y))))))
  }
  for(const v of out.v)v.normal=norm(v.normal)
  return out
 }
 draw(m,paint,accept=()=>true,weighted=true){
  const cache=new Map()
  for(const {vertices,group} of this.faces){
   if(!accept(group))continue
   if(!cache.has(group))cache.set(group,new Map())
   const previous=cache.get(group)
   const indices=vertices.map(i=>{
    if(previous.has(i))return previous.get(i)
    const v=this.v[i],[color,mat,uv]=paint(group,v)
    const [x,y,z]=v.pos
    const id=m.vertex(v.pos,v.normal,uv||[x+z*.31,y+z*.15],color,mat)
    if(weighted){m.v[id*14+12]=v.binding[0];m.v[id*14+13]=v.binding[1]}
    previous.set(i,id)
    return id
   })
   for(let i=2;i<indices.length;i++)m.tri(indices[0],indices[i-1],indices[i])
  }
 }
}
