import {land} from './movement.mjs'
import {dist,move,lineOfSight} from '../../shared/world.mjs'
import {grant,rescue,clearCombat} from './buffs.mjs'
import {reward} from './loot.mjs'

export function members(p){
 return p.group?[...p.group]:[p]
}
export function focus(p,n){p.energy=Math.min(p.maxMana,p.energy+n)}
export const location=a=>({x:a.x,z:a.z})
export const around=(r,o,rad)=>r.mobs.filter(a=>a.hp&&(a.x-o.x)**2+(a.z-o.z)**2<=rad*rad&&lineOfSight(o,a))
export const stun=(a,d)=>{a.cast=null;a.stun=Math.max(a.stun,a.boss?Math.min(.6,d):d)}
export const mark=(a,p,n=1)=>(p.c===1||p.c===4)&&a.marks.set(p.id,{count:Math.min(3,n+(a.marks.get(p.id)?.count||0)),time:p.c===1?9:8})
export const pull=(a,b,d)=>{let l=dist(a,b);if(!a.boss&&l>d)move(a,(b.x-a.x)*(1-d/l),(b.z-a.z)*(1-d/l))}
export const taunt=(a,p,n)=>{a.taunt=n;a.victim=p.id;a.threat.set(p.id,1+Math.max(0,...a.threat.values()))}
export function hit(r,p,a,mult){
 if(!a?.hp||!p.hp)return
 const weapon=p.gear.weapon
 const crit=Math.random()<p.crit+(p.buffs.candy?.03:0)+(p.gear.ring==='seer'?.04:0)+(weapon==='brushbow'?.05:0)
 const resistance=1+.09*Math.max(0,a.level-p.level-2)
 const glass=p.gear.ring==='glacier'&&(a.stun>0||a.root>0)?1.12:1
 const fresh=(p.gear.charm==='pendant'&&a.hp===a.maxHp?1.3:1)*(p.gear.ring==='ouroband'&&a.hp<a.maxHp*.3?1.14:1)
 const tonic=p.buffs.firecord&&a.hp>a.maxHp*.75?1.08:p.buffs.umbral&&(a.stun>0||a.root>0)?1.12:1
 const special=weapon==='planetwand'&&p.energy>.8*p.maxMana?1.12:weapon==='polarwand'&&a.stun>0?1.15:a.hp===a.maxHp?(weapon==='prismbow'?1.08:weapon==='royalbow'?1.18:1):1
 const finish=p.spec===1&&(p.c===0||p.c===2||p.c===5||p.c===6)&&a.hp<a.maxHp*.35?1+.06*p.talents[3]:1
 const n=Math.max(1,Math.round(finish*fresh*tonic*special*(p.c===1||p.c===2||p.c===5?p.spellPower:p.physical)*mult*(crit?1.5:1)*glass/resistance))
 if(p.gear.ring==='braid'&&p.energy>=p.maxMana&&!p.thornHeal&&p.hp<p.maxHp){
  p.thornHeal=8;heal(r,p,p,p.maxHp*.04)
 }
 if(crit){
  if(p.gear.charm==='eclipse')focus(p,5)
  if(weapon==='thunderrod'||weapon==='polarwand'||weapon==='royalbow')focus(p,weapon==='thunderrod'?4:weapon==='polarwand'?7:5)
 }
 a.hp=Math.max(0,a.hp-n);p.combat=6;a.contributors.add(p.id)
 const tank=p.spec===1?p.c===4:p.c===0||p.c===6
 a.threat.set(p.id,(a.threat.get(p.id)||0)+n*(tank?1.75:1)*(p.buffs.paleoil?.75:1))
 r.fx('hit',p,a,{n,crit})
 if(!a.hp){
  a.cast=null;a.walk=false;a.recover=a.boss?65:22
  a.death=(a.death||0)+1
  if(p.gear.ring==='eves')focus(p,9)
  if(p.gear.charm==='shellsong')heal(r,p,p,p.maxHp*.03)
  if(weapon==='eggstaff')heal(r,p,p,p.maxHp*.05)
  if(p.buffs.smokeeel)focus(p,12)
  if(p.buffs.links)heal(r,p,p,p.maxHp*.03)
  if(p.buffs.stew)heal(r,p,p,p.maxHp*.06)
  const rewarded=new Set()
  for(let id of a.contributors){
   let friend=r.players.get(id)
   if(!friend||dist(friend,a)>38)continue
   for(let member of members(friend)){
    if(dist(member,a)>38||rewarded.has(member))continue
    rewarded.add(member);reward(member,a,r.time)
   }
  }
  a.threat.clear();a.contributors.clear();a.victim=null;a.marks.clear()
  r.fx('death',p,a)
 }
}
export function heal(r,p,t,n,res=false){
 if(!t.hp&&!res)return
 const w=p.gear.weapon
 const staff=w==='petalstaff'?1.07:w==='teardropstaff'&&t.hp<t.maxHp*.5?1.2:w==='eggstaff'?1.15:1
 const care=p.spec===1&&(p.c===1||p.c===3)?1+.05*p.talents[3]:1
 const received=t.spec===1?1:1+.07*t.talents[3]
 n=Math.min(t.maxHp-t.hp,Math.round(n*care*received*staff*(p.buffs.rubytart?1.12:1)*(t.buffs.petalmist?1.08:1)*(t.buffs.sap?1.15:1)*(t.gear.charm==='roseheart'?1.15:1)*(t.buffs.bark?1.25:1)))
 if(n<=0)return
 t.hp+=n;t.dead=0
 if(t.combat&&t!==p)p.combat=Math.max(p.combat,t.combat)
 r.fx('heal',p,t,{n})
}
export function hurt(r,a,p,mult=1){
 if(!p?.hp)return
 p.gather=null;p.mounted=false;p.combat=6
 if(p.buffs.smoke){delete p.buffs.smoke;if(p.spec===1&&p.c===4&&p.talents[6])heal(r,p,p,p.maxHp*.05);grant(r,p,'keys',4);r.fx('evade',p,p,{k:42});return false}
 if(p.buffs.ghost){
  delete p.buffs.ghost;focus(p,20);grant(r,p,'quiver',5)
  r.fx('evade',p,p,{k:38})
  return false
 }
 if(p.buffs.undertow)focus(p,4)
 const ward=p.buffs.relay?.6:p.buffs.molten||p.buffs.ironhide?.65:p.buffs.reef?.78:p.buffs.bark?.7:p.buffs.corona?.82:1
 const shielded=p.barrier>0,arm=p.gear.weapon
 const parry=p.c===4&&p.spec===1?1-.03*p.talents[3]:1
 let damage=Math.ceil(a.damage*mult*parry*ward*(shielded&&arm==='scythe'?.88:1)*(p.gear.charm==='moontear'&&p.hp<p.maxHp*.5?.88:1)*100/(100+p.armor))
 if(p.c===6&&(p.barrier>0||p.buffs.ironhide))p.charge=Math.min(3,p.charge+1)
 if(p.c===0&&p.spec!==1&&(p.barrier>0||p.buffs.molten))p.charge=Math.min(3,p.charge+1)
 if(p.barrier>0){
  let n=Math.min(p.barrier,damage)
  if(p.c===0&&p.spec!==1&&p.talents[6])focus(p,8)
  damage-=n;p.barrier-=n
  if(arm==='jadeguard')focus(p,2)
  if(arm==='lionsun'){
   focus(p,4);heal(r,p,p,p.maxHp*.02)
  }
 }
 p.hp=Math.max(0,p.hp-damage)
 r.fx('hurt',a,p,{n:damage})
 if(p.hp===0){
  if(rescue(r,p))return
  if(p.gear.charm==='voice'&&!p.rescue){p.rescue=45;heal(r,p,p,p.maxHp*.5,true);return}
  land(p);p.dead=4;p.dx=p.dz=0;p.combat=0;p.pet=null;p.mounted=false
  clearCombat(p)
  r.fx('death',a,p)
 }
}
export function shield(p,n,time){
 p.barrier=Math.max(n,p.barrier)
 p.guard=Math.max(p.guard,time)
}
export function patients(p,center,radius,except){
 return members(p).filter(v=>v!==except&&v.hp&&dist(center,v)<=radius&&lineOfSight(center,v))
  .sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp||dist(a,center)-dist(b,center))
}
export function wounded(p){
 return patients(p,p,16)[0]
}
