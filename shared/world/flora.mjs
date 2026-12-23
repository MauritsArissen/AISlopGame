import {rng,bounds,width,depth,pathDistance,ground,bridgeAt,shoreline,settlements,zone,crag,steep} from './terrain.mjs'
import {highlandHunts} from './highroads.mjs'
import {isPool} from '../catalog/harvest.mjs'
import {garden} from './streets.mjs'
import {rooms} from './rooms.mjs'
import {buildings,npcs,waystones,landmarks} from './sites.mjs'
import {sites} from './atlas.mjs'
import {localPoint} from './plan.mjs'
import {lairFacing} from './lairs.mjs'
import {nodes,spawns,bosses,scenery} from './ecology.mjs'
import {occupied,block,streetEdge} from './footprints.mjs'

const rand=rng(476249),{abs,hypot,sin,cos,max}=Math
export const trees=[],rocks=[]
const reserves=new Map()
function keep(x,z,r){
 for(let i=Math.floor((x-r)/16);i<=Math.floor((x+r)/16);i++){
  for(let j=Math.floor((z-r)/16);j<=Math.floor((z+r)/16);j++){
   const k=i*1024+j
   if(!reserves.has(k))reserves.set(k,[])
   reserves.get(k).push({x,z,r:r*r})
  }
 }
}
for(const [,x,z] of highlandHunts)keep(x,z,17)
for(const p of [...npcs,...waystones,...landmarks])keep(p.x,p.z,3.54)
for(const p of rooms)keep(p.approach.x,p.approach.z,5.2)
for(const p of scenery)keep(p.x,p.z,p.w*.5+4.16)
for(const p of nodes)keep(p.x,p.z,isPool(p.kind)?7.28:2.79)
for(const p of spawns)keep(p.x,p.z,bosses.includes(p.type)?10:2.74)
for(const [kind,x,z,,w,d] of buildings)keep(x,z,Math.max(w,d)*.5+(kind==='ruin'||kind==='gate'?6:4.7))
for(const p of settlements)keep(p.x,p.z,p.r)
// Anything worth finding stands in a clearing, with a gap towards the road.
for(const spot in lairFacing){
 const a=sites[spot],view={x:a.x,z:a.z,q:lairFacing[spot]}
 keep(a.x,a.z,a.r+5.5)
 for(let v=a.r;v<a.r+29;v+=5){const p=localPoint(view,0,v);keep(p.x,p.z,9.2)}
}
function reserve(x,z){
 const key=Math.floor(x/16)*1024+Math.floor(z/16)
 return reserves.get(key)?.some(v=>(v.x-x)**2+(v.z-z)**2<v.r)
}
// Enclose every painted leaf card at both detail levels, plus wind travel.
export const crownRadius=(s,pine,variant)=>s*(pine?4.21:variant===4?2.54:4.68)+.17
function rooted(x,z,s){
 const floor=ground(x,z)
 if(floor>51||steep(x,z))return false
 for(let i=0;i<8;i++){
  const angle=i*Math.PI/4
  if(abs(ground(x+s*.88*sin(angle),z+s*.88*cos(angle))-floor)>s*.55)return false
 }
 return true
}
function plant(x,z,s,pine,variant=Math.floor(rand()*4)){
 trees.push({x,z,s,pine,yaw:rand()*6.28,variant})
 block(x,z,.83*s,.83*s,4.2*s,true)
 keep(x,z,3.33+.94*s)
}
// The pruned garden trees are smaller and intentionally closer to paths.
for(const [x,z,s,v] of garden){
 if(streetEdge(x,z)>crownRadius(s,false,v)&&pathDistance(x,z)>2.78+crownRadius(s,false,v)&&!occupied(x,z,crownRadius(s,false,v))&&rooted(x,z,s)&&ground(x,z)>-.19&&!npcs.some(n=>hypot(n.x-x,n.z-z)<3.1))plant(x,z,s,false,v)
}
// Dense oak cover follows the diagonal isthmus. Open grassland has
// separate belts of orchard, windbreak and exposed hillside. Small ripples
// in the canopy are independent of larger gaps that frame the skyline.
for(let i=0;i<331000;i++){
 const x=bounds.west+rand()*width,z=bounds.north+rand()*depth
 if(shoreline(x,z)<8.6||reserve(x,z)||bridgeAt(x,z,7))continue
 const id=zone(x,z)
 const woods=id===15||id===12,alpine=id===8||id===9||id===17
 const belt=sin(x*.027+z*.016)+cos(z*.03-x*.014)+.52*cos(z*.051+x*.044)
 const thicket=sin(x*.109)*cos(z*.083)+.52*cos(z*.14+x*.065)
 const rockRoll=rand()
 const exposed=alpine&&id!==9?.16:id===16?.18:.058
 const rock=rockRoll<exposed||rockRoll<exposed+.29&&rockRoll<exposed+crag(x,z)*.29
 if(!rock){
  const density=woods?.89+thicket*.22:alpine?.36:id===16?.026:id===13?.074:id===1?.7:.21
  if(rand()>density+(thicket*.12+belt*.25)*(id===16?.19:1))continue
 }
 const pine=rand()<(alpine?.95:id===7?.64:woods?.043:id===14?.13:id===16||id===13?0:.19)
 const path=pathDistance(x,z)
 const growth=woods?1.31+max(0,belt)*.36:alpine?1.15:id===14?1.18:.97
 const s=rock?.53+rand()*1.97:Math.min((.79+rand()*(woods?1.12:.87))*growth,(path-3.34)/(pine?4.21:4.68))
 if(!rock&&s<.667)continue
 const crown=rock?1.1*s:crownRadius(s,pine)
 const room=rock?crown:(pine?1.69:2.54)*s
 if(path<3.05+crown||streetEdge(x,z)<crown+.31||occupied(x,z,room+1.))continue
 const y=ground(x,z)
 if(y<-.1||max(abs(ground(x+1.23,z)-y),abs(ground(x,z+1.23)-y))>(rock?1.32:.92))continue
 if(rock){
  rocks.push({x,z,s,yaw:rand()*6.28})
  block(x,z,s*1.35,s*1.35,1.05*s,true)
  keep(x,z,1.47+s)
 }else if(rooted(x,z,s))plant(x,z,s,pine)
}
