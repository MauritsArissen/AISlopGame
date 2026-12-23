import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture,field} from './fixture.mjs'
import {dist,rng,bounds,width,depth} from '../shared/world.mjs'
import {creature} from '../server/simulation/visibility.mjs'

test('observer cells preserve the exact view, personal wounds and spawn order on both sides of the map',()=>{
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
   for(let j=0;j<expected.length;j++){
     const own=expected[j].hexes.filter(h=>h.p===p).map(h=>[h.k,h.left,1])
     assert.deepEqual(state.monsters[j][11],own.length?own:undefined)
    }
   compare++
  }
 }
 for(let frame=0;frame<7;frame++){
  players.forEach((p,i)=>{
   const at=frame?{x:bounds.west+next()*width,z:bounds.north+next()*depth}:{x:samples[i%8],z:rows[i>>3]}
   place(p,at)
   const {hexes}=edges[i%3]
   if(!hexes.some(h=>h.p===p))hexes.push({p,key:'nettlearrow',k:3,n:1,left:1+i%3,next:9,mult:0})
  })
  place(players[0],{x:0,z:0})
  realm.broadcast()
  edges[2].x-=13
 }
 assert.equal(compare,448)
 assert.equal(creature(realm,edges[1].id),edges[1])
 for(const bad of [false,null,{},'e-1','e','e01','e+1','e1.0','e1x','e999999999','p1'])assert.equal(creature(realm,bad),undefined)
})

test('a creature goes for whoever is closest, and for the next one after a teleport',()=>{
 const {tick,add,mob,place}=fixture(),first=add(),second=add('Sister')
 const {x,z}=field,a=mob('guard',x-.1,z)
 place(first,{x:x+.35,z});place(second,{x:x+3,z})
 tick(.05)
 assert.equal(a.victim,first.id)
 place(first,{x:x+355,z})
 tick(.2)
 assert.equal(a.victim,second.id)
})

test('unobserved creatures sleep while corpses, cooldowns and debuffs keep ticking',()=>{
 const {tick,add,mob,place}=fixture(),p=add()
 const {x,z}=field,a=mob('wolf',x,z),b=mob('boar',x,z-3)
 place(p,{x:x+415,z})
 a.stun=.85;a.hexes.push({p,key:'nettlearrow',k:3,n:1,left:.7,next:9,mult:.1});a.marks.set('clipped',{n:1,slow:50,left:.4})
 b.hp=0;b.recover=.5
 p.loot[b.id]={serial:7}
 tick(7)
 assert(!a.walk&&!a.hexes.length&&!a.marks.size&&!a.stun&&!a.cd)
 assert.equal(a.z,z)
 assert.equal(b.hp,b.maxHp)
 assert(!p.loot[b.id])
 place(p,{x:x+1,z})
 tick(12.5)
 assert(dist(a,a.home)>.1)
})
