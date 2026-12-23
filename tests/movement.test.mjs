import test from 'node:test'
import {readMotion,writeMotion} from '../server/transport/motion.mjs'
import assert from 'node:assert/strict'
import {fixture} from './fixture.mjs'
import {serialize} from '../server/simulation/character.mjs'
import {speed,backpedal,solid,barrelShape} from '../shared/world.mjs'

test('redundant input repairs lost datagrams with no late movement after key-up',()=>{
 const {tick,add,send}=fixture(),p=add()
 const z=p.z
 let history=[]
 for(let seq=1;seq<=40;seq++){
  history.push([seq,.05,0,-1,false])
  history=history.slice(-5)
  if(seq%3===0)send(p,'move',{seq,x:0,z:-1,warp:0,angle:Math.PI,steps:history})
  tick(.05)
 }
 send(p,'move',{seq:41,x:0,z:0,angle:Math.PI,warp:0,steps:[...history.slice(-4),[41,0,0,0,false]]})
 assert(Math.abs(z-p.z-speed(p)*2)<1e-5)
 const stopped=p.z
 send(p,'move',{seq:40,x:0,z:-1,angle:Math.PI,warp:0,steps:history})
 tick(.4)
 assert.equal(p.z,stopped);assert.equal(p.dz,0);assert.equal(p.seq,41)
})

test('the server caps distance, rejects spoofed directions, time and pre-warp input',()=>{
 const {add,send,tick}=fixture(),p=add()
 const x=p.x
 const step=(seq,dt,dx=1,warp=0)=>send(p,'move',{seq,x:1,z:0,angle:1.5,warp,steps:[[seq,dt,dx,0,false]]})
 step(1,.05,200);step(2,-.01);step(3,3);step(4,.05,1,1);step(5,NaN);step(6,.03,Infinity)
 assert.equal(p.seq,0)
 for(let i=1;i<=200;i++)step(i,.1)
 assert(p.x-x<=speed(p)*.121)
 const end=p.x
 send(p,'move',{seq:201,x:1,z:0,angle:0})
 tick(.5);assert.equal(p.x,end)
})
test('strafing is as fast as running, backing up is not, whatever the client claims',()=>{
 const pace=(x,z)=>{
  const {add,send,tick,place}=fixture(),p=add()
  place(p,{x:0,z:-45})
  const from={x:p.x,z:p.z},warp=p.warp
  // Looking north. Every step asks for the full running speed.
  for(let seq=1;seq<=20;seq++){send(p,'move',{seq,x,z,warp,angle:Math.PI,steps:[[seq,.05,x,z,false]]});tick(.05)}
  return Math.hypot(p.x-from.x,p.z-from.z)/speed(p)
 }
 assert(Math.abs(pace(0,-1)-1)<.001)
 assert(Math.abs(pace(1,0)-1)<.001)
 assert(Math.abs(pace(.7,-.7)-.99)<.001)
 assert(Math.abs(pace(0,1)-backpedal)<.001)
 assert(Math.abs(pace(.7,.7)-backpedal)<.001)
 // An honest client sends the slower step itself and is not slowed twice.
 assert(Math.abs(pace(0,.643)-backpedal)<.001)
})
test('real jump height is replicated, caps double jumps and lets you land on a barrel',()=>{
 const {add,send,tick,place,realm,messages}=fixture()
 const p=add(),peer=add('Sparrow')
 const barrel={x:-20.25,z:-.6}
 place(p,{x:barrel.x-1.18,z:barrel.z})
 send(p,'move',{seq:1,angle:0,x:0,z:0,jump:true})
 tick(.35)
 assert(p.lift>1.44&&p.lift<1.47)
 realm.broadcast()
 assert.equal(messages(peer).at(-1).users.find(q=>q.id===p.id).lift,1.46)
 const vy=p.vy
 send(p,'move',{seq:2,angle:1.57,x:1,z:0,jump:true})
 assert.equal(vy,p.vy)
 tick(.2)
 send(p,'move',{seq:3,angle:1.57,x:0,z:0})
 tick(.5)
 assert(solid(p.x,p.z));assert.equal(p.jump,0)
 assert(Math.abs(p.lift-barrelShape(barrel.x,barrel.z).h)<.01)
 const back=realm.login(JSON.parse(serialize(p)),()=>{})
 assert.equal(back.x,p.x);assert.equal(back.z,p.z);assert.equal(back.lift,p.lift)
 realm.logout(back)
 send(p,'move',{seq:4,angle:1.57,x:1,z:0})
 tick(.8)
 assert.equal(p.lift,0)
 assert(!solid(p.x,p.z))
})

test('split rails stop a walk but a well-timed running jump clears the top',()=>{
 const {tick,add,place,send}=fixture(),p=add()
 // Cross south of the grazing horses. Their backs are solid and would catch
 // the landing further along the same rail.
 const start={x:26.77,z:53.86}
 const run=(seq,x=1,jump=false)=>send(p,'move',{seq,x,z:0,jump,angle:Math.PI/2})
 place(p,start)
 run(1);tick(.35);run(2);tick(.3);run(3,0)
 assert(p.x<28.02)
 place(p,start)
 run(4,1,true);tick(.35);run(5);tick(.3);run(6,0)
 tick(.7)
 assert(p.x>29.97);assert.equal(p.lift,0)
})

test('jumping avoids a low Raking Rush but never cancels a magical slam',()=>{
 const {tick,add,mob,send}=fixture()
 const p=add(),peer=add('Sparrow'),a=mob('wolf',p.x,p.z-1)
 const slam=title=>({title,jumpable:title==='Raking rush',x:p.x,z:p.z,left:.27,radius:3.2,debuff:'bleed'})
 a.threat.set(p.id,1)
 a.cast=slam('Raking rush')
 send(p,'move',{seq:1,angle:0,x:0,z:0,jump:true})
 tick(.3)
 assert(!a.cast&&p.lift>1)
 assert.equal(p.hp,p.maxHp)
 assert(!p.buffs.bleed)
 assert(peer.hp<peer.maxHp&&peer.buffs.bleed)
 a.cast=slam('Winter toll')
 tick(.3)
 assert(p.lift>.76)
 assert(p.hp<p.maxHp)
})

test('Rust interop vectors for compact movement and unchanged reliable fallbacks',()=>{
 const input=Buffer.from([2,0,0,0,6,0,0,0,3,127,255,0,0,63,192,0,0,147,136,0,0,128,1,7,208,127,255,0,0])
 assert.deepEqual(readMotion(input),{t:'move',seq:6,warp:3,x:1,z:0,angle:1.5,steps:[[5,.05,0,-1,true],[6,.02,1,0,false]]})
 assert.deepEqual([...writeMotion({time:2,seq:6,warp:3,x:1,z:-2,angle:1.5,lift:1,vy:-3,jump:.5,dx:1,dz:-1})],
  [0,0,0,40,0,0,0,6,0,0,0,3,63,128,0,0,192,0,0,0,63,192,0,0,63,128,0,0,192,64,0,0,63,0,0,0,127,255,128,1])
 for(let i=0;i<input.length;i++)assert.equal(readMotion(input.subarray(0,i)),undefined)
 const bad=Buffer.from(input)
 bad.writeFloatBE(NaN,13)
 assert.equal(readMotion(bad),undefined)
 bad[0]=6
 assert.equal(readMotion(bad),undefined)
})
