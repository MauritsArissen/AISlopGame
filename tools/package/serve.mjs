// The public download folder in miniature: one file, whole or in part, only
// on this computer. `asked` lists every part that was sent.
import {createServer} from 'node:http'
import {createReadStream,statSync} from 'node:fs'
import {pipeline} from 'node:stream'
import {once} from 'node:events'

export async function serve(route,path){
 const {size}=statSync(path),asked=[]
 const server=createServer((req,res)=>{
  if(req.url!==route)return res.writeHead(404).end()
  const part=/^bytes=(\d+)-(\d+)$/.exec(req.headers.range||'')
  const [start,end]=part?[+part[1],Math.min(+part[2],size-1)]:[0,size-1]
  asked.push([start,end-start+1])
  res.writeHead(part?206:200,{'content-length':end-start+1,...part&&{'content-range':`bytes ${start}-${end}/${size}`}})
  pipeline(createReadStream(path,{start,end}),res,()=>{})
 })
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 return {url:'http://127.0.0.1:'+server.address().port,asked,close:()=>server.close()}
}
