// A piece of the world in which things can happen to one another. The open
// realm is one. Every party below ground has another, with its own players,
// creatures and spells, so two parties never meet in the same room.
import {dist} from '../../shared/world.mjs'

export class Stage{
 constructor(base=0){
  // Creatures count on from here, so no two stages share an ID.
  this.base=base
  this.players=new Map();this.mobs=[];this.pulses=[]
  // Whoever is fighting right now, so nobody has to search for them.
  this.fray=[]
 }
 muster(){this.fray=this.mobs.filter(a=>a.hp&&a.threat.size)}
 fx(type,source,target,extra={}){
  const packet={t:'fx',type,a:source.id,b:target.id,x:target.x,z:target.z,
   ...(source.lift?{sourceLift:source.lift}:{}),...(target.lift?{targetLift:target.lift}:{}),...extra}
  for(let p of this.players.values())if(dist(p,target)<47||p===source)p.send(packet)
 }
 // Nothing here remembers this hero any longer.
 forget(p){
  for(const a of this.mobs){
   a.threat.delete(p.id);a.contributors.delete(p.id)
   if(a.hexes.length)a.hexes=a.hexes.filter(h=>h.p!==p)
  }
 }
}
