// From a key press to its effect: checks, cast bars, channels and the
// lingering work a spell leaves behind.
import {creature} from './visibility.mjs'
import {teleport} from './movement.mjs'
import {dist,move,solid,inside,lineOfSight} from '../../shared/world.mjs'
import {knows,pathFor,poolName} from '../../shared/spellbook.mjs'
import {grant,shed,rewind,spendStack,hidden,surface,shapeOf,become} from './buffs.mjs'
import {mark,afflict,smoulder,wound,close,tickMarks} from './marks.mjs'
import {focus,build,hit,heal,around,stun,root,pull,shove,taunt,members,location,patients,wounded,shield,power,tempo,bonus,has,emit} from './impact.mjs'
import {acts,rules,checks,plants} from './kits/index.mjs'

export const recovery=1
// A key-up can trail the cast that follows it by a packet or two. Movement
// inside this window belongs to the step before the spell.
const grace=.18
const slot=(p,key)=>p.kit.find(s=>s.key===key)?.id
export const lesson=(p,key)=>p.kit.find(s=>s.key===key)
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
 const step=dt*(1+bonus(p,'rush'))
 for(let i=0;i<p.cd.length;i++)if(p.cd[i]){
  p.cd[i]=Math.max(0,p.cd[i]-step)
  if(!p.cd[i]){p.cd[i]=0;recovered(p,i)}
 }
}

// One use of one ability. Kits speak to the realm only through these verbs.
export class Use{
 constructor(r,p,s,a,terms,spent=0){
  this.r=r;this.p=p;this.s=s;this.a=a;this.v=s.v;this.key=s.key;this.terms=terms;this.spent=spent;this.from=location(p)
  // Whether the hero struck from hiding, also once they have shown themselves.
  this.veiled=!!hidden(p)||!!p.buffs.lightsdown
 }
 hit(mult,to=this.a,extra={}){return hit(this.r,this.p,to,mult,{key:this.key,certain:this.terms.certain,...extra})}
 mend(mult,to=this.a,extra={}){return heal(this.r,this.p,to,mult*this.p.healingPower,{key:this.key,certain:this.terms.certain,...extra})}
 restore(percent,to=this.p){return heal(this.r,this.p,to,to.maxHp*percent/100,{quiet:true})}
 ward(mult,time,to=this.p,key=this.key){shield(to,mult*(this.s.aim==='ally'?this.p.healingPower:power(this.p)),time,{key,by:this.p})}
 gain(n=1,to=this.a){
  const on=pathFor(this.p).resource?.on
  if(on)return plants[on](this,to,n)
  const over=build(this.p,n)
  if(over)emit(this.r,this.p,'over',{n:over})
 }
 foes(radius=this.s.radius,at=this.p){return around(this.r,at,radius)}
 // The closest others around a foe.
 near(radius=this.s.radius,count=99,a=this.a){
  return around(this.r,a,radius).filter(foe=>foe!==a).sort((x,y)=>dist(a,x)-dist(a,y)).slice(0,count)
 }
 front(radius=this.s.radius,width=.2){
  const {p}=this,u=Math.sin(p.angle),v=Math.cos(p.angle)
  return around(this.r,p,radius).filter(a=>{
   const d=dist(p,a)
   return d<1.2||(a.x-p.x)/d*u+(a.z-p.z)/d*v>width
  }).sort((x,y)=>dist(p,x)-dist(p,y))
 }
 line(length=this.s.length,width=this.s.width,from=this.p,angle=this.p.angle){
  const u=Math.sin(angle),v=Math.cos(angle)
  const along=a=>(a.x-from.x)*u+(a.z-from.z)*v
  return around(this.r,from,length+1).filter(a=>along(a)>=-.6&&along(a)<=length&&Math.abs((a.x-from.x)*v-(a.z-from.z)*u)<=width/2+.4)
   .sort((x,y)=>along(x)-along(y))
 }
 friends(radius=this.s.radius,at=this.p){return patients(this.p,at,radius)}
 fx(type,to,extra={}){this.r.fx(type,this.p,to,{k:this.s.k,...extra})}
 arc(from,to){this.r.fx('arc',from,to,{k:this.s.k})}
 buff(id,time,to=this.p,force){grant(this.r,to,id,time,force)}
 mark(a,id,time,force){return mark(a,id,time,force)}
 // Something that keeps happening. It ends early if it returns false.
 every(seconds,times,run,extra={}){
  const task={p:this.p,k:this.s.k,key:this.key,next:extra.wait??seconds,every:seconds,times,run,...extra}
  this.r.pulses.push(task)
  return task
 }
 field(time,at,run,{every=1,wait=0,radius=this.s.radius,...extra}={}){
  const center=location(at)
  return this.every(every,Math.round(time/every),task=>run(center,task),{center,radius,wait,span:time,until:this.r.time+time,...extra})
 }
 dot(a,time,mult,extra={}){return afflict(this.r,this.p,a,{key:this.key,k:this.s.k,time,mult,...extra})}
 // Healing over time keeps its rhythm when it is renewed.
 hot(to,time,mult,id,{key=this.key,...extra}={}){
  grant(this.r,to,id,time)
  to.buffs[id]=time
  const old=this.r.pulses.find(t=>t.hot===id&&t.target===to&&t.p===this.p)
  if(old){old.times=Math.ceil(time);old.mult=mult;return old}
  return this.every(1,Math.ceil(time),task=>{
   if(!task.lasts&&!to.buffs[task.shown||id]||!to.hp||!members(this.p).includes(to))return false
   heal(this.r,this.p,to,task.mult*this.p.healingPower,{key,tick:true})
   emit(this.r,this.p,'grow',{t:to,key})
   return task.grow?.(task)
  },{hot:id,target:to,mult,...extra})
 }
}
export const curse=wound
export function tickHexes(r,a,dt){
 for(const hex of [...a.hexes]){
  if(!a.hexes.includes(hex))continue
  if(!r.players.has(hex.p.id)||!hex.p.hp){close(a,hex);continue}
  if(!hex.keep?.(a))hex.left-=dt
  if((hex.next-=dt*(hex.pace?.(a,hex)||1))<=.00001){
   hex.next+=1
   if(hex.mult)hit(r,hex.p,a,hex.mult*(hex.n||1)*(hex.boost?.(a,hex)||1),{key:hex.key,dot:true})
   if(!a.hp)return
   hex.beat?.(a,hex,r)
  }
  if(hex.left<=.00001){
   close(a,hex)
   hex.end?.(a,hex,r)
   if(!a.hp)return
   emit(r,hex.p,'fade',{a,key:hex.key,hex})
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
   if(!alive)task.done?.(task)
  }
  if(!alive){
   const i=r.pulses.indexOf(task)
   if(i>=0)r.pulses.splice(i,1)
  }
 }
}

// What the moment has changed about a spell: its price, whether it still
// needs a cast, whether it is ready at once, works on any foe, can be cast
// on the move, and how far it reaches.
export function terms(p,s,a){
 const t={price:s.cost,spend:s.spend,gain:s.gain,quick:false,ready:false,any:false,walk:s.mobile>0,range:s.range,certain:false,pace:1,uses:[]}
 for(const rule of rules[s.key]||[])rule(p,t,s,a)
 for(const rule of rules['*'+p.c]||[])rule(p,t,s,a)
 return t
}
const changed=(p,s)=>rules[s.key]||rules['*'+p.c]
const priceOf=(p,t)=>p.pool==='mana'?t.price*p.maxMana/100:t.price
// So a key can light up and show its real price.
export function offers(p){
 const out={}
 for(const s of p.kit){
  if(s.passive||!knows(p,s.id))continue
  if(s.key==='afterimage'&&p.anchor){out[s.id]=[0,0,true,true,false,true,0];continue}
  if(!changed(p,s))continue
  const t=terms(p,s)
  if(t.price!==s.cost||t.spend!==s.spend||t.quick||t.ready||t.any||t.walk!==s.mobile>0||t.range!==s.range)out[s.id]=[t.price,t.spend,t.quick,t.ready,t.any,t.walk,t.range]
 }
 return out
}

const friend=(p,id)=>members(p).find(ally=>ally.id===id)
function aim(r,p,s,m,t){
 const kind=t.aim||s.aim
 if(kind==='ground'){
  const {x,z}=m
  if(!Number.isFinite(x)||!Number.isFinite(z)||!inside(x,z)||solid(x,z,.12))return void p.fail('Choose open ground.')
  return {x,z}
 }
 if(kind==='fallen'){
  const a=[friend(p,m.target),...members(p)].find(q=>q&&!q.hp&&dist(p,q)<=t.range)
  return a||void p.fail('Nobody nearby has fallen.')
 }
 const foe=()=>creature(r,m.target),ally=()=>friend(p,m.target)||p
 const a=kind==='enemy'?foe():kind==='ally'?ally():kind==='either'?foe()||ally():p
 if(!a?.hp)return void p.fail('Select a living target.')
 return a
}
function reaches(p,a,range,slack=0){
 if(!range||a===p)return true
 if(dist(p,a)>range+slack+(a.boss?1:0)){p.fail('Out of range • '+range+'m');return false}
 if(!lineOfSight(p,a)){p.fail('Line of sight blocked.');return false}
 return true
}
const dead=a=>!a.hp
// Everything a spell asks of the moment, apart from its target.
function allowed(p,s,t){
 if(s.form==='bear'&&!p.buffs.bear)return 'Take Bear Form first.'
 if(s.needs==='fade'&&!hidden(p)&&!p.buffs.lightsdown)return 'You have to be hidden for that.'
 if(s.calm&&p.combat)return 'Not during a fight.'
 if(p.energy<priceOf(p,t)-1e-6)return 'Not enough '+poolName(pathFor(p))+'.'
 if(p.charge<(s.all&&t.spend?1:t.spend))return 'Not enough '+pathFor(p).resource.name+'.'
 return ''
}
export function cast(r,p,m){
 const id=m.slot,s=Number.isInteger(id)&&p.kit[id]
 if(!s||s.passive)return
 if(!knows(p,id)){
  if(p.level<s.level)return p.fail('Requires level '+s.level+'.')
  return p.fail(s.talent===undefined?'Visit your class trainer in Bellhaven to learn this ability.':'Take the talent '+s.name+' first (N).')
 }
 if(p.buffs.silence&&id!==0&&!s.hushproof)return p.fail('Hushed. Use your basic attack.')
 if(has(p,'still'))return
 if(s.key==='afterimage'&&rewind(r,p))return
 const shape=shapeOf(p)
 if((p.casting||p.gcd>0)&&!s.reflex)return
 let t=terms(p,s)
 if(!t.ready&&stock(p,s)<1)return
 const refused=allowed(p,s,t)
 if(refused)return p.fail(refused)
 const a=aim(r,p,s,m,t)
 if(!a||!reaches(p,a,t.range))return
 t=terms(p,s,a)
 if(s.below&&!t.any&&a.hp>a.maxHp*s.below/100)return p.fail('Only below '+s.below+'% health.')
 const objection=checks[s.key]?.({r,p,s,a,t})
 if(objection)return p.fail(objection)
 if(shape&&!s.form)become(r,p,'')
 if(p.buffs.playdead&&s.key!=='playdead')surface(r,p)
 const time=t.quick?0:(s.channel||s.cast*t.pace)/tempo(p)
 p.gather=null;p.mounted=false
 if(!s.reflex)p.gcd=s.gcd/tempo(p)
 if(p!==a)p.angle=Math.atan2(a.x-p.x,a.z-p.z)
 if(!time)return resolve(r,p,s,a,t)
 p.casting={id,k:s.k,name:s.name,left:time,total:time,pace:tempo(p),channel:!!s.channel,mobile:t.walk,hushproof:s.hushproof,grace,start:r.time,target:a}
 if(s.channel)resolve(r,p,s,a,t)
 else r.fx('begin',p,a,{k:s.k,time})
}
export function resolve(r,p,s,a,t=terms(p,s,a)){
 const paid=!t.spend?0:s.all?p.charge:t.spend
 const spent=t.count??(paid||s.spend&&(s.all?p.maxCharge:s.spend)||0)
 focus(p,-priceOf(p,t))
 if(s.cd&&!t.ready){
  p.used[s.id]=(p.used[s.id]||0)+1
  if(!p.cd[s.id])p.cd[s.id]=s.cd
 }
 if(paid)build(p,-paid)
 const c=new Use(r,p,s,a,t,spent)
 if(!s.quiet)surface(r,p)
 for(const id of t.uses)spendStack(p,id)
 if(s.id===0&&p.gear.ring==='quillband')focus(p,1)
 r.fx('cast',p,a,{k:s.k,from:c.from,...(s.radius?{radius:s.radius}:{}),...(spent>1?{spent}:{})})
 const act=acts[s.key]
 if(!act)throw Error('No rule for '+s.key)
 if(s.channel){
  // Ticks land while the bar empties. Letting go keeps what already fell.
  const casting=p.casting,ground=s.aim==='ground'
  c.every(s.every/casting.pace,Math.round(s.channel/s.every),task=>{
   if(p.casting!==casting)return false
   if(!ground&&a!==p&&(dead(a)||dist(p,a)>t.range+4||!lineOfSight(p,a))){p.casting=null;return false}
   act(c,task)
   if(task.times>1)return
   p.casting=null
   if(t.gain)c.gain(t.gain)
  },ground?{center:a,radius:s.radius,span:s.channel,until:r.time+s.channel}:{})
 }else if(act(c)!=='counted'&&t.gain)c.gain(t.gain)
 if(spent)emit(r,p,'spend',{n:spent,paid,key:s.key,a,use:c})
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
 if(!s||s.aim==='enemy'&&dead(a)||s.aim==='ally'&&dead(a)||s.aim==='fallen'&&!dead(a))return
 const t=terms(p,s,a)
 if(!reaches(p,a,t.range,2))return
 const refused=allowed(p,s,t)
 if(refused)return p.fail(refused)
 if(p!==a)p.angle=Math.atan2(a.x-p.x,a.z-p.z)
 resolve(r,p,s,a,t)
}
// Breaking a foe's spell rewards the hero who was paying attention, and
// keeps the foe quiet for a while.
export function interrupt(c,a=c.a,lock=3){
 if(!a.cast||a.immune||a.still||a.cast.steady)return false
 const title=a.cast.title
 a.cast=null
 hush(a,lock)
 c.p.tell(a.name+' interrupted.','info')
 c.fx('broken',a)
 emit(c.r,c.p,'interrupt',{a,title,key:c.key,use:c})
 return true
}
export const hush=(a,time)=>{a.next=Math.max(a.next,time);a.cd=Math.max(a.cd,.5)}
export function leap(c,to,stop=1.3){
 const {p}=c,d=dist(p,to)
 if(d>stop){move(p,(to.x-p.x)*(1-stop/d),(to.z-p.z)*(1-stop/d));teleport(p)}
}
export {hit,heal,around,stun,root,pull,shove,taunt,shield,wounded,patients,members,focus,build,grant,shed,emit,power,location,mark,afflict,smoulder,close,tickMarks}
