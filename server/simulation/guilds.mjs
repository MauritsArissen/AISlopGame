import {guilds,guildFor,barding} from '../../shared/catalog/guilds.mjs'
import {npcs,dist,lineOfSight} from '../../shared/world.mjs'
import {items} from '../../shared/content.mjs'
import {xp} from './character.mjs'
import {add,take} from './inventory.mjs'

const seals=p=>guilds.reduce((sum,g)=>sum+Number(p.deliveries[g.product]>0),0)
const friendKnown=(p,id)=>guilds.some(g=>g.friend===id&&p.deliveries[g.product]>0)
const liveryKnown=(p,id)=>barding.some(b=>b.id===id&&b.seals<=seals(p))

// A collection is derived from completed orders. Copy only known keys
// when loading older saves, never infer ownership from a worn appearance.
export function restoreGuilds(p){
 const tools={},workMarks={},deliveries={}
 for(const {trade,tool,product} of guilds){
  if(p.tools?.[trade]===tool){
   tools[trade]=tool
   if([1,2].includes(p.workMarks?.[trade]))workMarks[trade]=p.workMarks[trade]
  }
  if(Number.isSafeInteger(p.deliveries?.[product])&&p.deliveries[product]>0)deliveries[product]=p.deliveries[product]
 }
 Object.assign(p,{tools,workMarks,deliveries})
 if(!friendKnown(p,p.companion))p.companion=''
 if(!liveryKnown(p,p.barding))p.barding=''
}

export function keepTool(p,id){
 const {tool:trade,name}=items[id]
 if(p.combat||p.gather)return p.fail('Finish what you’re doing first.')
 if(p.tools[trade])return p.fail('This tool is already in your kit.')
 if(!take(p,id))return
 p.tools[trade]=id
 p.tell(name+' added to your '+trade+' kit • See Orders (U).','level','loot')
}

// This hook runs only after a successful exchange. A perfect result
// leaves any regular progress intact. Cancelled or lost races pay nothing.
export function findMaterial(p,{trade,perfect,tool}){
 const g=guildFor[trade]
 if(!g||tool!==g.tool||p.tools[trade]!==tool)return
 if(!perfect){
  p.workMarks[trade]=(p.workMarks[trade]||0)+1
  if(p.workMarks[trade]<3)return
  delete p.workMarks[trade]
 }
 add(p,g.find)
 p.tell('+1 '+items[g.find].name+' via '+items[g.tool].name+' • Orders (U)','loot','loot')
}

export function guildCommand(p,{t,id,npc}){
 if(typeof id!=='string')return
 if(p.combat||p.gather)return p.fail('Finish what you’re doing first.')
 if(t==='companion'||t==='barding'){
  const allowed=t==='companion'?friendKnown:liveryKnown
  if(id&&!allowed(p,id))return p.fail('Earn more guild seals to unlock this reward.')
  p[t]=id
  return
 }
 const g=guilds.find(a=>a.product===id&&a.npc===npc)
 const to=g&&npcs.find(n=>n.id===npc&&n.guild===id)
 if(!to||dist(p,to)>=4.8||!lineOfSight(p,to))return p.fail('Bring the order to its buyer.')
 if(!take(p,id))return p.fail('Bring the finished order in your bag.')
 const first=!p.deliveries[id]
 p.deliveries[id]=(p.deliveries[id]||0)+1
 p.coins+=g.fee
 xp(p,first?65:12)
 p.tell(to.name+' received '+items[id].name+' • +'+g.fee+' copper.','loot','coin')
 if(!first)return
 const reward=barding.find(b=>b.seals===seals(p))
 p.tell(items[g.friend].name+' joined your collection! Open Orders (U) to summon.','level','loot')
 if(reward)p.tell(items[reward.id].name+' unlocked • Riding collection (U).','level')
}
