import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from './fixture.mjs'
import {items,quests,questDrops,trades,recipes,available,ready,objective,gift,destinations} from '../shared/content.mjs'
import {levelCap} from '../shared/classes.mjs'
import {dist,solid,npcs,nodes,spawns,landmarks,start,limit,beasts} from '../shared/world.mjs'

test('all quest chains resolve, vendors and crafting stations carry valid data',()=>{
 for(const q of Object.values(quests)){
  assert(Number.isInteger(q.suggested)&&q.suggested>=1&&q.suggested<=levelCap)
  const seen=new Set()
  let prev=q
  while(prev.pre){
   assert(!seen.has(prev.id));seen.add(prev.id)
   prev=quests[prev.pre];assert(prev)
  }
  assert(npcs.some(n=>n.id===q.from)&&npcs.some(n=>n.id===q.to))
  for(let i=0;i<4;i++)assert(items[gift(q,i)])
  for(const entry of q.objectives){
   const [action,key,count]=entry
   assert(objective(entry));assert(Number.isInteger(count)&&count>0)
   if(action==='kill'||action==='collect')assert(q.suggested>=beasts[action==='kill'?key:questDrops[key]][2])
   if(action==='collect')assert(items[key].quest&&spawns.some(o=>o.type===questDrops[key]))
   if(action==='kill')assert(spawns.some(o=>o.type===key))
   if(action==='gather')assert(nodes.some(o=>o.kind===key))
   if(action==='craft')assert(recipes[key])
  }
 }
 for(const v of Object.values(recipes)){
  assert(npcs.some(n=>n.station===v[0]))
  for(const id of Object.keys(v[2]))assert(items[id])
 }
 for(const n of npcs)for(const id of n.shop||[])assert(items[id])
})

test('ground routes reach every quest giver, spawn, gathering point and landmark',()=>{
 const width=limit*2+1,done=new Uint8Array(width*width)
 const offset=(x,z)=>x+limit+(z+limit)*width
 const pending=[start]
 done[offset(start.x,start.z)]=1
 for(let i=0;i<pending.length;i++){
  const p=pending[i]
  for(const [x,z] of [[p.x-1,p.z],[p.x+1,p.z],[p.x,p.z-1],[p.x,p.z+1]]){
   const k=offset(x,z)
   if(Math.max(Math.abs(x),Math.abs(z))>limit||done[k]||solid(x,z))continue
   done[k]=1;pending.push({x,z})
  }
 }
 for(const o of [...npcs,...landmarks,...nodes,...spawns]){
  assert(!solid(o.x,o.z),JSON.stringify(o))
  const x=Math.round(o.x),z=Math.round(o.z)
  assert([0,1,-1].some(dx=>[0,1,-1].some(dz=>done[offset(x+dx,z+dz)]===1)),JSON.stringify(o))
 }
})

test('concurrent gathering awards a node once, cancels on movement and replenishes',()=>{
 const {add,place,send,realm,tick}=fixture(),p=add(),q=add('Torren')
 const index=nodes.findIndex(v=>v.kind==='bud')
 send(p,'gather',{index});assert(!p.gather)
 place(p,nodes[index]);place(q,p)
 send(p,'gather',{index});send(p,'move',{x:1,z:0,angle:0,seq:1})
 assert(!p.gather)
 tick(.5);place(p,q)
 send(p,'gather',{index});send(q,'gather',{index});tick(2)
 assert.equal(p.inventory.bud,1);assert(!q.inventory.bud)
 assert(realm.depleted.has(index));assert.equal(p.skills.Herbalism,2)
 tick(28);assert(!realm.depleted.has(index))
 q.skills.Herbalism=5;send(q,'gather',{index});tick(2)
 assert.equal(q.inventory.bud,2)
})

test('all professions progress and legendary crafting gates rank, materials and station',()=>{
 const {add,place,send,tick}=fixture(),p=add()
 for(const kind of Object.keys(trades)){
  const index=nodes.findIndex(n=>n.kind===kind)
  place(p,nodes[index]);send(p,'gather',{index});tick(3)
  assert.equal(p.inventory[kind],1)
 }
 p.inventory.ore=8;p.inventory.bud=3;p.inventory.shard=4;p.inventory.core=1
 const make=(npc,id)=>{place(p,npc);send(p,'craft',{npc,id})}
 make('ama','potion');make('pim','feast')
 assert.equal(p.skills.Alchemy,2);assert.equal(p.skills.Cooking,2)
 make('ama','ingot');assert.equal(p.inventory.ore,8)
 for(let i=0;i<3;i++)make('tor','ingot')
 make('tor','voice');assert.equal(p.inventory.core,1);assert.equal(p.skills.Smithing,4)
 make('tor','ingot');make('tor','voice')
 assert.equal(p.inventory.ingot,1);assert.equal(p.inventory.voice,1);assert(!p.inventory.core)
 make('tor','voice');assert.equal(p.inventory.voice,1)
})

test('only server actions near the correct NPC progress a quest, overflow is banked',()=>{
 const {place,send,add}=fixture(),p=add()
 send(p,'accept',{id:'toll',npc:'orrin'});assert(!p.active.toll)
 place(p,'ida');send(p,'accept',{id:'wood',npc:'ida'});assert(!p.active.wood)
 place(p,'orrin');send(p,'accept',{id:'toll',npc:'orrin'})
 send(p,'talk',{npc:'ida'});assert(!ready(p,quests.toll))
 send(p,'abandon',{id:'toll'});assert(!p.active.toll)
 send(p,'accept',{id:'toll',npc:'orrin'})
 place(p,'ida')
 send(p,'turnin',{id:'toll',npc:'ida'});assert(!p.done.length)
 send(p,'talk',{npc:'ida'});assert(ready(p,quests.toll))
 p.inventory=Object.fromEntries(Object.keys(items).filter(id=>id!=='grips').slice(0,16).map(id=>[id,1]))
 for(let i=0;i<2;i++)send(p,'turnin',{id:'toll',npc:'ida'})
 assert.deepEqual(p.done,['toll']);assert.equal(p.bank.grips,1);assert.equal(p.xp,65)
 assert(available(p,quests.wood))
})

test('a map goal prefers a living local target, then a distant camp',()=>{
 const {add}=fixture(),p=add()
 p.active.wood=[0,1]
 const index=spawns.findIndex(v=>v.type==='wolf')
 Object.assign(p,{x:spawns[index].x,z:spawns[index].z})
 const dead={...spawns[index],id:'e'+index,hp:0}
 const live={type:'wolf',id:'e1',hp:50,x:p.x+2,z:p.z}
 assert.equal(destinations(p,quests.wood,[dead,live],[])[0],live)
 assert(dist(p,destinations(p,quests.wood,[dead],[])[0])>0)
})

test('entire story and all side chains through real command handlers',()=>{
 const {add,send,place,mob,realm,tick}=fixture(),p=add()
 for(const q of Object.values(quests)){
  place(p,q.from)
  send(p,'accept',{id:q.id,npc:q.from})
  assert(p.active[q.id],q.title)
  for(const [action,key,count] of q.objectives)for(let i=0;i<count;i++){
   if(action==='visit'){place(p,landmarks.find(v=>v.id===key));send(p,'visit',{id:key})}
   if(action==='talk'){place(p,key);send(p,'talk',{npc:key})}
   if(action==='kill'||action==='collect'){
    // Fixtures accelerate combat and travel. Credit, loot, objectives and
    // quest dependencies all use the same commands as a connected player.
    const enemy=mob(questDrops[key]||key,p.x,p.z+1);enemy.hp=1
    send(p,'cast',{slot:0,target:enemy.id});tick(1.4)
    assert.equal(enemy.hp,0);send(p,'loot',{id:enemy.id,serial:enemy.death});realm.mobs=[]
   }
   if(action==='gather'){
    tick(6.1)
    const index=nodes.findIndex((v,j)=>v.kind===key&&!realm.depleted.has(j))
    place(p,nodes[index]);send(p,'gather',{index});tick(3)
   }
   if(action==='craft'){
    const [trade,rank,cost]=recipes[key]
    p.skills[trade]=Math.max(p.skills[trade],rank)
    for(const [id,n] of Object.entries(cost))p.inventory[id]=n
    const station=npcs.find(n=>n.station===trade)
    place(p,station);send(p,'craft',{npc:station.id,id:key})
   }
  }
  assert(ready(p,q),q.title)
  place(p,q.to);send(p,'turnin',{id:q.id,npc:q.to})
  assert(p.done.includes(q.id));assert(!available(p,q))
  p.inventory={};tick(6.1)
 }
 assert.equal(p.done.length,Object.keys(quests).length)
})

