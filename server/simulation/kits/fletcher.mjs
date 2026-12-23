import {dist,move} from '../../../shared/world.mjs'
import {teleport} from '../movement.mjs'
import {hit,stun,root,shove,focus,build,grant,shed,cool,ready,interrupt,hush,curse,afflict,smoulder,close,around,power,lesson} from '../arts.mjs'
import {pile,stacks} from '../buffs.mjs'
import {lull,marked} from '../marks.mjs'
import {forget} from '../threat.mjs'

// Everything that leaves the bow.
const shots=new Set(['loose','clipwings','sendthehawk','quickshot','nettlearrow','twinquills','numbingquill','swarmvolley','acidquill','queenssting','lancetheboil','longshot','splittingarrow','throughandthrough','arrowfall','lastword','heavyhead','rapiddraw','theonearrow'])
const heads=id=>c=>c.buff(id)

const stings=(a,p)=>curse(a,p,'sting')?.n||0
const mostStings=p=>10+(p.gifts.killerbees?.n||0)
export function sting(c,a,n=1){
 const {r,p}=c
 if(!a?.hp)return
 const old=stings(a,p)
 const wound=afflict(r,p,a,{key:'sting',time:10,mult:.03*(1+(p.gifts.itch?.p||0)/100),
  boost:foe=>curse(foe,p,'queen')?2:1,beat:foe=>fever(foe,p),
  fall(foe,h,realm){
   const near=p.gifts.contagious&&around(realm,foe,p.gifts.contagious.m).filter(b=>b!==foe).sort((x,y)=>dist(foe,x)-dist(foe,y))[0]
   if(near&&h.n>1){realm.fx('arc',foe,near,{k:lesson(p,'quickshot').k});sting({r:realm,p},near,Math.floor(h.n/2))}
  }})
 if(!wound)return
 wound.n=Math.min(mostStings(p),old+n)
 fever(a,p)
}
// Five make a foe swell up. Ten give it a fever that everybody profits from.
function fever(a,p,time=1.6){
 const n=stings(a,p)
 if(n>=5)a.marks.set('swollen',{n:1,...marked(a,'swollen'),weak:4,left:Math.max(marked(a,'swollen')?.left||0,time)})
 if(n>=10)a.marks.set('feverish',{n:1,...marked(a,'feverish'),taken:6,left:Math.max(marked(a,'feverish')?.left||0,time)})
}
const whet=p=>1+(p.gifts.whetstone?.p||0)/100
export const acts={
 loose(c){
  const {p,v}=c
  c.hit(v.hit);focus(p,v.back)
 },
 featherstep(c){
  const {p,v}=c,going=p.dx||p.dz
  const angle=going?Math.atan2(p.dx,p.dz):p.angle+Math.PI
  move(p,Math.sin(angle)*v.far,Math.cos(angle)*v.far);teleport(p)
 },
 clipwings(c){c.hit(c.v.hit);c.mark(c.a,'clipped',c.v.time,{slow:c.v.slow})},
 breakstring(c){interrupt(c,c.a,c.v.lock)||hush(c.a,c.v.lock)},
 chalkmark(c){
  const {r,p,a,v}=c
  for(const b of r.mobs)if(b!==a&&b.marks.get('chalkmark')?.by===p)b.marks.delete('chalkmark')
  c.mark(a,'chalkmark',120,{taken:v.more,by:p})
 },
 broadhead:heads('broadhead'),cinderhead:heads('cinderhead'),rimehead:heads('rimehead'),
 jawtrap(c){
  const {r,p,a,v,s}=c,bird=p.gifts.birdtrap
  r.pulses=r.pulses.filter(t=>!(t.p===p&&t.key==='jawtrap'))
  c.field(v.time,a,(at,task)=>{
   const prey=c.foes(s.radius,at)
   if(!prey.length)return
   c.fx('field',at,{radius:bird?bird.m:s.radius})
   for(const foe of bird?c.foes(bird.m,at):prey.slice(0,1)){root(foe,v.root);c.hit(v.hit,foe,{quiet:true})}
   task.until=0
   return false
  },{every:.2,wait:.5})
 },
 sendthehawk(c){
  c.fx('dive',c.a);c.hit(c.v.hit)
  if(c.p.gifts.trainedhawk)interrupt(c,c.a,2)
 },
 playdead(c){
  const {r,p,v}=c
  forget(r,p);p.casting=null;p.helpers=[]
  c.buff('playdead',v.time)
  const deep=p.gifts.reallydead
  if(deep)c.every(1,Math.round(v.time),()=>{if(!p.buffs.playdead)return false;c.restore(deep.p)})
 },
 fielddressing(c){
  const {p,v}=c
  if(p.gifts.cleandressing)shed(p,'bleed','chill')
  c.buff('fielddressing',v.time)
  c.every(1,Math.round(v.time),()=>{c.restore(v.back/v.time)})
 },
 fairwind(c){
  const {p,v,s}=c
  for(const friend of c.friends())c.buff('fairwind',v.time,friend,{speed:v.quick/100})
  if(p.gifts.headwind)for(const foe of c.foes(s.radius*.6))shove(foe,p,p.gifts.headwind.m)
 },
 quietthebeast(c){
  const boon=[...c.a.marks].find(([,m])=>m.boon)
  if(boon)c.a.marks.delete(boon[0])
  if(c.a.cast?.mend)c.a.cast=null
 },
 ghostfeather(c){c.buff('ghostfeather',c.v.time)},

 quickshot(c){
  const {r,p,a,v}=c
  c.hit(v.hit)
  if(p.buffs.hornetseason)c.every(.12,1,()=>{r.fx('echo',p,a,{k:c.s.k});hit(r,p,a,v.hit*(p.force.hornetseason?.share||.5),{quiet:true,key:'quickshot'})})
  const fast=p.gifts.allegro
  if(fast&&full(p)&&(p.quills=(p.quills||0)+1)%fast.n===0)for(let i=1;i<3;i++)c.every(.1*i,1,()=>{r.fx('echo',p,a,{k:c.s.k});c.hit(v.hit);sting(c,a)})
 },
 nettlearrow(c){nettle(c,c.a)},
 twinquills(c){c.hit(c.v.hit);c.every(.12,1,()=>{c.hit(c.v.hit)})},
 numbingquill(c){
  const {p,a,v}=c
  c.hit(v.hit)
  c.mark(a,'numb',v.time,{lag:v.lag,...(p.gifts.heavyeyelids?{slow:p.gifts.heavyeyelids.p}:{})})
 },
 swarmvolley(c){
  c.fx('field',c.a,{radius:c.s.radius})
  for(const foe of c.foes(c.s.radius,c.a)){c.hit(c.v.tick,foe);sting(c,foe)}
 },
 lancetheboil(c){
  const {p,a,v}=c,wound=curse(a,p,'sting'),n=wound?.n||0
  if(!n)return
  const stay=p.gifts.cleancut?.n||0
  for(const id of ['swollen','feverish'])if(marked(a,id))marked(a,id).left=v.time
  if(stay&&n>stay)wound.n=stay
  else if(!stay)close(a,wound)
  c.hit(v.each*n)
 },
 acidquill(c){c.hit(c.v.hit);c.mark(c.a,'acid',c.v.time,{melt:c.v.melt})},
 dancingfeet(c){
  const {p,v}=c,high=p.gifts.runnershigh
  shed(p,'chill')
  c.buff('dancingfeet',v.time,p,{speed:v.quick/100})
  if(high)c.every(1,Math.round(v.time),()=>{if(p.stride>0)focus(p,high.n)})
 },
 spreadthenest(c){
  const {p,a,v,s}=c,n=stings(a,p)
  for(const foe of c.near(s.radius,v.count)){
   c.arc(a,foe)
   if(n>stings(foe,p))sting(c,foe,n-stings(foe,p))
   if(curse(a,p,'nettlearrow'))nettle(c,foe)
  }
 },
 hornetseason(c){c.buff('hornetseason',c.v.time,c.p,{share:c.v.share/100})},
 queenssting(c){
  const {r,p,a,v}=c,spread=p.gifts.longlivethequeen
  c.hit(v.hit)
  afflict(r,p,a,{key:'queen',time:v.time})
  if(spread)for(const foe of c.near(8,spread.n)){c.arc(a,foe);if(stings(a,p)>stings(foe,p))sting(c,foe,stings(a,p)-stings(foe,p))}
 },

 longshot(c){
  const {p,a,v}=c
  c.hit(aimed(c,v.hit))
  if(p.buffs.hawkeye&&p.gifts.wholesky)for(const foe of c.line(c.terms.range,2,p,Math.atan2(a.x-p.x,a.z-p.z)))if(foe!==a)c.hit(c.power,foe,{quiet:true})
  if(p.gifts.followthrough)c.buff('followthrough',10)
 },
 splittingarrow(c){
  const {p,a,v}=c,n=aimed(c,v.hit),split=p.gifts.kindlingsplit
  c.hit(n)
  const other=split&&c.near(split.m,1)[0]
  if(other){c.arc(a,other);c.hit(n*split.p/100,other,{quiet:true})}
 },
 breatheout(c){c.p.charge=c.p.maxCharge;c.buff('breatheout',c.v.time)},
 throughandthrough(c){
  const {p,a,v}=c,n=aimed(c,v.hit),straight=p.gifts.straightline
  c.line(c.s.length,c.s.width,p,Math.atan2(a.x-p.x,a.z-p.z)).forEach((foe,i)=>c.hit(n*(1+(straight?Math.min(60,straight.p*i):0)/100),foe))
 },
 arrowfall(c){
  const {p,v,s}=c
  c.field(v.time,c.a,at=>{
   c.fx('field',at,{radius:s.radius})
   for(const foe of c.foes(s.radius,at)){
    c.hit(v.tick,foe)
    if(p.gifts.hailstones)c.mark(foe,'hail',1.5,{slow:p.gifts.hailstones.p})
   }
  })
 },
 lastword(c){c.hit(c.v.hit);if(!c.a.hp)ready(c.p,'lastword')},
 heavyhead(c){c.hit(c.v.hit);shove(c.a,c.p,c.v.far);stun(c.a,c.v.stun)},
 findthegap(c){afflict(c.r,c.p,c.a,{key:'gap',time:c.v.time,melt:c.v.melt/100})},
 rapiddraw(c){c.fx('tick',c.a);c.hit(c.v.tick)},
 hawkeye(c){c.buff('hawkeye',c.v.time,c.p,{far:c.v.far,quick:c.v.quick})},
 theonearrow(c){
  const {p,a,v}=c,other=p.gifts.theotherarrow
  const n=aimed(c,v.hit)*(a.hp>a.maxHp*.8?1+v.more/100:1)
  if(c.terms.second)return void c.hit(n*other.p/100)
  c.hit(n)
  if(other)c.buff('theotherarrow',other.s)
 },

 smokearrow(c){
  const {v,s}=c
  c.field(v.time,c.a,at=>{
   c.fx('field',at,{radius:s.radius})
   for(const foe of c.foes(s.radius,at)){c.mark(foe,'smoke',1.4,{weak:v.weak});interrupt(c,foe,1.4);hush(foe,1.4)}
  },{wait:0})
 },
 blowpipe(c){
  const {r,p,a,v,s}=c
  for(const foe of [a,...c.near(s.radius,v.count-1)]){if(foe!==a)c.arc(a,foe);if(!foe.boss)lull(r,p,foe,'darted',v.time,{room:v.count})}
 },
 nest(c){
  const {p,v,s}=c
  c.field(v.time,p,at=>{if(dist(p,at)<=s.radius)c.buff('nest',1.3,p,{far:v.far,taken:1-v.cut/100})},{wait:0})
 }
}
const nettle=(c,foe)=>{
 const s=lesson(c.p,'nettlearrow')
 if(s&&foe.hp)afflict(c.r,c.p,foe,{key:'nettlearrow',k:s.k,time:s.v.time,mult:s.v.tick})
}
// A heavy shot uses every notch. Each was worth waiting for.
function aimed(c,mult){
 const {p}=c,steady=p.gifts.steady
 const each=(steady?.p||0)+(p.gifts.patience?.p||0)
 const n=c.notched=p.charge
 p.charge=0
 return c.power=mult*(steady?1+n*each/100:1)
}
const top=p=>(p.gifts.tempo?.most||0)+(p.gifts.keepcount?.p||0)
const full=p=>!!p.gifts.tempo&&stacks(p,'tempo')*p.gifts.tempo.p>=top(p)-.01
export const innate={
 all:[
  // What the arrow is tipped with.
  ['hit',({r,p,a,n,crit,key})=>{
   if(!shots.has(key)||!a.hp&&!p.buffs.cinderhead)return
   const w=whet(p)
   if(p.buffs.broadhead&&crit&&a.hp)smoulder(r,p,a,{key:'broadhead',k:lesson(p,'broadhead').k,time:6,amount:n*lesson(p,'broadhead').v.share*w/100/power(p),bleed:true})
   if(p.buffs.cinderhead)for(const foe of around(r,a,4))if(foe!==a)hit(r,p,foe,Math.max(1,n*lesson(p,'cinderhead').v.share*w/100),{raw:true,sure:true,quiet:true,key:'cinderhead'})
   if(p.buffs.rimehead&&a.hp){const v=lesson(p,'rimehead').v;a.marks.set('rime',{n:1,slow:v.slow*w,weak:v.weak*w,left:3})}
  }]
 ],
 0:[
  ['cast',({r,p,key})=>{
   const t=p.gifts.tempo
   if(!t||!shots.has(key))return
   const most=Math.round(top(p)/t.p)
   if(p.buffs.hornetseason)p.force.tempo={...p.force.tempo,stacks:most-1}
   if(p.buffs.hornetseason&&!p.buffs.tempo)p.buffs.tempo=3
   pile(r,p,'tempo',3,most,{haste:t.p/100})
  }]
 ],
 1:[
  ['cast',({p,key})=>{if(key==='loose'&&p.gifts.steady)build(p,1)}],
  ['edge',({p,a,key})=>curse(a,p,'gap')&&shots.has(key)?(1-.2*(1-curse(a,p,'gap').melt))/.8:1]
 ]
}
export const gifts={
 openhand:{hit({p,crit,key}){if(crit&&key==='rapiddraw')build(p,1)}},
 bullseye:{hit({r,p,v,crit,key}){if(crit&&key==='longshot'&&Math.random()<v.p/100)grant(r,p,'bullseye',12)}}
}
export const inline=['cleandressing','whetstone','birdtrap','trainedhawk','secondquiver','headwind','reallydead','itch','keepcount','heavyeyelids','cleancut','runnershigh','contagious','killerbees','allegro','longlivethequeen','patience','kindlingsplit','straightline','surefooted','hailstones','theotherarrow','wholesky','tempo','steady','followthrough']
const calm=(p,t)=>{if(p.buffs.breatheout){t.certain=true;t.uses.push('breatheout')}}
export const rules={
 '*3':[(p,t,s)=>{
  if(s.aim!=='enemy'&&s.aim!=='ground')return
  if(p.buffs.hawkeye)t.range+=p.force.hawkeye?.far||10
  if(p.buffs.nest)t.range+=p.force.nest?.far||6
 }],
 quickshot:[(p,t)=>{if(p.buffs.dancingfeet)t.price=0}],
 longshot:[(p,t)=>{if(p.buffs.bullseye){t.price=0;t.quick=true;t.ready=true;t.uses.push('bullseye')}else if(p.buffs.hawkeye)t.pace=1-(p.force.hawkeye?.quick||40)/100},calm],
 splittingarrow:[(p,t)=>{if(p.buffs.followthrough){t.price=0;t.uses.push('followthrough')}},calm],
 throughandthrough:[calm],
 theonearrow:[(p,t)=>{if(p.buffs.theotherarrow){t.price=0;t.quick=true;t.ready=true;t.second=true;t.uses.push('theotherarrow')}},calm]
}
export const checks={
 queenssting:({a})=>marked(a,'feverish')?'':'Your foe has no fever yet.',
 lancetheboil:({p,a})=>stings(a,p)?'':'There are no Stings to pull out.',
 blowpipe:({a})=>a.boss?a.name+' does not sleep.':''
}
export const plants={sting}
export const habits={
 // Three notches on the bow: one for every second of standing still, and one
 // lost for a step.
 1:(r,p,dt)=>{
  if(!p.gifts.steady)return
  const floor=p.buffs.nest?2:0
  if(p.stride>0){
   p.calm=0
   if(!p.pacing)p.steps=0
   p.pacing=true;p.steps+=dt
   // One step to the side can be forgiven.
   if(p.steps>=(p.gifts.surefooted?.35:.05)&&!p.stumbled){p.stumbled=true;if(p.charge>floor)p.charge--}
   if(p.steps>1){p.steps=.36;if(p.charge>floor)p.charge--}
  }else{
   p.pacing=false;p.stumbled=false
   if((p.calm=(p.calm||0)+dt)>=1){p.calm=0;build(p,1)}
  }
  if(p.charge<floor)p.charge=floor
  if(p.buffs.hawkeye)cool(p,'longshot',dt)
 }
}
