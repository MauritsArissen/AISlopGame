// Dangers that live on the floor of a vault. A hazard is a shape with a
// clock: the client draws it and the realm judges it from the same numbers,
// so what you see is where it hurts. Times are seconds of the realm.
import {dist} from '../../shared/world.mjs'
import {hurt} from './impact.mjs'

const jump=.5
export function place(r,by,kind,{x=by.x,z=by.z,radius=2,wait=0,time=6,force=1,...rest}){
 const h={id:++r.marks,kind,x,z,radius,from:r.time+wait,until:r.time+wait+time,...rest,by,force,hit:new Map()}
 r.hazards.push(h)
 return h
}
// The part a client needs. Everything else stays with the realm.
const shown=['id','kind','x','z','radius','from','until','speed','reach','arms','turn','spin','dx','dz','target','other','title']
const tidy=n=>typeof n==='number'?Math.round(n*1000)/1000:n
export const visible=h=>Object.fromEntries(shown.filter(k=>h[k]!==undefined).map(k=>[k,tidy(h[k])]))

// The middle of a mark that follows somebody.
export function centre(r,h){
 const p=h.target&&r.players.get(h.target)
 return p?.hp?p:h
}
export const inside=(r,h,p)=>dist(p,centre(r,h))<h.radius
export function touches(h,p,now){
 const t=now-h.from,x=p.x-h.x,z=p.z-h.z,d=Math.hypot(x,z)
 switch(h.kind){
  case 'pool':return d<h.radius&&p.lift<.35
  // A wave of sound along the floor. Jump as it arrives.
  case 'ring':return Math.abs(d-t*h.speed)<h.radius&&p.lift<jump
  case 'roll':return Math.hypot(x-h.dx*h.speed*t,z-h.dz*h.speed*t)<h.radius
  case 'arms':{
   if(d<h.reach[0]||d>h.reach[1])return false
   for(let i=0;i<h.arms;i++){
    const a=h.turn+h.spin*t+i*2*Math.PI/h.arms,u=Math.sin(a),v=Math.cos(a)
    if(x*u+z*v>0&&Math.abs(x*v-z*u)<h.radius)return true
   }
  }
 }
 return false
}
// How long somebody is spared after being caught. A wave passes only once.
const mercy={pool:.6,ring:99,roll:99,arms:.9}
// Two pools on one spot burn no hotter than one, and three bells that land
// together are one blow. Waves are different: every toll has to be jumped.
function spared(r,h,p,time){
 const key=h.kind+p.id
 if((r.spared.get(key)??-1)>r.time)return true
 r.spared.set(key,r.time+time)
 return false
}
function settle(r,h){
 const all=[...r.players.values()].filter(p=>p.hp),caught=all.filter(p=>inside(r,h,p))
 const at=centre(r,h)
 switch(h.kind){
  case 'blast':
   for(const p of caught)if(!spared(r,h,p,.4))hurt(r,h.by,p,h.force)
   r.fx('slam',h.by,{x:at.x,z:at.z},{radius:h.radius})
   if(h.pool)place(r,h.by,'pool',{x:h.x,z:h.z,radius:h.radius,time:h.pool,force:h.heat})
   return
  // One blow, divided among everyone who stands together.
  case 'share':
   for(const p of caught)hurt(r,h.by,p,h.force/caught.length)
   r.fx('slam',h.by,{x:at.x,z:at.z},{radius:h.radius})
   return
  // Everyone carries one of these. Yours hurts your friends the most.
  case 'spread':
   for(const p of caught)hurt(r,h.by,p,p.id===h.target?h.force*.4:h.force)
   r.fx('slam',h.by,{x:at.x,z:at.z},{radius:h.radius})
   return
  // Somebody has to keep the lid on.
  case 'mound':
   r.fx('slam',h.by,{x:h.x,z:h.z},{radius:h.radius})
   if(caught.length)for(const p of caught)hurt(r,h.by,p,h.force/caught.length)
   else h.burst?.(h)
   return
  case 'tether':
   for(const id of [h.target,h.other])if(r.players.get(id)?.hp)hurt(r,h.by,r.players.get(id),h.force)
 }
}
export function tickHazards(r){
 for(const h of [...r.hazards]){
  if(!r.hazards.includes(h))continue
  if(h.kind==='tether'){
   const [a,b]=[h.target,h.other].map(id=>r.players.get(id))
   if(!a?.hp||!b?.hp||dist(a,b)>=h.reach){
    if(a?.hp&&b?.hp)r.fx('snap',a,b)
    r.hazards.splice(r.hazards.indexOf(h),1)
    continue
   }
  }
  if(mercy[h.kind]&&r.time>=h.from&&r.time<h.until)for(const p of r.players.values()){
   if(!p.hp||(h.hit.get(p.id)??-1)>r.time||!touches(h,p,r.time))continue
   h.hit.set(p.id,r.time+mercy[h.kind])
   if(h.kind!=='ring'&&spared(r,h,p,Math.min(1,mercy[h.kind])))continue
   hurt(r,h.by,p,h.force)
  }
  if(r.time>=h.until-1e-6){
   const i=r.hazards.indexOf(h)
   if(i>=0)r.hazards.splice(i,1)
   settle(r,h)
  }
 }
}
