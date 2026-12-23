import test from 'node:test'
import assert from 'node:assert/strict'
import {flock,breeds} from '../shared/world/livestock.mjs'
import {ground,water,pathDistance,settlements,spawns,npcs,indoors} from '../shared/world.mjs'
import {occupied} from '../shared/world/footprints.mjs'
import {wildlife} from '../tools/art/models/wild/index.mjs'

test('Every village keeps animals and every kind has a home',()=>{
 for(const kind of Object.keys(breeds))assert.ok(flock.filter(a=>a.kind===kind).length>=4,kind)
 for(const t of settlements)assert.ok(flock.filter(a=>Math.hypot(a.x-t.x,a.z-t.z)<t.r+26).length>=6,t.id)
 assert.equal(new Set(flock.map(a=>a.seed)).size,flock.length)
})
test('Animals stay out of walls, water, roads, dens and each other',()=>{
 for(const a of flock){
  const swims=breeds[a.kind].habit==='swim'
  assert.ok(!indoors(a.x,a.z),a.kind)
  for(let i=0;i<8;i++){
   const x=a.x+Math.sin(i*Math.PI/4)*a.roam,z=a.z+Math.cos(i*Math.PI/4)*a.roam
   assert.ok(!occupied(x,z,.18),`${a.kind} ${a.x} ${a.z}`)
   assert.equal(ground(x,z)<water,swims,`${a.kind} ${a.x} ${a.z}`)
   if(!swims)assert.ok(pathDistance(x,z)>1.2)
  }
  for(const n of npcs)if(!swims)assert.ok(Math.hypot(n.x-a.x,n.z-a.z)>a.roam+.8)
  if(!['hare','fallow','buck','mallard','duck'].includes(a.kind))assert.ok(spawns.every(s=>Math.hypot(s.x-a.x,s.z-a.z)>=17),a.kind)
 }
 const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)<a.roam+b.roam
 for(const [i,a] of flock.entries())for(let j=i+1;j<Math.min(flock.length,i+40);j++)assert.ok(!near(a,flock[j]),`${a.kind} ${flock[j].kind}`)
})
test('Each animal is one skinned body with a lighter copy for the distance',()=>{
 for(const [kind,{family}] of Object.entries(breeds)){
  const close=wildlife(kind,family),far=wildlife(kind,family,true)
  assert.ok(close.joints.every((p,i)=>p.every((v,k)=>Math.abs(v-far.joints[i][k])<.006)),kind)
  assert.ok(close.joints.length<=30&&close.mesh.v.every(Number.isFinite))
  assert.ok(far.mesh.idx.length<close.mesh.idx.length*.8,kind)
  assert.ok(close.mesh.idx.length/3<62000,kind+' '+close.mesh.idx.length/3)
 }
})
