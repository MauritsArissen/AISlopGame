import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture,master} from './fixture.mjs'
import {door} from '../shared/world/lychgate.mjs'
import {arrival,exit,inVault,watch,residents,gates,below,vault} from '../shared/world/tollgrave.mjs'
import {relics} from '../shared/catalog/tollgrave.mjs'
import {dist,move,solid,lineOfSight,beasts,speed} from '../shared/world.mjs'
import {growth,strength,lessons} from '../server/simulation/delve.mjs'
import {place as danger} from '../server/simulation/hazards.mjs'
import {peal} from '../server/simulation/wardens.mjs'
import {serialize} from '../server/simulation/character.mjs'
import {hit} from '../server/simulation/impact.mjs'


const names=['Ada','Bo','Cy','Dot','Eli']
function company(n,{level=7,down=true}={}){
 const f=fixture(),heroes=names.slice(0,n).map((name,i)=>master(f.add(name,i%4),level))
 for(const p of heroes)f.place(p,{x:door.x,z:door.z+9})
 for(const p of heroes.slice(1)){f.join(heroes[0],p);f.tick(2.1)}
 const enter=p=>{p.knocked=0;p.combat=0;f.place(p,door);f.tick(.05)}
 if(down)heroes.forEach(enter)
 const d=heroes[0].delve
 // Leave one warden alone with the party and nothing else in the way.
 const face=type=>{
  const a=d.mobs.find(m=>m.type===type)
  for(const b of d.mobs)if(!b.warden)Object.assign(b,{hp:0,gone:true,threat:new Map()})
  heroes.forEach((p,i)=>f.place(p,{x:a.x-3+2*i,z:a.z+6}))
  f.tick(.1)
  return a
 }
 const last=p=>f.messages(p).filter(m=>m.t==='notice'||m.text).at(-1)?.text||''
 return {...f,heroes,enter,d,face,last}
}
const slay=(d,p,a)=>{a.hp=1;hit(d,p,a,50,{raw:true,sure:true})}

test('the lych gate asks for the right level and suggests three to five heroes',()=>{
 const f=company(3,{down:false}),[a,b,c]=f.heroes
 const alone=master(f.add('Lone',1),7)
 f.enter(alone)
 assert(alone.delve&&inVault(alone.x,alone.z));assert.match(f.last(alone),/1 hero below.*Three to five suggested/)
 c.level=vault.level-1;f.enter(c)
 assert(!c.delve);assert.match(f.last(c),/level 5/)
 c.level=7;f.place(c,{x:door.x,z:door.z+9})
 a.knocked=0;a.combat=5;f.place(a,door);f.tick(.05)
 assert(!a.delve);assert.match(f.last(a),/fight/)
 f.place(a,{x:door.x,z:door.z+9})
 for(const p of [a,b,c]){f.enter(p);assert.doesNotMatch(f.last(p),/suggested/)}
 assert.equal(f.realm.delves.size,2);assert(alone.delve!==a.delve)
 for(const p of [a,b,c])assert(p.delve===a.delve&&inVault(p.x,p.z)&&dist(p,arrival)<2)
})

test('one or two heroes may go down, and the vault takes their measure',()=>{
 for(const n of [1,2]){
  const f=company(n)
  for(const p of f.heroes){assert(p.delve===f.d);assert.match(f.last(p),/suggested/)}
  assert.equal(f.d.size,n);assert.equal(f.d.crew,n)
  for(const m of f.d.mobs)assert(m.maxHp<beasts[m.type][3],m.type)
  f.tick(40)
  for(const p of f.heroes)assert(p.delve===f.d&&!p.exile,'sent away')
 }
})

test('no copy ever holds more than five heroes',()=>{
 const f=company(5),[a]=f.heroes,late=master(f.add('Late',1),7)
 assert.equal(f.d.players.size,5);assert.equal(f.d.size,5)
 f.place(late,{x:door.x,z:door.z+9})
 f.send(a,'invite',{id:late.id});assert.match(f.last(a),/full/)
 // Somebody new has to wait until whoever left the party is out.
 f.send(f.heroes[4],'leave');f.join(a,late);f.enter(late)
 assert(!late.delve);assert.match(f.last(late),/five heroes and no more/)
 f.tick(26)
 assert(late.delve===f.d&&!f.heroes[4].delve);assert.equal(f.d.players.size,5)
})

test('whoever went down alone keeps that copy, with or without friends',()=>{
 const f=company(1),[a]=f.heroes,b=master(f.add('Bo',1),7)
 f.place(b,{x:door.x,z:door.z+9})
 slay(f.d,a,f.d.mobs[0])
 // A friend is asked along, and leaves again.
 f.join(a,b);f.enter(b)
 assert(b.delve===f.d);assert.equal(f.d.crew,2)
 f.send(b,'leave');f.tick(26)
 assert(!b.delve&&a.delve===f.d&&!a.exile);assert.equal(f.d.crew,1)
 // It waits for a hero who loses the connection.
 const saved=JSON.parse(serialize(a))
 f.realm.logout(a);f.tick(20)
 const again=master(f.realm.login(saved,()=>{}),7)
 f.tick(.1);f.enter(again)
 assert(again.delve===f.d)
 // Asked into a party that has not been below, it comes along as well.
 f.tick(2.1);f.join(b,again);f.enter(b);f.tick(30)
 assert(b.delve===f.d&&again.delve===f.d);assert.equal(f.realm.delves.size,1)
})

test('a copy that belongs to nobody any more makes room',()=>{
 const f=company(1),[a]=f.heroes,b=master(f.add('Bo',1),7),first=f.d
 f.place(b,{x:door.x,z:door.z+9});f.enter(b)
 const second=b.delve
 assert(second&&first!==second);assert.equal(f.realm.delves.size,2)
 // Both have been below. The guest has to leave the old copy behind.
 f.join(b,a);f.tick(1)
 assert(a.exile>0);f.tick(26)
 assert(!a.delve&&b.delve===second);f.tick(6)
 assert(f.realm.delves.size===1&&f.realm.delves.has(second))
 f.enter(a);assert(a.delve===second)
})

test('Sexton Grimble digs no grave that takes more hands than there are',()=>{
 for(const n of [1,2,3]){
  const f=company(n),seen=new Map()
  for(const p of f.heroes)p.immune=true
  const w=f.face('sexton')
  for(let t=0;t<47;t+=.25){
   f.tick(.25)
   for(const h of f.d.hazards)seen.set(h.id,h)
   for(const p of f.heroes)if(dist(p,w)>17)f.place(p,{x:w.x+1,z:w.z+4})
  }
  const all=[...seen.values()],of=kind=>all.filter(h=>h.kind===kind)
  assert.equal(of('mound').length,Math.max(1,n-1))
  if(n===1){assert(!of('share').length&&!of('spread').length);assert.equal(of('blast').length,2);continue}
  assert.equal(of('share').length,1);assert.equal(of('share')[0].force/n,1.25);assert.equal(of('spread').length,n)
 }
})

test('every party has a copy of its own and sees nobody from another',()=>{
 const f=company(3),others=names.slice(0,3).map((n,i)=>master(f.add(n+'by',i),7))
 for(const p of others)f.place(p,{x:door.x,z:door.z+9})
 for(const p of others.slice(1)){f.join(others[0],p);f.tick(2.1)}
 others.forEach(f.enter)
 assert.equal(f.realm.delves.size,2)
 const e=others[0].delve
 assert.notEqual(e,f.d)
 const ids=new Set(f.d.mobs.map(m=>m.id))
 assert(e.mobs.every(m=>!ids.has(m.id)))
 slay(f.d,f.heroes[0],f.d.mobs[0])
 assert(e.mobs[0].hp===e.mobs[0].maxHp)
 f.realm.broadcast()
 const view=f.messages(f.heroes[0]).filter(m=>m.t==='state').at(-1)
 assert.equal(view.me.delve.id,f.d.id)
 assert(view.monsters.length&&view.monsters.every(m=>ids.has(m.id??m[0])))
})

test('nobody stands in a wall, and a hero can walk from the stair to the bell',()=>{
 for(const p of [...watch,...residents,arrival])assert(!solid(p.x,p.z),(p.type||'arrival')+' is stuck')
 const go={...arrival}
 for(const [u,v] of [[0,89],[0,81],[0,27],[0,16],[-8,8],[-17,6],[-30,6],[-52,6],[-52,-16],[-52,-26],[-44,-40],[-34,-48],[-24,-48],[12,-48],[12,-66],[12,-80]]){
  const to=below(u,v)
  for(let i=0;i<400&&dist(go,to)>.3;i++){const l=dist(go,to),s=Math.min(.25,l);move(go,(to.x-go.x)/l*s,(to.z-go.z)/l*s)}
  assert(dist(go,to)<=.3,'blocked on the way to '+u+', '+v)
 }
})

test('pull one and the whole pack comes, and only that pack',()=>{
 const f=company(3),[a]=f.heroes
 for(const pack of new Set(watch.map(s=>s.pack))){
  const mates=f.d.mobs.filter(m=>m.pack===pack)
  assert(mates.length>=3,pack)
  for(const m of mates)for(const o of f.d.mobs)if(o.pack!==pack)assert(dist(m,o)>12,pack+' stands too close to '+(o.pack||o.type))
  for(const m of mates)assert(mates.some(o=>o!==m&&dist(o,m)<5.5),pack+' is spread out')
 }
 const mates=f.d.mobs.filter(m=>m.pack==='hymn')
 hit(f.d,a,mates[1],5,{raw:true,sure:true});f.tick(.1)
 assert(mates.every(m=>m.threat.size),'a mate stayed behind')
 assert(f.d.mobs.filter(m=>m.pack!=='hymn').every(m=>!m.threat.size))
})

test('nothing below gives up a chase, however far it goes',()=>{
 const f=company(3),[a]=f.heroes
 for(const p of f.heroes)Object.assign(p,{immune:true})
 const mates=f.d.mobs.filter(m=>m.pack==='forge'),far=dist(mates[0],arrival)
 assert(far>80)
 f.place(a,{x:mates[0].x+5,z:mates[0].z});f.tick(.2)
 assert(mates.every(m=>m.victim))
 for(const m of f.d.mobs)if(m.pack!=='forge')Object.assign(m,{hp:0,gone:true})
 f.d.fallen.push('tallow')
 f.place(a,arrival);f.tick(32)
 for(const m of mates)assert(m.victim===a.id&&dist(m,a)<6,m.type+' is '+dist(m,a).toFixed(1)+' m away')
})

test('one to five heroes meet a vault that fits them',()=>{
 let before=0
 for(const n of [1,2,3,4,5]){
  const f=company(n),{size,health,harm}=strength(f.heroes)
  assert.equal(f.d.size,n);assert.equal(size,n)
  for(const m of f.d.mobs){
   assert.equal(m.maxHp,Math.round(m.base[0]*health*(m.part||1)),m.type)
   assert(Math.abs(m.damage-m.base[1]*harm)<1e-9)
  }
  assert(health>before,'more heroes, more to do');before=health
 }
 // Trades and levels count too.
 const crew=(level,...paths)=>paths.map(([c,spec])=>({c,spec,level})),tank=[0,0],healer=[2,2],archer=[3,1]
 const whole=strength(crew(8,tank,healer,archer))
 assert.deepEqual([whole.health,whole.harm],growth[3])
 assert(strength(crew(8,tank,archer,archer)).harm<whole.harm,'nobody to mend')
 assert(strength(crew(8,archer,healer,archer)).harm<whole.harm,'nobody in front')
 const young=strength(crew(5,tank,healer,archer))
 assert(young.harm<whole.harm*.6&&young.health<whole.health)
 assert.deepEqual(strength(crew(18,tank,healer,archer)),whole,'it never outgrows its own strength')
 // A wounded foe keeps its share of health, and nobody leaves mid-fight to
 // make a warden smaller.
 const f=company(4),a=f.d.mobs.find(m=>m.type==='bearer')
 a.hp=a.maxHp/2
 f.d.leave(f.heroes[3])
 assert.equal(f.d.size,3);assert(Math.abs(a.hp/a.maxHp-.5)<.01)
 f.d.enter(f.heroes[3]);assert.equal(f.d.size,4)
 a.victim=f.heroes[0].id;f.d.leave(f.heroes[3]);assert.equal(f.d.size,4)
})

test('each fall of the whole company teaches it something, five times at most',()=>{
 const f=company(3),[a,b,c]=f.heroes
 const fall=()=>{for(const p of f.heroes){p.hp=0;p.dead=p.dead||1};f.tick(.1)}
 const rise=()=>{for(const p of f.heroes){p.hp=p.maxHp;p.dead=0};f.tick(.1)}
 a.hp=0;f.tick(.1);assert.equal(f.d.falls,0,'two of them still stand')
 a.hp=a.maxHp;f.tick(.1);assert(!a.buffs.secondpeal)
 for(let n=1;n<=lessons.most+2;n++){
  fall();rise()
  const most=Math.min(n,lessons.most)
  assert.equal(f.d.falls,most)
  for(const p of f.heroes){
   assert.equal(p.force.secondpeal.stacks,most)
   assert(Math.abs(p.force.secondpeal.dealt-(1+most*lessons.rise/100))<1e-9)
   assert(Math.abs(p.force.secondpeal.taken-(1-most*lessons.cut/100))<1e-9)
  }
 }
 // It stays below.
 f.d.leave(b);assert(!b.buffs.secondpeal&&a.buffs.secondpeal&&c.buffs.secondpeal)
})

test('a warden shuts the way behind the party and opens the way ahead',()=>{
 const f=company(3),[a]=f.heroes
 const way=gates.find(g=>g.until==='tallow'),back=gates.find(g=>g.lair==='tallow')
 const shut=g=>(f.d.mask()>>g.id&1)===1
 assert(shut(way)&&!shut(back))
 const across=g=>{const l=g.w>g.d?[0,2]:[2,0];return [{x:g.x-l[0],z:g.z-l[1]},{x:g.x+l[0],z:g.z+l[1]}]}
 const [from,to]=across(way),walker={...from,barred:f.d.mask()}
 for(let i=0;i<40;i++)move(walker,(to.x-from.x)/20,(to.z-from.z)/20)
 assert(dist(walker,to)>1.5,'walked through the bars')
 assert(!lineOfSight({...from,barred:f.d.mask()},to),'cast through the bars')
 for(const p of f.heroes)p.immune=true
 const w=f.face('tallow')
 assert(!shut(back),'no time to get in');f.tick(3)
 assert(shut(back))
 slay(f.d,a,w);f.tick(.1)
 assert(!shut(way)&&!shut(back));assert.deepEqual(f.d.fallen,['tallow'])
 const open={...from,barred:f.d.mask()}
 for(let i=0;i<20;i++)move(open,(to.x-from.x)/20,(to.z-from.z)/20)
 assert(dist(open,to)<3)
})

test('every danger on the floor strikes where it is drawn and can be avoided',()=>{
 const f=company(3),[a,b,c]=f.heroes
 const w=f.face('unrung'),mid=below(12,-79)
 // Stand somewhere, let one danger run its course and read the wounds.
 const wounds=(spots,kind,rest,during)=>{
  f.d.engaged=w;Object.assign(w,{duel:{t:0,clock:-1e4},cast:null,cd:1e4,immune:true});f.d.hazards=[];f.d.spared.clear()
  f.heroes.forEach((p,i)=>{Object.assign(p,{maxHp:1e5,hp:1e5,immune:false,barrier:0,lift:0,combat:0});f.place(p,{x:mid.x+spots[i][0],z:mid.z+spots[i][1]})})
  danger(f.d,w,kind,{...mid,...rest})
  const until=f.d.hazards[0].until
  while(f.realm.time<until+.1){during?.();f.tick(.05)}
  return f.heroes.map(p=>1e5-p.hp)
 }
 const hurts=(list,want,label)=>assert.deepEqual(list.map(n=>n>0),want,label+' '+list.map(Math.round))
 hurts(wounds([[0,0],[2,0],[6,0]],'blast',{radius:3,time:1}),[true,true,false],'blast')
 hurts(wounds([[0,0],[5,0],[-5,0]],'pool',{radius:2.5,time:2}),[true,false,false],'pool')
 const alone=wounds([[0,0],[8,0],[-8,0]],'share',{target:a.id,radius:3.7,time:1,force:3})
 const together=wounds([[0,0],[1,0],[-1,0]],'share',{target:a.id,radius:3.7,time:1,force:3})
 hurts(alone,[true,false,false],'share alone');hurts(together,[true,true,true],'share')
 assert(together[0]<alone[0]*.5,'sharing did not help')
 const close=wounds([[0,0],[2,0],[9,0]],'spread',{target:a.id,radius:4,time:1})
 hurts(close,[true,true,false],'spread');assert(close[1]>close[0]*1.5)
 hurts(wounds([[3,0],[5,0],[0,9]],'ring',{radius:.6,speed:6,time:1}),[true,true,false],'ring')
 // A real jump, begun as the wave comes close, clears it.
 let at=0
 hurts(wounds([[3,0],[5,0],[0,9]],'ring',{radius:.6,speed:7.2,time:1},()=>{at+=.05;if(Math.abs(at-.45)<.01)f.send(b,'move',{seq:b.seq+1,x:0,z:0,angle:0,warp:b.warp,steps:[[b.seq+1,.05,0,0,true]]})}),[true,false,false],'jumped ring')
 hurts(wounds([[0,.2],[6,0],[0,6]],'roll',{x:mid.x-6,dx:1,dz:0,speed:8,radius:1.3,time:2}),[true,true,false],'roll')
 hurts(wounds([[0,5],[5,0],[-5,-5]],'arms',{arms:1,spin:0,turn:0,radius:.9,reach:[0,12],time:1}),[true,false,false],'arms')
 hurts(wounds([[0,0],[4,0],[0,8]],'tether',{target:a.id,other:b.id,reach:12,time:1.5}),[true,true,false],'tether')
 hurts(wounds([[-7,0],[7,0],[0,8]],'tether',{target:a.id,other:b.id,reach:12,time:1.5}),[false,false,false],'broken tether')
 let burst=0
 hurts(wounds([[0,0],[1,0],[8,0]],'mound',{radius:2,time:1,burst:()=>burst++}),[true,true,false],'mound');assert.equal(burst,0)
 wounds([[8,0],[-8,0],[0,8]],'mound',{radius:2,time:1,burst:()=>burst++});assert.equal(burst,1)
})

test('each warden plays its whole score',()=>{
 const expected={
  tallow:['blast','pool','Boiling over'],
  sexton:['Turn the soil','share','mound','spread'],
  unrung:['Clapper swing','ring','blast','Come closer','arms','roll','Toll and answer','tether']
 }
 for(const [type,want] of Object.entries(expected)){
  const f=company(3)
  for(const p of f.heroes)p.immune=true
  const w=f.face(type),seen=new Set()
  for(let t=0;t<118;t+=.25){
   f.tick(.25)
   if(t===12)w.hp=Math.round(w.maxHp*.72)
   if(t===46&&!w.immune)w.hp=Math.min(w.hp,Math.round(w.maxHp*.57))
   for(const h of f.d.hazards)seen.add(h.kind)
   if(w.cast)seen.add(w.cast.title)
   if(f.d.mobs.some(m=>m.type==='votive'&&m.hp))seen.add('votive')
   for(const p of f.heroes)if(dist(p,w)>17)f.place(p,{x:w.x+1,z:w.z+4})
   if([...want,...(type==='tallow'?['votive']:[])].every(k=>seen.has(k)))break
  }
  for(const k of want)assert(seen.has(k),type+' never used '+k)
  if(type==='tallow')assert(seen.has('votive'))
 }
})

test('the Long Peal: the bell cannot be harmed and everyone runs half again as fast',()=>{
 const f=company(3),[a]=f.heroes
 for(const p of f.heroes)p.immune=true
 const w=f.face('unrung'),slow=speed(a)
 hit(f.d,a,w,5,{raw:true,sure:true})
 w.hp=Math.round(w.maxHp*peal.at)-1;f.tick(.1)
 assert(w.immune)
 const before=w.hp
 hit(f.d,a,w,500,{raw:true,sure:true});assert.equal(w.hp,before,'the bell was harmed')
 for(const p of f.heroes)assert(p.buffs.quickstep>peal.length-1)
 assert(Math.abs(speed(a)/slow-1.5)<.01,'speed '+speed(a)/slow)
 const seen=new Set()
 for(let t=0;t<peal.length-.5;t+=.25){f.tick(.25);for(const h of f.d.hazards)seen.add(h.kind);assert(w.immune,'the peal ended at '+t)}
 for(const kind of ['arms','ring','roll','blast'])assert(seen.has(kind),kind)
 f.tick(1)
 assert(!w.immune);hit(f.d,a,w,500,{raw:true,sure:true});assert(w.hp<before)
 f.tick(1);assert(!a.buffs.quickstep&&Math.abs(speed(a)/slow-1)<.01)
 // It happens once.
 w.hp=Math.round(w.maxHp*.3);f.tick(.2);assert(!w.immune)
})

test('when the party falls the warden heals, and the fallen wake by the door',()=>{
 const f=company(3)
 const w=f.face('sexton');f.tick(4)
 w.hp=Math.round(w.maxHp*.5)
 danger(f.d,w,'pool',{time:60})
 for(const p of f.heroes)Object.assign(p,{hp:0,dead:0})
 f.tick(8)
 assert.equal(w.hp,w.maxHp);assert(!f.d.engaged&&!w.duel);assert.equal(f.d.hazards.length,0)
 assert.equal(f.d.mask()&1<<gates.find(g=>g.lair==='sexton').id,0,'the way back in is shut')
 for(const p of f.heroes){f.send(p,'revive');assert(p.hp===p.maxHp&&p.delve===f.d&&dist(p,arrival)<2)}
})

test('wardens leave relics and grave money for everyone who came along',()=>{
 const f=company(3)
 for(const {type} of residents){
  const w=f.d.mobs.find(m=>m.type===type)
  for(const p of f.heroes){f.place(p,{x:w.x+2,z:w.z+4});p.immune=true}
  f.tick(.2)
  for(const p of f.heroes)w.threat.set(p.id,50)
  w.immune=false;slay(f.d,f.heroes[0],w);f.tick(.1)
  for(const p of f.heroes){
   const loot=p.loot[w.id]
   assert(loot?.items.gravemoney,type+' left nothing for '+p.name)
   const own=relics[type].filter(id=>loot.items[id])
   assert(type==='unrung'?own.length===1:own.length<=1)
  }
 }
 assert.deepEqual(f.d.fallen,residents.map(r=>r.type))
})

test('the way out, the exiled and the empty vault',()=>{
 const f=company(3),[a,b,c]=f.heroes
 f.place(a,exit);f.tick(.1)
 assert(!a.delve&&!a.barred&&!inVault(a.x,a.z)&&dist(a,door)<8)
 // The same copy waits for whoever comes back.
 f.enter(a);assert.equal(a.delve,f.d)
 f.send(c,'leave');f.tick(10);assert.equal(c.delve,f.d);f.tick(16)
 assert(!c.delve&&!inVault(c.x,c.z))
 f.realm.logout(b);assert(!f.d.players.has(b.id))
 f.d.release(a)
 f.tick(2);assert(f.realm.delves.has(f.d))
 f.d.empty=601;f.tick(.1);assert(!f.realm.delves.has(f.d))
})

test('a hero who was saved below wakes in front of the lych gate',()=>{
 const f=company(3),[a]=f.heroes,saved=JSON.parse(serialize(a))
 assert(inVault(saved.x,saved.z))
 f.realm.logout(a)
 const p=f.realm.login(saved,()=>{})
 f.tick(.1)
 assert(!p.delve&&!p.barred&&!inVault(p.x,p.z)&&dist(p,door)<8)
})
