// Public world contract for simulation, fixtures and the offline art compiler.
export * from './world/terrain.mjs'
export * from './world/sites.mjs'
export {roofs,roofAt} from './world/roofs.mjs'
import {buffs} from './classes.mjs'
import {roofAt} from './world/roofs.mjs'
export {rooms,roomAt,indoors} from './world/rooms.mjs'
export {terraces,displays,overlooks,balustrades,platforms,stairPoint} from './world/terraces.mjs'
export {siege,monuments} from './world/capitals.mjs'
export {outbuildings} from './world/outbuildings.mjs'
export {markets} from './world/markets.mjs'
export {couriers} from './world/post.mjs'
export {quay} from './world/bellhaven/quay.mjs'
export {paddock} from './world/bellhaven/grounds.mjs'
export {walkers} from './world/strolls.mjs'
export * from './world/ecology.mjs'
export {trees,rocks} from './world/flora.mjs'
export {blocks,civic,lineOfSight,solid,streets,streetEdge} from './world/footprints.mjs'
export {vault,inVault,halls,gates,hallAt} from './world/tollgrave.mjs'
import {bounds,deepWater,clamp,height,water,maxGrade,steep} from './world/terrain.mjs'
import {solid,solidAtFoot} from './world/footprints.mjs'
import {barring} from './world/tollgrave.mjs'

// Check rise per metre on each substep, including diagonals. A real jump
// can clear a rail, but never pulls a walker up a vertical bank.
export function walkable(x,z,u,v,feet=-Infinity){
 const base=height(x,z),next=height(u,v)
 if(next<=deepWater&&next<base)return false
 if(next<=Math.max(base,feet)+.00001)return true
 return next<=base+Math.hypot(u-x,v-z)*maxGrade+.00001&&!steep((x+u)*.5,(z+v)*.5)
}
export function move(o,dx,dz,feet){
 // Step along a roof only from an already supported position. A
 // vertical gable or a chimney cannot pull somebody up from the street.
 const step=(x,z)=>{
  if(o.x===x&&o.z===z)return
  // A portcullis holds back everyone who is not already under it.
  if(o.barred&&barring(o.barred,x,z)&&!barring(o.barred,o.x,o.z))return
  if(feet===undefined){
   if(solid(x,z))return
  }else if(solidAtFoot(x,z,feet,true))return
  if(!walkable(o.x,o.z,x,z,feet))return
  if(feet!==undefined){
   const b=roofAt(x,z)
   if(b&&feet>=b.bottom-.015){
    const a=roofAt(o.x,o.z)
    if(a&&Math.abs(feet-a.top)<.021&&Math.abs(b.top-a.top)<=Math.hypot(x-o.x,z-o.z)*1.85+.015)feet=b.top
    else if(feet+.015<b.top)return
   }
  }
  o.x=x;o.z=z
 }
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.28))
 for(let i=0;i<n;i++){
  step(clamp(o.x+dx/n,bounds.west,bounds.east),o.z)
  step(o.x,clamp(o.z+dz/n,bounds.north,bounds.south))
 }
 return feet
}
// Talents and temporary effects set the pace. The strongest quickening wins,
// and the realm sends the result so prediction never has to guess.
export const pace=p=>{
 let quick=0,free=false,slow=1
 for(const id in p.buffs){
  const kind=buffs[id],force=p.force?.[id]
  if(!kind)continue
  if(kind.still)return 0
  if(kind.free)free=true
  // Hooves need open sky.
  if(kind.shape!=='stag'||!p.delve)quick=Math.max(quick,force?.speed??kind.speed??0)
  slow*=1-(force?.slow??kind.slow??0)
  if(kind.fade&&!p.gifts?.softsoles)slow*=.82
 }
 if(p.buffs?.chill)slow*=.75
 return (1+(p.mods?.speed||0)/100+quick)*(free?1:slow)*(p.swift||1)
}
// Walking backwards is slower than running. The client predicts the same.
export const backpedal=.643
export const speed=p=>(p.mounted?10.2:5.7)*pace(p)*(height(p.x,p.z)<water?.62:1)
