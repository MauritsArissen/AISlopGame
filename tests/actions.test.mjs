import {byTree,fixture,luckless,master,talented} from './fixture.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {serialize,attach} from '../server/simulation/character.mjs'
import {grant} from '../server/simulation/buffs.mjs'
import {terms} from '../server/simulation/arts.mjs'
import {arsenal,pathsByClass,startingBar,barSlots,rowSlots,shapeRow} from '../shared/spellbook.mjs'

const reload=(p,later=0)=>attach(JSON.parse(serialize(p,1000)),'return',()=>{},1000+later)
test('four rows of shortcuts persist per hero without moving inventory or binding what is not theirs',()=>{
 const {add,send}=fixture(),p=add(),q=add('Reed')
 const bag=structuredClone(p.inventory)
 const bind=(slot,action)=>send(p,'bind',{slot,action})
 assert.equal(barSlots,4*rowSlots);assert.equal(shapeRow,3*rowSlots)
 assert.equal(p.bar.length,barSlots);assert(p.bar.includes('s:0')&&p.bar.filter(Boolean).length>=2)
 p.bar=Array(barSlots).fill('');p.bar[0]='s:0'
 p.level=8;p.learned.push(5)
 bind(1,'s:5');bind(4,'i:bread');bind(47,'i:starter0')
 send(p,'bind',{slot:3,from:1})
 bind(5,'')
 const saved=structuredClone(p.bar)
 assert.equal(saved[1],'');assert.equal(saved[3],'s:5');assert.equal(saved[47],'i:starter0')
 assert.equal(saved[4],'i:bread');assert.equal(saved[5],'')
 p.inventory.ore=1
 // Something unlearned, something passive, and things that are nothing.
 const quiet=p.kit.find(s=>s.passive).id
 for(const value of [false,null,{},[],12,'s:12','s:'+quiet,'s:99','s:0.1','s:1x','i:__proto__','i:ore','i:fists','r','mount'])bind(1,value)
 for(const slot of [48,49,-1,1.3,{},'2',null]){bind(slot,'s:0');send(p,'bind',{slot:1,from:slot})}
 delete p.inventory.ore
 assert.deepEqual(p.bar,saved)
 assert.deepEqual(p.inventory,bag)
 assert.deepEqual(q.bar,startingBar(pathsByClass[0][0],s=>q.learned.includes(s.id)))
 delete p.inventory.bread
 assert.deepEqual(reload(p).bar,saved)
})
test('a talent ability can be bound once it is learned and leaves the bar with its point',()=>{
 const {add,send}=fixture({mastered:18}),p=add('Reed',0)
 p.talents=talented(0,0,'');p.refresh();p.bar=p.bar.map(()=>'')
 const node=p.kit.find(s=>s.key==='bastionstandard'),{tree}=pathsByClass[0][0]
 send(p,'cast',{slot:node.id,target:p.id});assert(!p.gcd)
 send(p,'bind',{slot:4,action:'s:'+node.id});assert.equal(p.bar[4],'')
 // Walk down to it.
 for(let i=0;i<40&&!p.talents[node.talent];i++){
  send(p,'talent',{id:node.talent})
  for(const n of tree)if(n.side===tree[node.talent].side&&n.id!==node.talent&&n.y<tree[node.talent].y&&!p.talents[node.talent]){const before=p.talents[n.id];send(p,'talent',{id:n.id});if(p.talents[n.id]!==before)break}
 }
 assert(p.talents[node.talent])
 assert(p.bar.includes('s:'+node.id),'it finds a key by itself')
 assert.deepEqual(reload(p).bar,p.bar)
 send(p,'untalent',{id:node.talent});assert(!p.bar.includes('s:'+node.id))
})
function scenario(c,spec=0){
 const f=fixture({mastered:18}),p=f.add('Alto',c)
 luckless(master(p,18,spec,talented(c,spec)))
 const [target,other]=[0,1].map(x=>Object.assign(f.mob('king',x,10),{cd:1e3,next:1e3,root:1e3}))
 const id=key=>p.kit.find(s=>s.key===key).id
 const cast=(slot,args={})=>f.send(p,'cast',{slot:typeof slot==='string'?id(slot):slot,target:target.id,...args})
 return {...f,p,target,other,cast,id}
}
test('every lesson has authoritative levels, costs and recoveries',()=>{
 assert.equal(new Set(arsenal.map(a=>a.key)).size,arsenal.length)
 assert.equal(new Set(arsenal.map(a=>a.name)).size,arsenal.length)
 for(const [c,paths] of pathsByClass.entries())for(const [spec,{spells,lessons,resource}] of paths.entries()){
  for(const spell of spells.slice(0,lessons)){
   if(spell.passive||spell.hidden)continue
   const {p,cast,messages,target,realm}=scenario(c,spec),{id,name}=spell,at={x:0,z:10,...(['ally','fallen'].includes(spell.aim)?{target:p.id}:{})}
   if(spell.below)target.hp=target.maxHp*spell.below/200
   if(['papercrane','sleepmoss','lightsout','blowpipe'].includes(spell.key))target.boss=false
   if(spell.aim==='fallen')continue
   const wish={worldsplitter:'fracture',slip:'fracture',detonate:'burn',wildfire:'burn',lancetheboil:'sting'}[spell.key]
   const ready=()=>{
    p.gcd=0;p.energy=p.maxMana;p.charge=p.maxCharge;p.combat=0;target.threat.clear()
    if(spell.form==='bear')p.buffs.bear=3600
    if(spell.needs==='fade')grant(realm,p,'fade')
    if(wish&&!target.hexes.length)target.hexes.push({p,key:wish,left:20,next:9,mult:.1,n:5})
    if(spell.key==='queenssting')target.marks.set('feverish',{n:1,left:9})
    if(spell.key==='lickwounds')p.aches=[[realm.time,50]]
    if(spell.key==='redharvest')p.helpers=[{id:'w1.'+p.id,owner:p.id,kind:'sprout',x:0,z:11,hp:9,left:9,bite:.1,cd:9}]
    if(spell.key==='bottomsup')grant(realm,p,'tonic',9,{stacks:2})
    if(spell.key==='smellingsalts')p.hp=9
   }
   const went=()=>messages(p).filter(m=>m.type===(spell.cast?'begin':'cast')&&m.k===spell.k).length
   ready();p.level=spell.level-1;p.learned=p.learned.filter(l=>l!==id||spell.level<=p.level)
   if(p.level){cast(id,at);assert(!went(),name+' needs its lesson')}
   p.level=18;p.learned.push(id)
   const price=p.pool==='mana'?spell.cost*p.maxMana/100:spell.cost
   if(spell.cost){ready();p.energy=price-1;cast(id,at);assert(!went(),name+' needs '+p.pool)}
   if(spell.spend){ready();p.charge=spell.all?0:spell.spend-1;cast(id,at);assert(!went(),name+' needs '+resource.name)}
   ready();const mana=p.energy,charge=p.charge
   cast(id,at)
   assert.equal(went(),1,name)
   assert.equal(p.gcd>0,!spell.reflex,name)
   if(spell.cast)continue
   if(!['loose'].includes(spell.key))assert(p.energy<=mana-price+.001,name)
   if(spell.spend)assert.equal(p.charge,spell.all?0:charge-spell.spend,name)
   if(!spell.cd)continue
   const {cd}=p.kit[id]
   assert.equal(p.cd[id],cd,name);assert.equal(reload(p).cd[id],cd)
   assert(Math.abs(reload(p,1500).cd[id]-Math.max(0,cd-1.5))<.001,'recovery continues offline')
   if(p.anchor||p.kit[id].charges>1)continue
   ready();cast(id,at);assert.equal(went(),1,name+' has not recovered')
  }
 }
})
test('charges recover one after another and survive a return',()=>{
 const {p,cast,tick,id}=scenario(1,1)
 const n=id('flashburn'),{cd,charges}=p.kit[n]
 assert.equal(charges,2)
 cast('flashburn');tick(1);cast('flashburn')
 assert.equal(p.used[n],2);assert(Math.abs(p.cd[n]-(cd-1))<.01)
 assert.equal(reload(p).used[n],2)
 tick(cd-.95);assert.equal(p.used[n],1);assert(p.cd[n]>cd-.3,'the second starts when the first is back')
 tick(cd+.1);assert.equal(p.used[n],0);assert(!p.cd[n])
})
test('single attacks require a living explicit target and never acquire a bystander',()=>{
 for(let c=0;c<pathsByClass.length;c++){
  const {p,cast,target,other,tick,place}=scenario(c)
  place(p,{x:0,z:11.5})
  for(const id of [undefined,null,'unknown',p.id,[],42]){
   cast(0,{target:id})
   assert.equal(p.gcd,0);assert(!p.casting)
  }
  target.hp=0;cast(0);assert.equal(p.gcd,0)
  target.hp=target.maxHp;cast(0);tick(p.casting?1.5:0)
  assert(target.hp<target.maxHp)
  assert.equal(other.hp,other.maxHp)
 }
})
test('area casts require a finite clear point in range and do not depend on selected target',()=>{
 for(const [c,spec,key] of [[1,0,'seam'],[1,1,'scorchedearth'],[2,1,'thornfield'],[3,1,'arrowfall'],[4,1,'acidflask']]){
  const {p,cast,place,target,other,tick}=scenario(c,spec)
  const mana=p.energy,charge=p.charge=p.maxCharge
  for(const args of [{},{x:0,z:99},{x:'0',z:10},{x:NaN,z:10},{x:Infinity,z:9}])cast(key,args)
  assert.equal(p.gcd,0)
  place(p,byTree(2));cast(key,byTree(-1))
  assert.equal(p.energy,mana);assert.equal(p.gcd,0)
  place(p,{x:0,z:12});p.angle=Math.PI/2
  cast(key,{target:null,x:.5,z:10});tick(1.1)
  assert(p.energy<mana||p.charge<charge)
  assert(target.hp<target.maxHp,key);assert(key==='seam'||other.hp<other.maxHp,key)
 }
})
test('range, sight and a missing victim cost nothing',()=>{
 const {p,target,other,cast,place,messages}=scenario(1)
 const mana=p.energy
 cast(0,{target:'missing'});assert.equal(p.gcd,0)
 target.z=-29;cast('rendspace');assert.equal(p.energy,mana);assert.match(messages(p).at(-1).text,/range/)
 place(p,byTree(2));place(other,byTree(-1));cast('rendspace',{target:other.id})
 assert.equal(p.energy,mana);assert.match(messages(p).at(-1).text,/sight/)
})
test('a drawn spell ends when its caster walks, jumps, is hushed or lets go',()=>{
 const count=s=>s.target.hexes.find(h=>h.key==='fracture')?.n||0
 const start=()=>{const s=scenario(1);s.cast('riftbolt');s.tick(.3);assert(s.p.casting);return s}
 {const s=start();s.tick(1.4);assert(s.target.hp<s.target.maxHp);assert.equal(count(s),1)}
 {const s=start();s.send(s.p,'move',{x:1,z:0,angle:0,seq:1});s.tick(.1);assert(!s.p.casting&&!s.p.gcd);s.tick(1.5);assert.equal(s.target.hp,s.target.maxHp);assert.equal(s.p.energy,s.p.maxMana)}
 {const s=start();s.send(s.p,'move',{x:0,z:0,angle:0,seq:1,jump:true});s.tick(.1);assert(!s.p.casting)}
 {const s=start();grant(s.realm,s.p,'silence',3);assert(!s.p.casting)}
 {const s=start();s.send(s.p,'stopCast');assert(!s.p.casting&&!s.p.gcd)}
 {const s=start();s.target.hp=0;s.target.recover=99;s.tick(1.5);assert(!s.p.casting&&!count(s))}
 {const s=start();s.place(s.p,{x:0,z:60});s.tick(1.5);assert.equal(s.target.hp,s.target.maxHp)}
 // A bow keeps shooting on the run. A channel closes at the first step.
 const s=scenario(1);s.cast('voidneedle');s.tick(1.05)
 const one=s.target.maxHp-s.target.hp;assert(one>0)
 s.send(s.p,'move',{x:1,z:0,angle:0,seq:1});s.tick(2)
 assert.equal(s.target.maxHp-s.target.hp,one)
 const b=scenario(3,0);b.send(b.p,'move',{x:1,z:0,angle:0,seq:1});b.tick(.1);b.cast('loose');assert(b.target.hp<b.target.maxHp)
})
test('haste shortens casts and the global recovery together',()=>{
 const s=scenario(1);s.cast('riftbolt');const slow=[s.p.casting.total,s.p.gcd]
 const h=scenario(1);h.cast('borrowedtime');h.p.gcd=0;h.cast('riftbolt')
 assert(Math.abs(h.p.casting.total*1.25-slow[0])<.01&&Math.abs(h.p.gcd*1.25-slow[1])<.01)
 assert.equal(slow[1],1)
})
test('a key shows what the moment makes of its spell',()=>{
 const {p,realm,target}=scenario(1,1),pyre=p.kit.find(s=>s.key==='pyre')
 assert(!terms(p,pyre).quick)
 grant(realm,p,'ablaze',9);p.blazing=target
 assert(terms(p,pyre).quick&&terms(p,pyre,target).quick)
 assert(!terms(p,pyre,{hp:1}).quick,'only the foe that is ablaze')
})
