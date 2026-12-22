import {dist,npcs,lineOfSight} from '../../shared/world.mjs'
import {items} from '../../shared/content.mjs'
import {pathsByClass,pathFor,startingBar} from '../../shared/spellbook.mjs'
import {knownRank} from '../../shared/ranks.mjs'
import {clearCombat} from './buffs.mjs'

// Empty slots and empty consumable stacks are distinct. A shortcut survives
// using the last tonic. Changing a key never creates or uses an item.
const index=i=>Number.isInteger(i)&&i>=0&&i<9
const usable=item=>item&&(item.slot||item.heal||item.focus||item.mount||item.buff||item.tool)
function allowed(p,key,restore=false){
 if(key==='')return true
 if(typeof key!=='string'||key.length>64)return false
 if(/^s:[0-9]$/.test(key))return p.learned.includes(Number(key.slice(2)))
 if(!key.startsWith('i:'))return false
 const id=key.slice(2)
 return Object.hasOwn(items,id)&&!!usable(items[id])&&(restore||p.inventory[id]>0)
}
function allocate(tree,ranks,budget){
 const spent=[]
 for(const [id,node] of tree.entries()){
  const enabled=node.parent===null||spent[node.parent]>=node.required
  const allowed=Array.isArray(ranks)&&Number.isInteger(ranks[id])&&enabled
  const rank=allowed?Math.min(node.max,budget,Math.max(0,ranks[id])):0
  spent.push(rank)
  budget-=rank
 }
 return spent
}
export function normalize(p){
 p.spec=p.spec===1?1:0
 const {tree,spells}=pathFor(p)
 const known=Array.isArray(p.learned)?p.learned:[]
 p.learned=spells.filter(a=>a.id<2||a.level<=p.level&&known.includes(a.id)).map(a=>a.id)
 const ranks=Array.isArray(p.ranks)?p.ranks:[]
 p.ranks=spells.map(({id,ranks:steps})=>{
  if(!p.learned.includes(id))return 0
  const limit=steps.filter(s=>s.level<=p.level).length
  return Number.isInteger(ranks[id])?Math.max(1,Math.min(limit,ranks[id])):1
 })
 const bar=startingBar(),stored=Array.isArray(p.bar)?p.bar:[]
 p.bar=bar.map((fallback,i)=>allowed(p,stored[i],true)?stored[i]:fallback)
 p.talents=allocate(tree,p.talents,p.level-1)
 p.reserveTalents=allocate(pathsByClass[p.c][1-p.spec].tree,p.reserveTalents,p.level-1)
}

// Request an exact rank. Retried packets and two clicks before the next
// replication frame must never purchase two lessons.
export function learn(p,{npc,id,rank=1}){
 const trainer=npcs.find(n=>n.id===npc&&n.trainer===p.c)
 if(!trainer)return p.fail('Find your own class trainer in Bellhaven.')
 if(dist(p,trainer)>4.8||!lineOfSight(p,trainer))return p.fail('Move closer to your trainer.')
 if(p.combat)return p.fail('Finish the fight before taking a lesson.')
 const spell=Number.isInteger(id)&&pathFor(p).spells[id]
 if(!spell||rank!==knownRank(p,id)+1)return
 const step=spell.ranks[rank-1]
 if(!step)return
 if(p.level<step.level)return p.fail('Requires level '+step.level+'.')
 if(p.coins<step.price)return p.fail('Not enough copper.')
 p.coins-=step.price
 if(rank===1){
  p.learned.push(id);p.learned.sort((a,b)=>a-b)
 }
 p.ranks[id]=rank
 p.tell(spell.name+' '+step.label+'  •  '+(rank===1?'Drag it from your spellbook (K) to the bar.':step.benefit),'level')
}

export function specialize(r,p,{id}){
 if((id!==0&&id!==1)||p.spec===id)return
 if(p.combat||p.gcd||p.gather)return p.fail('Finish combat, casting or work before switching paths.')
 if(p.buffs.bleed||p.buffs.chill||p.buffs.silence)return p.fail('Wait for harmful effects to fade.')
 // Skills and their recovery follow lesson IDs. A lingering spell cannot
 // change its allegiance or pick up the new path's talents mid-flight.
 r.pulses=r.pulses.filter(s=>s.p!==p)
 for(const a of r.mobs)a.marks.delete(p.id)
 clearCombat(p)
 p.pet=null
 p.spec=id
 const previous=p.talents
 p.talents=p.reserveTalents
 p.reserveTalents=previous
 p.refresh()
 const {name,role}=pathFor(p)
 p.tell(name+'  •  '+role+'  •  Talent build restored.','level')
}
export function bind(p,{slot,action,from}){
 if(!index(slot))return
 if(from!==undefined){
  if(!index(from))return
  const tmp=p.bar[slot]
  p.bar[slot]=p.bar[from]
  p.bar[from]=tmp
 }else if(allowed(p,action))p.bar[slot]=action
}
export function train(p,{t,id,spec=p.spec}){
 if(spec!==p.spec)return
 if(p.combat)return p.fail('Leave combat before changing talents.')
 if(t==='respec'){
  if(!p.talents.some(Boolean))return
  p.talents.fill(0);p.refresh();p.tell('Talent points refunded.','level')
  return
 }
 const node=index(id)&&pathFor(p).tree[id]
 if(!node||p.talents.reduce((a,b)=>a+b,0)>=p.level-1||p.talents[id]>=node.max)return p.fail('No points available.')
 if(node.parent!==null&&p.talents[node.parent]<node.required)return p.fail('Learn the previous talent first.')
 p.talents[id]++;p.refresh()
 p.tell(node.name+'  •  '+p.talents[id]+' / '+node.max,'level')
}
