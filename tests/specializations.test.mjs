import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from './fixture.mjs'
import {npcs} from '../shared/world.mjs'
import {CLASSES,levelCap} from '../shared/classes.mjs'
import {knownRank,castValues} from '../shared/ranks.mjs'
import {pathFor,pathsByClass} from '../shared/spellbook.mjs'
import {attach,serialize} from '../server/simulation/character.mjs'
import {hurt} from '../server/simulation/impact.mjs'

const reload=p=>attach(JSON.parse(serialize(p)),'new',()=>{})
function session(c,spec=1){
 const f=fixture({mastered:true}),p=f.add('Rook',c),e=f.mob('king',0,10)
 p.level=levelCap;p.refresh();p.energy=p.maxMana;p.hp=p.maxHp
 if(spec)f.send(p,'specialize',{id:spec})
 p.crit=-1
 p.hp=p.maxHp-70
 e.hp=e.maxHp=1e6;e.cd=e.next=1e3
 const cast=(slot,a=e,extra={})=>f.send(p,'cast',{slot,target:a.id,x:a.x,z:a.z,...extra})
 return {...f,p,e,cast}
}

test('each class has two roles, distinct lessons and its own connected talent branches',()=>{
 const unique=new Set()
 for(const [c,pair] of pathsByClass.entries()){
  assert.equal(pair.length,2)
  assert.equal(pair[0].role,CLASSES[c].role)
  assert(pair.some(p=>p.role==='DPS'))
  assert(pair.some(p=>['Tank','Healer'].includes(p.role)))
  assert(pair[0].spells[1].name!==pair[1].spells[1].name||c===0)
  for(const path of pair){
   unique.add(path.name)
   assert.equal(path.spells.length,10)
   assert.equal(path.tree.length,9)
   for(const [i,t] of path.tree.entries()){
    if(i>2)assert.equal(t.parent,i-3)
    if(i>=6)unique.add(t.name)
   }
  }
 }
 assert.equal(unique.size,14+42)
})

test('alternate trees spend independently, survive a save and switch without clearing cooldowns',()=>{
 for(let c=0;c<7;c++){
  const {p,send,tick,cast,realm}=session(c,0)
  const spend=id=>send(p,'talent',{id})
  for(const id of [1,1,4,4,7])spend(id)
  const primary=p.talents.slice()
  const swap=id=>send(p,'specialize',{id})
  p.combat=4;swap(1);assert.equal(p.spec,0);p.combat=0
  for(const id of ['1',{},null,2,-1,.1])swap(id)
  assert.equal(p.spec,0)
  swap(1)
  assert.equal(p.spec,1);assert.deepEqual(p.talents,Array(9).fill(0))
  send(p,'talent',{id:2,spec:0});assert(!p.talents[2])
  for(const id of [0,0,3,3,6])spend(id)
  const second=p.talents.slice()
  const back=reload(p)
  assert.equal(back.spec,1);assert.deepEqual(back.reserveTalents,primary)
  assert.deepEqual(back.talents,second);assert(second[6])
  cast(6,p)
  assert.equal(realm.pulses.length,1);swap(0);assert.equal(p.spec,1)
  // Cancel an active field outside combat, without modifying recovery.
  p.gcd=0
  const recovery=p.cd[6]
  swap(0)
  assert.equal(p.spec,0)
  assert.deepEqual(p.talents,primary)
  assert.equal(p.cd[6],recovery);assert.equal(realm.pulses.length,0)
  send(p,'respec');swap(1)
  assert.deepEqual(p.talents,second);assert(!p.reserveTalents.some(Boolean))
  tick(.05)
 }
})

test('all seventy lessons have three paid upgrades, ordered levels, no double billing and permanent shared ranks',()=>{
 for(let c=0;c<7;c++){
  const {p,send,place}=session(c,0)
  const teacher=npcs.find(n=>n.trainer===c).id
  p.coins=5000
  const learn=(id,rank,npc=teacher)=>send(p,'learn',{npc,id,rank})
  learn(0,2);assert.equal(knownRank(p,0),1)
  place(p,teacher)
  for(const rank of [3,-4,'2',{},4,5,1.5,null])learn(0,rank)
  p.combat=1;learn(0,2);p.combat=0
  assert.equal(p.coins,5000)
  p.coins=0;learn(0,2);assert.equal(p.ranks[0],1)
  p.coins=5000
  const bar=p.bar.slice()
  for(const spell of pathFor(p).spells){
   const {id,ranks}=spell
   assert.equal(ranks.length,4)
   for(let rank=2;rank<=4;rank++){
    const step=ranks[rank-1],funds=p.coins
    assert(step.level>ranks[rank-2].level&&step.level<=levelCap)
    assert(step.price>0)
    p.level=step.level-1;learn(id,rank);assert.equal(p.coins,funds)
    p.level++;learn(id,rank);learn(id,rank)
    assert.equal(p.coins,funds-step.price)
    assert.equal(p.ranks[id],rank)
   }
  }
  p.level=levelCap;send(p,'specialize',{id:1})
  assert.deepEqual(p.bar,bar)
  const back=reload(p)
  assert.deepEqual(back.ranks,Array(10).fill(4))
  assert.equal(back.spec,1)
  for(const spell of pathFor(back).spells){
   const {cd,scale,duration}=castValues(spell,back)
   assert(cd<spell.cd||scale>1||duration>0)
  }
 }
})

test('legacy saves learn no unearned ranks and invalid or over-budget builds are normalized',()=>{
 const {p}=session(1)
 p.level=5;delete p.ranks;delete p.spec;delete p.reserveTalents
 const hero=reload(p)
 assert.equal(hero.spec,0)
 assert.deepEqual(hero.ranks,pathFor(hero).spells.map(spell=>+(spell.level<=5)))
 hero.ranks=[999,-3,'4',NaN,2,4,3,null,{},2]
 hero.spec='1'
 hero.reserveTalents=Array(9).fill(9)
 const fixed=reload(hero)
 assert.equal(fixed.spec,0)
 assert.deepEqual(fixed.ranks,[2,1,1,1,1,0,2,1,1,0])
 assert.deepEqual(fixed.reserveTalents,[4,0,0,0,0,0,0,0,0])
})

test('every ranked lesson can be cast in both paths and affects the intended side',()=>{
 for(let c=0;c<7;c++)for(let spec=0;spec<2;spec++){
  const {p,cast,e,realm,tick,add,join}=session(c,spec)
  const ally=add('Reed');join(p,ally)
  for(const spell of pathFor(p).spells){
   const {id,aim,cost}=spell,where=pathFor(p).name+' '+spell.name
   p.ranks[id]=4;p.buffs={};p.anchor=null;p.gcd=p.special=0;p.cd.fill(0)
   p.talents=[2,2,2,2,2,2,1,1,1]
   p.x=0;p.z=13;p.energy=p.maxMana;p.hp=p.maxHp-70;p.barrier=0
   e.x=0;e.z=10;e.root=0;e.stun=0;e.hp=e.maxHp;e.threat.clear()
   p.pet=null;realm.pulses=[]
   ally.hp=10;ally.combat=4
   cast(id,aim==='ally'?ally:e)
   assert(p.gcd>0,where)
   assert((id===5?p.special:p.cd[id])>0,where)
   assert(p.energy>=0&&p.energy<=p.maxMana&&cost>0,where)
   const hp=e.hp
   tick(id===9?2.2:.1)
   assert([e.hp,p.hp,p.energy,p.barrier,p.maxHp,p.maxMana,ally.hp].every(Number.isFinite),where)
   if(aim==='ally')assert.equal(e.hp,hp,where)
   if(aim==='enemy'&&spell.k!==12&&spell.k!==31)assert(e.hp<e.maxHp,where)
  }
 }
})

test('potency stays with summoned pets, timed healing, ground fields and delayed comets',()=>{
 for(const [c,slot,wait,kind] of [[2,2,.75,'damage'],[2,1,2.1,'healing'],[1,9,2.1,'damage'],[5,6,2.1,'damage'],[6,1,0,'barrier']]){
  const trial=rank=>{
   const {p,cast,tick,e}=session(c,0)
   p.ranks[slot]=rank
   p.hp=1;p.combat=8
   cast(slot,kind==='healing'?p:e)
   p.ranks[slot]=1
   tick(wait)
   return kind==='damage'?e.maxHp-e.hp:kind==='healing'?p.hp-1:p.barrier
  }
  const one=trial(1),four=trial(4)
  assert(one>0&&four>one*1.28&&four<one*1.46,JSON.stringify({c,slot,one,four}))
 }
 const {p,cast,tick}=session(0,0)
 p.ranks[8]=4;cast(8);assert.equal(p.buffs.molten,9)
 tick(.8)
 const a=session(1,0);a.p.ranks[2]=4;a.cast(2);assert(Math.abs(a.p.cd[2]-12*.82)<.001)
})

test('Tailwind comes from real motion. It opens arcs, aids a kite and never builds enemy stacks',()=>{
 for(const spec of [0,1]){
  const {p,e,cast,send,tick,mob,join,add,place}=session(3,spec)
  const ally=add('Sol'),other=add('Bay'),foe=mob('king',-1,10)
  foe.cd=foe.next=1e3
  join(p,ally);tick(2.1);join(p,other)
  assert.equal(p.group.size,3)
  place(ally,p);place(other,p)
  p.dx=1;cast(0);assert(!p.buffs.tailwind);assert(!e.marks.has(p.id))
  tick(1.3)
  send(p,'move',{x:1,z:0,angle:0,seq:1})
  tick(.1);cast(0);assert(p.buffs.tailwind)
  tick(.7)
  p.hp=p.maxHp;other.hp=ally.hp=5
  cast(1,spec?ally:e)
  if(spec){assert(ally.hp>5&&other.hp>5);assert.equal(foe.hp,foe.maxHp)}
  else assert(foe.hp<foe.maxHp)
  assert(!e.marks.has(p.id)&&!foe.marks.has(p.id))
 }
})

test('a Timekeeper spends the fullest stars in sight, leaves other casters alone and targets party patients',()=>{
 const {p,e,cast,mob,add,join}=session(1)
 const ally=add('Sol'),other=mob('king',1,11)
 join(p,ally)
 e.marks.set(p.id,{count:2});other.marks.set(p.id,{count:3})
 other.marks.set(ally.id,{count:3})
 ally.hp=10;ally.combat=3
 cast(1,ally)
 assert(p.buffs.refraction&&p.combat>0)
 assert(ally.hp>10);assert.equal(other.hp,other.maxHp)
 assert(!other.marks.has(p.id)&&other.marks.has(ally.id))
 assert(e.marks.has(p.id))
})

test('tank and DPS choices have different taunts, threat, resource spenders and survival tools',()=>{
 for(const c of [0,6]){
  const main=session(c,0),alt=session(c)
  main.cast(2);alt.cast(2)
  assert(main.e.taunt>0);assert(!alt.e.taunt)
  assert(main.p.armor>alt.p.armor&&main.p.maxHp>alt.p.maxHp)
 }
 const s=session(0)
 for(let n=1;n<4;n++){s.cast(0);s.tick(1.3);assert.equal(s.p.charge,n)}
 s.cast(0);assert.equal(s.p.charge,0)
 const t=session(6)
 t.p.charge=3;t.cast(1);assert(!t.p.barrier&&t.e.hp<t.e.maxHp);assert(!t.p.charge)
 const w=session(4)
 w.cast(3);assert(w.e.taunt)
 w.tick(.7);w.e.marks.set(w.p.id,{count:3});w.cast(1)
 assert(w.p.barrier>0);const hp=w.p.hp;hurt(w.realm,w.e,w.p);assert.equal(w.p.hp,hp)
})

test('rank readouts display the effect at purchase and preserve flat health and return ratios',()=>{
 for(const spell of pathsByClass.flat().flatMap(path=>path.spells)){
  assert.equal(spell.ranks[0].text,spell.text)
  for(const [i,step] of spell.ranks.entries()){
   assert(!step.text.includes('NaN'))
   if(i&&spell.growth!=='recovery')assert.notEqual(step.text,spell.text,spell.name)
  }
 }
 assert.match(pathsByClass[0][0].spells[9].ranks[3].text,/251.6%.*380.8%.*25% health/)
 assert.match(pathsByClass[2][0].spells[0].ranks[3].text,/142.8%.*30% of the damage/)
 assert.match(pathsByClass[3][1].spells[1].ranks[3].text,/231.2%.*326.4%/)
 assert.match(pathsByClass[0][1].spells[5].ranks[3].text,/40% less damage for 11s/)
})
