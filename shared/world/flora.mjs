import {rng,limit,pathDistance,ground,bridgeAt,shoreline,settlements,zone,crag,steep} from './terrain.mjs'
import {highlandHunts} from './highroads.mjs'
import {isPool} from '../catalog/harvest.mjs'
import {garden} from './streets.mjs'
import {rooms} from './rooms.mjs'
import {buildings,npcs,waystones,landmarks} from './sites.mjs'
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
function reserve(x,z){
 const key=Math.floor(x/16)*1024+Math.floor(z/16)
 return reserves.get(key)?.some(v=>(v.x-x)**2+(v.z-z)**2<v.r)
}
// Enclose every painted leaf card at both detail levels, plus wind travel.
export const crownRadius=(s,pine,variant)=>s*(pine?4.21:variant===4?2.54:4.68)+.17
function rooted(x,z,s){
 const floor=ground(x,z)
 if(floor>22.1||steep(x,z))return false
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
 if(streetEdge(x,z)>crownRadius(s,false,v)&&pathDistance(x,z)>2.78+crownRadius(s,false,v)&&!occupied(x,z,s*2.35)&&ground(x,z)>-.19&&!npcs.some(n=>hypot(n.x-x,n.z-z)<3.1))plant(x,z,s,false,v)
}
for(let i=0;i<222000;i++){
 const span=i<80300?1160:limit*2+56
 const x=(rand()-.5)*span,z=(rand()-.5)*span
 if(i>=80300&&max(abs(x),abs(z))<=580||z>530)continue
 if(reserve(x,z)||bridgeAt(x,z,4)||shoreline(x,z)<8.6)continue
 const id=zone(x,z),scar=crag(x,z)
 const rock=rand()<.052+scar*.329
 const forest=[1,7,8,12,15].includes(id)
 const thicket=sin(x*.109)*cos(z*.083)+.52*cos(z*.14+x*.065)
 if(!rock&&thicket<-.14&&!forest&&rand()<.7)continue
 const pine=rand()<([7,8,9].includes(id)?.86:id===15||id===16?0:id===14?.13:forest?.5:.23)
 // Trees by a lane grow shorter. Keep a second margin for moving boughs.
 const path=pathDistance(x,z)
 const grove=!rock&&id>=14&&path>14&&thicket>.12&&sin(x*.048+z*.016)+cos(z*.057)>1.05
 const growth=grove?(id===15?2.19:1.66):1
 const s=rock?.53+rand()*1.97:Math.min((.75+rand()*(forest?1.18:.86))*growth,(path-3.34)/(pine?4.21:4.68))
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
