import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {VERSION} from '../shared/classes.mjs'
import {height,solid} from '../shared/world.mjs'
import {vault} from '../shared/world/tollgrave.mjs'
import {towns} from '../shared/world/atlas.mjs'
import {items} from '../shared/content.mjs'
import {HeroStore} from '../server/storage/heroes.mjs'
import {forever} from '../server/storage/staff.mjs'
import {Realm} from '../server/simulation/realm.mjs'
import {places,briefing} from '../server/simulation/moderation.mjs'
import {hurt} from '../server/simulation/impact.mjs'
import {sessions} from '../server/transport/session.mjs'

const password='a long password'
async function world(){
 const store=new HeroStore(':memory:'),realm=new Realm()
 const peers=sessions(realm,store,64,()=>false)
 async function enter(account,hero,{create=true,t='register'}={}){
  const seen=[]
  const ws={send:m=>seen.push(m),close(code){ws.closed=code;ws.end()},ping(){},last:Date.now()}
  peers.connect(ws,'10.0.0.1')
  const wait=async kind=>{
   for(let i=0;i<400;i++){
    const m=seen.find(m=>kind.includes(m.t))
    if(m)return m
    await new Promise(r=>setTimeout(r,5))
   }
   throw Error('No '+kind)
  }
  ws.message({t,v:VERSION,username:account,password})
  const roster=await wait(['roster','rejected'])
  if(roster.t==='rejected')return {ws,seen,roster}
  ws.message({t:'enter',v:VERSION,name:hero,c:0,style:0,create})
  const entered=await wait(['entered','rejected'])
  return {ws,seen,roster,entered,p:ws.player,say:(text,more={})=>{
   seen.length=0
   ws.message({t:'staff',text,...more})
   return seen.filter(m=>m.t==='notice').map(m=>(m.kind==='error'?'! ':'')+m.text).join('\n')
  }}
 }
 await enter('Warden','Marshal').then(a=>a.ws.close())
 store.staff.appoint('warden')
 const gm=await enter('Warden','Marshal',{create:false,t:'login'})
 const guest=await enter('Visitor','Liora')
 return {store,realm,gm,guest,enter}
}

test('only an appointed account learns and uses the commands',async()=>{
 const {gm,guest,store,realm}=await world()
 assert.deepEqual(gm.entered.staff,briefing)
 assert.equal(guest.entered.staff,undefined)
 assert.match(guest.say('/money Liora 5000'),/^! Only game masters/)
 assert.equal(guest.p.coins,24)
 assert.match(gm.say('/money Liora 5000'),/5000 copper/)
 assert.equal(guest.p.coins,5000)
 // The role is checked for each command, not once at the door.
 store.staff.dismiss('Warden')
 assert.match(gm.say('/money Liora 1'),/^! Only game masters/)
 assert.equal(guest.p.coins,5000)
 assert.equal(realm.players.size,2)
 store.close()
})
test('every place on the list has room to arrive',()=>{
 assert.ok(places.size>200)
 assert.ok(places.has('saltkeep')&&places.has('thepyramid')&&places.has('keeperorrin'))
 for(const {name} of briefing.commands)assert.match(name,/^[a-z]+$/)
})
test('teleporting to places, heroes and coordinates',async()=>{
 const {gm,guest,store}=await world()
 for(const line of ['/tp Salt Keep','/tp saltkeep','/tp saltk']){
  gm.p.x=0;gm.p.z=13
  const warp=gm.p.warp
  assert.match(gm.say(line),/Travelled to Salt Keep/)
  assert.ok(Math.hypot(gm.p.x-towns.crown.x,gm.p.z-towns.crown.z)<40)
  assert.equal(gm.p.warp,warp+1)
  assert.ok(!solid(gm.p.x,gm.p.z)&&height(gm.p.x,gm.p.z)>0)
 }
 gm.say('/bring liora')
 assert.deepEqual([guest.p.x,guest.p.z],[gm.p.x,gm.p.z])
 gm.say('/send Liora Bellhaven')
 assert.ok(Math.hypot(guest.p.x,guest.p.z)<40)
 gm.say('/tp Liora')
 assert.deepEqual([gm.p.x,gm.p.z],[guest.p.x,guest.p.z])
 assert.match(gm.say('/tp 60 20'),/Travelled to 60 20/)
 assert.match(gm.say('/tp 90000 0'),/^! That spot lies outside/)
 assert.match(gm.say('/tp '+Math.round(vault.x)+' '+Math.round(vault.z)),/^! Walk through the lych gate/)
 assert.match(gm.say('/tp Nowhere at all'),/^! No place/)
 assert.match(gm.say('/tp the'),/^! More than one place/)
 for(const {name} of places.values()){
  const answer=gm.say('/tp '+name)
  assert.ok(!answer.startsWith('!'),name+': '+answer)
 }
 store.close()
})
test('items, money, level, health and bags',async()=>{
 const {gm,guest,store}=await world(),{p}=guest
 gm.say('/give Liora '+items.lance.name)
 assert.equal(p.inventory.lance,1)
 gm.say('/give liora potion 5')
 assert.equal(p.inventory.potion,8)
 gm.say('/take liora potion 7')
 assert.equal(p.inventory.potion,1)
 assert.match(gm.say('/take liora potion 7'),/^! /)
 assert.match(gm.say('/give liora potion 0'),/^! /)
 assert.match(gm.say('/give liora constructor'),/^! No item/)
 gm.say('/money Liora 100');gm.say('/money Liora +50');gm.say('/money Liora -500')
 assert.equal(p.coins,0)
 assert.match(gm.say('/money Liora 1e9'),/^! /)
 gm.say('/level Liora 12')
 assert.equal(p.level,12);assert.equal(p.hp,p.maxHp)
 p.talents[0]=1
 gm.say('/level Liora 1')
 assert.equal(p.level,1);assert.ok(p.talents.every(n=>n===0))
 for(const n of ['0','99','2.5','x'])assert.match(gm.say('/level Liora '+n),/^! /)
 p.hp=0;p.dead=4
 gm.say('/heal Liora')
 assert.equal(p.hp,p.maxHp);assert.equal(p.dead,0)
 gm.say('/bag Liora')
 const sheet=gm.seen.find(m=>m.t==='dossier')
 assert.equal(sheet.online,true);assert.deepEqual(sheet.inventory,p.inventory);assert.equal(sheet.account,'Visitor')
 guest.ws.close()
 gm.say('/bag liora')
 const saved=gm.seen.find(m=>m.t==='dossier')
 assert.equal(saved.online,false);assert.equal(saved.name,'Liora');assert.ok(Object.keys(saved.inventory).every(id=>items[id]))
 store.close()
})
test('protection, speed and slaying',async()=>{
 const {gm,realm,store}=await world(),{p}=gm
 const wolf=realm.mobs.find(a=>a.hp)
 gm.say('/god');hurt(realm,wolf,p,99)
 assert.equal(p.hp,p.maxHp)
 gm.say('/god');hurt(realm,wolf,p,1)
 assert.ok(p.hp<p.maxHp)
 gm.say('/speed 3');realm.tick(.05)
 assert.equal(p.pace,3)
 assert.match(gm.say('/speed 50'),/^! /)
 assert.match(gm.say('/slay'),/^! /)
 gm.say('/slay',{target:wolf.id})
 assert.equal(wolf.hp,0)
 store.close()
})
test('a mute covers every channel and ends by itself',async()=>{
 const {gm,guest,realm,store}=await world(),{p}=guest
 const talk=()=>{p.chatCd=0;gm.seen.length=0;guest.ws.message({t:'chat',ch:'world',text:'Hello'});return gm.seen.filter(m=>m.t==='chat').length}
 assert.equal(talk(),1)
 assert.match(gm.say('/mute Liora 30m spamming'),/muted until/)
 assert.equal(talk(),0)
 p.muted=Date.now()-1
 assert.equal(talk(),1)
 gm.say('/mute Liora forever');gm.say('/unmute Liora')
 assert.equal(talk(),1)
 assert.match(gm.say('/mute Liora'),/^! How long/)
 // Another hero of the same account is just as quiet.
 gm.say('/mute Liora 2h')
 assert.ok(store.staff.sanction('visitor','mute').until>Date.now()+7e6)
 gm.p.chatCd=0;guest.seen.length=0
 realm.command(gm.p,{t:'chat',ch:'world',text:'Hi'})
 assert.equal(guest.seen.find(m=>m.t==='chat').master,true)
 store.close()
})
test('kicks and bans close the door, and the log remembers',async()=>{
 const {gm,guest,realm,store,enter}=await world()
 gm.say('/kick Liora take a break')
 assert.equal(guest.ws.closed,4003);assert.equal(realm.players.size,1)
 assert.match(guest.seen.find(m=>m.t==='removed').reason,/take a break/)
 const again=await enter('Visitor','Liora',{create:false,t:'login'})
 assert.match(gm.say('/ban Liora 7d cheating'),/banned until/)
 assert.equal(again.ws.closed,4003)
 const {token}=again.roster
 assert.match((await enter('Visitor','Liora',{create:false,t:'login'})).roster.reason,/banned until .*cheating/)
 assert.match((await store.accounts.authenticate({t:'resume',token},'10.0.0.1')).error,/session ended/)
 gm.say('/unban liora')
 const back=await enter('Visitor','Liora',{create:false,t:'login'})
 assert.equal(back.entered.t,'entered')
 assert.match(gm.say('/ban Marshal forever'),/^! That is your own/)
 store.staff.appoint('Visitor')
 assert.match(gm.say('/kick Liora'),/^! That is another game master/)
 store.staff.dismiss('Visitor')
 gm.say('/ban Liora forever')
 assert.equal(store.staff.sanction('Visitor','ban').until,forever)
 const log=store.staff.log()
 assert.equal(log[0].text,'/ban Liora forever');assert.equal(log[0].username,'Warden')
 assert.ok(!log.some(l=>l.text.includes('Marshal')),'A refused command is not logged as done')
 store.close()
})
test('the owner appoints game masters from the command line',()=>{
 const dir=mkdtempSync(join(tmpdir(),'everchime-staff-')),file=join(dir,'realm.sqlite')
 const run=(...args)=>spawnSync(process.execPath,['server/staff.mjs',...args],{env:{...process.env,DATABASE:file},encoding:'utf8'})
 try{
  assert.equal(run('list').status,1)
  const store=new HeroStore(file)
  store.accounts.add.run('Nora',Buffer.alloc(16),Buffer.alloc(32),1)
  // The realm keeps its database open while this happens.
  assert.equal(run('add','Nobody').status,1)
  assert.match(run('add','nora').stdout,/game master/)
  assert.ok(store.staff.has('Nora'))
  assert.match(run('list').stdout,/Nora/)
  run('remove','NORA')
  assert.ok(!store.staff.has('Nora'))
  store.close()
 }finally{rmSync(dir,{recursive:true,force:true})}
})
