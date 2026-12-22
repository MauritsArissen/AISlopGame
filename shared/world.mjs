// Public world contract for simulation, fixtures and the offline art compiler.
export * from './world/terrain.mjs'
export * from './world/sites.mjs'
export {rooms,roomAt,indoors} from './world/rooms.mjs'
export {terraces,displays,overlooks,balustrades,platforms,stairPoint} from './world/terraces.mjs'
export {siege,monuments} from './world/capitals.mjs'
export {markets} from './world/markets.mjs'
export {couriers} from './world/post.mjs'
export * from './world/ecology.mjs'
export {trees,rocks} from './world/flora.mjs'
export {blocks,civic,lineOfSight,solid,streets,streetEdge} from './world/footprints.mjs'
import {limit,clamp,height,water,maxGrade,steep} from './world/terrain.mjs'
import {solid,solidAtFoot} from './world/footprints.mjs'

// Check rise per metre on each substep, including diagonals. A real jump
// can clear a rail, but never pulls a walker up a vertical bank.
export function walkable(x,z,u,v,feet=-Infinity){
 const base=height(x,z),next=height(u,v)
 if(next<=Math.max(base,feet)+.00001)return true
 return next<=base+Math.hypot(u-x,v-z)*maxGrade+.00001&&!steep((x+u)*.5,(z+v)*.5)
}
export function move(o,dx,dz,feet){
 const collides=feet===undefined?solid:(x,z)=>solidAtFoot(x,z,feet)
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.28))
 for(let i=0;i<n;i++){
  let x=clamp(o.x+dx/n,-limit,limit),z=clamp(o.z+dz/n,-limit,limit)
  if(x!==o.x&&!collides(x,o.z)&&walkable(o.x,o.z,x,o.z,feet))o.x=x
  if(z!==o.z&&!collides(o.x,z)&&walkable(o.x,o.z,o.x,z,feet))o.z=z
 }
}
export const speed=p=>(p.mounted?10.2:5.7)*(1+.05*p.talents[2]+(p.haste>0?.55:p.buffs?.tailwind?.15:0))*(p.buffs?.chill?.75:1)*(height(p.x,p.z)<water?.62:1)
