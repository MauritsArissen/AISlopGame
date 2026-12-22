import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from './fixture.mjs'
import {CLASSES,SKILL_LEVEL} from '../shared/classes.mjs'
import {dist} from '../shared/world.mjs'

function fight(c){
 const f=fixture({mastered:true}),p=f.add('Fable',c),enemy=f.mob('king',0,10)
 p.level=6;p.refresh();p.hp=p.maxHp
 const cast=(slot,to=enemy)=>f.send(p,'cast',{slot,target:to.id})
 return {...f,p,enemy,cast}
}
test('all basic class lessons validate level and focus and share a global cooldown',()=>{
 for(let c=0;c<CLASSES.length;c++)for(let i=0;i<5;i++){
  const {p,cast,messages}=fight(c)
  let [name,cd,cost]=CLASSES[c].skills[i]
  if(SKILL_LEVEL[i]>1){
   p.level=1;cast(i);assert.equal(p.cd[i],0,name)
   p.level=6
  }
  if(cost){
   p.energy=cost-1;cast(i);assert.equal(p.cd[i],0,name);p.energy=100
  }
  cast(i)
  assert.equal(p.cd[i],cd,name);assert(p.gcd>0)
  assert(messages(p).some(m=>m.type==='cast'&&m.k===(c<4?c*5+i:c*10+i)))
  cast((i+1)%5)
  assert.equal(messages(p).filter(m=>m.type==='cast').length,1)
 }
})
test('target and range rejection do not spend cooldowns',()=>{
 const {p,enemy,cast}=fight(1)
 cast(0,{id:'missing'});assert.equal(p.gcd,0)
 const mana=p.energy;enemy.z=-29;cast(1);assert.equal(p.energy,mana)
 enemy.z=9;enemy.hp=0;cast(0);assert.equal(p.gcd,0)
})
test('Sunwarden stores blocked hits, converts them to health and interrupts nearby wind-ups',()=>{
 const {p,enemy,cast,tick}=fight(0)
 enemy.z=11;enemy.cd=0;enemy.threat.set(p.id,1)
 cast(1);const hp=p.hp,barrier=p.barrier;tick(.7)
 assert.equal(p.hp,hp);assert(p.barrier<barrier);assert.equal(p.charge,1)
 p.hp-=42;cast(0);assert.equal(p.charge,0);assert(p.hp>hp-42)
 tick(.7);enemy.cast={x:p.x,z:p.z,left:1,radius:5}
 cast(3);assert.equal(enemy.cast,null);assert.equal(enemy.victim,p.id)
 assert(enemy.taunt>=5.9)
 tick(.7);cast(4);assert.equal(p.charge,3)
})
test('Oathchain pulls small foes and only marks a boss',()=>{
 const {p,enemy,cast,tick,mob}=fight(0)
 const wolf=mob('wolf',0,3)
 cast(2,wolf);assert(dist(p,wolf)<2);assert.equal(wolf.victim,p.id)
 const other=fight(0);other.enemy.z=1;other.cast(2)
 assert.equal(other.enemy.z,1);assert.equal(other.p.charge,1)
})
test('Riftweaver consumes personal stars, splashes neighbors, rewinds and echoes',()=>{
 const {p,enemy,cast,tick,mob,add,send}=fight(1)
 const neighbor=mob('guard',1,10)
 const other=add('Silver',1)
 cast(0);send(other,'cast',{slot:0,target:enemy.id})
 tick(1.5);cast(0);tick(1.5)
 assert.equal(enemy.marks.get(p.id).count,2)
 const life=enemy.hp
 cast(1)
 assert(!enemy.marks.has(p.id));assert.equal(enemy.marks.get(other.id).count,1)
 assert(enemy.hp<life-p.spellPower*3);assert(neighbor.hp<neighbor.maxHp)
 tick(.7);cast(4)
 assert.equal(p.echoes,3);assert.equal(p.cd[1],0)
 tick(.7);cast(0)
 assert.equal(enemy.marks.get(p.id).count,2);assert.equal(p.echoes,2)
})
test('Afterimage stuns foes and Event Horizon pulls them into the center',()=>{
 const {p,cast,tick,mob,enemy}=fight(1)
 const near=mob('guard',1,12),to=mob('guard',-5,10)
 cast(2);assert(near.stun>=2);assert(p.z>19)
 tick(.7);cast(3)
 assert(dist(to,enemy)<1.1);assert.equal(to.marks.get(p.id).count,2)
})
test('Thornkeeper healing, pet, roots and party revival respect group range',()=>{
 const {p,cast,tick,add,join,enemy}=fight(2)
 const ally=add('Leyla'),other=add('Dara')
 join(p,ally);ally.hp=10;other.hp=1;ally.combat=9
 cast(0);assert(ally.hp>10);assert.equal(other.hp,1)
 tick(.7);const hp=ally.hp
 cast(1,ally);assert(ally.hp>hp)
 tick(.7);cast(2);assert(p.pet)
 const life=enemy.hp
 tick(.85);assert(enemy.hp<life)
 cast(3);assert(enemy.root>0)
 tick(.7);ally.hp=0;ally.dead=4;other.hp=0
 p.energy=100;cast(4);tick(.1)
 assert(ally.hp>0);assert.equal(ally.dead,0);assert.equal(other.hp,0)
 tick(16);assert.equal(p.pet,null)
})
test('Stormstrider rides Tailwind, chains without marks, roots, resets and pulses five times',()=>{
 const {p,cast,tick,mob,enemy,messages}=fight(3)
 const a=mob('guard',1,10),b=mob('guard',-1,10)
 p.dx=.7;p.moveTime=.2;tick(.05);p.energy=60
 cast(0);assert.equal(p.energy,58);assert(p.buffs.tailwind);assert(!enemy.marks.has(p.id))
 tick(.7);cast(1);assert(!enemy.marks.has(p.id))
 assert(a.hp<a.maxHp&&b.hp<b.maxHp)
 tick(.7);cast(2);assert(enemy.root&&a.root&&b.root)
 tick(.7);cast(3);assert(p.haste>0);assert.equal(p.cd[1],0)
 tick(.7);p.energy=100;cast(4);tick(5.1)
 assert.equal(messages(p).filter(m=>m.type==='storm').length,5)
})
test('telegraphed hits can be dodged, legendary rescue only fires once, death has a timer',()=>{
 const {p,tick,enemy,send}=fight(0)
 enemy.next=0;enemy.cd=20;tick(.1)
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
 const {add,mob,tick,send}=fixture()
 const bystander=add(),fighter=add('Scout',3),a=mob('guard')
 tick(.05);assert.equal(a.victim,bystander.id)
 a.hp=1;send(fighter,'cast',{slot:0,target:a.id})
 assert.equal(bystander.kills,0);assert.equal(fighter.kills,1)
 a.root=4;a.taunt=5;tick(22.2)
 assert.equal(a.hp,a.maxHp);assert.equal(a.root,0);assert.equal(a.taunt,0)
})

