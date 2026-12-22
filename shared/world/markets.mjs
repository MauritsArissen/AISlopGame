// Each awning and its goods have a place in the town's economy. Merchants
// stand on the public side, clear of the counter and the lane junction.
import {buildings} from './buildings.mjs'
import {dist,settlements} from './terrain.mjs'

const stock={
 sleet:['paper'],firn:['rope'],chord:['paper'],brass:['spice'],
 haven:['fruit','paper','dyes'],cross:['honey'],marsh:['roots'],kiln:['gems'],
 lantern:['catch','fruit'],tide:['catch','rope'],veil:['roots'],penny:['honey'],
 rookery:['catch'],moss:['dyes'],rose:['roses','dyes','paper'],arbor:['roots','honey'],
 silk:['gems','spice','dyes'],fox:['rope'],lion:['gems'],reed:['catch'],field:['roots','rope']
}
const serial={}
export const markets=buildings.filter(a=>a[0]==='stall').map(([,x,z,q,w,d])=>{
 const town=settlements.find(t=>dist(t,{x,z})<t.r+4)?.id||'field'
 const number=serial[town]||0
 serial[town]=number+1
 const kind=stock[town]?.[number]
 if(!kind)throw Error('Missing market stock in '+town)
 const dx=Math.round(Math.sin(q*Math.PI/2)),dz=Math.round(Math.cos(q*Math.PI/2))
 const stand={x:x+dx*(d/2+1.068),z:z+dz*(d/2+1.068)}
 return {id:town+'-'+kind,town,x,z,q,w,d,kind,stand}
})
