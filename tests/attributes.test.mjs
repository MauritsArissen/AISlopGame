import test from 'node:test'
import assert from 'node:assert/strict'
import {derived,flow} from '../shared/attributes.mjs'
import {items} from '../shared/content.mjs'
import {pathsByClass} from '../shared/spellbook.mjs'
import {fixture} from './fixture.mjs'
import {attach,serialize} from '../server/simulation/character.mjs'

test('strength, agility and intellect have independent effects',()=>{
 const base=derived(5,6,7),strong=derived(15,6,7),quick=derived(5,16,7),wise=derived(5,6,17)
 assert.equal(strong.physical-base.physical,10)
 assert.equal(quick.physical-base.physical,5)
 assert(quick.crit>base.crit&&strong.crit===base.crit)
 assert.equal(wise.physical,base.physical)
 assert.equal(wise.maxMana-base.maxMana,40)
 assert(wise.spellPower>base.spellPower&&wise.healingPower>base.healingPower)
 assert.equal(derived(1,9999,1).crit,.6)
 for(const it of Object.values(items))assert(!('power' in it))
})
test('a potion for a head full of runes does little for a bow arm',()=>{
 for(const [c,pool] of ['mana','mana','mana','focus','energy'].entries()){
  const {add}=fixture(),p=add('Reed',c)
  assert.equal(p.pool,pool)
  const cap=p.maxMana;p.gear.charm='voice';p.refresh();assert.equal(p.maxMana>cap,pool==='mana')
  p.combat=0;const rest=flow(p,pool);p.combat=5
  assert.equal(flow(p,pool)<rest,pool==='mana','only mana hurries after a fight')
 }
})
test('basic attacks must be paid for on success and the pool fills again by itself',()=>{
 for(const [c,paths] of pathsByClass.entries()){
  const {add,mob,send,tick,place}=fixture(),p=add('Reed',c),enemy=mob('king',0,10)
  place(p,{x:0,z:11.5});enemy.cd=enemy.next=1e3
  const spell=paths[0].spells.find(s=>s.level===1&&s.aim==='enemy'&&!s.form&&!s.spend&&s.cost&&!s.cast)
  if(!spell)continue
  const cost=p.pool==='mana'?spell.cost*p.maxMana/100:spell.cost
  const cast=()=>send(p,'cast',{slot:spell.id,target:enemy.id})
  p.learned=[...new Set([...p.learned,spell.id])]
  p.energy=cost-.1;cast()
  assert(!p.gcd&&enemy.hp===enemy.maxHp,spell.name)
  p.energy=cost;cast()
  assert(p.gcd>0&&enemy.hp<enemy.maxHp,spell.name)
  assert(Math.abs(p.energy)<1e-9);assert(p.combat>0)
  const rate=flow(p,p.pool)
  tick(.25)
  assert(Math.abs(p.energy-.25*rate)<.001)
 }
})
test('equipping intellect changes the replicated cap and removing it clamps mana across login',()=>{
 const f=fixture(),p=f.add('Shade',1),friend=f.add('Finch',0)
 const max=p.maxMana
 f.send(p,'use',{id:'starter1'})
 const more=p.maxMana;assert(more>=max+8)
 p.energy=p.maxMana
 f.realm.broadcast()
 assert.equal(f.messages(friend).findLast(m=>m.t==='state').users.find(q=>q.id===p.id).maxMana,more)
 f.send(p,'unequip',{id:'weapon'})
 assert.equal(p.energy,max)
 const back=attach({...JSON.parse(serialize(p)),energy:9999},'again',()=>{})
 assert.equal(back.maxMana,max)
 assert.equal(back.energy,max)
})
