import {creature} from './visibility.mjs'
import {dist,beasts,bosses,lineOfSight} from '../../shared/world.mjs'
import {windup,resolveAttack} from './encounters.mjs'
import {approach,chase,homeward,wander} from './navigation.mjs'
import {hit,hurt} from './impact.mjs'
import {tickHexes} from './casting.mjs'
import {bitten} from './kits/thornkeeper.mjs'

// Long necks and long jaws bite from further off than a wolf does, so the
// body keeps clear of whoever it is biting.
const stretch={31:2.5,32:3.2}
export function spawn(s,i){
 const [name,face,level,maxHp,damage]=beasts[s.type],boss=bosses.includes(s.type)
 return {...s,id:'e'+i,name,face,level,maxHp,hp:maxHp,damage,home:s,boss,reach:Math.max(boss?2.75:1.85,(stretch[face]||0)+(boss&&stretch[face]?.5:0)),angle:i*2.4,
  cd:1,root:0,stun:0,taunt:0,recover:0,threat:new Map(),contributors:new Set(),hexes:[],slow:0,weak:0,weakBy:0,victim:null,cast:null,next:5,walk:false,route:null,returning:false,blocked:0}
}
export function petTick(r,p,dt){
 const w=p.pet
 if(!w)return
 if(w.hp<=0){p.pet=null;p.tell('Your wolf returns to the wood. Call it again when you are ready.','info');return}
 // A companion left far behind finds its own way back.
 if(dist(w,p)>34){w.x=p.x-Math.sin(p.angle)*1.5;w.z=p.z-Math.cos(p.angle)*1.5;w.target=null}
 const quarry=creature(r,w.target)
 const a=quarry?.hp&&dist(quarry,p)<28?quarry:null
 if(!a)w.target=null
 const to=a||p,d=dist(w,to)
 w.cd-=dt
 w.angle=Math.atan2(to.x-w.x,to.z-w.z)
 w.walk=false
 if(d>1.45||!lineOfSight(w,to))approach(w,to,10*dt,r.time)
 else if(a&&w.cd<=0){
  w.cd=1.15/(p.buffs.hunt?2:1)/(1+(p.gifts.packleader?.p||0)/100)
  r.fx('fang',w,a);bitten(r,p,hit(r,p,a,w.bite,{quiet:true,key:'wolf'}))
 }
}
function reset(a,respawn=false){
 a.victim=null;a.hexes=[];a.threat.clear();a.contributors.clear()
 a.taunt=a.root=a.stun=a.slow=a.weak=0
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
 if(a.hexes.length){tickHexes(r,a,dt);if(!a.hp)return}
 for(let k of ['taunt','cd','root','stun','next','slow','weak'])a[k]=Math.max(0,a[k]-dt)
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
 if(!a.next&&a.level>=2&&dist(a,p)<(a.boss?24:[19,22,24,32].includes(a.face)?11:5)&&lineOfSight(a,p)){
  a.cast=windup(r,a,p)
  a.next=a.boss&&a.hp<a.maxHp*.5?4.2:7
 }else if(d>a.reach||!lineOfSight(a,target)){
  if(!a.root){
   a.blocked=chase(a,target,(a.boss?4.25:3.65)*(a.slow?a.boss?.75:.5:1)*dt,r.time)?0:a.blocked+dt
   if(a.blocked>4)reset(a)
  }
 }else if(!a.cd){
  a.blocked=0
  if(pet){pet.hp-=a.damage;r.fx('hurt',a,pet,{n:a.damage})}
  else hurt(r,a,p)
  a.cd=a.boss?1.65:2.1
 }
}
