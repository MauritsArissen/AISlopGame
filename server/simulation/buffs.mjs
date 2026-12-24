import {teleport} from './movement.mjs'
import {buffs} from '../../shared/classes.mjs'
import {sustenance} from '../../shared/catalog/provisions.mjs'
import {inform} from './hooks.mjs'

export const persistent=['sap','survey','honey','frost','brine','stew','rested',...Object.keys(buffs).filter(k=>buffs[k].keep||sustenance[k])]
// A stance has no clock. It is there until its hero chooses another.
export const forever=3600
const heavy=id=>buffs[id].vital||sustenance[id]
// Some effects change how much a hero can take. Their share of it stays.
function resize(p){
 const share=p.hp/p.maxHp
 p.refresh()
 if(p.hp)p.hp=Math.max(1,Math.min(p.maxHp,Math.round(share*p.maxHp)))
}
// How many of one kind fit on a body.
const room=(p,group,force)=>group==='arrowhead'&&p.gifts?.secondquiver||group==='coating'&&p.gifts?.secondpocket||force?.second?2:1

// Force holds the values of a tuned or ranked effect, such as a deeper
// damage reduction. It lives exactly as long as the buff.
export function grant(r,p,id,duration=forever,force){
 const kind=buffs[id]
 if(!p.hp||!kind)return
 if(id==='bleed'&&(p.buffs.biteproof||p.buffs.antidote))return
 if(kind.harmful&&(p.buffs.nowhere||p.buffs.sanctuary))return
 if(id==='chill'&&p.buffs.burningwings)return
 if(id==='silence'&&p.buffs.icehorn)duration*=.5
 if(p.buffs.frost&&(id==='chill'||id==='bleed'))duration*=.5
 if(kind.group){
  const others=Object.keys(p.buffs).filter(key=>key!==id&&buffs[key]?.group===kind.group)
  while(others.length>=room(p,kind.group,force))shed(p,others.shift())
 }
 const fresh=!p.buffs[id]
 if(fresh)r.fx('aura',p,p,{buff:id})
 p.buffs[id]=kind.hold?forever:Math.max(p.buffs[id]||0,duration)
 if(force)(p.force??={})[id]=force
 if(kind.harmful&&id==='silence'&&p.casting&&!p.casting.hushproof)p.casting=null
 if(fresh&&heavy(id))resize(p)
}
export function shed(p,...ids){
 let smaller=false
 for(const id of ids){
  if(!p.buffs[id])continue
  delete p.buffs[id]
  if(p.force)delete p.force[id]
  if(heavy(id))smaller=true
 }
 if(smaller)resize(p)
}
// Some effects count uses as well as seconds.
export function spendStack(p,id){
 const left=(p.force?.[id]?.stacks||1)-1
 if(left>0)p.force[id]={...p.force[id],stacks:left}
 else shed(p,id)
}
export const stacks=(p,id)=>p.buffs[id]?p.force?.[id]?.stacks||1:0
export function pile(r,p,id,time,most,force={}){
 const n=Math.min(most,stacks(p,id)+1)
 grant(r,p,id,time,{...force,stacks:n})
 p.buffs[id]=time
 return n
}
export function tickBuffs(r,p,dt){
 for(const [id,left] of Object.entries(p.buffs)){
  if(buffs[id]?.hold||!p.buffs[id])continue
  const remaining=left-dt
  if(id==='bleed'&&p.hp>1&&Math.ceil(left)>Math.max(0,Math.ceil(remaining))){
   const n=Math.min(p.hp-1,Math.ceil(p.maxHp*.025))
   p.hp-=n
   r.fx('hurt',{id:'bleed'},p,{n})
  }
  if(remaining>0){p.buffs[id]=remaining;continue}
  const after=p.force?.[id]?.after
  shed(p,id)
  if(id==='afterimage')p.anchor=null
  if(p.hp)after?.()
 }
}

// Hidden, whatever the trick is called.
export const hidden=p=>{
 for(const id in p.buffs)if(buffs[id]?.fade)return id
 return ''
}
export function surface(r,p){
 let id
 while(id=hidden(p)){shed(p,id);r.fx('aura',p,p,{buff:id,over:true})}
}
// Shapes. One body at a time, and changing it shakes off whatever held you.
export const shapeOf=p=>{
 for(const id in p.buffs)if(buffs[id]?.shape)return id
 return ''
}
export function become(r,p,id,force){
 const now=shapeOf(p)
 if(now===id||!id&&!now)return
 if(now)shed(p,now)
 shed(p,'chill')
 p.mounted=false
 if(id)grant(r,p,id,forever,force)
 else r.fx('aura',p,p,{buff:now,over:true})
 inform(r,p,'shape',{id,now})
}

export function rewind(r,p){
 if(!p.anchor||!p.buffs.afterimage)return false
 const {x,z,hp}=p.anchor
 const from={x:p.x,z:p.z}
 Object.assign(p,{x,z,hp:Math.min(p.maxHp,Math.max(hp,p.hp)),dx:0,dz:0,gather:null,anchor:null,casting:null})
 shed(p,'afterimage')
 teleport(p)
 r.vision.prepare(r.players)
 r.fx('rewind',p,p,{from})
 return true
}
// Everything that can stand between a hero and a killing blow, in the order
// a player would want them spent.
export function rescue(r,p,a){
 for(const id of ['heartseed','phoenixvigil','unbrokendawn'])if(p.buffs[id]){
  const force=p.force?.[id]||{}
  if(force.used?.has(p))continue
  force.used?.add(p)
  shed(p,id)
  return revive(r,p,force.keep||40)
 }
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
 const gone=Object.keys(p.buffs).filter(id=>!persistent.includes(id))
 const kept={}
 for(const id of persistent)if(p.buffs[id]&&p.force?.[id])kept[id]=p.force[id]
 for(const id of gone)delete p.buffs[id]
 p.force=kept
 p.anchor=null;p.charge=p.guard=p.barrier=0;p.wards=[];p.casting=null
 if(gone.some(heavy))resize(p)
}
