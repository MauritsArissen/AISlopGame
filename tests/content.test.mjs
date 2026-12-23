import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {createHash,randomBytes} from 'node:crypto'
import {inflateRawSync,crc32,zstdDecompressSync} from 'node:zlib'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pack,bind,MAGIC} from '../tools/art/blocks.mjs'
import {zip,lead} from '../tools/package/zip.mjs'
import {serve} from '../tools/package/serve.mjs'

const sha=data=>createHash('sha256').update(data).digest('hex')
// Models of a kind resemble each other, as the real ones do.
function world(change=''){
 const entries=[]
 for(const kind of ['npc','terrain','ring','works'])for(let i=0;i<60;i++){
  const id='mesh/'+kind+'/'+i,data=Buffer.alloc(150000)
  for(let n=0;n<data.length;n+=4)data.writeUInt32LE(Math.imul(n^kind.length*7919,2654435761)>>>12,n)
  data.write(id+(id===change?' again':''),100)
  entries.push([id,data])
 }
 entries.push(['rules',Buffer.from('{"a":1}')],['spells.png',Buffer.concat([Buffer.from('\x89PNG','latin1'),randomBytes(4000)])])
 return entries
}
function read(data){
 assert.equal(data.toString('latin1',0,4),MAGIC)
 const length=data.readUInt32LE(4),{blocks,entries}=JSON.parse(data.subarray(8,8+length))
 let at=8+length
 const open=blocks.map(([digest,size,raw])=>{
  const part=data.subarray(at,at+=size)
  assert.equal(sha(part),digest)
  if(!raw)return part
  const full=zstdDecompressSync(part)
  assert.equal(full.length,raw)
  return full
 })
 assert.equal(at,data.length)
 return {blocks,get:id=>{const [b,start,len]=entries[id];return open[b].subarray(start,start+len)},entries}
}
const build=async entries=>{
 const {index,parts}=bind(await pack(entries,{level:3,threads:2}))
 return Buffer.concat([index,...parts])
}
test('every asset comes back whole and one change keeps the other blocks',async()=>{
 const first=world(),data=await build(first),a=read(data)
 assert.equal(Object.keys(a.entries).length,first.length)
 for(const [id,raw] of first)assert(a.get(id).equals(raw),id)
 // The same art gives the same blocks, in whatever order it was made.
 assert(data.equals(await build([...first].reverse())))
 const next=world('mesh/ring/31'),pictures=new Map(first)
 for(const e of next)if(e[0].endsWith('.png'))e[1]=pictures.get(e[0])
 const b=read(await build(next)),had=new Set(a.blocks.map(x=>x[0]))
 assert.equal(b.blocks.filter(x=>!had.has(x[0])).length,1)
 assert(b.get('mesh/ring/31').includes('again'))
})
test('the art leads the ZIP and parts of it can be fetched alone',async t=>{
 const folder=mkdtempSync(join(tmpdir(),'everchime-zip-'))
 t.after(()=>rmSync(folder,{recursive:true}))
 const contents={'9.8.7/client/Everchime.data':randomBytes(70000),'9.8.7/README.md':Buffer.from('Hello '.repeat(900)),
  '9.8.7/VERSION':Buffer.from('9.8.7\n'),'9.8.7/empty':Buffer.alloc(0)}
 const files=Object.entries(contents).map(([name,data],i)=>{
  const path=join(folder,'f'+i);writeFileSync(path,data);return [name,path]
 })
 const output=join(folder,'game.zip'),size=zip(output,files),data=readFileSync(output)
 assert.equal(size,data.length)
 // Read it the way an extractor does, from the directory at the end.
 const end=data.length-22
 assert.equal(data.readUInt32LE(end),0x06054b50)
 assert.equal(data.readUInt16LE(end+10),files.length)
 let at=data.readUInt32LE(end+16)
 for(const [name,raw] of Object.entries(contents)){
  assert.equal(data.readUInt32LE(at),0x02014b50)
  const length=data.readUInt16LE(at+28),start=data.readUInt32LE(at+42)
  assert.equal(data.toString('utf8',at+46,at+46+length),name)
  assert.equal(data.readUInt32LE(start),0x04034b50)
  assert(data.subarray(start+4,start+30).equals(Buffer.concat([data.subarray(at+6,at+30),Buffer.alloc(2)])))
  const body=data.subarray(start+30+length,start+30+length+data.readUInt32LE(at+20))
  const full=data.readUInt16LE(at+10)?inflateRawSync(body):body
  assert(full.equals(raw),name)
  assert.equal(data.readUInt32LE(at+16),crc32(raw))
  at+=46+length
 }
 assert.equal(at,end)
 const [name]=files[0],art=contents[name]
 const rust=readFileSync(new URL('../crates/update/src/content.rs',import.meta.url),'utf8')
 assert.match(rust,/30 \+ format!\("\{v\}\/client\/\{FILE\}"\)\.len\(\)/)
 assert.match(rust,/FILE: &str = "Everchime\.data"/)
 const host=await serve('/x.zip',output)
 t.after(()=>host.close())
 const answer=await fetch(host.url+'/x.zip',{headers:{range:`bytes=${lead(name)+500}-${lead(name)+899}`}})
 assert.equal(answer.status,206)
 assert(Buffer.from(await answer.arrayBuffer()).equals(art.subarray(500,900)))
 assert.throws(()=>zip(join(folder,'bad.zip'),[['../x',files[0][1]]]))
})
