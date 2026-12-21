// Deterministic loopback-only impairment fixture. The harness relays opaque
// QUIC packets. No game code or TLS parameters change in this test.
import {createSocket} from 'node:dgram'
import {once} from 'node:events'
const loopback='127.0.0.1'

export async function impaired(realm){
 const front=createSocket('udp4')
 const paths=new Map(),timers=new Set()
 let sent=0,lost=0,reordered=0,stopped=false
 function forward(socket,data,port){
  const n=++sent
  if(n>48&&n%23===0){lost++;return}
  // About 90ms RTT, plus varying queue time and occasional longer stalls.
  const stall=n>48&&n%17===0
  if(stall)reordered++
  const delay=36+(n*31%19)+(stall?75:0)
  const timer=setTimeout(()=>{
   timers.delete(timer)
   if(!stopped)socket.send(data,port,loopback)
  },delay)
  timers.add(timer)
 }
 front.on('message',(data,addr)=>{
  if(stopped||addr.address!==loopback)return
  let back=paths.get(addr.port)
  if(!back){
   if(paths.size>=8)return
   back=createSocket('udp4')
   back.on('message',(reply,from)=>{
    if(from.address===loopback&&from.port===realm)forward(front,reply,addr.port)
   })
   back.bind(0,loopback)
   paths.set(addr.port,back)
  }
  forward(back,data,realm)
 })
 front.bind(0,loopback)
 await once(front,'listening')
 return {
  port:front.address().port,
  close(){
   stopped=true
   for(const timer of timers)clearTimeout(timer)
   for(const socket of paths.values())socket.close()
   front.close()
   console.log('Loopback QUIC • 90ms nominal RTT •',sent,'packets,',lost,'dropped,',reordered,'extra delayed.')
  }
 }
}
