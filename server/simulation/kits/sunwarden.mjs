import {dist} from '../../../shared/world.mjs'
import {hit,stun,pull,taunt,shield,build,grant,shed,cool,ready,leap,interrupt,afflict,patients,heal,power} from '../casting.mjs'
import {revive} from '../buffs.mjs'

const strikes=c=>{c.hit(c.v.hit)}
export const acts={
 dawnstrike(c){
  const {p}=c
  c.hit(c.v.hit*(p.buffs.midday?1+p.gifts.midday.p/100:1))
  shed(p,'midday')
  if(p.buffs.zenith)c.gain()
 },
 aegis(c){c.ward(c.v.ward,c.v.time)},
 noonfall:strikes,
 candlelight(c){
  const {p,a}=c,low=p.gifts.secondsunrise&&a===p&&p.hp<p.maxHp*.5
  const n=c.mend(c.v.mend*(low?1+p.gifts.secondsunrise.p/100:1))
  if(p.gifts.sharedflame&&a!==p)heal(c.r,p,p,n*p.gifts.sharedflame.p/100,{quiet:true})
 },
 oathchain(c){pull(c.a,c.p,1.8);taunt(c.a,c.p,c.v.time);c.hit(c.v.hit)},
 sunrush(c){leap(c,c.a,1.6);c.hit(c.v.hit)},
 shatterpoint(c){interrupt(c);c.hit(c.v.hit)},
 hallow(c){
  const {p,v}=c
  c.field(v.time,p,at=>{
   c.fx('field',at,{radius:c.s.radius})
   for(const foe of c.foes(c.s.radius,at))c.hit(v.tick,foe)
   if(dist(p,at)<=c.s.radius)c.buff('hallow',1.3,p,{taken:1-v.cut/100})
  })
 },
 sunwheel(c){for(const foe of c.foes())c.hit(c.v.hit,foe)},
 bulwark(c){c.buff('bulwark',c.v.time,c.p,{taken:1-c.v.cut/100})},
 embershell(c){c.ward(c.v.ward,c.v.time)},
 clarion(c){
  const foes=c.foes()
  for(const foe of foes){taunt(foe,c.p,c.v.time);stun(foe,c.v.stun);c.hit(c.v.hit,foe)}
  c.gain(Math.min(3,foes.length)*c.s.gain)
  if(c.p.gifts.dawnchorus&&foes.length)c.restore(Math.min(5,foes.length)*c.p.gifts.dawnchorus.p)
  return 'counted'
 },
 finalhour:strikes,
 guardian(c){
  const {p,a,v}=c
  leap(c,a)
  for(const who of new Set([p,a])){
   c.buff('guardian',v.time,who,{taken:1-v.cut/100})
   if(p.gifts.embers)c.buff('embers',p.gifts.embers.t,who)
   if(p.gifts.hearthguard)shield(who,power(p)*p.gifts.hearthguard.v/100,p.gifts.hearthguard.t)
  }
 },
 phoenix(c){
  const {p,v}=c
  c.buff('phoenix',v.time,p,{keep:v.keep})
  c.every(1,Math.round(v.time),()=>{
   if(!p.buffs.phoenix)return false
   c.fx('bloom',p)
   for(const friend of c.friends())c.mend(v.mend,friend,{tick:true})
   if(p.gifts.neversets)c.gain()
  },{wait:0})
 },
 zenith(c){c.buff('zenith',c.v.time,c.p,{dealt:1+c.v.rise/100})},
 binding(c){stun(c.a,c.v.stun);taunt(c.a,c.p,1)},
 risingdisc(c){
  const others=c.foes(c.v.radius??9,c.a).filter(foe=>foe!==c.a).sort((x,y)=>dist(c.a,x)-dist(c.a,y))
  let last=c.a
  for(const foe of [c.a,...others].slice(0,c.v.count)){
   if(foe!==c.a)c.arc(last,foe)
   last=foe
   interrupt(c,foe,.8);taunt(foe,c.p,2);c.hit(c.v.hit,foe)
  }
 },
 standard(c){
  const {p,v}=c
  c.field(v.time,p,at=>{
   c.fx('field',at,{radius:c.s.radius})
   for(const friend of patients(p,at,c.s.radius))c.buff('standard',1.4,friend,{taken:1-v.cut/100})
  })
 },
 solarlance:strikes,
 ashfall(c){
  c.field(c.v.time,c.a,at=>{
   c.fx('field',at,{radius:c.s.radius})
   for(const foe of c.foes(c.s.radius,at))c.hit(c.v.tick,foe)
  })
 }
}
export const gifts={
 retort:{interrupt({p,v,key}){if(key==='shatterpoint')build(p,v.g)}},
 unbroken:{lethal({r,p,v}){
  if(r.time<(p.unbrokenAt||0))return false
  p.unbrokenAt=r.time+v.s
  return revive(r,p,v.p)
 }},
 kindledguard:{absorb({p,v}){cool(p,'clarion',v.s)}},
 radiantplate:{absorb({r,p,v,a}){if(a?.hp&&dist(a,p)<6)hit(r,p,a,v.v/100,{quiet:true,key:'radiantplate'})}},
 everlight:{lapse({r,p,v,n}){heal(r,p,p,n*v.p/100,{quiet:true})}},
 kindling:{cast({p,v,key}){if(key==='dawnstrike'&&Math.random()<v.p/100)build(p,1)}},
 scorch:{hit({r,p,v,a,n,crit,key}){
  if(!crit||!a.hp)return
  const old=a.hexes.find(h=>h.p===p&&h.key==='scorch')
  const left=old?old.mult*old.left:0
  if(old)a.hexes.splice(a.hexes.indexOf(old),1)
  afflict(r,p,a,{key:'scorch',k:-1,time:4,mult:(left+n*v.p/100/power(p))/4})
 }},
 midday:{cast({r,p,key}){if(key==='noonfall')grant(r,p,'midday',10)}},
 longshadow:{kill({p,key}){if(key==='finalhour')ready(p,'sunrush')}},
 fervour:{spend({p,v,n}){cool(p,'zenith',v.s*n)}},
 ashes:{kill({r,p,v}){heal(r,p,p,p.maxHp*v.p/100,{quiet:true});build(p,1)}},
 highnoon:{cast({r,p,v,key,a,use}){
  if(key!=='noonfall'||(p.noons=(p.noons||0)+1)%3)return
  use.fx('echo',a)
  hit(r,p,a,use.v.hit*v.p/100,{quiet:true,key})
 }}
}
// These change the ability itself, next to its rule above.
export const inline=['sharedflame','secondsunrise','embers','hearthguard','dawnchorus','neversets']
