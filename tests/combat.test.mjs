import {fixture,field,master} from './fixture.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {attach,serialize} from '../server/simulation/character.mjs'
import {grant} from '../server/simulation/buffs.mjs'
import {hurt} from '../server/simulation/impact.mjs'
import {pathsByClass} from '../shared/spellbook.mjs'
import {buffs,marks,levelCap,xpFor} from '../shared/classes.mjs'
import {cells} from '../tools/art/icons.mjs'
import {dist} from '../shared/world.mjs'
import {damageTrial,healingTrial} from '../tools/balance.mjs'

function fight(c,level=18){
 const f=fixture({mastered:level}),p=f.add('Fable',c),enemy=f.mob('king',0,10)
 const cast=(slot,to=enemy)=>f.send(p,'cast',{slot,target:to.id})
 return {...f,p,enemy,cast}
}
test('telegraphed hits can be dodged, legendary rescue only fires once, death has a timer',()=>{
 const {p,tick,enemy,send}=fight(0,6)
 enemy.next=0;enemy.cd=20;enemy.threat.set(p.id,1);tick(.1)
 assert(enemy.cast&&enemy.cast.left>1)
 const hp=p.hp;p.z+=8.5;tick(enemy.cast.left+.1);assert(!enemy.cast);assert.equal(p.hp,hp)
 p.gear.charm='voice';p.refresh()
 const slam=()=>{p.hp=1;enemy.cast={x:p.x,z:p.z,left:.02,radius:3};tick(.05)}
 slam();assert(p.hp>1);assert(p.rescue>44)
 slam();assert.equal(p.hp,0);assert(p.dead>3)
 send(p,'revive');assert.equal(p.hp,0)
 tick(4.2);send(p,'revive');assert.equal(p.hp,p.maxHp)
 assert.equal(p.z,13)
})
test('no kill credit for a bystander who only pulled aggro and respawn clears control effects',()=>{
 const {add,mob,tick,send,place}=fixture()
 const bystander=add(),fighter=add('Scout',3),a=mob('guard',field.x,field.z)
 place(bystander,{x:field.x+3,z:field.z});place(fighter,{x:field.x+16,z:field.z})
 tick(.05);assert.equal(a.victim,bystander.id)
 a.hp=1;send(fighter,'cast',{slot:0,target:a.id})
 assert.equal(bystander.kills,0);assert.equal(fighter.kills,1)
 a.root=4;a.taunt=5;tick(22.2)
 assert.equal(a.hp,a.maxHp);assert.equal(a.root,0);assert.equal(a.taunt,0);assert(!a.hexes.length)
})
test('a pursued healer draws attention and a guardian holds it',()=>{
 const {p,enemy,cast,add,join,place,realm,send,tick}=fight(0),leaf=master(add('Leaf',2),18,2)
 join(p,leaf);place(leaf,{x:2,z:14});place(p,{x:0,z:11.5});enemy.cd=enemy.next=1e3;enemy.root=1e3
 p.crit=leaf.crit=-9
 cast(0);const mine=enemy.threat.get(p.id)
 p.hp=20;send(leaf,'cast',{slot:leaf.kit.find(s=>s.key==='mothlight').id,target:p.id})
 assert(enemy.threat.get(leaf.id)>0&&enemy.threat.get(leaf.id)<mine)
 enemy.threat.set(leaf.id,9e5);tick(.1);assert.equal(enemy.victim,leaf.id)
 p.gcd=0;cast(p.kit.find(s=>s.key==='chainofoaths').id);tick(.1);assert.equal(enemy.victim,p.id)
 assert(realm.players.size===2)
})
test('Ghost Feather and Violet Cloak let every blow through until they fade',()=>{
 for(const [c,key,time] of [[3,'ghostfeather',3],[4,'violetcloak',4]]){
  const {p,enemy,cast,realm,tick,messages}=fight(c),hp=p.hp
  enemy.cd=enemy.next=1e3
  cast(p.kit.find(s=>s.key===key).id,p);assert(p.buffs[key])
  hurt(realm,enemy,p);hurt(realm,enemy,p)
  assert.equal(p.hp,hp);assert.equal(messages(p).filter(m=>m.type==='evade').length,2)
  p.combat=99;tick(time+.1);assert(!p.buffs[key]);hurt(realm,enemy,p);assert(p.hp<hp)
 }
})
test('resources gather in a fight and drift away outside one',()=>{
 const {p,enemy,cast,tick,place}=fight(4);enemy.cd=enemy.next=1e3;enemy.root=1e3;place(p,{x:0,z:11.5})
 for(let i=0;i<7;i++){p.gcd=0;p.energy=100;cast(0)}
 assert.equal(p.charge,5)
 tick(5);assert.equal(p.charge,5);p.combat=0;enemy.hp=0;enemy.recover=99
 tick(19);assert.equal(p.charge,5);tick(1.1);assert.equal(p.charge,4);tick(4.2);assert.equal(p.charge,0)
})
test('a wolf stays by its hero, follows the last quarry and ends with its owner',()=>{
 const {p,enemy,cast,tick,place,realm}=fight(2);master(p,18,1)
 enemy.cd=enemy.next=1e3
 cast(p.kit.find(s=>s.key==='kindredwolf').id,p);p.gcd=0;cast(0);tick(1)
 const hp=enemy.hp;tick(2);assert(enemy.hp<hp)
 place(p,{x:0,z:40});enemy.hp=0;enemy.recover=99;tick(4);assert(dist(p.helpers[0],p)<4)
 hurt(realm,{...enemy,hp:1,damage:1e6,name:'Storm',marks:new Map()},p);assert(!p.hp&&!p.helpers.length)
})
test('herbal buffs survive reconnect with elapsed time, combat effects do not',()=>{
 const {p,send,tick,realm}=fight(2)
 p.inventory.sap=1;send(p,'use',{id:'sap'});assert(p.buffs.sap)
 grant(realm,p,'elderbark',9,{taken:.7})
 const state=attach(JSON.parse(serialize(p,5000)),'new',()=>{},12000)
 assert.equal(state.buffs.sap,293);assert(!state.buffs.elderbark)
 grant(realm,p,'silence',1);send(p,'cast',{slot:2,target:p.id});assert(!p.buffs.lily)
 tick(1.1);assert.equal(p.buffs.silence,undefined)
 for(const buff of [...Object.values(buffs),...Object.values(marks)]){
  const count=cells(buff.sheet??'heroics')
  assert(Number.isInteger(buff.icon)&&buff.icon>=0&&buff.icon<count,'Invalid buff icon for '+buff.name)
 }
})
test('old hunting grounds yield diminishing XP and progression starts slower',()=>{
 assert(xpFor(1)>=400)
 const {p,mob,cast}=fight(3,8)
 const e=mob('wolf',0,8);e.hp=1;cast(0,e);assert(!e.hp&&p.xp<5)
})
// The numbers are allowed to move. Leaving somebody behind is not.
test('damage dealers stay within reach of each other and guardians outlast them',()=>{
 const rows=[]
 for(const [c,paths] of pathsByClass.entries())for(const {spec,role,name} of paths){
  const {dps,p}=damageTrial(c,spec,{seconds:90})
  rows.push({name,role,dps,wall:p.maxHp*(1+p.armor/100)/(1-(p.mods.taken||0)/100)})
 }
 const of=role=>rows.filter(r=>r.role===role),mean=list=>list.reduce((n,r)=>n+r.dps,0)/list.length
 const base=mean(of('DPS')),text=JSON.stringify(rows.map(r=>[r.name,Math.round(r.dps)]))
 for(const r of of('DPS'))assert(Math.abs(r.dps/base-1)<.17,r.name+' '+text)
 for(const r of of('Tank'))assert(r.dps>base*.3&&r.dps<base*.65,r.name+' '+text)
 for(const r of of('Healer'))assert(r.dps>base*.2&&r.dps<base*.6,r.name+' '+text)
 assert(Math.min(...of('Tank').map(r=>r.wall))>Math.max(...of('DPS').map(r=>r.wall))*1.25)
})
test('every healer keeps a wounded party of five on its feet without running dry',()=>{
 for(const [c,spec] of [[2,2],[4,1]])for(const level of [6,levelCap]){
  const {fallen,hps,power,p}=healingTrial(c,spec,{level,seconds:60})
  assert.equal(fallen,0,pathsByClass[c][spec].name+' '+level);assert(hps>power,p.name)
 }
})
