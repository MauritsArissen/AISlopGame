import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {fork} from 'node:child_process'
import {once} from 'node:events'
import {join,resolve} from 'node:path'
import {createConnection} from 'node:net'
import {setTimeout as wait} from 'node:timers/promises'
import {existsSync} from 'node:fs'
import {VERSION} from '../shared/classes.mjs'

const base=resolve(process.env.BUILD_DIR||'.')
const runtime=join(base,'runtime','node.exe')
async function isAlive(port){
 const conn=createConnection({host:'127.0.0.1',port})
 try{await once(conn,'connect');return true}
 catch{return false}
 finally{conn.destroy()}
}
function running(pid){
 try{process.kill(pid,0);return true}catch{return false}
}
for(const finish of ['Enter','console closed','game closed'])test('local launcher saves and closes all children after '+finish,{timeout:25000},async t=>{
 const child=fork(join(base,'tools/local.mjs'),['--stdin','--probe'],{cwd:base,windowsHide:true,
  execPath:existsSync(runtime)?runtime:process.execPath,
  env:{...process.env,PORT:'0',DATABASE:':memory:',EVERCHIME_TEST_SILENT:'1'},
  stdio:['pipe','ignore','pipe','ipc']})
 let errors=''
 child.stderr.on('data',d=>errors+=d.toString())
 t.after(()=>{if(child.exitCode===null&&!child.killed)child.kill()})
 const closed=once(child,'exit')
 const ready=await Promise.race([once(child,'message').then(([m])=>m),closed.then(()=>{throw Error(errors||'Launcher exited before ready')})])
 assert.equal(ready.type,'ready')
 const health=await fetch('http://127.0.0.1:'+ready.game+'/health')
 const metadata=await health.json()
 assert.equal(metadata.online,0)
 assert.equal(metadata.version,VERSION)
 assert(Number.isInteger(metadata.quic)&&metadata.quic>0)
 assert.equal(metadata.fallback,true)
 assert(running(ready.client)&&running(ready.realm)&&running(ready.gate))
 if(finish==='console closed')child.kill()
 else if(finish==='game closed')process.kill(ready.client)
 else child.stdin.end('\r\n')
 await closed
 for(let i=0;i<100&&(running(ready.client)||running(ready.realm)||running(ready.gate)||await isAlive(ready.game));i++)await wait(60)
 assert.equal(await isAlive(ready.game),false)
 assert(!running(ready.client)&&!running(ready.realm)&&!running(ready.gate),'Background process still running')
})
