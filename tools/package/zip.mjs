// The ZIP for local play also feeds the game's own downloads. Its first
// entry is the art, stored as it is, so that byte n of the art is byte
// `lead(name)+n` of the ZIP and players can ask the server for just the
// blocks they miss. crates/update/src/content.rs counts on that place.
import {openSync,writeSync,closeSync,readFileSync} from 'node:fs'
import {deflateRawSync,crc32} from 'node:zlib'
import assert from 'node:assert/strict'

export const lead=name=>30+Buffer.byteLength(name)
const UTF8=0x800,LIMIT=0xffffffff
function stamp(date){
 return [date.getHours()<<11|date.getMinutes()<<5|date.getSeconds()>>1,(date.getFullYear()-1980)<<9|date.getMonth()+1<<5|date.getDate()]
}
/** Write `[name,path]` pairs in this order. The first one is stored. */
export function zip(output,files,date=new Date()){
 assert(files.length>0&&files.length<0xffff)
 assert.equal(new Set(files.map(f=>f[0])).size,files.length,'Duplicate name in the ZIP')
 const [time,day]=stamp(date),file=openSync(output,'wx'),list=[]
 let at=0
 const write=data=>{
  for(let n=0;n<data.length;)n+=writeSync(file,data,n)
  at+=data.length
 }
 try{
  files.forEach(([title,path],i)=>{
   assert(/^[^\\/:][^\\:]*$/.test(title)&&!title.split('/').includes('..'),'Unsafe name '+title)
   const raw=readFileSync(path),name=Buffer.from(title)
   const small=i?deflateRawSync(raw,{level:9}):raw
   const packed=small.length<raw.length,data=packed?small:raw
   // Both the entry and the directory at the end start with these fields.
   const head=Buffer.alloc(26)
   head.writeUInt16LE(20,0);head.writeUInt16LE(UTF8,2);head.writeUInt16LE(packed?8:0,4)
   head.writeUInt16LE(time,6);head.writeUInt16LE(day,8)
   head.writeUInt32LE(crc32(raw),10);head.writeUInt32LE(data.length,14);head.writeUInt32LE(raw.length,18)
   head.writeUInt16LE(name.length,22)
   const start=at
   write(Buffer.concat([Buffer.from('PK\x03\x04','latin1'),head,name]))
   if(!i)assert.equal(at,lead(title))
   write(data)
   const entry=Buffer.alloc(14)
   entry.writeUInt32LE(start,10)
   list.push(Buffer.concat([Buffer.from('PK\x01\x02\x14\x00','latin1'),head,entry,name]))
  })
  const start=at
  write(Buffer.concat(list))
  assert(at<LIMIT,'The ZIP needs 64-bit offsets')
  const end=Buffer.alloc(22)
  end.write('PK\x05\x06',0,'latin1')
  end.writeUInt16LE(files.length,8);end.writeUInt16LE(files.length,10)
  end.writeUInt32LE(at-start,12);end.writeUInt32LE(start,16)
  write(end)
 }finally{closeSync(file)}
 return at
}
