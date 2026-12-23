// The way down. A hero who steps under the bowed heads of the two founders,
// into the light below the cliff, stands on the stair of Tollgrave.
import {local,zones} from './atlas.mjs'
import {localPoint} from './plan.mjs'
const {hypot,sin,cos,min,max}=Math

const [x,z]=local('lychgate')
export const gate={x,z,q:0}
export const door={...localPoint(gate,0,-3.1),r:1.5,outside:{...localPoint(gate,0,3.4),angle:0}}

// Nothing has flowered around the gate since it was shut. Its yard has an
// air, a soil and a light of its own, which the client treats as one more
// province. The map and the realm still count it to the country around it.
export const yard={index:zones.length,zone:['The Lych Gate',x,z,'#9fb6dc'],grade:'5–8',reach:33}
const middle=localPoint(gate,0,4)
export const inYard=(a,b,slack=0)=>{
 const u=a-middle.x,v=b-middle.z
 return hypot(u,v)<yard.reach+slack+1.9*sin(u*.31+v*.12)+1.5*cos(v*.37-u*.16)
}
// Mourners wore a way from the road to the door. Nobody mends it any more.
export const way=[[0,-3.4],[0,4],[-.3,9],[-1.1,14],[-2,19],[-2.6,23.4]]
const steps=way.map(([u,v])=>localPoint(gate,u,v))
export function wayDistance(a,b){
 let best=1e9
 for(let i=1;i<steps.length;i++){
  const p=steps[i-1],q=steps[i],dx=q.x-p.x,dz=q.z-p.z
  const t=max(0,min(1,((a-p.x)*dx+(b-p.z)*dz)/(dx*dx+dz*dz)))
  best=min(best,hypot(a-p.x-dx*t,b-p.z-dz*t))
 }
 return best
}
