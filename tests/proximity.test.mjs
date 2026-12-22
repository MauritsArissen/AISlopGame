import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from './fixture.mjs'
import {dist,rng,bounds,width,depth} from '../shared/world.mjs'
import {creature} from '../server/simulation/visibility.mjs'

test('observer cells preserve the exact view, personal marks and spawn order on both sides of the map',()=>{
 const {realm,add,mob,place}=fixture({population:true}),next=rng(90)
 const players=Array.from({length:64},(_,i)=>add('Test'+i))
 const samples=[bounds.west,-528,-72,-24,-.001,0,24,bounds.east]
 const rows=[bounds.north,-528,-72,-24,-.001,0,24,bounds.south]
 let compare=0
 const edges=[mob('wolf',58,0),mob('wolf',-57.999,0),mob('wolf',24,24)]
 for(let i=0;i<players.length;i++){
  const p=players[i]
  p.send=state=>{
   if(state.t!=='state')return
   const expected=realm.mobs.filter(a=>dist(a,p)<58)
   assert.deepEqual(state.monsters.map(m=>m[0]),expected.map(a=>a.id))
   for(let j=0;j<expected.length;j++)assert.equal(state.monsters[j][11],expected[j].marks.get(p.id)?.count)
   compare++
  }
 }
 for(let frame=0;frame<7;frame++){
  players.forEach((p,i)=>{
   const at=frame?{x:bounds.west+next()*width,z:bounds.north+next()*depth}:{x:samples[i%8],z:rows[i>>3]}
   place(p,at)
   edges[i%3].marks.set(p.id,{count:1+i%3})
  })
  place(players[0],{x:0,z:0})
  realm.broadcast()
  edges[2].x-=13
 }
 assert.equal(compare,448)
 assert.equal(creature(realm,edges[1].id),edges[1])
 for(const bad of [false,null,{},'e-1','e','e01','e+1','e1.0','e1x','e999999999','p1'])assert.equal(creature(realm,bad),undefined)
})

test('proximity aggro sees adjacent cells in login order, including after a teleport',()=>{
 const {tick,add,mob,place}=fixture(),first=add(),second=add('Sister')
 const a=mob('guard',-.1,13)
 place(first,{x:.35,z:13});place(second,{x:-.06,z:13})
 tick(.05)
 assert.equal(a.victim,first.id)
 place(first,{x:355,z:6})
 tick(.2)
 assert.equal(a.victim,second.id)
})

test('unobserved creatures sleep while corpses, cooldowns and debuffs keep ticking',()=>{
 const {tick,add,mob,place}=fixture(),p=add()
 const a=mob('wolf',0,10),b=mob('boar',0,7)
 place(p,{x:415,z:10})
 a.stun=.85;a.marks.set(p.id,{count:2,time:.7})
 b.hp=0;b.recover=.5
 p.loot[b.id]={serial:7}
 tick(7)
 assert(!a.walk&&!a.marks.size&&!a.stun&&!a.cd)
 assert.equal(a.z,10)
 assert.equal(b.hp,b.maxHp)
 assert(!p.loot[b.id])
 place(p,{x:1,z:10})
 tick(12.5)
 assert(dist(a,a.home)>.1)
})
