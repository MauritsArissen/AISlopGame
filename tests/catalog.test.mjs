import {CLASSES} from '../shared/classes.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {items,quests,questDrops,recipes,gift,guaranteedDrops,guaranteedPrize,chanceDrops,bonusPrize,searches} from '../shared/content.mjs'
import {guilds,barding} from '../shared/catalog/guilds.mjs'
import {junkDrops} from '../shared/catalog/castoffs.mjs'
import {npcs,nodes,spawns,couriers,landmarks,beasts,bosses} from '../shared/world.mjs'
import {setBonus,wear,fieldOutfits} from '../shared/catalog/vestments.mjs'
import {armory,fieldArm} from '../shared/catalog/armory.mjs'
import {buffs,levelCap} from '../shared/classes.mjs'
import {fixture} from './fixture.mjs'
import {residents} from '../shared/world/tollgrave.mjs'
import {relics} from '../shared/catalog/tollgrave.mjs'

test('all items can be acquired through the deployed world, every ingredient has a recipe',()=>{
 const all=Object.values(quests)
 const sources=new Set(['trousers','homespun','shoes','starter0','starter1','starter2','starter3','starter4','amber'])
 for(const source of [...npcs,...couriers])for(const id of source.shop??[])sources.add(id)
 for(const m of spawns)for(const id of [...guaranteedDrops[m.type],...chanceDrops[m.type]])sources.add(id)
 for(const {type} of residents)for(const id of [...relics[type],'gravemoney'])sources.add(id)
 for(const n of nodes)sources.add(n.kind)
 for(const q of all){
  for(let c=0;c<CLASSES.length;c++)sources.add(gift(q,c))
  for(const [type,id] of q.objectives)if(type==='collect'&&[...spawns,...residents].some(a=>a.type===questDrops[id])||type==='search'&&landmarks.some(n=>n.id===searches[id].site))sources.add(id)
 }
 let changed=true
 while(changed){
  changed=false
  for(const g of guilds){
   if(sources.has(g.tool)&&!sources.has(g.find)){
    assert(nodes.some(n=>n.trade===g.trade)||npcs.some(n=>n.station===g.trade))
    sources.add(g.find);changed=true
   }
   if(sources.has(g.product)&&npcs.some(n=>n.id===g.npc&&n.guild===g.product))sources.add(g.friend)
  }
  for(const b of barding)if(guilds.filter(g=>sources.has(g.friend)).length>=b.seals)sources.add(b.id)
  for(const [id,[job,,cost]] of Object.entries(recipes))if(!sources.has(id)&&npcs.some(n=>n.station===job)&&Object.keys(cost).every(i=>sources.has(i))){
   changed=true;sources.add(id)
  }
 }
 assert.equal(new Set(Object.values(items).map(it=>it.name)).size,Object.keys(items).length)
 assert.equal(new Set(all.map(q=>q.title)).size,all.length)
 for(const id of sources)assert(Object.hasOwn(items,id),'unknown '+id)
 const inputs=new Set(Object.values(recipes).flatMap(([,,cost])=>Object.keys(cost)))
 for(const [id,it] of Object.entries(items)){
  assert(sources.has(id),'unobtainable '+id)
  if(it.material)assert(inputs.has(id),'unused '+id)
  if(it.slot)assert((it.level||1)<=levelCap)
  if(it.buff)assert(Object.hasOwn(buffs,it.buff))
  if(it.quest){
   assert(!it.price&&!it.junk&&!it.slot)
   const stages=all.filter(q=>q.objectives.some(([action,key])=>['collect','search'].includes(action)&&key===id))
   assert.equal(stages.length,1,id+' is tied to one objective')
   if(searches[id]?.requires)assert(stages[0].objectives.some(([kind,key])=>kind==='collect'&&key===searches[id].requires))
  }
 }
 for(const [id,[job,rank,cost,result]] of Object.entries(recipes)){
  assert(items[id]&&!items[id].quest)
  assert(npcs.some(n=>n.station===job))
  assert(rank>=1&&result>=1)
  for(const [item,qty] of Object.entries(cost))assert(items[item]&&sources.has(item)&&qty>0,item+' in '+id)
 }
})

test('personal equipment accepts all 36 crafted weapons for the right class and level',()=>{
 const {send,add}=fixture()
 const players=Array.from({length:4},(_,i)=>add('Crafter'+'abcd'[i],i))
 for(const [id,{c}] of Object.entries(armory)){
  const owner=players[c],other=players[(c+1)%4]
  const attempt=(p,level)=>{
   p.level=level;p.inventory={[id]:1}
   send(p,'use',{id})
   return p.gear.weapon===id
  }
  assert(!attempt(other,levelCap),id)
  assert(!attempt(owner,items[id].level-1),id)
  assert(attempt(owner,items[id].level),id)
 }
})

test('wardrobe bonuses are added at 2/4/6 pieces, removed on swap, and cannot double-count a slot',()=>{
 const {send,add}=fixture(),p=add()
 p.level=levelCap
 const sets=new Set(Object.values(wear).map(it=>it.set))
 for(const set of sets){
  p.gear={};p.inventory={};p.refresh()
  let health=p.maxHp,force=p.strength,guard=p.armor
  const parts=Object.values(wear).filter(it=>it.set===set)
  assert.equal(parts.length,6)
  for(const [i,{id,hp,power,armor,slot}] of parts.entries()){
   p.inventory[id]=1
   send(p,'use',{id})
   assert.equal(p.gear[slot],id)
   health+=hp;force+=items[id].strength||0;guard+=armor
   const extra=setBonus(p.gear)
   assert.equal(extra.hp>0,i>=1)
   assert.equal(extra.power>0,i>=3)
   assert.equal(extra.armor>0,i>=5)
   assert.deepEqual([p.maxHp,p.strength,p.armor],[health+extra.hp,force+extra.power,guard+extra.armor])
  }
  send(p,'unequip',{id:'head'})
  assert.equal(p.armor,guard-parts[0].armor)
  assert.deepEqual(setBonus({chest:parts[0].id,head:parts[0].id}),{hp:0,power:0,armor:0})
 }
})


test('item guide distinguishes every guaranteed trophy from possible rolls, gear and salvage',()=>{
 for(const type of new Set(spawns.map(m=>m.type))){
  const [,,level,,,,material]=beasts[type],boss=bosses.includes(type)
  const fixed=guaranteedPrize(type),guaranteed=guaranteedDrops[type]
  const rolls=new Set(Array.from({length:1000},(_,i)=>bonusPrize(type,i/1000)))
  const expected=fixed?[fixed]:[material,'potion',...(level>=7?['amethyst']:['signet','jade'])]
  assert.deepEqual(rolls,new Set(expected),type)
  const candidates=new Set([...rolls,...junkDrops[type]??[]])
  if(level>=3){
   for(const c of CLASSES.keys())for(const roll of [0,1])candidates.add(fieldArm(c,level,boss,roll))
   for(const arm of fieldOutfits(level,boss))candidates.add(arm)
  }
  for(const id of guaranteed)candidates.delete(id)
  const chances=chanceDrops[type]
  assert.equal(chances.length,candidates.size,type)
  assert.deepEqual(new Set(chances),candidates,type)
  assert(guaranteed.includes(material)&&(!fixed||guaranteed.includes(fixed)),type)
  for(const id of chances)assert(items[id]&&!items[id].quest,type+' '+id)
 }
})
