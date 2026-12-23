import {dist,npcs,lineOfSight} from '../../shared/world.mjs'
import {items} from '../../shared/content.mjs'
import {buffs,CLASSES} from '../../shared/classes.mjs'
import {pathsByClass,pathFor,startingBar,birthright,knows,sound,starter,open,allowance,invested,barSlots,shapeRow} from '../../shared/spellbook.mjs'
import {clearCombat} from './buffs.mjs'
import {add,take} from './inventory.mjs'

// Empty slots and empty consumable stacks are distinct. A shortcut survives
// using the last tonic. Changing a key never creates or uses an item.
const index=i=>Number.isInteger(i)&&i>=0&&i<barSlots
const usable=item=>item&&(item.slot||item.heal||item.focus||item.mount||item.buff||item.tool)
function allowed(p,key,restore=false){
 if(key==='')return true
 if(typeof key!=='string'||key.length>64)return false
 // A key may wait for a lesson or a talent that is not there yet.
 if(/^s:\d{1,2}$/.test(key)){
  const id=Number(key.slice(2)),spell=pathFor(p).spells[id]
  return !!spell&&!spell.passive&&!spell.hidden&&(restore||knows(p,id))
 }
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
const known=p=>s=>knows(p,s.id)
const restoreBar=(p,stored)=>{
 const fallback=startingBar(pathFor(p),known(p))
 if(!Array.isArray(stored))return fallback
 return fallback.map((_,i)=>allowed(p,stored[i],true)?stored[i]:'')
}
export function normalize(p){
 const paths=pathsByClass[p.c]
 p.spec=Number.isInteger(p.spec)&&paths[p.spec]?p.spec:0
 const learned=Array.isArray(p.learned)?p.learned:[],most=Math.max(...paths.map(q=>q.lessons))
 p.learned=[...new Set([...birthright(p.c),...learned.filter(id=>Number.isInteger(id)&&id>=0&&id<most)])].sort((a,b)=>a-b)
 const path=pathFor(p)
 p.talents=allocate(path,p.talents,p.level)
 p.bar=restoreBar(p,p.bar)
 // Every path keeps its own talents and its own keys.
 const stored=p.builds&&typeof p.builds==='object'?p.builds:{}
 p.builds={}
 for(const other of paths){
  const old=stored[other.spec]
  if(other===path||!old)continue
  p.builds[other.spec]={talents:allocate(other,old.talents,p.level),bar:Array.isArray(old.bar)?old.bar.slice(0,barSlots):null}
 }
}

// Put a new ability where its path likes to have it. If somebody is sitting
// there already it takes the first empty key.
export function seat(p,id){
 const spell=pathFor(p).spells[id],key='s:'+id
 if(!spell||spell.passive||spell.hidden)return
 let placed=p.bar.includes(key)
 for(const [i,wish] of pathFor(p).bar.entries())if(wish===key&&!p.bar[i]){p.bar[i]=key;placed=true}
 if(placed)return
 const i=p.bar.findIndex((k,i)=>!k&&i<shapeRow)
 if(i>=0)p.bar[i]=key
}
// Lessons are bought one at a time. Retried packets and two clicks before
// the next replication frame must never purchase the same one twice.
export function learn(p,{npc,id}){
 const trainer=npcs.find(n=>n.id===npc&&n.trainer===p.c)
 if(!trainer)return p.fail('Find your own class trainer in Bellhaven.')
 if(dist(p,trainer)>4.8||!lineOfSight(p,trainer))return p.fail('Move closer to your trainer.')
 if(p.combat)return p.fail('Finish the fight before taking a lesson.')
 const path=pathFor(p),spell=Number.isInteger(id)&&id<path.lessons&&path.spells[id]
 if(!spell||p.learned.includes(id))return
 if(p.level<spell.level)return p.fail('Requires level '+spell.level+'.')
 if(p.coins<spell.price)return p.fail('Not enough copper.')
 p.coins-=spell.price
 p.learned.push(id);p.learned.sort((a,b)=>a-b)
 p.refresh();seat(p,id)
 p.tell(spell.name+'  •  '+(spell.passive?'Always on.':'You will find it on your bar and in your spellbook (P).'),'level')
}

// Skills and their recovery follow lesson IDs. A lingering spell cannot
// change its allegiance or pick up the new path's talents mid-flight.
function leave(r,p){
 r.pulses=r.pulses.filter(s=>s.p!==p)
 for(const a of r.mobs)if(a.hexes.length)a.hexes=a.hexes.filter(h=>h.p!==p)
 clearCombat(p)
 // Banners, coatings and arrowheads belong to a path.
 for(const id in p.buffs)if(buffs[id].keep&&buffs[id].group)delete p.buffs[id]
 for(const h of p.helpers)for(const a of r.mobs)a.threat.delete(h.id)
 p.helpers=[]
}
export function specialize(r,p,{id}){
 if(!Number.isInteger(id)||!pathsByClass[p.c][id]||p.spec===id)return
 if(p.combat||p.gcd||p.gather)return p.fail('Finish combat, casting or work before switching paths.')
 if(p.buffs.bleed||p.buffs.chill||p.buffs.silence)return p.fail('Wait for harmful effects to fade.')
 leave(r,p)
 const items=p.bar.map(key=>key.startsWith('i:')?key:'')
 p.builds[p.spec]={talents:p.talents,bar:p.bar}
 p.spec=id
 const build=p.builds[id]
 delete p.builds[id]
 p.talents=allocate(pathFor(p),build?.talents,p.level)
 p.bar=restoreBar(p,build?.bar)
 // Potions and tools keep their keys on a bar that is new.
 if(!build)for(const [i,key] of items.entries())if(key&&!p.bar[i])p.bar[i]=key
 p.cd=pathFor(p).spells.map((_,i)=>p.cd[i]||0);p.used=p.cd.map((left,i)=>left?p.used[i]||1:0)
 p.refresh();p.energy=Math.min(p.energy,p.maxMana)
 const {name,role}=pathFor(p)
 p.tell(name+'  •  '+role+(build?'  •  Talents and keys restored.':'  •  Choose your talents (N).'),'level')
}
// Some heroes lost their trade when the schools were rewritten. They may
// walk into another one, once, and take their level and their lessons along.
export function enroll(r,p,{npc,spec=0}){
 const trainer=npcs.find(n=>n.id===npc&&n.trainer!==undefined)
 if(!p.crossroads||!trainer||trainer.trainer===p.c)return
 if(dist(p,trainer)>4.8||!lineOfSight(p,trainer))return p.fail('Move closer to the trainer.')
 if(p.combat||p.gather)return p.fail('Finish what you are doing first.')
 const path=pathsByClass[trainer.trainer][spec]
 if(!path)return
 const old=p.gear.weapon
 if(old&&!add(p,old))return p.fail('Make room in your bags first.')
 if(old)delete p.gear.weapon
 leave(r,p)
 Object.assign(p,{c:trainer.trainer,spec,talents:[],builds:{},crossroads:false,learned:path.spells.filter(s=>s.talent===undefined&&s.level<=p.level).map(s=>s.id)})
 const weapon='starter'+p.c
 if(p.inventory[weapon])take(p,weapon)
 p.gear.weapon=weapon
 p.bar=null
 normalize(p)
 p.cd=pathFor(p).spells.map(()=>0);p.used=p.cd.map(()=>0)
 p.refresh();p.hp=p.maxHp;p.energy=p.maxMana
 r.fx('aura',p,p,{buff:'rested'})
 p.tell('You are a '+CLASSES[p.c].name+' now  •  '+path.name+'  •  Choose your talents (N).','level')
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
  const won=path.spells.filter(s=>s.talent!==undefined&&!p.talents[s.talent]&&ranks[s.talent])
  p.talents=ranks
  if(lost.length)p.bar=p.bar.map(key=>lost.some(s=>key==='s:'+s.id)?'':key)
  p.refresh()
  for(const s of won)seat(p,s.id)
  p.tell(text,'level')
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
 if(!rank&&!open(tree,p.talents,node))return p.fail('Spend more points above it first.')
 if(!(node.kind==='choice'&&rank)&&invested(tree,p.talents,node.side)>=allowance(p.level)[node.side])return p.fail('No points left in this tree.')
 const next=p.talents.with(id,pick)
 if(!sound(tree,next,p.level))return p.fail('Spend more points above it first.')
 settle(next,(node.kind==='choice'?node.options[pick-1].name:node.name)+(node.max>1?'  •  '+pick+' / '+node.max:'')+(node.kind==='active'?'  •  It is on your bar.':''))
}
