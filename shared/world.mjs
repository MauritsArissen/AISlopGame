// Public world contract for simulation, fixtures and the offline art compiler.
export * from './world/terrain.mjs'
export * from './world/sites.mjs'
export * from './world/ecology.mjs'
export {trees,rocks} from './world/flora.mjs'
export {blocks,lineOfSight,solid} from './world/footprints.mjs'
import {limit,clamp,height,water} from './world/terrain.mjs'
import {solid,solidAtFoot} from './world/footprints.mjs'

export function move(o,dx,dz,feet){
 const collides=feet===undefined?solid:(x,z)=>solidAtFoot(x,z,feet)
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.28))
 for(let i=0;i<n;i++){
  let x=clamp(o.x+dx/n,-limit,limit),z=clamp(o.z+dz/n,-limit,limit)
  if(!collides(x,o.z))o.x=x
  if(!collides(o.x,z))o.z=z
 }
}
export const speed=p=>(p.mounted?10.2:5.7)*(1+.05*p.talents[2]+(p.haste>0?.55:p.buffs?.tailwind?.15:0))*(p.buffs?.chill?.75:1)*(height(p.x,p.z)<water?.62:1)

