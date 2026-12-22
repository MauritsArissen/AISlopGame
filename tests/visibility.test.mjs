import test from 'node:test'
import assert from 'node:assert/strict'
import {nodes,bridge,ground,water,lineOfSight,river,channel,solid} from '../shared/world.mjs'
import {fixture} from './fixture.mjs'

test('pools are submerged, clear of the bridge and within reach of a bank',()=>{
 for(const n of nodes.filter(n=>n.kind==='fish')){
  assert(!bridge(n.x,n.z))
  assert(ground(n.x,n.z)<water-.1)
  const center=n.x>95?channel(n.z):river(n.z)
  const bank=n.x+Math.sign(n.x-center)*4.1
  assert(ground(bank,n.z)>water&& !solid(bank,n.z))
  assert(!bridge(bank,n.z))
 }
})
test('building, tree trunks and gate towers block spells, the gate arch is clear',()=>{
 for(const [a,b] of [
  [{x:-10,z:-12},{x:-10,z:2}],
  [{x:-3,z:13},{x:-6,z:13}],
  [{x:4,z:-13},{x:4,z:-23}]
 ]){
  assert(!solid(a.x,a.z)&&!solid(b.x,b.z))
  assert(!lineOfSight(a,b));assert(!lineOfSight(b,a))
 }
 assert(lineOfSight({x:0,z:-13},{x:0,z:-23}))
})
test('a blocked cast consumes no mana, cooldown or charges, including through a thin trunk',()=>{
 const {mob,place,add,send,messages}=fixture()
 const p=add('Reed',1),e=mob('wolf',-6,13)
 place(p,{x:-3,z:13})
 send(p,'cast',{slot:1,target:e.id})
 assert.equal(p.energy,p.maxMana);assert.equal(p.gcd,0);assert.equal(p.cd[1],0)
 assert.equal(e.hp,e.maxHp)
 assert.match(messages(p).at(-1).text,/sight/)
 place(p,{x:-4,z:11});send(p,'cast',{slot:1,target:e.id})
 assert(e.hp<e.maxHp)
})
test('a player behind a trunk is safe from an enemy swing and an area pulse',()=>{
 const {mob,place,add,send,tick}=fixture({mastered:true})
 const p=add('Heron'),e=mob('guard',-5.8,13)
 place(p,{x:-4.2,z:13})
 p.level=6;send(p,'cast',{slot:3})
 assert.equal(e.hp,e.maxHp)
 e.threat.set(p.id,1);e.cd=0;e.root=4
 const hp=p.hp
 tick(.5);assert.equal(p.hp,hp)
 e.cast={x:e.x,z:e.z,left:.1,radius:5}
 tick(.2);assert.equal(p.hp,hp)
})

