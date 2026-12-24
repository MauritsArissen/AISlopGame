import {dist,move,lineOfSight} from '../../../shared/world.mjs'
import {teleport} from '../movement.mjs'
import {hit,heal,stun,root,taunt,shield,build,grant,shed,interrupt,hush,curse,afflict,patients,members,leap,lesson} from '../arts.mjs'
import {become,pile,stacks} from '../buffs.mjs'
import {lull} from '../marks.mjs'
import {summon,dismiss,command,count} from '../helpers.mjs'

const harmful=['bleed','chill','silence']
const garden=['sprout','oak','elder','wolf','hunter']
const helpers=p=>p.helpers.length
// Lilies. For most Thornkeepers a flower is a flower. A Wildheart watches it
// grow, and the garden knows how far along each of them is.
const stages=['lily','flower','ripe']
const lilies=(r,p)=>r.pulses.filter(t=>t.hot==='lily'&&t.p===p&&t.target.hp)
const tended=p=>lesson(p,'burstintobloom')
function plant(c,to){
 const {r,p}=c,s=lesson(p,'lily')
 if(!s||!to?.hp)return
 for(const id of stages)if(id!=='lily')shed(to,id)
 const old=lilies(r,p).find(t=>t.target===to)
 if(old)Object.assign(old,{age:0,shown:'lily'})
 const task=c.hot(to,s.v.time,s.v.tick,'lily',{key:'lily',k:s.k})
 task.age=0;task.shown='lily'
 task.grow=t=>{age(r,p,t)}
 if(p.buffs.evergreen)ripen(r,p,task)
 return task
}
function show(r,task,id,left=task.times){
 if(task.shown===id)return
 shed(task.target,task.shown)
 task.shown=id
 grant(r,task.target,id,left)
}
function ripen(r,p,task){
 if(!tended(p)||task.shown==='ripe')return
 show(r,task,'ripe');build(p,1)
}
function age(r,p,task){
 if(!tended(p))return
 const s=lesson(p,'lily'),grown=s.v.grown||6
 task.age+=task.bed===r.time||r.time-(task.bed??-9)<1.2?2:1
 if(task.age>=grown)ripen(r,p,task)
 else if(task.age>=grown/2)show(r,task,'flower')
}
// Open one lily. What it is worth depends on when you pick it.
function open(c,task,to=task.target){
 const {r,p}=c,{v}=lesson(p,'lily'),stage=task.shown,ripe=stage==='ripe'
 c.fx('bloom',to)
 c.mend(ripe?v.ripe:stage==='flower'?v.flower:v.bud,to,{key:'open'})
 if(ripe)c.buff('ripened',6,to,{taken:1-v.soft/100})
 if(ripe&&p.gifts.eternalspring&&to===task.target){
  task.age=0;show(r,task,'lily',task.times=Math.ceil(v.time));task.target.buffs.lily=v.time
  return
 }
 shed(task.target,stage)
 const i=r.pulses.indexOf(task)
 if(i>=0)r.pulses.splice(i,1)
 if(p.gifts.beefriendly&&Math.random()<p.gifts.beefriendly.p/100)plant(c,task.target)
}
const shapes={bearform:'bear',stagform:'stag'}
// The body follows the lesson of the path that taught it.
const shift=c=>{
 const {iron,vital}=c.v
 become(c.r,c.p,c.p.buffs[shapes[c.key]]?'':shapes[c.key],iron?{armor:iron/100,vital:vital/100}:undefined)
}
const thorns=(c,foe)=>{
 const s=lesson(c.p,'rendingthorns')
 if(s&&foe.hp)afflict(c.r,c.p,foe,{key:'rendingthorns',k:s.k,time:s.v.time,mult:s.v.tick})
}
function sprout(c,a,free){
 const {r,p}=c,s=lesson(p,'sprout')
 if(!s)return
 const n=p.gifts.twoforone&&!free&&Math.random()<p.gifts.twoforone.p/100?2:1
 for(let i=0;i<n;i++)summon(r,p,'sprout',{at:a,time:s.v.time,bite:s.v.bite,quarry:a,limit:s.v.most,spread:2.6})
}
export const acts={
 thornlash(c){
  const {r,p,a}=c
  c.hit(c.v.hit);command(p,a)
  if(p.helpers.some(h=>h.kind==='elder'))sprout(c,a,true)
 },
 mendingmoss(c){c.mend(c.v.mend)},
 lily(c){plant(c,c.a)},
 bearform:shift,stagform:shift,
 bite(c){c.hit(c.v.hit)},
 swipe(c){
  const {p,v,s}=c,foes=p.buffs.greatbear?c.foes(s.radius):c.front(s.radius)
  for(const foe of foes)c.hit(v.hit,foe)
  if(v.rage&&foes.length)rage(p,v.rage*Math.min(5,foes.length))
 },
 strangleroot(c){interrupt(c,c.a,c.v.lock)||hush(c.a,c.v.lock);root(c.a,c.v.root)},
 mothlight(c){
  const {p,a}=c,all=[a]
  const next=p.gifts.mothseason&&patients(p,a,20,a).sort((x,y)=>dist(a,x)-dist(a,y))[0]
  if(next){c.arc(a,next);all.push(next)}
  for(const who of all){shed(who,'bleed','chill');c.mend(c.v.mend,who)}
 },
 elderbark(c){c.buff('elderbark',c.v.time,c.a,{taken:1-c.v.cut/100})},
 vineswing(c){
  const {p,a}=c
  move(p,a.x-p.x,a.z-p.z);teleport(p)
  const party=p.gifts.landingparty
  if(party)for(const foe of c.foes(party.m))root(foe,party.s)
  if(p.gifts.wildfruit)c.restore(p.gifts.wildfruit.p)
 },
 sleepmoss(c){
  const {p}=c,late=p.gifts.rudeawakening
  lull(c.r,p,c.a,'asleep',c.v.time,{sound:!!p.gifts.soundasleep,wake:late&&(foe=>c.mark(foe,'drowsy',late.s,{slow:late.p}))})
 },
 secondspring(c){
  const {r,p,a,v}=c
  heal(r,p,a,a.maxHp*v.keep/100,{res:true,quiet:true})
  r.fx('bloom',p,a,{k:c.s.k})
 },
 giftofthegrove(c){for(const friend of members(c.p))if(friend.hp&&dist(c.p,friend)<=c.s.radius)c.buff('giftofthegrove',3600,friend,{})},

 growl(c){taunt(c.a,c.p,c.v.time)},
 thickfur(c){pile(c.r,c.p,'thickfur',c.v.time,c.v.most,{armor:c.v.iron/100});c.restore(c.v.back)},
 maul(c){
  const {r,p,a,v}=c
  const n=c.hit(v.hit)
  const other=c.near(4,1)[0]
  if(other)c.hit(v.near,other)
  if(c.terms.mother){
   const friend=patients(p,p,30).find(q=>q!==p)
   if(friend){c.arc(p,friend);heal(r,p,friend,n,{quiet:true})}
  }
  const stars=p.gifts.thestarscomedown
  if(stars&&p.buffs.greatbear)p.buffs.greatbear+=stars.t
 },
 lickwounds(c){
  const {r,p,v}=c,pain=(p.aches||[]).reduce((n,[at,k])=>n+(r.time-at<=v.ago?k:0),0)*v.back/100
  if(p.gifts.quicktongue)return void heal(r,p,p,pain,{quiet:true})
  const slow=p.gifts.slowtongue,time=slow?.s||v.time,each=pain*(1+(slow?.p||0)/100)/time
  c.buff('lickwounds',time)
  c.every(1,Math.round(time),()=>{heal(r,p,p,each,{quiet:true})})
 },
 rendingclaws(c){
  const {p,v}=c
  for(const foe of c.foes()){
   c.hit(v.hit,foe)
   const old=curse(foe,p,'rendingclaws')?.n||0
   const wound=foe.hp&&c.dot(foe,v.time,v.tick,{bleed:true})
   if(!wound)continue
   wound.n=Math.min(v.most,old+1)
   c.mark(foe,'torn',v.time,{weak:v.weak*wound.n,n:wound.n})
  }
 },
 lumber(c){
  const {p,a,v}=c,down=p.gifts.downhill
  if(down){
   const way=Math.atan2(a.x-p.x,a.z-p.z)
   for(const foe of c.line(dist(p,a),3,p,way))if(foe!==a)c.hit(down.v/100,foe)
  }
  leap(c,a,1.7);stun(a,v.stun);c.hit(v.hit)
 },
 oldroar(c){
  const {p,v}=c
  for(const foe of c.foes()){
   if(p.gifts.louder)interrupt(c,foe,2)
   taunt(foe,p,v.time);c.mark(foe,'roared',v.long,{weak:v.weak})
  }
 },
 wintersleep(c){c.buff('wintersleep',c.v.time,c.p,{taken:1-c.v.cut/100,slow:c.p.gifts.lightsleeper?0:.5})},
 greatbear(c){c.buff('greatbear',c.v.time)},
 kinoftheden(c){
  const {r,p,a,v}=c
  for(let i=0;i<2;i++)summon(r,p,'kin',{time:v.time,hp:p.maxHp*.6,bite:v.bite,quarry:a,limit:2,spread:1.8})
  c.buff('kinoftheden',v.time)
 },
 bearhug(c){
  const {r,p,a,v}=c
  stun(a,1.1)
  heal(r,p,p,c.hit(v.tick)*v.back/100,{quiet:true})
 },

 rendingthorns(c){c.hit(c.v.hit);thorns(c,c.a);command(c.p,c.a)},
 sprout(c){sprout(c,c.a)},
 kindredwolf(c){
  const {r,p,v}=c
  for(let i=0;i<(p.gifts.packmother?2:1);i++)summon(r,p,'wolf',{hp:p.spellPower*6+p.maxHp*.5,bite:v.bite,limit:p.gifts.packmother?2:1})
 },
 stingingswarm(c){swarm(c,c.a,c.v.time)},
 thornfield(c){
  const {v,s,p}=c
  c.field(v.time,c.a,at=>{
   c.fx('field',at,{radius:s.radius})
   for(const foe of c.foes(s.radius,at)){
    c.mark(foe,'thorns',1.5,{slow:v.slow});c.hit(v.tick,foe)
    if(p.gifts.thornseverywhere)thorns(c,foe)
   }
  })
 },
 wakeoak(c){
  const {r,p,a,v}=c
  const oak=summon(r,p,'oak',{at:a,time:v.time,hp:p.maxHp*1.2,bite:v.hit,quarry:a,limit:p.gifts.theforestwalks?2:1,spread:2})
  const acorns=p.gifts.acorns
  if(acorns)c.every(acorns.s,Math.floor(v.time/acorns.s),()=>{
   const foe=p.helpers.includes(oak)&&r.mobs.find(b=>b.id===oak.target&&b.hp)
   if(foe)sprout(c,foe,true)
   return p.helpers.includes(oak)
  })
 },
 leafstorm(c){
  const {a,v,s}=c,foes=c.foes(s.radius,a)
  c.fx('field',a,{radius:s.radius})
  for(const foe of foes)c.hit(v.tick,foe)
  if(foes.length>=3)c.gain()
 },
 savageblossom(c){
  const {p,a,v}=c,n=a.hexes.filter(h=>h.p===p&&h.mult).length
  c.hit(v.hit*(1+n*v.more/100));command(p,a)
 },
 redharvest(c){
  const {r,p,a,v}=c
  let i=0
  for(const h of [...p.helpers]){
   if(h.kind!=='sprout'&&h.kind!=='oak')continue
   c.every(.08*++i,1,()=>{
    if(!p.helpers.includes(h))return
    r.fx('arc',h,a,{k:c.s.k});dismiss(r,p,h)
    c.hit(h.kind==='oak'?v.large:v.small)
    c.restore(v.back)
   })
  }
  if(p.gifts.stubble)build(p,p.gifts.stubble.n)
 },
 briarcage(c){c.ward(c.v.ward,c.v.time);c.buff('briarcage',c.v.time,c.p,{root:c.v.root})},
 wildhunt(c){
  const {r,p,a,v}=c
  c.buff('wildhunt',v.time,p,{rush:v.rush/100})
  const bite=lesson(p,'kindredwolf')?.v.bite||.5
  for(let i=0;i<v.count;i++)summon(r,p,'hunter',{time:v.time,bite,quarry:a,limit:v.count,spread:2})
  command(p,a)
 },
 oldmanofthewood(c){
  const {r,p,a,v}=c
  summon(r,p,'elder',{at:a,time:v.time,hp:p.maxHp*2,bite:v.hit,quarry:a,limit:1,spread:3})
 },

 sapsong(c){c.mend(c.v.mend)},
 burstintobloom(c){
  const {r,p,a,v,s}=c
  c.mend(v.mend)
  for(const task of lilies(r,p))if(task.target===a||dist(task.target,a)<=s.radius){if(task.target!==a)c.arc(a,task.target);open(c,task)}
 },
 twinflower(c){
  const {p,a,v}=c
  const others=patients(p,p,30,a).slice(0,p.gifts.triplets?2:1),all=[a,...others]
  if(all.length<2&&a!==p)all.push(p)
  p.twins={who:new Set(all),until:c.r.time+v.time,share:v.share/100}
  for(const who of all){if(who!==a)c.arc(a,who);c.buff('twinflower',v.time,who)}
 },
 bramblebed(c){
  const {r,p,v,s}=c
  c.field(v.time,c.a,at=>{
   c.fx('field',at,{radius:s.radius})
   for(const friend of patients(p,at,s.radius)){
    c.mend(v.tick,friend,{tick:true})
    for(const t of lilies(r,p))if(t.target===friend)t.bed=r.time
   }
  })
 },
 mossblanket(c){
  c.ward(c.v.ward,c.v.time,c.a)
  if(c.p.gifts.heavymoss){const bad=harmful.find(id=>c.a.buffs[id]);if(bad)shed(c.a,bad)}
 },
 thistledown(c){c.mend(c.v.mend);c.buff('thistledown',c.v.time,c.a,{speed:c.v.quick/100})},
 softrain(c){
  const {p,a,v,s}=c
  for(const friend of patients(p,a,s.radius).slice(0,v.count)){c.mend(v.mend,friend);plant(c,friend)}
 },
 heartseed(c){
  const {r,p,a,v}=c
  c.buff('heartseed',v.time,a,{keep:v.keep,after:()=>heal(r,p,a,v.mend*p.healingPower,{key:'heartseed'})})
 },
 evergreen(c){
  c.buff('evergreen',c.v.time)
  for(const task of lilies(c.r,c.p))ripen(c.r,c.p,task)
 },
 nurselog(c){
  const {r,p,v,s}=c
  c.field(v.time,c.a,at=>{
   const friend=patients(p,at,s.radius).find(q=>q.hp<q.maxHp)
   if(friend){r.fx('arc',{id:p.id,...at},friend,{k:s.k,x:friend.x,z:friend.z,from:at});c.mend(v.mend,friend,{tick:true})}
   if(p.gifts.oldfriend)for(const t of lilies(r,p))if(dist(t.target,at)<=s.radius)ripen(r,p,t)
  })
 },
 mercyrain(c,task){
  const {r,p,v,s}=c
  c.fx('bloom',p)
  c.fx('tick',p,{radius:s.radius})
  for(const friend of c.friends(s.radius))c.mend(v.tick,friend,{tick:true})
  if(task.times>1)return
  for(const friend of members(p))if(!friend.hp&&dist(p,friend)<=s.radius+8&&lineOfSight(p,friend))heal(r,p,friend,friend.maxHp*.4,{res:true,quiet:true})
 },

 foxfire(c){c.buff('foxfire',c.v.time,c.p,{crit:c.v.more/100})},
 beekeeper(c){
  const {p,v,s}=c
  c.buff('beekeeper',v.time)
  c.every(1,Math.round(v.time),()=>{for(const foe of c.foes(s.radius,p))hit(c.r,p,foe,v.tick,{key:'beekeeper',dot:true})},{wait:.3})
 },
 bouquet(c){
  const {r,p,a}=c
  for(const task of lilies(r,p)){if(task.target!==a)c.arc(task.target,a);open(c,task,a)}
 }
}
function swarm(c,a,time){
 const {p,v}=c
 c.dot(a,time,v.tick,{more:v.more,fall(foe,h){
  const next=c.near(14,1,foe)[0]
  if(next&&h.left>1){c.arc(foe,next);swarm(c,next,h.left)}
 }})
 c.mark(a,'swarm',time,{})
 command(p,a)
}
const rage=(p,n)=>build(p,n*(p.buffs.greatbear?2:1))
export const innate={
 0:[
  ['struck',({r,p,a,n})=>{
   ;(p.aches??=[]).push([r.time,n])
   if(p.aches.length>40)p.aches.splice(0,20)
   if(p.buffs.bear)rage(p,Math.max(1,Math.round(n/p.maxHp*100)))
   const pelt=p.gifts.thornedpelt,rose=p.gifts.rosebed
   if(pelt&&p.buffs.bear&&a?.hp&&a.hexes&&dist(a,p)<7){
    hit(r,p,a,pelt.sting+(rose?.v||0)/100,{quiet:true,key:'thornedpelt'})
    if(rose)rage(p,rose.g)
   }
  }],
  // The kin stands in the way of every blow.
  ['brace',({p,a})=>{
   const kin=p.helpers.filter(h=>h.kind==='kin')
   for(const h of kin)h.hp-=(a?.damage||0)*.2
   return Math.max(.2,1-.2*kin.length)
  }]
 ],
 1:[
  ['tear',({p,key})=>{if(key==='rendingthorns'&&Math.random()<(lesson(p,'rendingthorns').v.luck)/100)build(p,1)}],
  ['edge',({p,a,by,key})=>{
   const swarm=curse(a,p,'stingingswarm')
   if(by||garden.includes(key))return swarm?1+swarm.more/100:1
   return p.gifts.greenkin?1+helpers(p)*(p.gifts.greenkin.p+(p.gifts.family?.p||0))/100:1
  }],
  ['struck',({p,a})=>{if(p.buffs.briarcage&&a?.hexes)root(a,p.force.briarcage?.root||2)}],
  ['helper',({p,h,foes})=>{if(h.kind==='oak'&&p.gifts.taproot)for(const foe of foes)root(foe,p.gifts.taproot.s)}]
 ],
 2:[
  ['mend',({r,p,t,n,over,key,tick})=>{
   if(over>0&&p.gifts.deeproots)shield(t,Math.min(t.maxHp*.25,over*p.gifts.deeproots.p/100),p.gifts.deeproots.s,{key:'deeproots',by:p})
   const twins=p.twins
   if(!twins||r.time>twins.until||!twins.who.has(t))return
   for(const q of twins.who)if(q!==t&&q.hp&&members(p).includes(q))heal(r,p,q,n*twins.share,{quiet:true})
  }],
  ['hit',({r,p,n,key})=>{
   if(key!=='thornlash'||!p.gifts.giveandtake)return
   const both=p.gifts.thornandflower,friend=patients(p,p,26)[0]
   if(friend)heal(r,p,friend,n*(both?1:p.gifts.giveandtake.p/100),{quiet:true})
   if(both&&(p.lashes=(p.lashes||0)+1)%both.n===0)build(p,1)
  }]
 ]
}
export const gifts={
 secondskin:{shape({r,p,v}){
  if(r.time<(p.skinAt||0))return
  p.skinAt=r.time+v.s
  heal(r,p,p,p.healingPower*v.v/100,{quiet:true})
 }},
 threecoats:{brace({p,v}){return stacks(p,'thickfur')>=3?1-v.p/100:1}},
 tendercare:{care({v,t}){return t.hp<t.maxHp*.4?1+v.p/100:1}}
}
export const inline=['mothseason','landingparty','wildfruit','heartofthegrove','rudeawakening','soundasleep','heavybones','badtemper','quicktongue','slowtongue','downhill','rosebed','louder','lightsleeper','motherbear','thestarscomedown','twoforone','thornseverywhere','taproot','acorns','family','stubble','theforestwalks','packmother','triplets','heavymoss','beefriendly','eternalspring','oldfriend','thornandflower','greenkin','deeproots','giveandtake','thornedpelt']
export const rules={
 maul:[(p,t)=>{if(p.buffs.motherbear){t.spend=0;t.mother=true;t.uses.push('motherbear')}}],
 lily:[(p,t)=>{if(p.buffs.evergreen)t.price=0}],
 bite:[(p,t)=>{if(p.buffs.greatbear)t.gain*=2}]
}
export const checks={
 sleepmoss:({a})=>a.boss?a.name+' does not sleep.':'',
 redharvest:({p})=>count(p,'sprout','oak')?'':'Nothing has grown yet.',
 lickwounds:({r,p,s})=>(p.aches||[]).some(([at])=>r.time-at<=s.v.ago)?'':'You have no fresh wounds.'
}
export const habits={
 all:(r,p,dt)=>{
  const grove=p.gifts.heartofthegrove
  if(grove&&p.combat&&p.hp<p.maxHp*.35)p.hp=Math.min(p.maxHp,p.hp+dt*p.maxHp*grove.p/100)
 },
 0:(r,p)=>{
  if(p.combat&&!p.fighting&&p.gifts.badtemper&&p.charge<p.gifts.badtemper.n)build(p,p.gifts.badtemper.n-p.charge)
  p.fighting=p.combat>0
  const mother=p.gifts.motherbear
  if(!mother||!p.combat)return
  const low=members(p).some(q=>q!==p&&q.hp&&q.hp<q.maxHp*mother.p/100&&dist(p,q)<30)
  if(low&&!p.worried)grant(r,p,'motherbear',12)
  p.worried=low
 }
}
