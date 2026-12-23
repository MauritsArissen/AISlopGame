import {byTree} from './fixture.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from './fixture.mjs'
import {npcs,nodes} from '../shared/world.mjs'
import {pathsByClass,startingBar} from '../shared/spellbook.mjs'
import {items,quests,destinations} from '../shared/content.mjs'
import {attach,newCharacter,serialize} from '../server/simulation/character.mjs'
import {grant} from '../server/simulation/buffs.mjs'

test('the first two spells are free. All further learning needs the correct trainer, level and fee',()=>{
 for(const [c,[{spells}]] of pathsByClass.entries()){
  const {add,place,send,realm}=fixture(),p=add('Reed',c)
  const npc=npcs.find(n=>n.trainer===c).id
  const wrong=npcs.find(n=>n.trainer===(c+1)%5).id
  const learn=(id,teacher=npc)=>send(p,'learn',{npc:teacher,id})
  assert.deepEqual(p.bar,startingBar());assert.deepEqual(p.learned,[0,1])
  send(p,'bind',{slot:2,action:'s:6'})
  send(p,'cast',{slot:6,x:p.x,z:p.z})
  assert.equal(p.bar[2],'');assert(!p.gcd);assert.equal(realm.pulses.length,0)
  place(p,{x:60,z:60});learn(6)
  place(p,wrong);learn(6,wrong)
  place(p,npc);p.combat=4;learn(6);p.combat=0
  p.level=2;for(const id of [6,-1,10,11,{},'2',null,2.1])learn(id);p.level=1
  assert.deepEqual(p.learned,[0,1])
  learn(3);learn(2);learn(2)
  assert.deepEqual(p.learned,[0,1,2,3]);assert.equal(p.coins,24,'the first four are free')
  assert.deepEqual(p.bar,startingBar())
  send(p,'bind',{slot:4,action:'s:3'})
  p.level=9;p.coins=0;learn(9);assert(!p.learned.includes(9))
  p.coins=500
  for(let id=2;id<10;id++){learn(id);learn(id)}
  assert.equal(p.coins,500-spells.slice(0,10).reduce((n,s)=>n+s.ranks[0].price,0))
  const saved=attach(JSON.parse(serialize(p)),'new',()=>{})
  assert.deepEqual(saved.learned,spells.slice(0,10).map(s=>s.id));assert.equal(saved.bar[4],'s:3')
 }
})
test('personal loot enforces distance, ownership, death generation and expiry. Quest items use no slots',()=>{
 const {add,mob,tick,send,place,realm,messages}=fixture(),p=add(),other=add('Vale')
 const a=mob('gander');p.active.petition=[0]
 const kill=()=>{a.hp=1;send(p,'cast',{slot:0,target:a.id})}
 const claim=(who=p,serial=a.death)=>send(who,'loot',{id:a.id,serial})
 kill();const first=a.death
 assert.equal(a.hp,0);assert.equal(p.coins,24);assert.equal(p.active.petition[0],0)
 assert.deepEqual(p.loot[a.id].finds,['quill'])
 assert.equal(p.loot[a.id].expires,realm.time+22)
 assert(messages(p).some(m=>m.text?.includes('sparkling body')))
 assert.equal(destinations(p,quests.petition,[a],[])[0],a)
 claim(other);assert.equal(other.coins,24)
 realm.broadcast()
 assert.deepEqual(messages(other).at(-1).me.loot,{})
 assert(!Object.hasOwn(JSON.parse(serialize(p)),'loot'))
 place(p,{x:22,z:23});claim();assert.equal(p.coins,24)
 place(p,a);claim(p,first+1);assert.equal(p.coins,24)
 p.inventory=Object.fromEntries(Object.keys(items).slice(0,p.capacity).map(k=>[k,1]))
 p.loot[a.id].items.wing=1
 claim();claim()
 assert.equal(p.coins,33);assert.deepEqual(p.active.petition,[1])
 assert(!p.inventory.quill);assert(!p.bank.hide);assert.equal(p.inventory.hide,1)
 assert.equal(p.loot[a.id].items.wing,1)
 p.inventory={hide:1};claim();claim()
 assert.equal(p.inventory.wing,1);assert.equal(p.inventory.hide,1);assert(!p.loot[a.id])
 tick(22.1);kill();claim(p,first);assert.equal(p.coins,33)
 send(p,'abandon',{id:'petition'});assert.deepEqual(p.loot[a.id].finds,[]);claim()
 assert(!p.active.petition);assert.equal(p.inventory.hide,2)
 tick(22.1);kill();assert.deepEqual(p.loot[a.id].finds,[])
 tick(22.1);assert(!p.loot[a.id])
})
test('a tree between the player and a body prevents looting through it',()=>{
 const {add,mob,send,place}=fixture(),p=add(),a=mob('crab',...Object.values(byTree(-1)))
 place(p,a);a.hp=1;send(p,'cast',{slot:0,target:a.id})
 place(p,byTree(2));send(p,'loot',{id:a.id,serial:a.death})
 assert(p.loot[a.id]);assert(!p.inventory.claw)
 place(p,a);send(p,'loot',{id:a.id,serial:a.death})
 assert(!p.loot[a.id]);assert.equal(p.inventory.claw,1)
})
test('profession synergy, gathering cycle, cooking and protection potions survive reconnects',()=>{
 const {add,place,realm,tick,send}=fixture(),p=add()
 p.inventory={bud:3,claw:2,scale:1}
 place(p,'pim');send(p,'craft',{npc:'pim',id:'cake'});tick(3);send(p,'use',{id:'cake'})
 place(p,'ama');p.skills.Alchemy=2;send(p,'craft',{npc:'ama',id:'frost'});tick(3);send(p,'use',{id:'frost'})
 assert(p.buffs.brine&&p.buffs.frost)
 grant(realm,p,'bleed',4);assert.equal(p.buffs.bleed,2)
 for(let i=0;i<3;i++){
  const index=nodes.findIndex((v,j)=>v.kind==='ore'&&!realm.depleted.has(j))
  place(p,nodes[index]);send(p,'gather',{index});tick(2)
 }
 assert.equal(p.inventory.ore,4);assert.equal(p.inventory.amber,1)
 const q=attach(JSON.parse(serialize(p,1000)),'new',()=>{},31000)
 assert(q.buffs.brine>260&&q.buffs.frost>260)
})
test('whispers identify both endpoints and never reach bystanders or fall back to world chat',()=>{
 const {add,tick,send,messages,realm}=fixture(),p=add('Knoll'),q=add('Gale'),b=add('Pip')
 const whisper=()=>send(p,'chat',{ch:'whisper',id:q.id,text:'Meet at the bridge'})
 whisper()
 for(const u of [p,q])assert.deepEqual(messages(u).at(-1),{t:'chat',ch:'whisper',id:p.id,name:p.name,to:q.id,toName:q.name,text:'Meet at the bridge'})
 realm.logout(q);tick(1);whisper()
 assert.equal(messages(p).at(-1).kind,'error');assert.equal(messages(b).length,0)
})
