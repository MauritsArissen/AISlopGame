import {dist,lineOfSight} from '../../shared/world.mjs'
import {grant} from './buffs.mjs'
import {focus,hit,heal,around,stun,mark,members,shield,pull,taunt} from './impact.mjs'

const fill=(p,n=1)=>p.charge=Math.min(3,p.charge+n)
const spend=p=>{const n=p.charge;p.charge=0;return n}
const friends=(p,at,d)=>members(p).filter(v=>v.hp&&dist(v,at)<=d&&lineOfSight(at,v))
const keys=(p,a)=>{const count=a.marks.get(p.id)?.count||0;a.marks.delete(p.id);return count}
const behind=(p,a)=>(p.x-a.x)*Math.sin(a.angle)+(p.z-a.z)*Math.cos(a.angle)<0
export function calling(r,p,a,{k,aim,radius,cd,id}){
 if(id===5)p.special=cd
 if(aim==='ground'){
  r.pulses.push({p,kind:k,center:a,radius,times:4,delay:0,until:r.time+4})
  return
 }
 const nearby=()=>around(r,a,radius)
 const strike=(mult,target=a)=>hit(r,p,target,mult)
 const ward=(v,scale)=>shield(v,Math.round(p.healingPower*scale),7)
 switch(k){
  case 40:
   mark(a,p,1+Number(behind(p,a))+Number(!!p.buffs.keys));strike(1.05);break
  case 41:{
   const n=keys(p,a)
   if(n===3){stun(a,1);focus(p,10)}
   strike(1.15+.75*n)
   if(p.talents[7]&&a.hp)mark(a,p)
   break
  }
  case 42:grant(r,p,'smoke',4);if(p.talents[6])focus(p,8);break
  case 43:pull(a,p,2.4);mark(a,p);if(p.talents[8])stun(a,1);strike(1.1);break
  case 44:grant(r,p,'keys',7);focus(p,16);break
  case 45:for(const foe of nearby()){mark(foe,p,3);strike(1.55,foe)}break
  case 47:if(a.cast){stun(a,1.3);mark(a,p,2)}strike(1.35);break
  case 48:delete p.buffs.bleed;delete p.buffs.chill;grant(r,p,'smoke',6);break
  case 49:{
   const before=a.hp
   strike(1.4+.88*keys(p,a));heal(r,p,p,(before-a.hp)*.5)
   break
  }
  case 50:fill(p);strike(1.1);break
  case 51:{
   const n=spend(p)
   if(n===3)delete a.buffs.bleed
   if(p.talents[6])focus(a,6)
   heal(r,p,a,p.healingPower*(1.45+n*.55))
   break
  }
  case 52:{
   const rest=nearby().filter(e=>e!==a).sort((x,y)=>dist(a,x)-dist(a,y))
   for(const e of [a,...rest.slice(0,2+p.talents[7])]){
    if(e!==a)r.fx('arc',a,e)
    strike(.85,e);fill(p)
   }
   break
  }
  case 53:stun(a,1);a.root=Math.max(a.root,4);strike(.95);break
  case 54:grant(r,a,'reef',8);focus(a,16);break
  case 55:
   for(const v of friends(p,p,14)){delete v.buffs.chill;heal(r,p,v,2.4*p.healingPower)}
   fill(p,3);break
  case 57:delete a.buffs.silence;delete a.buffs.bleed;heal(r,p,a,1.25*p.healingPower);fill(p);break
  case 58:ward(a,2.3);break
  case 59:
   for(const e of nearby())e.root=Math.max(e.root,2)
   strike(1.45+.7*spend(p));if(p.talents[8])fill(p)
   break
  case 60:fill(p);strike(1.25);break
  case 61:shield(p,p.physical*(1.4+.95*spend(p)),7);if(p.talents[6])heal(r,p,p,p.maxHp*.05);break
  case 62:pull(a,p,2.4);if(p.talents[7])a.root=2;taunt(a,p,5);strike(1.1);break
  case 63:for(const e of nearby()){taunt(e,p,6);if(e.cast)stun(e,1);fill(p)}break
  case 64:for(const v of friends(p,p,10))grant(r,v,'reef',6);break
  case 65:fill(p,3);shield(p,p.physical*3.5,8);for(const e of nearby())stun(e,2);break
  case 67:if(a.cast){stun(a,1);fill(p,3)}strike(1.2);break
  case 68:grant(r,p,'ironhide',7);break
  case 69:{
   const power=1.5+.85*spend(p)
   for(const e of nearby())strike(e===a?power:power*.5,e)
   if(p.talents[8])p.cd[0]=0
   break
  }
 }
}
export function tideTick(r,s,dt){
 if((s.delay-=dt)>.00001)return true
 const {p,kind:k,center,radius}=s
 const scale=1+.1*p.talents[4]
 r.fx('field',p,center,{k,radius})
 for(const foe of around(r,center,radius)){
  if(k===46)foe.root=Math.max(foe.root,1.25)
  if(k===66)taunt(foe,p,2)
  hit(r,p,foe,scale*(k===46?.38:k===56?.33:.48))
 }
 if(k===56)for(const v of friends(p,center,radius))heal(r,p,v,scale*p.healingPower*.5)
 s.delay+=1
 return --s.times>0
}
