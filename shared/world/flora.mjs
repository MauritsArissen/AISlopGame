import {rng,limit,pathDistance,ground,bridgeAt,shoreline,settlements,zone,crag,steep} from './terrain.mjs'
import {isPool} from '../catalog/harvest.mjs'
import {rooms} from './rooms.mjs'
import {buildings,npcs,waystones,landmarks} from './sites.mjs'
import {nodes,spawns,bosses,scenery} from './ecology.mjs'
import {occupied,block} from './footprints.mjs'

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
for(const [x,z,s,v] of [
 [-5,13,.79,4],[5,18.9,.86,0],[-16,4.9,.82,2],[9.55,4.4,.74,3],
 [-15.65,-19,1.08,0],[-29.96,14,.88,2],[-12,-23,1.12,3],[16,-15.4,1.06,2],
 [9.18,30.23,.99,3],[-13.8,29.3,1.13,0],[-12.6,17,.75,1]
]){
 if(pathDistance(x,z)>2.78+crownRadius(s,false,v)&&!occupied(x,z,s*2.35)&&ground(x,z)>-.19&&!npcs.some(n=>hypot(n.x-x,n.z-z)<3.1))plant(x,z,s,false,v)
}
for(let i=0;i<80300;i++){
 const x=(rand()-.5)*(limit*2+56),z=(rand()-.5)*(limit*2+56)
 if(reserve(x,z)||bridgeAt(x,z,4)||shoreline(x,z)<8.6)continue
 const id=zone(x,z),scar=crag(x,z)
 const rock=rand()<.052+scar*.329
 const forest=[1,7,8,12,15].includes(id)
 const thicket=sin(x*.109)*cos(z*.083)+.52*cos(z*.14+x*.065)
 if(!rock&&thicket<-.14&&!forest&&rand()<.7)continue
 const pine=rand()<([7,8,9].includes(id)?.86:id===15||id===16?0:id===14?.13:forest?.5:.23)
 // Trees by a lane grow shorter. Keep a second margin for moving boughs.
 const path=pathDistance(x,z)
 const s=rock?.53+rand()*1.97:Math.min(.75+rand()*(forest?1.18:.86),(path-3.34)/(pine?4.21:4.68))
 if(!rock&&s<.667)continue
 const crown=rock?1.1*s:crownRadius(s,pine)
 const room=rock?crown:(pine?1.69:2.54)*s
 if(path<3.05+crown||occupied(x,z,room+1.))continue
 const y=ground(x,z)
 if(y<-.1||max(abs(ground(x+1.23,z)-y),abs(ground(x,z+1.23)-y))>(rock?1.32:.92))continue
 if(rock){
  rocks.push({x,z,s,yaw:rand()*6.28})
  block(x,z,s*1.35,s*1.35,1.05*s,true)
  keep(x,z,1.47+s)
 }else if(rooted(x,z,s))plant(x,z,s,pine)
}
