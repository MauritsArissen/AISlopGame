import test from 'node:test'
import assert from 'node:assert/strict'
import {modernize,school} from '../server/simulation/heritage.mjs'
import {attach,newCharacter,serialize} from '../server/simulation/character.mjs'
import {CLASSES,retired} from '../shared/classes.mjs'
import {readAppearance} from '../shared/appearance.mjs'
import {allowance,barSlots,invested,knows,pathFor,pathsByClass,sound} from '../shared/spellbook.mjs'
import {items} from '../shared/content.mjs'
import {npcs} from '../shared/world.mjs'
import {fixture} from './fixture.mjs'

// A hero as version 0.12 stored one: twelve keys, ten lessons with ranks.
const veteran=(c,extra={})=>{
 const {school,...hero}=newCharacter('Maren',CLASSES[c]?c:0,1)
 delete hero.builds
 return {...hero,school:2,c,level:12,coins:300,learned:[0,1,2,3,4,5,6,7,8,9],ranks:[3,3,2,2,2,2,1,1,1,1],talents:[3,2,0,2,1,0,0,1,0],reserveTalents:Array(24).fill(0),
  bar:['s:0','s:1','s:2','i:potion','s:3','s:4','s:5','','i:bread','','',''],gear:{chest:'mail'},...extra}
}
const enter=saved=>attach(structuredClone(saved),'p1',()=>{})
test('heroes of the closed schools keep their name, face, purse and progress in a kindred one',()=>{
 for(const c of [5,6])for(const spec of [0,1])for(const known of [true,false]){
  const saved=veteran(c,{spec,xp:77,done:['petition'],inventory:{potion:2,bread:1}})
  if(!known)delete saved.appearance
  const look=known&&readAppearance(saved.appearance),p=enter(saved)
  assert.equal(p.c,retired[c].c)
  assert(CLASSES[p.c]&&p.renewed)
  for(const key of ['name','level','xp','coins','style'])assert.deepEqual(p[key],saved[key],key)
  assert.deepEqual(p.done,saved.done);assert.deepEqual(p.inventory,saved.inventory)
  assert(readAppearance(p.appearance));if(look)assert.deepEqual(p.appearance,look)
  assert(p.hp>0&&p.maxHp>200&&Number.isFinite(p.maxMana))
  const again=enter(JSON.parse(serialize(p)))
  assert.equal(again.c,p.c);assert.equal(again.school,school);assert(!again.renewed,'it happens once')
 }
})
test('every path of 0.12 finds the one that carries on in its place',()=>{
 const now=(c,spec)=>{const p=enter(veteran(c,{spec}));return [pathFor(p).name,p.crossroads]}
 assert.deepEqual([0,1,2,3,4].map(c=>[0,1].map(spec=>now(c,spec))),[
  [['Dawnguard',false],['High Noon',false]],
  [['Riftbreaker',false],['Riftbreaker',true]],
  [['Wildheart',false],['Briarcaller',false]],
  [['Hornet',false],['Hornet',true]],
  [['Redhand',false],['Redhand',true]]
 ])
})
test('whoever paid for lessons knows all that a hero of their age can know, on every path',()=>{
 for(let c=0;c<7;c++){
  const p=enter(veteran(c)),{level}=p
  for(const path of pathsByClass[p.c])for(const s of path.spells)if(s.talent===undefined)assert.equal(p.learned.includes(s.id),pathsByClass[p.c].some(q=>q.spells[s.id]?.talent===undefined&&q.spells[s.id]?.level<=level),s.name)
  assert(!p.talents.some(Boolean),'points are free to spend again');assert(sound(pathFor(p).tree,p.talents,level))
  assert.equal(allowance(level)[0]+allowance(level)[1],11);assert.equal(invested(pathFor(p).tree,p.talents,0),0)
 }
 const young=enter(veteran(2,{level:2,learned:[0,1,2],ranks:[1,1,1]}))
 assert(young.learned.every(id=>pathsByClass[2].some(path=>path.spells[id]?.level<=2)))
})
test('the bar is laid out anew. Potions and food stay on it',()=>{
 const p=enter(veteran(1))
 assert.equal(p.bar.length,barSlots);assert(p.bar.includes('i:potion')&&p.bar.includes('i:bread'))
 const spells=p.bar.filter(k=>k.startsWith('s:'));assert.equal(new Set(spells).size,spells.length);assert(spells.length>8)
 for(const key of spells)assert(knows(p,Number(key.slice(2))))
 for(const bar of [undefined,null,'x',[1,null,{}],Array(60).fill('s:0')])assert.equal(enter(veteran(0,{bar})).bar.length,barSlots)
})
test('recoveries of forgotten spells are dropped while travel and food timers continue',()=>{
 const saved=veteran(1,{recovery:{at:1000,cd:[0,9,9,9,9,9,9,9,9,9],special:40,home:60,buffs:{sap:200}}})
 const p=attach(saved,'p1',()=>{},11000)
 assert(!p.cd.some(Boolean)&&p.cd.length===pathFor(p).spells.length);assert.equal(p.home,50);assert.equal(p.buffs.sap,190)
})
test('the oldest records without lessons, talents or a bar still enter the world',()=>{
 for(let c=0;c<7;c++){
  const saved=veteran(c,{level:6});for(const key of ['learned','ranks','talents','reserveTalents','bar','spec','appearance','skills','school'])delete saved[key]
  const p=enter(saved);assert(p.learned.includes(0)&&p.bar.some(Boolean));assert(p.hp>0)
 }
 const hero=newCharacter('Ada',3,0);assert.equal(modernize(hero),hero,'present heroes pass untouched')
 assert(Object.keys(retired).every(c=>!CLASSES[c]));assert(Object.values(items).every(i=>i.c===undefined||CLASSES[i.c]))
})
test('whoever lost their trade may walk into another one, once',()=>{
 const f=fixture(),p=f.add('Alto',3)
 Object.assign(p,{level:12,crossroads:true,coins:55});p.refresh()
 const teacher=c=>npcs.find(n=>n.trainer===c).id,ask=(c,spec)=>f.send(p,'enroll',{npc:teacher(c),spec})
 ask(2,2);assert.equal(p.c,3,'not from across the square')
 f.place(p,teacher(2));p.combat=3;ask(2,2);assert.equal(p.c,3);p.combat=0
 ask(2,7);assert.equal(p.c,3)
 ask(2,2);assert.equal(p.c,2);assert.equal(pathFor(p).name,'Wildheart')
 assert.equal(p.gear.weapon,'starter2');assert.equal(p.coins,55);assert.equal(p.level,12);assert(p.inventory.starter3)
 assert(p.learned.length>12&&p.bar.filter(Boolean).length>8&&p.hp===p.maxHp&&p.pool==='mana')
 f.place(p,teacher(0));ask(0,0);assert.equal(p.c,2,'only once')
 assert.equal(enter(JSON.parse(serialize(p))).c,2)
})
