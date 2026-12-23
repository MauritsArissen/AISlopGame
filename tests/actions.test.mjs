import {byTree,fixture,talented} from './fixture.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {serialize,attach} from '../server/simulation/character.mjs'
import {grant} from '../server/simulation/buffs.mjs'
import {arsenal,pathsByClass,startingBar,barSlots} from '../shared/spellbook.mjs'

const reload=(p,later=0)=>attach(JSON.parse(serialize(p,1000)),'return',()=>{},1000+later)
test('twelve shortcuts persist per hero without moving inventory or binding locked utility keys',()=>{
 const {add,send}=fixture(),p=add(),q=add('Reed')
 const bag=structuredClone(p.inventory)
 const bind=(slot,action)=>send(p,'bind',{slot,action})
 assert.equal(barSlots,12);assert.deepEqual(p.bar,['s:0','s:1',...Array(10).fill('')])
 p.level=8;p.learned.push(9)
 bind(1,'s:9');bind(4,'i:bread');bind(11,'i:starter0')
 send(p,'bind',{slot:3,from:1})
 bind(5,'')
 const saved=structuredClone(p.bar)
 assert.equal(saved[1],'');assert.equal(saved[3],'s:9');assert.equal(saved[11],'i:starter0')
 assert.equal(saved[4],'i:bread');assert.equal(saved[5],'')
 p.inventory.ore=1
 for(const value of [false,null,{},[],12,'s:10','s:13','s:0.1','s:1x','i:__proto__','i:ore','i:fists','r','mount'])bind(1,value)
 for(const slot of [12,13,-1,1.3,{},'2',null]){bind(slot,'s:0');send(p,'bind',{slot:1,from:slot})}
 delete p.inventory.ore
 assert.deepEqual(p.bar,saved)
 assert.deepEqual(p.inventory,bag)
 assert.deepEqual(q.bar,startingBar())
 delete p.inventory.bread
 assert.deepEqual(reload(p).bar,saved)
})
test('a talent ability can be bound once it is learned and leaves the bar with its point',()=>{
 const {add,send}=fixture({mastered:18}),p=add('Reed',0)
 p.talents=talented(0,0,'aa');p.refresh()
 const node=p.kit.find(s=>s.key==='binding')
 send(p,'cast',{slot:node.id,target:p.id});assert(!p.gcd)
 send(p,'bind',{slot:4,action:'s:'+node.id});assert.equal(p.bar[4],'')
 send(p,'talent',{id:node.talent});assert(p.talents[node.talent])
 assert(p.bar.includes('s:'+node.id),'it lands on the first free key')
 assert.deepEqual(reload(p).bar,p.bar)
 send(p,'untalent',{id:node.talent});assert(!p.bar.includes('s:'+node.id))
})
function scenario(c,spec=0){
 const f=fixture({mastered:18}),p=f.add('Alto',c)
 p.spec=spec;p.talents=talented(c,spec);p.refresh();p.hp=p.maxHp;p.crit=-9
 const [target,other]=[0,1].map(x=>Object.assign(f.mob('king',x,10),{cd:1e3,next:1e3,root:1e3}))
 const id=key=>p.kit.find(s=>s.key===key).id
 const cast=(slot,args={})=>f.send(p,'cast',{slot:typeof slot==='string'?id(slot):slot,target:target.id,...args})
 return {...f,p,target,other,cast,id}
}
test('every specialization has ten lessons and three talents of its own with authoritative costs and recoveries',()=>{
 assert.equal(new Set(arsenal.map(a=>a.key)).size,arsenal.length)
 assert.equal(new Set(arsenal.map(a=>a.name)).size,arsenal.length)
 for(const [c,pair] of pathsByClass.entries())for(const [spec,{spells}] of pair.entries()){
  assert.equal(spells.length,13)
  for(const spell of spells.slice(0,10)){
   const {p,cast,messages,target}=scenario(c,spec),{id,name}=spell,at={x:0,z:10}
   target.hp=target.maxHp*.3;p.charge=5
   p.level=spell.level-1;if(p.level){cast(id,at);assert(!p.gcd&&!p.casting,name+' needs its level')}
   p.level=18
   if(spell.cost){p.energy=spell.cost-1;cast(id,at);assert(!p.gcd&&!p.casting,name+' needs mana')}
   if(spell.spend){p.charge=spell.spend-1;p.energy=99;cast(id,at);assert(!p.gcd,name+' needs its resource');p.charge=5}
   p.energy=100;cast(id,at)
   assert(messages(p).some(m=>m.type===(spell.cast?'begin':'cast')&&m.k===spell.k),name)
   assert.equal(p.gcd>0,!spell.reflex,name)
   if(spell.cast)continue
   assert.equal(p.energy,100-spell.cost,name)
   assert.equal(p.charge,spell.spend?spell.all?0:5-spell.spend:5,name)
   if(!spell.cd)continue
   const cd=p.kit[id].cd
   assert.equal(p.cd[id],cd,name);assert.equal(reload(p).cd[id],cd)
   assert(Math.abs(reload(p,1500).cd[id]-Math.max(0,cd-1.5))<.001,'recovery continues offline')
   p.gcd=0;p.energy=100;p.charge=5;const count=messages(p).filter(m=>m.type==='cast').length
   if(p.anchor)continue
   cast(id,at);assert.equal(messages(p).filter(m=>m.type==='cast').length,count,name+' has not recovered')
  }
 }
})
test('charges recover one after another and survive a return',()=>{
 const {p,cast,tick,id}=scenario(0,1)
 p.talents=talented(0,1,'','d');p.refresh()
 const n=id('sunrush'),{cd,charges}=p.kit[n]
 assert.equal(charges,2)
 cast('sunrush');p.gcd=0;tick(1);cast('sunrush');p.gcd=0
 assert.equal(p.used[n],2);assert(Math.abs(p.cd[n]-(cd-1))<.01)
 assert.equal(reload(p).used[n],2)
 tick(cd-1);assert.equal(p.used[n],1);assert(p.cd[n]>cd-.2,'the second starts when the first is back')
 tick(cd);assert.equal(p.used[n],0);assert(!p.cd[n])
})
test('single attacks require a living explicit target and never acquire a bystander',()=>{
 for(let c=0;c<pathsByClass.length;c++){
  const {p,cast,target,other,tick}=scenario(c)
  for(const id of [undefined,null,'unknown',p.id,[],42]){
   cast(0,{target:id})
   assert.equal(p.gcd,0);assert(!p.casting)
  }
  target.hp=0;cast(0);assert.equal(p.gcd,0)
  target.hp=target.maxHp;cast(0);tick(p.casting?1.5:0)
  assert(target.hp<target.maxHp)
  assert.equal(other.hp,other.maxHp)
 }
})
test('area casts require a finite clear point in range and do not depend on selected target',()=>{
 for(const [c,spec,key] of [[1,0,'starfall'],[2,1,'thornfield'],[3,0,'snare'],[4,0,'alley']]){
  const {p,cast,place,target,other,tick}=scenario(c,spec)
  const mana=p.energy;p.charge=3
  for(const args of [{},{x:0,z:99},{x:'0',z:10},{x:NaN,z:10},{x:Infinity,z:9}])cast(key,args)
  assert.equal(p.gcd,0)
  place(p,byTree(2));cast(key,byTree(-1))
  assert.equal(p.energy,mana);assert.equal(p.gcd,0)
  place(p,{x:0,z:12})
  cast(key,{target:null,x:0,z:10});tick(1.1)
  assert(p.energy<mana||p.charge<3)
  assert(target.hp<target.maxHp,key);assert(other.hp<other.maxHp,key)
 }
})
test('range, sight and a missing victim cost nothing',()=>{
 const {p,target,other,cast,place,messages}=scenario(1)
 const mana=p.energy
 cast(0,{target:'missing'});assert.equal(p.gcd,0)
 target.z=-29;cast('moonbrand');assert.equal(p.energy,mana);assert.match(messages(p).at(-1).text,/range/)
 place(p,byTree(2));place(other,byTree(-1));cast('moonbrand',{target:other.id})
 assert.equal(p.energy,mana);assert.match(messages(p).at(-1).text,/sight/)
})
test('a drawn spell ends when its caster walks, jumps, is hushed or lets go',()=>{
 const start=()=>{const s=scenario(1);s.cast('starbolt');s.tick(.3);assert(s.p.casting);return s}
 {const s=start();s.tick(1.4);assert(s.target.hp<s.target.maxHp);assert.equal(s.p.charge,1)}
 {const s=start();s.send(s.p,'move',{x:1,z:0,angle:0,seq:1});s.tick(.1);assert(!s.p.casting&&!s.p.gcd);s.tick(1.5);assert.equal(s.target.hp,s.target.maxHp);assert.equal(s.p.energy,s.p.maxMana)}
 {const s=start();s.send(s.p,'move',{x:0,z:0,angle:0,seq:1,jump:true});s.tick(.1);assert(!s.p.casting)}
 {const s=start();grant(s.realm,s.p,'silence',3);assert(!s.p.casting)}
 {const s=start();s.send(s.p,'stopCast');assert(!s.p.casting&&!s.p.gcd)}
 {const s=start();s.target.hp=0;s.target.recover=99;s.tick(1.5);assert(!s.p.casting&&!s.p.charge)}
 {const s=start();s.place(s.p,{x:0,z:60});s.tick(1.5);assert.equal(s.target.hp,s.target.maxHp)}
 // A bow keeps shooting on the run. A channel closes at the first step.
 const s=scenario(1);s.cast('torrent');s.tick(1.05)
 const one=s.target.maxHp-s.target.hp;assert(one>0)
 s.send(s.p,'move',{x:1,z:0,angle:0,seq:1});s.tick(2)
 assert.equal(s.target.maxHp-s.target.hp,one);assert.equal(s.p.charge,0)
})
test('haste shortens casts and the global recovery together',()=>{
 const s=scenario(1);s.cast('starbolt');const slow=[s.p.casting.total,s.p.gcd]
 const h=scenario(1);h.cast('midnight');h.cast('starbolt')
 assert(Math.abs(h.p.casting.total*1.3-slow[0])<.01&&Math.abs(h.p.gcd*1.3-slow[1])<.01)
 assert.equal(slow[1],1)
})
