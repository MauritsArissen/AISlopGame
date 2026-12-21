import {createHash} from 'node:crypto'
import {isUtf8} from 'node:buffer'
const limit=4096
// This endpoint accepts only small JSON text messages. No negotiated extensions.
export function upgrade(req,socket,head){
 const key=req.headers['sec-websocket-key']
 if(req.method!=='GET'||req.headers.upgrade?.toLowerCase()!=='websocket'||req.headers['sec-websocket-version']!=='13'||!key||!/^[a-zA-Z0-9+/]{22}==$/.test(key)){
  socket.destroy();return
 }
 const accept=createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')
 socket.write(['HTTP/1.1 101 Switching Protocols','Upgrade: websocket','Connection: Upgrade','Sec-WebSocket-Accept: '+accept,'',''].join('\r\n'))
 socket.setNoDelay(true)
 let data=Buffer.alloc(0),part=null,closed=false
 const frame=(op,b)=>{
  if(closed||!socket.writable)return
  if(socket.writableLength>512*1024)return socket.destroy()
  let h=Buffer.allocUnsafe(b.length<126?2:b.length<65536?4:10)
  h[0]=128|op
  if(h.length===2)h[1]=b.length
  else if(h.length===4){h[1]=126;h.writeUInt16BE(b.length,2)}
  else{h[1]=127;h.writeBigUInt64BE(BigInt(b.length),2)}
  socket.write(Buffer.concat([h,b]))
 }
 function close(code=1000){
  if(closed)return
  const b=Buffer.alloc(2);b.writeUInt16BE(code);frame(8,b);closed=true
  socket.end();setTimeout(()=>socket.destroy(),1000).unref()
 }
 let api={send:obj=>frame(1,Buffer.from(JSON.stringify(obj))),close,ping:()=>frame(9,Buffer.alloc(0)),last:Date.now()}
 function receive(bytes){
  if(closed)return
  api.last=Date.now()
  data=data.length?Buffer.concat([data,bytes]):bytes
  while(!closed&&data.length>=2){
   const op=data[0]&15,fin=data[0]&128
   let size=data[1]&127,i=2
   if((data[0]&112)||!(data[1]&128)||op>=8&&(!fin||size>125))return close(1002)
   if(size===127)return close(1009)
   if(size===126){if(data.length<4)return;size=data.readUInt16BE(2);i=4}
   if(size>limit)return close(1009)
   if(data.length<i+4+size)return
   const mask=data.subarray(i,i+4),payload=data.subarray(i+4,i+4+size)
   data=data.subarray(i+4+size)
   for(let j=0;j<size;j++)payload[j]^=mask[j%4]
   if(op===8)return close()
   if(op===9){frame(10,payload);continue}
   if(op===10)continue
   if(op!==0&&op!==1||(op===0)!==(part!==null))return close(1002)
   const buf=part?Buffer.concat([part,payload]):payload
   if(buf.length>limit)return close(1009)
   if(!fin){part=buf;continue}
   part=null
   if(!isUtf8(buf))return close(1007)
   let msg
   try{msg=JSON.parse(buf.toString())}catch{return close(1007)}
   if(msg&&typeof msg.t==='string')api.message?.(msg)
  }
 }
 socket.on('data',receive)
 socket.on('error',()=>socket.destroy())
 socket.once('close',()=>{closed=true;api.end?.()})
 if(head.length)queueMicrotask(()=>receive(head))
 return api
}

