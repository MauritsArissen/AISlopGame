import {localPoint,rooms} from '../shared/world/rooms.mjs'
import {byTree} from './fixture.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from './fixture.mjs'
import {buildings,solid,steep,height,dist,spawns,bridges,lineOfSight,walkable} from '../shared/world.mjs'
import {blockedPath} from '../shared/world/footprints.mjs'
import {approach,chase,homeward} from '../server/simulation/navigation.mjs'
import {homing} from '../server/simulation/combat.mjs'

test('pursuit goes around trees and buildings. Disengagement is a visible return to camp',()=>{
 const shop=rooms.find(r=>r.plot==='facet')
 for(const [{x,z},{x:u,z:v}] of [[byTree(-2),byTree(3)],[localPoint(shop,-6,0),localPoint(shop,6,0)]]){
  const {mob,add,place,tick}=fixture(),a=mob('wolf',x,z),p=add()
  place(p,{x:u,z:v})
  assert(!lineOfSight(a,p))
  a.threat.set(p.id,1)
  let detour=false
  const hp=p.hp
  for(let i=0;i<165&&p.hp===hp;i++){
   const prev={x:a.x,z:a.z}
   tick(.05)
   if(a.route)detour=true
   assert(!blockedPath(prev,a.x,a.z,.36))
   assert(dist(prev,a)<=a.run*.05+.0005)
  }
  assert(detour&&p.hp<hp)
  const before={x:a.x,z:a.z}
  place(p,{x:180,z:177})
  tick(.05);assert(a.returning)
  assert.equal(dist(a,before),0)
  for(let i=0;i<165&&a.returning;i++){
   const prev={x:a.x,z:a.z}
   tick(.05)
   assert(dist(prev,a)<=homing*.05+.0005)
   assert(!blockedPath(prev,a.x,a.z,.36))
  }
  assert(!a.returning);assert(dist(a,a.home)<.14)
  assert(!a.threat.size&&!a.victim)
 }
})

test('creatures follow the bridge to a bank to get around its rail',()=>{
 const {x,z}=bridges[0],home={x,z},a={x,z,home},b={x,z:z+14}
 let edge=0
 for(let j=0;j<175&&dist(a,b)>1.75;j++){
  const prev={x:a.x,z:a.z}
  assert(chase(a,b,.2,j*.05))
  assert(walkable(prev.x,prev.z,a.x,a.z)&&walkable(a.x,a.z,prev.x,prev.z))
  edge=Math.max(Math.abs(a.x-x),edge)
 }
 assert(edge>=10&&dist(a,b)<=1.75)
 for(let j=0;j<170&&dist(a,home)>.01;j++)assert(homeward(a,.25,j*.05))
 assert(dist(a,home)<.01)
})

test('a moving quarry invalidates old corners and an enclosed foe drops pursuit',()=>{
 const a=byTree(-2),goal=byTree(3)
 for(let i=0;i<12&&!a.route;i++)approach(a,goal,.2,i*.05)
 assert(a.route?.points.length)
 assert(approach(a,byTree(-2,6),.2,.65));assert(!a.route)
 // The old inn now has a door. Use the actual solid centre of a tower.
 const [,x,z]=buildings.find(([kind])=>kind==='tower')
 const {mob,add,tick,place}=fixture(),p=add(),c=mob('wolf',x+6,z)
 place(p,{x,z})
 assert(solid(p.x,p.z))
 c.threat.set(p.id,1);tick(9)
 assert(!c.threat.size)
})

test('an open inn can be entered through its doorway during pursuit',()=>{
 const inn=rooms.find(r=>r.kind==='inn'),{x,z}=inn
 const {mob,add,tick,place}=fixture(),p=add(),a=mob('wolf',inn.approach.x,inn.approach.z)
 place(p,{x,z})
 assert(!solid(x,z))
 a.threat.set(p.id,1)
 const hp=p.hp
 for(let j=0;j<90&&p.hp===hp;j++){
  const prev={x:a.x,z:a.z}
  tick(.05)
  assert(!blockedPath(prev,a.x,a.z,.36))
 }
 assert(p.hp<hp)
})

test('every spawn can retrace its steps, including after an unreachable destination',()=>{
 const all=process.env.EVERCHIME_WALK_ALL==='1'
 let n=0,tested=0
 for(const home of spawns)for(let i=0;i<4;i++){
  const phi=++n*2.39996
  if(!all&&i>0)continue
  const end={x:home.x+18*Math.cos(phi),z:home.z+18*Math.sin(phi)}
  if(solid(end.x,end.z)||steep(end.x,end.z)||height(end.x,end.z)<-.1)continue
  tested++
  const a={x:home.x,z:home.z,home}
  for(let j=0;j<210&&dist(a,end)>1.75;j++){
   if(!chase(a,end,.19,j*.05))break
   assert(!solid(a.x,a.z,.36))
  }
  a.route=null
  for(let j=0;j<190&&dist(a,home)>.05;j++){
   const prev={x:a.x,z:a.z}
   assert(homeward(a,.25,j*.05),home.type)
   assert(!solid(a.x,a.z,.36))
   assert(dist(a,prev)<=.2501)
  }
  assert(dist(a,home)<.05,home.type+' at '+home.x+', '+home.z)
 }
 assert(tested>spawns.length*(all?3:.66))
})
