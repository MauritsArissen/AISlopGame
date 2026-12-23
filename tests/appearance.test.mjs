import test from 'node:test'
import assert from 'node:assert/strict'
import {appearance,styles,readAppearance} from '../shared/appearance.mjs'
import {wardrobe} from '../tools/art/models/head.mjs'
import {fixture} from './fixture.mjs'
import {HeroStore} from '../server/storage/heroes.mjs'
import {newCharacter,attach,serialize} from '../server/simulation/character.mjs'
import {Replicator} from '../server/transport/replication.mjs'
import {actorFields} from '../shared/protocol.mjs'
import {npcs} from '../shared/world.mjs'
import {figure} from '../tools/art/models/people/body.mjs'
import {outfit} from '../tools/art/models/people/identity.mjs'
import {outfits,inspect} from '../tools/art/check-fit.mjs'

const custom={cut:12,beard:1,skin:11,hair:0,iris:2,marks:5,hide:false}
test('character creation and old saves resolve to safe, persistent, independent appearance choices',t=>{
 const db=new HeroStore(':memory:')
 t.after(()=>db.close())
 for(let i=0;i<8;i++){
  const p=newCharacter('Innkeeper',i%4,i>>2)
  assert.deepEqual(readAppearance(p.appearance),appearance(p.c,p.style))
  delete p.appearance
  const q=attach(p,'u',()=>{})
  assert.deepEqual(q.appearance,styles.presets[i])
  assert.notEqual(q.appearance,styles.presets[i])
 }
 const m={create:true,name:'Juniper',c:2,style:1}
 for(let key of Object.keys(custom)){
  for(let value of [undefined,[],{},-1,.37,'1',98,null]){
   const bad={...custom,[key]:value}
   assert(db.enter({...m,appearance:bad}).error,key)
  }
 }
 const {saved,token}=db.enter({...m,appearance:{...custom,coins:900,other:'forbidden'}})
 assert.deepEqual(saved.appearance,custom)
 const p=attach(saved,'p1',()=>{})
 assert.deepEqual(JSON.parse(serialize(p)).appearance,custom)
 p.appearance.marks=4
 db.persist(p)
 const restored=db.enter({...m,key:token,create:false,appearance:{...custom,beard:8}})
 assert.deepEqual(restored.saved.appearance,p.appearance)
 assert.equal(restored.saved.coins,24)
})
test('all inn mirrors validate range, price, unchanged requests and combat before payment',()=>{
 const inns=npcs.filter(n=>n.mirror)
 assert.equal(inns.length,21)
 for(let {id:npc} of inns){
  const {add,place,send}=fixture(),p=add()
  const request=()=>send(p,'mirror',{npc,appearance:custom})
  request()
  place(p,npc)
  p.combat=.1;request();p.combat=0
  p.mounted=true;request();p.mounted=false
  p.gather={};request();p.gather=null
  send(p,'mirror',{npc,appearance:{...custom,hair:'frog'}})
  send(p,'mirror',{npc,appearance:{...p.appearance,hide:true}})
  assert.equal(p.coins,24)
  p.coins=styles.fee-1;request()
  assert.equal(p.coins,styles.fee-1)
  assert.deepEqual(p.appearance,appearance(0,0))
  p.coins=60
  request();request()
  assert.equal(p.coins,60-styles.fee,npc)
  assert.deepEqual(p.appearance,custom)
  assert.notEqual(p.appearance,custom)
 }
})
test('helmet visibility changes cosmetic state for the owner and observers without touching stats',()=>{
 const {add,place,send,realm,messages}=fixture(),p=add(),q=add('Myra')
 const rep=new Replicator()
 const packet=()=>{realm.broadcast();return rep.encode(messages(q).at(-1))}
 p.gear.head='visor';p.refresh()
 const before=p.armor
 place(p,'min')
 packet()
 send(p,'mirror',{npc:'min',appearance:custom})
 const mask=1<<actorFields.indexOf('appearance')
 assert.deepEqual(packet().users,[[p.id,mask,custom]])
 send(p,'helm',{hide:'true'})
 assert.equal(p.appearance.hide,false)
 send(p,'helm',{hide:true})
 assert.deepEqual(packet().users,[[p.id,mask,{...custom,hide:true}]])
 assert.equal(p.armor,before)
 assert.equal(p.gear.head,'visor')
 assert.equal(p.coins,24-styles.fee)
})
test('every style has a rigged, finite mesh in all applicable fits',()=>{
 const seen=new Set()
 wardrobe((name,make)=>{
  const m=make()
  assert(!seen.has(name));seen.add(name)
  assert(m.v.every(Number.isFinite)&&m.idx.length>0&&m.idx.length%3===0,name)
  for(let i=0;i<m.v.length;i+=14){
   assert([2,19].includes(m.v[i+12]),name)
   assert(m.v[i+8]>=0&&m.v[i+8]<3,name)
  }
 })
 for(let i=0;i<8;i++){
  for(let b=1;b<styles.beards.length;b++)assert(seen.has('beard/'+i+'/'+b))
  for(let j=1;j<styles.marks.length;j++)assert(seen.has('marks/'+i+'/'+j))
 }
 for(let i=0;i<styles.cuts.length;i++)for(let f of [0,1])for(let hat of [0,1]){
  assert.equal(seen.has('cut/'+f+'/'+hat+'/'+i),i!==styles.shaved)
 }
})

test('bodies taper to a waist and every outfit follows the body beneath it',()=>{
 const reach=(a,low,high,names)=>{
  const {v,faces}=figure(a),ids=new Set(faces.filter(f=>names.test(f.group)).flatMap(f=>f.vertices))
  return Math.max(...[...ids].map(i=>v[i].pos).filter(p=>p[1]>low&&p[1]<high).map(p=>Math.abs(p[0])))/a.width
 }
 for(let form=0;form<8;form++){
  const a=outfit({c:form%4,style:form>>2})
  const waist=reach(a,.13,.2,/^chest/),ribs=reach(a,.24,.29,/^chest/),hips=reach(a,-.06,.01,/^chest|^pants:seat/),thighs=reach(a,-.3,-.2,/^pants/)
  assert(waist>.19&&waist<.24,form+' waist '+waist)
  assert(ribs>waist*(a.fine?1.02:1.08)&&hips>waist*1.05&&thighs>waist*1.15,form+' has no taper')
 }
 // The same garment sits as close on a slight woman as on a broad smith.
 const jobs=outfits().filter(j=>/^(mail0|rosen1|silken3|cinder5|linen4|npc10 |npc18 |king$)/.test(j.name))
 assert.equal(jobs.length,8)
 for(const job of jobs){
  const groups=Object.values(inspect(job).rest),sum=k=>groups.reduce((n,g)=>n+g[k],0)
  assert(sum('poke')<sum('cover')*.035,job.name+' shows skin through its clothes: '+sum('poke')+' of '+sum('cover'))
 }
})
