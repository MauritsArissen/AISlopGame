import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from './fixture.mjs'
import {tickPost,nearbyPost} from '../server/simulation/post.mjs'
import {CLASSES} from '../shared/classes.mjs'
import {quests,destinations,ready} from '../shared/content.mjs'
import {attach,newCharacter,serialize} from '../server/simulation/character.mjs'
import {buildings,rooms,npcs,waystones,furniture,lamps,barrels,barrelShape,
 fences,railSpacing,solid,trees,spawns,ground,pathDistance,streetEdge,indoors,
 roofAt,lineOfSight,dist,start,move,markets,nodes,walkers} from '../shared/world.mjs'
import {footprint,separated,overlaps,localPoint,onPlan} from '../shared/world/plan.mjs'
import {crownRadius} from '../shared/world/flora.mjs'
import {lanes} from '../shared/world/bellhaven/layout.mjs'
import {blockedPath} from '../shared/world/footprints.mjs'
import {landing} from '../tools/art/world/bellhaven/landing.mjs'
import {pasture} from '../tools/art/models/stable.mjs'
import {paddock} from '../shared/world/bellhaven/grounds.mjs'
import {aboard} from '../shared/world/bellhaven/quay.mjs'
import {height,platformAt,water,landmarks} from '../shared/world.mjs'
import {courtyard} from '../tools/art/world/bellhaven/yards.mjs'
import {carillon,firstBell,hand} from '../tools/art/world/bellhaven/carillon.mjs'
import {floor,upper,wall} from '../tools/art/world/homes.mjs'

const inTown=p=>Math.hypot(p.x,p.z)<75
const houses=rooms.filter(r=>r.plot)
const plans=buildings.filter(([,x,z])=>inTown({x,z})).map(([k,x,z,q,w,d])=>({...footprint(x,z,q,w,d),k}))
const props=[
 ...furniture,
 ...barrels.map(([x,z])=>{const s=barrelShape(x,z);return ['cask',x,z,s.w,s.w,s.h,0]}),
 ...lamps.filter(([x,z])=>inTown({x,z})).map(([x,z])=>['lamp',x,z,.48,.48,4,0]),
 ...fences.map(([x,z,n,dx,dz])=>{
  const r=(n-1)*railSpacing/2
  return ['rail',x+dx*r,z+dz*r,r*2+.18,.2,1.22,Math.atan2(-dz,dx)*2/Math.PI]
 })
].map(([k,x,z,w,d,h,q=0])=>({...footprint(x,z,q,w,d),k,h}))
function perimeter(b,fn){
 for(let side=0;side<4;side++){
  const n=Math.ceil((side%2?b.d:b.w)/.12),s=side<2?1:-1
  for(let i=0;i<=n;i++){
   const k=i/n-.5
   fn(localPoint({...b,q:0},s*b.w*(side%2?.5:k),s*b.d*(side%2?k:.5)))
  }
 }
}

test('Bellhaven streets are clear from kerb to kerb, including angled tables, signs and canopies',()=>{
 assert(Object.keys(lanes).length>=10)
 for(const [i,p] of props.entries()){
  const label=p.k+' at '+[p.x,p.z]
  for(const a of plans)assert(separated(a,p,.18),label+' touching '+a.k)
  for(const a of props.slice(i+1))assert(separated(a,p,.065),label+' touching '+a.k)
  for(const n of [...npcs,...waystones])assert(!overlaps(p,n.x,n.z,n.room?1.18:1.72),label+' in front of '+n.id)
  perimeter(p,b=>{
   assert(pathDistance(b.x,b.z)>2.86,label+' on the road')
   assert(streetEdge(b.x,b.z)>.19,label+' on the footpath')
   assert(Math.abs(ground(b.x,b.z)-ground(p.x,p.z))<.047,label+' not seated')
  })
 }
 for(const p of nodes.filter(v=>inTown(v)&&!v.bank)){
  assert(pathDistance(p.x,p.z)>3.4&&streetEdge(p.x,p.z)>.83,'Gathering site on a lane '+p.kind)
  assert(!solid(p.x,p.z,.8))
 }
 const green=trees.filter(inTown)
 assert(green.length>=35)
 for(const t of green){
  const r=crownRadius(t.s,t.pine,t.variant)
  assert(pathDistance(t.x,t.z)>r+2.77&&streetEdge(t.x,t.z)>r)
 }
 assert(!spawns.some(inTown))
})

test('door, room, roof, wall sweep and line of sight share the same local coordinates',()=>{
 assert(houses.length>=20)
 assert.equal(new Set(houses.map(r=>r.title)).size,houses.length)
 assert(houses.filter(r=>!Number.isInteger(r.q)).length>=18)
 assert(new Set(houses.map(r=>r.shape)).size>=8)
 for(const r of houses){
  const p={...r.approach}
  const wall=localPoint(r,r.w/2+1,0)
  assert.equal(indoors(p.x,p.z),undefined)
  assert(!blockedPath(p,r.x,r.z,.37),r.title)
  move(p,r.x-p.x,r.z-p.z)
  assert.equal(indoors(p.x,p.z),r)
  assert(blockedPath(p,wall.x,wall.z,.37),r.title)
  assert(!lineOfSight(p,wall))
  for(let i=0;i<32;i++){
   const u=(r.w/2-.4)*Math.cos(i*.641),v=(r.d/2-.4)*Math.sin(i*.641)
   const {x,z}=localPoint(r,u,v),q=onPlan(r,x,z)
   assert(Math.hypot(u-q.u,v-q.v)<1e-10)
   assert.equal(roofAt(x,z)?.room,r.id)
   assert(Math.abs(ground(x,z)-ground(r.x,r.z))<.001,r.title)
  }
 }
})

test('the first view and walks from the square reach real people without guessing through scenery',()=>{
 const keeper=npcs.find(n=>n.id==='orrin')
 for(const n of [keeper,...npcs.filter(n=>n.id==='ness'||n.id==='mira')]){
  assert(lineOfSight(start,n),n.id)
 }
 assert(!blockedPath(start,keeper.x,keeper.z,.42))
 for(const n of npcs.filter(inTown)){
  assert(!solid(n.x,n.z,.81),n.id)
  if(!n.room)continue
  const r=rooms[n.room-1]
  assert.equal(indoors(n.x,n.z),r)
  assert(lineOfSight(r.approach,n),n.id)
  assert(lineOfSight(r,n),n.id)
  assert(!blockedPath(r,n.x,n.z,.44),n.id)
 }
 for(const m of markets.filter(inTown)){
  const clerk=npcs.find(n=>dist(n,m.stand)<.01)
  assert(clerk,m.kind)
  assert(lineOfSight(localPoint(m,0,m.d/2+2.51),clerk),clerk.id)
 }
})

test('the survey chooses exactly the school for each character and only credits a real visit',()=>{
 const {add,place,send}=fixture()
 const all=npcs.filter(n=>n.trainer!=null)
 // Two schools closed. Their old teachers now give a second class in another.
 assert.equal(new Set(all.map(n=>n.trainer)).size,CLASSES.length)
 assert.equal(new Set(all.map(n=>n.room)).size,all.length)
 for(const teacher of all){
  const p=add(teacher.name.split(' ')[0],teacher.trainer)
  place(p,'mira')
  send(p,'accept',{id:'here',npc:'mira'})
  place(p,'ness')
  send(p,'talk',{npc:'ness'})
  const other=all.find(n=>n.trainer!==teacher.trainer)
  place(p,other)
  send(p,'talk',{npc:other.id})
  send(p,'talk',{npc:teacher.id})
  assert.deepEqual(p.active.here,[1,0])
  // The map points to the nearest teacher of the class.
  const goals=destinations(p,quests.here)
  assert.equal(goals.length,1)
  assert.equal(goals[0].trainer,teacher.trainer)
  place(p,teacher)
  send(p,'talk',{npc:teacher.id})
  assert(ready(p,quests.here))
  place(p,'min')
  send(p,'turnin',{id:'here',npc:'min'})
  assert(p.done.includes('here'))
 }
})

test('the rebuilt town does not move v0.8 adventurers elsewhere on the continent',()=>{
 for(const r of rooms.filter(r=>r.id>20)){
  const saved={...newCharacter('Ellery',1,0),x:r.x,z:r.z,level:6,coins:141,rooftop:r.id-8,mapRevision:6}
  const p=attach(saved,'pilot',()=>{})
  assert.equal(dist(p,saved),0)
  assert(Math.abs(p.lift+ground(p.x,p.z)-roofAt(p.x,p.z).top)<.01)
  assert.equal(p.coins,141)
  const again=attach(JSON.parse(serialize(p)),'return',()=>{})
  assert.equal(p.lift,again.lift)
 }
 const r=houses[0],back=localPoint(r,0,-r.d/2+.1)
 const p=attach({...newCharacter('Levin',1,0),...back,mapRevision:6},'return',()=>{})
 assert(p.relocated&&!solid(p.x,p.z)&&dist(p,back)<4)
})

test('each school and town landmark compiles to a finite mesh with valid indexed triangles',()=>{
 function valid(mesh){
  assert(mesh.idx.length>300&&mesh.idx.length%3===0)
  assert(mesh.v.length%14===0&&mesh.v.every(Number.isFinite))
  for(const i of mesh.idx)assert(Number.isInteger(i)&&i>=0&&i*14<mesh.v.length)
 }
 for(const m of [carillon(),firstBell(),hand(false),hand(true),landing()])valid(m)
 for(const r of houses){valid(upper(r));valid(wall(r,true));valid(wall(r,false,true));valid(floor(r))}
 for(const kind of new Set(furniture.map(f=>f[0]))){
  const m=courtyard(kind)
  if(m)valid(m)
 }
})

test('neighbours walk door to door, pause at both ends and stay clear of shopkeepers',()=>{
 const {realm}=fixture()
 assert(walkers.length>=6)
 const visited=new Set()
 const previous=new Map()
 for(const n of walkers){
  assert(n.directions.length===2&&n.directions.every(id=>npcs.some(o=>o.id===id)))
  assert(!solid(n.x,n.z,.5))
  previous.set(n.id,{x:n.x,z:n.z})
 }
 for(let frame=0;frame<20*176;frame++){
  tickPost(realm,.05)
  const people=[...realm.rounds.values()]
  for(const [i,n] of people.entries()){
   const from=previous.get(n.id)
   if(n.wait>0&&n.direction===-1)visited.add(n.id)
   assert(dist(from,n)<=n.pace*.05+.001,n.id)
   if(n.moving){
    assert(!solid(n.x,n.z,.414),n.id+' walked through furniture')
    move(from,n.x-from.x,n.z-from.z)
    assert(dist(from,n)<.001,n.id+' could not walk to '+[n.x,n.z])
    assert(!npcs.some(o=>dist(o,n)<1.17),n.id+' walked into a shopkeeper')
   }
   for(const other of people.slice(i+1))assert(dist(n,other)>.93,n.id+' collides with '+other.id)
  }
 }
 assert.equal(visited.size,walkers.length)
})

test('neighbours give directions in person and resume their round when the visitor leaves',()=>{
 const {realm,add,place,send,tick}=fixture()
 const a=add('Astrid'),b=add('Keir')
 const runner=realm.rounds.get('proof')
 tick(14)
 assert(runner.moving)
 const talk=()=>send(a,'talk',{npc:runner.id})
 talk()
 assert(!runner.customer)
 place(a,runner);place(b,runner)
 const spot={x:runner.x,z:runner.z}
 talk();tick(2)
 assert.equal(runner.customer,a.id)
 assert.equal(dist(spot,runner),0)
 assert.deepEqual(nearbyPost(realm,a),nearbyPost(realm,b))
 assert(nearbyPost(realm,a).find(([id,,,angle,moving])=>id===runner.id&&Number.isFinite(angle)&&!moving))
 const before=a.coins
 send(a,'sell',{id:'bread',npc:runner.id})
 assert.equal(a.coins,before)
 place(a,{x:219,z:44});tick(2)
 assert(!nearbyPost(realm,a).some(([id])=>id===runner.id))
 assert(dist(runner,spot)>1)
})

test('bare horses and their bent necks fit between the paddock rails and hay',()=>{
 assert.equal(paddock.length,2)
 const horses=[]
 for(const horse of paddock){
  const {x,z,q,coat,size:k}=horse
  const p=localPoint(horse,0,.182*k),b=footprint(p.x,p.z,q,1.08*k,2.911*k)
  for(const other of [...plans,...props,...horses])assert(separated(b,other,.178),coat+' crowds '+other.k)
  horses.push(b)
  assert(solid(x,z))
  perimeter(b,a=>assert(Math.abs(ground(a.x,a.z)-height(x,z))<.003))
  const m=pasture(coat),frames=new Set()
  assert(m.v.every(Number.isFinite)&&m.idx.length>50000)
  for(let i=12;i<m.v.length;i+=14){
   let id=m.v[i]
   if(m.v[i+1]>=0)frames.add(id)
   else for(let j=0;j<4;j++)frames.add(id>>(5*j)&31)
  }
  for(const joint of [0,1,11,12,13,16,17,18,19,20,21,28,29])assert(frames.has(joint),coat+' joint '+joint)
  for(const joint of [22,23])assert(!frames.has(joint),'Hanging reins on a loose horse')
 }
})

test('cross the quay and gangway on foot both ways with a clear bank to fish from',()=>{
 const path=[[-27,-5],[-33.542,-5],[-33.542,-8.589],[-38.125,-8.589],[-38.125,-11.751]]
 const here={x:path[0][0],z:path[0][1]}
 for(const [x,z] of path.slice(1).concat(path.slice(0,-1).reverse())){
  move(here,x-here.x,z-here.z)
  assert(dist(here,{x,z})<.001,'Blocked at '+JSON.stringify(here))
  assert.equal(height(x,z),x===-27?0:.125)
 }
 for(const v of nodes.filter(v=>v.bank)){
  assert(!platformAt(v.x,v.z),'Fishing pool under boards')
 }
 const pool=nodes.find(n=>n.bank&&dist(n,{x:-36.84,z:-5})<.1)
 assert(pool&&height(pool.x,pool.z)<water)
 const [x,z]=pool.bank
 assert(!solid(x,z)&&height(x,z)===.125&&lineOfSight({x,z},pool))
 // A wider route for the guide must fit too.
 for(let x=-38;x<=-33;x++)assert(!solid(x,-9,.56))
 for(let z=-12;z<=-9;z++)assert(!solid(-38,z,.56))
})

test('only a passenger on the wherry can read the ticket and follow the fare to Thimble',()=>{
 const {add,place,send,messages}=fixture(),p=add()
 const ticket=landmarks.find(n=>n.id==='passage')
 assert(aboard(ticket.x,ticket.z))
 p.done.push('here','address','eaten')
 place(p,'mira')
 send(p,'accept',{id:'fare',npc:'mira'})
 const inspect=id=>send(p,'visit',{id})
 place(p,{x:ticket.x,z:-9})
 inspect('passage')
 assert.match(messages(p).at(-1).text,/gangplank/)
 assert(!ready(p,quests.fare))
 place(p,ticket);inspect('passage')
 assert.match(messages(p).at(-1).text,/horseshoe/)
 assert(ready(p,quests.fare))
 place(p,'lark');send(p,'turnin',{id:'fare',npc:'lark'})
 send(p,'accept',{id:'stowaway',npc:'lark'})
 place(p,landmarks.find(n=>n.id==='slippers'));inspect('slippers')
 assert.deepEqual(p.active.stowaway,[0,1])
 assert.match(messages(p).at(-1).text,/felt slippers/)
})
