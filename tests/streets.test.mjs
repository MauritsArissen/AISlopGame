import test from 'node:test'
import assert from 'node:assert/strict'
import {buildings,markets,rooms,streets,streetEdge,terraces,trees,waystones,move,dist,pathDistance,civic,solid} from '../shared/world.mjs'
import {crownRadius} from '../shared/world/flora.mjs'
import {stall} from '../tools/art/world/stalls.mjs'
import {gallery} from '../tools/art/world/galleries.mjs'
import {pageant} from '../tools/art/world/pageant.mjs'
import {gardenArt} from '../tools/art/world/gardens.mjs'

test('every side lane is open in both directions after street dressing',()=>{
 assert.equal(streets.length,rooms.length+terraces.length+markets.length+waystones.length)
 for(const {id,trail} of streets){
  const end=trail.at(-1)
  assert(pathDistance(end.x,end.z)<1.17,id)
  for(const path of [trail,trail.toReversed()]){
   const p={...path[0]}
   for(const to of path.slice(1)){
    const n=Math.ceil(dist(p,to)/.17)
    const dx=(to.x-p.x)/n,dz=(to.z-p.z)/n
    for(let i=0;i<n;i++)move(p,dx,dz)
    assert(dist(p,to)<.01,id+' obstructed at '+p.x+', '+p.z)
   }
  }
 }
 for(const a of trees)assert(streetEdge(a.x,a.z)>crownRadius(a.s,a.pine,a.variant))
})

test('no two public buildings or stalls intersect, even across a quarter turn',()=>{
 for(const [i,[k,x,z,q,w,d]] of buildings.entries()){
  for(const [h,a,b,f,s,t] of buildings.slice(i+1)){
   const dx=Math.abs(x-a)-((q%2?d:w)+(f%2?t:s))*.5
   const dz=Math.abs(z-b)-((q%2?w:d)+(f%2?s:t))*.5
   assert(Math.max(dx,dz)>.18,[k,x,z,h,a,b].join(' '))
  }
 }
 assert.equal(new Set(markets.map(c=>c.id)).size,markets.length)
 for(const a of markets)assert(!solid(a.stand.x,a.stand.z,.5),a.id)
})

test('street art has valid geometry and a clear highway beneath overhead cloth',()=>{
 const seen=new Set()
 const inspect=(name,{v,idx})=>{
  assert(v.every(Number.isFinite)&&v.length%14===0,name)
  assert(idx.length>300&&idx.length%3===0,name)
  assert(idx.every(i=>i>=0&&i*14<v.length),name)
 }
 for(const t of terraces)inspect(t.id,gallery(t))
 for(const m of markets)inspect(m.id,stall(m))
 for(const c of civic){
  const {kind,x,z}=c
  if(kind==='hanging')assert(!solid(x,z,.81),[kind,x,z].join(' '))
  else assert(solid(x,z),kind)
  if(seen.has(kind))continue
  const mesh=['playhouse','woodcarver','regatta','armour','netrack'].includes(kind)?pageant(c):gardenArt(c)
  inspect(kind,mesh)
  seen.add(kind)
 }
 assert(seen.size>=14)
})
