import {byTree} from './fixture.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from './fixture.mjs'
import {serialize,attach,newCharacter} from '../server/simulation/character.mjs'
import {grant} from '../server/simulation/buffs.mjs'
import {spellbooks,talentTrees,startingBar} from '../shared/spellbook.mjs'

const reload=p=>attach(JSON.parse(serialize(p,1000)),'return',()=>{},1000)
test('nine shortcuts persist per hero without moving inventory or binding locked utility keys',()=>{
 const {add,send}=fixture(),p=add(),q=add('Reed')
 const bag=structuredClone(p.inventory)
 const bind=(slot,action)=>send(p,'bind',{slot,action})
 assert.deepEqual(p.bar,['s:0','s:1','','','','','','',''])
 p.level=8;p.learned.push(9)
 bind(1,'s:9');bind(4,'i:bread');bind(6,'i:starter0')
 send(p,'bind',{slot:3,from:1})
 bind(5,'')
 const saved=structuredClone(p.bar)
 assert.equal(saved[1],'');assert.equal(saved[3],'s:9');assert.equal(saved[6],'i:starter0')
 assert.equal(saved[4],'i:bread');assert.equal(saved[5],'')
 p.inventory.ore=1
 for(const value of [false,null,{},[],12,'s:10','s:0.1','s:1x','i:__proto__','i:ore','i:fists','r','mount'])bind(1,value)
 for(const slot of [9,10,-1,1.3,{},'2',null]){bind(slot,'s:2');send(p,'bind',{slot:1,from:slot})}
 delete p.inventory.ore
 assert.deepEqual(p.bar,saved)
 assert.deepEqual(p.inventory,bag)
 assert.deepEqual(q.bar,startingBar())
 delete p.inventory.bread
 assert.deepEqual(reload(p).bar,saved)
})
test('old saves keep their gear and stats while gaining a starter bar and extended talents',()=>{
 const legacy={...newCharacter('North',1,0),gear:{weapon:'starter1'},level:6,talents:[3,2,0]}
 delete legacy.bar
 const p=attach(legacy,'again',()=>{})
 assert.deepEqual(p.gear,legacy.gear)
 assert.deepEqual(p.talents,[3,2,0,0,0,0,0,0,0])
 assert.deepEqual(p.bar,startingBar())
 assert.equal(p.cd.length,10)
})
test('talent branches have two prerequisites, spend a real budget and can be reset out of combat',()=>{
 const {add,send}=fixture(),p=add('Yarrow',1)
 p.level=6;p.refresh()
 const learn=id=>send(p,'talent',{id})
 for(const id of [3,4,5,6,7,8,-1,'1',9])learn(id)
 assert(!p.talents.some(Boolean))
 const power=p.spellPower
 for(const id of [1,1,7,4,7,4,7,0])learn(id)
 assert.deepEqual(p.talents,[0,2,0,0,2,0,0,1,0])
 assert.equal(p.spellPower,power+8)
 assert.deepEqual(reload(p).talents,p.talents)
 assert.equal(talentTrees[1][7].name,'Afterglow')
 p.combat=4;send(p,'respec');assert(p.talents[7])
 p.combat=0;send(p,'respec');assert(!p.talents.some(Boolean))
 assert.equal(p.spellPower,power)
})
function scenario(c){
 const f=fixture({mastered:true}),p=f.add('Alto',c),target=f.mob('king',0,10),other=f.mob('king',1,10)
 p.level=10;p.refresh();p.hp=p.maxHp
 const cast=(slot,args={})=>f.send(p,'cast',{slot,target:target.id,...args})
 return {...f,p,target,other,cast}
}
test('each class has ten spells with distinct effects, costs, level gating and persistent recoveries',()=>{
 assert.equal(new Set(spellbooks.flat().map(s=>s.k)).size,70)
 for(let c=0;c<spellbooks.length;c++)for(let id=6;id<=9;id++){
  const {p,cast,messages}=scenario(c),spell=spellbooks[c][id]
  p.level=spell.level-1
  cast(id,{x:0,z:10});assert(!p.gcd)
  p.level=9;p.energy=spell.cost-1;cast(id,{x:0,z:10});assert(!p.gcd)
  p.energy=100;cast(id,{x:0,z:10})
  assert.equal(p.energy,100-spell.cost,spell.name)
  assert(p.gcd>0)
  assert.equal(p.cd[id],spell.cd)
  assert.equal(reload(p).cd[id],spell.cd)
  assert(messages(p).some(m=>m.type==='cast'&&m.k===spell.k))
 }
})
test('single attacks require a living explicit target and never acquire a bystander',()=>{
 for(let c=0;c<4;c++){
  const {p,cast,target,other}=scenario(c)
  for(const id of [undefined,null,'unknown',p.id,[],42]){
   cast(0,{target:id})
   assert.equal(p.gcd,0)
  }
  target.hp=0;cast(0);assert.equal(p.gcd,0)
  target.hp=target.maxHp;cast(0)
  assert(target.hp<target.maxHp)
  assert.equal(other.hp,other.maxHp)
 }
})
test('area casts require a finite clear point in range and do not depend on selected target',()=>{
 for(let c=0;c<4;c++){
  const {p,cast,place,target,other,tick,messages}=scenario(c)
  const mana=p.energy
  for(const args of [{},{x:0,z:99},{x:'0',z:10},{x:NaN,z:10},{x:Infinity,z:9}])cast(6,args)
  place(p,byTree(2));cast(6,byTree(-1))
  assert.match(messages(p).at(-1).text,/sight/)
  assert.equal(p.energy,mana);assert.equal(p.gcd,0)
  place(p,{x:0,z:12})
  cast(6,{target:null,x:0,z:10});tick(.1)
  assert(target.hp<target.maxHp);assert(other.hp<other.maxHp)
  assert(messages(p).some(m=>m.type==='field'&&m.radius>0))
  if(c===0)assert.equal(p.charge,1)
  if(c===1)assert.equal(target.marks.get(p.id).count,1)
  if(c===3)assert(target.root>0&&other.root>0)
 }
})
test('the healing field serves only party members and a mine waits until triggered or expires',()=>{
 const {p,cast,tick,add,join}=scenario(2),ally=add('Ally'),guest=add('Guest')
 join(p,ally);ally.hp=guest.hp=10;ally.combat=guest.combat=5
 cast(6,{x:0,z:10});tick(.1)
 assert(ally.hp>10);assert.equal(guest.hp,10)
 const s=scenario(3)
 s.cast(6,{x:0,z:-5});s.tick(1)
 assert.equal(s.realm.pulses.length,1)
 s.place(s.target,{x:0,z:-5});s.tick(.1)
 assert(s.target.root>0);assert.equal(s.realm.pulses.length,0)
 const missed=scenario(3)
 missed.cast(6,{x:0,z:-5});missed.tick(8.2)
 assert.equal(missed.realm.pulses.length,0)
})
test('interrupt rewards, a delayed comet and capstone interactions resolve on the server',()=>{
 const s=scenario(0)
 s.target.cast={left:1};s.cast(7)
 assert(!s.target.cast);assert.equal(s.p.charge,2)
 s.p.talents[7]=1;s.tick(.7);s.cast(0)
 assert.equal(s.p.charge,1)
 const r=scenario(1)
 r.p.talents[7]=1;r.target.cast={left:1};r.cast(7)
 assert.equal(r.target.marks.get(r.p.id).count,3)
 r.tick(.7);r.cast(1);assert.equal(r.target.marks.get(r.p.id).count,1)
 const a=scenario(1)
 a.cast(9);a.tick(1);assert.equal(a.target.hp,a.target.maxHp)
 a.tick(1.05);assert(a.target.hp<a.target.maxHp)
 assert.equal(a.other.hp,a.other.maxHp)
 const b=scenario(1)
 b.cast(9);b.place(b.p,byTree(2));b.place(b.target,byTree(-1))
 b.target.root=4;b.tick(2.1);assert.equal(b.target.hp,b.target.maxHp)
})
test('Mothlight cleanses an ally and Ghostwing evades one hit',()=>{
 const solo=scenario(2)
 solo.p.hp=5
 grant(solo.realm,solo.p,'silence',3)
 solo.cast(1,{target:solo.p.id})
 assert.equal(solo.p.hp,5)
 solo.cast(7,{target:solo.p.id})
 assert(!solo.p.buffs.silence)
 assert(solo.p.hp>5)
 const s=scenario(2),ally=s.add('Ana')
 s.join(s.p,ally);ally.hp=5
 for(const effect of ['silence','chill','bleed'])grant(s.realm,ally,effect,4)
 s.cast(7,{target:ally.id})
 assert.deepEqual(ally.buffs,{})
 assert(ally.hp>5+2*s.p.healingPower)
 const a=scenario(3)
 a.cast(8);a.target.cd=0;a.target.threat.set(a.p.id,1)
 a.target.z=a.p.z-.4
 a.tick(.1)
 assert(!a.p.buffs.ghost&&a.p.buffs.quiver)
 assert.equal(a.p.hp,a.p.maxHp)
 a.target.cd=0;a.tick(.1)
 assert(a.p.hp<a.p.maxHp)
})
