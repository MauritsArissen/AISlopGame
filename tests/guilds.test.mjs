import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from './fixture.mjs'
import {items,recipes} from '../shared/content.mjs'
import {guilds,barding} from '../shared/catalog/guilds.mjs'
import {disciplines} from '../shared/catalog/harvest.mjs'
import {npcs,nodes,solid,waystones,beasts} from '../shared/world.mjs'
import {serialize,attach,newCharacter} from '../server/simulation/character.mjs'
import {actorFields} from '../shared/protocol.mjs'
import {Replicator} from '../server/transport/replication.mjs'

test('all twelve tool chains can be made, used in the field or at a station and delivered in person',()=>{
 const {tick,add,place,send,realm}=fixture(),p=add()
 function beginCraft(id){
  const [job,rank,cost]=recipes[id]
  const npc=npcs.find(n=>n.station===job).id
  place(p,npc)
  for(const [key,n] of Object.entries(cost))if(!guilds.some(g=>g.find===key))p.inventory[key]=n
  p.skills[job]=Math.max(p.skills[job],rank)
  send(p,'craft',{id,npc})
  assert.equal(p.gather?.product,id)
 }
 assert.deepEqual(new Set(guilds.map(g=>g.trade)),new Set(disciplines))
 for(const {trade,tool,find,product,npc,friend,fee,species} of guilds){
  assert(beasts[species])
  const buyer=npcs.find(n=>n.id===npc)
  assert(!solid(buyer.x,buyer.z)&&waystones.some(s=>s.kind===buyer.town))
  assert.equal(items[product].commission,buyer.id)
  assert(!npcs.some(n=>n.shop?.includes(product)||n.shop?.includes(find)))
  beginCraft(tool)
  tick(3)
  assert.equal(p.inventory[tool],1)
  send(p,'use',{id:tool})
  assert.equal(p.tools[trade],tool)
  assert(!p.inventory[tool])
  const index=nodes.findIndex(n=>n.trade===trade)
  if(index>=0){
   const n=nodes[index],[x,z]=n.bank||[n.x,n.z]
   place(p,{x,z});send(p,'gather',{index})
  }else beginCraft(Object.keys(recipes).find(id=>recipes[id][0]===trade&&recipes[id][1]===1))
  assert.equal(p.gather?.tool,tool)
  const {duration,low,high}=p.gather
  tick(duration*(low+high)*.5)
  send(p,'technique')
  tick(3)
  assert(p.inventory[find],find)
  const prev=p.inventory[find]
  beginCraft(product)
  tick(3)
  assert(p.inventory[product])
  assert.equal(p.inventory[find]||0,prev-1)
  const money=p.coins
  place(p,'ida')
  send(p,'deliver',{id:product,npc})
  assert.equal(p.coins,money)
  place(p,npc)
  send(p,'deliver',{id:product,npc:'ness'})
  assert.equal(p.coins,money)
  send(p,'deliver',{id:product,npc})
  send(p,'deliver',{id:product,npc})
  assert.equal(p.coins,money+fee)
  assert(!p.inventory[product])
  assert.equal(p.deliveries[product],1)
  send(p,'companion',{id:friend})
  assert.equal(p.companion,friend)
 }
 assert.equal(Object.keys(p.deliveries).length,12)
 for(const {id} of barding){
  send(p,'barding',{id});assert.equal(p.barding,id)
 }
 send(p,'mount')
 assert(!p.horse&&!p.mounted&&!p.helpers.length)
 realm.logout(p)
 const restored=realm.login(JSON.parse(serialize(p)),()=>{})
 for(const field of ['companion','barding','tools','deliveries','workMarks'])assert.deepEqual(restored[field],p[field])
})

test('tool progress counts successful jobs, retains partial progress on perfect work, and survives a relog',()=>{
 const {tick,add,place,send,realm}=fixture()
 let p=add()
 p.inventory.firetongs=2;p.inventory.ore=14
 place(p,'tor')
 const work=(count=1)=>send(p,'craft',{id:'ingot',npc:'tor',count})
 work();send(p,'use',{id:'firetongs'})
 assert(!p.tools.Smithing)
 send(p,'stopWork')
 send(p,'use',{id:'firetongs'})
 send(p,'use',{id:'firetongs'})
 assert.equal(p.inventory.firetongs,1)
 work();send(p,'stopWork');tick(3)
 assert(!p.workMarks.Smithing&&!p.inventory.spring)
 work(2);tick(5)
 assert.equal(p.workMarks.Smithing,2)
 work()
 const {duration,low,high}=p.gather
 tick(duration*(low+high)*.5);send(p,'technique');tick(2)
 assert.equal(p.inventory.spring,1)
 assert.equal(p.workMarks.Smithing,2)
 realm.logout(p)
 p=realm.login(JSON.parse(serialize(p)),()=>{})
 work();tick(3)
 assert.equal(p.inventory.spring,2)
 assert(!p.workMarks.Smithing)
})

test('repeating an order cannot multiply seals, forged cosmetic commands cannot acquire rewards',()=>{
 const {add,place,send}=fixture(),p=add()
 const {product,npc,fee}=guilds[0]
 place(p,npc);p.inventory[product]=20
 p.combat=1
 send(p,'deliver',{id:product,npc})
 assert(!p.deliveries[product])
 p.combat=0
 const money=p.coins
 for(let i=0;i<20;i++)send(p,'deliver',{id:product,npc})
 assert.equal(p.coins,money+20*fee)
 assert.equal(Object.keys(p.deliveries).length,1)
 for(const id of ['constructor','__proto__',null,[],{},'clack','nightbloom','palfrey','saddle']){
  for(const action of ['companion','barding'])send(p,action,{id})
  assert(!p.companion&&!p.barding&&!p.horse)
 }
 const old=newCharacter('Silver',0,0)
 delete old.deliveries;delete old.tools;delete old.workMarks
 const q=attach({...old,companion:'prince',barding:'nightbloom'},'u',()=>{})
 assert.deepEqual([q.companion,q.barding,q.tools,q.workMarks,q.deliveries],['','',{},{},{}])
})

test('observers receive cosmetic deltas and never see crafting progress, unlocks or a combat pet',()=>{
 const {add,send,place,realm,messages}=fixture(),p=add(),q=add('Erin')
 const rep=new Replicator()
 const packet=()=>{realm.broadcast();return rep.encode(messages(q).at(-1))}
 for(const {product,npc} of guilds.slice(0,3)){
  place(p,npc);p.inventory[product]=1;send(p,'deliver',{id:product,npc})
 }
 const first=packet().users.find(u=>u.id===p.id)
 assert(!first.workMarks&&!first.deliveries&&!first.tools&&!first.helpers.length)
 const mask=(1<<actorFields.indexOf('companion'))|(1<<actorFields.indexOf('barding'))
 send(p,'companion',{id:'pebble'});send(p,'barding',{id:'palfrey'})
 assert.deepEqual(packet().users,[[p.id,mask,'pebble','palfrey']])
 send(p,'companion',{id:''});send(p,'barding',{id:''})
 assert.deepEqual(packet().users,[[p.id,mask,'','']])
})


test('a fresh hero can follow the play guide and earn Thimble on ordinary work',()=>{
 // The fixture only moves us between locations. No money, items, ranks,
 // perfect timing inputs or quest flags are granted by the test.
 const {tick,add,place,send,realm}=fixture(),p=add()
 function work(npc,id,count=1){
  place(p,npc)
  send(p,'craft',{npc,id,count})
  assert.equal(p.gather?.product,id)
  tick(3*count)
  assert(p.inventory[id])
 }
 for(const [item,count] of [['oaklog',4],['ore',2]]){
  const sites=nodes.filter(n=>n.kind===item).sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z))
  for(const node of sites.slice(0,count)){
   place(p,node)
   const index=nodes.indexOf(node)
   send(p,'gather',{index})
   tick(3)
   assert(realm.depleted.has(index))
  }
  assert(p.inventory[item]>=count)
 }
 work('edwin','board')
 work('tor','ingot')
 work('edwin','plane')
 send(p,'use',{id:'plane'})
 work('edwin','board',3)
 assert.equal(p.inventory.curl,1)
 place(p,'wren')
 send(p,'buy',{npc:'wren',id:'hide'})
 send(p,'buy',{npc:'wren',id:'polish'})
 assert.equal(p.inventory.hide,1)
 assert.equal(p.inventory.polish,1)
 assert.equal(p.coins,9)
 work('edwin','rocker')
 const money=p.coins
 place(p,'wren')
 send(p,'deliver',{id:'rocker',npc:'wren'})
 send(p,'companion',{id:'thimble'})
 assert.equal(p.coins-money,136)
 assert.equal(p.companion,'thimble')
 assert(!p.inventory.rocker)
})
