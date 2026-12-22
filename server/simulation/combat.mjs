import {creature} from './visibility.mjs'
import {teleport} from './movement.mjs'
import {dist,move,beasts,bosses,solid,limit,lineOfSight} from '../../shared/world.mjs'
import {windup,resolveAttack} from './encounters.mjs'
import {approach,chase,homeward,wander} from './navigation.mjs'
import {spellbooks} from '../../shared/spellbook.mjs'
import {grant,rewind} from './buffs.mjs'
import {focus,hit,heal,hurt,around,stun,mark,pull,taunt,members,location,shield,wounded} from './impact.mjs'
import {calling,tideTick} from './callings.mjs'
import {art,artTick} from './arts.mjs'

export {members}
export function spawn(s,i){
 const [name,face,level,maxHp,damage]=beasts[s.type]
 return {...s,id:'e'+i,name,face,level,maxHp,hp:maxHp,damage,home:s,boss:bosses.includes(s.type),angle:i*2.4,
  cd:1,root:0,stun:0,taunt:0,recover:0,threat:new Map(),contributors:new Set(),marks:new Map(),victim:null,cast:null,next:5,walk:false,route:null,returning:false,blocked:0}
}
function pulse(r,p,kind,center,times,target){
 r.pulses.push({p,kind,center,times,target,delay:0})
}
export function pulses(r,dt){
 r.pulses=r.pulses.filter(s=>{
  const {p,kind,center,target}=s
  if(!p.hp||!r.players.has(p.id))return false
  if(kind>=40)return tideTick(r,s,dt)
  if(kind>=24)return artTick(r,s,dt)
  if((s.delay-=dt)>0)return true
  s.delay+=1
  if(kind===23){
   if(!target.hp||dist(p,target)>32)return false
   if(lineOfSight(p,target)){
    r.fx('dive',p,target,{turn:s.times})
    mark(target,p);hit(r,p,target,1.35)
    const neighbor=around(r,target,6).find(e=>e!==target)
    if(neighbor){mark(neighbor,p);r.fx('arc',target,neighbor);hit(r,p,neighbor,.55)}
   }
  }else if(kind===19){
   r.fx('storm',p,center)
   for(let a of around(r,center,7)){mark(a,p);hit(r,p,a,1.05)}
  }else if(kind===11){
   if(members(p).includes(target)&&dist(p,target)<=25&&lineOfSight(p,target))heal(r,p,target,p.healingPower*.45)
  }else{
   r.fx('bloom',p,p,{kind})
   for(let f of members(p))if(dist(p,f)<13&&lineOfSight(p,f))heal(r,p,f,p.healingPower*(kind===4?.57:.8),kind===14)
  }
  return --s.times>0
 })
}
function heroic(r,p,to,k,from,cd){
 p.special=cd
 switch(k){
  case 20:{
   const d=dist(p,to)
   if(d>1.3){move(p,(to.x-p.x)*(1-1.3/d),(to.z-p.z)*(1-1.3/d));teleport(p)}
   grant(r,p,'relay',8);grant(r,to,'relay',8)
   for(let foe of around(r,p,6))if(foe.threat.size)taunt(foe,p,6)
   break
  }
  case 21:p.anchor={...from,hp:p.hp,energy:p.energy};grant(r,p,'borrowed',7);break
  case 22:grant(r,to,'seed',12);break
  case 23:grant(r,p,'hawk',3);pulse(r,p,k,null,3,to);break
 }
}
export function cast(r,p,m){
 const i=m.slot
 if(!Number.isInteger(i)||i<0||i>=spellbooks[p.c].length||p.gcd>0)return
 if(!p.learned.includes(i))return p.fail('Visit your class trainer in Bellhaven to learn this spell.')
 if(p.buffs.silence&&i!==0&&!((p.c===2||p.c===5)&&i===7))return p.fail('Hushed. Use your basic attack.')
 if(i===5&&p.c===1&&rewind(r,p))return
 if(i===5?p.special>0:p.cd[i]>0)return
 const spell=spellbooks[p.c][i]
 const {k,level,range,aim}=spell
 const cd=spell.cd*(i===7||i===8?1-.06*p.talents[5]:1)
 const cost=k===16&&p.buffs.quiver?0:spell.cost
 if(p.level<level)return p.fail('Requires level '+level+'.')
 if(p.energy<cost)return p.fail('Not enough mana.')
 let a=p
 if(aim==='ground'){
  const {x,z}=m
  if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>limit||Math.abs(z)>limit||solid(x,z,.12))return p.fail('Choose open ground.')
  a={x,z}
 }else if(aim==='enemy'){
  a=creature(r,m.target)
 }else if(aim==='ally'){
  a=members(p).find(ally=>ally.id===m.target)||p
 }
 if(aim!=='ground'&&!a?.hp)return p.fail('Select a living target.')
 if(range&&dist(p,a)>range+(a.boss?1:0))return p.fail('Out of range • '+range+'m')
 if(range&&!lineOfSight(p,a))return p.fail('Line of sight blocked.')
 p.gather=null;p.mounted=false;p.gcd=.64;p.energy-=cost
 if(i!==5)p.cd[i]=cd
 if(i===0&&p.gear.ring==='quillband')focus(p,1)
 if(p!==a)p.angle=Math.atan2(a.x-p.x,a.z-p.z)
 const from=location(p)
 r.fx('cast',p,a,{k,from,...(aim==='ground'?{radius:spell.radius}:{})})
 if(k>=40)return calling(r,p,a,spell)
 if(i===5)return heroic(r,p,a,k,from,cd)
 if(i>=6)return art(r,p,a,spell)
 switch(k){
  case 0:
   if(p.charge>=2)for(const member of members(p))if(dist(p,member)<=14&&lineOfSight(p,member))grant(r,member,'corona',6)
   hit(r,p,a,1.25+p.charge*.4);heal(r,p,p,p.healingPower*p.charge*.5);p.charge=p.talents[7]&&p.charge>=2?1:0
   break
  case 1:p.barrier=p.physical*3.5;p.guard=7;break
  case 2:
   if(a.boss)p.charge=Math.min(3,p.charge+1)
   else pull(a,p,1.8)
   if(p.talents[8])p.cd[1]=Math.max(0,p.cd[1]-4)
   taunt(a,p,5);hit(r,p,a,.9);break
  case 3:for(let e of around(r,p,8)){if(e.cast)p.cd[1]=0;taunt(e,p,6);stun(e,1);hit(r,p,e,1.6)}break
  case 4:p.charge=3;grant(r,p,'sunrise',9);pulse(r,p,k,p,9);break
  case 5:
   mark(a,p);hit(r,p,a,1.05)
   if(a.hp&&(p.echoes||p.buffs.refraction)){
    if(p.echoes){p.echoes--;if(!p.echoes){delete p.buffs.midnight;delete p.buffs.parallax}}
    else delete p.buffs.refraction
    r.fx('echo',p,a,{k});mark(a,p);hit(r,p,a,1.05)
   }
   break
  case 6:{
   let n=a.marks.get(p.id)?.count||0
   a.marks.delete(p.id)
   if(n===3){grant(r,p,'refraction',8);p.cd[2]=0}
   for(let e of around(r,a,5))hit(r,p,e,(.9+1.1*n)*(a===e?1:.5))
   if(p.talents[7]&&a.hp)mark(a,p)
   break
  }
  case 7:case 18:{
   const d=k===7?7:6
   if(p.talents[6])shield(p,(p.c===1?p.spellPower:p.physical)*1.5,5)
   if(k===7&&p.talents[8])p.cd[1]=0
   if(k===7){grant(r,p,'refraction',6);for(let e of around(r,p,5))stun(e,2)}
   else{p.haste=6;p.cd[1]=0;grant(r,p,'quiver',5)}
   move(p,-Math.sin(p.angle)*d,-Math.cos(p.angle)*d);teleport(p);break
  }
  case 8:for(let e of around(r,a,7)){pull(e,a,1);mark(e,p,2);hit(r,p,e,1.45)}break
  case 9:delete p.buffs.parallax;p.echoes=3;grant(r,p,'midnight',14);p.cd=p.cd.map((v,id)=>id===4?v:0);heal(r,p,p,p.maxHp*.3);break
  case 10:{
   const f=wounded(p)
   const hp=a.hp
   hit(r,p,a,1.05);heal(r,p,f,(hp-a.hp)*(p.talents[7]&&a.root?.6:.3))
   for(let v of members(p))if(v.buffs.petals&&dist(p,v)<=20&&lineOfSight(p,v))heal(r,p,v,(hp-a.hp)*.24)
   if(p.pet)p.pet.target=a.id
   break
  }
  case 11:if(p.talents[6])grant(r,a,'bark',4);heal(r,p,a,p.healingPower*1.8);grant(r,a,'petals',8);pulse(r,p,k,null,4,a);break
  case 12:p.pet={...location(p),target:a.id,time:16,cd:0,angle:p.angle,id:'w'+p.id,hp:p.spellPower*5};break
  case 13:for(let e of around(r,a,6)){e.root=5;hit(r,p,e,1.25);focus(p,8)}
   if(p.pet){grant(r,p,'wild',6);if(p.talents[8])p.pet.time+=6}break
  case 14:pulse(r,p,k,p,7);break
  case 15:mark(a,p);hit(r,p,a,1);if(p.dx||p.dz){if(p.talents[8])p.cd[6]=Math.max(0,p.cd[6]-2);focus(p,2);grant(r,p,'tailwind',4)}break
  case 16:{
   let charged=a.marks.delete(p.id)
   delete p.buffs.quiver
   hit(r,p,a,charged?3.4:1.7)
   if(charged&&p.talents[7]&&a.hp)mark(a,p)
   if(charged)for(let e of around(r,a,8).filter(e=>e!==a).slice(0,p.buffs.tailwind?3:2)){r.fx('arc',a,e);hit(r,p,e,1.7)}
   break
  }
  case 17:for(let e of around(r,a,4)){e.root=4;mark(e,p);hit(r,p,e,.8)}break
  case 19:pulse(r,p,k,location(a),5);break
 }
}
export function petTick(r,p,dt){
 const w=p.pet
 if(!w)return
 if((w.time-=dt)<=0||w.hp<=0){p.pet=null;return}
 const quarry=creature(r,w.target)
 const a=quarry?.hp&&dist(quarry,p)<28?quarry:null
 if(!a)w.target=null
 const to=a||p,d=dist(w,to)
 w.cd-=dt
 w.angle=Math.atan2(to.x-w.x,to.z-w.z)
 w.walk=false
 if(d>1.45||!lineOfSight(w,to))approach(w,to,10*dt,r.time)
 else if(a&&w.cd<=0){w.cd=p.buffs.wild?.5:1;r.fx('fang',w,a);hit(r,p,a,.59)}
}
function reset(a,respawn=false){
 a.victim=null;a.marks.clear();a.threat.clear();a.contributors.clear()
 a.taunt=a.root=a.stun=0
 a.cd=1;a.next=5;a.cast=null;a.followUp=false;a.hp=a.maxHp;a.route=null;a.blocked=0
 a.returning=!respawn&&dist(a,a.home)>.15
 if(!a.returning){a.x=a.home.x;a.z=a.home.z;a.trail=null}
}
export function think(r,a,dt){
 a.walk=false
 if(!a.hp){
  if((a.recover-=dt)<=0){
   for(const p of r.players.values())delete p.loot[a.id]
   reset(a,true)
  }
  return
 }
 for(let [id,m] of a.marks)if((m.time-=dt)<=0)a.marks.delete(id)
 for(let k of ['taunt','cd','root','stun','next'])a[k]=Math.max(0,a[k]-dt)
 if(a.stun)return
 let p=null,best=-1
 for(let [id,n] of a.threat){
  let t=r.players.get(id)
  if(!t?.hp||dist(t,a)>34){a.threat.delete(id);if(!t||dist(t,a)>34)a.contributors.delete(id);continue}
  let score=a.taunt&&id===a.victim?Infinity:n
  if(score>best){best=score;p=t}
 }
 if(!p){
  if(a.victim||a.hp<a.maxHp){reset(a);return}
  if(a.returning){
   // A creature runs back along open ground after losing its quarry.
   if(dist(a,a.home)<.14)reset(a)
   else homeward(a,5.25*dt,r.time)
   return
  }
  // The town approaches are forgiving. Enemies in the outer regions hunt on sight.
  // Sleep only idle wander. Timers, corpses, active chases and paths back
  // to camp advance even if the last observer leaves the province.
  if(!r.vision.awake(a))return
  const nearby=a.level>=3&&r.vision.candidates(a)
  if(nearby)for(const t of nearby){
   if(t.hp&&dist(a,t)<(a.boss?7:4.7)&&lineOfSight(a,t)){p=t;a.threat.set(t.id,1);break}
  }
 }
 if(!p){
  let t=r.time*.35+Number(a.id.slice(1))*4.3
  if(!a.root&&!a.boss&&Math.sin(t)>.4&&Math.hypot(a.x-a.home.x-2*Math.cos(t*.32),a.z-a.home.z-2*Math.sin(t*.32))>.4)
   wander(a,{x:a.home.x+2*Math.cos(t*.32),z:a.home.z+2*Math.sin(t*.32)},.75*dt)
  return
 }
 if(dist(a,a.home)>27||dist(p,a.home)>39||a.trail?.length>96){reset(a);return}
 if(a.returning){a.returning=false;a.route=null}
 a.victim=p.id
 if(a.cast){
  const c=a.cast
  if((c.left-=dt)<=0){
   resolveAttack(r,a,c)
   a.cast=null;a.cd=1.2
   // Below half health the named hunts answer a signature with a second
   // readable, interruptible strike. Snapshot the new direction only once.
   if(a.hp<a.maxHp*.5&&!c.echo&&a.followUp&&['hourglass','rootsong','vespers'].includes(a.type)){
    const delay=a.type==='hourglass'?1.41:1.55
    const next={...c,title:'Echo · '+c.title,echo:true,left:delay,duration:delay}
    if(c.fan){
     const d=dist(a,p)
     if(d>.001)next.fan=[(p.x-a.x)/d,(p.z-a.z)/d]
    }else{
     next.radius=c.inner+1;next.inner=0;next.jumpable=false
    }
    a.cast=next
   }
  }
  return
 }
 const pet=p.pet?.target===a.id&&dist(a,p.pet)<2.5&&!a.taunt?p.pet:null
 let target=pet||p,d=dist(a,target)
 a.angle=Math.atan2(target.x-a.x,target.z-a.z)
 if(!a.next&&a.level>=2&&dist(a,p)<(a.boss?24:[19,22,24].includes(a.face)?11:5)&&lineOfSight(a,p)){
  a.cast=windup(r,a,p)
  a.next=a.boss&&a.hp<a.maxHp*.5?4.2:7
 }else if(d>(a.boss?2.75:1.85)||!lineOfSight(a,target)){
  if(!a.root){
   a.blocked=chase(a,target,(a.boss?4.25:3.65)*dt,r.time)?0:a.blocked+dt
   if(a.blocked>4)reset(a)
  }
 }else if(!a.cd){
  a.blocked=0
  if(pet){pet.hp-=a.damage;r.fx('hurt',a,pet,{n:a.damage})}
  else hurt(r,a,p)
  a.cd=a.boss?1.65:2.1
 }
}
