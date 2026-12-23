import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {setTimeout as wait} from 'node:timers/promises'
import {startServer} from '../server/index.mjs'
import {VERSION} from '../shared/classes.mjs'
import {ahead} from '../server/transport/session.mjs'

const origin='http://127.0.0.1:8080'
async function setup(t,cap=4){
 const s=startServer({port:0,host:'127.0.0.1',database:':memory:',origins:origin,cap})
 t.after(()=>s.stop())
 await once(s.server,'listening')
 const port=s.server.address().port
 function open(from=origin,path='/play'){
  const ws=new WebSocket('ws://127.0.0.1:'+port+path,{headers:{Origin:from}})
  const queue=[]
  ws.onmessage=e=>queue.push(JSON.parse(e.data))
  ws.onerror=()=>{}
  const get=async type=>{
   for(let i=0;i<200;i++){
    const index=queue.findIndex(m=>m.t===type)
    if(index>=0)return queue.splice(index,1)[0]
    await wait(10)
   }
   throw Error('Timed out waiting for '+type)
  }
  const send=m=>ws.send(JSON.stringify(m))
  const enter=(more={})=>send({t:'enter',name:'Arrow',create:true,c:3,style:0,v:VERSION,...more})
  const login=(name='PlayerOne',t='register',password='local-test-pass')=>send({t,username:name,password,v:VERSION})
  return {ws,get,send,enter,login}
 }
 return {realm:s.realm,open,stop:s.stop,base:'http://127.0.0.1:'+port}
}
test('versions checked before authentication, no unauthenticated hero entry',async t=>{
 const {open,realm}=await setup(t)
 const old=open()
 const greeting=await old.get('hello'),clock=Date.now()/1000%86400
 assert.equal(greeting.v,VERSION)
 // The sky of the realm keeps Greenwich time.
 const apart=Math.abs(greeting.utc-clock)
 assert(Math.min(apart,86400-apart)<5,`The realm says ${greeting.utc}, Greenwich ${clock}`)
 const closed=once(old.ws,'close')
 old.enter({v:'0.0.0'})
 const error=await old.get('rejected')
 assert.equal(error.required,VERSION)
 assert.match(error.reason,/Update Everchime to/)
 assert.equal((await closed)[0].code,4001)
 // A rolled-back deployment leaves updated games ahead of the realm. They
 // are asked to wait for it, never to update to something older.
 const future=open();await future.get('hello')
 const ended=once(future.ws,'close')
 future.enter({v:'999.0.0'})
 const wait=await future.get('rejected')
 assert.equal(wait.code,'version')
 assert.equal(wait.required,VERSION)
 assert.match(wait.reason,/still updating to Everchime 999\.0\.0\. Try again shortly/)
 assert.equal((await ended)[0].code,4001)
 for(const [v,of,result] of [['1.2.4','1.2.3',true],['1.10.0','1.9.9',true],['1.2.3','1.2.3',false],['1.2.2','1.2.3',false],['9.9','1.2.3',false],['9.9.9<b>','1.2.3',false],[null,'1.2.3',false]])assert.equal(ahead(v,of),result,String(v))
 const a=open();await a.get('hello')
 a.enter()
 assert.match((await a.get('rejected')).reason,/Log in/)
 assert.equal(realm.players.size,0)
})
test('real sockets, protected rosters, reconnect, name ownership and public health',async t=>{
 const {open,base,realm}=await setup(t)
 const a=open();await a.get('hello')
 a.login()
 const roster=await a.get('roster')
 assert(roster.token&&roster.heroes.length===0)
 const appearance={cut:12,beard:1,skin:11,hair:0,iris:2,marks:5,hide:false}
 a.enter({appearance})
 const data=await a.get('entered')
 assert.equal(data.key,undefined)
 const first=await a.get('state')
 assert.deepEqual(first.me.appearance,appearance)
 assert.equal(first.me.name,'Arrow');assert(!JSON.stringify(first).includes(roster.token))
 const stranger=open();await stranger.get('hello')
 stranger.login('PlayerOne','login','wrong-password')
 assert.match((await stranger.get('rejected')).reason,/Incorrect/)
 stranger.login('PlayerTwo');await stranger.get('roster')
 stranger.enter({create:false})
 assert.match((await stranger.get('rejected')).reason,/in use/)
 const b=open();await b.get('hello')
 b.send({t:'resume',v:VERSION,token:roster.token})
 const returned=await b.get('roster')
 assert.notEqual(returned.token,roster.token)
 assert.deepEqual(returned.heroes[0].appearance,appearance)
 assert.equal(returned.heroes[0].name,'Arrow')
 b.enter({create:false})
 assert.match((await b.get('rejected')).reason,/online/)
 const p=[...realm.players.values()][0]
 p.coins=999
 a.ws.close()
 for(let tries=0;realm.players.size&&tries<50;tries++)await wait(10)
 b.enter({create:false})
 const received=await b.get('state')
 assert.deepEqual(received.me.appearance,appearance)
 assert.equal(received.me.coins,999)
 assert.equal((await b.get('delta')).t,'delta')
 assert.deepEqual(await (await fetch(base+'/health')).json(),{version:VERSION,online:1})
 assert.equal((await fetch(base+'/private')).status,404)
})
test('a deployment sends the required client version and disconnects active players',async t=>{
 const {open,stop}=await setup(t)
 const a=open();await a.get('hello')
 a.login();await a.get('roster');a.enter();await a.get('state')
 const closed=once(a.ws,'close')
 stop('9.9.9')
 assert.equal((await a.get('shutdown')).required,'9.9.9')
 assert.equal((await closed)[0].code,4001)
})
test('browser origin and route restrictions', {timeout:5000}, async t=>{
 const {open}=await setup(t)
 for(let [from,path] of [['https://example.invalid','/play'],[origin,'/other']]){
  const {ws}=open(from,path)
  const error=await new Promise(resolve=>ws.addEventListener('error',resolve,{once:true}))
  assert(error)
 }
})
test('realm capacity and application message size limits',async t=>{
 const {open}=await setup(t,1)
 const a=open(),b=open();await a.get('hello');await b.get('hello')
 a.login();b.login('PlayerTwo');await a.get('roster');await b.get('roster')
 a.enter();await a.get('entered')
 b.enter({name:'Healer'});assert.match((await b.get('rejected')).reason,/full/)
 const closed=once(a.ws,'close')
 a.send({t:'chat',text:'a'.repeat(5000)})
 assert.equal((await closed)[0].code,1009)
})

