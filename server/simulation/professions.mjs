import {dist,nodes,npcs} from '../../shared/world.mjs'
import {items,recipes,trades} from '../../shared/content.mjs'
import {xp} from './character.mjs'
import {advance} from './quests.mjs'
import {add,canAdd,exchange} from './inventory.mjs'

const close=(p,n)=>n&&dist(p,n)<4.8
export function gather(p,m,realm){
 const node=nodes[m.index]
 if(!Number.isInteger(m.index)||!close(p,node))return p.fail('Move closer to the resource.')
 if(realm.depleted.has(m.index))return p.fail('Already gathered.')
 if(!canAdd(p,node.kind))return p.fail('Your bags are full.')
 if(p.combat)return p.fail('Leave combat first.')
 if(p.gather)return
 p.mounted=false
 let trade=trades[node.kind],duration=Math.max(.65,(trade==='Fishing'?2.7:1.75)-.05*p.skills[trade])
 if(trade==='Fishing'&&p.gear.charm==='tackle')duration*=.65
 if(dist(p,node)>.13)p.angle=Math.atan2(node.x-p.x,node.z-p.z)
 p.gather={index:m.index,duration,left:duration,start:realm.time,trade}
}
export function finishGather(p,realm){
 const {index,trade}=p.gather,node=nodes[index]
 p.gather=null
 if(!close(p,node)||realm.depleted.has(index))return p.fail('Gathering interrupted.')
 let n=p.skills[trade]>=5?2:1
 if(p.buffs.brine&&p.skills[trade]%2===0)n++
 if(!add(p,node.kind,n))return p.fail('Your bags are full.')
 realm.depleted.set(index,28)
 if(trade==='Mining'&&p.skills[trade]%3===0&&add(p,'amber',1,true))p.tell('+1 Sun Amber • seam bonus','loot','loot')
 p.skills[trade]++
 for(let i=0;i<n;i++)advance(p,'gather',node.kind)
 p.tell('+'+n+' '+items[node.kind].name+' • '+trade+' '+p.skills[trade],'loot',trade==='Fishing'?'water':'loot')
 xp(p,8)
}

export function craft(p,{id,npc:who}){
 const npc=npcs.find(n=>n.id===who)
 if(!close(p,npc))return p.fail('Return to the crafting station.')
 if(typeof id!=='string'||!Object.hasOwn(recipes,id))return
 const item=items[id]
  let [trade,rank,cost,n]=recipes[id]
  if(trade!==npc.station||p.skills[trade]<rank)return p.fail('Check the station and required rank.')
  if(!Object.entries(cost).every(([i,q])=>p.inventory[i]>=q))return p.fail('Missing ingredients.')
  const result=exchange(p.inventory,cost,{[id]:n},p.capacity)
  if(!result)return p.fail('Your bags are full.')
  p.inventory=result;p.skills[trade]++;xp(p,12);advance(p,'craft',id)
  return p.tell('Made '+n+' × '+item.name+' • '+trade+' '+p.skills[trade],'loot',trade==='Smithing'?'forge':trade==='Alchemy'?'drink':'loot')
 }
