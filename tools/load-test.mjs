// Localhost only. Creates an ephemeral realm and real WebSocket connections.
import {startServer} from '../server/index.mjs'
import {Snapshots} from '../tests/snapshots.mjs'
import {isFrame} from '../shared/protocol.mjs'
import {VERSION} from '../shared/classes.mjs'
import {setTimeout as wait} from 'node:timers/promises'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {monitorEventLoopDelay} from 'node:perf_hooks'

const count=Number(process.argv[2]||64),seconds=Number(process.argv[3]||12)
const origin='http://127.0.0.1:8080'
const server=startServer({host:'127.0.0.1',port:0,database:':memory:',cap:count,origins:origin})
const histogram=monitorEventLoopDelay({resolution:10})
const sockets=[],players=[],latency=[],errors=[]
let bytes=0,frames=0,paused=true,seq=0,timer
try{
 await once(server.server,'listening')
 const url='ws://127.0.0.1:'+server.server.address().port+'/play'
 for(let i=0;i<count;i++){
  const ws=new WebSocket(url,{headers:{Origin:origin}})
  const s=new Snapshots()
  const send=m=>ws.send(JSON.stringify(m))
  const p={ws,send,frames:0}
  players.push(p);sockets.push(ws)
  ws.onmessage=e=>{
   const m=JSON.parse(e.data)
   if(!paused)bytes+=Buffer.byteLength(e.data)
   if(m.t==='hello')send({t:'register',v:VERSION,username:'Player'+i,password:'ephemeral-'+i})
   else if(m.t==='roster')send({t:'enter',create:true,name:'Player'+i,c:i%4,style:i%2,v:VERSION})
   else if(isFrame(m)){
    const state=s.apply(m)
    if(!paused){p.frames++;frames++}
    p.state=state
   }else if(m.t==='pong')latency.push(performance.now()-m.at)
   else if(m.t==='rejected')errors.push(m.reason)
  }
  ws.onerror=e=>errors.push(e.message)
  ws.onclose=e=>{if(!paused)errors.push('Unexpected departure '+e.code)}
 }
 for(let retry=0;retry<200&&!players.every(p=>p.state?.users.length===count);retry++)await wait(50)
 assert.deepEqual(errors,[]);assert(players.every(p=>p.state?.users.length===count))
 histogram.enable()
 paused=false
 const start=performance.now()
 timer=setInterval(()=>{
  seq++
  players.forEach((p,i)=>{
   const angle=i*2.7+seq*.143
   p.send({t:'move',angle,x:Math.sin(angle),z:Math.cos(angle),seq})
   if((seq+i)%20===0)p.send({t:'ping',at:performance.now()})
   if((seq+i)%128===0)p.send({t:'chat',ch:'local',text:'By the bell'})
  })
 },65)
 await wait(seconds*1000)
 const duration=(performance.now()-start)/1000
 paused=true;clearInterval(timer)
 histogram.disable()
 assert.deepEqual(errors,[])
 assert.equal(server.realm.players.size,count)
 const round=n=>Math.round(n*100)/100
 latency.sort((a,b)=>a-b)
 const lowest=Math.min(...players.map(p=>p.frames))/duration
 const result={version:VERSION,clients:count,durationSeconds:round(duration),frames,minUpdatesPerSecond:round(lowest),
  KiBPerSecondEach:round(bytes/duration/1024/count),serverAndClientsEventLoopP99ms:round(histogram.percentile(99)/1e6),
  pingP95ms:round(latency[Math.floor(latency.length*.95)]),departures:errors.length}
 console.log(JSON.stringify(result,null,2))
 assert(lowest>8)
 assert(players.every(p=>p.state.me.seq>0))
}finally{
 clearInterval(timer);histogram.disable();paused=true
 for(const ws of sockets)ws.close()
 for(let n=0;n<40&&server.realm.players.size;n++)await wait(50)
 server.stop()
 assert.equal(server.realm.players.size,0)
}

