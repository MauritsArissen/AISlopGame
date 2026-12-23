import {dist,move,lineOfSight} from '../../../shared/world.mjs'
import {teleport} from '../movement.mjs'
import {hit,heal,stun,root,build,focus,grant,shed,cool,interrupt,curse,afflict,around,patients,wounded,location} from '../casting.mjs'
import {revive} from '../buffs.mjs'

const thorned=(a,p)=>curse(a,p,'thorns')
const lily=(c,to)=>{
 const s=c.p.kit.find(s=>s.key==='lily')
 if(s)c.hot(to,s.v.time,s.v.tick,'lily')
}
const pack=(c,quarry)=>{if(c.p.pet)c.p.pet.target=quarry.id}
// The wolf answers wherever it is. A companion that lost its way bites late.
const join=(c,mult)=>{
 const {r,p,a}=c
 if(!p.pet||!a.hp||dist(p.pet,a)>16)return
 r.fx('fang',p.pet,a)
 bitten(r,p,hit(r,p,a,mult,{quiet:true,key:'wolf'}))
}
export function bitten(r,p,n){
 if(p.gifts.redtooth&&n)heal(r,p,p,n*p.gifts.redtooth.p/100,{quiet:true})
}
export const acts={
 lash(c){
  const {p,v}=c
  c.hit(v.hit);pack(c,c.a)
  if(v.kind){
   const friend=wounded(p)
   if(friend)c.mend(v.kind,friend)
  }
 },
 thorns(c){c.hit(c.v.hit);if(c.a.hp)c.dot(c.a,c.v.time,c.v.tick);pack(c,c.a)},
 lily(c){c.hot(c.a,c.v.time,c.v.tick,'lily')},
 wolf(c){
  const {p,v}=c
  p.pet={...location(p),target:p.pet?.target||null,cd:0,angle:p.angle,id:'w'+p.id,hp:p.spellPower*6+p.maxHp*.5,bite:v.bite}
 },
 savage(c){c.hit(c.v.hit);pack(c,c.a);join(c,c.v.bite)},
 sapsong(c){c.mend(c.v.mend)},
 strangle(c){interrupt(c);root(c.a,c.v.root);c.hit(c.v.hit)},
 mothlight(c){shed(c.a,'bleed','silence','chill');c.mend(c.v.mend)},
 thornfield(c){
  const {p,v,s}=c
  c.field(v.time,c.a,at=>{
   c.fx('field',at,{radius:s.radius})
   const foes=c.foes(s.radius,at)
   for(const foe of foes){foe.slow=1.4;c.hit(v.tick,foe)}
   if(foes.length&&p.gifts.hungryroots)c.restore(p.gifts.hungryroots.p)
  })
 },
 bloomburst(c){
  const {p,a,v,s}=c
  c.mend(v.mend);lily(c,a)
  const near=patients(p,a,s.radius,a)
  const chosen=near.slice(0,v.count)
  for(const friend of chosen){c.arc(a,friend);lily(c,friend)}
  if(p.gifts.spring)for(const friend of near)if(friend.buffs.lily)lily(c,friend)
  if(p.gifts.nectar)for(const friend of [a,...chosen])focus(friend,p.gifts.nectar.n)
 },
 elderbark(c){
  const {p,a,v}=c
  for(const who of new Set(p.gifts.sharedroots?[a,p]:[a]))c.buff('bark',v.time,who,{taken:1-v.cut/100})
 },
 vineswing(c){
  const {p,a}=c
  move(p,a.x-p.x,a.z-p.z);teleport(p)
  if(p.gifts.grasping)for(const foe of c.foes(4))root(foe,p.gifts.grasping.s)
  if(p.gifts.wildfruit)c.restore(p.gifts.wildfruit.p)
 },
 harvest(c){
  const {p,a,v}=c,wound=thorned(a,p)
  const rest=wound?wound.mult*Math.ceil(wound.left):0
  if(wound&&!p.gifts.secondharvest)a.hexes.splice(a.hexes.indexOf(wound),1)
  const n=c.hit(v.hit+rest);pack(c,a)
  heal(c.r,p,p,n*v.leech/100,{quiet:true})
 },
 bramblebed(c){
  const {v,s}=c
  c.field(v.time,c.a,at=>{
   c.fx('field',at,{radius:s.radius})
   for(const friend of patients(c.p,at,s.radius))c.mend(v.tick,friend,{tick:true})
   for(const foe of c.foes(s.radius,at))c.hit(v.prick,foe)
  })
 },
 wildhunt(c){
  const {r,p,v}=c
  c.buff('hunt',v.time)
  c.every(1,Math.round(v.time),()=>{
   const quarry=r.mobs.find(a=>a.id===(p.pet?.target||p.quarry)&&a.hp&&dist(a,p)<32)||around(r,p,14).find(a=>a.threat.has(p.id))
   if(!quarry)return
   r.fx('fang',p,quarry)
   bitten(r,p,hit(r,p,quarry,v.bite,{quiet:true,key:'wolf'}))
  },{wait:.4})
 },
 mercyrain(c){
  const {r,p,v,s}=c
  c.fx('bloom',p)
  for(const friend of p.group?[...p.group]:[p])if(dist(p,friend)<=s.radius&&lineOfSight(p,friend))heal(r,p,friend,v.tick*p.healingPower,{res:true,key:'mercyrain',tick:true})
 },
 howl(c){
  const force=1+c.v.rise/100
  for(const friend of c.friends())c.buff('howl',c.v.time,friend,{dealt:force,healing:force})
 },
 pounce(c){
  const {p,a}=c
  if(p.pet){p.pet.x=a.x+Math.sin(a.angle)*1.2;p.pet.z=a.z+Math.cos(a.angle)*1.2;pack(c,a)}
  stun(a,c.v.stun);c.hit(c.v.hit)
 },
 blightrose(c){
  const {p,a,v,s}=c
  c.hit(v.hit)
  const thorns=p.kit.find(s=>s.key==='thorns')
  for(const foe of c.foes(s.radius,a))afflict(c.r,p,foe,{key:'thorns',k:thorns.k,time:thorns.v.time,mult:thorns.v.tick})
 },
 heartseed(c){
  const {r,p,a,v}=c
  c.buff('seed',v.time,a,{keep:v.keep,after:()=>heal(r,p,a,v.mend*p.healingPower,{key:'heartseed'})})
 },
 evergreen(c){
  const {r,p,v}=c
  c.buff('evergreen',v.time)
  // A second beat between the lilies' own.
  c.every(1,Math.round(v.time),()=>{
   for(const task of r.pulses)if(task.hot==='lily'&&task.p===p&&task.target.hp)c.mend(task.mult,task.target,{tick:true})
  },{wait:.5})
 }
}
export const gifts={
 overgrowth:{grow({p,v,key}){if(['lily','bloomburst'].includes(key)&&Math.random()<v.p/100)build(p,1)}},
 tender:{care({v,t}){return t.hp<t.maxHp*.4?1+v.p/100:1}},
 bloodleaf:{tear({p,v,key}){if(key==='thorns'&&Math.random()<v.p/100)build(p,1)}},
 cruelgarden:{edge({p,v,a}){return a.root>0||a.slow>0||thorned(a,p)?1+v.p/100:1}},
 alpha:{cast({p,v,key}){if(key==='savage')cool(p,'wildhunt',v.s)}}
}
export const inline=['grasping','wildfruit','grove','sharedroots','nectar','spring','secondharvest','hungryroots','redtooth','packleader']
