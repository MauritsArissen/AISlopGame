import {dist,lineOfSight} from '../../shared/world.mjs'
import {grant} from './buffs.mjs'
import {focus,hit,heal,around,stun,mark,members,shield,pull,taunt} from './impact.mjs'

const fill=(p,n=1)=>p.charge=Math.min(3,p.charge+n)
const spend=p=>{const n=p.charge;p.charge=0;return n}
const friends=(p,at,d)=>members(p).filter(v=>v.hp&&dist(v,at)<=d&&lineOfSight(at,v))
const keys=(p,a)=>{const count=a.marks.get(p.id)?.count||0;a.marks.delete(p.id);return count}
const behind=(p,a)=>(p.x-a.x)*Math.sin(a.angle)+(p.z-a.z)*Math.cos(a.angle)<0
export function calling(r,p,a,{k,aim,radius,cd,id,scale,duration}){
 if(id===5)p.special=cd
 if(aim==='ground'){
  r.pulses.push({p,kind:k,center:a,radius,times:4,scale,delay:0,until:r.time+4})
  return
 }
 const alt=p.spec===1
 const nearby=()=>around(r,a,radius)
 const strike=(mult,target=a)=>hit(r,p,target,mult*scale)
 const mend=(v,n)=>heal(r,p,v,p.healingPower*scale*n)
 switch(k){
  case 40:
   mark(a,p,1+Number(behind(p,a))+Number(!!p.buffs.keys));strike(alt?.95:1.05);break
  case 41:{
   const n=keys(p,a)
   if(alt){
    shield(p,p.physical*scale*(.95+n),6)
    if(p.talents[7]&&n===3)p.cd[2]=0
    strike(1.1)
    break
   }
   if(n===3){stun(a,1);focus(p,10)}
   strike(1.15+.75*n)
   if(p.talents[7]&&a.hp)mark(a,p)
   break
  }
  case 42:grant(r,p,'smoke',4+duration);if(!alt&&p.talents[6])focus(p,8);break
  case 43:
   pull(a,p,2.4);mark(a,p,alt&&p.talents[8]?2:1)
   if(alt)taunt(a,p,5)
   if(p.talents[8])stun(a,1)
   strike(1.1);break
  case 44:grant(r,p,'keys',7+duration);focus(p,16);break
  case 45:for(const foe of nearby()){mark(foe,p,3);if(alt)taunt(foe,p,6);strike(1.55,foe)}break
  case 47:if(a.cast){stun(a,1.3);mark(a,p,2)}strike(1.35);break
  case 48:delete p.buffs.bleed;delete p.buffs.chill;grant(r,p,'smoke',6+duration);break
  case 49:{
   const before=a.hp
   strike(1.4+.88*keys(p,a));heal(r,p,p,(before-a.hp)*.5)
   break
  }
  case 50:
   fill(p,alt&&a.root&&p.talents[7]?2:1)
   strike(alt?(a.root?1.6:1.15):1.1);break
  case 51:{
   const n=spend(p)
   if(alt){
    strike(1.35+n*.65)
    if(n===3){
     for(const e of nearby())strike(.85,e)
     if(p.talents[6])shield(p,p.spellPower*1.5,5)
     if(p.talents[8])p.cd[2]=0
    }
    break
   }
   if(n===3)delete a.buffs.bleed
   if(p.talents[6])focus(a,6)
   mend(a,1.45+n*.55)
   break
  }
  case 52:{
   const rest=nearby().filter(e=>e!==a).sort((x,y)=>dist(a,x)-dist(a,y))
   for(const e of [a,...rest.slice(0,alt?2:2+p.talents[7])]){
    if(e!==a)r.fx('arc',a,e)
    strike(.85,e);fill(p)
   }
   break
  }
  case 53:stun(a,1);a.root=Math.max(a.root,4);strike(.95);break
  case 54:grant(r,a,'reef',8+duration);focus(a,16);break
  case 55:
   if(alt)for(const e of nearby()){e.root=Math.max(e.root,3);strike(2.75,e)}
   else for(const v of friends(p,p,14)){delete v.buffs.chill;mend(v,2.4)}
   fill(p,3);break
  case 57:delete a.buffs.silence;delete a.buffs.bleed;mend(a,1.25);fill(p);break
  case 58:shield(a,Math.round(p.healingPower*scale*2.3),7);break
  case 59:
   for(const e of nearby())e.root=Math.max(e.root,2)
   strike(1.45+.7*spend(p));if(!alt&&p.talents[8])fill(p)
   break
  case 60:fill(p);strike(alt?1.45:1.25);break
  case 61:{
   const heat=spend(p)
   if(alt){
    const amount=1.25+.78*heat+(heat===3?.7*p.talents[7]:0)
    for(const e of nearby())strike(amount,e)
    if(heat===3&&p.talents[6])heal(r,p,p,p.maxHp*.09)
   }else{
    shield(p,p.physical*scale*(1.4+.95*heat),7)
    if(p.talents[6])heal(r,p,p,p.maxHp*.05)
   }
   break
  }
  case 62:
   pull(a,p,2.4)
   if(alt)fill(p)
   else{if(p.talents[7])a.root=Math.max(a.root,2);taunt(a,p,5)}
   strike(alt?1.35:1.1);break
  case 63:
   for(const e of nearby()){
    if(alt)strike(1.5,e)
    else taunt(e,p,6)
    if(e.cast)stun(e,1)
    fill(p)
   }break
  case 64:for(const v of friends(p,p,10))grant(r,v,'reef',6+duration);break
  case 65:fill(p,3);shield(p,p.physical*3.5,8);for(const e of nearby())stun(e,2);break
  case 67:
   if(a.cast){stun(a,1);fill(p,3);if(alt&&p.talents[8])p.cd[1]=0}
   strike(1.2);break
  case 68:grant(r,p,'ironhide',7+duration);break
  case 69:{
   const power=1.5+.85*spend(p)
   for(const e of nearby())strike(e===a?power:power*.5,e)
   if(!alt&&p.talents[8])p.cd[0]=0
   break
  }
 }
}
export function tideTick(r,s,dt){
 if((s.delay-=dt)>.00001)return true
 const {p,kind:k,center,radius}=s
 const alt=p.spec===1
 const scale=s.scale*(alt?1:1+.1*p.talents[4])
 r.fx('field',p,center,{k,radius})
 const targets=around(r,center,radius)
 if(k===66&&alt&&targets.length)fill(p)
 for(const foe of targets){
  if(k===46){
   foe.root=Math.max(foe.root,alt?2:1.25)
   if(alt)taunt(foe,p,2)
  }
  if(k===66&&!alt)taunt(foe,p,2)
  const amount=k===46?.38:k===56?(alt?(foe.root?1.05:.7):.33):(alt?.8:.48)
  hit(r,p,foe,scale*amount)
 }
 if(k===56&&!alt)for(const v of friends(p,center,radius))heal(r,p,v,scale*p.healingPower*.5)
 s.delay+=1
 return --s.times>0
}
