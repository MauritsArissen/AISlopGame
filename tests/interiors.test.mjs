import test from 'node:test'
import assert from 'node:assert/strict'
import {rooms,buildings,blocks,indoors,roomAt,move,solid,lineOfSight,ground,roads,dist,siege} from '../shared/world.mjs'
import {localBox,localPoint} from '../shared/world/rooms.mjs'
import {furnishing} from '../tools/art/world/woodwork.mjs'

import {separated} from '../shared/world/plan.mjs'
const overlaps=(a,b)=>!separated(a,b,-.025)

test('every residential building has a traversable furnished interior and solid rear wall',()=>{
 assert(rooms.length>=77)
 assert.equal(rooms.length,buildings.filter(([kind])=>['house','inn','forge','hall'].includes(kind)).length)
 for(const [i,r] of rooms.entries()){
  const label=r.town+' '+r.use+' #'+r.id
  assert.equal(r.id,i+1)
  assert.equal(roomAt(r.x,r.z),r)
  assert.equal(indoors(r.x,r.z),r)
  assert(!indoors(r.approach.x,r.approach.z),label)
  assert(r.furnishings.length>=2)
  assert(lineOfSight(r.approach,r),label)
  assert(!lineOfSight(r,localPoint(r,0,-r.d/2-2)),label)
  const p={...r.approach}
  for(const end of [r,r.approach]){
   move(p,end.x-p.x,end.z-p.z)
   assert(dist(p,end)<1e-4,label)
  }
  for(const x of [-r.w*.5,0,r.w*.5])for(const z of [-r.d*.5,0,r.d*.5]){
   const point=localPoint(r,x,z)
   assert(Math.abs(ground(point.x,point.z)-ground(r.x,r.z))<.02,'Uneven floor '+label)
  }
  const bounds=localBox(r,0,0,r.w,r.d)
  for(const block of blocks){
   if(block.room===r.id||r.furnishings.some(o=>o.x===block.x&&o.z===block.z))continue
   assert(!overlaps(bounds,block),label+' intruder at '+[block.x,block.z])
  }
  for(const [i,item] of r.furnishings.entries()){
   assert(solid(item.x,item.z),label+' missing '+item.name)
   for(const other of [...r.walls,...r.furnishings.slice(i+1)])assert(!overlaps(item,other),label+' intersecting '+item.name+' and '+(other.name||'wall'))
  }
 }
})

test('interior furniture meshes occupy their reserved space',()=>{
 const seen=new Set()
 for(const room of rooms)for(const o of room.furnishings){
  const key=o.name+(['hearth','bed'].includes(o.name)?'/'+room.town:'')
  if(seen.has(key))continue
  seen.add(key)
  const {v,idx}=furnishing(o.name,room.town)
  assert(v.every(Number.isFinite)&&idx.length>300,o.name)
  const [w,d]=(o.turn+(o.axis?0:room.q))%2?[o.d,o.w]:[o.w,o.d]
  for(let i=0;i<v.length;i+=14){
   assert(Math.abs(v[i])<=w*.5+.17&&Math.abs(v[i+2])<=d*.5+.17,o.name)
  }
 }
 assert(seen.size>=50)
})

test('every road, including the three castle gates, can be walked both ways without jumping',()=>{
 const portals=siege.filter(p=>p.kind==='portal')
 assert.equal(portals.length,3)
 const visited=new Set()
 for(const path of roads)for(let i=1;i<path.length;i++){
  for(const rev of [0,1]){
   const [a,b]=path[i-1+rev],[x,z]=path[i-rev]
   const n=Math.ceil(Math.hypot(a-x,b-z)*5)
   const p={x:a,z:b}
   for(let j=1;j<=n;j++){
    move(p,(x-a)/n,(z-b)/n)
    assert(Math.hypot(p.x-a-(x-a)*j/n,p.z-b-(z-b)*j/n)<.01,'Blocked at '+[p.x,p.z])
    for(const gate of portals)if(dist(p,gate)<1)visited.add(gate)
   }
  }
 }
 assert.equal(visited.size,portals.length)
})
