// The art of the game travels in blocks. Models that look alike share a
// block, because a compressor that sees them together needs half the space.
// A block is named by its contents. A game that has a block never downloads
// it again, whatever version it came with. client/src/assets.rs and
// crates/update/src/content.rs read what this writes.
import {createHash} from 'node:crypto'
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {fileURLToPath} from 'node:url'
import zlib from 'node:zlib'

const MiB=1<<20
/** Raw bytes in a block: a cut is allowed from the first, forced at the second. */
export const SIZES=[8*MiB,24*MiB]
export const MAGIC='EC05'

// Pictures and recordings are compressed already.
const finished=id=>/\.(png|jpg|ogg)$/i.test(id)
// Neighbours in this order resemble each other most: the same garment on
// every body, the same wall in every town.
const kin=id=>{
 const parts=id.split('/')
 if(parts[0]!=='mesh')return id
 if(/^\d$/.test(parts[1])&&parts.length===4)return ['mesh','gear',parts[2],parts[3],parts[1]].join('/')
 if(parts[1]==='npc')return ['mesh','npc',parts[3]||'near',parts[2].padStart(4,'0')].join('/')
 return id
}
const family=id=>{
 const k=kin(id).split('/')
 if(finished(id))return /\.(png|jpg)$/i.test(id)?id:'recordings/'+k[1]
 return k[0]==='mesh'?k.slice(0,k[1]==='gear'||k[1]==='npc'?3:2).join('/'):k[0]==='bind'?'bind':id
}

/** Divide [id, bytes] pairs into blocks. The cuts follow from the names, so
 * one new model changes its own block and leaves the others alone. */
export function arrange(entries){
 const families=new Map()
 for(const [id,data] of entries){
  const f=family(id)
  if(!families.has(f))families.set(f,[])
  families.get(f).push({id,data,key:kin(id)})
 }
 // Families too small for a block of their own travel together.
 const lots=[]
 let odds=[]
 for(const [f,list] of [...families].sort(([a],[b])=>a<b?-1:1)){
  list.sort((a,b)=>a.key<b.key?-1:1)
  const size=list.reduce((n,e)=>n+e.data.length,0)
  if(finished(list[0].id)||size>=SIZES[0])lots.push(list)
  else odds.push(...list)
 }
 if(odds.length)lots.push(odds)
 const blocks=[]
 for(const list of lots){
  let block=[],size=0
  for(const e of list){
   if(block.length&&size+e.data.length>SIZES[1]){blocks.push(block);block=[];size=0}
   block.push(e);size+=e.data.length
   const cut=createHash('sha256').update(e.key).digest()[0]<48
   if(size>=SIZES[0]&&cut){blocks.push(block);block=[];size=0}
  }
  if(block.length)blocks.push(block)
 }
 return blocks.map(list=>({plain:finished(list[0].id),list}))
}
export function squeeze(raw,level){
 const c=zlib.constants
 return zlib.zstdCompressSync(raw,{params:{[c.ZSTD_c_compressionLevel]:level,[c.ZSTD_c_windowLog]:25,
  [c.ZSTD_c_enableLongDistanceMatching]:1,[c.ZSTD_c_checksumFlag]:1},pledgedSrcSize:raw.length})
}
/** Compress every block on several threads. Returns the index and the parts. */
export async function pack(entries,{level=19,threads=4}={}){
 const blocks=arrange(entries),parts=Array(blocks.length)
 const index={blocks:[],entries:{}}
 blocks.forEach(({list},b)=>{
  let at=0
  for(const {id,data} of list){index.entries[id]=[b,at,data.length];at+=data.length}
 })
 let next=0
 const order=blocks.map((_,i)=>i).sort((a,b)=>weight(blocks[b])-weight(blocks[a]))
 const join=({list})=>{
  const raw=new Uint8Array(new SharedArrayBuffer(list.reduce((n,e)=>n+e.data.length,0)))
  let at=0
  for(const {data} of list){raw.set(data,at);at+=data.length}
  return raw
 }
 const hand=()=>new Promise((done,fail)=>{
  const w=new Worker(fileURLToPath(import.meta.url),{workerData:{squeeze:level}})
  let b
  const feed=()=>{
   while(next<order.length){
    b=order[next++]
    const raw=join(blocks[b])
    if(blocks[b].plain){parts[b]=Buffer.from(raw);continue}
    return w.postMessage(raw)
   }
   w.postMessage(null);done()
  }
  w.on('message',data=>{parts[b]=Buffer.from(data);feed()})
  w.once('error',fail)
  feed()
 })
 await Promise.all(Array.from({length:Math.max(1,Math.min(threads,order.length))},hand))
 blocks.forEach((block,b)=>index.blocks.push([createHash('sha256').update(parts[b]).digest('hex'),parts[b].length,block.plain?0:weight(block)]))
 return {index,parts}
}
const weight=({list})=>list.reduce((n,e)=>n+e.data.length,0)
/** One file: the name, the index and then every block in order. */
export function bind({index,parts}){
 const text=Buffer.from(JSON.stringify(index)),head=Buffer.alloc(8)
 head.write(MAGIC);head.writeUInt32LE(text.length,4)
 return {index:Buffer.concat([head,text]),parts}
}

if(!isMainThread&&workerData?.squeeze)parentPort.on('message',raw=>{
 if(!raw)return parentPort.close()
 parentPort.postMessage(squeeze(Buffer.from(raw.buffer),workerData.squeeze))
})
