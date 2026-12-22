import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from './fixture.mjs'
import {attach,newCharacter,serialize} from '../server/simulation/character.mjs'
import {dist,indoors,npcs,rooms,solid,start,waystones} from '../shared/world.mjs'
import {localPoint} from '../shared/world/rooms.mjs'

test('all taverns have a reachable host, saved lodging, safe arrivals, revival and a way home',()=>{
 const inns=rooms.filter(n=>n.use==='tavern')
 const hosts=npcs.filter(n=>n.mirror)
 assert.equal(hosts.length,inns.length)
 assert.equal(new Set(hosts.map(n=>n.role)).size,hosts.length,'Each inn needs a distinct destination name')
 for(const inn of inns){
  const host=hosts.find(n=>n.room===inn.id)
  assert(host,inn.town)
  assert(waystones.some(s=>s.kind===host.town))
  const {add,place,send,realm,messages}=fixture()
  const p=add(),peer=add('Esme'),npc=host.id
  const bind=(bind=true)=>send(p,'lodging',{npc,bind,x:511,z:453})
  bind();assert.equal(p.lodging,'')
  place(p,localPoint(inn,0,inn.d/2+.03))
  if(inn.town==='penny')assert(dist(p,host)<4.8)
  bind();assert.equal(p.lodging,'')
  place(p,inn)
  for(const key of ['mounted','gather','combat']){
   p[key]=true;bind();assert.equal(p.lodging,'')
   p[key]=0
  }
  bind('yes');assert.equal(p.lodging,'')
  bind();assert.equal(p.lodging,npc)
  bind();assert.equal(p.lodging,npc)
  assert.equal(p.coins,24)
  send(p,'lodging',{npc:'tor',bind:false})
  assert.equal(p.lodging,npc)
  realm.broadcast()
  assert.equal(messages(p).at(-1).me.lodging,npc)
  assert(!JSON.stringify(messages(peer).at(-1).users).includes('lodging'))
  const saved=JSON.parse(serialize(p,10000))
  const returned=attach(saved,'back',()=>{},12500)
  assert.equal(returned.lodging,npc)
  place(returned,{x:102,z:90})
  const warp=returned.warp=43
  send(returned,'hearth',{x:112,z:117,npc:'tor'})
  assert.equal(indoors(returned.x,returned.z),inn)
  assert(!solid(returned.x,returned.z,.54))
  assert.equal(returned.warp,warp+1)
  assert.equal(returned.home,90)
  place(returned,start)
  send(returned,'hearth')
  assert.equal(dist(returned,start),0)
  returned.hp=0;send(returned,'revive')
  assert.equal(indoors(returned.x,returned.z),inn)
  assert.equal(returned.hp,returned.maxHp)
  assert.equal(returned.home,90)
  bind(false);assert.equal(p.lodging,'')
  send(p,'hearth');assert.equal(dist(p,start),0)
 }
})

test('old and invalid lodging choices use Bellhaven, charms preserve the right cooldown on relog',()=>{
 const {send}=fixture()
 for(const charm of ['mariner','hour','']){
  for(const lodging of [undefined,'removed','tor',['min'],null,{x:12,z:7}]){
   const p=attach({...newCharacter('Bart',0,1),lodging},'p',()=>{},0)
   assert.equal(p.lodging,'')
   p.gear.charm=charm
   send(p,'hearth')
   assert.equal(dist(p,start),0)
   const q=attach(JSON.parse(serialize(p,10000)),'q',()=>{},12000)
   assert.equal(q.home,(charm==='hour'?30:charm==='mariner'?45:90)-2)
  }
 }
})
