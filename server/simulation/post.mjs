import {couriers,walkers,dist,lineOfSight} from '../../shared/world.mjs'

// The long-distance post and the short Bellhaven rounds use one motion
// stream. Only the server advances them, including when someone hails a
// resident. Postal orders and their prices stay exclusive to the post.
export const startPost=()=>departures(couriers)
export const startRounds=()=>departures(walkers)
function departures(routes){
 return new Map(routes.map(n=>{
  const [x,z]=n.stops[1]
  return [n.id,{...n,next:1,direction:1,angle:n.stops[0][3]??Math.atan2(x-n.x,z-n.z),facing:n.stops[0][3],moving:false,wait:n.stops[0][2],customer:null}]
 }))
}

const turn=(n,angle,dt)=>{
 const diff=angle-n.angle
 n.angle=(n.angle+Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-7*dt)))%(2*Math.PI)
}
export function tickPost(realm,dt){
 walk(realm,realm.post,dt)
 walk(realm,realm.rounds,dt)
}
function walk(realm,routes,dt){
 for(const n of routes.values()){
  n.moving=false
  if(n.customer){
   const customer=realm.players.get(n.customer)
   if(customer?.hp&&dist(customer,n)<=5.3&&(n.counter-=dt)>0){
    if(dist(customer,n)>.2)turn(n,Math.atan2(customer.x-n.x,customer.z-n.z),dt)
    continue
   }
   n.customer=null
  }
  const [x,z,pause,facing]=n.stops[n.next]
  const dx=x-n.x,dz=z-n.z,d=Math.hypot(dx,dz)
  if(n.wait>0){
   n.wait=Math.max(0,n.wait-dt)
   if(n.wait<.7)turn(n,Math.atan2(dx,dz),dt)
   else if(n.facing!=null)turn(n,n.facing,dt)
   continue
  }
  const target=Math.atan2(dx,dz)
  turn(n,target,dt)
  if(Math.cos(target-n.angle)<.61)continue
  const t=d>0?Math.min(1,dt*(n.pace??1.63)/d):1
  n.moving=true
  n.x=t===1?x:n.x+dx*t;n.z=t===1?z:n.z+dz*t
  if(t===1){
   if(n.next===0||n.next===n.stops.length-1)n.direction*=-1
   n.next+=n.direction;n.wait=pause||0;n.facing=facing
  }
 }
}

export function hail(realm,p,id){
 const n=realm.post.get(id)||realm.rounds.get(id)
 if(!n||dist(p,n)>4.8||!lineOfSight(p,n))return
 n.customer=p.id;n.counter=36;n.moving=false
 return n
}
export function nearbyPost(realm,p){
 const rows=[]
 for(const list of [realm.post,realm.rounds])for(const n of list.values())if(dist(p,n)<55){
  rows.push([n.id,Math.round(n.x*100)/100,Math.round(n.z*100)/100,Math.round(n.angle*100)/100,n.moving])
 }
 return rows
}
