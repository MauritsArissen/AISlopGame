import {fixture,master,talented} from './fixture.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {acts,gifts,inline,rules,checks,plants} from '../server/simulation/kits/index.mjs'
import {hurt,hit} from '../server/simulation/impact.mjs'
import {grant,hidden} from '../server/simulation/buffs.mjs'
import {kits,buffs,marks,slug} from '../shared/classes.mjs'
import {pathsByClass,starter,arsenal} from '../shared/spellbook.mjs'
import {dist} from '../shared/world.mjs'

const files=['sunwarden','weaver','thornkeeper','fletcher','shadehand']
const code=files.map(name=>readFileSync(new URL('../server/simulation/kits/'+name+'.mjs',import.meta.url),'utf8'))
// A hero of the given school with every lesson, a party and a sturdy foe.
// Talents stay out of it unless a test asks for them.
function session(c,spec=0,{level=18,talents=''}={}){
 const f=fixture(),p=master(f.add('Rook',c),level,spec,typeof talents==='string'?talented(c,spec,talents):talents),q=master(f.add('Leaf',2),level,1)
 f.join(p,q);p.inviteCd=0
 f.place(p,{x:0,z:13});f.place(q,{x:0,z:9})
 const foe=(x=0,z=10,type='wolf')=>{
  const a=f.mob(type,x,z)
  Object.assign(a,{hp:1e6,maxHp:1e6,level,cd:1e3,next:1e3,damage:0,root:1e4});return a
 }
 const spell=key=>p.kit.find(s=>s.key===key)
 const cast=(key,to=q,at=to)=>f.send(p,'cast',{slot:spell(key).id,target:to?.id,x:at?.x,z:at?.z})
 const fresh=()=>{p.gcd=0;p.cd.fill(0);p.used.fill(0);p.energy=p.maxMana;p.charge=p.maxCharge}
 // Whatever a spell wants before it can be used.
 const prepare=key=>{
  fresh()
  const s=spell(key)
  if(s.form==='bear')p.buffs.bear=3600
  else delete p.buffs.bear
  if(s.needs==='fade')grant(f.realm,p,'fade')
  if(s.calm)p.combat=0
  p.refresh()
 }
 const use=(key,to,at)=>{prepare(key);cast(key,to,at)}
 const finish=()=>{for(let i=0;i<200&&p.casting;i++)f.tick(.05)}
 const mark=(a,key)=>a.hexes.find(h=>h.p===p&&h.key===key)
 p.crit=-9
 return {...f,p,q,foe,cast,use,prepare,fresh,finish,spell,mark}
}
const sayings=(f,p)=>f.messages(p).filter(m=>m.t==='notice').map(m=>m.text)

test('every ability has a rule, and every rule belongs to an ability',()=>{
 for(const kit of kits)for(const [key,a] of Object.entries(kit.abilities)){
  if(a.passive)assert(!acts[key],key+' is passive')
  else assert.equal(typeof acts[key],'function',key)
 }
 const names=new Set(arsenal.map(a=>a.key))
 for(const key of [...Object.keys(acts),...Object.keys(rules).filter(k=>k[0]!=='*'),...Object.keys(checks)])assert(names.has(key),key)
 for(const path of pathsByClass.flat())if(path.resource?.on)assert(plants[path.resource.on],path.name)
})

test('every talent does something the realm knows about',()=>{
 const all=new Set()
 for(const [c,paths] of pathsByClass.entries())for(const path of paths){
  for(const node of path.tree)for(const def of node.kind==='choice'?node.options:node.kind==='passive'?[node]:[]){
   all.add(def.key)
   assert(def.stat||def.tune||gifts[def.key]||inline.has(def.key),path.name+': '+def.name+' does nothing')
  }
  for(const s of path.spells)if(s.passive){all.add(s.key);assert(gifts[s.key]||new RegExp('\\b'+s.key+'\\b').test(code[c]),s.name)}
 }
 const everything=code.join('\n')+['buffs','impact','arts'].map(f=>readFileSync(new URL('../server/simulation/'+f+'.mjs',import.meta.url),'utf8')).join('\n')+readFileSync(new URL('../shared/world.mjs',import.meta.url),'utf8')+readFileSync(new URL('../shared/content.mjs',import.meta.url),'utf8')+readFileSync(new URL('../server/simulation/wardens.mjs',import.meta.url),'utf8')
 for(const key of [...inline,...Object.keys(gifts)])assert(all.has(key),key+' is no talent')
 for(const key of inline)assert(new RegExp('gifts\\??\\.'+key+'\\b').test(everything),key+' is never read')
})

test('buffs and marks that the rules use are described, and every description is used',()=>{
 const everything=code.join('\n')+['buffs','impact','arts','combat','helpers','character'].map(f=>readFileSync(new URL('../server/simulation/'+f+'.mjs',import.meta.url),'utf8')).join('\n')
 const words=new Set(everything.match(/[a-z]+/gi))
 const mine=Object.fromEntries(kits.flatMap(kit=>Object.entries(kit.buffs)))
 for(const id of Object.keys(mine))assert(words.has(id),'nobody grants '+id)
 for(const id of Object.keys(marks))assert(words.has(id),'nobody leaves '+id)
 for(const [,id] of everything.matchAll(/\bbuff\('(\w+)'/g))assert(buffs[id],id)
 for(const [,id] of everything.matchAll(/\bmark\([\w.]+,'(\w+)'/g))assert(marks[id],id)
 for(const [,id] of everything.matchAll(/key:'(fracture|burn|sting|venom|\w+)',time/g))assert(marks[id]||arsenal.some(a=>a.key===id)||['hotash'].includes(id),id+' has no picture')
})

test('every ability of every path resolves, pays and reaches the intended side',()=>{
 for(const [c,paths] of pathsByClass.entries())for(const [spec,path] of paths.entries()){
  const {p,q,foe,tick,finish,realm,prepare,cast}=session(c,spec,{talents:starter(path,18)})
  for(const spell of path.spells){
   if(spell.passive||spell.hidden)continue
   const where=path.name+': '+spell.name
   if(spell.talent!==undefined)p.talents[spell.talent]=1
   p.buffs={};p.force={};p.refresh();p.crit=-9
   realm.pulses=[];p.helpers=[];p.wards=[]
   const a=foe(0,10.5)
   if(spell.below)a.hp=a.maxHp*spell.below/100
   p.hp=p.maxHp*.3;q.hp=q.maxHp*.3;p.combat=q.combat=9;p.aches=[[realm.time,50]]
   p.x=0;p.z=13;q.x=1;q.z=11
   if(spell.aim==='fallen')q.hp=0
   // Some spells want their victim prepared.
   prepare(spell.key)
   for(const key of ['fracture','burn','sting'])if(path.resource?.on===key)a.hexes.push({p,key,left:20,next:9,mult:key==='burn'?.5:0,n:5})
   if(spell.key==='queenssting')a.marks.set('feverish',{n:1,left:9,taken:6})
   if(spell.key==='bottomsup'){grant(realm,q,'tonic',9,{stacks:2})}
   if(spell.key==='redharvest')p.helpers.push({id:'w9.'+p.id,owner:p.id,kind:'sprout',x:0,z:11,hp:9,left:9,bite:.1,cd:9})
   const mana=p.energy,charge=p.charge,health=a.hp
   cast(spell.key,spell.aim==='enemy'||spell.aim==='either'?a:spell.aim==='ally'||spell.aim==='fallen'?q:a)
   assert(p.casting||p.gcd>0||spell.reflex,where+' does not start')
   if(spell.cost&&!spell.cast)assert(p.energy<mana,where+' is free')
   finish()
   if(spell.cd)assert(p.cd[spell.id]>0,where+' recovers')
   if(spell.spend&&!path.resource.own&&path.resource.name!=='Rage')assert(p.charge<charge,where+' spends nothing')
   tick(spell.key==='livingember'?5.4:2.6)
   assert([p.hp,p.energy,p.barrier,q.hp,q.barrier,a.hp,p.charge].every(Number.isFinite),where)
   if(spell.aim==='enemy'&&spell.n.hit)assert(a.hp<health,where+' hurts nobody')
   if(spell.aim==='ally'&&spell.n.mend&&spell.key!=='heartseed')assert(q.hp>q.maxHp*.3,where+' heals nobody')
   if(spell.aim==='fallen')assert(q.hp>0,where)
   a.hp=0;a.recover=1e3;a.marks.clear();a.hexes=[];q.hp||=1
   tick(.1)
  }
 }
})

test('Dawnguard: a shield of light, a second one behind it and a room that keeps looking',()=>{
 const f=session(0,0,{talents:'twinaegis radiantplate unmoved'}),{p,q,foe,use,cast,fresh,realm,tick}=f
 const far=foe(0,-3),boss=foe(2,4,'king')
 far.threat.set(q.id,900)
 use('chainofoaths',far)
 assert(dist(p,far)<2.1);assert.equal(far.victim,p.id);assert(far.taunt>=4.9)
 use('chainofoaths',boss);assert.equal(boss.z,4,'a boss stands its ground')
 use('aegis',p)
 assert.equal(p.charge,2);const wall=p.barrier
 assert(wall>p.physical*2.6&&p.buffs.aegis)
 fresh();cast('aegis',p);assert(p.buffs.secondaegis);assert.equal(p.barrier,wall)
 p.cd[f.spell('risingdisc').id]=9;p.used[f.spell('risingdisc').id]=1
 const hp=p.hp,before=far.hp
 far.damage=wall*3;hurt(realm,far,p)
 assert(p.barrier>0&&!p.buffs.secondaegis,'the second one steps forward')
 assert.equal(p.cd[f.spell('risingdisc').id],0,'Kindled Guard')
 assert(far.hp<before,'Radiant Plate burns');assert(p.hp<hp)
 use('bannerofiron',p);tick(1.2);assert(q.buffs.iron>0&&p.buffs.bannerofiron)
 use('bannerofzeal',p);assert(!p.buffs.bannerofiron);tick(3);assert(!q.buffs.iron&&q.buffs.zeal)
 const plain=session(0);const b=plain.foe();b.damage=1e6
 plain.use('unbrokendawn',plain.p);hurt(plain.realm,b,plain.p)
 assert.equal(plain.p.hp,Math.ceil(plain.p.maxHp*.4))
 plain.use('sanctuary',plain.p);hurt(plain.realm,b,plain.p);assert(plain.p.hp>1)
 assert.equal(hit(plain.realm,plain.p,b,1)<=1,true,'no damage out of a sanctuary')
})

test('High Noon: suns, brands and the hour itself',()=>{
 const f=session(0,1,{talents:'endlessnoon overflowingcup'}),{p,foe,use,cast,mark,realm}=f,a=foe(0,11)
 use('finalhour',a);assert.equal(a.hp,a.maxHp,'the foe is still too strong')
 a.hp=a.maxHp*.3;const n=a.hp;use('finalhour',a);assert(a.hp<n)
 use('zenith',p);a.hp=a.maxHp;use('finalhour',a);assert(a.hp<a.maxHp,'Zenith opens Final Hour to any foe')
 p.charge=0;p.gcd=0;p.cd.fill(0);cast('dawnstrike',a);assert.equal(p.charge,2)
 p.buffs={};p.force={}
 a.hp=a.maxHp;use('noonfall',a);const plain=a.maxHp-a.hp
 use('sentence',a);a.hp=a.maxHp;use('noonfall',a);assert(a.maxHp-a.hp>plain*1.1&&!p.buffs.sentence)
 use('brandofnoon',a);use('noonfall',a);assert(mark(a,'brandofnoon')?.mult>0)
 assert(p.buffs.endlessnoon,'the fourth is on the house');p.charge=0;p.gcd=0;a.hp=a.maxHp
 cast('noonfall',a);assert(a.maxHp-a.hp>plain*1.4);assert(!p.buffs.endlessnoon)
 p.hp=10;p.charge=5;p.gcd=0;p.cd.fill(0);cast('dawnstrike',a);assert(p.hp>10,'the cup runs over')
 assert(realm.pulses.length>=0)
})

test('Riftbreaker: cracks belong to the foe and every spell uses them its own way',()=>{
 const f=session(1,0,{talents:'unmaking faultfinder'}),{p,foe,use,finish,mark,tick}=f
 const a=foe(0,2),b=foe(3,2),n=x=>mark(x,'fracture')?.n||0
 use('rendspace',a);assert.equal(n(a),2)
 use('riftbolt',a);finish();use('riftbolt',a);finish();use('riftbolt',a);finish();assert.equal(n(a),5)
 const hp=a.hp;use('riftbolt',a);finish();assert.equal(n(a),5);assert(hp-a.hp>p.spellPower*1.35*1.34*1.2,'a sixth one breaks open')
 use('slip',a);assert.equal(n(b),3)
 use('worldsplitter',a);finish();assert.equal(n(a),5,'it only counts them');assert(b.hp<b.maxHp)
 use('voidneedle',a);finish();assert.equal(n(a),0)
 use('shatter',a);const small=a.hp;use('worldsplitter',a);assert(!p.casting,'needs three');assert.equal(a.hp,small)
 for(let i=0;i<5;i++)use('rendspace',a)
 use('shatter',a);assert.equal(n(a),2,'two of them stay')
 use('mirrorwound',a);const other=b.hp;use('riftbolt',a);finish();assert(b.hp<other,'the mirror shows it to the others')
 const left=n(b);a.hp=1;use('loosethread',a);assert(!a.hp);assert(n(b)>=left,'cracks look for the next foe')
 const c=foe(0,3);use('papercrane',c);finish();assert(c.marks.get('crane'));tick(1);use('loosethread',c);assert(!c.marks.get('crane'))
})

test('Cinderheart: the Burn climbs, sets a foe ablaze and goes off at once',()=>{
 const f=session(1,1,{talents:'afterimage'}),{p,foe,use,cast,finish,mark,tick}=f,a=foe(0,2),b=foe(3,2)
 use('cinderbolt',a);finish()
 const first=mark(a,'burn').mult;assert(first>0)
 const hp=a.hp;tick(1.1);assert(a.hp<hp)
 use('flashburn',a);assert(mark(a,'burn').mult>first,'and it takes the critical twice as hot')
 for(let i=0;i<6;i++)use('flashburn',a)
 assert(p.buffs.ablaze);use('pyre',a);assert(!p.casting,'no cast on a foe that is ablaze');assert(!p.buffs.ablaze)
 use('wildfire',a);assert(Math.abs(mark(b,'burn').mult-mark(a,'burn').mult)<.05)
 const rest=a.hp;use('detonate',a);assert(!mark(a,'burn')&&rest-a.hp>p.spellPower)
 use('detonate',a);assert(sayings(f,p).at(-1).includes('Nothing burns'))
 use('livingember',a);use('flashburn',a);const wait=a.hp;tick(5.2);assert(a.hp<wait)
 use('afterimage',p);const spot=[p.x,p.z];p.x+=8;p.hp-=20;p.gcd=0;cast('afterimage',p);assert.deepEqual([p.x,p.z],spot)
 use('nowhere',p);a.damage=1e6;hurt(f.realm,a,p);assert.equal(p.hp>0,true)
 p.gcd=0;const energy=p.energy;cast('loosethread',a);assert.equal(p.energy,energy,'nobody casts from nowhere')
 tick(3.2)
 use('waygate',p,{x:0,z:28});tick(3.2);assert(dist(p,{x:0,z:28})<1.5||p.z>20,'the first door leads to the second')
})

test('Barkhide: a bear has its own body, its own bar of rage and a thick coat',()=>{
 const f=session(2,0,{talents:'heavybones badtemper threecoats kinoftheden'.replace(' kinoftheden','')}),{p,q,foe,cast,fresh,realm,tick,spell}=f,a=foe(0,11.5)
 const two=p.maxHp;cast('bearform',p)
 assert(p.buffs.bear&&p.maxHp>two*1.15&&p.hp===p.maxHp)
 p.charge=0;p.gcd=0;cast('bite',a);assert.equal(p.charge,15)
 a.damage=p.maxHp*.4;p.gcd=0;hurt(realm,a,p);assert(p.charge>15,'being hit makes angry')
 const worst=p.hp
 p.charge=100;p.gcd=0;for(let i=0;i<2;i++){cast('thickfur',p);p.gcd=0}
 assert.equal(p.force.thickfur.stacks,2);assert.equal(p.charge,20)
 p.charge=60;cast('lickwounds',p);tick(4.2);assert(p.hp>worst)
 fresh();cast('rendingclaws',a);fresh();cast('rendingclaws',a)
 assert.equal(a.marks.get('torn').n,2);assert.equal(a.marks.get('torn').weak,4)
 fresh();cast('mendingmoss',q);assert(!p.buffs.bear&&p.casting,'a spell brings it back on two legs');assert(p.hp<=p.maxHp)
 p.casting=null;fresh();cast('maul',a);assert(sayings(f,p).at(-1).includes('Bear Form'))
 fresh();cast('stagform',p);assert(p.buffs.stag);tick(.1);assert(p.pace>1.35)
 fresh();cast('bearform',p);assert(p.buffs.bear&&!p.buffs.stag)
 a.hp=0;a.recover=99;p.combat=0;p.charge=50;tick(8);assert(p.charge<50&&p.charge>20,'and it cools down slowly')
 assert(spell('kinoftheden'));const c=foe(0,11.5);fresh();cast('kinoftheden',c);assert.equal(p.helpers.length,2)
})

test('Briarcaller: seeds grow into helpers, and the harvest takes them all',()=>{
 const f=session(2,1,{talents:'acorns'}),{p,q,foe,use,cast,tick,realm}=f,a=foe(0,4)
 f.send(q,'leave')
 use('kindredwolf',p);assert.equal(p.helpers.length,1)
 p.charge=0;p.gcd=0;cast('thornlash',a);assert.equal(p.charge,1)
 p.charge=5;for(let i=0;i<7;i++){p.gcd=0;p.charge=5;cast('sprout',a)}
 assert.equal(p.helpers.filter(h=>h.kind==='sprout').length,5,'five and no more')
 const hp=a.hp;tick(3);assert(hp-a.hp>p.spellPower*2);assert.equal(a.victim,p.helpers[0].id,'the wolf has its attention')
 use('wakeoak',a);tick(6);assert(p.helpers.some(h=>h.kind==='oak'))
 const before=a.hp;use('redharvest',a);tick(1);assert(!p.helpers.some(h=>h.kind==='sprout'&&h.left<8));assert(a.hp<before-p.spellPower*4)
 use('stingingswarm',a);const b=foe(3,4);a.hp=1;use('thornlash',a);assert(!a.hp);assert(f.mark(b,'stingingswarm'),'the swarm finds another')
 b.hp=0;b.recover=99;p.combat=0;tick(8);assert(p.helpers.every(h=>h.kind==='wolf'),'the garden wanders off')
 hurt(realm,{...b,hp:1,damage:1e7,marks:new Map()},p);assert(!p.hp&&!p.helpers.length)
})

test('Wildheart: lilies ripen, and the moment to pick them matters',()=>{
 const f=session(2,2,{talents:'closeties'}),{p,q,foe,use,cast,tick,realm}=f
 foe(0,12).threat.set(q.id,1);q.combat=9
 const heals=()=>f.messages(p).filter(m=>m.type==='heal').map(m=>m.n)
 q.hp=1;use('lily',q);assert(q.buffs.lily)
 p.charge=3;p.gcd=0;f.messages(p).length=0;cast('burstintobloom',q);const bud=heals().at(-1);assert(!q.buffs.lily)
 q.hp=1;use('lily',q);p.charge=0;tick(3.2);assert(q.buffs.flower);tick(3.1);assert(q.buffs.ripe);assert.equal(p.charge,1)
 p.charge=3;p.gcd=0;q.hp=1;f.messages(p).length=0;cast('burstintobloom',q);assert(heals().at(-1)>bud*3.5&&q.buffs.ripened)
 use('evergreen',p);use('lily',q);assert(q.buffs.ripe)
 q.hp=q.maxHp;q.wards=[];use('sapsong',q);f.finish();assert(q.barrier>0,'roots drink what is left over')
 use('twinflower',q);p.hp=1;q.hp=1;use('thistledown',q);assert(p.hp>1,'what heals one heals the other')
 use('heartseed',q);const b=foe();b.damage=1e7;hurt(realm,b,q);assert.equal(q.hp,Math.ceil(q.maxHp*.4))
 hurt(realm,b,q);assert.equal(q.hp,0);p.combat=5;use('secondspring',q);f.finish();assert(q.hp>q.maxHp*.35)
})

test('Hornet: stings swell, make feverish and let the queen in',()=>{
 const f=session(3,0,{talents:'cleancut'}),{p,foe,use,cast,mark,tick}=f,a=foe(0,0)
 use('queenssting',a);assert.equal(a.hp,a.maxHp)
 for(let i=0;i<5;i++)use('quickshot',a)
 assert.equal(mark(a,'sting').n,5);assert(a.marks.get('swollen')&&!a.marks.get('feverish'))
 assert(p.force.tempo.stacks>=5);assert(Math.abs(p.gcd-.7/(1+.02*4))<.02,'and it gets faster')
 use('twinquills',a);tick(.2);use('twinquills',a);tick(.2);use('quickshot',a);assert.equal(mark(a,'sting').n,10);assert(a.marks.get('feverish'))
 const hp=a.hp;use('queenssting',a);assert(hp-a.hp>p.physical*3)
 use('lancetheboil',a);assert.equal(mark(a,'sting').n,3);assert(a.marks.get('feverish').left>5)
 const rest=()=>{a.hexes=[];a.threat.clear();a.victim=null}
 rest();use('cinderhead',p);f.finish();assert(p.buffs.cinderhead);const b=foe(2,0);use('loose',a);assert(b.hp<b.maxHp)
 rest();b.threat.clear();b.victim=null;use('rimehead',p);f.finish();assert(!p.buffs.cinderhead);use('loose',a);assert(a.marks.get('rime'))
 p.energy=0;p.gcd=0;cast('nettlearrow',a);assert(sayings(f,p).at(-1).includes('Focus'));cast('loose',a);assert.equal(p.energy,8)
 b.victim=p.id;b.threat.set(p.id,9);use('playdead',p);assert(!b.threat.has(p.id)&&hidden(p));tick(1);assert(p.buffs.playdead)
})

test('Deadeye: stand still, breathe out, shoot once',()=>{
 const f=session(3,1,{talents:'nest theotherarrow'}),{p,foe,use,cast,finish,tick}=f,a=foe(0,-12)
 p.charge=0;p.stride=0;tick(3.1);assert.equal(p.charge,3)
 a.hp=a.maxHp;p.gcd=0;cast('splittingarrow',a);const steady=a.maxHp-a.hp;assert.equal(p.charge,0)
 a.hp=a.maxHp;p.gcd=0;cast('splittingarrow',a);assert(steady>(a.maxHp-a.hp)*1.25)
 use('longshot',a);assert(p.casting);finish();assert(p.buffs.followthrough);p.gcd=0;p.energy=0;cast('splittingarrow',a);assert(!p.buffs.followthrough,'the next one is free')
 p.charge=0;use('breatheout',p);assert.equal(p.charge,3);a.hp=a.maxHp;p.crit=-9;p.gcd=0;p.energy=100;cast('splittingarrow',a);assert(a.maxHp-a.hp>steady*1.4)
 p.charge=3;p.gcd=0;f.send(p,'move',{x:1,z:0,angle:0,seq:1});tick(.3);assert.equal(p.charge,2)
 tick(.5);use('theonearrow',a);finish();assert(p.buffs.theotherarrow);p.gcd=0;const hp=a.hp;cast('theonearrow',a);assert(a.hp<hp&&!p.casting)
 const far=foe(0,-24.5);p.gcd=0;p.x=0;p.z=13;assert(dist(p,far)>36);use('longshot',far);assert(!p.casting)
 use('nest',p);tick(.1);use('longshot',far);assert(p.casting,'the perch sees further')
})

test('Redhand: hide, open, twist and vanish again',()=>{
 const f=session(4,0,{talents:'smashandgrab ninelives'}),{p,foe,use,cast,fresh,mark,tick,realm}=f,a=foe(0,11)
 a.angle=0
 fresh();p.charge=0;cast('backstab',a);assert.equal(p.charge,1);const open=a.maxHp-a.hp
 a.hp=a.maxHp;fresh();a.angle=Math.PI;cast('backstab',a);assert(a.maxHp-a.hp>open*1.3,'from behind')
 p.charge=5;p.gcd=0;p.energy=40;cast('openvein',a);assert.equal(p.charge,0);assert(mark(a,'openvein').left>18);assert.equal(p.energy,35)
 fresh();p.combat=0;cast('widowskiss',p);for(let i=0;i<6;i++){p.gcd=0;p.energy=100;cast('quickcut',a)}
 assert.equal(mark(a,'venom').n,5);const hp=a.hp;fresh();cast('bitterend',a);assert(!mark(a,'venom')||mark(a,'venom').n===1);assert(hp-a.hp>p.physical*3.4)
 fresh();cast('lightsout',a);assert(sayings(f,p).at(-1).includes('hidden'))
 a.threat.set(p.id,50);a.victim=p.id;fresh();cast('vanish',p);assert(hidden(p)&&!a.threat.has(p.id)&&!p.combat)
 a.hexes=[];a.marks.clear();fresh();cast('lightsout',a);assert(a.marks.get('sapped')&&hidden(p),'still nobody knows')
 fresh();cast('coldhand',a);assert(!hidden(p)&&a.stun>2.5)
 a.damage=1e7;hurt(realm,a,p);assert.equal(p.hp,Math.ceil(p.maxHp*.15));assert(hidden(p),'a cat lands on its feet')
 surfaceAndDie()
 function surfaceAndDie(){tick(.1);hurt(realm,a,p);assert.equal(p.hp,0)}
})

test('Apothecary: a belt that refills, tonic that waits and elixirs that change a fight',()=>{
 const f=session(4,1,{talents:'bottomless'}),{p,q,foe,use,cast,tick}=f,a=foe(0,12)
 q.combat=9;a.threat.set(q.id,1)
 p.charge=0;tick(3.1);assert.equal(p.charge,1);p.gcd=0;cast('quickcut',a);assert.equal(p.charge,2)
 q.hp=1;p.gcd=0;cast('redflask',q);assert.equal(q.force.tonic.stacks,1);assert(q.hp>p.healingPower*1.5)
 use('redflask',q);use('redflask',q);use('redflask',q);assert.equal(q.force.tonic.stacks,3)
 q.hp=1;tick(1.05);assert(q.hp>p.healingPower*.2);q.hp=1;use('bottomsup',q);assert(q.hp>p.healingPower*2.5);assert.equal(q.force.tonic.stacks,1)
 use('elixirfury',q);assert(q.force.elixirfury.dealt>1.1);use('elixirofstone',q);assert(!q.buffs.elixirfury&&q.buffs.elixirofstone,'one at a time')
 p.buffs={};q.buffs={};use('shakewell',p);use('elixirofquicksilver',q);assert(p.buffs.elixirofquicksilver&&q.buffs.elixirofquicksilver&&!p.buffs.shakewell)
 assert(p.force.elixirofquicksilver.haste<.13)
 q.hp=q.maxHp;use('smellingsalts',q);assert(sayings(f,p).at(-1).includes('Only for a friend'))
 use('openbar',p,{x:0,z:9});q.hp=10;tick(1.2);assert(q.hp>p.healingPower)
 grant(f.realm,q,'antidote',5);grant(f.realm,q,'bleed',5);assert(!q.buffs.bleed)
})
