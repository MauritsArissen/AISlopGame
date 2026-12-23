import {readFileSync} from 'node:fs'
import {createServer} from 'node:http'
import {HeroStore} from './storage/heroes.mjs'
import {fileURLToPath} from 'node:url'
import {Realm} from './simulation/realm.mjs'
import {upgrade} from './transport/socket.mjs'
import {sessions} from './transport/session.mjs'
import {startGateway} from './transport/gateway.mjs'
import {VERSION} from '../shared/classes.mjs'

const originList='http://127.0.0.1:8080,http://localhost:8080,https://mmorpg.mauritsa.nl'
export function startServer({port=Number(process.env.PORT||8787),host=process.env.HOST||'127.0.0.1',database=process.env.DATABASE||fileURLToPath(new URL('../data/everchime.sqlite',import.meta.url)),origins=process.env.ORIGINS||originList,cap=Number(process.env.MAX_PLAYERS||64),
 quic=process.env.EVERCHIME_QUIC||'off',fallback=process.env.EVERCHIME_FALLBACK!=='0',gateway,
 // For a private game on your own computer. A public realm ignores it.
 everyone=process.env.EVERCHIME_STAFF==='everyone'}={}){
 const store=new HeroStore(database)
 const realm=new Realm()
 let stopping=false,last=performance.now(),acc=0,ticks=0
 const peers=sessions(realm,store,cap,()=>stopping,everyone&&quic!=='required')
 const gate=quic==='off'?null:startGateway({mode:quic,path:gateway,onPeer:peers.connect,onFailure(err){
  console.error('Game transport unavailable.',err.message)
  stop()
  process.exitCode=1
 }})
 const allowed=new Set(origins.split(',').map(x=>x.trim()))
 const server=createServer((req,res)=>{
  res.setHeader('content-type','application/json')
  res.setHeader('cache-control','no-store')
  if(req.url!=='/health'){res.writeHead(404);res.end('{}');return}
  if(gate&&!gate.info){res.writeHead(503);res.end('{}');return}
  res.end(JSON.stringify({version:VERSION,online:realm.players.size,...(gate?{quic:gate.info.port,fallback}:{} )}))
 })
 server.on('upgrade',(req,socket,head)=>{
  if(!fallback||req.url!=='/play'||(req.headers.origin!==undefined&&!allowed.has(req.headers.origin))){socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');return}
  const ws=upgrade(req,socket,head)
  if(!ws)return
  const local=['127.0.0.1','::1','::ffff:127.0.0.1'].includes(socket.remoteAddress)
  const address=local&&process.env.TRUST_NGINX==='1'?req.headers['x-real-ip']||socket.remoteAddress:socket.remoteAddress
  peers.connect(ws,address)
 })
 function flush(){store.flush(realm.players)}
 const timer=setInterval(()=>{
  const now=performance.now()
  acc+=Math.min(.25,(now-last)/1000);last=now
  while(acc>=.05){
   acc-=.05;ticks++
   if(realm.players.size){realm.tick(.05);if(gate)peers.motion(ticks);if(ticks%2===0)realm.broadcast()}
   if(ticks%100===0)flush()
   if(ticks%300===0)store.accounts.prune()
   if(ticks%300===0)peers.check()
  }
 },10)
 const listening=new Promise((yes,no)=>{
  server.once('error',no)
  server.listen(port,host,()=>yes(server.address().port))
 })
 const ready=Promise.all([listening,gate?.ready]).then(([actual,udp])=>{
  console.log('Everchime '+VERSION+' realm listening on '+host+':'+actual)
  if(udp)console.log('QUIC on UDP '+udp.port)
  return {port:actual,udp}
 })
 ready.catch(err=>{if(!stopping){console.error('Realm could not start.',err.message);stop();process.exitCode=1}})
 function stop(next){
  if(stopping)return
  stopping=true;clearInterval(timer);flush()
  if(process.env.NEXT_VERSION_FILE){
   try{next=readFileSync(process.env.NEXT_VERSION_FILE,'utf8').trim()}catch{}
  }
  const required=typeof next==='string'&&/^\d+\.\d+\.\d+$/.test(next)&&next!==VERSION?next:null
  peers.close(required)
  gate?.close()
  server.close();store.close()
 }
 return {realm,server,stop,ready}
}
if(import.meta.main){
 // A direct developer launch uses loopback QUIC. The service explicitly
 // selects required mode and supplies the public TLS credentials.
 let s=startServer({quic:process.env.EVERCHIME_QUIC||'local'})
 if(process.connected){
  process.once('disconnect',s.stop)
  s.ready.then(({port,udp})=>{
   if(process.connected)process.send({type:'ready',port,udp},err=>{if(err)s.stop()})
  },()=>{})
 }
 for(let event of ['SIGINT','SIGTERM','SIGHUP','SIGBREAK'])process.on(event,s.stop)
}
