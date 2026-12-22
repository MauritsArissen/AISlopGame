import {dist,move,lineOfSight} from '../../shared/world.mjs'
import {teleport} from './movement.mjs'
import {grant} from './buffs.mjs'
import {focus,hit,heal,around,stun,mark,pull,taunt,members,location,shield,wounded,patients} from './impact.mjs'

// A Timekeeper can select a patient without losing the stars they wove on
// another target. Prefer the fullest visible constellation, then the nearest.
function reprise(r,p,a,scale){
 const source=around(r,p,23).filter(v=>v.marks.has(p.id))
  .sort((x,y)=>y.marks.get(p.id).count-x.marks.get(p.id).count||dist(p,x)-dist(p,y))[0]
 const n=source?.marks.get(p.id)?.count||0
 if(source){
  source.marks.delete(p.id)
  r.fx('arc',source,a)
 }
 const amount=p.healingPower*scale*(1.5+.8*n)
 heal(r,p,a,amount)
 if(n!==3)return
 grant(r,p,'refraction',8)
 if(p.talents[7]){
  const other=patients(p,p,16,a)[0]
  if(other){heal(r,p,other,amount*.5);r.fx('arc',p,other)}
 }
 if(p.talents[8])focus(p,12)
}

function kite(r,p,a,scale){
 const wind=!!p.buffs.tailwind
 const amount=p.healingPower*scale*(wind?2.4:1.7)
 heal(r,p,a,amount)
 if(!wind)return
 if(p.talents[6])shield(a,p.healingPower*scale,5)
 for(const ally of patients(p,a,8,a).slice(0,1+p.talents[7])){
  heal(r,p,ally,amount*.5)
  r.fx('arc',a,ally)
 }
}

export function discipline(r,p,a,{k,scale}){
 const alt=p.spec===1
 const strike=(n,to=a)=>hit(r,p,to,n*scale)
 const mend=(to,n)=>heal(r,p,to,p.healingPower*n*scale)
 const light=n=>p.charge=Math.min(3,p.charge+n)
 switch(k){
  case 0:
   if(alt){
    if(p.charge<3){light(1);strike(1.45)}
    else{
     p.charge=0
     strike(3.55+.75*p.talents[7])
     if(p.talents[6])heal(r,p,p,p.maxHp*.08)
    }
    break
   }
   if(p.charge>=2)for(const member of members(p))if(dist(p,member)<=14&&lineOfSight(p,member))grant(r,member,'corona',6)
   strike(1.25+p.charge*.4);mend(p,p.charge*.5);p.charge=p.talents[7]&&p.charge>=2?1:0
   break
  case 1:
   shield(p,p.physical*(alt?2.2:3.5)*scale,7)
   if(alt)light(2)
   break
  case 2:
   if(alt||a.boss)light(1)
   if(!a.boss)pull(a,p,1.8)
   if(!alt){
    if(p.talents[8])p.cd[1]=Math.max(0,p.cd[1]-4)
    taunt(a,p,5)
   }
   strike(alt?1.6:.9)
   break
  case 3:
   for(const e of around(r,p,8)){
    if(alt)light(1)
    else{if(e.cast)p.cd[1]=0;taunt(e,p,6)}
    stun(e,1);strike(alt?2.25:1.6,e)
   }
   break
  case 4:
   p.charge=3;grant(r,p,'sunrise',9)
   r.pulses.push({p,kind:k,center:p,times:9,delay:0,scale})
   break
  case 5:{
   const thread=()=>{
    mark(a,p);strike(alt?.85:1.05)
    if(alt)mend(wounded(p),.55)
   }
   thread()
   if(a.hp&&(p.echoes||p.buffs.refraction)){
    if(p.echoes){p.echoes--;if(!p.echoes){delete p.buffs.midnight;delete p.buffs.parallax}}
    else delete p.buffs.refraction
    r.fx('echo',p,a,{k});thread()
   }
   break
  }
  case 6:{
   if(alt)return reprise(r,p,a,scale)
   const n=a.marks.get(p.id)?.count||0
   a.marks.delete(p.id)
   if(n===3){grant(r,p,'refraction',8);p.cd[2]=0}
   for(const e of around(r,a,5))strike((.9+1.1*n)*(a===e?1:.5),e)
   if(p.talents[7]&&a.hp)mark(a,p)
   break
  }
  case 7:case 18:{
   const d=k===7?7:6
   if(!alt&&p.talents[6])shield(p,(p.c===1?p.spellPower:p.physical)*1.5,5)
   if(k===7){
    if(alt&&p.talents[6])for(const ally of patients(p,p,12))shield(ally,p.healingPower*1.2,5)
    if(!alt&&p.talents[8])p.cd[1]=0
    grant(r,p,'refraction',6);for(const e of around(r,p,5))stun(e,2)
   }else{p.haste=6;p.cd[1]=0;grant(r,p,'quiver',5)}
   move(p,-Math.sin(p.angle)*d,-Math.cos(p.angle)*d);teleport(p);break
  }
  case 8:for(const e of around(r,a,7)){pull(e,a,1);mark(e,p,2);strike(1.45,e)}break
  case 9:delete p.buffs.parallax;p.echoes=3;grant(r,p,'midnight',14);p.cd=p.cd.map((v,id)=>id===4?v:0);heal(r,p,p,p.maxHp*.3);break
  case 10:{
   const hp=a.hp
   strike(alt?(a.root?1.75:1.35):1.05)
   if(!alt){
    heal(r,p,wounded(p),(hp-a.hp)*(p.talents[7]&&a.root?.6:.3))
    for(const v of members(p))if(v.buffs.petals&&dist(p,v)<=20&&lineOfSight(p,v))heal(r,p,v,(hp-a.hp)*.24)
   }else if(p.pet&&a.hp&&a.root&&p.talents[7]&&dist(p.pet,a)<=2&&lineOfSight(p.pet,a)){
    r.fx('fang',p.pet,a);hit(r,p,a,1.35*p.pet.scale)
   }
   if(p.pet)p.pet.target=a.id
   break
  }
  case 11:
   if(alt){a.root=Math.max(a.root,4);strike(1.85);break}
   if(p.talents[6])grant(r,a,'bark',4)
   mend(a,1.8);grant(r,a,'petals',8)
   r.pulses.push({p,kind:k,target:a,times:4,delay:0,scale});break
  case 12:
   p.pet={...location(p),target:a.id,time:16,cd:0,angle:p.angle,id:'w'+p.id,hp:p.spellPower*5*scale,scale}
   if(alt&&p.talents[6])heal(r,p,p,p.maxHp*.1)
   break
  case 13:
   for(const e of around(r,a,6)){e.root=Math.max(e.root,5);strike(1.25,e);focus(p,8)}
   if(p.pet){grant(r,p,'wild',6);if(!alt&&p.talents[8])p.pet.time+=6}break
  case 14:r.pulses.push({p,kind:k,center:p,times:7,delay:0,scale});break
  case 15:
   strike(1)
   if(p.stride>0){
    if(p.talents[8]){
     const id=alt?1:6
     p.cd[id]=Math.max(0,p.cd[id]-(alt?1:2))
    }
    focus(p,2);grant(r,p,'tailwind',4)
   }
   break
  case 16:{
   delete p.buffs.quiver
   if(alt)return kite(r,p,a,scale)
   const wind=!!p.buffs.tailwind,charged=wind||a.root>0
   strike(charged?3.4:1.7)
   if(wind&&p.talents[7])p.cd[3]=Math.max(0,p.cd[3]-3)
   if(charged)for(const e of around(r,a,8).filter(e=>e!==a).sort((x,y)=>dist(a,x)-dist(a,y)).slice(0,wind?3:2)){
    r.fx('arc',a,e);strike(1.7,e)
   }
   break
  }
  case 17:
   for(const e of around(r,a,4)){e.root=Math.max(e.root,4);strike(.8,e)}
   if(alt)grant(r,p,'tailwind',4)
   break
  case 19:r.pulses.push({p,kind:k,center:location(a),times:5,delay:0,scale});break
 }
}
