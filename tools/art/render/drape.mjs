// Sample the final subdivided skin, including its painted joint weights.
// This keeps a fitted band on the body while a shoulder or neck turns.
import {add,sub,times,cross,dot,norm,I} from './math.mjs'
import {encode,skinRange} from './cage.mjs'
import {surface} from '../models/people/sculpt.mjs'

export function projector(sculpture,accept=()=>true){
 const triangles=[]
 for(const {vertices,group} of sculpture.faces){
  if(!accept(group,vertices))continue
  const at=i=>sculpture.v[vertices[i]]
  const a=at(0)
  for(let i=2;i<vertices.length;i++){
   const b=at(i-1),c=at(i),e=sub(b.pos,a.pos),f=sub(c.pos,a.pos)
   triangles.push([a,b,c,e,f,cross(e,f)])
  }
 }
 return ([x,y,z],direction)=>{
  // Short rays typically start inside the skin. Accept both windings.
  let nearest=Infinity,hit
  const d=norm(direction)
  for(const [a,b,c,e,f,n] of triangles){
   const det=-dot(d,n)
   if(Math.abs(det)<1e-10)continue
   const q=[x-a.pos[0],y-a.pos[1],z-a.pos[2]],t=dot(q,n)/det
   if(t<0||t>=nearest)continue
   const r=cross(q,d),u=dot(r,f)/det,v=-dot(r,e)/det
   if(u<-.00001||v<-.00001||u+v>1.00001)continue
   hit=[a,b,c,Math.max(0,u),Math.max(0,v)]
   nearest=t
  }
  if(!hit)throw Error('Missing clothing contact at '+[x,y,z]+' along '+direction)
  const [a,b,c,u,v]=hit,w=Math.max(0,1-u-v)
  const weights={}
  for(const [vertex,share] of [[a,w],[b,u],[c,v]]){
   for(const [id,value] of Object.entries(vertex.weights))weights[id]=(weights[id]||0)+share*value
  }
  const pos=add([x,y,z],times(d,nearest))
  const normal=norm(add(times(a.normal,w),add(times(b.normal,u),times(c.normal,v))))
  return {pos,normal,weights,offset(h){return add(pos,times(normal,h))}}
 }
}
export function drape(m,cols,rows,point,color,material,options){
 const first=m.v.length
 const pins=[]
 surface(m,cols,rows,(u,v,i,j)=>{
  const [hit,thickness]=point(u,v,i,j)
  pins.push(encode(hit.weights))
  return hit.offset(thickness)
 },color,material,options)
 for(let i=0;i<pins.length;i++){
  const at=first+i*14
  m.v[at+12]=pins[i][0]
  m.v[at+13]=pins[i][1]
 }
}
export function pin(m,contact,build){
 const first=m.v.length
 build(contact)
 skinRange(m,first,I(),()=>contact.weights)
}
