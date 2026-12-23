import {creature} from './visibility.mjs'
import {dist,beasts,bosses,wardenTypes,lineOfSight} from '../../shared/world.mjs'
import {temper} from '../../shared/world/tempers.mjs'
import {windup,resolveAttack} from './encounters.mjs'
import {approach,chase,homeward} from './navigation.mjs'
import {choose} from './threat.mjs'
import {notice,clamour,panic,flee,jostle,idle,guarded} from './senses.mjs'
import {passageTo} from './passages.mjs'
import {agenda} from './wardens.mjs'
import {hit,hurt} from './impact.mjs'
import {tickHexes} from './arts.mjs'
import {bitten} from './kits/thornkeeper.mjs'

// Long necks and long jaws bite from further off than a wolf does, so the
// body keeps clear of whoever it is biting.
const stretch={31:2.5,32:3.2}
// How far a creature follows from where the fight began. As long as blows
// land on either side it goes further than that.
export const leash={calm:34,angry:58,temper:6}
export const homing=6.6
export function spawn(s,i){
 const [name,face,level,maxHp,damage]=beasts[s.type],boss=bosses.includes(s.type)||wardenTypes.includes(s.type)
 const mood=temper(s.type,face)
 return {...s,...mood,run:wardenTypes.includes(s.type)?4.25:boss?Math.min(5.5,mood.run):mood.run,
  id:'e'+i,name,face,level,maxHp,hp:maxHp,damage,home:s,boss,reach:Math.max(boss?2.75:1.85,(stretch[face]||0)+(boss&&stretch[face]?.5:0)),angle:i*2.4,
  cd:1,root:0,stun:0,taunt:0,recover:0,threat:new Map(),contributors:new Set(),hexes:[],slow:0,weak:0,weakBy:0,victim:null,cast:null,next:5,walk:false,route:null,returning:false,blocked:0,
  anchor:null,heat:0,shout:1,called:false,flight:null,fled:false}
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
  r.fx('fang',w,a);bitten(r,p,hit(r,p,a,w.bite,{quiet:true,key:'wolf',by:w}))
 }
}
// Where it stood when the fight began, or its own patch of ground.
const post=a=>a.anchor||a.home
function reset(a,respawn=false){
 a.victim=null;a.hexes=[];a.threat.clear();a.contributors.clear()
 a.taunt=a.root=a.stun=a.slow=a.weak=0
 a.cd=1;a.next=5;a.cast=null;a.followUp=false;a.hp=a.maxHp;a.route=null;a.blocked=0;a.roused=false
 a.called=a.fled=false;a.flight=null;a.shout=1
 if(respawn){a.anchor=null;a.leisure=null}
 const to=post(a)
 a.returning=!respawn&&dist(a,to)>.15
 if(!a.returning){a.x=to.x;a.z=to.z;a.trail=a.anchor=null}
}
export function think(r,a,dt){
 a.walk=false
 if(!a.hp){
  // Below ground the fallen stay down.
  if(!a.below&&(a.recover-=dt)<=0){
   for(const p of r.players.values())delete p.loot[a.id]
   reset(a,true)
  }
  return
 }
 if(a.hexes.length){tickHexes(r,a,dt);if(!a.hp)return}
 for(let k of ['taunt','cd','root','stun','next','slow','weak'])a[k]=Math.max(0,a[k]-dt)
 if(a.still){if(a.cast)a.cast.left=Math.max(0,a.cast.left-dt);return}
 if(a.stun)return
 let target=choose(r,a)
 if(!target&&a.below&&a.victim&&(target=r.quarry(a)))a.threat.set(target.id,1)
 if(!target){
  if(a.victim||a.hp<a.maxHp){reset(a);r.calm?.(a);return}
  if(a.returning){
   // A creature runs back along open ground after losing its quarry.
   // Nothing can harm it on the way.
   if(dist(a,post(a))<.14)reset(a)
   else homeward(a,homing*dt,r.time)
   return
  }
  // Sleep only idle wander. Timers, corpses, active chases and paths back
  // to camp advance even if the last observer leaves the province.
  if(!r.vision.awake(a))return
  // Being seen makes nobody hateful yet. The first blow does.
  if(!(target=notice(r,a)))return idle(r,a,dt)
  a.threat.set(target.id,0)
 }
 // A pet fights in the name of its hero.
 const pet=r.players.has(target.id)?null:target,p=pet?r.players.get(target.id.slice(1)):target
 if(!a.anchor){
  a.anchor={x:a.x,z:a.z};a.trail=null;a.route=null;a.heat=r.time
  if(!a.called)r.fx('aggro',a,p)
 }
 if(!a.below&&(dist(a,a.anchor)>(r.time-a.heat<leash.temper?leash.angry:leash.calm)||a.trail?.length>96||guarded(a,.78)&&!guarded(a.anchor,.78))){reset(a);return}
 if(a.below&&!a.roused){a.roused=true;r.rouse(a,p)}
 a.returning=false
 a.victim=target.id
 // Nobody rests while something is still after them.
 for(const id of a.threat.keys()){const q=r.players.get(id);if(q)q.combat=Math.max(q.combat,1.2)}
 clamour(r,a,p,dt)
 if(!a.flight)panic(r,a,p)
 if(a.flight)return flee(r,a,p,dt)
 if(a.duel){
  a.duel.t+=dt
  agenda(a)
  if(a.warden.act(r,a,dt,p)||!a.hp)return
 }
 if(a.cast){
  const c=a.cast
  if((c.left-=dt)<=0){
   const done=a.duel?.done
   if(done){a.duel.done=null;a.cast=null;a.cd=1.2;done();return}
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
 const d=dist(a,target)
 a.angle=Math.atan2(target.x-a.x,target.z-a.z)
 if(!a.next&&!a.warden&&a.level>=2&&d<(a.boss?24:[19,22,24,32].includes(a.face)?11:5)&&lineOfSight(a,target)){
  a.cast=windup(r,a,target)
  a.next=a.boss&&a.hp<a.maxHp*.5?4.2:7
 // A bank or a doorstep in between does not keep a claw from landing.
 }else if(!lineOfSight(a,target)||d>a.reach&&!(a.blocked>.6&&d<a.reach+1.2)){
  if(!a.root){
   const way=a.below&&!lineOfSight(a,target)?passageTo(a,target):target
   a.blocked=chase(a,way,a.run*(a.slow?a.boss?.75:.5:1)*dt,r.time)?0:a.blocked+dt
   if(a.blocked>4&&!a.below)reset(a)
  }
 }else if(a.cd)jostle(r,a,target,dt)
 else{
  if(d<=a.reach)a.blocked=0
  a.heat=r.time
  if(pet){pet.hp-=a.damage;r.fx('hurt',a,pet,{n:a.damage})}
  else hurt(r,a,p)
  a.cd=a.boss?1.65:2.1
 }
}
