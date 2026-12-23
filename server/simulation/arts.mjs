// From a key press to its effect: checks, cast bars, channels and the
// lingering work a spell leaves behind.
import {creature} from './visibility.mjs'
import {teleport} from './movement.mjs'
import {dist,move,solid,inside,lineOfSight} from '../../shared/world.mjs'
import {CLASSES} from '../../shared/classes.mjs'
import {knownRank} from '../../shared/spellbook.mjs'
import {grant,shed,rewind,spendStack} from './buffs.mjs'
import {focus,build,hit,heal,around,stun,root,pull,shove,taunt,members,location,patients,wounded,shield,power,tempo,emit} from './impact.mjs'
import {acts} from './kits/index.mjs'

export const recovery=1
// A key-up can trail the cast that follows it by a packet or two. Movement
// inside this window belongs to the step before the spell.
const grace=.18
const slot=(p,key)=>p.kit.find(s=>s.key===key)?.id
// A spell with several charges recovers them one after another.
export const stock=(p,s)=>s.charges-(p.used[s.id]||0)
export function cool(p,key,seconds){
 const id=slot(p,key)
 if(id===undefined||!p.cd[id])return
 p.cd[id]=Math.max(0,p.cd[id]-seconds)
 if(!p.cd[id])recovered(p,id)
}
export function ready(p,...keys){
 for(const key of keys){
  const id=slot(p,key)
  if(id!==undefined&&p.cd[id]){p.cd[id]=0;recovered(p,id)}
 }
}
function recovered(p,id){
 p.used[id]=Math.max(0,(p.used[id]||0)-1)
 if(p.used[id])p.cd[id]=p.kit[id].cd
}
export function tickCooldowns(p,dt){
 for(let i=0;i<p.cd.length;i++)if(p.cd[i]){
  p.cd[i]=Math.max(0,p.cd[i]-dt)
  if(!p.cd[i]){p.cd[i]=0;recovered(p,i)}
 }
}

// One use of one ability. Kits speak to the realm only through these verbs.
export class Use{
 constructor(r,p,s,a,spent=0){
  this.r=r;this.p=p;this.s=s;this.a=a;this.v=s.v;this.key=s.key;this.spent=spent;this.from=location(p)
 }
 hit(mult,to=this.a,extra={}){return hit(this.r,this.p,to,mult,{key:this.key,...extra})}
 mend(mult,to=this.a,extra={}){return heal(this.r,this.p,to,mult*this.p.healingPower,{key:this.key,...extra})}
 restore(percent,to=this.p){return heal(this.r,this.p,to,to.maxHp*percent/100,{quiet:true})}
 ward(mult,time,to=this.p){shield(to,mult*(this.s.v.ward!==undefined&&this.s.aim==='ally'?this.p.healingPower:power(this.p)),time)}
 gain(n=1){build(this.p,n)}
 foes(radius=this.s.radius,at=this.p){return around(this.r,at,radius)}
 friends(radius=this.s.radius,at=this.p){return patients(this.p,at,radius)}
 fx(type,to,extra={}){this.r.fx(type,this.p,to,{k:this.s.k,...extra})}
 arc(from,to){this.r.fx('arc',from,to,{k:this.s.k})}
 buff(id,time,to=this.p,force){grant(this.r,to,id,time,force)}
 // Something that keeps happening. It ends early if it returns false.
 every(seconds,times,run,extra={}){
  const task={p:this.p,k:this.s.k,key:this.key,next:extra.wait??seconds,every:seconds,times,run,...extra}
  this.r.pulses.push(task)
  return task
 }
 field(time,at,run,{every=1,wait=0,radius=this.s.radius}={}){
  const center=location(at)
  return this.every(every,Math.round(time/every),task=>run(center,task),{center,radius,wait,span:time,until:this.r.time+time})
 }
 dot(a,time,mult,extra={}){return afflict(this.r,this.p,a,{key:this.key,k:this.s.k,time,mult,...extra})}
 // Healing over time keeps its rhythm when it is renewed.
 hot(to,time,mult,id,{every=1}={}){
  grant(this.r,to,id,time)
  to.buffs[id]=time
  const old=this.r.pulses.find(t=>t.hot===id&&t.target===to&&t.p===this.p)
  if(old){old.times=Math.ceil(time);old.mult=mult;return old}
  return this.every(every,Math.ceil(time),task=>{
   if(!to.buffs[id]||!members(this.p).includes(to))return false
   heal(this.r,this.p,to,task.mult*this.p.healingPower,{key:this.key,tick:true})
   emit(this.r,this.p,'grow',{t:to,key:this.key})
  },{hot:id,target:to,mult})
 }
}
// Damage over time belongs to one hero and one ability. Renewing it never
// loses the tick already on its way.
export function afflict(r,p,a,{key,k,time,mult,after}){
 if(!a.hp||a.returning)return
 const old=a.hexes.find(h=>h.p===p&&h.key===key)
 if(old){old.left=time;old.mult=Math.max(mult,old.mult);return old}
 const hex={p,key,k,left:time,next:1,mult,after}
 a.hexes.push(hex)
 return hex
}
export const curse=(a,p,key)=>a.hexes?.find(h=>h.p===p&&h.key===key)
export function tickHexes(r,a,dt){
 for(const hex of [...a.hexes]){
  if(!r.players.has(hex.p.id)||!hex.p.hp){a.hexes.splice(a.hexes.indexOf(hex),1);continue}
  hex.left-=dt
  if((hex.next-=dt)<=.00001){
   hex.next+=1
   if(hex.mult)hit(r,hex.p,a,hex.mult,{key:hex.key,dot:true})
   if(!a.hp)return
  }
  if(hex.left<=.00001){
   a.hexes.splice(a.hexes.indexOf(hex),1)
   emit(r,hex.p,'fade',{a,key:hex.key})
  }
 }
}
export function pulses(r,dt){
 // Work started during a tick waits for its own turn.
 for(const task of [...r.pulses]){
  const {p}=task
  let alive=p.hp>0&&r.players.has(p.id)
  if(alive&&(task.next-=dt)<=.00001){
   task.next+=task.every
   alive=task.run(task)!==false&&--task.times>0
  }
  if(!alive)r.pulses.splice(r.pulses.indexOf(task),1)
 }
}

const instant=(p,s)=>s.key==='starbolt'?['twinmoons','rhythm'].find(id=>p.buffs[id]):
 s.key==='rewind'?['circle','longnight'].find(id=>p.buffs[id]):
 s.key==='thunderhead'?['stormborn'].find(id=>p.buffs[id]):undefined
const priceOf=(p,s)=>s.key==='lily'&&p.buffs.evergreen||s.key==='kite'&&p.buffs.updraft?0:s.key==='rewind'&&p.buffs.longnight?s.cost*.5:s.cost
const spendOf=(p,s)=>s.key==='cometlance'&&p.buffs.shooting||s.all&&p.buffs.masterstroke?0:s.spend
const weakened=(p,s,a)=>!s.below||a.hp<=a.maxHp*s.below/100||s.key==='finalhour'&&p.buffs.zenith
const roams=(p,s)=>s.mobile>0||p.buffs.breath>0
const unlimited=(p,s)=>instant(p,s)==='stormborn'||s.key==='kite'&&!!p.buffs.updraft
// What the moment has changed about each spell, so a key can light up and
// show its real price: mana, resource, no cast time, ready at once, any foe,
// castable on the move.
export function offers(p){
 const out={}
 for(const s of p.kit){
  if(!knownRank(p,s.id))continue
  if(s.key==='borrowed'&&p.anchor&&p.buffs.borrowed){out[s.id]=[0,0,true,true,false,true];continue}
  const price=priceOf(p,s),spend=spendOf(p,s),quick=!!instant(p,s),ready=unlimited(p,s),any=s.below>0&&!!weakened(p,s,{hp:1,maxHp:1}),walk=!!roams(p,s)
  if(price!==s.cost||spend!==s.spend||quick||ready||any||walk!==s.mobile>0)out[s.id]=[price,spend,quick,ready,any,walk]
 }
 return out
}

function aim(r,p,s,m){
 if(s.aim==='ground'){
  const {x,z}=m
  if(!Number.isFinite(x)||!Number.isFinite(z)||!inside(x,z)||solid(x,z,.12))return void p.fail('Choose open ground.')
  return {x,z}
 }
 const a=s.aim==='enemy'?creature(r,m.target):s.aim==='ally'?members(p).find(ally=>ally.id===m.target)||p:p
 if(!a?.hp)return void p.fail('Select a living target.')
 return a
}
function reaches(p,s,a,slack=0){
 if(!s.range)return true
 if(dist(p,a)>s.range+slack+(a.boss?1:0)){p.fail('Out of range • '+s.range+'m');return false}
 if(!lineOfSight(p,a)){p.fail('Line of sight blocked.');return false}
 return true
}
export function cast(r,p,m){
 const id=m.slot,s=Number.isInteger(id)&&p.kit[id]
 if(!s)return
 if(!knownRank(p,id))return p.fail(s.talent===undefined?'Visit your class trainer in Bellhaven to learn this spell.':'Take the talent '+s.name+' first (N).')
 if(p.buffs.silence&&id!==0&&!s.hushproof)return p.fail('Hushed. Use your basic attack.')
 if(s.key==='borrowed'&&rewind(r,p))return
 if((p.casting||p.gcd>0)&&!s.reflex)return
 const proc=instant(p,s)
 if(!unlimited(p,s)&&stock(p,s)<1)return
 if(p.level<s.level)return p.fail('Requires level '+s.level+'.')
 if(p.energy<priceOf(p,s))return p.fail('Not enough mana.')
 if(p.charge<spendOf(p,s))return p.fail('Not enough '+CLASSES[p.c].resource.name+'.')
 const a=aim(r,p,s,m)
 if(!a||!reaches(p,s,a))return
 if(!weakened(p,s,a))return p.fail('Your foe is still too strong for that.')
 const time=proc?0:(s.channel||s.cast)/tempo(p)
 p.gather=null;p.mounted=false
 if(!s.reflex)p.gcd=recovery/tempo(p)
 if(p!==a)p.angle=Math.atan2(a.x-p.x,a.z-p.z)
 if(!time){
  if(proc)proc==='twinmoons'?spendStack(p,proc):proc!=='longnight'&&shed(p,proc)
  return resolve(r,p,s,a,proc)
 }
 p.casting={id,k:s.k,name:s.name,left:time,total:time,pace:tempo(p),channel:!!s.channel,mobile:roams(p,s),hushproof:s.hushproof,grace,start:r.time,target:a}
 if(s.channel)resolve(r,p,s,a)
 else r.fx('begin',p,a,{k:s.k,time})
}
function pay(p,s,proc){
 const price=priceOf(p,s)
 p.energy-=price
 if(s.key==='kite'&&p.buffs.updraft)return spendStack(p,'updraft')
 if(s.cd&&proc!=='stormborn'){
  p.used[s.id]=(p.used[s.id]||0)+1
  if(!p.cd[s.id])p.cd[s.id]=s.cd
 }
}
export function resolve(r,p,s,a,proc){
 const spend=spendOf(p,s),free=s.spend&&!spend
 const spent=free?(s.all?5:s.spend):s.all?p.charge:s.spend
 pay(p,s,proc)
 if(free)shed(p,s.all?'masterstroke':'shooting')
 else if(spent)build(p,-spent)
 if(s.id===0&&p.gear.ring==='quillband')focus(p,1)
 const c=new Use(r,p,s,a,spent)
 c.proc=proc
 r.fx('cast',p,a,{k:s.k,from:c.from,...(p.spec?{spec:p.spec}:{}),...(s.radius?{radius:s.radius}:{}),...(spent>1?{spent}:{})})
 const act=acts[s.key]
 if(!act)throw Error('No rule for '+s.key)
 if(s.channel){
  // Ticks land while the bar empties. Letting go keeps what already fell.
  const casting=p.casting
  c.every(s.every/casting.pace,Math.round(s.channel/s.every),task=>{
   if(p.casting!==casting)return false
   if(s.aim==='enemy'&&(!a.hp||dist(p,a)>s.range+4||!lineOfSight(p,a))){p.casting=null;return false}
   act(c,task)
   if(task.times>1)return
   p.casting=null
   if(s.gain)c.gain(s.gain)
  },s.aim==='ground'?{center:a,radius:s.radius,span:s.channel,until:r.time+s.channel}:{})
 }else if(act(c)!=='counted'&&s.gain)c.gain(s.gain)
 if(spent)emit(r,p,'spend',{n:spent,key:s.key,a,free})
 emit(r,p,'cast',{key:s.key,a,use:c,spent})
}
export function tickCasting(r,p,dt){
 const c=p.casting
 if(!c)return
 c.grace=Math.max(0,c.grace-dt)
 if((c.left-=dt)>.00001)return
 // A channel closes with its own last tick.
 if(c.channel){if(c.left<-1)p.casting=null;return}
 p.casting=null
 const s=p.kit[c.id],a=c.target
 if(!s||s.aim!=='ground'&&!a.hp)return
 if(!reaches(p,s,a,2)||p.energy<priceOf(p,s)||p.charge<spendOf(p,s))return
 if(p!==a)p.angle=Math.atan2(a.x-p.x,a.z-p.z)
 resolve(r,p,s,a)
}
// Breaking a foe's spell rewards the hero who was paying attention.
export function interrupt(c,a=c.a,time=1){
 if(!a.cast)return false
 const title=a.cast.title
 stun(a,time)
 c.p.tell(a.name+' interrupted.','info')
 emit(c.r,c.p,'interrupt',{a,title,key:c.key})
 return true
}
export function leap(c,to,stop=1.3){
 const {p}=c,d=dist(p,to)
 if(d>stop){move(p,(to.x-p.x)*(1-stop/d),(to.z-p.z)*(1-stop/d));teleport(p)}
}
export {hit,heal,around,stun,root,pull,shove,taunt,shield,wounded,patients,members,focus,build,grant,shed,emit,power,location}
