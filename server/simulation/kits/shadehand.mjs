import {dist,move,solid,inside} from '../../../shared/world.mjs'
import {teleport} from '../movement.mjs'
import {hit,heal,stun,build,focus,grant,shed,ready,interrupt,hush,curse,afflict,close,patients,members,lesson} from '../arts.mjs'
import {stacks,revive,spendStack,hidden} from '../buffs.mjs'
import {lull,bleeding} from '../marks.mjs'
import {forget} from '../threat.mjs'

// Every cut that carries what is on the blades.
const strikes=new Set(['quickcut','backstab','handfulofknives','coldhand','redribbon','twisttheknife','bitterend','ringofknives','athousandcuts','sawtooth','spitdart'])
const finishers=new Set(['openvein','twisttheknife','bitterend','redmist'])
const behind=(p,a)=>(p.x-a.x)*Math.sin(a.angle)+(p.z-a.z)*Math.cos(a.angle)<0
const wounds=(a,p)=>a.hexes.filter(h=>h.p===p&&h.bleed)
const coat=c=>{c.buff(c.key,3600)}
const venom=(a,p)=>curse(a,p,'venom')
const foul=h=>h.bleed||h.key==='venom'
// Open Wide makes everything that already hurts work twice as fast.
const pace=(a,h)=>curse(a,h.p,'wide')?2:1
function poison(r,p,a,n=1){
 const s=lesson(p,'widowskiss'),old=venom(a,p)?.n||0
 const wound=afflict(r,p,a,{key:'venom',time:s.v.time,mult:s.v.tick,pace,boost:(foe,h)=>p.gifts.widow&&h.n>=s.v.most?1+p.gifts.widow.p/50:1})
 if(wound)wound.n=Math.min(s.v.most,old+n)
}
const vein=(c,a,points)=>c.dot(a,c.v.time+c.v.each*points,c.v.tick,{bleed:true,pace,points})
function vanish(r,p){
 forget(r,p)
 grant(r,p,'fade')
 p.casting=null
}
function shadow(r,p){
 const v=p.gifts.deathbyshadow
 if(v)grant(r,p,'deathbyshadow',v.s,{stacks:v.n})
}

// The belt of an Apothecary.
const drinks=['elixirfury','elixirofquicksilver','elixirofstone','elixirofsecondwind']
export function tonic(c,to,n=1){
 const {r,p}=c
 if(!to?.hp)return
 const more=1+(p.gifts.strongtonic?.p||0)/100
 const level=Math.min(3,stacks(to,'tonic')+n)
 const task=c.hot(to,15,.09*more,'tonic',{key:'tonic'})
 to.force.tonic={stacks:level}
 task.mult=.09*more*level
 task.grow=t=>{t.times=Math.max(1,Math.ceil(to.buffs.tonic||0))+1}
}
// Shake Well turns one bottle into a round. Elixirs lose a third of their
// strength on the way.
function round(c,to){
 const {p}=c,shaken=c.terms.shaken,all=[to]
 if(shaken)for(const q of patients(p,to,shaken,to)){c.arc(to,q);all.push(q)}
 else if(c.terms.house)for(const q of patients(p,to,14,to).slice(0,2)){c.arc(to,q);all.push(q)}
 return all
}
const elixir=(id,make)=>c=>{
 const {p,a,v}=c,share=c.terms.shaken?2/3:1
 for(const to of round(c,a))c.buff(id,v.time,to,{...make(v,share),second:!!p.gifts.mixeddrinks})
 if(id==='elixirfury'&&p.gifts.kinderfury&&a!==p)c.buff(id,v.time,p,{...make(v,p.gifts.kinderfury.p/100),second:!!p.gifts.mixeddrinks})
 if(c.terms.shaken)spendStack(p,'shakewell')
}
const fury=(v,k)=>({dealt:1+v.rise*k/100,healing:1+v.rise*k/100})
const silver=(v,k)=>({haste:v.haste*k/100,rush:v.haste*k/100})
const stone=(v,k)=>({taken:1-v.cut*k/100})
export const acts={
 quickcut(c){c.hit(c.v.hit);drip(c)},
 fade(c){c.buff('fade')},
 cuttheword(c){interrupt(c,c.a,c.v.lock)||hush(c.a,c.v.lock)},
 keyhole(c){
  const {p,a,v}=c
  const x=a.x-Math.sin(a.angle)*1.5,z=a.z-Math.cos(a.angle)*1.5
  if(inside(x,z)&&!solid(x,z,.4)){p.x=x;p.z=z}
  else{const d=dist(p,a)||1;move(p,(a.x-p.x)*(1-1.5/d),(a.z-p.z)*(1-1.5/d))}
  p.angle=Math.atan2(a.x-p.x,a.z-p.z);teleport(p)
  c.buff('keyhole',8,p,{rise:v.rise})
 },
 widowskiss:coat,slowroot:coat,numbleaf:coat,honeyglaze:coat,
 lightsout(c){lull(c.r,c.p,c.a,'sapped',c.v.time)},
 handfulofknives(c){for(const foe of c.front(c.s.radius,.2).slice(0,c.v.count)){c.arc(c.p,foe);c.hit(c.v.hit,foe)}},
 vanish(c){
  const {r,p}=c,friend=p.gifts.accomplice&&patients(p,p,p.gifts.accomplice.m,p).sort((x,y)=>dist(p,x)-dist(p,y))[0]
  vanish(r,p)
  if(friend){forget(r,friend);grant(r,friend,'shadowed',10)}
  shadow(r,p)
 },
 violetcloak(c){c.buff('violetcloak',c.v.time);if(c.p.gifts.catlanding)c.restore(c.p.gifts.catlanding.p)},
 coldhand(c){stun(c.a,c.v.stun);c.p.combat=6;c.a.threat.set(c.p.id,(c.a.threat.get(c.p.id)||0)+1)},
 throwncoin(c){
  for(const foe of c.foes(c.s.radius,c.a))if(!foe.threat.size&&!foe.boss)c.mark(foe,'distracted',c.v.time,{x:c.a.x,z:c.a.z})
 },
 framejob(c){c.p.scapegoat=c.a===c.p?null:c.a;c.buff('framejob',c.v.time)},
 borrowedshadows(c){for(const friend of members(c.p))if(friend.hp&&dist(c.p,friend)<=c.s.radius)c.buff('shadowed',c.v.time,friend)},

 backstab(c){
  const {p,a,v}=c,back=behind(p,a)||p.buffs.lightsdown
  c.hit(back?v.back:v.hit)
  if(back)c.gain()
 },
 openvein(c){c.hit(c.v.tick,c.a,{quiet:true});c.restore(c.v.back*c.spent);if(c.a.hp)vein(c,c.a,c.spent)},
 twisttheknife(c){
  const {p,a,v,spent}=c
  c.hit(v.each*spent*(bleeding(a,p)?1+v.more/100:1))
  const open=p.gifts.neverdry&&spent>=5&&curse(a,p,'openvein')
  if(open){const s=lesson(p,'openvein');open.left=s.v.time+s.v.each*(open.points||5)}
 },
 redribbon(c){
  interrupt(c,c.a,c.v.lock)||hush(c.a,c.v.lock)
  c.hit(c.v.tick)
  if(c.a.hp)c.dot(c.a,c.v.time,c.v.tick,{bleed:true,pace})
 },
 bitterend(c){
  const {r,p,a,v,spent}=c,wound=venom(a,p),n=wound?.n||0
  c.hit(v.each*spent+v.stack*n)
  if(!n)return
  const stay=Math.max(p.gifts.sweettooth?.n||0,p.gifts.widow&&n>=lesson(p,'widowskiss').v.most?Math.floor(n/2):0)
  if(a.hp&&stay&&n>stay)wound.n=stay
  else if(!stay)close(a,wound)
  const after=p.gifts.aftertaste
  if(after)for(const foe of c.near(after.m)){c.arc(a,foe);poison(r,p,foe,after.n)}
 },
 ringofknives(c){
  const {p}=c,foes=c.foes()
  for(const foe of foes){
   c.hit(c.v.hit,foe)
   if(p.gifts.messy)for(const h of wounds(foe,p))h.left+=p.gifts.messy.s
  }
  if(foes.length)c.gain(foes.length>=4?2:1)
 },
 redmist(c){c.buff('redmist',c.v.time+c.v.each*c.spent,c.p,{haste:c.v.haste/100,flow:c.v.flow/100})},
 openwide(c){
  const {r,p,a,v}=c
  afflict(r,p,a,{key:'wide',time:v.time})
  for(const h of a.hexes)if(h.p===p&&foul(h))h.pace=pace
 },
 thenextname(c){
  const {p,a,v}=c
  build(p,v.give)
  afflict(c.r,p,a,{key:'named',time:3600,fall:()=>ready(p,'thenextname')})
 },
 lightsdown(c){
  c.buff('lightsdown',c.v.time)
  if(c.p.gifts.encore)focus(c.p,999)
  shadow(c.r,c.p)
 },
 athousandcuts(c){
  const {r,p,v,s}=c
  c.buff('athousandcuts',v.time)
  let last=null
  c.every(v.time/v.count,v.count,()=>{
   const foes=c.foes(s.radius).filter(foe=>foe.threat.size||foe===c.first)
   const foe=foes.filter(b=>b!==last)[Math.floor(Math.random()*Math.max(1,foes.length-(last?1:0)))]||foes[0]
   if(!foe)return
   last=foe
   r.fx('fang',p,foe,{k:s.k});c.hit(v.hit,foe)
  },{wait:.05})
 },
 sawtooth(c){c.hit(c.v.hit);afflict(c.r,c.p,c.a,{key:'sawn',time:c.v.time})},

 redflask(c){
  const {p,a,v}=c
  for(const to of round(c,a)){
   const low=to.hp<to.maxHp*.5
   c.mend(v.mend,to);tonic(c,to,p.gifts.sticky&&low?2:1)
  }
  if(c.terms.shaken)spendStack(p,'shakewell')
  flask(c)
 },
 spitdart(c){c.hit(c.v.hit);drip(c)},
 bandageroll(c){c.fx('tick',c.a);c.mend(c.v.tick,c.a,{tick:true})},
 splashflask(c){
  const {p,a,v,s}=c
  c.fx('field',a,{radius:s.radius})
  for(const friend of patients(p,a,c.terms.shaken?Math.max(s.radius,c.terms.shaken):s.radius)){c.mend(v.mend,friend);tonic(c,friend)}
  if(c.terms.shaken)spendStack(p,'shakewell')
  flask(c)
 },
 elixirfury:elixir('elixirfury',fury),
 elixirofquicksilver:elixir('elixirofquicksilver',silver),
 elixirofstone:elixir('elixirofstone',stone),
 elixirofsecondwind(c){
  const {a,v}=c
  focus(a,a.maxMana/2)
  elixir('elixirofsecondwind',(w,k)=>({flow:w.flow*k/100}))(c)
 },
 shakewell(c){c.buff('shakewell',c.v.time,c.p,{reach:c.v.m})},
 antidote(c){shed(c.a,'bleed','chill','silence');c.buff('antidote',c.v.time,c.a)},
 acidflask(c){
  const {p,v,s}=c,sip=p.gifts.bittermedicine
  c.field(v.time,c.a,at=>{
   c.fx('field',at,{radius:s.radius})
   for(const foe of c.foes(s.radius,at)){c.hit(v.tick,foe);c.mark(foe,'puddle',1.5,{melt:v.melt})}
   if(sip)for(const friend of patients(p,at,s.radius+3))c.mend(sip.v/100,friend,{tick:true})
  },{wait:.3})
 },
 bottomsup(c){
  const {r,p,a,v}=c
  for(const to of round(c,a)){
   const n=stacks(to,'tonic')
   if(!n)continue
   c.mend(v.each*n,to)
   if(p.gifts.bottomless){to.force.tonic={stacks:1};const t=r.pulses.find(q=>q.hot==='tonic'&&q.target===to&&q.p===p);if(t)t.mult/=n}
   else shed(to,'tonic')
  }
  if(c.terms.shaken)spendStack(p,'shakewell')
  if(p.gifts.bottomless&&Math.random()<p.gifts.bottomless.p/100)build(p,c.spent)
 },
 smellingsalts(c){c.mend(c.v.mend);shed(c.a,'silence','chill','bleed')},
 openbar(c){
  const {r,p,a,v,s}=c,served=new Map(),call=p.gifts.lastcall
  let cups=v.cups
  c.field(v.time,a,(at,task)=>{
   for(const friend of patients(p,at,s.radius)){
    if(cups<=0||r.time<(served.get(friend)||0)||friend.hp>friend.maxHp*.97&&served.has(friend))continue
    served.set(friend,r.time+4)
    c.mend(v.mend,friend);cups--
    const pick=['elixirfury','elixirofquicksilver','elixirofstone'][Math.floor(Math.random()*3)],brew=lesson(p,pick)
    if(!drinks.some(id=>friend.buffs[id]))c.buff(pick,brew.v.time,friend,pick==='elixirfury'?fury(brew.v,1):pick==='elixirofstone'?stone(brew.v,1):silver(brew.v,1))
    if(!cups&&call)for(const q of patients(p,at,call.m))c.mend(call.v/100,q)
   }
   task.until=cups?task.until:0
   return cups>0
  },{every:.5,wait:.5})
 },
 thegoodstuff(c){for(const friend of members(c.p))if(friend.hp&&dist(c.p,friend)<=c.s.radius)c.buff('thegoodstuff',c.v.time,friend)},

 smokepot(c){
  const {p,v,s}=c
  c.field(v.time,p,at=>{
   c.fx('field',at,{radius:s.radius})
   for(const friend of patients(p,at,s.radius))c.buff('smokepot',1.4,friend,{taken:1-v.cut/100})
  },{wait:0})
 }
}
function drip(c){
 const more=c.p.gifts.steadydrip
 if(!more)return
 for(const t of c.r.pulses)if(t.hot==='tonic'&&t.p===c.p&&t.target.buffs.tonic){t.target.buffs.tonic+=more.s;t.times+=more.s}
}
// The regulars get one on the house now and then.
function flask(c){
 const {r,p}=c,v=p.gifts.housespecial
 if(!v||c.terms.house)return
 if((p.poured=(p.poured||0)+1)<v.n-1)return
 p.poured=0;grant(r,p,'housespecial',60)
}
export const innate={
 all:[
  ['edge',({p,key})=>p.buffs.keyhole&&strikes.has(key)?1+(p.force.keyhole?.rise||20)/100:1],
  ['hit',({r,p,a,n,key})=>{
   if(!strikes.has(key))return
   shed(p,'keyhole')
   if(p.buffs.honeyglaze){
    const friend=patients(p,p,20)[0]
    if(friend)heal(r,p,friend,n*lesson(p,'honeyglaze').v.share/100,{quiet:true})
   }
   if(!a.hp)return
   if(p.buffs.widowskiss)poison(r,p,a)
   if(p.buffs.slowroot){const v=lesson(p,'slowroot').v;a.marks.set('rooted',{n:1,slow:v.slow,left:v.time})}
   if(p.buffs.numbleaf){const v=lesson(p,'numbleaf').v;a.marks.set('dulled',{n:1,weak:v.weak,left:v.time})}
   // The saw catches in everything that is already open.
   if(curse(a,p,'sawn'))for(const h of wounds(a,p))if(a.hp)hit(r,p,a,h.mult*(h.n||1),{quiet:true,dot:true,key:h.key})
  }]
 ]
}
export const gifts={
 caughtredhanded:{tear({p,v,crit,key}){if(crit&&['openvein','redribbon'].includes(key))focus(p,v.n)}},
 goodlistener:{interrupt({p,v}){focus(p,v.n)}},
 luckycut:{hit({p,v,crit,key}){if(crit&&strikes.has(key)&&!finishers.has(key)&&Math.random()<v.p/100)build(p,1)}},
 crueltwist:{luck({v,key}){return key==='twisttheknife'?v.p/100:0}},
 bloodhound:{edge({p,v,a}){return wounds(a,p).length>=2?1+v.p/100:1}},
 smashandgrab:{spend({p,v,n,key}){if(finishers.has(key)&&n>=5)focus(p,v.n)}},
 ninelives:{lethal({r,p,v}){
  if(r.time<(p.livesAt||0))return false
  p.livesAt=r.time+v.s
  revive(r,p,v.p);vanish(r,p)
  return true
 }}
}
export const inline=['softsoles','secondpocket','accomplice','catlanding','messy','sweettooth','aftertaste','encore','neverdry','widow','deathbyshadow','strongtonic','sticky','kinderfury','bittermedicine','lastcall','mixeddrinks','bottomless','housespecial','steadydrip']
const dark=(p,t,s)=>{if(p.buffs.deathbyshadow){t.spend=0;t.count=5;t.uses.push('deathbyshadow')}}
const shaken=(p,t)=>{if(p.buffs.shakewell)t.shaken=p.force.shakewell?.reach||10}
const house=(p,t)=>{if(p.buffs.housespecial){t.spend=0;t.certain=true;t.house=true;t.uses.push('housespecial')}}
export const rules={
 openvein:[dark],twisttheknife:[dark],bitterend:[dark],redmist:[dark],
 redflask:[shaken,house],splashflask:[shaken,house],bottomsup:[shaken],
 elixirfury:[shaken],elixirofquicksilver:[shaken],elixirofstone:[shaken],elixirofsecondwind:[shaken]
}
export const checks={
 lightsout:({a})=>a.boss?a.name+' is too wide awake.':a.threat.size?'It is already fighting.':'',
 bottomsup:({a})=>stacks(a,'tonic')?'':'There is no Tonic to drink.',
 smellingsalts:({a,s})=>a.hp>a.maxHp*s.v.low/100?'Only for a friend below '+s.v.low+'% health.':'',
 fade:({p})=>hidden(p)?'You are already hidden.':''
}
export const habits={
 // A bottle fills by itself every three seconds, fight or no fight.
 1:(r,p,dt)=>{
  if(p.charge>=p.maxCharge){p.pour=0;return}
  if((p.pour=(p.pour||0)+dt)>=3){p.pour-=3;build(p,1)}
 }
}
