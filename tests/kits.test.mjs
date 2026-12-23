import {byTree,fixture,master,talented} from './fixture.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {hurt} from '../server/simulation/impact.mjs'
import {grant} from '../server/simulation/buffs.mjs'
import {pathsByClass,starter} from '../shared/spellbook.mjs'
import {dist} from '../shared/world.mjs'

// A hero of the given school with every lesson, a party and a sturdy foe.
// Talents stay out of it unless a test asks for them.
function session(c,spec=0,{level=18,talents=talented(c,spec)}={}){
 const f=fixture(),p=master(f.add('Rook',c),level,spec,talents),q=master(f.add('Leaf',2),level)
 f.join(p,q);p.inviteCd=0
 f.place(p,{x:0,z:13});f.place(q,{x:0,z:9})
 const foe=(x=0,z=10,type='wolf')=>{
  const a=f.mob(type,x,z)
  Object.assign(a,{hp:1e6,maxHp:1e6,level,cd:1e3,next:1e3});return a
 }
 const id=key=>p.kit.find(s=>s.key===key).id
 const cast=(key,to=q,at=to)=>f.send(p,'cast',{slot:id(key),target:to?.id,x:at?.x,z:at?.z})
 const use=(key,to,at)=>{p.gcd=0;p.cd.fill(0);p.used.fill(0);p.energy=p.maxMana;p.charge=5;cast(key,to,at)}
 const left=key=>p.cd[id(key)]
 p.crit=-9
 return {...f,p,q,foe,cast,use,left,id}
}

test('every ability of every specialization resolves, pays and reaches the intended side',()=>{
 for(const [c,pair] of pathsByClass.entries())for(const [spec,path] of pair.entries()){
  const {p,q,foe,use,tick}=session(c,spec,{talents:starter(path,18)})
  for(const spell of path.spells){
   const where=path.name+': '+spell.name
   if(spell.talent!==undefined)p.talents[spell.talent]=1
   p.refresh();p.crit=-9
   const a=foe(0,10.5)
   if(spell.below)a.hp=a.maxHp*spell.below/100
   p.hp=p.maxHp*.5;q.hp=q.maxHp*.5;p.combat=q.combat=9;p.buffs={};p.force={}
   p.x=0;p.z=13;q.x=1;q.z=11;if(p.pet)p.pet.target=null
   const mana=p.maxMana,health=a.hp
   use(spell.key,spell.aim==='enemy'?a:spell.aim==='ally'?q:a)
   assert(p.casting||p.gcd>0||spell.reflex,where)
   if(spell.cost&&!spell.cast)assert(p.energy<mana||p.buffs.updraft,where)
   tick(Math.max(spell.cast,spell.channel)+.2)
   assert(!p.casting,where)
   if(spell.cd)assert(p.cd[spell.id]>0,where+' recovers')
   if(spell.spend)assert(p.charge<5,where)
   tick(2.2)
   assert([p.hp,p.energy,p.barrier,q.hp,q.barrier,a.hp].every(Number.isFinite),where)
   if(spell.aim==='enemy'&&spell.n.hit)assert(a.hp<health,where)
   if(spell.aim==='ally'&&!spell.n.hit&&!p.pet)assert(a.hp>=health,where+' harms nobody')
   a.hp=0;a.recover=1e3
   tick(.1)
  }
 }
})

test('Sunwarden: chains, bells and shields keep the room busy, noon answers it',()=>{
 const {p,q,foe,use,tick,realm}=session(0)
 const far=foe(0,-3),boss=foe(2,4,'king')
 far.threat.set(q.id,900)
 use('oathchain',far)
 assert(dist(p,far)<2.1);assert.equal(far.victim,p.id);assert(far.taunt>=4.9)
 use('oathchain',boss);assert.equal(boss.z,4,'a boss stands its ground')
 use('aegis',p)
 const wall=p.barrier,hp=p.hp
 assert(wall>p.physical*2.6)
 far.damage=40;hurt(realm,far,p)
 assert(p.barrier<wall);assert.equal(p.hp,hp)
 p.charge=0;p.gcd=0;p.cd.fill(0);use('clarion',p)
 assert(far.stun>=.9&&far.victim===p.id)
 use('bulwark',p)
 p.barrier=0;const before=p.hp;hurt(realm,far,p);const guarded=before-p.hp
 p.buffs={};p.force={};p.hp=p.maxHp;hurt(realm,far,p)
 assert(guarded<(p.maxHp-p.hp)*.7)
 tick(.1)
 const noon=session(0,1),weak=noon.foe(0,11)
 noon.use('finalhour',weak);assert.equal(weak.hp,weak.maxHp,'the foe is still too strong')
 weak.hp=weak.maxHp*.3;const n=weak.hp;noon.use('finalhour',weak);assert(weak.hp<n)
 noon.use('zenith',noon.p);assert(noon.p.buffs.zenith)
 weak.hp=weak.maxHp;noon.use('finalhour',weak);assert(weak.hp<weak.maxHp,'Zenith opens Final Hour to any foe')
})

test('Phoenix Vigil and Heartseed stand between a hero and the last blow',()=>{
 const {p,foe,use,realm}=session(0),a=foe(0,12)
 a.damage=1e5
 use('phoenix',p);p.hp=5;hurt(realm,a,p)
 assert.equal(p.hp,Math.ceil(p.maxHp*.4));assert(!p.buffs.phoenix)
 hurt(realm,a,p);assert.equal(p.hp,0)
 const s=session(2,0),b=s.foe(0,12)
 s.p.talents=talented(2,0,'','e');s.p.refresh()
 b.damage=1e5
 s.use('heartseed',s.q);hurt(s.realm,b,s.q)
 assert.equal(s.q.hp,Math.ceil(s.q.maxHp*.4))
 s.q.hp=20;s.q.combat=30;s.use('heartseed',s.q);s.tick(12.2)
 assert(s.q.hp>20,'an unused seed still flowers');assert(!s.q.buffs.seed)
})

test('Riftweaver: brands burn, stars are spent, time rewinds once',()=>{
 const {p,foe,use,cast,tick,place,realm}=session(1),a=foe(0,2),b=foe(1,2)
 use('moonbrand',a)
 const direct=a.maxHp-a.hp
 a.root=b.root=9;tick(3.1);assert(a.maxHp-a.hp>direct*2);assert.equal(b.hp,b.maxHp)
 p.charge=0;p.gcd=0;p.energy=p.maxMana;cast('starbolt',a)
 assert(p.casting&&!p.charge);tick(1.5);assert.equal(p.charge,1)
 p.gcd=0;const hp=a.hp;cast('cometlance',a);assert.equal(a.hp,hp,'three Starlight are needed')
 place(b,{x:a.x+3,z:a.z});use('horizon',a);assert(dist(a,b)<1.3&&b.root>0)
 const w=session(1,1),from={x:w.p.x,z:w.p.z}
 w.p.hp=w.p.maxHp*.8;const stored=w.p.hp
 w.use('borrowed',w.p);w.place(w.p,{x:2,z:5});w.p.hp=3
 w.cast('borrowed',w.p)
 assert(dist(w.p,from)<.01);assert(w.p.hp>=stored);assert(!w.p.anchor&&!w.p.buffs.borrowed)
 w.p.gcd=0;w.cast('borrowed',w.p);assert(!w.p.anchor,'the hour is spent')
 place(p,{x:0,z:13});assert(realm.pulses.every(t=>t.times>0))
})

test('Timekeeper stitches keep their rhythm when renewed and chorus finds the wounded',()=>{
 const {p,q,use,tick,add,join,place}=session(1,1),r=add('Wren',0),far=add('Pip',0)
 join(p,r);p.inviteCd=0;join(p,far);place(r,{x:2,z:10});place(far,{x:0,z:60})
 for(const w of [q,r,far]){w.hp=10;w.combat=30}
 place(q,{x:0,z:9});use('chorus',q);assert(q.hp>10&&r.hp>10);assert.equal(far.hp,10)
 q.hp=10;use('stitch',q);tick(.6);use('stitch',q);tick(.5)
 assert(q.hp>10,'a renewed stitch does not lose the tick on its way')
 r.barrier=0;use('moment',r);assert(r.barrier>p.healingPower*3)
})

test('Thornkeeper: a permanent wolf, lilies, red harvests and a rain that raises the fallen',()=>{
 const {p,foe,use,tick}=session(2,1),a=foe(0,6)
 use('wolf',p);assert(p.pet);use('lash',a);const hp=a.hp
 tick(2);assert(a.hp<hp,'the wolf bites');tick(20);assert(p.pet,'and stays')
 use('thorns',a);tick(.1);p.hp=10
 const before=a.hp;use('harvest',a);assert(before-a.hp>p.spellPower*3);assert(p.hp>10)
 assert(!a.hexes.some(h=>h.key==='thorns'))
 const s=session(2,0),other=s.add('Dara')
 s.q.hp=0;s.q.dead=4;other.hp=0
 s.use('mercyrain',s.p);s.tick(1.3)
 assert(s.q.hp>0&&!s.q.dead);assert.equal(other.hp,0)
 for(const id of ['bleed','silence','chill'])grant(s.realm,s.q,id,4)
 s.p.casting=null;grant(s.realm,s.p,'silence',4)
 s.use('mothlight',s.q);assert(!s.q.buffs.bleed&&!s.q.buffs.silence&&!s.q.buffs.chill,'Mothlight works through a hush')
})

test('Stormstrider: arrows fly on the run, lightning forks and the storm answers',()=>{
 const {p,foe,use,cast,tick,send,messages}=session(3),a=foe(0,2),b=foe(1,2),c=foe(-1,2)
 send(p,'move',{x:1,z:0,angle:0,seq:1})
 p.charge=0;cast('skyneedle',a);assert(a.hp<a.maxHp);assert.equal(p.charge,1)
 use('forked',a);assert(b.hp<b.maxHp&&c.hp<c.maxHp);assert.equal(p.charge,2)
 use('snare',null,{x:0,z:2});assert(a.root>0&&b.root>0)
 use('tempest',p);use('skyneedle',a)
 assert(messages(p).some(m=>m.type==='storm'))
 use('ghostwing',p);const hp=p.hp;hurt({fx(){},time:0,mobs:[],players:new Map()},a,p);assert.equal(p.hp,hp)
 tick(.1)
 const k=session(3,1),r=k.add('Wren',0);k.join(k.p,r);k.place(r,{x:2,z:9})
 k.q.hp=r.hp=10;k.q.combat=r.combat=20
 k.use('kite',k.q);const main=k.q.hp-10,pass=r.hp-10
 assert(main>0&&pass>main*.45&&pass<main*.8,'the kite flies on with a share')
})

test('Shadehand: keys turn one lock, blades turn blows and shadows bite back',()=>{
 const {p,foe,use,cast,tick}=session(4),a=foe(0,11)
 a.angle=0;const front=()=>{const n=a.hp;use('latchpick',a);return n-a.hp}
 const facing=front();a.angle=Math.PI;const back=front()
 assert(back>facing*1.15,'from behind')
 const turn=n=>{p.charge=n;p.gcd=0;p.energy=p.maxMana;const hp=a.hp;cast('undo',a);assert.equal(p.charge,0);return hp-a.hp}
 const one=turn(1),five=turn(5);assert(five>one*3)
 p.charge=0;p.gcd=0;const hp=a.hp;cast('undo',a);assert.equal(a.hp,hp)
 use('openvein',a);assert(a.hexes.some(h=>h.key==='openvein'&&h.left>13));tick(.1)
 const n=session(4,1),b=n.foe(0,12)
 b.damage=60;n.use('crossed',n.p);const life=n.p.hp;hurt(n.realm,b,n.p);const turned=life-n.p.hp
 n.p.buffs={};n.p.force={};n.p.hp=life;hurt(n.realm,b,n.p);assert(turned<(life-n.p.hp)*.75)
 n.p.charge=0;const foeLife=b.hp;n.use('wall',n.p);n.p.charge=0;hurt(n.realm,b,n.p)
 assert.equal(n.p.charge,1);assert(b.hp<foeLife)
 const reel=n.foe(0,-3);n.use('hook',reel);assert(dist(n.p,reel)<2.3&&reel.victim===n.p.id)
})

test('interrupts break a cast and reward the talent that waits for one',()=>{
 for(const [c,spec,key,letters] of [[0,0,'shatterpoint','g'],[1,0,'needle','g'],[3,0,'stillwind','g'],[4,0,'draught','g'],[2,1,'strangle','']]){
  const {p,foe,use,cast}=session(c,spec,{talents:talented(c,spec,letters) }),a=foe(0,11)
  a.cast={left:1,title:'Winter toll'}
  p.casting=null;p.charge=0;p.gcd=9;cast(key,a)
  assert(!a.cast,key+' lands during the global recovery')
  assert.equal(p.charge,letters?2:0,key)
  use(key,a)
 }
})

test('fields wait their turn, respect cover and end with their hero',()=>{
 const {p,q,foe,use,tick,place,realm,messages}=session(2,0),guest=fixture().add('Guest')
 q.hp=10;q.combat=20;place(q,{x:0,z:10})
 use('bramblebed',null,{x:0,z:10});tick(.1);assert(q.hp>10);assert.equal(guest.hp,guest.maxHp)
 assert(messages(p).some(m=>m.type==='field'&&m.radius>0))
 tick(8.2);assert.equal(realm.pulses.length,0)
 const s=session(1),a=s.foe(...Object.values(byTree(-1)))
 a.root=9;s.place(s.p,byTree(2));s.use('fallingstar',null,byTree(-1))
 assert.match(s.messages(s.p).at(-1).text,/sight|talent/)
 const m=session(3,0,{talents:talented(3,0,'','m')}),near=m.foe(0,-9)
 m.use('stormglass',null,{x:0,z:-3});m.tick(2);assert.equal(near.hp,near.maxHp);assert.equal(m.realm.pulses.length,1)
 m.place(near,{x:0,z:-3});m.tick(.4);assert(near.hp<near.maxHp&&near.stun>0);assert.equal(m.realm.pulses.length,0)
 const d=session(0);d.use('hallow',d.p);assert(d.realm.pulses.length);d.p.hp=0;d.tick(1.1);assert.equal(d.realm.pulses.length,0)
 foe()
})

test('talents answer the moments they describe',()=>{
 {const {p,use,foe,realm}=session(0,0,{talents:talented(0,0,'k','')}),a=foe(0,12)
  a.damage=1e5;hurt(realm,a,p);assert.equal(p.hp,Math.ceil(p.maxHp*.3));hurt(realm,a,p);assert.equal(p.hp,0);use('aegis',p)}
 {const {p,foe,use}=session(0,1,{talents:talented(0,1,'','l')}),a=foe(0,11),deal=()=>{const n=a.hp;use('noonfall',a);return n-a.hp}
  const [x,y,z]=[deal(),deal(),deal()];assert(Math.abs(x-y)<3&&z>x*1.5&&p.noons===3)}
 {const {q,use,tick,p}=session(1,1,{talents:talented(1,1,'','gg')});q.hp=q.maxHp-1;q.barrier=0;use('rewind',q);tick(1.7);assert(q.barrier>0&&p.energy<p.maxMana)}
 {const {foe,use}=session(2,1,{talents:talented(2,1,'','h')}),a=foe(0,8);use('thorns',a);use('harvest',a);assert.equal(a.hexes.length,1,'the thorns stay')}
 {const {p,foe,use}=session(4,0,{talents:talented(4,0,'','l')}),a=foe(0,11);use('undo',a);assert(p.buffs.masterkey);const n=a.hp;use('latchpick',a);const twice=n-a.hp;const m=a.hp;use('latchpick',a);assert(twice>(m-a.hp)*1.9)}
 {const {p,use,id}=session(1,0,{talents:talented(1,0,'i','')});p.energy=99;use('riftstep',p);assert.equal(p.kit[id('riftstep')].charges,2);assert.equal(p.used[id('riftstep')],1)}
 {const plain=session(0,0,{talents:talented(0,0)}).p,armored=session(0,0,{talents:talented(0,0,'aa','gg')}).p;assert(armored.maxHp>plain.maxHp*1.07&&armored.armor>plain.armor*1.16)}
})
test('no spellbook shows the same picture twice',()=>{
 for(const path of pathsByClass.flat()){
  const pictures=path.spells.map(s=>s.sheet+':'+s.icon)
  assert.equal(new Set(pictures).size,pictures.length,path.name+' repeats '+pictures.filter((p,i)=>pictures.indexOf(p)!==i))
 }
})
test('the hero hears about every spell the moment has made cheaper, faster or freer',()=>{
 const offer=({p,tick,id},key)=>{tick(.1);return p.seen?.[id(key)]}
 const watch=s=>{const send=s.p.send;s.p.send=m=>{if(m.t==='state')s.p.seen=m.me.offers;send(m)};s.realm.broadcast();return s}
 const look=(s,key)=>{s.realm.broadcast();return offer(s,key)}
 const rift=watch(session(1,0))
 assert.deepEqual(rift.p.seen,{})
 grant(rift.realm,rift.p,'rhythm',9)
 assert.equal(look(rift,'starbolt')[2],true)
 grant(rift.realm,rift.p,'shooting',9)
 assert.equal(look(rift,'cometlance')[1],0)
 const night=watch(session(1,1))
 night.use('borrowed',night.p)
 assert.deepEqual(look(night,'borrowed'),[0,0,true,true,false,true])
 const noon=watch(session(0,1))
 grant(noon.realm,noon.p,'zenith',9)
 assert.equal(look(noon,'finalhour')[4],true)
 const kites=watch(session(3,1))
 grant(kites.realm,kites.p,'updraft',9)
 assert.deepEqual(look(kites,'kite').slice(0,4),[0,0,false,true])
})
