import {fixture,master,talented} from './fixture.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {npcs} from '../shared/world.mjs'
import {CLASSES,levelCap} from '../shared/classes.mjs'
import {pathFor,pathsByClass,knownRank,allowance,invested,open,sound,starter,muster} from '../shared/spellbook.mjs'
import {attach,serialize} from '../server/simulation/character.mjs'
import {gifts,acts} from '../server/simulation/kits/index.mjs'
import {inline as sun} from '../server/simulation/kits/sunwarden.mjs'
import {inline as rift} from '../server/simulation/kits/riftweaver.mjs'
import {inline as thorn} from '../server/simulation/kits/thornkeeper.mjs'
import {inline as storm} from '../server/simulation/kits/stormstrider.mjs'
import {inline as shade} from '../server/simulation/kits/shadehand.mjs'

const reload=p=>attach(JSON.parse(serialize(p)),'new',()=>{})
const paths=pathsByClass.flat()
test('five classes cover every role twice and each specialization grows its own tree',()=>{
 assert.equal(CLASSES.length,5)
 const roles=paths.map(p=>p.role)
 assert.deepEqual([...new Set(roles)].sort(),['DPS','Healer','Tank'])
 assert(['Tank','Healer','DPS'].every(r=>roles.filter(x=>x===r).length>=2))
 for(const [c,pair] of pathsByClass.entries()){
  assert.equal(pair[0].role,CLASSES[c].role);assert.notEqual(pair[0].role,pair[1].role)
  const [a,b]=pair.map(({tree})=>tree.filter(n=>n.side===1).map(n=>n.name))
  assert(!a.some(name=>b.includes(name)),pair[0].name)
  assert.deepEqual(pair[0].tree.filter(n=>n.side===0).map(n=>n.name),pair[1].tree.filter(n=>n.side===0).map(n=>n.name))
 }
 assert.equal(new Set(paths.map(p=>p.name)).size,10)
})
test('every tree is connected, asks for a choice and offers more than a hero can take',()=>{
 for(const {tree,name,c,spec} of paths){
  assert.equal(tree.length,24)
  for(const [i,node] of tree.entries()){
   assert.equal(node.id,i)
   assert(!node.y===!node.from.length,name+' '+node.name)
   for(const id of node.from)assert(tree[id].side===node.side&&tree[id].y===node.y-1)
   assert(node.words&&!/\[|undefined|NaN/.test(node.words)||node.options?.every(o=>o.words),node.name)
  }
  for(const side of [0,1]){
   const nodes=tree.filter(n=>n.side===side)
   const all=nodes.reduce((n,o)=>n+o.max,0)
   assert(all>=allowance(levelCap)[side]*1.7,name+' leaves no choice')
   assert(nodes.some(n=>n.kind==='active')&&nodes.filter(n=>n.kind==='choice').length===1)
   // Nobody meets a wall: at every level there is something new to take.
   for(const start of nodes.filter(n=>!n.y)){
    const ranks=tree.map(()=>0)
    for(let points=0;points<allowance(levelCap)[side];points++){
     const next=(points<start.max?[start]:nodes).find(n=>(n.kind==='choice'?!ranks[n.id]:ranks[n.id]<n.max)&&open(tree,ranks,n))
     assert(next,name+' stops after '+points);ranks[next.id]++
    }
    assert(sound(tree,ranks,levelCap))
   }
  }
  assert.equal(pathsByClass[c][spec].tree,tree)
 }
})
test('every named talent has a rule and changes the hero who takes it',()=>{
 const inside=new Set([sun,rift,thorn,storm,shade].flat())
 for(const path of paths){
  const p={c:path.c,spec:path.spec,level:levelCap,learned:[...Array(10).keys()],ranks:Array(10).fill(1),talents:path.tree.map(()=>0)}
  const plain=JSON.stringify(muster(p))
  for(const spell of path.spells)assert(acts[spell.key],spell.name)
  for(const node of path.tree){
   if(node.kind==='active')continue
   for(const [i,def] of (node.options||[node]).entries()){
    if(def.key)assert(inside.has(def.key)||gifts[def.key],def.name+' does nothing')
    const m=muster({...p,talents:p.talents.with(node.id,node.options?i+1:node.max)})
    assert.notEqual(JSON.stringify(m),plain,def.name)
    // A class talent may speak of both paths, but each must hear something.
    const tuned=Object.keys(def.tune||{}),known=tuned.filter(key=>path.spells.some(s=>s.key===key))
    assert(node.side?known.length===tuned.length:!tuned.length||known.length,def.name+' tunes a spell this path never learns')
   }
  }
 }
})
test('the suggested build is sound at every level and spends every point',()=>{
 for(const path of paths)for(let level=1;level<=levelCap;level++){
  const ranks=starter(path,level)
  assert(sound(path.tree,ranks,level),path.name+' '+level)
  for(const side of [0,1])assert.equal(invested(path.tree,ranks,side),allowance(level)[side],path.name+' '+level)
 }
 const {add,send}=fixture({mastered:9}),p=add('Reed',3)
 send(p,'starter');assert.deepEqual(p.talents,starter(pathFor(p),9))
})
test('points need a path from above, a real budget and leave nothing hanging when they return',()=>{
 const {add,send}=fixture({mastered:7}),p=add('Yarrow',1)
 const {tree}=pathFor(p),node=(side,l)=>tree.find(n=>n.side===side&&n.letter===l).id
 p.talents=tree.map(()=>0);p.refresh()
 const spend=(side,l,option)=>send(p,'talent',{id:node(side,l),option})
 for(const bad of [-1,24,'1',1.5,null,{},NaN])send(p,'talent',{id:bad})
 for(const l of 'cdfgk')spend(0,l)
 assert(!p.talents.some(Boolean))
 const mana=p.maxMana
 spend(0,'a');spend(0,'c');assert(!p.talents[node(0,'c')],'half a talent opens no path')
 spend(0,'a');spend(0,'a');assert.equal(p.talents[node(0,'a')],2);assert(p.maxMana>mana)
 spend(0,'d');spend(0,'c');spend(0,'b')
 assert.equal(invested(tree,p.talents,0),allowance(7)[0],'three class points at level seven')
 spend(1,'a');spend(1,'c');spend(1,'c')
 assert.equal(invested(tree,p.talents,1),3)
 send(p,'untalent',{id:node(0,'a')});assert.equal(p.talents[node(0,'a')],2,'Slow Time stands on it')
 p.combat=4;send(p,'untalent',{id:node(0,'d')});send(p,'respec');assert(p.talents[node(0,'d')]);p.combat=0
 send(p,'untalent',{id:node(0,'d')});assert(!p.talents[node(0,'d')])
 send(p,'untalent',{id:node(0,'a')});assert.equal(p.talents[node(0,'a')],1)
 assert.deepEqual(reload(p).talents,p.talents)
 send(p,'respec');assert(!p.talents.some(Boolean));assert.equal(p.maxMana,mana)
})
test('a choice costs one point and can be changed without giving it back',()=>{
 const {add,send}=fixture({mastered:18}),p=add('Rook',0),{tree}=pathFor(p)
 p.talents=talented(0,0,'aaccfd');p.refresh()
 const node=tree.find(n=>n.side===0&&n.kind==='choice'),take=option=>send(p,'talent',{id:node.id,option})
 take(1);assert(p.gifts.embers&&!p.gifts.hearthguard)
 const spent=invested(tree,p.talents,0)
 take(2);assert(!p.gifts.embers&&p.gifts.hearthguard);assert.equal(invested(tree,p.talents,0),spent)
 assert.deepEqual(reload(p).talents,p.talents)
 send(p,'untalent',{id:node.id});assert(!p.gifts.hearthguard);assert.equal(invested(tree,p.talents,0),spent-1)
})
test('trees are kept per specialization, survive a save and switch without clearing recoveries',()=>{
 for(const [c,pair] of pathsByClass.entries()){
  const {add,send,realm,tick}=fixture({mastered:18}),p=add('Rook',c)
  const primary=p.talents.slice(),swap=id=>send(p,'specialize',{id})
  p.combat=4;swap(1);assert.equal(p.spec,0);p.combat=0
  for(const id of ['1',{},null,2,-1,.1])swap(id)
  assert.equal(p.spec,0)
  swap(1);assert.equal(p.spec,1);assert(!p.talents.some(Boolean))
  send(p,'talent',{id:0,spec:0});assert(!p.talents[0])
  send(p,'starter');const second=p.talents.slice()
  const back=reload(p)
  assert.equal(back.spec,1);assert.deepEqual(back.reserveTalents,primary);assert.deepEqual(back.talents,second)
  const spell=pair[1].spells.find(s=>s.id<10&&s.cd>8&&s.aim==='self')||pair[1].spells.find(s=>s.id<10&&s.cd>8&&s.aim==='ally')
  send(p,'cast',{slot:spell.id,target:p.id});p.casting=null
  const left=p.cd[spell.id];assert(left>0,spell.name)
  if(!spell.reflex){swap(0);assert.equal(p.spec,1,'not in the middle of an action')}
  p.gcd=0;p.combat=0;swap(0)
  assert.equal(p.spec,0);assert.deepEqual(p.talents,primary)
  assert.equal(p.cd[spell.id],left);assert.equal(realm.pulses.length,0)
  send(p,'respec');swap(1);assert.deepEqual(p.talents,second);assert(!p.reserveTalents.some(Boolean))
  tick(.05)
 }
})
test('all lessons have three paid upgrades, ordered levels, no double billing and ranks both paths share',()=>{
 for(let c=0;c<CLASSES.length;c++){
  const {add,send,place}=fixture({mastered:1}),p=add('Rook',c)
  p.level=levelCap;p.refresh()
  const teacher=npcs.find(n=>n.trainer===c).id
  p.coins=9000
  const learn=(id,rank,npc=teacher)=>send(p,'learn',{npc,id,rank})
  learn(0,2);assert.equal(knownRank(p,0),1)
  place(p,teacher)
  for(const rank of [3,-4,'2',{},4,5,1.5,null])learn(0,rank)
  p.combat=1;learn(0,2);p.combat=0
  learn(11,1);learn(10,2)
  assert.equal(p.coins,9000)
  p.coins=0;learn(0,2);assert.equal(p.ranks[0],1)
  p.coins=9000
  const bar=p.bar.slice()
  for(const {id,ranks} of pathFor(p).spells.slice(0,10)){
   assert.equal(ranks.length,4)
   for(let rank=2;rank<=4;rank++){
    const step=ranks[rank-1],funds=p.coins
    assert(step.level>ranks[rank-2].level&&step.level<=levelCap)
    assert(step.price>0)
    p.level=step.level-1;learn(id,rank);assert.equal(p.coins,funds)
    p.level++;learn(id,rank);learn(id,rank)
    assert.equal(p.coins,funds-step.price)
    assert.equal(p.ranks[id],rank)
   }
  }
  p.level=levelCap;send(p,'specialize',{id:1})
  assert.deepEqual(p.bar,bar)
  const back=reload(p)
  assert.deepEqual(back.ranks,Array(10).fill(4))
  for(const s of back.kit.slice(0,10)){
   const base=pathFor(back).spells[s.id]
   assert(s.cd<base.cd||Object.keys(s.v).some(k=>s.v[k]>base.n[k].value),s.name)
  }
 }
})
test('invalid or over-budget records are normalized without losing the points that still stand',()=>{
 const {add}=fixture({mastered:18}),p=add('Rook',1)
 const {tree}=pathFor(p),good=p.talents.slice()
 p.ranks=[999,-3,'4',NaN,2,4,3,null,{},2];p.level=5;p.spec='1'
 p.reserveTalents=Array(24).fill(9)
 const fixed=reload(p)
 assert.equal(fixed.spec,0)
 assert(fixed.ranks.every((n,id)=>n===(pathFor(p).spells[id].level<=5?Math.max(1,Math.min(n,4)):0)))
 assert(sound(tree,fixed.talents,5)&&sound(tree,fixed.reserveTalents,5))
 p.level=18;p.spec=0;p.talents=good.with(tree.find(n=>n.side===0&&!n.y&&good[n.id]).id,0)
 const cut=reload(p);assert(sound(tree,cut.talents,18))
 for(const junk of [undefined,null,'x',{},[NaN,-1,1.5],Array(400).fill(1)]){p.talents=junk;assert(sound(tree,reload(p).talents,18))}
})
test('the book, the trainer and the realm read the same numbers',()=>{
 for(const path of paths){
  for(const spell of path.spells){
   assert.equal(spell.ranks[0].text,spell.text)
   for(const [i,step] of spell.ranks.entries()){
    assert(!/NaN|undefined|\[|\{/.test(step.text),step.text)
    if(i&&spell.growth==='potency')assert.notEqual(step.text,spell.text,spell.name)
   }
  }
  const {add}=fixture(),p=master(add('Rook',path.c),18,path.spec)
  assert.equal(p.book.length,13)
  for(const [i,row] of p.book.entries()){
   const s=p.kit[i]
   assert.equal(row[9].length,s.order.length,s.name)
   assert(row[9].every(w=>typeof w==='string'&&!/NaN|undefined/.test(w)),s.name)
   assert(Math.abs(row[0]-s.cd)<.01)
  }
 }
})
