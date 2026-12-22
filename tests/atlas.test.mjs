import test from 'node:test'
import assert from 'node:assert/strict'
import {attach,serialize,newCharacter} from '../server/simulation/character.mjs'
import {chart,ink} from '../shared/world/geography.mjs'
import {local,towns} from '../shared/world/atlas.mjs'
import {bridgePoint,sunSpan,stoneSpan} from '../shared/world/waterways.mjs'
import {ground,height,move,water,deepWater,inside,trees,zone,dist,roads,bounds,width,depth,solid} from '../shared/world.mjs'

test('the seven regions follow the coast, with two sounds and the outlying island',()=>{
 for(const [x,z,id] of [[1536,788,0],[1066,627,15],[270,815,13],[448,610,14],[384,371,8],[342,148,17],[1494,302,16],[1714,113,16]]){
  assert.equal(zone(...chart(x,z)),id)
  assert(ground(...chart(x,z))>water)
 }
 for(const p of [[108,62],[420,233],[668,326],[1138,201],[675,875],[1524,551],[1764,208]]){
  assert(ground(...chart(...p))<deepWater,p.join(','))
 }
 const dry=chart(1536,788)
 assert.deepEqual(ink(...dry),[1536,788])
 assert.equal(inside(bounds.west-1,0),false)
 assert.equal(inside(0,bounds.south+1),false)
 let metres=0
 for(const line of roads)for(let i=1;i<line.length;i++)metres+=Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1])
 assert(width/depth>1.7&&metres>30000)
})
test('real cliffs on the plains and old growth in the central forest',()=>{
 let high=0,west=0,starter=0
 for(let x=bounds.west;x<bounds.east;x+=11)for(let z=bounds.north;z<bounds.south;z+=11){
  const y=ground(x,z),region=zone(x,z)
  if(region===17)high=Math.max(high,y)
  if(region===14)west=Math.max(west,y)
  if(region===4)starter=Math.max(starter,y)
 }
 assert(high>100&&west>59&&starter>40)
 const byZone=id=>trees.filter(t=>zone(t.x,t.z)===id)
 const forest=byZone(15),grass=byZone(14)
 assert(forest.filter(t=>t.s>2.6&&!t.pine).length>120)
 const mean=list=>list.reduce((v,t)=>v+t.s,0)/list.length
 assert(mean(forest)>mean(grass)*1.13)
})
test('both stone bridges have clear parapets, submerged arches and a way back after a fall',()=>{
 for(const b of [stoneSpan,sunSpan]){
  for(let i=2;i<2*b.half-1;i+=.75){
   const d=i-b.half
   for(const a of [-b.halfWidth+1.04,0,b.halfWidth-1.04]){
    const [x,z]=bridgePoint(b,d,a)
    assert(!solid(x,z)&&height(x,z)>=ground(x,z)-.009,b.id+' deck at '+i)
    if(i>24&&i<2*b.half-24)assert(ground(x,z)<water)
   }
  }
  for(const s of [-1,1])for(const direction of [-1,1]){
   const [x,z]=bridgePoint(b,0,s*(b.halfWidth+4))
   assert(ground(x,z)>deepWater&&ground(x,z)<water)
   const p={x,z},[u,v]=bridgePoint(b,direction*(b.half+2),s*(b.halfWidth+4))
   move(p,u-x,v-z)
   assert(dist(p,{x:u,z:v})<.05,b.id+' recovery')
  }
 }
})
test('old positions migrate to the corresponding settlement once, keeping progress',()=>{
 for(const [id,x,z] of [['rose',49,-440],['silk',438,-6],['wren',-622,-166],['frost',19,-201],['reed',16,448]]){
  const saved={...newCharacter('Oriel',2,1),mapRevision:5,x,z,rooftop:1,level:12,coins:443,done:['toll','wood'],active:{river:[0]},attuned:['way_haven','way_'+id]}
  const p=attach(saved,'p1',()=>{})
  assert(p.relocated&&dist(towns[id],p)<4)
  assert.equal(p.lift,0)
  for(const k of ['active','done','coins','level','attuned'])assert.deepEqual(p[k],saved[k])
  const [u,v]=local(id,1,1)
  Object.assign(p,{x:u,z:v})
  const next=attach(JSON.parse(serialize(p)),'p1',()=>{})
  assert(!next.relocated&&dist(next,p)===0)
 }
})
