import {teleport} from './movement.mjs'
import {buffs} from '../../shared/classes.mjs'

export const persistent=['sap','survey','honey','frost','brine','stew','rested',...Object.keys(buffs).filter(k=>buffs[k].group)]

// Force holds the values of a tuned or ranked effect, such as a deeper
// damage reduction. It lives exactly as long as the buff.
export function grant(r,p,id,duration,force){
 if(!p.hp||!buffs[id])return
 if(id==='bleed'&&p.buffs.biteproof)return
 if(id==='silence'&&p.buffs.icehorn)duration*=.5
 if(buffs[id].group){
  for(const key in p.buffs)if(key!==id&&buffs[key]?.group===buffs[id].group)delete p.buffs[key]
 }
 if(p.buffs.frost&&(id==='chill'||id==='bleed'))duration*=.5
 if(!p.buffs[id])r.fx('aura',p,p,{buff:id})
 p.buffs[id]=Math.max(p.buffs[id]||0,duration)
 if(force)(p.force??={})[id]=force
 if(id==='silence'&&p.casting&&!p.casting.hushproof)p.casting=null
 if(buffs[id].group)p.refresh()
}
export function shed(p,...ids){
 for(const id of ids){
  delete p.buffs[id]
  if(p.force)delete p.force[id]
 }
}
// Some effects count uses as well as seconds.
export function spendStack(p,id){
 const left=(p.force?.[id]?.stacks||1)-1
 if(left>0)p.force[id]={...p.force[id],stacks:left}
 else shed(p,id)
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
  const after=p.force?.[id]?.after
  shed(p,id)
  if(buffs[id]?.group)p.refresh()
  if(id==='borrowed')p.anchor=null
  if(p.hp)after?.()
 }
}
export function rewind(r,p){
 if(!p.anchor||!p.buffs.borrowed)return false
 const {x,z,energy,hp}=p.anchor
 const from={x:p.x,z:p.z}
 Object.assign(p,{x,z,hp:Math.min(p.maxHp,Math.max(hp,p.hp)),energy:Math.min(p.maxMana,Math.max(p.energy,energy)),dx:0,dz:0,gather:null,anchor:null,casting:null})
 shed(p,'borrowed')
 teleport(p)
 // A lethal blow can trigger a time rewind between two enemies' turns.
 r.vision.prepare(r.players)
 r.fx('rewind',p,p,{from})
 return true
}
// Everything that can stand between a hero and a killing blow, in the order
// a player would want them spent.
export function rescue(r,p,a){
 if(p.buffs.seed){
  const {keep=40}=p.force?.seed||{}
  shed(p,'seed')
  return revive(r,p,keep)
 }
 if(p.buffs.phoenix){
  const {keep=40}=p.force?.phoenix||{}
  shed(p,'phoenix')
  return revive(r,p,keep)
 }
 if(rewind(r,p))return true
 for(const {run,v} of p.hooks?.lethal||[])if(run({r,p,v,a}))return true
 return false
}
// The blow still lands. It takes a healthy hero down to this much and lifts
// a dying one up to it.
export function revive(r,p,percent){
 const to=Math.ceil(p.maxHp*percent/100),n=to-p.hp
 p.hp=to
 r.fx(n<0?'hurt':'heal',p,p,{n:Math.abs(n)||1})
 return true
}
export function clearCombat(p){
 p.buffs=Object.fromEntries(Object.entries(p.buffs).filter(([id])=>persistent.includes(id)))
 p.force={}
 p.anchor=null;p.charge=p.guard=p.barrier=0;p.casting=null
}
