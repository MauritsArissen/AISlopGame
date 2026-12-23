import {dist,move} from '../../../shared/world.mjs'
import {teleport} from '../movement.mjs'
import {hit,heal,stun,root,shove,build,focus,grant,shed,cool,ready,interrupt,around,patients,wounded,shield} from '../arts.mjs'
import {spendStack} from '../buffs.mjs'
import {soothe} from '../threat.mjs'

const shots=new Set(['skyneedle','thunderhead','forked','horizonpin','stillwind'])
// Slipstream strengthens a shot and the storm follows it.
const quick=(c,mult)=>{
 const {p}=c
 let n=mult
 if(p.buffs.slipstream){n*=1.3;spendStack(p,'slipstream')}
 return n
}
export const acts={
 skyneedle(c){
  const {p,v}=c
  c.hit(quick(c,v.hit*(p.gifts.runningshot&&p.stride>0?1+p.gifts.runningshot.p/100:1)))
  if(v.kind){
   const friend=wounded(p,30)
   if(friend)c.mend(v.kind,friend)
  }
 },
 thunderhead(c){c.hit(quick(c,c.v.hit))},
 kite(c){
  const {p,a,v,s}=c
  const amount=v.mend*(p.buffs.updraft?1+(p.force.updraft?.rise||0)/100:1)
  c.mend(amount)
  const next=patients(p,a,s.radius,a)[0]
  if(next){c.arc(a,next);c.mend(amount*v.pass/100,next)}
 },
 forked(c){
  const {p,a,v,s}=c
  const others=c.foes(s.radius,a).filter(foe=>foe!==a).sort((x,y)=>dist(a,x)-dist(a,y)).slice(0,v.count)
  const n=quick(c,v.hit)
  c.hit(n*(p.gifts.lonequarry&&!others.length?1+p.gifts.lonequarry.p/100:1))
  for(const foe of others){c.arc(a,foe);c.hit(n*v.share/100,foe)}
 },
 followwind(c){c.hot(c.a,c.v.time,c.v.tick,'followwind')},
 featherstep(c){
  const {p,v}=c
  c.buff('feather',v.time)
  if(p.gifts.downdraft){shed(p,'chill');c.restore(p.gifts.downdraft.p)}
  if(p.gifts.slipstream)c.buff('slipstream',8,p,{stacks:p.gifts.slipstream.n})
  move(p,-Math.sin(p.angle)*v.far,-Math.cos(p.angle)*v.far);teleport(p)
 },
 stillwind(c){interrupt(c);c.hit(c.v.hit)},
 snare(c){for(const foe of c.foes(c.s.radius,c.a)){root(foe,c.v.root);c.hit(c.v.hit,foe)}},
 windrose(c){
  const {p,a,v,s}=c
  c.mend(v.mend)
  for(const friend of patients(p,a,s.radius,a).slice(0,v.count)){c.arc(a,friend);c.mend(v.mend,friend)}
 },
 ghostwing(c){soothe(c.r,c.p);c.buff('ghost',c.v.time)},
 arrowstorm(c){
  c.fx('field',c.a,{radius:c.s.radius})
  for(const foe of c.foes(c.s.radius,c.a))c.hit(c.v.tick,foe)
 },
 calmeye(c){
  const {p,v,s}=c
  c.field(v.time,c.a,at=>{
   c.fx('field',at,{radius:s.radius})
   for(const friend of patients(p,at,s.radius)){c.mend(v.tick,friend,{tick:true});c.buff('calm',1.4,friend,{taken:1-v.cut/100})}
  })
 },
 horizonpin(c){c.hit(quick(c,c.v.hit))},
 harbourhawk(c){
  const {r,p,v,s}=c
  c.buff('hawk',v.time)
  c.every(2,Math.round(v.time/2),()=>{
   const friend=patients(p,p,s.radius)[0]
   if(friend){r.fx('dive',p,friend);c.mend(v.tick,friend)}
  },{wait:.6})
 },
 tempest(c){c.buff('tempest',c.v.time,c.p,{haste:c.v.haste/100,strike:c.v.strike})},
 thousand(c){
  const {p,v}=c
  for(const friend of c.friends()){
   c.mend(v.mend,friend);shield(friend,v.ward*p.physical,v.time)
   if(p.gifts.tenthousand){
    const wind=p.kit.find(s=>s.key==='followwind')
    c.hot(friend,wind.v.time,wind.v.tick,'followwind')
   }
  }
 },
 gust(c){
  const {p,v}=c
  for(const foe of c.foes()){
   const d=dist(p,foe)||1
   if((foe.x-p.x)/d*Math.sin(p.angle)+(foe.z-p.z)/d*Math.cos(p.angle)<.2)continue
   shove(foe,p,v.far);stun(foe,.8);foe.slow=3;c.hit(v.hit,foe)
  }
 },
 thunderhawk(c){
  const {r,p,a,v}=c
  c.every(1.5,Math.round(v.time/1.5),()=>{
   const quarry=a.hp&&dist(p,a)<38?a:around(r,p,24).find(foe=>foe.threat.has(p.id))
   if(!quarry)return
   r.fx('dive',p,quarry);c.hit(v.dive,quarry)
  },{wait:.5})
 },
 stormglass(c){
  const {a,v,s}=c
  c.every(.2,Math.round(v.time/.2),()=>{
   const foes=c.foes(s.radius,a)
   if(!foes.some(foe=>dist(foe,a)<3.2))return
   c.fx('field',a,{radius:s.radius})
   for(const foe of foes){stun(foe,v.stun);c.hit(v.hit,foe)}
   return false
  },{wait:.6,center:{x:a.x,z:a.z},radius:s.radius,span:v.time,until:c.r.time+v.time})
 },
 cloudbank(c){c.ward(c.v.ward,c.v.time,c.a)},
 updraft(c){c.buff('updraft',c.v.time,c.p,{stacks:c.v.count,rise:c.v.rise})}
}
// The storm belongs to the spell, not to a talent, so it listens for all.
export function thunder({r,p,a,key}){
 if(!p.buffs.tempest||!shots.has(key)||!a?.hp)return
 r.fx('storm',p,a)
 hit(r,p,a,p.force.tempest?.strike||.5,{quiet:true,key:'tempest'})
}
export const gifts={
 crosswind:{interrupt({p,v,key}){if(key==='stillwind')build(p,v.g)}},
 eyeofcalm:{evade({p,v}){if(p.buffs.ghost){build(p,1);focus(p,v.n)}}},
 static:{hit({p,v,crit}){if(crit&&Math.random()<v.p/100)build(p,1)}},
 stormborn:{cast({r,p,v,key}){if(key==='forked'&&Math.random()<v.p/100)grant(r,p,'stormborn',10)}},
 kindweather:{care({p,v}){return p.stride>0?1+v.p/100:1}}
}
export const inline=['downdraft','slipstream','runningshot','lonequarry','tenthousand']
