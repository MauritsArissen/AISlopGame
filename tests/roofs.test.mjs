import {towns} from '../shared/world/atlas.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {height,rooms,roofs,roofAt,lineOfSight,indoors} from '../shared/world.mjs'
import {supportAt,solidAtFoot} from '../shared/world/footprints.mjs'
import {fixture} from './fixture.mjs'
import {serialize} from '../server/simulation/character.mjs'
import {stronghold} from '../tools/art/world/citadels.mjs'
import {floor} from '../tools/art/world/homes.mjs'

test('Crownfast west walk to cottage tiles, across the ridge, then down into the street',()=>{
 const {tick,add,place,send,realm}=fixture(),p=add()
 const {x,z}=towns.rose
 place(p,{x:x-29,z:z+37.15})
 let seq=0
 function step(x,z,jump=false){
  seq++
  send(p,'move',{seq,x,z,angle:Math.PI,warp:p.warp,steps:[[seq,.05,x,z,jump]]})
  tick(.05)
 }
 for(let i=0;i<22;i++)step(0,-1,!i)
 const surface=()=>roofAt(p.x,p.z)
 const feet=()=>height(p.x,p.z)+p.lift
 assert(p.z<z+31&&p.z>z+30.8)
 assert.equal(p.jump,0)
 assert(Math.abs(feet()-surface().top)<.001)
 assert(!indoors(p.x,p.z,p.lift))
 assert(!lineOfSight(p,{x:p.x,z:p.z}))
 const back=realm.login(JSON.parse(serialize(p)),()=>{})
 assert.equal(back.lift,p.lift)
 realm.logout(back)
 for(let i=0;i<14;i++){
  step(0,-1)
  assert.equal(p.jump,0)
  assert(Math.abs(feet()-surface().top)<.001)
 }
 assert(p.z<z+27)
 for(let i=0;i<17;i++)step(-1,0)
 assert(!surface()&&p.jump>0&&p.lift>2)
 step(0,0)
 tick(1.5)
 assert.equal(p.lift,0)
})
test('roof over every interior has a separate height, blocks sight and preserves the room below',()=>{
 assert(roofs.every(r=>r.levels.length===(r.n+1)*(r.m+1)&&r.levels.every(Number.isFinite)))
 for(const r of rooms){
  const {x,z}=r,floor=height(x,z),roof=roofAt(x,z)
  assert.equal(roof.room,r.id)
  assert(roof.top>floor+r.ceiling)
  assert.equal(supportAt(x,z,floor),floor)
  assert.equal(supportAt(x,z,floor,roof.top+.1),roof.top)
  assert(!solidAtFoot(x,z,floor))
  assert(solidAtFoot(x,z,roof.top-.17))
  assert(!solidAtFoot(x,z,roof.top))
  assert(!lineOfSight({x,z},{x,z,lift:roof.top-floor}))
 }
})
test('a ground-level jump under a roof and reconnect stay inside',()=>{
 const {add,place,tick,send,realm}=fixture(),p=add()
 place(p,{x:20,z:-417})
 send(p,'move',{seq:1,x:0,z:0,jump:true,angle:0})
 tick(.35)
 assert(p.lift>1.4&&p.lift<1.5)
 const back=realm.login(JSON.parse(serialize(p)),()=>{})
 assert.equal(back.lift,0)
 tick(.5)
 assert.equal(p.lift,0)
})
test('tower stone follows measured courses',()=>{
 const {v}=stronghold({kind:'gatepost',w:6.42,d:6.42,height:16})
 const face=5*16*4*14
 const across=Math.hypot(v[face]-v[face+14],v[face+2]-v[face+16])
 const rise=v[face+29]-v[face+1]
 assert(Math.abs((v[face+20]-v[face+6])/across-.349)<.06)
 assert(Math.abs((v[face+7]-v[face+35])/rise-.62)<.01)
 for(let i=1;i<16;i++)assert.equal(v[face+i*56+6],v[face+(i-1)*56+20])
})

// The cloth star sits 3 mm above a runner. Measure the continuous
// face below it, between the floorboards and the stone threshold.
function expectedField({plot,w,d,kind}){
 const count={hours:96,watch:56,sound:84,briar:48}[plot]
 if(count){
  const r=Math.min(w*.217,d*.276)
  return .5*count*r*r*Math.sin(2*Math.PI/count)
 }
 if(['copper','kiln','hide','elm','saddle'].includes(plot))return 4*.042*(d-1.02)
 if(['needle','fletchers'].includes(plot))return 3*4*1.411*d*.112
 if(['key','facet'].includes(plot))return 4*1.455**2
 if(['boat','wort','apiary','lodge'].includes(plot))return 4*.811*1.472
 return 4*(kind==='hall'?2.16:Math.min(w*.193,1.31))*d*.364
}
function checkField(r){
 const {v,idx}=floor(r),id=r.plot||r.id
 let area=0
 for(let i=0;i<idx.length;i+=3){
  const [a,b,c]=idx.slice(i,i+3).map(n=>n*14)
  const high=Math.max(v[a+1],v[b+1],v[c+1])
  if(high<=.0181||high>=.03725)continue
  assert(Math.min(v[a+1],v[b+1],v[c+1])>.0199,id+' inlay intersects the floor')
  const face=((v[c]-v[a])*(v[b+2]-v[a+2])-(v[b]-v[a])*(v[c+2]-v[a+2]))*.5
  assert(face>0,id+' reversed or folded floor band')
  area+=face
 }
 assert(Math.abs(area-expectedField(r))<.001,id+' inlay covers '+area+' square metres')
}

test('each woven runner, split rug, enamel medallion and workshop inlay covers its footprint once',()=>{
 for(const r of rooms)checkField(r)
})
