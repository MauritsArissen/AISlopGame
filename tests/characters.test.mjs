import {localPoint} from '../shared/world/plan.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {fixture} from './fixture.mjs'
import {HeroStore} from '../server/storage/heroes.mjs'
import {attach,xp,serialize} from '../server/simulation/character.mjs'
import {CLASSES,levelCap,qualities,xpFor} from '../shared/classes.mjs'
import {pathFor} from '../shared/spellbook.mjs'
import {exchange} from '../server/simulation/inventory.mjs'
import {items} from '../shared/content.mjs'
import {start,bridges,solid,water,height,foothold,dist,river,buildings,steep} from '../shared/world.mjs'

test('durable hero, case-insensitive name, unique return key and separate session state',t=>{
 const dir=mkdtempSync(join(tmpdir(),'everchime-heroes-'))
 const file=join(dir,'world.sqlite')
 let db=new HeroStore(file)
 t.after(()=>{db.close();rmSync(dir,{recursive:true,force:true})})
 const initial={name:'Arwenna',create:true,c:1,style:1}
 for(let name of ['xy','9word','<invalid>','__proto__','morethan16letterss',23,{}])assert(db.enter({...initial,name}).error)
 assert(db.enter({...initial,c:CLASSES.length}).error)
 assert(db.enter({...initial,style:2}).error)
 const {token,saved}=db.enter(initial)
 assert.equal(token.length,32)
 const p=attach(saved,'p1',()=>{})
 p.inventory.bud=4;p.gear.hands='grips';p.coins=37;p.skills.Fishing=5
 p.done.push('toll');p.active.wood=[1,0];p.group=new Set([p]);p.mounted=true;p.cd[3]=16;p.home=90
 db.flush(new Map([[p.id,p]]))
 assert(!db.get.get('Arwenna').state.includes(token))
 assert.notEqual(db.get.get('Arwenna').secret,token)
 db.close();db=new HeroStore(file)
 assert(db.enter({...initial,name:'ARWENNA'}).error)
 assert(db.enter({...initial,key:'wrong'}).error)
 const {saved:restored}=db.enter({...initial,name:'arwenna',key:token,create:false})
 const q=attach(restored,'p2',()=>{})
 assert.equal(q.name,'Arwenna');assert.equal(q.style,1)
 assert.equal(q.coins,37);assert.equal(q.gear.hands,'grips')
 assert.equal(q.inventory.bud,4);assert.equal(q.skills.Fishing,5)
 assert.deepEqual(q.active,{wood:[1,0]})
 assert.equal(q.group,null);assert(!q.mounted);assert.equal(q.id,'p2')
 assert(q.home>80&&q.cd[3]>6)
})

test('returning players keep valid positions and escape new water, walls and steep ridges',()=>{
 const {add}=fixture(),p=add()
 const old=JSON.parse(serialize(p));delete old.learned
 const restore=({x,z})=>attach({...old,x,z},'return',()=>{})
 for(const at of [start,...bridges]){
  const hero=restore(at)
  assert.equal(dist(hero,at),0);assert(!hero.relocated)
 }
 const [,x,z,q,w,d]=buildings.find(([kind])=>kind==='inn')
 // The centre is a valid floor in the current layout. A returning
 // account caught inside a newly placed wall still has to be relocated.
 assert.equal(dist(restore({x,z}),{x,z}),0)
 const wall=localPoint({x,z,q},0,-d/2+.13)
 const ridge=Array.from({length:320},(_,i)=>({x:i-64,z:-281})).find(o=>steep(o.x,o.z)&&!solid(o.x,o.z))
 assert(ridge)
 for(const at of [{x:river(47),z:47},wall,ridge]){
  const hero=restore(at)
  assert(hero.relocated&&dist(hero,at)>0&&dist(hero,at)<33)
  assert(!solid(hero.x,hero.z)&&height(hero.x,hero.z)>water&&foothold(hero.x,hero.z))
  const next=attach(JSON.parse(serialize(hero)),'again',()=>{})
  assert.equal(dist(hero,next),0);assert(!next.relocated)
  assert(!Object.hasOwn(JSON.parse(serialize(hero)),'relocated'))
 }
 const recent=attach({...old,learned:[0,1],x:river(47),z:47},'swimmer',()=>{})
 assert(!recent.relocated)
})

test('ability, item, rescue and death cooldowns count down offline',()=>{
 const {add}=fixture(),p=add()
 Object.assign(p,{tonic:12,food:4,home:80,rescue:39,dead:3,cd:[0,5,0,9,36],used:[0,1,0,2,1]})
 const saved=JSON.parse(serialize(p,10000))
 const q=attach(saved,'id',()=>{},12000)
 assert.deepEqual(q.cd,[0,3,0,7,34,...Array(p.kit.length-5).fill(0)]);assert.deepEqual(q.used.slice(0,5),[0,1,0,2,1])
 assert.deepEqual([q.tonic,q.food,q.home,q.rescue,q.dead],[10,2,78,37,1])
 const later=attach(saved,'id',()=>{},200000)
 assert.equal(later.home,0);assert(later.cd.length===p.kit.length&&!later.cd.some(Boolean));assert(!later.used.some(Boolean))
})

test('experience crosses levels once, talent points cannot exceed level or rank cap',()=>{
 const {add,send}=fixture(),p=add()
 assert.equal(p.hp,p.maxHp);assert.equal(p.energy,p.maxMana)
 const [a,b]=[0,1].map(side=>pathFor(p).tree.find(n=>n.side===side&&!n.y&&n.max===2).id)
 send(p,'talent',{id:b})
 assert(!p.talents.some(Boolean))
 xp(p,xpFor(1)+xpFor(2)+25)
 assert.equal(p.level,3);assert.equal(p.xp,25)
 // One point for the class, one for the specialization.
 for(let i=0;i<4;i++){send(p,'talent',{id:a});send(p,'talent',{id:b})}
 assert.equal(p.talents[a],1);assert.equal(p.talents[b],1)
 xp(p,10000000);xp(p,900)
 assert.equal(p.level,levelCap);assert.equal(p.xp,0)
 for(let i=0;i<10;i++)send(p,'talent',{id:a})
 assert.equal(p.talents[a],2)
 assert.deepEqual([...new Set(Object.values(items).map(i=>i.q))].sort(),qualities.map((q,i)=>i))
})

test('equip validation, stat refresh, bag swaps and full inventories',()=>{
 const {add,send}=fixture(),p=add()
 assert.deepEqual(p.gear,{shirt:'homespun',pants:'trousers',feet:'shoes'})
 assert.equal(p.inventory.starter0,1)
 const baseline=[p.strength,p.armor,p.maxHp]
 for(const slot of ['shirt','pants','feet'])send(p,'unequip',{id:slot})
 assert.deepEqual(p.gear,{})
 assert.deepEqual([p.strength,p.armor,p.maxHp],baseline)
 send(p,'use',{id:'starter0'})
 assert.equal(p.strength,baseline[0]+2)
 p.inventory={wand:1,lance:1,grips:1,pack:1}
 send(p,'use',{id:'wand'});send(p,'use',{id:'lance'})
 assert.equal(p.gear.weapon,'starter0')
 xp(p,xpFor(1));const power=p.strength
 send(p,'use',{id:'lance'})
 assert.equal(p.gear.weapon,'lance');assert.equal(p.strength,power+7);assert.equal(p.inventory.starter0,1)
 send(p,'use',{id:'pack'});assert.equal(p.capacity,30)
 p.inventory=Object.fromEntries(Object.keys(items).slice(0,23).map(id=>[id,1]))
 p.inventory.satchel=1
 const before=structuredClone(p.inventory)
 send(p,'use',{id:'satchel'});send(p,'unequip',{id:'bag'})
 assert.equal(p.gear.bag,'pack');assert.deepEqual(p.inventory,before)
 p.inventory=Object.fromEntries(Object.keys(items).slice(0,15).map(id=>[id,1]))
 p.inventory.pack=1
 send(p,'unequip',{id:'bag'})
 assert.equal(p.capacity,16);assert.equal(p.inventory.pack,2)
 assert.equal(Object.keys(p.inventory).length,16)
 assert.deepEqual(exchange({ore:2},{ore:2},{ingot:1},1),{ingot:1})
 assert.deepEqual(exchange({ore:3},{ore:2},{ingot:1},1),{ore:1,ingot:1})
 assert.equal(exchange({bread:3},{bread:2},{potion:1},1),null)
 assert.equal(exchange({ore:1},{ore:2},{ingot:1},3),null)
 assert.equal(exchange({}, {},{ore:-1},4),null)
})

test('merchant distance, shop stock, vault, sale price and learning a mount',()=>{
 const {place,send,add}=fixture(),p=add()
 const buy=id=>send(p,'buy',{npc:'ness',id})
 buy('potion');assert.equal(p.coins,24)
 place(p,'ness')
 buy('voice');buy('saddle');assert.equal(p.coins,24)
 buy('potion');assert.equal(p.coins,16);assert.equal(p.inventory.potion,4)
 send(p,'deposit',{npc:'ness',id:'potion'})
 assert.equal(p.inventory.potion,3);assert.equal(p.bank.potion,1)
 send(p,'withdraw',{npc:'ness',id:'potion'})
 assert.equal(p.inventory.potion,4);assert(!p.bank.potion)
 send(p,'sell',{npc:'ness',id:'potion'})
 assert.equal(p.coins,19)
 place(p,'nibs')
 send(p,'sell',{npc:'nibs',id:'bread'});assert.equal(p.inventory.bread,2);assert.equal(p.coins,19)
 place(p,'ness')
 p.coins=160;buy('saddle')
 send(p,'mount');assert(!p.mounted)
 send(p,'use',{id:'saddle'});send(p,'mount')
 assert(p.mounted);assert(!p.inventory.saddle)
 p.combat=5;send(p,'hearth');assert.equal(p.home,0)
 p.combat=0;send(p,'hearth');assert.equal(p.home,90);assert(!p.mounted);assert.equal(p.x,0)
})

test('tonics share a cooldown and feasts expire',()=>{
 const {send,add,tick}=fixture(),p=add()
 p.hp=10;p.energy=0;p.combat=3
 send(p,'use',{id:'bread'});assert.equal(p.hp,10)
 send(p,'use',{id:'potion'});assert(p.hp>10)
 send(p,'use',{id:'focus'});assert.equal(p.energy,0)
 tick(14.1);p.energy=1;send(p,'use',{id:'focus'});assert.equal(p.energy,66)
 p.inventory.feast=1;let initial=p.strength
 send(p,'use',{id:'feast'});assert.equal(p.strength,initial+6)
 tick(300.1);assert.equal(p.strength,initial)
})
