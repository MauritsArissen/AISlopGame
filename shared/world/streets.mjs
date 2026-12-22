// Build each settlement's footpaths from its real doors. A reverse flood
// from the public highway keeps the short paths around corners connected.
// The terrain, map and placement of furniture share these centre lines.
import {settlements,steep,ground,platformAt,pathDistance,dist,clamp} from './terrain.mjs'
import {rooms,indoors} from './rooms.mjs'
import {terraces,stairPoint} from './terraces.mjs'
import {buildings,waystones} from './sites.mjs'

const {min,max,floor,ceil,round}=Math

// The orchard and willow cuttings use the smaller, pollarded crown.
// North of the square the watch hill carries taller windbreaks. These are
// planting sites, rechecked against real canopies and all street edges.
export const garden=[
 [-9.5,-35.5,.7,1],[-22.75,-34.5,.64,3],[-6.5,-29.5,.69,4],[-28.5,-49,.82,4],
 [-4.5,-66.5,.91,4],[-19,-59,.73,0],[-29,-58.25,.89,2],
 [8,-27.75,.65,4],[13.75,-26.5,1.02,4],[25,-46,.64,4],[28,-59,.72,2],
 [39,-61,1.11,1],[38,-28.75,.64,2],[51.75,-27.5,.7,0],[63,-23,.72,2],
 [58,-41,.67,0],[66.25,-14.75,.91,3],[40.25,-18,.64,4],[33.25,-8.5,.63,4],
 [32.75,-4,.64,4],[59.75,-2.5,1,4],[59,34.25,.71,2],[52,50,1.12,3],
 [43.75,61.5,.68,2],[8,73,1.05,4],[-38,65,.66,0],[-43,56,.71,4],
 [-17,69,.65,4],[-6,57,.56,4],[-6.5,28.5,.58,4],[-21.5,32.75,.64,4],
 [28.5,15.75,.65,4],[25,32,.65,4],[-32,23,.57,4],[39,29.25,.67,4],
 [16,34,.68,4],[-20.25,17.75,.57,4],[-7.5,10.75,.51,4],[9,-9.25,.51,4],
 [-41,42.75,.62,4],[5.5,44.75,.57,4],[-10.25,-14.25,.57,4],[20.25,-2.5,.51,4]
]
function frontages(t){
 const list=[]
 const add=(id,a,b,width)=>list.push({id,a,b,width})
 for(const r of rooms)if(t.remote?r===t.remote:r.town===t.id&&dist(r.approach,t)<t.r){
  const w=r.kind==='hall'?2.15:r.kind==='inn'?1.46:1.168
  add('door'+r.id,r.threshold,r.approach,w)
 }
 for(const s of terraces)if(s.town===t.id)add(s.id,stairPoint(s,0),stairPoint(s,-1.34),1.69)
 for(const s of waystones)if(s.kind===t.id)add(s.id,s,s,1.37)
 for(const [kind,x,z,q,,d] of buildings)if(kind==='stall'&&(t.remote?x===t.x&&z===t.z:dist({x,z},t)<t.r)){
  const p={x:x+Math.sin(q*Math.PI/2)*(d/2+1.41),z:z+Math.cos(q*Math.PI/2)*(d/2+1.41)}
  add('stall'+x+','+z,p,p,1.22)
 }
 return list
}

function plan(t,blocked){
 const r=ceil(t.r)+2,N=r*2+1,area=N*N
 const queue=[],distance=new Uint16Array(area).fill(65535),next=new Int32Array(area).fill(-1)
 const cost=new Uint8Array(area)
 const x0=round(t.x)-r,z0=round(t.z)-r
 const at=(x,z)=>x-x0+N*(z-z0),place=i=>({x:x0+i%N,z:z0+floor(i/N)})
 function update(i,d,j){
  if(distance[i]<=d)return
  distance[i]=d;next[i]=j
  const q=queue[d]??(queue[d]=[])
  q.push(i)
 }
 const open=(x,z,r)=>!blocked(x,z,r)&&!platformAt(x,z,r)&&!indoors(x,z)&&
  (t.id!=='haven'||garden.every(([a,b,s])=>(x-a)**2+(z-b)**2>(s*2.091+r)**2))
 for(let z=1;z<N-1;z++)for(let x=1;x<N-1;x++){
  const i=x+z*N,u=x+x0,v=z+z0
  if(!open(u,v,.62)||(t.remote&&ground(u,v)<.04)||steep(u,v))continue
  cost[i]=open(u,v,1.39)?1:open(u,v,.986)?5:14
  if(pathDistance(u,v)<1)update(i,0,-1)
 }
 for(let d=0;d<queue.length;d++){
  if(!queue[d])continue
  for(const i of queue[d]){
   if(distance[i]<d)continue
   for(const a of [-1,0,1])for(const b of [-N,0,N]){
    const j=i+a+b
    if(!cost[j]||j===i||a&&b&&(!cost[i+a]||!cost[i+b]))continue
    update(j,d+(a&&b?14:10)+cost[j],i)
   }
  }
 }
 function join(a,b,margin=.693){
  const n=ceil(dist(a,b)/.215)
  for(let i=0;i<=n;i++){
   const k=i/(n||1)
   if(!open(a.x+(b.x-a.x)*k,a.z+(b.z-a.z)*k,margin))return false
  }
  return true
 }
 const streets=[]
 for(const {id,a,b,width} of frontages(t)){
  // The door sill or the first stair is aligned exactly. The closest
  // open cell is usually also a clear route around the next corner.
  const trail=[{x:a.x,z:a.z}]
  if(dist(a,b)>.1)trail.push({x:b.x,z:b.z})
  const near=[]
  for(let x=round(b.x)-2;x<=round(b.x)+2;x++)for(let z=round(b.z)-2;z<=round(b.z)+2;z++){
   const i=at(x,z)
   if(x<x0||x>=x0+N||i<0||i>=area||distance[i]===65535||!join(b,{x,z},.409))continue
   near.push([distance[i]+dist(b,{x,z})*19,i])
  }
  near.sort((a,b)=>a[0]-b[0])
  if(!near.length)throw Error('Missing approach to '+id+' in '+t.id)
  const points=[]
  for(let i=near[0][1];i!==-1;i=next[i]){
   if(!Number.isInteger(i)||points.length>area)throw Error('Invalid street at '+id)
   points.push(place(i))
  }
  for(let k=0;k<points.length;){
   const head=trail.at(-1)
   let j=points.length-1
   while(j>k&&!join(head,points[j],.991))j--
   if(dist(head,points[j])>.04)trail.push(points[j])
   k=j+1
  }
  streets.push({id,town:t.id,width,trail})
 }
 return streets
}

export function linkStreets(blocked){
 const outliers=rooms.filter(r=>!settlements.some(t=>t.id===r.town&&dist(r.approach,t)<t.r))
 for(const [kind,x,z] of buildings)if(kind==='stall'&&!settlements.some(t=>dist(t,{x,z})<t.r)){
  outliers.push({id:'stall'+x+','+z,x,z})
 }
 const districts=[...settlements,...outliers.map(r=>({...r,r:22,id:'remote'+r.id,remote:r}))]
 const streets=districts.flatMap(t=>plan(t,blocked)),bins=new Map()
 for(const {width,trail} of streets)for(let k=1;k<trail.length;k++){
  const {x,z}=trail[k-1],b=trail[k],dx=b.x-x,dz=b.z-z
  const line={x,z,width,dx,dz,inv:1/(dx*dx+dz*dz)}
  for(let i=floor((min(x,b.x)-8)/16);i<=floor((max(x,b.x)+8)/16);i++)
   for(let j=floor((min(z,b.z)-8)/16);j<=floor((max(z,b.z)+8)/16);j++){
    const key=i*1024+j
    if(!bins.has(key))bins.set(key,[])
    bins.get(key).push(line)
   }
 }
 const none=[]
 function streetEdge(x,z){
  const near=bins.get(floor(x/16)*1024+floor(z/16))||none
  let d=99
  for(const s of near){
   const a=x-s.x,b=z-s.z,k=clamp((a*s.dx+b*s.dz)*s.inv,0,1)
   d=min(d,Math.sqrt((a-s.dx*k)**2+(b-s.dz*k)**2)-s.width)
  }
  return d
 }
 return {streets,streetEdge}
}
