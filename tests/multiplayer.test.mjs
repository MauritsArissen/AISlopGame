import {nodes as fishingNodes} from '../shared/world.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from './fixture.mjs'
import {Snapshots} from './snapshots.mjs'
import {Replicator,RosterChanges} from '../server/transport/replication.mjs'
import {dist,solid,speed} from '../shared/world.mjs'

test('invitations expire, cannot be forged, require a leader and cap parties at five',()=>{
 const {tick,add,join,send,realm}=fixture()
 const p=add(),friends=Array.from({length:5},(_,i)=>add('Test'+i))
 send(friends[0],'join',{id:p.id});assert(!p.group)
 send(p,'invite',{id:friends[0].id});tick(31)
 send(friends[0],'join',{id:p.id});assert(!p.group)
 join(p,friends[0])
 join(friends[0],friends[1]);assert(!friends[1].group)
 for(let i=1;i<5;i++){tick(2.1);join(p,friends[i])}
 assert.equal(p.group.size,5);assert(!friends[4].group)
 send(friends[0],'kick',{id:friends[2].id});assert(friends[2].group)
 send(p,'kick',{id:friends[2].id});assert(!friends[2].group)
 realm.logout(p)
 assert.equal([...friends[1].group][0],friends[0])
 for(let q of [friends[1],friends[3]])send(q,'leave')
 assert(!friends[0].group)
})
test('chat channel boundaries, cooldown, text length and control characters',()=>{
 const {tick,add,join,send,messages}=fixture()
 const p=add(),near=add('Sparrow'),far=add('Rowan'),extra=add('Vale')
 far.x=96;join(p,far)
 const lines=u=>messages(u).filter(m=>m.t==='chat').map(m=>m.text)
 const chat=(text,ch,id)=>send(p,'chat',{text,ch,id})
 chat('Group','party');chat('Spam','world');tick(.8)
 chat('Local','local');tick(.8)
 chat('Direct','whisper',near.id);tick(.8)
 chat('Everyone','world')
 assert.deepEqual(lines(p),['Group','Local','Direct','Everyone'])
 assert.deepEqual(lines(far),['Group','Everyone'])
 assert.deepEqual(lines(near),['Local','Direct','Everyone'])
 assert.deepEqual(lines(extra),['Local','Everyone'])
 tick(.8);chat('First\nnext'+'a'.repeat(300),'world')
 tick(.8);chat('Private','wispher',near.id)
 assert.equal(lines(extra).at(-1).length,200);assert(!lines(extra).at(-1).includes('\n'))
 const long='a'.repeat(199)+'🌙'
 chat(long+'x','whisper',near.id)
 assert.equal(lines(near).at(-1),long)
 assert.equal(lines(extra).length,3)
 tick(.8);chat('Solo\ud800','whisper',near.id)
 assert.equal(lines(near).at(-1),'Solo\ufffd')
})
test('nearby party members share rewards exactly once, distant members do not',()=>{
 const {add,join,tick,send,mob}=fixture()
 const p=add(),friend=add('Amber',3),far=add('Violet')
 join(p,friend);tick(2.1);join(p,far);far.x=88
 const a=mob('wolf',0,11.5);a.hp=22
 for(let q of [p,friend,far])q.active.wood=[0,0]
 for(let q of [friend,p])send(q,'cast',{slot:0,target:a.id})
 assert.equal(a.hp,0)
 for(let q of [friend,p]){
  assert.equal(q.kills,1);assert.equal(q.active.wood[0],1)
  assert.equal(q.xp,32);assert.equal(q.coins,24)
  for(let i=0;i<2;i++)send(q,'loot',{id:a.id,serial:a.death})
  assert.equal(q.coins,29);assert.equal(q.inventory.fang,1)
 }
 assert.equal(far.kills,0);assert.equal(far.active.wood[0],0)
})
test('bounded input, stale sequence rejection, obstacle collision and movement timeout',()=>{
 const {add,send,tick}=fixture(),p=add()
 const initial={...p}
 send(p,'move',{x:500,z:500,seq:1,angle:0})
 send(p,'move',{x:0,z:0,seq:1,angle:0})
 tick(.2)
 assert(Math.abs(dist(initial,p)-speed(p)*.2)<.0001)
 tick(.21);const pos={...p};tick(1);assert.equal(dist(pos,p),0)
 for(const x of [undefined,NaN,Infinity,'10',{},[]])send(p,'move',{x,z:1,angle:0,seq:2})
 assert.equal(p.seq,1)
 p.x=0;p.z=11
 for(let i=0;i<60;i++){
  send(p,'move',{x:1,z:0,angle:Math.PI*.5,seq:3+i});tick(.1)
  assert(!solid(p.x,p.z))
 }
 assert(p.x<9)
})
// Native client rate limiting is tested alongside its Rust input code.
test('delta stream reconstructs joins, departures, pets, nested gear, movement, casts and baseline',()=>{
 const {add,realm,join,send,tick,mob}=fixture({population:true,mastered:true})
 const p=add('Valley',2)
 const writer=new Replicator(),reader=new Snapshots()
 let seen=0,total=0
 const copy=value=>JSON.parse(JSON.stringify(value))
 p.send=state=>{
  if(state.t!=='state')return
  const packet=copy(writer.encode(state))
  const restored=reader.apply(packet)
  if(packet.t==='state')seen++
  total++
  const sorted=x=>({...x,monsters:[...x.monsters].sort((a,b)=>a[0].localeCompare(b[0]))})
  assert.deepEqual(sorted(restored),sorted(copy(state)))
  for(const u of restored.users){
   for(const secret of ['inventory','active','key','bank','coins','cd','skills','talents','builds','wards','pool','bar','loot','learned'])assert(!Object.hasOwn(u,secret))
  }
 }
 let other
 for(let frame=0;frame<305;frame++){
  if(frame===2){other=add('Sparrow');join(p,other)}
  if(frame===3){send(other,'specialize',{id:1});assert.equal(other.spec,1)}
  if(frame===4){send(other,'specialize',{id:0});assert.equal(other.spec,0)}
  if(frame===3){other.gear.chest='robe';p.inventory.bud=3;p.active.toll=[1];realm.depleted.set(0,2)}
  if(frame===6)send(p,'cast',{slot:4,target:mob('wolf',0,10).id})
  if(frame===18){p.level=18;p.spec=1;p.learned=[0,16];p.refresh();send(p,'cast',{slot:16});assert.equal(p.helpers.length,1)}
  if(frame===40)realm.logout(other)
  if(frame===87){p.x=-76;p.z=-8}
  if(frame===132){p.x=0;p.z=12}
  tick(.1);realm.broadcast()
 }
 assert.equal(seen,2);assert.equal(total,305)
})
test('one connection can catch up without disturbing shared player changes or leaking private fields',()=>{
 const {realm,add,tick}=fixture()
 const roster=new RosterChanges()
 function watch(name){
  const p=add(name),writer=new Replicator(roster),reader=new Snapshots()
  const watch={p,skip:false,latest:null}
  p.send=state=>{
   if(watch.skip||state.t!=='state')return
   watch.latest=writer.encode(state)
   const restored=reader.apply(structuredClone(watch.latest))
   assert.deepEqual(restored,state)
   assert(restored.users.every(u=>!u.inventory&&!u.bar))
  }
  return watch
 }
 const a=watch('North')
 realm.broadcast()
 const b=watch('South')
 a.p.gear.weapon='starter0';b.p.inventory.potion=18
 tick(.1);realm.broadcast()
 assert.equal(a.latest.t,'delta');assert.equal(b.latest.t,'state')
 a.p.x+=1;b.p.z-=1
 tick(.1);realm.broadcast()
 assert.equal(a.latest.users,b.latest.users)
 a.skip=true;b.p.gear.hands='grips'
 tick(.1);realm.broadcast()
 a.skip=false
 tick(.1);realm.broadcast()
 assert.equal(a.latest.t,'state');assert.equal(b.latest.t,'delta')
 realm.logout(b.p)
 tick(.1);realm.broadcast()
 assert.deepEqual(a.latest.drop,[b.p.id])
})

test('unexpected action arguments leave inventory, health and stats intact',()=>{
 const {add,send}=fixture(),p=add()
 const state=()=>JSON.stringify([p.inventory,p.gear,p.skills,p.bank,p.coins,p.hp,p.strength,p.agility,p.intellect,p.active])
 const before=state()
 for(let id of [null,{},'constructor','toString','__proto__',[],true,-1,'',2.7]){
  for(let type of ['accept','move','turnin','use','cast','gather','buy','craft','deposit','unequip','visit','talent','chat']){
   send(p,type,{id,slot:id,index:id,npc:id,angle:id,x:id,z:id,text:id})
  }
 }
 assert.equal(state(),before)
})


test('tools replicate once per gathering start or stop without broadcasting private skill state',()=>{
 const {realm,add,tick,send,place,join}=fixture()
 const p=add('Angler'),friend=add('Wren')
 join(p,friend)
 const index=fishingNodes.findIndex(n=>n.bank)
 const [x,z]=fishingNodes[index].bank
 place(p,{x,z})
 const writer=new Replicator(),reader=new Snapshots()
 let view,packet
 friend.send=m=>{
  if(m.t!=='state')return
  packet=structuredClone(writer.encode(m))
  view=reader.apply(structuredClone(packet)).users.find(a=>a.id===p.id)
 }
 realm.broadcast()
 assert.equal(view.work,null)
 send(p,'gather',{index})
 tick(.05);realm.broadcast()
 assert(p.gather)
 assert.deepEqual(view.work,[index,p.gather.duration,0])
 assert(!('skills'in view||'gather'in view))
 assert(Math.abs(view.angle+Math.PI*.5)<.01)
 tick(.1);realm.broadcast()
 assert(!packet.users)
 send(p,'move',{x:0,z:1,angle:0,seq:1})
 tick(.1);realm.broadcast()
 assert.equal(view.work,null)
 send(p,'move',{x:0,z:0,angle:0,seq:2})
 send(p,'gather',{index})
 tick(.05);realm.broadcast()
 assert(view.work)
 tick(3);realm.broadcast()
 assert.equal(view.work,null)
 assert.equal(p.inventory.fish,1)
})
