import {dist,npcs,lineOfSight} from '../../shared/world.mjs'
import {items} from '../../shared/content.mjs'
import {pathsByClass,pathFor,startingBar,knownRank,sound,starter,open,allowance,invested,lessons,barSlots} from '../../shared/spellbook.mjs'
import {clearCombat} from './buffs.mjs'

// Empty slots and empty consumable stacks are distinct. A shortcut survives
// using the last tonic. Changing a key never creates or uses an item.
const index=i=>Number.isInteger(i)&&i>=0&&i<barSlots
const usable=item=>item&&(item.slot||item.heal||item.focus||item.mount||item.buff||item.tool)
function allowed(p,key,restore=false){
 if(key==='')return true
 if(typeof key!=='string'||key.length>64)return false
 // A key may wait for a talent that belongs to the other specialization.
 if(/^s:([0-9]|1[0-2])$/.test(key))return restore||knownRank(p,Number(key.slice(2)))>0
 if(!key.startsWith('i:'))return false
 const id=key.slice(2)
 return Object.hasOwn(items,id)&&!!usable(items[id])&&(restore||p.inventory[id]>0)
}
// Keep every point that still stands on something. A rule change can remove
// a node from under its neighbours, never the points themselves.
function allocate(path,ranks,level){
 const kept=path.tree.map(()=>0)
 if(!Array.isArray(ranks))return kept
 for(let more=true;more;){
  more=false
  for(const {id} of path.tree){
   const want=Number.isInteger(ranks[id])?ranks[id]:0
   for(let rank=want;rank>kept[id];rank--){
    const next=kept.with(id,rank)
    if(sound(path.tree,next,level)){kept[id]=rank;more=true;break}
   }
  }
 }
 return kept
}
export function normalize(p){
 p.spec=p.spec===1?1:0
 const path=pathFor(p),book=path.spells.slice(0,lessons)
 const known=Array.isArray(p.learned)?p.learned:[]
 p.learned=book.filter(a=>a.id<2||a.level<=p.level&&known.includes(a.id)).map(a=>a.id)
 const ranks=Array.isArray(p.ranks)?p.ranks:[]
 p.ranks=book.map(({id,ranks:steps})=>{
  if(!p.learned.includes(id))return 0
  const limit=steps.filter(s=>s.level<=p.level).length
  return Number.isInteger(ranks[id])?Math.max(1,Math.min(limit,ranks[id])):1
 })
 p.talents=allocate(path,p.talents,p.level)
 p.reserveTalents=allocate(pathsByClass[p.c][1-p.spec],p.reserveTalents,p.level)
 const bar=startingBar(),stored=Array.isArray(p.bar)?p.bar:[]
 p.bar=bar.map((fallback,i)=>allowed(p,stored[i],true)?stored[i]:fallback)
}

// Request an exact rank. Retried packets and two clicks before the next
// replication frame must never purchase two lessons.
export function learn(p,{npc,id,rank=1}){
 const trainer=npcs.find(n=>n.id===npc&&n.trainer===p.c)
 if(!trainer)return p.fail('Find your own class trainer in Bellhaven.')
 if(dist(p,trainer)>4.8||!lineOfSight(p,trainer))return p.fail('Move closer to your trainer.')
 if(p.combat)return p.fail('Finish the fight before taking a lesson.')
 const spell=Number.isInteger(id)&&id<lessons&&pathFor(p).spells[id]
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
 p.refresh()
 p.tell(spell.name+' '+step.label+'  •  '+(rank===1?'Drag it from your spellbook (K) to the bar.':step.benefit),'level')
}

export function specialize(r,p,{id}){
 if((id!==0&&id!==1)||p.spec===id)return
 if(p.combat||p.gcd||p.gather)return p.fail('Finish combat, casting or work before switching paths.')
 if(p.buffs.bleed||p.buffs.chill||p.buffs.silence)return p.fail('Wait for harmful effects to fade.')
 // Skills and their recovery follow lesson IDs. A lingering spell cannot
 // change its allegiance or pick up the new path's talents mid-flight.
 r.pulses=r.pulses.filter(s=>s.p!==p)
 for(const a of r.mobs)if(a.hexes.length)a.hexes=a.hexes.filter(h=>h.p!==p)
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
// Points move freely outside combat. The realm checks the finished tree, so
// no order of clicks can hold a branch without its roots.
export function train(p,{t,id,option,spec=p.spec}){
 if(spec!==p.spec)return
 if(p.combat)return p.fail('Leave combat before changing talents.')
 const path=pathFor(p),{tree}=path
 const settle=(ranks,text)=>{
  const lost=path.spells.filter(s=>s.talent!==undefined&&p.talents[s.talent]&&!ranks[s.talent])
  p.talents=ranks
  if(lost.length)p.bar=p.bar.map(key=>lost.some(s=>key==='s:'+s.id)?'':key)
  p.refresh();p.tell(text,'level')
 }
 if(t==='respec'){
  if(p.talents.some(Boolean))settle(tree.map(()=>0),'Talent points refunded.')
  return
 }
 if(t==='starter')return settle(starter(path,p.level),'Suggested '+path.name+' talents chosen.')
 const node=Number.isInteger(id)&&tree[id]
 if(!node)return
 const rank=p.talents[id]
 if(t==='untalent'){
  if(!rank)return
  const next=p.talents.with(id,node.kind==='choice'?0:rank-1)
  if(!sound(tree,next,p.level))return p.fail('Other talents grow from this one. Take those back first.')
  return settle(next,node.name+' refunded.')
 }
 const pick=node.kind==='choice'?(option===2?2:1):rank+1
 if(node.kind==='choice'?rank===pick:rank>=node.max)return
 if(!rank&&!open(tree,p.talents,node))return p.fail(node.from.length?'Finish a talent above it first.':'This talent is still closed.')
 if(!(node.kind==='choice'&&rank)&&invested(tree,p.talents,node.side)>=allowance(p.level)[node.side])return p.fail('No points left in this tree.')
 const next=p.talents.with(id,pick)
 if(!sound(tree,next,p.level))return p.fail('Spend more points above it first.')
 settle(next,(node.kind==='choice'?node.options[pick-1].name:node.name)+(node.max>1?'  •  '+pick+' / '+node.max:'')+(node.kind==='active'?'  •  Drag it from your spellbook (K) to the bar.':''))
 if(node.kind==='active'){
  const slot=p.bar.indexOf('')
  if(slot>=0&&!p.bar.includes('s:'+node.spell))p.bar[slot]='s:'+node.spell
 }
}
