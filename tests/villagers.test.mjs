import test from 'node:test'
import assert from 'node:assert/strict'
import {npcs,walkers,settlements,spawns,solid,indoors,ground,water,steep,move,dist} from '../shared/world.mjs'
import {newcomers} from '../shared/world/newcomers.mjs'
import {strolls} from '../shared/world/strolls.mjs'
import {identity} from '../tools/art/models/people/identity.mjs'

test('everyone who works out of doors has solid ground and room to be greeted',()=>{
 assert(newcomers.length>=49)
 for(const n of newcomers){
  assert(npcs.includes(n)&&!solid(n.x,n.z,.5)&&!indoors(n.x,n.z)&&!steep(n.x,n.z),n.id)
  assert(ground(n.x,n.z)>water+.25,n.id+' has wet feet')
  for(const s of spawns)assert(dist(s,n)>14,n.id+' lives beside a '+s.type)
  let free=0
  for(let i=0;i<8;i++){
   const p={x:n.x,z:n.z},a=i*Math.PI/4
   for(let k=0;k<30;k++)move(p,Math.sin(a)*.1,Math.cos(a)*.1)
   if(dist(p,n)>2.4)free++
  }
  assert(free>2,n.id+' is boxed in')
 }
})
test('every village has a yard at work, and the walkers stay in their own streets',()=>{
 for(const t of settlements)assert(newcomers.some(n=>dist(n,t)<t.r+12),t.id)
 for(const s of strolls){
  assert(walkers.includes(s))
  const town=settlements.find(t=>dist(t,s)<t.r)
  assert(town&&s.stops.every(([x,z])=>dist({x,z},town)<=town.r),s.id)
 }
})
test('no two villagers share a face, a wardrobe or a joke',()=>{
 const all=[...newcomers,...strolls]
 assert.equal(new Set(all.map(n=>n.say)).size,all.length)
 const looks=all.map(n=>{const {skin,hair,cut,job,beard}=identity({npc:n.face});return [skin,hair,cut,job,beard].join()})
 assert.equal(new Set(looks).size,all.length)
})
