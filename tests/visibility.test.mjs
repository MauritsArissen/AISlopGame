import {byTree} from './fixture.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {nodes,bridge,ground,water,lineOfSight,solid} from '../shared/world.mjs'
import {fixture} from './fixture.mjs'

test('pools are submerged, clear of the bridge and within reach of a bank',()=>{
 for(const n of nodes.filter(n=>n.bank)){
  assert(!bridge(n.x,n.z))
  assert(ground(n.x,n.z)<water-.1)
  const [x,z]=n.bank
  assert(ground(x,z)>water&&!solid(x,z))
  assert(!bridge(x,z)&&Math.hypot(n.x-x,n.z-z)<4.3&&lineOfSight({x,z},n))
 }
})
test('building, tree trunks and gate towers block spells, the gate arch is clear',()=>{
 for(const [a,b] of [
  [{x:10,z:17},{x:10,z:35}],
  [byTree(2),byTree(-1)],
  [{x:3.26,z:-51},{x:3.26,z:-61}]
 ]){
  assert(!solid(a.x,a.z)&&!solid(b.x,b.z))
  assert(!lineOfSight(a,b));assert(!lineOfSight(b,a))
 }
 assert(lineOfSight({x:-1,z:-54},{x:-1,z:-61}))
})
test('a blocked cast consumes no mana, cooldown or charges, including through a thin trunk',()=>{
 const {mob,place,add,send,messages}=fixture()
 const p=add('Reed',1),e=mob('wolf',...Object.values(byTree(-1)))
 place(p,byTree(2))
 send(p,'cast',{slot:13,target:e.id})
 assert.equal(p.energy,p.maxMana);assert.equal(p.gcd,0);assert.equal(p.cd[13],0)
 assert.equal(e.hp,e.maxHp)
 assert.match(messages(p).at(-1).text,/sight/)
 place(p,byTree(1,-2));send(p,'cast',{slot:13,target:e.id})
 assert(e.hp<e.maxHp)
})
test('a player behind a trunk is safe from an enemy swing and an area pulse',()=>{
 const {mob,place,add,send,tick}=fixture({mastered:true})
 const p=add('Heron'),e=mob('guard',...Object.values(byTree(-.8)))
 place(p,byTree(.8))
 p.level=6;p.learned.push(5);p.charge=5;send(p,'cast',{slot:5});assert(p.gcd>0)
 assert.equal(e.hp,e.maxHp)
 e.threat.set(p.id,1);e.cd=0;e.root=4
 const hp=p.hp
 tick(.5);assert.equal(p.hp,hp)
 e.cast={x:e.x,z:e.z,left:.1,radius:5}
 tick(.2);assert.equal(p.hp,hp)
})
