import {fixture,master,talented} from './fixture.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {CLASSES,levelCap} from '../shared/classes.mjs'
import {pathFor,pathsByClass,allowance,classTalents,pathTalents,invested,open,sound,starter,muster} from '../shared/spellbook.mjs'
import {attach,serialize} from '../server/simulation/character.mjs'

const reload=p=>attach(JSON.parse(serialize(p)),'new',()=>{})
const paths=pathsByClass.flat()
test('five classes with eleven paths cover every role twice and each path grows its own tree',()=>{
 assert.equal(CLASSES.length,5);assert.equal(paths.length,11)
 for(const role of ['DPS','Healer','Tank'])assert(paths.filter(p=>p.role===role).length>=2,role)
 for(const [c,all] of pathsByClass.entries()){
  const own=all.flatMap(({tree})=>tree.filter(n=>n.side===1&&n.kind==='passive').map(n=>n.name))
  assert.equal(new Set(own).size,own.length,CLASSES[c].name)
  for(const {tree} of all)assert.deepEqual(tree.filter(n=>n.side===0).map(n=>n.name),all[0].tree.filter(n=>n.side===0).map(n=>n.name))
 }
 assert.equal(new Set(paths.map(p=>p.name)).size,11)
})
test('every row opens in time, every tree asks for a choice and offers more than a hero can take',()=>{
 for(const {tree,name} of paths){
  assert.equal(tree.filter(n=>n.side===0).length,classTalents);assert.equal(tree.filter(n=>n.side===1).length,pathTalents)
  for(const [i,node] of tree.entries()){
   assert.equal(node.id,i)
   assert.equal(node.gate,2*node.y)
   assert(node.words&&!/\[|undefined|NaN/.test(node.words)||node.options?.every(o=>o.words&&!/\[|undefined|NaN/.test(o.words)),node.name)
  }
  for(const side of [0,1]){
   const nodes=tree.filter(n=>n.side===side)
   assert(nodes.reduce((n,o)=>n+o.max,0)>=allowance(levelCap)[side]*1.4,name+' leaves no choice')
   assert(nodes.some(n=>n.kind==='choice'),name+' '+side)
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
 }
})
test('every talent changes the hero who takes it, and tunes only what that path can learn',()=>{
 for(const path of paths){
  const p={c:path.c,spec:path.spec,level:levelCap,learned:[...Array(path.lessons).keys()],talents:path.tree.map(()=>0)}
  const plain=JSON.stringify(muster(p))
  for(const node of path.tree)for(const [i,def] of (node.options||[node]).entries()){
   if(node.kind==='active'){assert(path.spells.some(s=>s.talent===node.id),node.name);continue}
   const m=muster({...p,talents:p.talents.with(node.id,node.options?i+1:node.max)})
   assert.notEqual(JSON.stringify(m),plain,def.name)
   // A class talent may speak of every path, but somebody must hear it.
   const tuned=Object.keys(def.tune||{}),known=tuned.filter(key=>path.spells.some(s=>s.key===key))
   assert(node.side?known.length===tuned.length:!tuned.length||pathsByClass[path.c].some(q=>tuned.some(key=>q.spells.some(s=>s.key===key))),def.name+' tunes a spell nobody learns')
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
test('points need a full row above, a real budget and leave nothing hanging when they return',()=>{
 const {add,send}=fixture({mastered:7}),p=add('Yarrow',1)
 const {tree}=pathFor(p),nodes=side=>tree.filter(n=>n.side===side)
 p.talents=tree.map(()=>0);p.refresh()
 const spend=(node,option)=>send(p,'talent',{id:node.id,option}),back=node=>send(p,'untalent',{id:node.id})
 for(const bad of [-1,tree.length,'1',1.5,null,{},NaN])send(p,'talent',{id:bad})
 for(const n of nodes(0))if(n.y)spend(n)
 assert(!p.talents.some(Boolean))
 const root=nodes(0).find(n=>!n.y&&n.max===2)
 spend(root);spend(root);spend(root);assert.equal(p.talents[root.id],2)
 for(let i=0;i<9;i++)for(const n of nodes(0))spend(n)
 assert.equal(invested(tree,p.talents,0),allowance(7)[0])
 for(let i=0;i<9;i++)for(const n of nodes(1))spend(n)
 assert.equal(invested(tree,p.talents,1),allowance(7)[1])
 assert(sound(tree,p.talents,7))
 // Take everything back, from the leaves up. The roots refuse to go first.
 const held=nodes(0).filter(n=>p.talents[n.id]&&nodes(0).some(m=>p.talents[m.id]&&m.y>n.y)&&!sound(tree,p.talents.with(n.id,p.talents[n.id]-1),7))
 for(const n of held){const rank=p.talents[n.id];back(n);assert.equal(p.talents[n.id],rank,n.name+' carries another')}
 const leaf=nodes(0).findLast(n=>p.talents[n.id])
 p.combat=4;back(leaf);send(p,'respec');assert(p.talents[leaf.id]);p.combat=0
 back(leaf);assert(!p.talents[leaf.id]||leaf.max>1)
 assert.deepEqual(reload(p).talents,p.talents)
 send(p,'respec');assert(!p.talents.some(Boolean))
})
test('a choice costs one point and can be changed without giving it back',()=>{
 const {add,send}=fixture({mastered:18}),p=add('Rook',0),{tree}=pathFor(p)
 const node=tree.find(n=>n.side===0&&n.kind==='choice'),take=option=>send(p,'talent',{id:node.id,option})
 for(let i=0;i<9&&!open(tree,p.talents,node);i++)for(const n of tree)if(n.side===0&&n.y<node.y)send(p,'talent',{id:n.id})
 const [first,second]=node.options.map(o=>o.key)
 if(p.talents[node.id])send(p,'untalent',{id:node.id})
 take(1);assert(p.gifts[first]&&!p.gifts[second])
 const spent=invested(tree,p.talents,0)
 take(2);assert(!p.gifts[first]&&p.gifts[second]);assert.equal(invested(tree,p.talents,0),spent)
 assert.deepEqual(reload(p).talents,p.talents)
 send(p,'untalent',{id:node.id});assert(!p.gifts[second]);assert.equal(invested(tree,p.talents,0),spent-1)
 assert.deepEqual(talented(0,0,second),tree.map(n=>n===node?2:0))
})
test('talents and keys are kept per path, survive a save and switch without clearing recoveries',()=>{
 for(const [c,all] of pathsByClass.entries()){
  const {add,send,realm,tick}=fixture({mastered:18}),p=add('Rook',c),last=all.length-1
  const primary=p.talents.slice(),keys=p.bar.slice(),swap=id=>send(p,'specialize',{id})
  p.combat=4;swap(1);assert.equal(p.spec,0);p.combat=0
  for(const id of ['1',{},null,all.length,-1,.1])swap(id)
  assert.equal(p.spec,0)
  swap(last);assert.equal(p.spec,last);assert(!p.talents.some(Boolean));assert(p.bar.some(Boolean))
  send(p,'talent',{id:0,spec:0});assert(!p.talents[0])
  send(p,'starter');const second=p.talents.slice()
  const back=reload(p)
  assert.equal(back.spec,last);assert.deepEqual(back.builds[0].talents,primary);assert.deepEqual(back.talents,second)
  const spell=p.kit.find(s=>s.cd>8&&s.reflex&&s.aim==='self'&&!s.form&&!s.spend&&s.talent===undefined)
  send(p,'cast',{slot:spell.id,target:p.id})
  const left=p.cd[spell.id];assert(left>0,spell.name)
  p.gcd=0;p.combat=0;swap(0)
  assert.equal(p.spec,0);assert.deepEqual(p.talents,primary);assert.deepEqual(p.bar,keys)
  assert.equal(p.cd[spell.id],left);assert.equal(realm.pulses.length,0)
  send(p,'respec');swap(last);assert.deepEqual(p.talents,second);assert(!p.builds[0].talents.some(Boolean))
  tick(.05)
 }
})
test('invalid or over-budget records are normalized without losing the points that still stand',()=>{
 const {add}=fixture({mastered:18}),p=add('Rook',1)
 const {tree}=pathFor(p),good=p.talents.slice()
 p.level=5;p.spec='1';p.learned=[0,1,99,'4',NaN,-1,12];p.builds={1:{talents:Array(27).fill(9),bar:['s:1',4]},7:{},x:3}
 const fixed=reload(p)
 assert.equal(fixed.spec,0);assert(fixed.learned.every(id=>Number.isInteger(id)&&fixed.kit.length>id))
 assert(sound(tree,fixed.talents,5)&&sound(pathsByClass[1][1].tree,fixed.builds[1].talents,5));assert.deepEqual(Object.keys(fixed.builds),['1'])
 p.level=18;p.spec=0;p.talents=good.with(tree.find(n=>n.side===0&&!n.y&&good[n.id]).id,0)
 assert(sound(tree,reload(p).talents,18))
 for(const junk of [undefined,null,'x',{},[NaN,-1,1.5],Array(400).fill(1)]){p.talents=junk;assert(sound(tree,reload(p).talents,18))}
})
test('the book, the trainer and the realm read the same numbers',()=>{
 for(const path of paths){
  for(const spell of path.spells)assert(!/NaN|undefined|\[|\{/.test(spell.text)&&spell.text.length>10,spell.name+': '+spell.text)
  const {add}=fixture(),p=master(add('Rook',path.c),18,path.spec)
  assert.equal(p.book.length,path.spells.length)
  for(const [i,row] of p.book.entries()){
   const s=p.kit[i],words=row.at(-1)
   assert.equal(words.length,s.order.length,s.name)
   assert(words.every(w=>typeof w==='string'&&!/NaN|undefined/.test(w)),s.name)
   assert(Math.abs(row[0]-s.cd)<.01)
  }
 }
})
