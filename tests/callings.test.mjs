import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from './fixture.mjs'
import {hurt} from '../server/simulation/impact.mjs'
import {grant} from '../server/simulation/buffs.mjs'

function fight(c){
 const f=fixture({mastered:true}),p=f.add('Mara',c),enemy=f.mob('king',0,10)
 p.level=18;p.refresh();p.hp=p.maxHp
 const cast=(slot,target=enemy)=>f.send(p,'cast',{slot,target:target.id,x:0,z:10})
 return {...f,p,enemy,cast}
}
test('Shadehand flanking keys are private and Fox Mask spends only this rogue’s marks',()=>{
 const {p,enemy,cast,tick,send,add}=fight(4)
 const second=add('Bran',4)
 enemy.angle=p.z>enemy.z?Math.PI:0
 cast(0)
 assert.equal(enemy.marks.get(p.id).count,2)
 send(second,'cast',{slot:0,target:enemy.id})
 tick(1.2);cast(0);assert.equal(enemy.marks.get(p.id).count,3)
 tick(.8);const mana=p.energy;cast(1)
 assert.equal(enemy.marks.has(p.id),false)
 assert.equal(enemy.marks.get(second.id).count,2)
 assert.equal(p.energy,mana-1)
 assert(enemy.stun>0)
})
test('Tidecaller can spend a full tide on a bleeding ally',()=>{
 const {p,cast,tick,add,join,realm,mob}=fight(5)
 const ally=add('Finch')
 join(p,ally);mob('king',1,10);mob('king',-1,10)
 cast(2);assert.equal(p.charge,3);tick(.8)
 ally.hp=7;grant(realm,ally,'bleed',4)
 cast(1,ally);assert.equal(p.charge,0)
 assert(ally.hp>7);assert(!ally.buffs.bleed)
})
test('Forgeheart redirects attacks and builds heat behind a barrier',()=>{
 const {p,enemy,cast,tick,realm}=fight(6)
 cast(0);assert.equal(p.charge,1);tick(.8)
 cast(1);const before=p.barrier
 assert(before>0);assert.equal(p.charge,0)
 hurt(realm,enemy,p,1)
 assert(p.barrier<before);assert.equal(p.charge,1)
 tick(.8);cast(3);assert.equal(enemy.victim,p.id);assert(enemy.taunt>0)
})
test('new ground arts resolve four server pulses and expire',()=>{
 for(const c of [4,5,6]){
  const {p,cast,tick,realm,enemy,messages}=fight(c)
  enemy.stun=5;const hp=enemy.hp
  cast(6);assert.equal(realm.pulses.length,1)
  tick(4.1)
  assert(enemy.hp<hp);assert.equal(realm.pulses.length,0)
  assert.equal(messages(p).filter(x=>x.type==='field'&&x.k===c*10+6).length,4)
 }
})
