import test from 'node:test'
import assert from 'node:assert/strict'
import {couriers,dist,solid,npcs,pathDistance,steep,height,water,move} from '../shared/world.mjs'
import {items} from '../shared/content.mjs'
import {fixture} from './fixture.mjs'
import {tickPost} from '../server/simulation/post.mjs'
import {Replicator} from '../server/transport/replication.mjs'

test('postal routes follow open roads and reach every stop in both directions',()=>{
 const {realm}=fixture()
 const delivered=new Map(couriers.map(n=>[n.id,0]))
 const before=new Map()
 for(const n of couriers){
  assert(items[n.order]&&!items[n.order].quest&&!n.shop.includes(n.order))
  for(const id of n.shop)assert(items[id]&&!items[id].quest)
  before.set(n.id,{x:n.x,z:n.z,next:1})
 }
 const maxTime=Math.max(...couriers.map(n=>n.stops.reduce((s,[x,z,w=0],i)=>s+w+1+(i?Math.hypot(n.stops[i-1][0]-x,n.stops[i-1][1]-z)/1.63:0),0)))
 for(let frame=0;frame<2*maxTime/.05;frame++){
  tickPost(realm,.05)
  for(const n of realm.post.values()){
   const prev=before.get(n.id)
   const d=dist(prev,n)
   assert(d<=1.63*.05+.0001)
   if(d>0){
    assert(!solid(n.x,n.z,.47)&&!steep(n.x,n.z)&&height(n.x,n.z)>water)
    assert(pathDistance(n.x,n.z)<.9)
    assert(!npcs.some(o=>dist(o,n)<1.17))
    move(prev,n.x-prev.x,n.z-prev.z)
    assert(dist(prev,n)<.00001,n.id+' could not walk this road')
   }
   if(prev.next!==n.next){
    const [x,z]=n.stops[prev.next]
    assert.equal(dist(n,{x,z}),0)
    delivered.set(n.id,delivered.get(n.id)+1)
    prev.next=n.next
   }
  }
 }
 for(const n of couriers)assert(delivered.get(n.id)>=2*(n.stops.length-1))
})

test('the post is shared, stops when hailed and only honors orders within reach',()=>{
 const {realm,add,tick,send,place,messages}=fixture()
 const p=add(),q=add('Sparrow'),other=add('Jet')
 const npc='wax',carrier=realm.post.get(npc)
 p.inventory.fang=4
 const sell=()=>send(p,'sell',{npc,id:'fang'})
 sell();assert.equal(p.inventory.fang,4)
 place(other,{x:300,z:-305})
 tick(10);assert(carrier.moving)
 const stop={x:carrier.x,z:carrier.z}
 place(p,stop);place(q,stop)
 const writer=new Replicator()
 p.send=m=>{if(m.t==='state')messages(p).push(writer.encode(m))}
 realm.broadcast()
 const first=messages(p).at(-1)
 assert.deepEqual(first.post,messages(q).at(-1).post)
 assert(first.post.some(([id,,,,moving])=>id===npc&&moving))
 assert(!messages(other).at(-1).post.length)
 send(p,'talk',{npc});tick(1.7)
 assert(!carrier.moving);assert.equal(dist(stop,carrier),0)
 const fee=Math.floor(items.fang.price*.8)
 sell()
 assert.equal(p.coins,24+fee);assert.equal(p.inventory.fang,3)
 send(q,'buy',{npc,id:'potion'});assert.equal(q.inventory.potion,4)
 send(q,'buy',{npc,id:'fang'});assert.equal(q.coins,16)
 realm.broadcast()
 assert.equal(messages(p).at(-1).t,'delta')
 assert(messages(p).at(-1).post.some(([id,,,,moving])=>id===npc&&!moving))
 realm.broadcast();assert(!('post' in messages(p).at(-1)))
 tick(38);assert(carrier.moving&&dist(carrier,stop)>2)
 send(q,'talk',{npc});assert(!carrier.moving)
 realm.logout(q);tick(1);assert(carrier.moving)
 place(p,{x:300,z:-305})
 realm.broadcast();assert.deepEqual(messages(p).at(-1).post,[])
 sell();assert.equal(p.coins,24+fee)
})
