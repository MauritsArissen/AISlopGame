import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from './fixture.mjs'
import {npcs,nodes,rooms,dist,solid,ground,lineOfSight,water,bridgeAt} from '../shared/world.mjs'
import {items,recipes,guaranteedDrops,trades} from '../shared/content.mjs'
import {guilds} from '../shared/catalog/guilds.mjs'
import {disciplines,stations} from '../shared/catalog/harvest.mjs'
import {sustenance} from '../shared/catalog/provisions.mjs'
import {serialize,attach,newCharacter} from '../server/simulation/character.mjs'
import {slotsUsed,add as insert} from '../server/simulation/inventory.mjs'
import {hurt} from '../server/simulation/impact.mjs'
import {grant} from '../server/simulation/buffs.mjs'

test('all disciplines have an accessible first rank and all recipe inputs come from the world',()=>{
 const available=new Set([...nodes.map(n=>n.kind),'amber',...Object.values(guaranteedDrops).flat()])
 const sources=new Set(available)
 // The cake is made from the baker’s warm loaves. Check the vendor source as well.
 assert(npcs.some(n=>n.shop?.includes('bread')))
 available.add('bread')
 for(const trade of stations){
  assert(npcs.some(n=>n.station===trade),trade)
  assert(Object.values(recipes).some(([job,rank])=>job===trade&&rank===1),trade)
 }
 for(let i=0;i<32;i++){
  const size=available.size
  for(const [id,[skill,rank,cost,num]] of Object.entries(recipes)){
   assert(items[id]&&stations.includes(skill)&&Number.isInteger(rank)&&rank>=1&&num>=1,id)
   assert(Object.keys(cost).length<=4&&Object.values(cost).every(q=>Number.isSafeInteger(q)&&q>0),id)
   if(Object.keys(cost).every(k=>available.has(k)))available.add(id)
  }
  for(const g of guilds)if(available.has(g.tool))available.add(g.find)
  if(size===available.size)break
 }
 for(const id of Object.keys(recipes))assert(available.has(id),id)
 assert.deepEqual(new Set(disciplines),new Set([...stations,...Object.values(trades)]))
 assert(sources.size>=40)
})
test('harvest racing, one input per attempt, no client supplied timing or rank',()=>{
 const {send,tick,place,add}=fixture(),a=add(),b=add('Erin')
 for(const p of [a,b]){place(p,nodes[0]);send(p,'gather',{index:0,perfect:true,low:0,high:1})}
 assert(!a.gather.perfect)
 send(a,'technique',{date:0,progress:.4});tick(.71)
 send(a,'technique');send(b,'technique')
 assert(!a.gather.perfect&&b.gather.perfect)
 tick(2)
 assert.equal(a.inventory.bud,1)
 assert.equal(b.inventory.bud,undefined)
 assert.equal(a.skills.Herbalism,2)
 assert.equal(b.skills.Herbalism,1)
 tick(30)
 send(b,'gather',{index:0})
 tick(.66);send(b,'technique');tick(2)
 assert.equal(b.inventory.bud,2)
})
test('a queued job validates every batch and gives observers only the active station and timing',()=>{
 const {send,add,place,tick,realm,messages}=fixture(),p=add(),q=add('Leo')
 place(p,'tor');place(q,'tor')
 const make=count=>send(p,'craft',{npc:'tor',id:'ingot',count})
 p.inventory.ore=9
 for(const n of [0,null,'1',5.5,-1,6,1e9]){make(n);assert.equal(p.gather,null)}
 make(5)
 assert.equal(p.gather.remaining,5);realm.broadcast()
 const observer=messages(q).find(m=>m.t==='state').users.find(s=>s.id===p.id)
 assert.deepEqual(observer.work,[nodes.length+npcs.findIndex(n=>n.id==='tor'),p.gather.duration,p.gather.start])
 assert(!observer.gather&&!observer.inventory&&!observer.skills)
 const {duration,low,high}=p.gather
 tick(duration*(low+high)*.5)
 send(p,'technique');send(p,'technique')
 tick(duration*(1-(low+high)*.5)+.1)
 assert.equal(p.skills.Smithing,3)
 assert.equal(p.gather.remaining,4)
 assert.equal(p.inventory.ore,7)
 tick(10)
 assert.equal(p.gather,null);assert.equal(p.inventory.ore,1);assert.equal(p.inventory.ingot,4)
})
test('cancellation, spending inputs, movement and leaving the station never grant a free item',()=>{
 const {send,add,place,tick,realm}=fixture(),p=add()
 for(const cancel of [
  ()=>send(p,'stopWork'),
  ()=>send(p,'move',{seq:1,x:1,z:0,angle:0}),
  ()=>{delete p.inventory.ore},
  ()=>place(p,'ida'),
  ()=>{p.combat=5},
  ()=>hurt(realm,{id:'predator',damage:1e6},p)
 ]){
  p.hp=p.maxHp;p.combat=0;p.inventory.ore=2;place(p,'tor')
  send(p,'craft',{npc:'tor',id:'ingot'})
  assert(p.gather)
  cancel()
  tick(3)
  assert.equal(p.inventory.ingot,undefined)
  assert.equal(p.skills.Smithing,1)
  if(p.inventory.ore)assert.equal(p.inventory.ore,2)
 }
})
test('new consumables share one slot per category, modify stats and expire while offline',()=>{
 const {send,tick,add,realm}=fixture(),p=add()
 const baseline=p.maxHp
 function use(id){p.inventory[id]=1;send(p,'use',{id})}
 use('haunch')
 assert.equal(p.maxHp,baseline+90)
 use('gourd')
 assert.equal(p.inventory.gourd,1)
 tick(5.2)
 use('gourd');use('lionheart');use('oilstone')
 assert.equal(p.maxHp,baseline+95+105)
 assert.deepEqual(Object.keys(p.buffs).sort(),['gourd','lionheart','oilstone'])
 grant(realm,p,'bleed',4)
 const resume=elapsed=>attach(JSON.parse(serialize(p,1000)),'id',()=>{},1000+elapsed*1000)
 const q=resume(401)
 assert(!q.buffs.oilstone&&!q.buffs.bleed)
 assert.equal(q.maxHp,p.maxHp)
 assert.equal(resume(1000).maxHp,baseline)
 grant(realm,p,'gourd',1)
 p.buffs.gourd=.1;tick(.2)
 assert.equal(p.maxHp,baseline+105)
 for(const id of Object.keys(sustenance)){
  p.food=0;p.combat=0
  use(id)
  assert(p.buffs[id]&&items[id].buff===id,id)
  assert.equal(p.inventory[id],undefined)
  assert.equal(Object.keys(p.buffs).filter(k=>sustenance[k]?.group===sustenance[id].group).length,1)
 }
})
test('work bonuses increase yield and rank, input windows stay readable at max speed',()=>{
 const {add,place,tick,send,realm}=fixture(),p=add()
 const station=npcs.find(n=>n.station==='Woodworking')
 place(p,station)
 p.skills.Woodworking=250;p.inventory.oaklog=2
 for(const id of ['quicksilver','muse','silkcloth'])grant(realm,p,id,180)
 send(p,'craft',{id:'board',npc:station.id,count:2})
 assert(p.gather)
 const {low,high,duration}=p.gather
 assert((high-low)*duration>=.35)
 tick((low+high)*duration/2);send(p,'technique')
 tick(4)
 assert.equal(p.skills.Woodworking,255)
 assert.equal(p.inventory.board,6)
})
test('reagent pockets free up backpack capacity and selling junk skips usable and quest materials',()=>{
 const {send,add,place}=fixture(),p=add()
 const junk=Object.keys(items).filter(id=>items[id].junk).slice(0,2)
 p.inventory=Object.fromEntries([...junk,...Object.keys(items).filter(id=>!items[id].material&&!items[id].quest&&!items[id].junk).slice(0,14)].map(k=>[k,1]))
 assert.equal(slotsUsed(p.inventory),16)
 for(const [id,a] of Object.entries(items))if(a.material)assert(insert(p,id,2))
 const n=npcs.find(n=>n.shop?.length)
 place(p,{x:n.x+20,z:n.z})
 send(p,'sellJunk',{npc:n.id});assert(p.inventory[junk[0]])
 const coins=p.coins
 place(p,n);send(p,'sellJunk',{npc:n.id})
 assert.equal(p.coins-coins,junk.reduce((sum,id)=>sum+Math.max(1,Math.floor(items[id].price*.45)),0))
 assert.equal(slotsUsed(p.inventory),14);assert.equal(p.inventory.ore,2)
 send(p,'sellJunk',{npc:n.id});assert.equal(slotsUsed(p.inventory),14)
})
test('a legacy character learns new trades. Sleep in a tavern grants the rested bonus',()=>{
 const legacy=newCharacter('Abe',1,0)
 legacy.skills={Herbalism:10,Fishing:4}
 legacy.mapRevision=4
 const q=attach(legacy,'id',()=>{})
 assert.equal(q.skills.Herbalism,10)
 for(const k of disciplines)assert(q.skills[k],k)
 const {add,tick,place}=fixture(),p=add(),tavern=rooms.find(s=>s.use==='tavern')
 place(p,tavern)
 tick(7);assert(!p.buffs.rested)
 const back=attach(JSON.parse(serialize(p,1000)),'id',()=>{},11000)
 assert.equal(back.buffs.rested,900)
 tick(1.2);assert(p.buffs.rested>899)
})
test('every fishing school lies under water, clear of bridges and within sight of a dry bank',()=>{
 for(const a of nodes.filter(n=>n.trade==='Fishing')){
  const at=JSON.stringify(a),[x,z]=a.bank
  assert(ground(a.x,a.z)<water&&!bridgeAt(a.x,a.z,3),at)
  assert(ground(x,z)>water&&!solid(x,z)&&!bridgeAt(x,z,1),at)
  assert(dist(a,{x,z})<4.7&&lineOfSight({x,z},a),at)
 }
})
