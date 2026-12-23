import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const {startServer}=await import(pathToFileURL(resolve(process.env.BUILD_DIR||'.','server/index.mjs')).href)
let link
const fallback=process.argv.includes('--websocket')
const mixed=process.argv.includes('--mixed')
if(mixed&&fallback)throw Error('Choose --mixed or --websocket')
const s=startServer({host:'127.0.0.1',port:0,database:':memory:',everyone:true,quic:fallback?'off':'local',fallback:fallback||mixed})
try{
 const {port,udp}=await s.ready
 if(udp&&process.argv.includes('--jitter'))link=await (await import('../tests/impaired.mjs')).impaired(udp.port)
 const exe=process.env.EVERCHIME_EXE||'target/debug/Everchime'+(process.platform==='win32'?'.exe':'')
 const args=['--test-realm',String(port),...process.argv.slice(2)]
 if(udp)args.push('--quic-port',String(link?.port||udp.port),'--quic-cert',udp.pin)
 const child=spawn(exe,args,{stdio:'inherit',windowsHide:true,env:{...process.env,EVERCHIME_TEST_SILENT:'1'}})
 const [code]=await once(child,'exit')
 if(code!==0)throw Error('Native integration failed '+code)
}finally{link?.close();s.stop()}
