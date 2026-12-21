// The Rust child owns the UDP socket and TLS credentials. Our only connection
// to it is a pair of process pipes. No client supplies a session ID or IP.
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {isIP} from 'node:net'
import {isUtf8} from 'node:buffer'
import {existsSync} from 'node:fs'
import {readMotion,writeMotion} from './motion.mjs'
import {VERSION} from '../../shared/classes.mjs'

const READY=0, OPEN=1, MESSAGE=2, MOTION=3, CLOSE=4
const HEADER=9, MAX=4096, WINDOW=2*1024*1024
export function gatewayPath(){
 const name='everchime-gate'+(process.platform==='win32'?'.exe':'')
 const resolve=folder=>fileURLToPath(new URL('../../'+folder+'/'+name,import.meta.url))
 const linux=resolve('bin')+'-'+process.arch
 if(process.platform==='linux'&&existsSync(linux))return linux
 return process.env.EVERCHIME_GATE||['bin','target/release','target/debug'].map(resolve).find(existsSync)
}

export function startGateway({mode,onPeer,onFailure,path=gatewayPath()}){
 if(!['local','required'].includes(mode))throw Error('Use off, local or required for EVERCHIME_QUIC')
 if(!path)throw Error('QUIC gateway missing. Build everchime-gate or install the complete release.')
 const local=mode==='local'
 const child=spawn(path,local?['--local']:[],{stdio:['pipe','pipe','inherit'],windowsHide:true,
  env:{...Object.fromEntries(['SystemRoot','PATH','WINDIR','TEMP','TMP','CREDENTIALS_DIRECTORY','EVERCHIME_QUIC_BIND']
    .filter(k=>process.env[k]).map(k=>[k,process.env[k]]))}})
 const sessions=new Map()
 let info=null,buffer=Buffer.alloc(0),closing=false,failed=false,accept,reject
 const ready=new Promise((yes,no)=>{accept=yes;reject=no})
 const timer=setTimeout(()=>fail(Error('Timed out launching QUIC')),10000).unref()
 function fail(err){
  if(closing||failed)return
  failed=true
  clearTimeout(timer)
  reject(err)
  onFailure(err)
  child.kill()
 }
 function send(id,kind,buf){
  if(closing||failed||child.stdin.destroyed)return
  if(child.stdin.writableLength>WINDOW*2){
   if(kind===MOTION)return
   return fail(Error('The game gateway stopped receiving traffic'))
  }
  const header=Buffer.allocUnsafe(HEADER)
  header.writeUInt32BE(buf.length+5)
  header[4]=kind;header.writeUInt32BE(id,5)
  child.stdin.write(Buffer.concat([header,buf]))
 }
 function opened(id,addr){
  if(!info||!id||!isIP(addr)||sessions.has(id))throw Error('Invalid gateway connection')
  let closed=false
  const enqueue=(kind,data)=>{
   if(!closed)send(id,kind,data)
  }
  const peer={
   transport:'quic',last:Date.now(),
   // QUIC itself handles idle keepalive and path validation.
   ping(){},
   send(m){enqueue(MESSAGE,Buffer.from(JSON.stringify(m)))},
   motion(m){enqueue(MOTION,writeMotion(m))},
   close(code=1000){
    if(closed)return
    closed=true
    const reason=Buffer.alloc(2);reason.writeUInt16BE(code)
    send(id,CLOSE,reason)
    sessions.delete(id);peer.end?.()
   },
   disconnected(){if(!closed){closed=true;sessions.delete(id);peer.end?.()}}
  }
  sessions.set(id,peer)
  onPeer(peer,addr)
 }
 function route(type,id,body){
  if(type===READY){
   const data=JSON.parse(body)
   if(info||id!==0||data.version!==VERSION||!Number.isInteger(data.port)||data.port<1||data.port>65535||
     (local?!/^[0-9a-f]{256,4096}$/.test(data.pin):data.pin!==''))throw Error('Incompatible game gateway')
   clearTimeout(timer)
   info={port:data.port,pin:data.pin,pid:child.pid}
   return accept(info)
  }
  if(type===OPEN)return opened(id,body.toString())
  const peer=sessions.get(id)
  if(!peer)return
  if(type===CLOSE)return peer.disconnected()
  let m
  if(type===MOTION)m=readMotion(body)
  else{
   if(type!==MESSAGE||!isUtf8(body))return peer.close(1007)
   try{m=JSON.parse(body.toString())}catch{return peer.close(1007)}
  }
  if(!m||typeof m.t!=='string')return peer.close(1008)
  peer.last=Date.now()
  peer.message?.(m)
 }
 child.stdout.on('data',data=>{
  if(closing||failed)return
  buffer=buffer.length?Buffer.concat([buffer,data]):data
  try{
   while(buffer.length>=HEADER){
    const length=buffer.readUInt32BE(0)
    if(length<5||length>MAX+5)throw Error('Invalid game gateway packet')
    if(buffer.length<length+4)return
    const frame=buffer.subarray(0,length+4)
    buffer=buffer.subarray(length+4)
    route(frame[4],frame.readUInt32BE(5),frame.subarray(HEADER))
   }
  }catch(err){fail(err)}
 })
 child.on('error',fail);child.stdin.on('error',fail);child.stdout.on('error',fail)
 child.once('close',code=>{
  for(const peer of sessions.values())peer.disconnected()
  if(!closing)fail(Error('QUIC gateway exited ('+code+')'))
 })
 return {ready,get info(){return info},close(){
  if(closing)return
  closing=true;clearTimeout(timer)
  if(!info)reject(Error('Gateway stopped before startup'))
  child.stdin.end()
  const watchdog=setTimeout(()=>{if(child.exitCode===null)child.kill()},2400).unref()
  child.once('close',()=>clearTimeout(watchdog))
 }}
}
