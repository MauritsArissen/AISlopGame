import {supportAt,solidAtFoot} from '../../shared/world/footprints.mjs'
import {start,height} from '../../shared/world.mjs'
import {CLASSES,levelCap,xpFor} from '../../shared/classes.mjs'
import {startingBar,spellbooks,talentTrees} from '../../shared/spellbook.mjs'
import {normalize} from './loadout.mjs'
import {stats} from '../../shared/content.mjs'

export function newCharacter(name,c,style){
 return {name,c,style,...start,angle:Math.PI,level:1,xp:0,coins:24,hp:CLASSES[c].maxHp,energy:100,
  inventory:{potion:3,bread:2,focus:1,linen:1,breeches:1,['starter'+c]:1},gear:{shirt:'homespun',pants:'trousers',feet:'shoes'},skills:{Herbalism:1,Mining:1,Fishing:1,Smithing:1,Alchemy:1,Cooking:1},
  active:{},done:[],attuned:['way_haven'],bar:startingBar(),talents:talentTrees[c].map(()=>0),horse:false,fed:0,bank:{},kills:0}
}
export const saveFields=Object.keys(newCharacter('',0,0))
const timers=['tonic','food','home','combat','rescue','dead','gcd','chatCd','inviteCd','special','waypoint','thornHeal']
export function serialize(p,now=Date.now()){
 const state=Object.fromEntries(saveFields.map(k=>[k,p[k]]))
 if(p.cd){
  // Timers continue to elapse offline. Network connections, targets and
  // groups deliberately never enter a save file.
  state.recovery={at:now,cd:p.cd,buffs:{}}
  for(const id of ['sap','honey','survey','bleed','silence','chill'])if(p.buffs[id])state.recovery.buffs[id]=p.buffs[id]
  for(let key of timers)if(p[key])state.recovery[key]=p[key]
 }
 return JSON.stringify(state)
}
export function attach(saved,id,send,now=Date.now()){
 const {recovery,...fields}=saved
 const p={...newCharacter(saved.name,saved.c,saved.style),...fields,id,send,dx:0,dz:0,moveTime:0,seq:0,moveBudget:.12,lift:0,vy:0,group:null,invitation:null,mounted:false,
  haste:0,guard:0,barrier:0,charge:0,echoes:0,jump:0,gather:null,pet:null,buffs:{},anchor:null}
 normalize(p)
 const away=recovery?Math.max(0,(now-recovery.at)/1000):0
 const remaining=value=>Math.max(0,(value||0)-away)
 p.cd=Array.from({length:spellbooks[p.c].length},(_,i)=>remaining(recovery?.cd?.[i]))
 for(let key of timers)p[key]=remaining(recovery?.[key])
 for(const [id,value] of Object.entries(recovery?.buffs||{}))if(remaining(value))p.buffs[id]=remaining(value)
 p.fed=remaining(p.fed)
 const floor=height(p.x,p.z),support=supportAt(p.x,p.z,floor)
 if(solidAtFoot(p.x,p.z,support))Object.assign(p,start)
 else p.lift=support-floor
 p.tell=(text,kind='info',sound)=>send({t:'notice',text,kind,sound})
 p.fail=text=>p.tell(text,'error')
 p.refresh=()=>{Object.assign(p,stats(p));p.hp=Math.min(p.maxHp,p.hp)}
 p.refresh()
 return p
}
export function xp(p,n){
 if(p.level>=levelCap)return
 p.xp+=n
 while(p.level<levelCap&&p.xp>=xpFor(p.level)){
  p.xp-=xpFor(p.level)
  p.level++
  if(p.level===levelCap)p.xp=0
  p.refresh();p.hp=p.maxHp;p.energy=100
  const spell=spellbooks[p.c].find(a=>a.level===p.level)
  p.tell('Level '+p.level+(spell?'  •  '+spell.name+' learned':'')+'  •  +1 talent point (N)','level')
 }
}
