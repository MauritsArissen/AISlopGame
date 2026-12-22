import {npcs,landmarks,dist} from '../../shared/world.mjs'
import {quests,available,ready,gift,items} from '../../shared/content.mjs'
import {xp} from './character.mjs'
import {add} from './inventory.mjs'

export function needsFind(p,id){
 return Object.entries(p.active).some(([key,prog])=>quests[key].objectives.some(
  ([action,target,n],j)=>action==='collect'&&target===id&&prog[j]<n))
}
function removeStaleFinds(p){
 for(const parcel of Object.values(p.loot))if(parcel.finds.length)parcel.finds=parcel.finds.filter(id=>needsFind(p,id))
}

export function advance(p,what,id){
 for(const [key,prog] of Object.entries(p.active)){
  const q=quests[key]
  let before=ready(p,q)
  q.objectives.forEach(([action,target,n],j)=>{
   if(what===action&&id===target)prog[j]=Math.min(n,prog[j]+1)
  })
  if(!before&&ready(p,q))p.tell(q.title+' • Ready to turn in','quest')
 }
 if(what==='collect')removeStaleFinds(p)
}

export function questCommand(p,{t,id,npc:who}){
 const npc=npcs.find(n=>n.id===who)
 const close=(p,n)=>n&&dist(p,n)<4.8
 if(t==='talk'){
  if(close(p,npc))advance(p,'talk',npc.id)
  return
 }
 if(t==='visit'){
  if(!close(p,landmarks.find(v=>v.id===id)))return p.fail('Move closer.')
  advance(p,t,id);p.tell('You inspect the '+landmarks.find(v=>v.id===id).name+'.','quest')
  return
 }
 if(t==='abandon'){
  if(typeof id==='string'&&Object.hasOwn(p.active,id)){
   delete p.active[id];removeStaleFinds(p)
  }
  return
 }
 if(t==='accept'||t==='turnin'){
  const q=typeof id==='string'&&Object.hasOwn(quests,id)&&quests[id]
  if(!q||!close(p,npc)||npc.id!==(t==='accept'?q.from:q.to))return p.fail('Speak to the quest giver.')
  if(t==='accept'){
   if(!available(p,q))return
   p.active[id]=q.objectives.map(()=>0)
   p.tell('Accepted • '+q.title,'quest','accepted')
  }else if(ready(p,q)){
   delete p.active[id];p.done.push(id);p.coins+=q.coin
   xp(p,q.xp)
   const prize=gift(q,p.c)
   add(p,prize,1,true)
   p.tell(q.title+' • +'+q.xp+' XP • +'+q.coin+' copper • '+items[prize].name,'quest')
  }
  return
 }
}
