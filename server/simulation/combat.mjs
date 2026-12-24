import {dist,beasts,bosses,wardenTypes,lineOfSight} from '../../shared/world.mjs'
import {temper} from '../../shared/world/tempers.mjs'
import {windup,resolveAttack} from './encounters.mjs'
import {chase,homeward} from './navigation.mjs'
import {choose,master} from './threat.mjs'
import {slowness,lag,napping,weakness} from './marks.mjs'
import {notice,clamour,panic,flee,jostle,idle,guarded} from './senses.mjs'
import {passageTo} from './passages.mjs'
import {agenda} from './wardens.mjs'
import {hurt} from './impact.mjs'
import {tickHexes,tickMarks} from './arts.mjs'
import {mark} from './marks.mjs'

// Long necks and long jaws bite from further off than a wolf does, so the
// body keeps clear of whoever it is biting.
const stretch={31:2.5,32:3.2}
// How far a creature follows from where the fight began. As long as blows
// land on either side it goes further than that. A named beast goes further
// still, and lets its hunters know before it turns around.
export const leash={calm:34,angry:58,temper:6,named:26,notice:16}
export const homing=6.6
// Rams, stags, bears, bison and snappers do not go down quietly.
const furious=[18,20,28,30,31]
export function spawn(s,i){
 const [name,face,level,maxHp,damage]=beasts[s.type],boss=bosses.includes(s.type)||wardenTypes.includes(s.type)
 const mood=temper(s.type,face)
 const fury=!boss&&furious.includes(face)
 return {...s,...mood,fury,run:wardenTypes.includes(s.type)?4.25:boss?Math.min(5.5,mood.run):mood.run,
  id:'e'+i,name,face,level,maxHp,hp:maxHp,damage,home:s,boss,reach:Math.max(boss?2.75:1.85,(stretch[face]||0)+(boss&&stretch[face]?.5:0)),angle:i*2.4,
  cd:1,root:0,stun:0,taunt:0,recover:0,threat:new Map(),contributors:new Set(),hexes:[],marks:new Map(),victim:null,cast:null,next:5,walk:false,route:null,returning:false,blocked:0,
  anchor:null,heat:0,shout:1,called:false,flight:null,fled:false}
}
// Where it stood when the fight began, or its own patch of ground.
const post=a=>a.anchor||a.home
function reset(a,respawn=false){
 a.victim=null;a.hexes=[];a.marks.clear();a.threat.clear();a.contributors.clear()
 a.taunt=a.root=a.stun=0
 a.cd=1;a.next=5;a.cast=null;a.followUp=false;a.hp=a.maxHp;a.route=null;a.blocked=0;a.roused=false
 a.called=a.fled=a.raged=a.wavering=false;a.flight=null;a.shout=1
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
 if(a.marks.size)tickMarks(a,dt)
 // Numb fingers and a heavy head slow down blows and spells alike.
 const beat=dt*lag(a)
 for(let k of ['taunt','root','stun'])a[k]=Math.max(0,a[k]-dt)
 for(let k of ['cd','next'])a[k]=Math.max(0,a[k]-beat)
 if(a.still){if(a.cast)a.cast.left=Math.max(0,a.cast.left-dt);return}
 if(a.stun||napping(a))return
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
 // A helper fights in the name of its hero.
 const p=master(r,target),pet=p===target?null:target
 if(!a.anchor){
  a.anchor={x:a.x,z:a.z};a.trail=null;a.route=null;a.heat=r.time
  if(!a.called)r.fx('aggro',a,p)
 }
 if(!a.below){
  const far=dist(a,a.anchor),extra=a.boss?leash.named:0,end=(r.time-a.heat<leash.temper?leash.angry:leash.calm)+extra
  if(far>end||a.trail?.length>96+2*extra||guarded(a,.78)&&!guarded(a.anchor,.78)){reset(a);return}
  if(extra){
   const near=leash.angry+extra-leash.notice
   if(far>near&&!a.wavering){a.wavering=true;for(const id of a.threat.keys())r.players.get(id)?.tell(a.name+' is about to turn back. Lead it home.','warden')}
   else if(far<near-10)a.wavering=false
  }
 }
 if(a.below&&!a.roused){a.roused=true;r.rouse(a,p)}
 a.returning=false
 a.victim=target.id
 // Nobody rests while something is still after them.
 for(const id of a.threat.keys()){const q=r.players.get(id);if(q)q.combat=Math.max(q.combat,1.2)}
 if(a.fury&&!a.raged&&a.hp<a.maxHp*.35){
  // Cornered beasts fight harder for a while. The right shot calms them.
  a.raged=true;mark(a,'enraged',12,{weak:-30,boon:true});r.fx('rage',a,a)
 }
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
  if((c.left-=beat)<=0){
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
   a.blocked=chase(a,way,a.run*slowness(a)*dt,r.time)?0:a.blocked+dt
   if(a.blocked>4&&!a.below)reset(a)
  }
 }else if(a.cd)jostle(r,a,target,dt)
 else{
  if(d<=a.reach)a.blocked=0
  a.heat=r.time
  if(pet){const n=Math.ceil(a.damage*weakness(a));pet.hp-=n;r.fx('hurt',a,pet,{n})}
  else hurt(r,a,p)
  a.cd=a.boss?1.65:2.1
 }
}
