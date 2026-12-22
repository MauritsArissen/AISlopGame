import {dist,lineOfSight} from '../../shared/world.mjs'
import {grant} from './buffs.mjs'
import {focus,hit,heal,around,stun,mark,members,shield,wounded} from './impact.mjs'

// A ground effect owns a fixed centre. The comet is the exception: it
// follows one target and checks sight and distance again at impact.
export function art(r,p,a,{k,aim,radius}){
 if(aim==='ground'){
  const times=[4,3,4,8][p.c]
  r.pulses.push({p,kind:k,center:a,radius,times,delay:0,remaining:times,until:r.time+times})
  return
 }
 switch(k){
  case 25:case 29:case 37:
   if(a.cast){
    stun(a,1)
    if(k===25){p.charge=Math.min(3,p.charge+2);focus(p,18)}
    if(k===29)mark(a,p,3)
    if(k===37){grant(r,p,'tailwind',5);p.cd[1]=0}
    p.tell(a.name+' interrupted.','info')
   }
   hit(r,p,a,k===25?1.2:k===29?1.15:1.25)
   break
  case 26:grant(r,p,'molten',6);break
  case 27:
   hit(r,p,a,1.85+2.8*(1-a.hp/a.maxHp))
   if(!a.hp)heal(r,p,p,p.maxHp*.25)
   break
  case 30:
   shield(p,p.spellPower*2.5,6)
   // Keep the longer and stronger Second Midnight if already active.
   if(!p.buffs.midnight){p.echoes=2;grant(r,p,'parallax',6)}
   break
  case 31:r.pulses.push({p,kind:k,target:a,delay:2,until:r.time+2});break
  case 33:{
   let amount=1.1
   for(const id of ['bleed','silence','chill'])if(a.buffs[id]){
    delete a.buffs[id]
    amount+=.6
   }
   heal(r,p,a,p.healingPower*amount)
   break
  }
  case 34:grant(r,a,'bark',8);break
  case 35:{
   const hp=a.hp
   hit(r,p,a,a.root?3.7:1.85)
   heal(r,p,wounded(p),(hp-a.hp)*.5)
   break
  }
  case 38:grant(r,p,'ghost',5);break
  case 39:hit(r,p,a,1.25+.08*dist(p,a)+(a.marks.delete(p.id)?1:0));break
 }
}

export function artTick(r,s,dt){
 const {p,kind:k,target:a,center,radius}=s
 if((s.delay-=dt)>.00001)return true
 if(k===31){
  if(a.hp&&dist(p,a)<=28&&lineOfSight(p,a)){
   r.fx('comet',p,a,{k})
   hit(r,p,a,1.9+.75*(a.marks.get(p.id)?.count||0))
  }else if(a.hp)p.fail('Falling Comet lost sight of its target.')
  return false
 }
 const targets=around(r,center,radius)
 const scale=1+.1*p.talents[4]
 if(k===36&&!targets.length){
  s.remaining-=dt
  return s.remaining>0
 }
 r.fx('field',p,center,{k,radius})
 if(k===24&&targets.length)p.charge=Math.min(3,p.charge+1)
 for(const foe of targets){
  if(k===28)mark(foe,p)
  if(k===36){foe.root=Math.max(foe.root,3);mark(foe,p)}
  hit(r,p,foe,scale*(k===36?2.05:k===32?.35:.55))
 }
 if(k===32)for(const friend of members(p)){
  if(dist(center,friend)<=radius&&lineOfSight(center,friend))heal(r,p,friend,scale*p.healingPower*.5)
 }
 s.delay+=1
 return k!==36&&--s.times>0
}
