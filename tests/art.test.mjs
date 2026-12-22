import test from 'node:test'
import assert from 'node:assert/strict'
import {items} from '../shared/content.mjs'
import {buffs} from '../shared/classes.mjs'
import {checkArtwork,iconIndex} from '../tools/art/icons.mjs'
import {encode,Cage} from '../tools/art/render/cage.mjs'
import {outfit} from '../tools/art/models/people/identity.mjs'
import {bodyBind,sculptBody} from '../tools/art/models/people/body.mjs'
import {sculptHorse,horseBind} from '../tools/art/models/destrier.mjs'

test('every item, including all dyed starter appearances, owns its icon',()=>{
 checkArtwork(items,buffs)
 assert.equal(iconIndex(items).size,Object.keys(items).length+3)
 assert.throws(()=>iconIndex({...items,copy:items.crown??items.regent}),/Shared icon/)
 assert.throws(()=>iconIndex({...items,copy:{icon:15,sheet:'supplies'}}),/Shared icon/)
 assert.throws(()=>iconIndex({copy:{icon:36}}),/invalid icon/)
 assert.throws(()=>iconIndex({copy:{icon:0,sheet:'unknown'}}),/unknown sheet/)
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

function closed(surface,bind,required){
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
 assert(blends>surface.v.length*.3)
 for(const joint of required)assert(active.has(joint),'unused joint '+joint)
 for(const inv of bind)assert(inv.every(Number.isFinite))
}
test('all player and horse bodies are continuous from the face to the toes',()=>{
 for(let i=0;i<8;i++){
  const a=outfit({c:i%4,style:i>>2})
  closed(sculptBody(a),bodyBind(a),[1,2,3,7,10,14,24,25,26,27])
 }
 closed(sculptHorse(),horseBind(),[0,1,2,3,7,9,11,12,13,16,19])
})
