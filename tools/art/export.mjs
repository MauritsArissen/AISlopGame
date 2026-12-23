// Offline art compiler for the native client. The executable contains cooked
// geometry, world definitions and recordings. No JS engine ships with it.
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {availableParallelism,constants,setPriority} from 'node:os'

if(isMainThread){
 // Leave the desktop responsive while every core but one is modelling.
 try{setPriority(constants.priority.PRIORITY_BELOW_NORMAL)}catch{}
 const memory=new SharedArrayBuffer(4*16384)
 const count=Math.max(1,Math.min(8,availableParallelism()-1))
 const others=Promise.all(Array.from({length:count-1},(_,i)=>new Promise((done,fail)=>{
  const w=new Worker(new URL(import.meta.url),{workerData:{memory,lane:i+2}})
  w.once('message',done);w.once('error',fail)
  w.once('exit',code=>fail(Error('Art thread stopped with code '+code)))
 })))
 // Report a failed thread from the await below, also if it stops early.
 others.catch(()=>{})
 const {compile}=await import('./compile.mjs')
 await compile({lane:1,claims:new Int32Array(memory),others,output:process.argv[2]})
}else{
 const {compile}=await import('./compile.mjs')
 const share=await compile({lane:workerData.lane,claims:new Int32Array(workerData.memory)})
 // Hand the models over instead of copying two gigabytes of them.
 const owned=new Set()
 for(const [,item] of share)if(item.chunk){
  const {buffer,byteOffset,length}=item.chunk
  item.chunk=byteOffset||buffer.byteLength!==length?new Uint8Array(item.chunk):new Uint8Array(buffer)
  owned.add(item.chunk.buffer)
 }
 parentPort.postMessage(share,[...owned])
}
