import {dist} from '../../../shared/world.mjs'
import {hit,heal,stun,root,pull,taunt,shield,grant,shed,build,cool,ready,leap,interrupt,hush,smoulder,afflict,curse,patients,members,power} from '../arts.mjs'

export const spenders=new Set(['aegis','wordofdawn','sunwheel','noonfall','eclipse','rollingfire'])
const strikes=c=>{c.hit(c.v.hit)}
const banner=id=>c=>c.buff(id)
const helpful=['bleed','silence','chill']
export const acts={
 dawnstrike:strikes,
 wordofdawn(c){
  const {p,a,v}=c,low=a===p&&p.hp<p.maxHp*.5
  const n=c.mend(v.mend*(low?1+v.low/100:1))
  if(p.gifts.warmhands&&a!==p)heal(c.r,p,p,n*p.gifts.warmhands.p/100,{quiet:true})
 },
 sunrush(c){leap(c,c.a,1.6);c.hit(c.v.hit)},
 sentence(c){
  c.hit(c.v.hit)
  c.p.sentenced=c.a
  c.buff('sentence',12,c.p,{rise:c.v.rise})
 },
 breakfaith(c){
  const {p,a,v}=c
  interrupt(c,a,v.lock)||hush(a,v.lock)
  const other=p.gifts.loudvoice&&c.near(p.gifts.loudvoice.m).sort((x,y)=>Number(!!y.cast)-Number(!!x.cast))[0]
  if(other){c.arc(a,other);interrupt(c,other,v.lock)||hush(other,v.lock)}
 },
 sunwheel(c){
  const {p}=c,foes=c.foes()
  for(const foe of foes)c.hit(c.v.hit,foe)
  if(p.gifts.dayofjudgement&&foes.length)shield(p,power(p)*p.gifts.dayofjudgement.v/100*Math.min(8,foes.length),6,{key:'dayofjudgement'})
 },
 bannerofiron:banner('bannerofiron'),
 bannerofzeal:banner('bannerofzeal'),
 candlelight(c){c.mend(c.v.mend)},
 bindinglight(c){
  const {p,a,v}=c
  stun(a,v.stun)
  taunt(a,p,1)
  if(p.gifts.chainsoflight)for(const foe of c.near(8,p.gifts.chainsoflight.n)){c.arc(a,foe);root(foe,p.gifts.chainsoflight.s)}
 },
 openroad(c){
  const {p,a,v}=c
  const all=[a]
  if(p.gifts.companyontheroad){
   const next=patients(p,a,20,a).sort((x,y)=>dist(a,x)-dist(a,y))[0]
   if(next){c.arc(a,next);all.push(next)}
  }
  for(const who of all){shed(who,'chill');c.buff('openroad',v.time,who,{speed:v.quick/100})}
 },
 cleanhands(c){shed(c.a,...helpful)},
 sanctuary(c){
  const {p,v}=c
  c.buff('sanctuary',v.time,c.a,p.gifts.opendoor?{dealt:p.gifts.opendoor.p/100}:undefined)
 },
 lastlight(c){
  const {p,a}=c,after=p.gifts.morningafter
  if(after)c.buff('morningafter',after.s,a)
  else p.energy=0
  c.restore(100,a)
 },

 aegis(c){
  const {p,v}=c
  const time=v.time*(p.buffs.thelongmorning?2:1),n=v.ward
  // A second one steps back until the first has fallen.
  if(p.gifts.twinaegis&&p.wards.some(w=>w.key==='aegis'))return c.buff('secondaegis',12,p,{ward:n,time})
  c.ward(n,time)
  c.buff('aegis',time,p,{armor:v.iron/100})
 },
 chainofoaths(c){pull(c.a,c.p,1.8);taunt(c.a,c.p,c.v.time)},
 risingdisc(c){
  let last=c.a
  for(const foe of [c.a,...c.near(c.s.radius,c.v.count-1)]){
   if(foe!==c.a)c.arc(last,foe)
   last=foe
   interrupt(c,foe,2);taunt(foe,c.p,2);c.hit(c.v.hit,foe)
  }
 },
 hammeringlight(c){for(const foe of c.front())c.hit(c.v.hit,foe)},
 hallowedground(c){
  const {p,v,s}=c
  c.field(v.time,p,at=>{
   c.fx('field',at,{radius:s.radius})
   const foes=c.foes(s.radius,at)
   for(const foe of foes)c.hit(v.tick,foe)
   if(dist(p,at)>s.radius)return
   const crowd=p.gifts.crowdedhall
   c.buff('hallowedground',1.3,p,{taken:1-v.cut/100,...(crowd?{armor:Math.min(crowd.n,foes.length)*crowd.p/100}:{})})
  })
 },
 clarionbell(c){
  const {p,v}=c,foes=c.foes()
  for(const foe of foes){
   taunt(foe,p,v.time)
   if(p.gifts.belltower)c.mark(foe,'belltower',p.gifts.belltower.s,{weak:p.gifts.belltower.p})
  }
  if(foes.length)c.gain(Math.min(v.most,foes.length))
 },
 moltenbulwark(c){c.buff('moltenbulwark',c.v.time,c.p,{taken:1-c.v.cut/100})},
 guardianflame(c){
  const {p,a,v}=c
  leap(c,a)
  for(const who of new Set([p,a]))c.buff('guardianflame',v.time,who,{taken:1-v.cut/100})
  if(p.gifts.firsttoarrive&&a!==p)c.mend(p.gifts.firsttoarrive.v/100)
 },
 unbrokendawn(c){c.buff('unbrokendawn',c.v.time,c.p,{keep:c.v.keep})},
 phoenixvigil(c){
  const {p,v}=c,used=new Set()
  c.every(1,Math.round(v.time),()=>{
   c.fx('bloom',p)
   for(const friend of c.friends()){
    c.mend(v.mend,friend,{tick:true})
    if(!used.has(friend))c.buff('phoenixvigil',1.6,friend,{keep:v.keep,used})
   }
  },{wait:0})
 },
 thelongmorning(c){c.buff('thelongmorning',c.v.time)},

 noonfall(c){
  const {p,a,v}=c
  c.hit(v.hit)
  const two=p.gifts.twonoons,other=two&&c.near(two.m,1)[0]
  if(other){c.arc(a,other);c.hit(v.hit*two.p/100,other,{quiet:true})}
 },
 buttofthelance(c){c.hit(c.v.hit);c.mark(c.a,'butt',c.v.time,{weak:c.v.weak})},
 morningedge(c){for(const foe of c.front(c.s.radius,0))c.hit(c.v.hit,foe)},
 solarlance:strikes,
 brandofnoon(c){
  const {p,a,v}=c
  const jury=p.gifts.jury&&c.near(p.gifts.jury.m,1)
  for(const foe of [a,...(jury||[])]){
   if(foe!==a)c.arc(a,foe)
   afflict(c.r,p,foe,{key:'brand',time:v.time,share:v.share/100,k:-1,burn:c.s.k})
  }
 },
 finalhour:strikes,
 embershell(c){
  const {p,v}=c
  c.ward(v.ward,v.time)
  c.buff('embershell',v.time,p,{drunk:0,cap:v.most,radius:c.s.radius,k:c.s.k,after:()=>burst(c.r,p)})
  if(p.gifts.heathaze)c.buff('heathaze',v.time,p,{speed:p.gifts.heathaze.p/100})
 },
 burningwings(c){shed(c.p,'chill');c.buff('burningwings',c.v.time,c.p,{speed:c.v.quick/100})},
 ashfall(c){
  const {p,v,s}=c
  c.field(v.time,c.a,at=>{
   c.fx('field',at,{radius:s.radius})
   for(const foe of c.foes(s.radius,at)){
    if(p.gifts.hotash)afflict(c.r,p,foe,{key:'hotash',k:s.k,time:1.4})
    c.hit(v.tick,foe)
   }
  })
 },
 zenith(c){c.buff('zenith',c.v.time,c.p,{dealt:1+c.v.rise/100})},
 eclipse(c){
  const {p,a,v}=c,dark=p.gifts.totaleclipse
  leap(c,a,1.8)
  c.hit(v.hit)
  if(dark)stun(a,dark.t)
  for(const foe of c.near()){c.hit(v.near,foe);if(dark)stun(foe,dark.t)}
 },

 bastionstandard(c){
  const {p,v,s}=c
  c.field(v.time,p,at=>{
   c.fx('field',at,{radius:s.radius})
   for(const friend of patients(p,at,s.radius))c.buff('bastionstandard',1.4,friend,{taken:1-v.cut/100})
  },{wait:0})
 },
 wallofdawn(c){
  const {p,v,s}=c,x=Math.sin(p.angle),z=Math.cos(p.angle)
  c.fx('tick',p)
  for(const friend of c.friends(s.radius))
   if(friend===p||(friend.x-p.x)*x+(friend.z-p.z)*z<1)c.buff('wallofdawn',.9,friend,{taken:1-v.cut/100})
 },
 rollingfire(c){
  const {p}=c
  // The wheel needs a moment to get there.
  for(const foe of c.line()){
   const more=p.buffs.sentence&&p.sentenced===foe?1+(p.force.sentence?.rise||0)/100:1
   c.every(.1+dist(p,foe)/22,1,()=>{c.hit(c.v.hit*more,foe)})
  }
 }
}
function burst(r,p){
 const {drunk,cap,radius,k}=p.force.embershell||{}
 if(!(drunk>0))return
 r.fx('bloom',p,p,{k,radius})
 const mult=Math.min(cap,drunk/power(p))
 for(const foe of r.mobs)if(foe.hp&&dist(foe,p)<=radius)hit(r,p,foe,mult,{quiet:true,key:'embershell'})
}
// The gap between shell and buff closes here, whichever ends first.
const shellGone=(r,p)=>{
 if(!p.buffs.embershell)return
 burst(r,p);shed(p,'embershell','heathaze')
}
// What the class does by itself, on every path.
export const innate={
 all:[
  ['edge',({p,a,key})=>p.buffs.sentence&&p.sentenced===a&&spenders.has(key)?1+(p.force.sentence?.rise||15)/100:1],
  ['spend',({p,key,a})=>{if(p.sentenced&&(a===p.sentenced||a===p&&key!=='aegis'))shed(p,'sentence')}],
  ['broke',({r,p,key})=>{
   if(key==='embershell')return shellGone(r,p)
   if(key!=='aegis')return
   shed(p,'aegis')
   const next=p.force.secondaegis
   if(!p.buffs.secondaegis)return
   shed(p,'secondaegis')
   shield(p,next.ward*power(p),next.time,{key:'aegis'})
   grant(r,p,'aegis',next.time)
  }],
  ['lapse',({r,p,key})=>{if(key==='embershell')shellGone(r,p)}],
  ['absorb',({p,n,key})=>{if(key==='embershell'&&p.buffs.embershell)p.force.embershell.drunk+=n}],
  // Whatever Holy Power buys leaves a burn on a branded foe.
  ['hit',({r,p,a,n,key})=>{
   const brand=spenders.has(key)&&curse(a,p,'brand')
   if(brand&&a.hp)smoulder(r,p,a,{key:'brandofnoon',k:brand.burn,time:6,amount:n*brand.share/power(p)})
  }]
 ]
}
export const gifts={
 overflowingcup:{over({r,p,v,n}){heal(r,p,p,n*p.healingPower*v.v/100,{quiet:true})}},
 kindledguard:{broke({p,key}){if(key==='aegis')ready(p,'risingdisc')}},
 hardlesson:{interrupt({p,v}){build(p,v.g)}},
 radiantplate:{absorb({r,p,v,a,key}){if(key==='aegis'&&a?.hp&&dist(a,p)<7)hit(r,p,a,v.v/100,{quiet:true,key:'radiantplate'})}},
 everlight:{lapse({r,p,v,n,key}){if(key==='aegis')heal(r,p,p,n*v.p/100,{quiet:true})}},
 thesunthatneversets:{spend({p,v,paid}){cool(p,'moltenbulwark',v.s*paid);cool(p,'unbrokendawn',v.s*paid)}},
 middayheat:{hit({r,p,v,crit,key}){if(crit&&key==='dawnstrike')grant(r,p,'middayheat',12,{off:v.off})}},
 hotash:{edge({p,v,a}){return curse(a,p,'hotash')?1+v.p/100:1}},
 hightideoflight:{spend({p,v}){if(p.buffs.zenith)build(p,v.g)}},
 endlessnoon:{spend({r,p,v,paid}){
  if(!paid)return
  if(r.time>(p.noonUntil||0))p.noons=0
  p.noonUntil=r.time+v.s
  if((p.noons=(p.noons||0)+1)<v.n-1)return
  p.noons=0
  grant(r,p,'endlessnoon',v.s)
 }}
}
export const inline=['warmhands','loudvoice','chainsoflight','companyontheroad','opendoor','seconddoor','morningafter','unmoved','crowdedhall','firsttoarrive','belltower','twinaegis','dayofjudgement','twonoons','jury','heathaze','totaleclipse']
const heated=(p,t)=>{
 if(p.buffs.middayheat&&t.spend){t.spend=Math.max(0,t.spend-(p.force.middayheat?.off||1));t.uses.push('middayheat')}
}
export const rules={
 '*0':[(p,t,s)=>{
  if(t.gain&&p.buffs.thelongmorning)t.gain*=2
  if(p.buffs.endlessnoon&&s.spend&&s.key!=='aegis'&&s.key!=='wordofdawn'){t.spend=0;t.count=s.spend;t.certain=true;t.uses.push('endlessnoon')}
 }],
 dawnstrike:[(p,t)=>{if(p.buffs.zenith)t.gain=2}],
 noonfall:[heated],sunwheel:[heated],
 finalhour:[(p,t)=>{if(p.buffs.zenith)t.any=true}],
 sanctuary:[(p,t)=>{if(p.gifts.seconddoor){t.aim='ally';t.range=p.gifts.seconddoor.m}}]
}
// A banner reaches as far as the party can see it.
const banners={bannerofiron:'iron',bannerofzeal:'zeal'}
export const habits={
 all:(r,p,dt)=>{
  if((p.flap=(p.flap||0)-dt)>0)return
  p.flap=1
  for(const [stance,gift] of Object.entries(banners))if(p.buffs[stance])
   for(const friend of members(p))if(friend.hp&&dist(p,friend)<=30)grant(r,friend,gift,2.4)
 }
}
