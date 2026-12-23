import {dist,move,solid} from '../../../shared/world.mjs'
import {teleport} from '../movement.mjs'
import {hit,heal,stun,root,pull,shield,build,focus,grant,shed,cool,ready,interrupt,curse,around,patients,wounded,power,members} from '../casting.mjs'

const brand=(a,p)=>curse(a,p,'moonbrand')
export const acts={
 starbolt(c){
  const {p,v}=c
  c.hit(v.hit)
  if(v.kind){
   const friend=wounded(p)
   if(friend)c.mend(v.kind,friend)
  }
  if(p.buffs.midnight)c.gain()
 },
 moonbrand(c){c.hit(c.v.hit);if(c.a.hp)c.dot(c.a,c.v.time,c.v.tick)},
 rewind(c){
  const {p,v}=c
  c.mend(v.mend*(c.proc==='circle'?1+p.gifts.fullcircle.p/100:1))
  if(!p.gifts.fullcircle||c.proc==='circle')return
  if((p.turns=(p.turns||0)+1)>=3){p.turns=0;c.buff('circle',20)}
 },
 cometlance(c){
  const {p,a,v}=c,mark=brand(a,p)
  if(mark&&p.gifts.trail)mark.left+=p.gifts.trail.s
  c.hit(v.hit)
  if(p.gifts.heavysky)for(const foe of c.foes(5,a))if(foe!==a)c.hit(v.hit*p.gifts.heavysky.p/100,foe)
 },
 stitch(c){c.hot(c.a,c.v.time,c.v.tick,'stitch')},
 riftstep(c){
  const {p,v}=c
  // Step the way the hero is running, or straight ahead when standing still.
  const angle=p.dx||p.dz?Math.atan2(p.dx,p.dz):p.angle
  const casting=p.casting
  move(p,Math.sin(angle)*v.far,Math.cos(angle)*v.far);teleport(p)
  p.casting=casting
  if(p.gifts.slipstep){shed(p,'chill','bleed');c.buff('slipstep',p.gifts.slipstep.t)}
  if(p.gifts.breath)c.buff('breath',p.gifts.breath.t)
 },
 needle(c){interrupt(c);c.hit(c.v.hit)},
 starfall(c){
  c.field(c.v.time,c.a,at=>{
   c.fx('field',at,{radius:c.s.radius})
   for(const foe of c.foes(c.s.radius,at))c.hit(c.v.tick,foe)
  })
 },
 chorus(c){
  const {p,a,v}=c
  c.mend(v.mend)
  for(const friend of patients(p,a,c.s.radius,a).slice(0,v.count)){c.arc(a,friend);c.mend(v.mend,friend)}
  if(p.gifts.chime)c.gain(p.gifts.chime.g)
 },
 veil(c){c.ward(c.v.ward,c.v.time)},
 moment(c){c.ward(c.v.ward,c.v.time,c.a)},
 horizon(c){for(const foe of c.foes(c.s.radius,c.a)){pull(foe,c.a,1.2);root(foe,c.v.root);c.hit(c.v.hit,foe)}},
 well(c){
  c.field(c.v.time,c.a,at=>{
   c.fx('field',at,{radius:c.s.radius})
   for(const friend of patients(c.p,at,c.s.radius))c.mend(c.v.tick,friend,{tick:true})
  })
 },
 torrent(c){c.fx('tick',c.a);c.hit(c.v.tick)},
 borrowed(c){
  const {p,from}=c
  p.anchor={...from,hp:p.hp,energy:p.energy}
  c.buff('borrowed',c.v.time)
 },
 midnight(c){c.buff('midnight',c.v.time,c.p,{haste:c.v.haste/100});ready(c.p,'torrent')},
 longnight(c){c.buff('longnight',c.v.time);ready(c.p,'moment','well','echo','hourglass')},
 slowtime(c){
  c.field(c.v.time,c.a,at=>{
   c.fx('field',at,{radius:c.s.radius})
   for(const foe of c.foes(c.s.radius,at)){foe.slow=1.4;foe.weak=1.4;foe.weakBy=c.v.cut}
  })
 },
 twinmoons(c){c.buff('twinmoons',c.v.time,c.p,{stacks:c.v.count})},
 fallingstar(c){
  const {a,v,s}=c
  c.every(v.time,1,()=>{
   c.fx('comet',a,{radius:s.radius})
   for(const foe of c.foes(s.radius,a))c.hit(v.hit,foe)
  },{center:{x:a.x,z:a.z},radius:s.radius,span:v.time,until:c.r.time+v.time})
 },
 echo(c){c.buff('echo',c.v.time,c.a);c.p.echo={target:c.a,until:c.r.time+c.v.time,share:c.v.share/100}},
 hourglass(c){
  const {r,p,a,v}=c
  c.mend(v.mend)
  const task=r.pulses.find(t=>t.hot==='stitch'&&t.target===a&&t.p===p)
  if(!task)return
  c.mend(task.mult*task.times,a)
  task.times=0
  r.pulses.splice(r.pulses.indexOf(task),1)
  shed(a,'stitch')
 }
}
export const gifts={
 silverlining:{interrupt({p,v,key}){if(key==='needle')build(p,v.g)}},
 minute:{hurt({r,p,v}){
  if(p.hp>p.maxHp/3||r.time<(p.minuteAt||0))return
  p.minuteAt=r.time+v.s
  shield(p,power(p)*v.v/100,8);ready(p,'riftstep')
  r.fx('aura',p,p,{buff:'borrowed'})
 }},
 rhythm:{tear({r,p,v,key}){if(key==='moonbrand'&&Math.random()<v.p/100)grant(r,p,'rhythm',12)}},
 constellation:{edge({p,v,a}){return brand(a,p)?1+v.p/100:1}},
 shooting:{cast({r,p,v,key}){if(key==='cometlance'&&Math.random()<v.p/100)grant(r,p,'shooting',12)}},
 supernova:{
  fade({r,p,v,a,key}){if(key==='moonbrand')burst(r,p,a,v.v/100)},
  kill({r,p,v,a}){if(brand(a,p))burst(r,p,a,v.v/100)}
 },
 overtime:{mend({p,v,t,over,tick}){if(over>0&&!tick)shield(t,Math.min(t.maxHp*.2,t.barrier+over*v.p/100),6)}},
 loosethreads:{grow({p,v,key}){if(key==='stitch'&&Math.random()<v.p/100)build(p,1)}},
 returning:{spend({p,v,n}){focus(p,v.n*n)}}
}
function burst(r,p,a,mult){
 r.fx('comet',p,a,{k:-1,radius:5})
 for(const foe of around(r,a,6))if(foe.hp)hit(r,p,foe,mult,{quiet:true,key:'supernova'})
}
// The realm passes every heal through here while an echo is listening.
export function echoes(r,p,t,n){
 const e=p.echo
 if(!e||e.target===t||r.time>e.until||!e.target.hp||!members(p).includes(e.target))return
 heal(r,p,e.target,n*e.share,{quiet:true})
}
export const inline=['fullcircle','trail','heavysky','slipstep','breath','chime']
