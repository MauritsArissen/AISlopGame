import {teleport} from './movement.mjs'
import {dist,waystones,lineOfSight,solid} from '../../shared/world.mjs'

const stones=new Map(waystones.map(a=>[a.id,a]))
export function waystone(realm,p,m){
 const departing=stones.get(m.t==='discover'?m.id:m.from)
 if(!departing||dist(p,departing)>=4.8||!lineOfSight(p,departing))return p.fail('Stand beside the waystone.')
 if(p.combat||p.gather)return p.fail('Finish what you are doing first.')
 if(m.t==='discover'){
  if(!p.attuned.includes(m.id)){
   p.attuned.push(m.id)
   p.tell('Waystone found in '+departing.name+'.','quest','accepted')
   realm.fx('home',p,p)
  }
  return
 }
 const next=stones.get(m.id)
 if(!next||!p.attuned.includes(next.id)||!p.attuned.includes(departing.id))return p.fail('Discover that waystone in person first.')
 if(p.waypoint)return p.fail('The waystone is still resonating.')
 if(next===departing)return
 // Arrival positions are server-defined. Leave the plinth clear.
 let angle=Math.atan2(-next.x,-next.z)
 for(let i=0;i<8;i++){
  const x=next.x+1.93*Math.sin(angle),z=next.z+1.93*Math.cos(angle)
  if(!solid(x,z,.72)&&lineOfSight(next,{x,z})){
   realm.fx('home',p,p)
   Object.assign(p,{x,z,angle,dx:0,dz:0,moveTime:0,pet:null,jump:0,mounted:false,gather:null,waypoint:18})
   p.anchor=null
   delete p.buffs.borrowed
   teleport(p)
   realm.fx('home',p,p)
   p.tell('Arrived in '+next.name+'.','quest')
   return
  }
  angle+=Math.PI/4
 }
 p.fail('The landing is blocked.')
}

