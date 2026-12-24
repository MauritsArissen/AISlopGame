// What creatures do between fights and how a fight begins: they stroll, walk
// their rounds, notice heroes, call their friends and run for help.
import {dist,lineOfSight,settlements,waystones,npcs,pathDistance,solid} from '../../shared/world.mjs'
import {spatial} from '../../shared/world/geography.mjs'
import {approach,chase,clear,stroll} from './navigation.mjs'
import {hidden} from './buffs.mjs'
import {slowness} from './marks.mjs'
import {buffs} from '../../shared/classes.mjs'

const towns=spatial(settlements,t=>t.r)
const firesides=spatial([...waystones,...npcs],9)
// Nothing picks a fight with somebody who stands in a town or by a fire. The
// watch turns creatures back once they get past the first houses.
export const guarded=(o,part=1)=>towns(o.x,o.z).some(t=>dist(t,o)<t.r*part)
const sheltered=p=>guarded(p)||firesides(p.x,p.z).some(o=>dist(o,p)<9)

// A foe of your own level notices you at ten metres. Every level it has on
// you widens that, and every level you have on it brings you closer.
export const sight=10
export function range(a,p){
 const base=a.sight||(a.boss?12:sight),open=Math.min(base+6,Math.max(3.5,base+.8*(a.level-p.level)))
 // Hidden heroes get four fifths closer. Older creatures have better noses.
 const trick=hidden(p)
 if(!trick)return open
 return buffs[trick].down?0:open*Math.min(.6,.2+.04*Math.max(0,a.level-p.level))
}
export function notice(r,a){
 if(a.neutral||a.marks.has('distracted'))return null
 let best=null,close=Infinity
 for(const p of r.vision.candidates(a)||[]){
  const d=dist(a,p)
  if(!p.hp||p.settle>0||d>=range(a,p)||d>=close||!a.below&&sheltered(p)||!lineOfSight(a,p))continue
  best=p;close=d
 }
 return best
}

// Friends within earshot join in. Whoever was called does not call others,
// so one careless step never wakes a whole valley. In the open the nearest come
// first, and only so many at a time: one against a young hero, two later on,
// and one more for every friend.
export const answers=p=>(p.level<7?1:2)+(p.group?.size||1)-1
export function call(r,a,p,far=a.call){
 if(!far)return 0
 const near=r.mobs.filter(b=>b!==a&&b.hp&&!b.gone&&!b.still&&!b.boss&&b.clan===a.clan&&!b.threat.size&&!b.returning&&
  b.neutral===a.neutral&&dist(a,b)<=far&&lineOfSight(a,b)).sort((b,c)=>dist(a,b)-dist(a,c))
 const here=a.below?0:r.mobs.filter(b=>b.hp&&b.called&&b.threat.has(p.id)).length
 const come=a.below?near:near.slice(0,Math.max(0,answers(p)-here))
 for(const b of come){b.threat.set(p.id,0);b.called=true}
 return come.length
}
export function clamour(r,a,p,dt){
 if(a.called||!a.call||(a.shout-=dt)>0)return
 a.shout=2.4
 call(r,a,p)
}

// Badly hurt, some of them run to the nearest friend who is still idle.
const alone=a=>b=>b!==a&&b.hp&&!b.gone&&!b.boss&&b.clan===a.clan&&!b.threat.size&&!b.returning&&dist(a,b)<30
export function panic(r,a,p){
 if(!a.coward||a.fled||a.hp>a.maxHp*.2||a.taunt||a.root)return
 a.fled=true;a.cast=null
 const friend=r.mobs.filter(alone(a)).sort((b,c)=>dist(a,b)-dist(a,c))[0]
 a.flight={left:6,friend,turn:0}
 r.fx('flee',a,p)
 for(const id of a.threat.keys())r.players.get(id)?.tell(a.name+' tries to run away in fear!','emote')
}
export function flee(r,a,p,dt){
 const f=a.flight
 if((f.left-=dt)<=0||a.taunt){a.flight=null;a.cd=Math.max(a.cd,.5);return}
 if(a.root)return
 if(f.friend&&(!f.friend.hp||f.friend.threat.size))f.friend=null
 if(f.friend&&dist(a,f.friend)<6&&call(r,a,p,8)){a.flight=null;a.cd=1;return}
 const step=4.4*slowness(a)*dt
 if(f.friend){if(!chase(a,f.friend,step,r.time))f.friend=null;return}
 const away=Math.atan2(a.x-p.x,a.z-p.z)+f.turn
 if(!chase(a,{x:a.x+3*Math.sin(away),z:a.z+3*Math.cos(away)},step,r.time)){f.turn=f.turn>0?-f.turn:.7-f.turn;a.route=null}
}

// Two bodies never share one spot. The later one steps aside.
export function jostle(r,a,target,dt){
 for(const b of r.fray){
  if(b===a||b.victim!==a.victim||b.id>a.id||dist(a,b)>.95)continue
  const side=(a.x-target.x)*(b.z-target.z)-(a.z-target.z)*(b.x-target.x)>0?1:-1
  const d=dist(a,target)||1,u=(a.z-target.z)/d*side,v=-(a.x-target.x)/d*side
  const {angle}=a
  stroll(a,{x:a.x+u*2,z:a.z+v*2},1.9*dt)
  a.angle=angle
  return
 }
}

const pause=(least,more)=>least+Math.random()*more
// A few steps this way, a long look around. Everywhere it goes it can walk
// straight back to its home.
function spot(a){
 const far=a.neutral?7:5,road=Math.min(9,pathDistance(a.home.x,a.home.z))
 for(let i=0;i<4;i++){
  const turn=Math.random()*6.2832,d=far*Math.sqrt(.12+.88*Math.random())
  const to={x:a.home.x+d*Math.sin(turn),z:a.home.z+d*Math.cos(turn)}
  if(dist(a,to)<1.5||guarded(to)||pathDistance(to.x,to.z)<road||!clear(a.home,to.x,to.z,true)||!clear(a,to.x,to.z))continue
  return to
 }
 return clear(a,a.home.x,a.home.z)?{x:a.home.x,z:a.home.z}:null
}
function posts(r,a){
 const mates=r.mobs.filter(b=>b!==a&&!b.boss&&b.clan===a.clan&&dist(a.home,b.home)<30).sort((b,c)=>dist(a.home,b.home)-dist(a.home,c.home)).slice(0,3)
 const out=[a.home]
 for(const {home} of mates){
  // Stop a few steps short, as you would at somebody's fire.
  const d=dist(a.home,home),k=1-2.6/d,at={x:a.home.x+(home.x-a.home.x)*k,z:a.home.z+(home.z-a.home.z)*k}
  if(!solid(at.x,at.z,.5)&&!guarded(at)&&pathDistance(at.x,at.z)>=9)out.push(at)
 }
 return out.length>1?out:null
}
const walking=1.35
export function idle(r,a,dt){
 if(a.root||a.boss||a.still)return
 // Something over there fell on the floor.
 const lure=a.marks.get('distracted')
 if(lure){a.angle=Math.atan2(lure.x-a.x,lure.z-a.z);return}
 if(a.column)return march(r,a,dt)
 if(a.below)return
 const s=a.leisure??={wait:pause(0,5),to:null,beat:a.watchman&&Number(a.id.slice(1))%4===0?posts(r,a):null,i:0,stuck:0}
 if((s.wait-=dt)>0)return
 if(s.beat){
  const to=s.beat[s.i%s.beat.length]
  if(dist(a,to)<.3||s.stuck>2){s.i++;s.stuck=0;s.wait=pause(1,4);a.route=null;return}
  s.stuck=approach(a,to,walking*dt,r.time,0)?0:s.stuck+dt
  return
 }
 s.to??=spot(a)
 if(!s.to||dist(a,s.to)<.05){s.to=null;s.wait=pause(a.neutral?5:4,9);return}
 if(!stroll(a,s.to,walking*.85*dt)){s.to=null;s.wait=1}
}
// A procession: the first one still standing leads, the others keep their
// places behind.
function march(r,a,dt){
 const {beat,mates}=a.column,lead=mates.find(b=>b.hp)
 if(a===lead){
  if((a.column.wait=(a.column.wait||0)-dt)>0)return
  // Wait for whoever is still on the way back from a fight.
  if(mates.some(b=>b.hp&&(b.returning||b.threat.size||dist(a,b)>7)))return
  const i=mates[0].column.i??=0,to=beat[i%beat.length]
  if(dist(a,to)<.3){mates[0].column.i=i+1;a.column.wait=pause(1.5,2.5);return}
  approach(a,to,walking*dt,r.time,0)
  return
 }
 const [u,v]=a.column.place,s=Math.sin(lead.angle),c=Math.cos(lead.angle)
 const to={x:lead.x+u*c+v*s,z:lead.z-u*s+v*c},d=dist(a,to)
 if(d>.25&&!solid(to.x,to.z,.45)){approach(a,to,Math.min(3.4,walking*(1+d*.7))*dt,r.time,0)}
 if(!a.walk&&d<=.25)a.angle=lead.angle
}
