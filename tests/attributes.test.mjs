import test from 'node:test'
import assert from 'node:assert/strict'
import {derived,manaRate} from '../shared/attributes.mjs'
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
test('basic attacks must have mana, pay on success and recover slower while fighting',()=>{
 for(const [c,[{spells}]] of pathsByClass.entries()){
  const {add,mob,send,tick}=fixture(),p=add('Reed',c),enemy=mob('king',0,10)
  const {cost,cast:wait}=spells[0]
  assert(cost>0)
  p.energy=cost-1
  const cast=()=>send(p,'cast',{slot:0,target:enemy.id})
  cast()
  assert(!p.gcd&&enemy.hp===enemy.maxHp)
  p.energy=cost
  cast()
  assert(p.gcd>0)
  // A drawn spell is paid for when it leaves the hand.
  if(wait){assert.equal(p.energy,cost);for(let n=0;enemy.hp===enemy.maxHp&&n<40;n++){p.energy=cost;tick(.05)}p.energy=0}
  assert(enemy.hp<enemy.maxHp)
  assert.equal(p.energy,0)
  assert(p.combat>0)
  const rate=manaRate(p)
  tick(.25)
  assert(Math.abs(p.energy-.25*rate)<.001)
  p.combat=0
  assert(manaRate(p)>rate)
 }
})
test('equipping intellect changes the replicated cap and removing it clamps mana across login',()=>{
 const f=fixture(),p=f.add('Shade',1),friend=f.add('Finch',0)
 const max=p.maxMana
 f.send(p,'use',{id:'starter1'})
 assert.equal(p.maxMana,max+8)
 p.energy=p.maxMana
 f.realm.broadcast()
 assert.equal(f.messages(friend).findLast(m=>m.t==='state').users.find(q=>q.id===p.id).maxMana,max+8)
 f.send(p,'unequip',{id:'weapon'})
 assert.equal(p.energy,max)
 const back=attach({...JSON.parse(serialize(p)),energy:9999},'again',()=>{})
 assert.equal(back.maxMana,max)
 assert.equal(back.energy,max)
})
