import {address} from './layout.mjs'
import {rooms,localPoint} from '../rooms.mjs'
import {markets} from '../markets.mjs'

export function workplace(id){
 const [plot,u,v]=address[id],r=rooms.find(r=>r.plot===plot)
 if(!r)throw Error('Missing Bellhaven address for '+id)
 return {...localPoint(r,u,v),angle:r.q*Math.PI/2+Math.atan2(-u,r.d/2-v),town:'haven',room:r.id}
}
export function counter(kind){
 const booth=markets.find(m=>m.id==='haven-'+kind)
 return {...booth.stand,town:'haven',angle:booth.q*Math.PI/2}
}
