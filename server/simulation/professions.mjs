import {dist,nodes,npcs,lineOfSight,indoors} from '../../shared/world.mjs'
import {items,recipes,trades} from '../../shared/content.mjs'
import {xp} from './character.mjs'
import {advance} from './quests.mjs'
import {add,canAdd,exchange} from './inventory.mjs'
import {findMaterial} from './guilds.mjs'
import {grant} from './buffs.mjs'

// A trade has its own action, animation contact and timing. A normal job
// succeeds without any input. A single well-timed input improves the yield.
const techniques={
 Herbalism:['Pinch at the stem',.28,.5,1.77],
 Mining:['Split the seam',.704,.91,1.79],
 Fishing:['Set the hook',.626,.857,2.77],
 Woodcutting:['Drive the wedge',.664,.891,2.21],
 Excavation:['Lift the fragment',.461,.692,2.34],
 Smithing:['Strike the temper',.681,.895,2.11],
 Alchemy:['Stop the reaction',.493,.71,2.37],
 Cooking:['Turn at the sizzle',.566,.8,2.06],
 Woodworking:['Follow the grain',.312,.541,2.15],
 Leatherworking:['Pull the seam',.517,.748,2.04],
 Jewelcrafting:['Find the facet',.632,.839,2.29],
 Tailoring:['Pass the shuttle',.387,.601,2.14]
}
const close=(p,n)=>n&&dist(p,n)<4.8&&lineOfSight(p,n)
function working(p,realm,origin,index,trade,extra={}){
 let [verb,low,high,base]=techniques[trade]
 const ring=p.gear.ring,charm=p.gear.charm
 const factor=trade==='Fishing'?(charm==='tackle'?.65:charm==='seafoam'?.8:1):
  trade==='Mining'&&ring==='hornband'?.85:trade==='Woodcutting'&&charm==='acorn'?.8:
  trade==='Excavation'&&charm==='owl'?.75:1
 // Preserve a readable timing window at high ranks, including a player
 // wearing a speed accessory and using a profession consumable.
 const bonus=(extra.product||!p.buffs.shorebite?1:.9)*(trade==='Fishing'&&p.buffs.redfloats?.8:trade==='Woodcutting'&&p.buffs.oilstone?.85:1)
 const duration=Math.max(1.13,base*bonus*(1-Math.min(.29,.021*p.skills[trade]))*factor*(p.buffs.quicksilver?.84:1))
 const tool=p.tools[trade]
 const margin=(tool?.031:0)+Math.max(0,(.354/duration-(high-low))*.5)+(p.buffs.gildedwax?.08:0)
 high=Math.min(.966,high+margin)
 low=Math.max(.12,low-margin)
 p.mounted=false
 if(dist(p,origin)>.13)p.angle=Math.atan2(origin.x-p.x,origin.z-p.z)
 p.gather={index,duration,left:duration,start:realm.time,trade,tool,verb,low,high,attempted:false,perfect:false,...extra}
}
export function technique(p){
 const job=p.gather
 if(!job||job.attempted)return
 job.attempted=true
 const progress=1-job.left/job.duration
 // The server owns the clock. Allow a small transport margin at the
 // trailing edge, without trusting a client-supplied timestamp.
 job.perfect=progress>=job.low-.025&&progress<=job.high+.056
}

function allowed(p){
 if(p.gather)return false
 if(p.combat){p.fail('Leave combat first.');return false}
 if(p.jump||p.dx||p.dz){p.fail('Stand still to begin.');return false}
 return true
}
export function gather(p,m,realm){
 const node=nodes[m.index]
 if(!Number.isInteger(m.index)||!close(p,node))return p.fail('Move closer to the resource.')
 if(realm.depleted.has(m.index))return p.fail('Already gathered.')
 if(!canAdd(p,node.kind))return p.fail('Your bags are full.')
 if(allowed(p))working(p,realm,node,m.index,trades[node.kind])
}
export function finishGather(p,realm){
 const job=p.gather
 p.gather=null
 if(!job||!p.hp||p.combat)return
 if(job.product)return complete(p,realm,job)
 const {index,trade,perfect}=job,node=nodes[index]
 if(!close(p,node)||realm.depleted.has(index))return p.fail('Gathering interrupted.')
 const rank=p.skills[trade]
 let n=(rank>=5?2:1)+(perfect?1:0)
 if(trade==='Excavation'&&p.buffs.traces||trade==='Herbalism'&&p.buffs.nectar||trade==='Mining'&&p.buffs.oilstone)n++
 if(trade==='Fishing'){
  if(p.buffs.redfloats&&rank%2===0)n++
  if(p.buffs.floaters&&perfect)n++
 }
 if(p.buffs.brine&&rank%2===0)n++
 if(trade==='Fishing'&&p.gear.ring==='twins'&&rank%4===0)n++
 if(!add(p,node.kind,n))return p.fail('Your bags are full.')
 realm.depleted.set(index,28)
 findMaterial(p,job)
 if(trade==='Mining'&&(rank%3===0||p.gear.charm==='tear'&&rank%2===0)&&add(p,'amber',1,true))p.tell('+1 Sun Amber • seam bonus','loot','loot')
 if(trade==='Herbalism'&&p.gear.ring==='sprout')p.hp=Math.min(p.maxHp,p.hp+Math.ceil(p.maxHp*.08))
 if(p.buffs.jellymold)p.hp=Math.min(p.maxHp,p.hp+Math.ceil(p.maxHp*.1))
 p.skills[trade]+=perfect&&p.buffs.seedbag?2:1
 for(let i=0;i<n;i++)advance(p,'gather',node.kind)
 p.tell((perfect?'Perfect!  ':'')+'+'+n+' '+items[node.kind].name+' • '+trade+' '+p.skills[trade],'loot',trade==='Fishing'?'water':'loot')
 xp(p,perfect?(p.buffs.packet?25:13):8)
}

// The server checks location, rank, price in materials and available
// stacks both at the start and at the end of the animation. No reservations
// are written to the save. Cancelling leaves the current batch unspent.
function quote(p,npc,id){
 if(!close(p,npc))return p.fail('Return to the crafting station.')
 if(typeof id!=='string'||!Object.hasOwn(recipes,id))return
 const [trade,rank,cost,n]=recipes[id]
 if(trade!==npc.station||p.skills[trade]<rank)return p.fail('Check the station and required rank.')
 if(!Object.entries(cost).every(([i,q])=>p.inventory[i]>=q))return p.fail('Missing ingredients.')
 const result=exchange(p.inventory,cost,{[id]:n},p.capacity)
 if(!result)return p.fail('Your bags are full.')
 return {trade,n,result}
}
export function craft(p,{id,npc:who,count=1},realm){
 if(!Number.isInteger(count)||count<1||count>5||!allowed(p))return
 const index=npcs.findIndex(n=>n.id===who),npc=npcs[index]
 const job=quote(p,npc,id)
 if(!job)return
 // The observer work index shares the static world table. This reveals
 // a station and its tool to peers but never a recipe, inventory or rank.
 working(p,realm,npc,nodes.length+index,job.trade,{product:id,remaining:count})
}
function complete(p,realm,job){
 const {index,product:id,remaining,perfect}=job
 const npc=npcs[index-nodes.length]
 const offer=quote(p,npc,id)
 if(!offer)return
 let {trade,n,result}=offer
 if(perfect&&n>1){
  const extra=p.buffs.silkcloth?2:1
  result[id]+=extra;n+=extra
 }
 p.inventory=result
 findMaterial(p,job)
 p.skills[trade]+=(perfect?2:1)+(p.buffs.muse?1:0)
 xp(p,perfect?21:12)
 advance(p,'craft',id)
 p.tell((perfect?'Perfect!  ':'')+'Made '+n+' × '+items[id].name+' • '+trade+' '+p.skills[trade],'loot',trade==='Smithing'?'forge':trade==='Alchemy'?'drink':'loot')
 if(remaining>1)craft(p,{id,npc:npc.id,count:remaining-1},realm)
}
export function hospitality(p,realm,dt){
 if(p.combat||p.dx||p.dz||!p.hp||p.buffs.rested||indoors(p.x,p.z)?.use!=='tavern'){
  p.restTime=0;return
 }
 p.restTime=(p.restTime||0)+dt
 if(p.restTime>=8){
  grant(realm,p,'rested',900)
  p.tell('Well rested • 25% more experience from enemies for 15 minutes.','level')
  p.restTime=0
 }
}
