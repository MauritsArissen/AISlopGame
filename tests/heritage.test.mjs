import test from 'node:test'
import assert from 'node:assert/strict'
import {modernize,school} from '../server/simulation/heritage.mjs'
import {attach,newCharacter,serialize} from '../server/simulation/character.mjs'
import {CLASSES,retired} from '../shared/classes.mjs'
import {readAppearance} from '../shared/appearance.mjs'
import {allowance,barSlots,invested,knownRank,pathFor,sound} from '../shared/spellbook.mjs'
import {items} from '../shared/content.mjs'

// A hero as version 0.10 stored one: nine keys, nine talents, ten lessons.
const veteran=(c,extra={})=>{
 const {school,...hero}=newCharacter('Maren',CLASSES[c]?c:0,1)
 return {...hero,c,level:12,coins:300,learned:[0,1,2,3,4,5,6,7,8,9],ranks:[3,3,2,2,2,2,1,1,1,1],talents:[3,2,0,2,1,0,0,1,0],reserveTalents:Array(9).fill(0),
  bar:['s:0','s:1','s:2','i:potion','s:3','s:4','s:5','','i:bread'],gear:{chest:'mail'},...extra}
}
const enter=saved=>attach(structuredClone(saved),'p1',()=>{})
test('heroes of the closed schools keep their name, face, purse and progress in a kindred one',()=>{
 for(const c of [5,6])for(const spec of [0,1])for(const known of [true,false]){
  const saved=veteran(c,{spec,xp:77,done:['petition'],inventory:{potion:2,bread:1}})
  if(!known)delete saved.appearance
  const look=known&&readAppearance(saved.appearance),p=enter(saved)
  assert.equal(p.c,retired[c].c);assert.equal(p.spec,retired[c].spec[spec])
  assert(CLASSES[p.c]&&p.renewed)
  for(const key of ['name','level','xp','coins','style'])assert.deepEqual(p[key],saved[key],key)
  assert.deepEqual(p.done,saved.done);assert.deepEqual(p.inventory,saved.inventory)
  assert(readAppearance(p.appearance));if(look)assert.deepEqual(p.appearance,look)
  assert(p.hp>0&&p.maxHp>200&&Number.isFinite(p.maxMana))
  const again=enter(JSON.parse(serialize(p)))
  assert.equal(again.c,p.c);assert.equal(again.school,school);assert(!again.renewed,'it happens once')
 }
 // The two water mages were a healer and a fighter, the two smiths a tank and a fighter.
 const roles=[5,6].map(c=>[0,1].map(spec=>pathFor(enter(veteran(c,{spec}))).role))
 assert.deepEqual(roles,[['Healer','DPS'],['Tank','DPS']])
})
test('lessons and ranks that were paid for come back as the new ones',()=>{
 for(let c=0;c<7;c++){
  const saved=veteran(c),p=enter(saved)
  assert.equal(p.learned.length,saved.learned.length)
  assert.equal(p.ranks.reduce((n,r)=>n+r,0),saved.ranks.reduce((n,r)=>n+r,0),'every paid rank')
  assert(p.ranks.every((r,id)=>r<=pathFor(p).spells[id].ranks.filter(s=>s.level<=p.level).length))
  assert(!p.talents.some(Boolean),'points are free to spend again');assert(sound(pathFor(p).tree,p.talents,p.level))
  assert.equal(allowance(p.level)[0]+allowance(p.level)[1],11);assert.equal(invested(pathFor(p).tree,p.talents,0),0)
 }
 const young=enter(veteran(2,{level:2,learned:[0,1,2],ranks:[1,1,1]}));assert.deepEqual(young.learned,[0,1,2])
})
test('a nine key bar grows to twelve. Potions and food stay under the same fingers',()=>{
 const p=enter(veteran(1))
 assert.equal(p.bar.length,barSlots);assert.equal(p.bar[3],'i:potion');assert.equal(p.bar[8],'i:bread')
 const spells=p.bar.filter(k=>k.startsWith('s:'));assert.equal(new Set(spells).size,10)
 for(const key of spells)assert(knownRank(p,Number(key.slice(2))))
 for(const bar of [undefined,null,'x',[1,null,{}],Array(40).fill('s:0')])assert.equal(enter(veteran(0,{bar})).bar.length,barSlots)
})
test('recoveries of forgotten spells are dropped while travel and food timers continue',()=>{
 const saved=veteran(1,{recovery:{at:1000,cd:[0,9,9,9,9,9,9,9,9,9],special:40,home:60,buffs:{sap:200}}})
 const p=attach(saved,'p1',()=>{},11000)
 assert(!p.cd.some(Boolean)&&p.cd.length===13);assert.equal(p.home,50);assert.equal(p.buffs.sap,190)
})
test('the oldest records without lessons, talents or a bar still enter the world',()=>{
 for(let c=0;c<7;c++){
  const saved=veteran(c,{level:6});for(const key of ['learned','ranks','talents','reserveTalents','bar','spec','appearance','skills'])delete saved[key]
  const p=enter(saved);assert.deepEqual(p.learned,[0,1]);assert.deepEqual(p.bar.slice(0,2),['s:0','s:1']);assert(p.hp>0)
 }
 const hero=newCharacter('Ada',3,0);assert.equal(modernize(hero),hero,'present heroes pass untouched')
 assert(Object.keys(retired).every(c=>!CLASSES[c]));assert(Object.values(items).every(i=>i.c===undefined||CLASSES[i.c]))
})
