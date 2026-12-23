import {byTree} from './fixture.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from './fixture.mjs'
import {bosses,dist} from '../shared/world.mjs'
import {windup,exposed,resolveAttack} from '../server/simulation/encounters.mjs'

test('all named bosses alternate between distinct attacks and their family skill',()=>{
 const seen=new Set()
 for(const type of bosses){
  const {realm,mob,add,place}=fixture(),a=mob(type,0,-36),p=add()
  place(p,{x:0,z:-30})
  a.threat.set(p.id,1)
  const c=windup(realm,a,p)
  assert.equal(c.duration,c.left)
  assert(c.duration>=1.8&&c.duration<=2.4&&c.radius>1.8)
  assert(!seen.has(c.title))
  assert(exposed(c,p),type)
  seen.add(c.title)
  const family=windup(realm,a,p)
  assert.notEqual(family.title,c.title)
  assert.equal(windup(realm,a,p).title,c.title)
 }
})
test('sidestepping works even when the enemy stays locked on. A leap clears low blows only',()=>{
 for(const type of ['hermit','couture']){
  const {mob,add,place,send,tick}=fixture(),a=mob(type,0,-36)
  const p=add(),peer=add('Sorin')
  place(p,{x:0,z:-30});place(peer,p);a.next=0;a.threat.set(p.id,2)
  tick(.05)
  const c=a.cast,axis=c.axis.slice()
  assert(exposed(c,p));assert(!exposed(c,{x:0,z:-37}))
  const hp=p.hp
  place(p,{x:c.radius+.5,z:-30})
  tick(c.left-.36)
  assert.deepEqual(c.axis,axis)
  assert(!exposed(c,p))
  send(peer,'move',{x:0,z:0,seq:1,jump:true,angle:0})
  tick(.45)
  assert(!a.cast&&peer.lift>.76)
  assert.equal(p.hp,hp)
  assert.equal(peer.hp<hp,type==='couture')
  assert.equal(Boolean(peer.buffs.silence),type==='couture')
 }
})
test('the inside of a ring is safe. Stepping clear or interrupting it cancels damage',()=>{
 const {mob,add,place,realm,send,tick}=fixture({mastered:true}),a=mob('king',0,-36),p=add('Hollis',1)
 p.level=10;p.refresh();p.hp=p.maxHp
 place(p,{x:0,z:-31})
 const c=windup(realm,a,p)
 assert(c.inner>2)
 assert(exposed(c,p))
 place(p,{x:0,z:-35})
 assert(!exposed(c,p))
 const hp=p.hp
 resolveAttack(realm,a,c)
 assert.equal(p.hp,hp)
 place(p,{x:0,z:-22})
 assert(!exposed(c,p))
 assert(!windup(realm,a,p).inner)
 assert(!windup(realm,a,p).inner)
 place(p,{x:0,z:-31})
 a.threat.set(p.id,1);a.next=0
 tick(.05);assert(a.cast.inner)
 send(p,'cast',{slot:p.kit.find(s=>s.key==='needle').id,target:a.id})
 assert(!a.cast)
 a.cd=5;tick(2.15)
 assert.equal(p.hp,hp)
})
test('a volley snapshots its marks, deals one hit in overlapping zones and respects cover',()=>{
 const {mob,add,place,realm,messages}=fixture(),a=mob('reeve',0,-36)
 const p=add(),q=add('Sorin'),b=add('Mira')
 place(p,{x:0,z:-30});place(q,p);place(b,{x:4,z:-30})
 for(const player of [p,q,b])a.threat.set(player.id,1)
 const c=windup(realm,a,p)
 assert.deepEqual(c.extra,[[0,-30],[4,-30]])
 place(q,{x:0,z:-26})
 resolveAttack(realm,a,c)
 assert.equal(messages(p).filter(v=>v.type==='hurt'&&v.b===p.id).length,1)
 assert(q.hp===q.maxHp&&p.hp<p.maxHp&&b.hp<b.maxHp)
 assert(!exposed({...byTree(-1),radius:5},byTree(2)))
 assert(!exposed({...byTree(-1),radius:2,axis:[7,0]},byTree(2)))
 assert(dist(q,p)>c.radius)
})
