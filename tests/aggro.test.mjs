// How a fight begins, whom a creature goes for and when it has had enough.
import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture,field,master} from './fixture.mjs'
import {beasts,bosses,spawns,dist,pathDistance,settlements,waystones,solid} from '../shared/world.mjs'
import {temper,neutral} from '../shared/world/tempers.mjs'
import {vaultBeasts} from '../shared/world/mourners.mjs'
import {hit,heal,taunt} from '../server/simulation/impact.mjs'
import {range,sight,guarded} from '../server/simulation/senses.mjs'
import {leash,spawn} from '../server/simulation/combat.mjs'
import {standing,margin,grip} from '../server/simulation/threat.mjs'
import {chase,homeward} from '../server/simulation/navigation.mjs'
import {door} from '../shared/world/lychgate.mjs'
import {processions} from '../shared/world/tollgrave.mjs'

const at=(x=0,z=0)=>({x:field.x+x,z:field.z+z})
// A stage in the open. Nobody strolls off while somebody measures.
function meadow(...crew){
 const f=fixture(),mob=(type,x,z)=>{
  const a=f.mob(type,field.x+x,field.z+z)
  a.leisure={wait:1e9};a.next=1e9
  return a
 }
 const heroes=crew.map(([c,spec=0,level=5,x=0,z=0],i)=>{
  const p=master(f.add('Hero'+'abcde'[i],c),level,spec)
  p.crit=-9;p.maxHp=p.hp=1e5;f.place(p,at(x,z))
  return p
 })
 return {...f,mob,heroes}
}
const wound=(f,p,a,n,extra)=>hit(f.realm,p,a,n,{raw:true,sure:true,quiet:true,...extra})

test('every creature has a temper, and each clan is made of creatures that exist',()=>{
 for(const type of neutral)assert(beasts[type],type+' is neutral but does not exist')
 let calm=0,all=0
 for(const s of spawns)if(!bosses.includes(s.type)){all++;calm+=neutral.has(s.type)}
 assert(calm/all>.25&&calm/all<.5,'neutral share '+calm/all)
 for(const [type,[,family]] of Object.entries(beasts)){
  const t=temper(type,family)
  assert(t.run>=4.5&&t.run<=6.5,type)
  assert(!t.coward||t.call>0,type+' runs for help that never comes')
  assert(!t.neutral||!t.watchman,type)
  if(vaultBeasts[type])assert(t.clan==='below'&&!t.neutral&&!t.coward,type)
 }
 // The first hunts of the game do not start themselves.
 for(const type of ['wolf','boar'])assert(neutral.has(type))
})

test('a neutral creature minds its own business until somebody hurts it',()=>{
 const f=meadow([0]),[p]=f.heroes,boar=f.mob('tusker',2,0),other=f.mob('tusker',-3,0),dire=f.mob('dire',0,40)
 f.tick(4)
 assert(!boar.victim&&!boar.threat.size&&!p.combat)
 wound(f,p,boar,1);f.tick(3)
 assert.equal(boar.victim,p.id);assert(p.hp<p.maxHp&&p.combat)
 assert(!other.threat.size,'a loner came to help')
 f.place(p,at(0,36));f.tick(.1)
 assert.equal(dire.victim,p.id,'a hostile creature looked away')
})

test('creatures see further when they outrank you, never through a wall and never into a town',()=>{
 const f=meadow([0,0,3]),[p]=f.heroes,a=f.mob('dire',0,0)
 assert.equal(range(a,p),sight)
 f.place(p,at(sight+.4));f.tick(.5);assert(!a.victim)
 f.place(p,at(sight-.4));f.tick(.1);assert.equal(a.victim,p.id)
 for(const [level,wide] of [[1,sight+1.6],[8,sight-4],[18,3.5]]){p.level=level;assert(Math.abs(range(a,p)-wide)<1e-9)}
 // The gate of Bellhaven, a waystone in the wild and a hero who just woke up.
 for(const spot of [{x:0,z:12},waystones.find(w=>!settlements.some(t=>dist(t,w)<t.r))].filter(Boolean)){
  const g=fixture(),q=g.add(),b=g.mob('dire',spot.x+3,spot.z)
  g.place(q,spot);g.tick(1);assert(!b.victim,'attacked at '+spot.x)
 }
 const g=meadow([0]),[q]=g.heroes,b=g.mob('dire',3,0)
 q.settle=2;g.tick(1.5);assert(!b.victim);g.tick(1);assert.equal(b.victim,q.id)
})

test('friends within earshot join in, but one careless step never wakes the valley',()=>{
 const f=meadow([0,0,2]),[p]=f.heroes
 const [a,b,c]=[f.mob('tunnelrat',20,0),f.mob('tunnelrat',28,0),f.mob('tunnelrat',36,0)]
 const stranger=f.mob('cutpurse',20,4)
 stranger.sight=.1;a.run=.01
 wound(f,p,a,1);f.tick(.5)
 assert(a.victim&&!b.victim,'help came before anybody called')
 f.tick(1);assert.equal(b.victim,p.id)
 f.tick(3);assert(!c.victim,'the call was passed on')
 assert(!stranger.victim,'a stranger answered')
 // A herd stands together even though it never starts a fight.
 const g=meadow([0,0,5]),[q]=g.heroes,[one,two]=[g.mob('bison',4,0),g.mob('bison',10,0)]
 g.tick(3);assert(!one.victim&&!two.victim)
 wound(g,q,one,1);g.tick(1.5);assert(one.victim&&two.victim)
})

test('it takes a clear lead to turn a creature around: a tenth up close, three tenths from afar',()=>{
 const f=meadow([4],[3],[4]),[near,far,late]=f.heroes,a=f.mob('ogre',1.5,0)
 f.place(far,at(-18));f.place(late,at(0,2));a.root=1e3
 wound(f,near,a,100);f.tick(.1);assert.equal(a.victim,near.id)
 assert.equal(margin(a,late),1.1);assert.equal(margin(a,far),1.3)
 wound(f,late,a,109);wound(f,far,a,129);f.tick(.1);assert.equal(a.victim,near.id)
 assert.equal(standing(f.realm,a,far),95);assert(standing(f.realm,a,near)>=100&&standing(f.realm,a,near)<=105)
 wound(f,late,a,2);f.tick(.1);assert.equal(a.victim,late.id)
 wound(f,far,a,16);f.tick(.1);assert.equal(a.victim,far.id)
 // Everybody learns their own place, and nobody else's.
 f.realm.broadcast()
 for(const p of [near,far,late]){
  const row=f.messages(p).filter(m=>m.t==='state').at(-1).monsters.find(m=>m[0]===a.id)
  assert.equal(row[13],standing(f.realm,a,p))
 }
 far.hp=0;f.tick(.1);assert.equal(a.victim,late.id)
})

test('guardians hold attention, a taunt takes it at once and healing is noticed by all of them',()=>{
 const f=meadow([0,0],[1,0],[2,2]),[wall,mage,healer]=f.heroes
 const foes=[f.mob('ogre',1.5,0),f.mob('ogre',-1.5,0)]
 f.place(mage,at(0,15));f.place(healer,at(0,14))
 for(const a of foes){a.root=1e3;wound(f,wall,a,100)}
 f.tick(.1)
 assert.equal(foes[0].threat.get(wall.id),100*grip)
 wound(f,mage,foes[0],380);f.tick(.1);assert.equal(foes[0].victim,wall.id)
 wound(f,mage,foes[0],20);f.tick(.1);assert.equal(foes[0].victim,mage.id)
 taunt(foes[0],wall,3);f.tick(.1);assert.equal(foes[0].victim,wall.id)
 f.tick(3.2);assert.equal(foes[0].victim,wall.id,'the taunt did not catch up')
 wall.hp-=2000
 const done=heal(f.realm,healer,wall,400,{quiet:true})
 for(const a of foes)assert(Math.abs(a.threat.get(healer.id)-done/4)<1e-6)
 // A trick shakes off half of it, all of it, or hands it to a friend.
 for(const [c,spec,key,share] of [[1,0,'threeofyou',.5],[3,0,'playdead',undefined],[4,0,'vanish',undefined]]){
  const g=meadow([c,spec,18]),[p]=g.heroes,a=g.mob('ogre',3,0)
  a.root=1e3;wound(g,p,a,300);const before=a.threat.get(p.id)
  g.send(p,'cast',{slot:p.kit.find(s=>s.key===key).id,target:p.id})
  assert.equal(a.threat.get(p.id),share&&before*share,key)
 }
 const g=meadow([4,0,18],[0,0,18,1]),[rogue,shield]=g.heroes,a=g.mob('ogre',2,0)
 g.join(rogue,shield);wound(g,shield,a,1)
 g.send(rogue,'cast',{slot:rogue.kit.find(s=>s.key==='framejob').id,target:shield.id})
 wound(g,rogue,a,500);assert(!a.threat.get(rogue.id)&&a.threat.get(shield.id)>1000)
})

test('a wolf holds attention for a lone hero and leaves it to the guardian in a party',()=>{
 const f=meadow([2,1,8]),[p]=f.heroes,a=f.mob('ogre',12,0)
 const call=(f,p)=>{f.send(p,'cast',{slot:p.kit.find(s=>s.key==='kindredwolf').id});return p.helpers[0]}
 const wolf=call(f,p)
 assert(wolf);wolf.hp=1e5
 wound(f,p,a,10);wolf.target=a.id;f.tick(6)
 assert.equal(a.victim,wolf.id);assert.equal(p.hp,p.maxHp);assert(wolf.hp<1e5)
 wolf.hp=0;f.tick(.2);assert.equal(a.victim,p.id,'it forgot the hero behind the wolf')
 const g=meadow([2,1,8],[0,0,8]),[q,wall]=g.heroes,b=g.mob('ogre',2,0)
 g.join(q,wall);const w=call(g,q);wound(g,q,b,10,{by:w});assert.equal(b.threat.get(w.id),10)
})

test('a coward runs to a friend, and a taunt or a snare keeps it where it is',()=>{
 for(const stop of [null,'root','taunt']){
  const f=meadow([0,0,5]),[p]=f.heroes,a=f.mob('cutpurse',1.5,0),b=f.mob('cutpurse',20,0)
  b.sight=.1;wound(f,p,a,1);f.tick(1);assert(!b.victim)
  if(stop==='root')a.root=9
  if(stop==='taunt')taunt(a,p,9)
  a.hp=a.maxHp*.15;f.tick(1)
  assert.equal(!!a.flight,!stop);if(stop)continue
  assert(f.messages(p).some(m=>m.kind==='emote'&&/run away/.test(m.text)))
  f.tick(4);assert.equal(b.victim,p.id,'nobody was fetched')
  // It loses its nerve once.
  assert(a.fled);f.tick(9);assert(!a.flight&&a.victim)
 }
 const f=meadow([0]),[p]=f.heroes,a=f.mob('shade',1.5,0)
 wound(f,p,a,1);a.hp=a.maxHp*.1;f.tick(1);assert(!a.flight,'the dead do not run')
})

test('a chase ends at the leash, and nothing can harm a creature on its way back to where it stood',()=>{
 for(const angry of [false,true]){
  const f=meadow([3,0,5]),[p]=f.heroes,a=f.mob('dire',0,-30)
  // The fight begins a few steps from home.
  a.x+=3
  const post={x:a.x,z:a.z}
  f.place(p,{x:a.x,z:a.z+3});p.immune=true;f.tick(.1);assert.equal(a.victim,p.id)
  let far=0
  for(let i=0;i<400&&!a.returning;i++){
   f.place(p,{x:p.x,z:p.z+.3});if(dist(p,a)>9)f.place(p,{x:a.x,z:a.z+9})
   if(!angry)a.heat=-99
   f.tick(.05);far=Math.max(far,dist(a,post))
  }
  assert(a.returning)
  const end=angry?leash.angry:leash.calm
  assert(Math.abs(far-end)<1,'turned back after '+far)
  assert.equal(a.hp,a.maxHp);assert(!a.threat.size)
  const hp=a.hp;wound(f,p,a,50);taunt(a,p,5)
  assert(a.hp===hp&&!a.threat.size&&!a.taunt)
  f.place(p,at(300));f.tick(12)
  assert(!a.returning&&dist(a,post)<.2,'it went '+dist(a,post).toFixed(1)+' m wide')
 }
})

test('a named beast follows further and says so before it turns back',()=>{
 const f=meadow([3,0,5]),[p]=f.heroes,a=f.mob('king',0,0),post={x:a.x,z:a.z}
 // Walk where no town stands in the way, and carry it past the trees.
 const way=[...Array(16).keys()].map(k=>[Math.sin(k*Math.PI/8),Math.cos(k*Math.PI/8)])
  .find(([x,z])=>[...Array(48).keys()].every(n=>!guarded({x:post.x+2*n*x,z:post.z+2*n*z},.78)))
 const ahead=(o,n)=>({x:o.x+way[0]*n,z:o.z+way[1]*n})
 f.place(p,ahead(a,2));p.immune=true;f.tick(.1);assert.equal(a.victim,p.id)
 const warned=()=>f.messages(p).some(m=>/about to turn back/.test(m.text||''))
 let far=0,told=0
 for(let i=0;i<600&&!a.returning;i++){
  Object.assign(a,ahead(post,i*.2),{heat:f.realm.time,blocked:0});f.place(p,ahead(a,2))
  f.tick(.05);if(!a.returning)far=dist(a,post)
  if(!told&&warned())told=far
 }
 assert(a.returning&&Math.abs(far-leash.angry-leash.named)<1,'turned back after '+far)
 assert(Math.abs(told-(far-leash.notice))<2,'said so after '+told)
})

test('an attack at the very end of the way home does not trip over an empty trail',()=>{
 const home=at(),a={x:home.x,z:home.z,home,trail:[]}
 assert(chase(a,at(6),.3,0));assert.equal(a.trail.length>0,true)
 for(let i=0;i<9;i++)homeward(a,.3,i)
 assert(dist(a,home)<.01)
})

test('creatures stroll near home, watchmen walk between the fires, and both keep off the road',()=>{
 const f=fixture({population:true}),p=f.add(),some=spawns.map((s,i)=>i).filter(i=>i%97===0&&!bosses.includes(spawns[i].type))
 p.immune=true
 let moved=0
 for(const i of some.slice(0,40)){
  const a=f.realm.mobs[i];p.settle=1e9;f.place(p,{x:a.x+30,z:a.z})
  // Look at one camp at a time and let the rest of the world be.
  const all=f.realm.mobs;f.realm.mobs=all.filter(b=>dist(b.home,a.home)<34)
  let far=0,road=Infinity
  for(let k=0;k<30;k++){f.tick(1);far=Math.max(far,dist(a,a.home));road=Math.min(road,pathDistance(a.x,a.z))}
  assert(!solid(a.x,a.z,.3)&&!guarded(a),a.type)
  assert(far<(a.leisure?.beat?31:7.3),a.type+' strolled '+far.toFixed(1)+' m')
  assert(road>Math.min(7,pathDistance(a.home.x,a.home.z)-1),a.type+' walks on the road')
  moved+=far>1
  f.realm.mobs=all
 }
 assert(moved>20,'only '+moved+' moved')
 assert(spawns.some((s,i)=>i%4===0&&spawn(s,i).watchman))
})

test('the pallbearer walks his round, stays clear of the other packs and brings his hounds along',()=>{
 const f=fixture(),party=['Ada','Bo','Cy'].map((name,i)=>master(f.add(name,i),7))
 for(const p of party)f.place(p,{x:door.x,z:door.z+9})
 for(const p of party.slice(1)){f.join(party[0],p);f.tick(2.1)}
 for(const p of party){p.knocked=0;p.combat=0;f.place(p,door);f.tick(.05)}
 const d=party[0].delve,[id]=Object.keys(processions),mates=d.mobs.filter(a=>a.pack===id)
 const others=d.mobs.filter(a=>a.pack!==id&&a.hp&&!a.gone)
 assert.equal(mates.length,processions[id].places.length)
 const visited=new Set(),begin=mates.map(a=>({x:a.x,z:a.z}))
 let gap=Infinity,spread=0
 for(let i=0;i<1400;i++){
  f.tick(.05)
  processions[id].beat.forEach((to,k)=>{if(dist(mates[0],to)<.5)visited.add(k)})
  for(const a of mates){assert(!solid(a.x,a.z,.3));for(const b of others)gap=Math.min(gap,dist(a,b))}
  if(i>200)spread=Math.max(spread,...mates.map(a=>dist(a,mates[0])))
 }
 assert.equal(visited.size,processions[id].beat.length,'corners '+[...visited])
 assert(gap>10,'only '+gap.toFixed(1)+' m from another pack')
 assert(spread<6,'the hounds fell '+spread.toFixed(1)+' m behind')
 assert(mates.some((a,i)=>dist(a,begin[i])>1)&&!mates.some(a=>a.victim))
 // Seen by one of them is seen by all of them.
 for(const p of party){p.settle=0;p.maxHp=p.hp=1e6}
 f.place(party[0],{x:mates[0].x+4,z:mates[0].z});d.tick(.05)
 f.tick(.2)
 assert(mates.every(a=>a.victim))
})

test('the watch turns a creature around at the first houses, and a fight in town stays in town',()=>{
 const f=fixture(),p=f.add();p.immune=true
 const gate={x:0,z:12},town=settlements.find(t=>dist(t,gate)<t.r)
 const away={x:town.x-(town.r+9),z:town.z}
 const a=f.mob('dire',away.x,away.z);a.leisure={wait:1e9}
 assert(!guarded(a))
 f.place(p,{x:a.x,z:a.z});wound(f,p,a,1);f.tick(.1);assert(a.victim)
 // Straight to the middle of town, with the wolf at our heels.
 for(let i=0;i<500&&!a.returning;i++){f.place(p,{x:Math.min(town.x,a.x+5),z:a.z});a.heat=f.realm.time;f.tick(.05)}
 assert(a.returning&&!guarded(a,.7),'it went '+dist(a,town).toFixed(0)+' m from the middle')
})
