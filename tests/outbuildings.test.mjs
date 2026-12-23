import test from 'node:test'
import assert from 'node:assert/strict'
import {outbuildings,works,manner} from '../shared/world/outbuildings.mjs'
import {footprint,localPoint,separated,overlaps} from '../shared/world/plan.mjs'
import {buildings,rooms,npcs,waystones,landmarks,nodes,spawns,settlements,ground,pathDistance,streetEdge,solid,indoors,lineOfSight} from '../shared/world.mjs'
import {outbuilding,rotor} from '../tools/art/world/outbuildings/index.mjs'

const near=(a,b,r)=>Math.hypot(a.x-b.x,a.z-b.z)<r
const parts=a=>works[a.kind].parts.map(([u,v,w,d,h,,turn=0])=>{const p=localPoint(a,u,v);return {...footprint(p.x,p.z,a.q+turn,w,d),h}})

test('every settlement has yards of its own and a building no other village shares',()=>{
 const homes={}
 for(const a of outbuildings)(homes[a.kind]??=new Set()).add(a.town)
 for(const t of settlements){
  const kinds=new Set(outbuildings.filter(a=>near(a,t,t.r+9)).map(a=>a.kind))
  assert(kinds.size>=4,t.id+' has only '+[...kinds])
  if(t.id!=='haven')assert([...kinds].some(k=>homes[k].size===1)||['fox','reed'].includes(t.id),t.id+' has nothing of its own')
 }
 assert.deepEqual(Object.keys(works).filter(k=>!homes[k]),[],'A shape nobody ever built')
 for(const id in manner)assert(settlements.some(t=>t.id===manner[id]))
})

test('sheds and chapels leave people, doors, lanes and gathering sites alone',()=>{
 for(const a of outbuildings){
  const label=a.kind+' in '+a.town,shapes=parts(a)
  for(const p of shapes){
   assert(Math.abs(ground(p.x,p.z)-ground(a.x,a.z))<.5,label+' floats')
   for(const [kind,x,z,q,w,d] of buildings)if(near(a,{x,z},40))assert(separated(p,footprint(x,z,q,w,d),.3),label+' in the wall of a '+kind)
   for(const o of [...npcs,...waystones,...landmarks,...nodes,...spawns,...rooms.map(r=>r.approach)])if(near(a,o,20))assert(!overlaps(p,o.x,o.z,.8),label+' stands on '+(o.id||o.kind||o.type||'a doorstep'))
   for(const [i,j] of [[-1,-1],[1,-1],[-1,1],[1,1],[0,0]]){
    const [c,s]=p.axis||[1,0],u=i*p.w/2,v=j*p.d/2,x=p.x+c*u+s*v,z=p.z-s*u+c*v
    assert(pathDistance(x,z)>2.2,label+' on the road')
    assert(streetEdge(x,z)>-.05,label+' in the lane')
   }
  }
  for(const b of outbuildings)if(b!==a&&near(a,b,24))for(const p of shapes)for(const q of parts(b))assert(separated(p,q,.4),label+' touches '+b.kind)
  const door=localPoint(a,0,a.d/2+1.6)
  assert(!solid(door.x,door.z)&&!indoors(door.x,door.z),label+' opens onto a wall')
 }
})

test('a wall stops a spell, an open shed does not',()=>{
 const barn=outbuildings.find(a=>a.kind==='barn'),shed=outbuildings.find(a=>a.kind==='flightdeck')
 const across=(a,v,u)=>[localPoint(a,-u,v),localPoint(a,u,v)]
 assert(!lineOfSight(...across(barn,0,7)))
 assert(lineOfSight(...across(shed,0,4.5)))
})

test('the sculptures are whole, lit and as wide as the space they reserve',()=>{
 const seen=new Set()
 for(const a of outbuildings){
  const id=a.kind+a.town
  if(seen.has(id))continue
  seen.add(id)
  const {v,idx}=outbuilding(a)
  assert(v.every(Number.isFinite),id)
  assert(idx.length/3>1200&&idx.length/3<29000,id+' has '+idx.length/3+' faces')
  let top=0,reach=0
  for(let i=0;i<v.length;i+=14){top=Math.max(top,v[i+1]);reach=Math.max(reach,Math.abs(v[i])-a.w/2,Math.abs(v[i+2])-a.d/2)}
  assert(reach<1.55,id+' leans '+reach.toFixed(2)+' m over its plot')
  assert(top>a.height*.55&&top<a.height*1.35,id+' is '+top.toFixed(1)+' m high')
  const wheel=rotor(a)
  if(wheel){const m=wheel.build();assert(m.v.length&&m.v.every(Number.isFinite),id);assert(wheel.spin>0)}
 }
})
