// One visible console owns two independent children. The realm watches Node's
// IPC channel, while the game watches an anonymous pipe. Windows closes both
// handles even if the console is dismissed without running an exit handler.
import {spawn,fork} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {existsSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {createInterface} from 'node:readline'
import {VERSION} from '../shared/classes.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
const host='127.0.0.1'
const binary=process.platform==='win32'?'Everchime.exe':'Everchime'
const exe=process.env.EVERCHIME_EXE?resolve(process.env.EVERCHIME_EXE):
 [join(root,'client',binary),join(root,'target','release',binary),join(root,'target','debug',binary)].find(existsSync)
if(!exe||!existsSync(exe))throw Error('Missing native game. Run cargo build --release --locked or unpack a complete release.')
const probe=process.argv.includes('--probe')&&process.env.EVERCHIME_TEST_SILENT==='1'
let game,stopping=false,terminal
const realm=fork(join(root,'server','index.mjs'),[],{
 cwd:root,windowsHide:true,stdio:['ignore','inherit','inherit','ipc'],
 env:{...process.env,PORT:process.env.PORT||'0',HOST:host,TRUST_NGINX:'0',EVERCHIME_QUIC:'local',EVERCHIME_FALLBACK:'1',NEXT_VERSION_FILE:''}
})
function stop(){
 if(stopping)return
 stopping=true
 terminal?.close();process.stdin.pause()
 if(realm.connected)realm.disconnect()
 game?.stdin?.end()
 if(process.connected)process.disconnect()
}
function failed(error){
 if(!stopping){process.exitCode=1;console.error(String(error))}
 stop()
}
realm.once('exit',code=>code&&!stopping?failed('Realm stopped with code '+code):stop())
realm.once('error',failed)
realm.once('message',m=>{
 if(stopping||m?.type!=='ready')return
 const args=['--watch-parent','--local',String(m.port),'--quic-port',String(m.udp.port),'--quic-cert',m.udp.pin]
 if(probe)args.push('--launcher-probe')
 game=spawn(exe,args,{cwd:root,windowsHide:true,stdio:['pipe','inherit','inherit']})
 game.stdin.on('error',()=>stop())
 game.once('error',failed)
 game.once('exit',code=>code&&!stopping?failed('Everchime stopped with code '+code):stop())
 game.once('spawn',()=>{
  console.log('Everchime '+VERSION+'  |  Local realm on port '+m.port)
  console.log('Close the game or press Enter here to save and stop both processes.')
  if(process.connected)process.send({type:'ready',game:m.port,client:game.pid,realm:realm.pid,gate:m.udp.pid})
 })
})
for(const event of ['SIGINT','SIGTERM','SIGBREAK','SIGHUP','disconnect'])process.on(event,stop)
if(process.stdin.isTTY||process.argv.includes('--stdin')){
 terminal=createInterface({input:process.stdin,output:process.stdout})
 terminal.once('line',stop).once('close',stop)
}
