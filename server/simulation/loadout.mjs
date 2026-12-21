import {items} from '../../shared/content.mjs'
import {spellbooks,talentTrees,startingBar} from '../../shared/spellbook.mjs'

// Empty slots and empty consumable stacks are distinct. A shortcut survives
// using the last tonic. Changing a key never creates or uses an item.
const index=i=>Number.isInteger(i)&&i>=0&&i<9
const usable=item=>item&&(item.slot||item.heal||item.focus||item.mount||item.buff)
function allowed(p,key,restore=false){
 if(key==='')return true
 if(typeof key!=='string'||key.length>64)return false
 if(/^s:[0-9]$/.test(key))return !!spellbooks[p.c][Number(key.slice(2))]
 if(!key.startsWith('i:'))return false
 const id=key.slice(2)
 return Object.hasOwn(items,id)&&!!usable(items[id])&&(restore||p.inventory[id]>0)
}
export function normalize(p){
 const bar=startingBar(),stored=Array.isArray(p.bar)?p.bar:[]
 p.bar=bar.map((fallback,i)=>allowed(p,stored[i],true)?stored[i]:fallback)
 const ranks=Array.isArray(p.talents)?p.talents:[]
 let budget=p.level-1
 p.talents=[]
 for(const [id,node] of talentTrees[p.c].entries()){
  const enabled=node.parent===null||p.talents[node.parent]>=node.required
  const rank=enabled&&Number.isInteger(ranks[id])?Math.min(node.max,budget,Math.max(0,ranks[id])):0
  p.talents.push(rank)
  budget-=rank
 }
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
export function train(p,{t,id}){
 if(p.combat)return p.fail('Leave combat before changing talents.')
 if(t==='respec'){
  if(!p.talents.some(Boolean))return
  p.talents.fill(0);p.refresh();p.tell('Talent points refunded.','level')
  return
 }
 const node=index(id)&&talentTrees[p.c][id]
 if(!node||p.talents.reduce((a,b)=>a+b,0)>=p.level-1||p.talents[id]>=node.max)return p.fail('No points available.')
 if(node.parent!==null&&p.talents[node.parent]<node.required)return p.fail('Learn the previous talent first.')
 p.talents[id]++;p.refresh()
 p.tell(node.name+'  •  '+p.talents[id]+' / '+node.max,'level')
}
