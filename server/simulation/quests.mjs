import {npcs,landmarks,dist,lineOfSight,height} from '../../shared/world.mjs'
import {quests,available,ready,gift,items,canSearch,searches} from '../../shared/content.mjs'
import {aboard} from '../../shared/world/bellhaven/quay.mjs'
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
 const close=(p,n)=>n&&dist(p,n)<4.8&&lineOfSight(p,n)
 if(t==='talk'){
  if(close(p,npc)){
   advance(p,'talk',npc.id)
   if(npc.trainer===p.c)advance(p,'teacher','class')
  }
  return
 }
 if(t==='visit'){
  const site=landmarks.find(v=>v.id===id)
  if(site?.overlook&&Math.abs(height(p.x,p.z)-height(site.x,site.z))>.9)return p.fail('Take the stairs to the lookout.')
  if(!close(p,site))return p.fail('Move closer and keep the site in sight.')
  if(id==='passage'&&!aboard(p.x,p.z))return p.fail('Step over the gangplank and read the ticket beside the mast.')
  advance(p,t,id)
  let found=false
  for(const [key,prog] of Object.entries(p.active)){
   const q=quests[key]
   for(const [i,[action,item,count]] of q.objectives.entries()){
    if(action!=='search'||prog[i]>=count||searches[item].site!==id)continue
    found=true
    if(!canSearch(prog,q,item)){
     p.tell('First recover '+items[searches[item].requires].name+'.','quest')
     continue
    }
    advance(p,action,item)
    p.tell('Found '+items[item].name+' at '+site.name+'.','quest','loot')
   }
  }
  if(!found)p.tell(site.clue||'You inspect '+site.name+'.','quest')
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
