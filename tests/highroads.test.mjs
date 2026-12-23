import {byTree} from './fixture.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from './fixture.mjs'
import {beasts,camps,spawns,lineOfSight,waystones,trees,rooms,dist,width,depth,inside,landmarks} from '../shared/world.mjs'
import {highlandBeasts,highlandHunts,lodges,districts} from '../shared/world/highroads.mjs'
import {quests} from '../shared/content.mjs'
import {CLASSES} from '../shared/classes.mjs'
import {appearance,styles} from '../shared/appearance.mjs'
import {exposed,windup} from '../server/simulation/encounters.mjs'
import {stun} from '../server/simulation/impact.mjs'
import {costume} from '../tools/art/models/hero.mjs'

test('each high road has a lodge, travel stop, hunting ground and quest finale',()=>{
 assert(width*depth>12e6)
 for(const [i,town] of lodges.entries()){
  assert(rooms.some(r=>r.town===town.id&&r.use==='tavern'))
  assert(waystones.some(s=>s.kind===town.id&&dist(town,s)<10))
  const [type]=highlandHunts[i]
  const boss=spawns.find(a=>a.type===type)
  const q=Object.values(quests).find(q=>q.objectives.some(([k,id])=>k==='kill'&&id===type))
  assert(boss&&q&&q.suggested===beasts[type][2])
  const site=landmarks.find(s=>s.id===q.objectives[0][1])
  assert(site&&dist(site,boss)<50)
  for(let j=0;j<12;j++)assert(lineOfSight(boss,{x:boss.x+Math.cos(j*Math.PI/6)*10,z:boss.z+Math.sin(j*Math.PI/6)*10}),type)
  let steps=1
  for(let prev=q.pre;prev;prev=quests[prev].pre)steps++
  assert.equal(steps,4)
 }
 for(const key of Object.keys(highlandBeasts)){
  const dens=camps.filter(a=>a.type===key)
  assert(dens.length>=(highlandHunts.some(([id])=>id===key)?1:8))
 }
 for(const [name,x,z,r] of districts)assert(r>0&&inside(x,z),name)
 assert(trees.filter(t=>t.s>2.6).length>=30)
})
test('a fan snapshots its direction, leaves a rear opening and respects cover',()=>{
 const {mob,realm,place,add}=fixture(),a=mob('vespers',0,-36),p=add()
 place(p,{x:0,z:-30})
 const cast=windup(realm,a,p)
 assert.deepEqual(cast.fan,[0,1])
 for(const [x,z,hit] of [[5,-32,true],[5,-34,false],[0,-39,false],[0,-24,false]]){
  assert.equal(exposed(cast,{x,z}),hit)
 }
 place(p,{x:0,z:-38})
 assert(!exposed(cast,p))
 assert(!exposed({...byTree(-1),radius:6,fan:[1,0]},byTree(2)))
})
test('a wounded highland boss turns once for a second telegraph which can be interrupted',()=>{
 const {mob,add,place,tick}=fixture(),a=mob('hourglass',0,-36),p=add()
 place(p,{x:0,z:-30})
 a.hp=Math.floor(a.maxHp*.4);a.next=0;a.threat.set(p.id,1)
 tick(.05)
 const first=a.cast
 assert.deepEqual(first.fan,[0,1])
 place(p,{x:0,z:-39})
 tick(first.duration+.05)
 assert(a.cast?.echo)
 assert.deepEqual(a.cast.fan,[0,-1])
 assert.equal(p.hp,p.maxHp)
 // Stay inside the locked fan and outside the next ordinary melee swing.
 place(p,{x:0,z:-45});assert(exposed(a.cast,p))
 stun(a,2);tick(1.7)
 assert(!a.cast);assert.equal(p.hp,p.maxHp)
})
test('every class uses its own default pairs and original hairstyle indices are stable',()=>{
 assert.equal(styles.shaved,15)
 assert.equal(styles.cuts.length,24)
 const defaults=new Set()
 for(let c=0;c<CLASSES.length;c++)for(let style=0;style<2;style++)defaults.add(JSON.stringify(appearance(c,style)))
 assert.equal(defaults.size,CLASSES.length*2)
})
test('shoulders, belts, greaves and cuffs share joint weights across all eight body fits',()=>{
 for(let i=0;i<8;i++){
  for(const [slot,item] of [['chest','mail'],['pants','chausses'],['hands','fists'],['feet','wing']]){
   const m=costume({c:i%4,style:i>>2,gear:{[slot]:item}},slot)
   assert(m.idx.length&&m.v.every(Number.isFinite))
   const counts=new Map()
   for(let j=0;j<m.v.length;j+=14){
    if(m.v[j+13]>=0)continue
    const w=-1-m.v[j+13],name=m.v[j+12]&31
    if((w&255)<255)counts.set(name,1+(counts.get(name)||0))
   }
   for(const joint of ({chest:[0,1,3,6],pants:[9,12],hands:[4,7],feet:[10,13]})[slot])assert(counts.get(joint)>3,slot+' at '+joint)
  }
 }
})
