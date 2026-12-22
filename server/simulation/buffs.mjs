import {teleport} from './movement.mjs'
import {buffs} from '../../shared/classes.mjs'

export const persistent=['sap','survey','honey','frost','brine','stew','rested',...Object.keys(buffs).filter(k=>buffs[k].group)]

export function grant(r,p,id,duration){
 if(!p.hp||!buffs[id])return
 if(id==='bleed'&&p.buffs.biteproof)return
 if(id==='silence'&&p.buffs.icehorn)duration*=.5
 if(buffs[id].group){
  for(const key in p.buffs)if(key!==id&&buffs[key]?.group===buffs[id].group)delete p.buffs[key]
 }
 if(p.buffs.frost&&(id==='chill'||id==='bleed'))duration*=.5
 if(!p.buffs[id])r.fx('aura',p,p,{buff:id})
 p.buffs[id]=Math.max(p.buffs[id]||0,duration)
 if(buffs[id].group)p.refresh()
}
export function tickBuffs(r,p,dt){
 for(const [id,left] of Object.entries(p.buffs)){
  const remaining=left-dt
  if(id==='bleed'&&p.hp>1&&Math.ceil(left)>Math.max(0,Math.ceil(remaining))){
   const n=Math.min(p.hp-1,Math.ceil(p.maxHp*.025))
   p.hp-=n
   r.fx('hurt',{id:'bleed'},p,{n})
  }
  if(remaining>0){p.buffs[id]=remaining;continue}
  delete p.buffs[id]
  if(buffs[id]?.group)p.refresh()
  if(id==='seed'&&p.hp){
   const n=Math.min(p.maxHp-p.hp,Math.ceil(p.maxHp*.18))
   p.hp+=n
   if(n)r.fx('heal',p,p,{n})
  }
  if(id==='borrowed')p.anchor=null
  if(id==='midnight'||id==='parallax')p.echoes=0
 }
}
export function rewind(r,p){
 if(!p.anchor||!p.buffs.borrowed)return false
 const {x,z,energy,hp}=p.anchor
 const from={x:p.x,z:p.z}
 Object.assign(p,{x,z,hp:Math.min(p.maxHp,Math.max(hp,p.hp)),energy:Math.min(p.maxMana,Math.max(p.energy,energy)),dx:0,dz:0,gather:null,anchor:null})
 delete p.buffs.borrowed
 teleport(p);p.gcd=.64
 // A lethal blow can trigger a time rewind between two enemies' turns.
 r.vision.prepare(r.players)
 r.fx('cast',p,p,{k:21,from,rewind:true})
 return true
}
export function rescue(r,p){
 if(rewind(r,p))return true
 if(!p.buffs.seed)return false
 delete p.buffs.seed
 p.hp=Math.ceil(p.maxHp*.35)
 r.fx('heal',p,p,{n:p.hp})
 return true
}
export function clearCombat(p){
 p.buffs=Object.fromEntries(Object.entries(p.buffs).filter(([id])=>persistent.includes(id)))
 p.anchor=null;p.echoes=p.charge=p.guard=p.barrier=p.haste=0
}
