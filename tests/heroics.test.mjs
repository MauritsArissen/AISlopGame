import {byTree} from './fixture.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from './fixture.mjs'
import {attach,serialize} from '../server/simulation/character.mjs'
import {grant} from '../server/simulation/buffs.mjs'
import {heroicLevel,heroics,xpFor,buffs} from '../shared/classes.mjs'
import {effectGrids} from '../tools/art/icons.mjs'
import {speed} from '../shared/world.mjs'

function trial(c){
 const f=fixture({mastered:true}),p=f.add('Fable',c),q=f.add('Leaf',2)
 f.join(p,q)
 f.place(p,{x:0,z:13});f.place(q,{x:0,z:4})
 const cast=(slot=5,to=q)=>f.send(p,'cast',{slot,target:to.id})
 p.level=heroicLevel;p.refresh();p.hp=p.maxHp
 return {...f,p,q,cast}
}
test('heroic unlock, focus, global cooldown and saved recovery are authoritative',()=>{
 for(let c=0;c<4;c++){
  const {p,q,cast,mob}=trial(c),to=c===3?mob('king'):q
  const [,cd,cost]=heroics[c]
  p.level--;cast(5,to);assert.equal(p.special,0)
  p.level++;p.energy=cost-1;cast(5,to);assert.equal(p.special,0)
  p.energy=100;cast(5,to);assert.equal(p.special,cd)
  assert.equal(p.energy,100-cost)
  assert(p.gcd>0)
  cast(5,to);assert.equal(p.energy,100-cost)
  let restored=attach(JSON.parse(serialize(p,1000)),'new',()=>{},2450)
  assert.equal(restored.special,cd-1.45)
  assert(!restored.anchor)
 }
})
test('Beacon Relay respects a tree trunk, wards the ally and reduces incoming damage',()=>{
 const {p,q,cast,mob,tick,place}=trial(0)
 place(p,byTree(2));place(q,byTree(-1))
 cast();assert.equal(p.energy,100);assert.equal(p.special,0)
 place(p,{x:0,z:13});place(q,{x:0,z:6})
 const e=mob('wolf',1,5)
 e.threat.set(q.id,20);cast()
 assert(p.buffs.relay&&q.buffs.relay)
 assert(p.z>6&&p.z<8);assert.equal(e.victim,p.id)
 e.cast={x:q.x,z:q.z,left:.01,radius:3}
 const hp=q.hp;tick(.1)
 assert(q.hp>=hp-8)
 tick(8.1);assert(!q.buffs.relay)
})
test('a time anchor rewinds once and does not restore spent cooldowns',()=>{
 const {p,cast,tick,place,mob}=trial(1)
 cast();place(p,{x:2,z:5});p.hp=1;tick(.7);p.hp=1
 const e=mob('wolf',1,5)
 e.victim=p.id;e.threat.set(p.id,1)
 e.cast={x:p.x,z:p.z,left:.01,radius:4}
 tick(.05)
 assert.equal(p.z,13);assert.equal(p.hp,p.maxHp)
 assert(!p.anchor&&!p.buffs.borrowed)
 assert(p.special>50)
 tick(.7);p.z=4;cast();assert.equal(p.z,4)
 const fallback=trial(1)
 fallback.cast();fallback.tick(7.2)
 assert(!fallback.p.anchor&&!fallback.p.buffs.borrowed)
})
test('seed restores life on a killing blow, or releases a smaller heal on expiry',()=>{
 const {q,cast,tick,mob}=trial(2)
 q.hp=2;q.combat=20;cast();assert(q.buffs.seed)
 const e=mob('wolf',1,5)
 e.threat.set(q.id,1);e.cd=0;tick(.1)
 assert.equal(q.hp,Math.ceil(q.maxHp*.35));assert(!q.buffs.seed)
 const a=trial(2);a.q.hp=2;a.q.combat=20;a.cast();a.tick(12.1)
 assert.equal(a.q.hp,2+Math.ceil(a.q.maxHp*.18))
})
test('Thunderhawk tracks movement and stops dealing damage through cover',()=>{
 const {p,mob,cast,tick,messages,place}=trial(3)
 place(p,byTree(2))
 const e=mob('guard',...Object.values(byTree(2,-3)))
 e.root=9;cast(5,e);tick(.2)
 const hp=e.hp;assert(p.buffs.tailwind);assert(!e.marks.has(p.id))
 place(e,byTree(-1));tick(1)
 assert.equal(e.hp,hp)
 place(e,byTree(2,-6));tick(1.05)
 assert(e.hp<hp);assert.equal(messages(p).filter(v=>v.type==='dive').length,2)
})
test('class combos refresh, echo, heal and grant the next shot without focus',()=>{
 {
  const {p,q,cast,mob}=trial(0);const e=mob('guard',0,10)
  p.charge=2;cast(0,e);assert(p.buffs.corona&&q.buffs.corona)
 }
 {
  const {p,cast,mob,tick}=trial(1);const e=mob('king',0,8)
  e.marks.set(p.id,{count:3,time:9});p.cd[2]=8;cast(1,e);assert.equal(p.cd[2],0);assert(p.buffs.refraction)
  tick(.7);cast(0,e);assert.equal(e.marks.get(p.id).count,2);assert(!p.buffs.refraction)
 }
 {
  const {p,q,cast,mob,tick}=trial(2);const e=mob('king',0,8)
  cast(1,q);tick(.7);q.hp-=30;p.hp=4;const hp=q.hp
  cast(0,e);assert(q.hp>hp&&p.hp>4)
 }
 {
  const {p,cast,mob,tick}=trial(3);const e=mob('king',0,8)
  p.dx=1;p.moveTime=.2;tick(.05);const normal=speed(p);cast(0,e);assert(speed(p)>normal)
  tick(.7);cast(3);tick(.7);p.energy=0;cast(1,e)
  assert(!p.buffs.quiver&&p.cd[1]>0);assert.equal(p.energy,0)
 }
})
test('herbal buffs survive reconnect with elapsed time, expiry and debuff state',()=>{
 const {p,send,tick,realm}=trial(2)
 p.inventory.sap=1;send(p,'use',{id:'sap'});assert(p.buffs.sap)
 const state=attach(JSON.parse(serialize(p,5000)),'new',()=>{},12000)
 assert.equal(state.buffs.sap,293)
 grant(realm,p,'silence',1);send(p,'cast',{slot:1,target:p.id});assert.equal(p.cd[1],0)
 tick(1.1);assert.equal(p.buffs.silence,undefined)
 for(const buff of Object.values(buffs)){
  const count=effectGrids[buff.sheet??'heroics']**2
  assert(Number.isInteger(buff.icon)&&buff.icon>=0&&buff.icon<count,'Invalid buff icon for '+buff.name)
 }
})
test('old hunting grounds yield diminishing XP and progression starts slower',()=>{
 assert(xpFor(1)>=400)
 const {p,mob,cast}=trial(3)
 const e=mob('wolf');e.hp=1;cast(0,e);assert(p.xp<5)
})
