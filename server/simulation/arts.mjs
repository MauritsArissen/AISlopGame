import {dist,lineOfSight} from '../../shared/world.mjs'
import {grant} from './buffs.mjs'
import {focus,hit,heal,around,stun,mark,members,shield,wounded} from './impact.mjs'

// A ground effect owns a fixed centre. The comet is the exception: it
// follows one target and checks sight and distance again at impact.
export function art(r,p,a,{k,aim,radius,scale,duration}){
 if(aim==='ground'){
  const times=p.c===3&&p.spec===1?4:[4,3,4,8][p.c]
  r.pulses.push({p,kind:k,center:a,radius,times,scale,delay:0,remaining:times,until:r.time+times})
  return
 }
 switch(k){
  case 25:case 29:case 37:
   if(a.cast){
    stun(a,1)
    if(k===25){p.charge=Math.min(3,p.charge+2);focus(p,18);if(p.spec===1&&p.talents[8])p.cd[9]=0}
    if(k===29)mark(a,p,3)
    if(k===37){grant(r,p,'tailwind',5);p.cd[1]=0}
    p.tell(a.name+' interrupted.','info')
   }
   hit(r,p,a,scale*(k===25?1.2:k===29?1.15:1.25))
   break
  case 26:grant(r,p,'molten',6+duration);break
  case 27:
   hit(r,p,a,scale*(1.85+2.8*(1-a.hp/a.maxHp)))
   if(!a.hp)heal(r,p,p,p.maxHp*.25)
   break
  case 30:
   shield(p,p.spellPower*2.5*scale,6)
   // Keep the longer and stronger Second Midnight if already active.
   if(!p.buffs.midnight){p.echoes=2;grant(r,p,'parallax',6)}
   break
  case 31:r.pulses.push({p,kind:k,target:a,scale,delay:2,until:r.time+2});break
  case 33:{
   let amount=1.1
   for(const id of ['bleed','silence','chill'])if(a.buffs[id]){
    delete a.buffs[id]
    amount+=.6
   }
   heal(r,p,a,p.healingPower*amount*scale)
   break
  }
  case 34:grant(r,a,'bark',8+duration);break
  case 35:{
   const hp=a.hp
   hit(r,p,a,scale*(a.root?3.7:1.85))
   if(p.spec===1&&a.root&&p.talents[8])p.cd[2]=0
   heal(r,p,wounded(p),(hp-a.hp)*.5)
   break
  }
  case 38:grant(r,p,'ghost',5+duration);break
  case 39:hit(r,p,a,scale*(1.25+.08*dist(p,a)+(a.root?1:0)));break
 }
}

export function artTick(r,s,dt){
 const {p,kind:k,target:a,center,radius}=s
 if((s.delay-=dt)>.00001)return true
 if(k===31){
  if(a.hp&&dist(p,a)<=28&&lineOfSight(p,a)){
   r.fx('comet',p,a,{k})
   hit(r,p,a,s.scale*(1.9+.75*(a.marks.get(p.id)?.count||0)))
  }else if(a.hp)p.fail('Falling Comet lost sight of its target.')
  return false
 }
 const targets=around(r,center,radius)
 const alt=p.spec===1
 const scale=s.scale*(alt?1:1+.1*p.talents[4])
 const mine=k===36&&!alt
 if(mine&&!targets.length){
  s.remaining-=dt
  return s.remaining>0
 }
 r.fx('field',p,center,{k,radius})
 if(k===24&&targets.length)p.charge=Math.min(3,p.charge+1)
 if(mine||k===36&&s.times===4)grant(r,p,'tailwind',4)
 const [damage,healing]=fieldPower[k][alt?1:0]
 for(const foe of targets){
  if(k===28)mark(foe,p)
  if(mine)foe.root=Math.max(foe.root,3)
  if(k===32&&alt)foe.root=Math.max(foe.root,1.5)
  hit(r,p,foe,scale*damage)
 }
 if(healing)for(const friend of members(p)){
  if(dist(center,friend)<=radius&&lineOfSight(center,friend))heal(r,p,friend,scale*p.healingPower*healing)
 }
 s.delay+=1
 return !mine&&--s.times>0
}

const fieldPower={
 24:[[.55,0],[.55,0]],
 28:[[.55,0],[.40,.70]],
 32:[[.35,.50],[.80,0]],
 36:[[2.05,0],[.30,.65]]
}
