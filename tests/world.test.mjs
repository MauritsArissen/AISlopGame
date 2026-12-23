import {overlaps,footprint} from '../shared/world/plan.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from './fixture.mjs'
import {serialize,attach} from '../server/simulation/character.mjs'
import {roads,bridges,bridgeAt,solid,ground,height,water,zone,zones,waystones,trees,rocks,width,depth,
 spawns,bosses,landmarks,nodes,npcs,buildings,pathDistance,settlements,dist,bridgePoint,vault} from '../shared/world.mjs'

test('every road has a continuous dry route including the full width of every crossing',()=>{
 const crossed=new Set()
 for(const path of roads)for(let i=1;i<path.length;i++){
  const [a,b]=path[i-1],[x,z]=path[i]
  const steps=Math.ceil(Math.hypot(x-a,z-b)*4)
  for(let n=0;n<=steps;n++){
   const u=a+(x-a)*n/steps,v=b+(z-b)*n/steps
   const span=bridgeAt(u,v)
   if(span)crossed.add(span)
   assert(height(u,v)>water,'Drowned road at '+[u,v])
   assert(!solid(u,v,.6),'Blocked road at '+[u,v])
  }
 }
 assert.equal(crossed.size,bridges.length)
 for(const b of bridges){
  for(let i=-b.half-1;i<b.half+1;i+=.25)for(const s of [-1,-.5,0,.5,1]){
   const [x,z]=bridgePoint(b,i,s*(b.halfWidth-(b.stone?.9:.59)))
   assert(height(x,z)>water&&!solid(x,z),'Blocked bridge at '+[x,z])
  }
 }
})
test('new districts have inhabitants, hunt sites and dry accessible waystones',()=>{
 assert(width>=4800&&depth>=2688)
 assert.equal(waystones.length,settlements.length)
 const cells=zones.map(()=>({hunt:0,resources:0,landmark:0}))
 for(const [key,all] of [['hunt',spawns],['resources',nodes],['landmark',landmarks]]){
  for(const p of all)cells[zone(p.x,p.z)][key]++
 }
 // Tollgrave keeps its own company behind a door. See delve.test.mjs.
 for(const [i,s] of cells.entries())if(i>0&&i!==vault.index){
  assert(s.hunt>=8&&s.resources>=2,zones[i][0]+' '+JSON.stringify(s))
 }
 assert.equal(bosses.length,spawns.filter(a=>bosses.includes(a.type)).length)
 for(const a of waystones){
  assert(!solid(a.x,a.z)&&ground(a.x,a.z)>water)
  assert(npcs.some(p=>dist(p,a)<20))
 }
})
test('tree trunks, broad canopies and mining outcrops clear main roads, homes and quest objects',()=>{
 for(const t of trees){
  assert(pathDistance(t.x,t.z)>2.7+t.s*(t.pine?1.69:2.54))
  for(const [,x,z,q,w,d] of buildings){
   assert(!overlaps(footprint(x,z,q,w,d),t.x,t.z,1.65*t.s),'Roof at '+[x,z])
  }
 }
 for(const p of [...trees,...rocks]){
  assert(ground(p.x,p.z)>water&&!bridgeAt(p.x,p.z,1.5))
  for(const n of [...npcs,...landmarks,...waystones])assert(dist(n,p)>1.4,'Crowded '+n.name)
 }
 for(const p of nodes.filter(v=>v.kind==='fish')){
  const [x,z]=p.bank
  assert(!solid(x,z)&&ground(x,z)>water)
  assert(!bridgeAt(p.x,p.z,4))
 }
})
test('attunement requires physical discovery, persists, and travel checks both endpoints and cooldown',()=>{
 const {add,place,send,realm,tick}=fixture()
 const p=add(),first=waystones[0],last=waystones.at(-1)
 send(p,'discover',{id:last.id})
 assert.deepEqual(p.attuned,[first.id])
 place(p,first)
 const jump=(from,to)=>send(p,'travel',{from:from.id,id:to.id,x:0,z:0})
 jump(first,last)
 assert.equal(p.warp,0)
 place(p,last)
 p.combat=1
 send(p,'discover',{id:last.id})
 assert(!p.attuned.includes(last.id))
 tick(1.05)
 send(p,'discover',{id:last.id})
 send(p,'discover',{id:last.id})
 assert.deepEqual(p.attuned,[first.id,last.id])
 jump(first,last)
 assert.equal(p.warp,0)
 p.combat=2
 jump(last,first)
 assert.equal(p.warp,0)
 tick(2.1)
 jump(last,first)
 assert.equal(p.warp,1)
 assert(dist(p,first)<2&&!solid(p.x,p.z))
 jump(first,last)
 assert.equal(p.warp,1)
 const restored=attach(JSON.parse(serialize(p,100)),'r',()=>{},1100)
 assert.deepEqual(restored.attuned,p.attuned)
 assert(restored.waypoint>16&&restored.waypoint<18)
 tick(19)
 jump(first,last)
 assert.equal(p.warp,2)
 assert(dist(p,last)<2&&!solid(p.x,p.z))
 assert.equal(realm.players.size,1)
})
