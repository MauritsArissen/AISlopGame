import test from 'node:test'
import assert from 'node:assert/strict'
import {items} from '../shared/content.mjs'
import {beasts,npcs,couriers,walkers} from '../shared/world.mjs'
import {orders} from '../tools/art/models/people/orders.mjs'
import {wildlife} from '../tools/art/models/wild/index.mjs'
import {projector} from '../tools/art/render/drape.mjs'
import {buffs} from '../shared/classes.mjs'
import {checkArtwork,iconIndex} from '../tools/art/icons.mjs'
import {encode,Cage} from '../tools/art/render/cage.mjs'
import {outfit} from '../tools/art/models/people/identity.mjs'
import {bodyBind,sculptBody} from '../tools/art/models/people/body.mjs'
import {sculptHorse,horseBind} from '../tools/art/models/destrier.mjs'

test('every item, including all dyed starter appearances, owns its icon',()=>{
 checkArtwork(items,buffs)
 assert.equal(iconIndex(items).size,Object.keys(items).length+6)
 assert.throws(()=>iconIndex({...items,copy:items.crown??items.regent}),/Shared icon/)
 assert.throws(()=>iconIndex({...items,copy:{icon:15,sheet:'supplies'}}),/Shared icon/)
 assert.throws(()=>iconIndex({copy:{icon:36}}),/invalid icon/)
 assert.throws(()=>iconIndex({copy:{icon:0,sheet:'unknown'}}),/unknown sheet/)
})

test('every resident and courier uses an authored model and the postal uniform is distinct',()=>{
 const cast=[...npcs,...couriers,...walkers]
 assert.equal(new Set(cast.map(n=>n.id)).size,cast.length)
 assert.equal(new Set(cast.map(n=>n.name)).size,cast.length)
 // Everybody on a round has a load, and the Lychwarden never puts down her lamp.
 const laden=new Set([...walkers.map(n=>n.id),'sabeth'])
 for(const n of cast){
  const character=outfit({c:n.c,npc:n.face})
  assert.equal(character.id,n.face,n.name)
  assert.equal(!!character.carry,laden.has(n.id),n.name)
  assert.equal(character.job==='courier',couriers.includes(n),n.name)
 }
})

test('clothes inherit the point of contact and barycentric skin weights from either side',()=>{
 const points=[[1,1,-1],[3,1,-1],[1,1,1]]
 const s={v:points.map((pos,i)=>({pos,normal:[0,-1,0],weights:{[2+i]:1}})),faces:[{vertices:[0,1,2],group:'neck'}]}
 const ray=projector(s,g=>g==='neck')
 for(const d of [-1,1]){
  const h=ray([1.5,1+d,-.75],[0,-3*d,0])
  assert.deepEqual(h.weights,{2:.625,3:.25,4:.125})
  assert.deepEqual(h.offset(.015),[1.5,.985,-.75])
 }
 assert.throws(()=>ray([4,.4,0],[0,1,0]),/Missing clothing contact/)
})

test('blended influences survive the f32 vertex buffer and WGSL unpack',()=>{
 for(const influences of [{0:1},{3:.3,5:.7},{25:.4,11:.3,13:.2,27:.1},{7:.52,21:.26,2:.15,0:.07}]){
  const [ids,packed]=encode(influences).map(Math.fround)
  const sum=-packed-1,w=[sum&255,sum>>8&255,sum>>16&255]
  w.push(255-w[0]-w[1]-w[2])
  assert(w.every(x=>x>=0))
  for(let i=0;i<4;i++)if(w[i])assert(Math.abs(w[i]/255-influences[ids>>i*5&31])<.006)
 }
 const hole=new Cage()
 hole.face([[0,0,0],[1,0,0],[0,1,0]].map(p=>hole.vertex(p)),'tear')
 assert.throws(()=>hole.finish(),/open/)
})

function closed(surface,bind,required,rigid=false){
 const {corners,edges}=surface.topology()
 assert.equal(corners.length-edges.size+surface.faces.length,2)
 const active=new Set()
 let blends=0
 for(const {normal,binding:[ids,w]} of surface.v){
  assert(Math.abs(Math.hypot(...normal)-1)<1e-4)
  assert(w<0)
  if(w<-256)blends++
  for(let k=0;k<4;k++){
   const j=ids>>k*5&31
   active.add(j)
   assert(j<bind.length)
  }
 }
 assert(rigid||blends>surface.v.length*.3)
 for(const joint of required)assert(active.has(joint),'unused joint '+joint)
 for(const inv of bind)assert(inv.every(Number.isFinite))
}
test('all player and horse bodies are continuous from the face to the toes',()=>{
 for(let i=0;i<8;i++){
  const a=outfit({c:i%4,style:i>>2})
  closed(sculptBody(a),bodyBind(a),[1,2,3,7,10,14,24,25,26,27,28,29])
 }
 closed(sculptHorse(),horseBind(),[0,1,2,3,7,9,11,12,13,16,19,24,25,26,27])
})


test('every wild animal and miniature has a continuous weighted body and a working skeleton',()=>{
 const pack=[0,1,2,4,7,10,13,14,16,17,18,19]
 const paws=Array.from({length:15},(_,j)=>j).concat(17)
 const required={
  12:pack,13:pack,
  16:[0,1,2,3,4,5,6,7,8,9,10,11,12,14,23,24],
  17:Array.from({length:26},(_,j)=>j),
  18:pack,
  19:[0,1,2,3,4,5,10,11,12,13,14,15,16,17,18,19,20,21],
  20:[1,2,3,7,10,14,18,19],
  21:[1,2,3,7,10,14,15,16,19],
  22:[1,2,3,4,5,6,7,23,24],
  23:[1,4,7,10,13,16,19],
  24:[1,3,4,8,12,16,18,19],
  25:[1,2,3,7,10,14,15,16,19],
  26:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,17],
  27:[0,1,18],
  28:[...paws,15,16,18,19],29:[...paws,15,16,18,19],30:[...paws,15,16,18,19],
  31:[...paws,15,16],32:[...paws,15,16,21],33:[...paws,18,19],
  34:[0,1,2,3,4,5,6,7,14,17]
 }
 // Under Tollgrave most wear a frock to the floor. Its knees are in the
 // skin and the feet are separate, a bell has no arms and a candle no legs.
 const torso=[0,1,2,17],arms=[3,4,5,6,7,8],frock=[...torso,...arms,9,10,12,13]
 const company={mourner:frock,acolyte:frock,bearer:frock,votive:torso}
 // The wardens are modelled in clay and have a test of their own.
 const clay=['tallow','sexton','unrung']
 // The drowned and the forsworn are bare bones in armour. Bone doesn't bend.
 const bones=['squire','oarsman','halfgone']
 for(const [id,[,family]] of Object.entries({...beasts,spirit:['',12]})){
  if([14,15].includes(family)){assert(orders[id]);continue}
  if(clay.includes(id))continue
  for(const young of (['wolf','boar','ram'].includes(id)?[false,true]:[false])){
   const {sculpture,mesh,joints,bind}=wildlife(id,family,young)
   closed(sculpture,bind,bones.includes(id)?[0,1]:company[id]||required[family],bones.includes(id))
   assert.equal(joints.length,bind.length)
   assert(bind.length<=30&&joints.flat().every(Number.isFinite))
   assert(mesh.idx.length>500&&mesh.v.every(Number.isFinite))
  }
 }
})

// The wardens of Tollgrave stand several times the height of a hero and are
// looked at from close by. Every lump of clay has to be watertight, bend with
// its neighbours and leave no joint without anything to move.
test('the wardens are closed sculptures on a complete skeleton',()=>{
 for(const id of ['tallow','sexton','unrung']){
  const {skins,mesh,joints,bind}=wildlife(id,beasts[id][1])
  assert(bind.length<=30&&joints.length===bind.length&&joints.flat().every(Number.isFinite))
  for(const inv of bind)assert(inv.every(Number.isFinite))
  assert(skins.length>1,id+' has no skin')
  const moved=new Set()
  let blends=0,all=0
  for(const {v,faces} of skins){
   const seen=new Map()
   for(const {vertices} of faces)for(let k=0;k<4;k++){
    const [a,b]=[vertices[k],vertices[(k+1)%4]].sort((a,b)=>a-b),key=a*v.length+b
    seen.set(key,(seen.get(key)||0)+1)
   }
   for(const n of seen.values())assert(n%2===0,id+' has a hole in it')
   for(const p of v){
    assert(Math.abs(Math.hypot(...p.normal)-1)<1e-3)
    const [ids,w]=p.binding
    assert(w<0);all++
    if(w<-256)blends++
    for(let k=0;k<4;k++){assert((ids>>k*5&31)<bind.length);if(!k)moved.add(ids&31)}
   }
  }
  // Most of the bell is cast bronze and only turns.
  assert(blends>all*.1,id+' does not bend')
  for(const j of [0,1,2,3,4,5,6,7,8])assert(moved.has(j),id+' has an idle joint '+j)
  assert(mesh.idx.length>90000&&mesh.idx.length<900000&&mesh.v.every(Number.isFinite))
 }
})

test('packed meshes return every settled vertex and select the narrowest safe index width',async()=>{
 const {geometry}=await import('../tools/art/render/packing.mjs')
 const grain=[16384,16384,16384,512,512,512,4096,4096,1024,1024,1024]
 for(const count of [3,129,65536,65537]){
  const width=count<=65536?2:4,size=count*56
  const v=new Float32Array(count*14),bits=new Uint32Array(v.buffer)
  for(let i=0;i<v.length;i++){
   if(i%14<11)v[i]=Math.sin(i*7.1)*(i%5?3:900)
   else bits[i]=Math.imul(i,0x9e3779b9)
  }
  const packed=geometry(v,[0,count-1,1,1,count-1,0])
  assert.equal(packed.readUInt32LE(0),size)
  assert.equal(packed.length,4+size+6*width)
  for(let k=0;k<14;k++)for(let row=0,at=0;row<count;row++){
   let step=0
   for(let b=0;b<4;b++)step|=packed[4+(k*4+b)*count+row]<<b*8
   at=at+(step>>>1^-(step&1))|0
   const want=k<11?Math.fround(Math.round(v[row*14+k]*grain[k])/grain[k]):bits[row*14+k]|0
   if((k<11?at/grain[k]:at)!==want+0)assert.fail('Vertex '+row+' attribute '+k)
  }
  for(let byte=0;byte<width;byte++){
   const expect=[0,count-1,2-count,0,count-2,1-count].map(x=>(x>>>(byte*8))&255)
   const start=4+size+6*byte
   assert.deepEqual([...packed.subarray(start,start+6)],expect)
  }
 }
 assert.throws(()=>geometry(new Float32Array(14*3),[2,3,1]),/Invalid triangle/)
 assert.throws(()=>geometry(new Float32Array(14*3).fill(1e6),[0,1,2]),/packed range/)
})
