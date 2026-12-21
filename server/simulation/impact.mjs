import {land} from './movement.mjs'
import {dist,move,beasts,lineOfSight} from '../../shared/world.mjs'
import {levelCap} from '../../shared/classes.mjs'
import {grant,rescue,clearCombat} from './buffs.mjs'
import {items} from '../../shared/content.mjs'
import {xp} from './character.mjs'
import {advance} from './quests.mjs'
import {add} from './inventory.mjs'

export function members(p){
 return p.group?[...p.group]:[p]
}
export function focus(p,n){p.energy=Math.min(100,p.energy+n)}
export const location=a=>({x:a.x,z:a.z})
export const around=(r,o,rad)=>r.mobs.filter(a=>a.hp&&dist(o,a)<=rad&&lineOfSight(o,a))
export const stun=(a,d)=>{a.cast=null;a.stun=Math.max(a.stun,a.boss?Math.min(.6,d):d)}
export const mark=(a,p,n=1)=>a.marks.set(p.id,{count:Math.min(3,n+(a.marks.get(p.id)?.count||0)),time:p.c===1?9:8})
export const pull=(a,b,d)=>{let l=dist(a,b);if(!a.boss&&l>d)move(a,(b.x-a.x)*(1-d/l),(b.z-a.z)*(1-d/l))}
export const taunt=(a,p,n)=>{a.taunt=n;a.victim=p.id;a.threat.set(p.id,1+Math.max(0,...a.threat.values()))}
function loot(p,a){
 const [, , , , ,base,drop]=beasts[a.type]
 const gap=p.level-a.level
 const exp=p.level===levelCap?0:Math.round(base*(gap<=1?1:gap===2?.7:gap===3?.4:gap===4?.15:.04))
 let gold=3+a.level*2,rare=Math.random()
 let prize=a.type==='king'?'core':a.type==='cantor'?'wing':a.type==='alpha'?'fists':
  a.level>=7&&(a.boss||rare<.12)?'amethyst':rare<.025?'signet':rare<.075?'jade':rare<.135?'potion':drop
 p.kills++;p.coins+=gold
 xp(p,exp);advance(p,'kill',a.type)
 add(p,prize,1,true)
 p.tell('+'+exp+' XP  •  '+gold+' copper  •  '+items[prize].name,'loot')
}
export function hit(r,p,a,mult){
 if(!a?.hp||!p.hp)return
 let crit=Math.random()<.095
 const resistance=1+.09*Math.max(0,a.level-p.level-2)
 const glass=p.gear.ring==='glacier'&&(a.stun>0||a.root>0)?1.12:1
 const n=Math.max(1,Math.round(p.power*mult*(crit?1.5:1)*glass/resistance))
 if(p.gear.ring==='braid'&&p.energy>=100&&!p.thornHeal&&p.hp<p.maxHp){
  p.thornHeal=8;heal(r,p,p,p.maxHp*.04)
 }
 if(p.gear.charm==='eclipse'&&crit)focus(p,5)
 a.hp=Math.max(0,a.hp-n);p.combat=6;a.contributors.add(p.id)
 a.threat.set(p.id,(a.threat.get(p.id)||0)+n*(p.c===0?1.75:1))
 r.fx('hit',p,a,{n,crit})
 if(!a.hp){
  a.cast=null;a.walk=false;a.recover=a.boss?65:22
  const rewarded=new Set()
  for(let id of a.contributors){
   let friend=r.players.get(id)
   if(!friend||dist(friend,a)>38)continue
   for(let member of members(friend)){
    if(dist(member,a)>38||rewarded.has(member))continue
    rewarded.add(member);loot(member,a)
   }
  }
  a.threat.clear();a.contributors.clear();a.victim=null;a.marks.clear()
  r.fx('death',p,a)
 }
}
export function heal(r,p,t,n,res=false){
 if(!t.hp&&!res)return
 n=Math.min(t.maxHp-t.hp,Math.round(n*(t.buffs.sap?1.15:1)*(t.buffs.bark?1.25:1)*(1+.07*t.talents[3])))
 if(n<=0)return
 t.hp+=n;t.dead=0
 r.fx('heal',p,t,{n})
}
export function hurt(r,a,p,mult=1){
 if(!p?.hp)return
 p.gather=null;p.mounted=false;p.combat=6
 if(p.buffs.ghost){
  delete p.buffs.ghost;focus(p,20);grant(r,p,'quiver',5)
  r.fx('evade',p,p,{k:38})
  return false
 }
 const ward=p.buffs.relay?.6:p.buffs.molten?.65:p.buffs.bark?.7:p.buffs.corona?.82:1
 let damage=Math.ceil(a.damage*mult*ward*100/(100+p.armor))
 if(p.c===0&&(p.barrier>0||p.buffs.molten))p.charge=Math.min(3,p.charge+1)
 if(p.barrier>0){
  let n=Math.min(p.barrier,damage)
  if(p.c===0&&p.talents[6])focus(p,8)
  damage-=n;p.barrier-=n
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
export function wounded(p){
 return members(p).filter(v=>v.hp&&dist(v,p)<=16&&lineOfSight(p,v)).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0]
}
