import {land} from './movement.mjs'
import {dist,move,lineOfSight} from '../../shared/world.mjs'
import {buffs} from '../../shared/classes.mjs'
import {tank,rile} from './threat.mjs'
import {grant,rescue,clearCombat} from './buffs.mjs'
import {reward} from './loot.mjs'

export const maxCharge=5
export function members(p){
 return p.group?[...p.group]:[p]
}
export function focus(p,n){p.energy=Math.min(p.maxMana,p.energy+n)}
export const build=(p,n)=>{p.charge=Math.min(maxCharge,Math.max(0,p.charge+n));p.idle=0}
export const location=a=>({x:a.x,z:a.z})
export const around=(r,o,rad)=>r.mobs.filter(a=>a.hp&&(a.x-o.x)**2+(a.z-o.z)**2<=rad*rad&&lineOfSight(o,a))
// Nothing holds a creature that has given up and is on its way home.
export const stun=(a,d)=>{if(a.immune||a.still||a.returning)return;if(a.cast?.steady){if(a.boss)return}else a.cast=null;a.stun=Math.max(a.stun,a.boss?Math.min(.6,d):d)}
export const root=(a,d)=>{if(!a.immune&&!a.returning)a.root=Math.max(a.root,a.boss?d*.5:d)}
export const pull=(a,b,d)=>{const l=dist(a,b);if(!a.boss&&!a.returning&&l>d)move(a,(b.x-a.x)*(1-d/l),(b.z-a.z)*(1-d/l))}
export const shove=(a,b,d)=>{const l=dist(a,b)||1;if(!a.boss&&!a.returning)move(a,(a.x-b.x)/l*d,(a.z-b.z)/l*d)}
export const taunt=(a,p,n)=>{if(a.returning)return;a.taunt=n;a.victim=p.id;a.threat.set(p.id,1+Math.max(0,...a.threat.values()))}
export const caster=p=>p.c===1||p.c===2
export {tank}
export const power=p=>caster(p)?p.spellPower:p.physical
// Active effects multiply. A tuned spell can carry its own strength, which
// wins over the usual value of its buff.
export function influence(p,trait){
 let n=1
 for(const id in p.buffs){
  const value=p.force?.[id]?.[trait]??buffs[id]?.[trait]
  if(value)n*=value
 }
 return n
}
export function bonus(p,trait){
 let n=0
 for(const id in p.buffs)n+=p.force?.[id]?.[trait]??buffs[id]?.[trait]??0
 return n
}
export const tempo=p=>(1+(p.mods?.haste||0)/100)*(1+bonus(p,'haste'))

// Talents listen for moments in a fight. A strike caused by a talent passes
// quiet, so two talents can never keep each other going.
export function emit(r,p,event,data={}){
 for(const {run,v} of p.hooks?.[event]||[])run({r,p,v,...data})
}
const factor=(r,p,event,data)=>{
 let n=1
 for(const {run,v} of p.hooks?.[event]||[])n*=run({r,p,v,...data})??1
 return n
}

export function hit(r,p,a,mult,{key='',quiet=false,dot=false,edge=0,sure=false,raw=false,by}={}){
 if(!a?.hp||!p.hp||!(mult>0))return 0
 if(a.immune||a.returning){if(!dot&&!quiet)r.fx('immune',p,a,a.returning?{evades:true}:{});return 0}
 const weapon=p.gear.weapon
 const crit=!sure&&Math.random()<p.crit+bonus(p,'crit')+edge+(p.buffs.candy?.03:0)+(p.gear.ring==='seer'?.04:0)+(weapon==='brushbow'?.05:0)
 const resistance=1+.09*Math.max(0,a.level-p.level-2)
 const held=a.stun>0||a.root>0
 const glass=p.gear.ring==='glacier'&&held?1.12:1
 const fresh=(p.gear.charm==='pendant'&&a.hp===a.maxHp?1.3:1)*(p.gear.ring==='ouroband'&&a.hp<a.maxHp*.3?1.14:1)
 const tonic=p.buffs.firecord&&a.hp>a.maxHp*.75?1.08:p.buffs.umbral&&held?1.12:1
 const special=weapon==='planetwand'&&p.energy>.8*p.maxMana?1.12:weapon==='polarwand'&&a.stun>0?1.15:a.hp===a.maxHp?(weapon==='prismbow'?1.08:weapon==='royalbow'?1.18:1):1
 const talent=influence(p,'dealt')*factor(r,p,'edge',{a,key,dot})
 const n=Math.max(1,Math.round(raw?mult:talent*fresh*tonic*special*power(p)*mult*(crit?1.5:1)*glass/resistance))
 if(p.gear.ring==='braid'&&p.energy>=p.maxMana&&!p.thornHeal&&p.hp<p.maxHp){
  p.thornHeal=8;heal(r,p,p,p.maxHp*.04,{quiet:true})
 }
 if(crit){
  if(p.gear.charm==='eclipse')focus(p,5)
  if(weapon==='thunderrod'||weapon==='polarwand'||weapon==='royalbow')focus(p,weapon==='thunderrod'?4:weapon==='polarwand'?7:5)
 }
 a.hp=Math.max(0,a.hp-n);p.combat=6;a.heat=r.time;a.contributors.add(p.id)
 rile(a,p,n,by)
 r.fx('hit',p,a,{n,crit,...(dot?{dot}:{})})
 if(!quiet)emit(r,p,dot?'tear':'hit',{a,n,crit,key})
 if(!a.hp){
  a.cast=null;a.walk=false;a.recover=a.below?3600:a.boss?65:22
  a.death=(a.death||0)+1
  if(p.gear.ring==='eves')focus(p,9)
  if(p.gear.charm==='shellsong')heal(r,p,p,p.maxHp*.03,{quiet:true})
  if(weapon==='eggstaff')heal(r,p,p,p.maxHp*.05,{quiet:true})
  if(p.buffs.smokeeel)focus(p,12)
  if(p.buffs.links)heal(r,p,p,p.maxHp*.03,{quiet:true})
  if(p.buffs.stew)heal(r,p,p,p.maxHp*.06,{quiet:true})
  const rewarded=new Set()
  for(let id of a.contributors){
   let friend=r.players.get(id)
   if(!friend||dist(friend,a)>38)continue
   for(let member of members(friend)){
    if(dist(member,a)>38||rewarded.has(member))continue
    rewarded.add(member);reward(member,a,r.time)
   }
  }
  emit(r,p,'kill',{a,key})
  a.threat.clear();a.contributors.clear();a.victim=null;a.hexes=[];a.slow=a.weak=0;a.flight=null
  r.fx('death',p,a)
  r.died?.(a)
 }
 return n
}
export function heal(r,p,t,n,{res=false,quiet=false,key='',tick=false}={}){
 if(!t.hp&&!res)return 0
 const w=p.gear.weapon
 const staff=w==='petalstaff'?1.07:w==='teardropstaff'&&t.hp<t.maxHp*.5?1.2:w==='eggstaff'?1.15:1
 const received=(1+(t.mods?.received||0)/100)*influence(t,'received')
 const care=quiet?1:influence(p,'healing')*factor(r,p,'care',{t,key})
 const crit=!quiet&&Math.random()<p.crit*.8
 const full=Math.round(n*(crit?1.5:1)*care*received*staff*(p.buffs.rubytart?1.12:1)*(t.buffs.petalmist?1.08:1)*(t.buffs.sap?1.15:1)*(t.gear.charm==='roseheart'?1.15:1))
 const done=Math.min(t.maxHp-t.hp,full)
 if(!quiet&&t.hp)emit(r,p,'mend',{t,n:full,over:full-Math.max(0,done),key,tick})
 if(done<=0)return 0
 const fallen=!t.hp
 t.hp+=done;t.dead=0
 if(fallen)t.casting=null
 if(t.combat&&!(quiet&&t===p)){
  p.combat=Math.max(p.combat,t.combat)
  // Everything that is after a friend notices who keeps them on their feet.
  // Half a point for each point healed, shared among all of them.
  const foes=r.mobs.filter(a=>a.threat.has(t.id))
  for(const a of foes)rile(a,p,done*.5/foes.length)
 }
 r.fx('heal',p,t,{n:done,...(crit?{crit}:{})})
 return done
}
export function hurt(r,a,p,mult=1){
 if(!p?.hp||p.immune)return
 p.gather=null;p.mounted=false;p.combat=6
 if(p.buffs.ghost||p.buffs.cloak){
  r.fx('evade',p,p,{})
  emit(r,p,'evade',{a})
  return false
 }
 if(p.buffs.undertow)focus(p,4)
 const shielded=p.barrier>0,arm=p.gear.weapon
 const guard=Math.max(.28,influence(p,'taken')*(1-(p.mods?.taken||0)/100)*factor(r,p,'brace',{a}))
 const weak=a.weak>0?1-a.weakBy/100:1
 let damage=Math.ceil(a.damage*mult*guard*weak*(shielded&&arm==='scythe'?.88:1)*(p.gear.charm==='moontear'&&p.hp<p.maxHp*.5?.88:1)*100/(100+p.armor))
 if(shielded){
  const n=Math.min(p.barrier,damage)
  damage-=n;p.barrier-=n
  if(arm==='jadeguard')focus(p,2)
  if(arm==='lionsun'){
   focus(p,4);heal(r,p,p,p.maxHp*.02,{quiet:true})
  }
  emit(r,p,'absorb',{a,n})
 }
 emit(r,p,'struck',{a,n:damage})
 if(damage>=p.hp&&rescue(r,p,a))return
 p.hp=Math.max(0,p.hp-damage)
 r.fx('hurt',a,p,{n:damage})
 if(p.hp===0){
  if(p.gear.charm==='voice'&&!p.rescue){p.rescue=45;heal(r,p,p,p.maxHp*.5,{res:true,quiet:true});return}
  land(p);p.dead=4;p.dx=p.dz=0;p.combat=0;p.pet=null;p.mounted=false;p.casting=null
  clearCombat(p)
  r.fx('death',a,p)
 }else emit(r,p,'hurt',{a,n:damage})
}
export function shield(p,n,time){
 n=Math.round(n)
 if(n<=p.barrier){if(n)p.guard=Math.max(p.guard,time);return}
 p.barrier=n;p.guard=Math.max(p.guard,time);p.warded=n
}
export function patients(p,center,radius,except){
 return members(p).filter(v=>v!==except&&v.hp&&dist(center,v)<=radius&&lineOfSight(center,v))
  .sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp||dist(a,center)-dist(b,center))
}
export function wounded(p,radius=22){
 return patients(p,p,radius)[0]
}
