// Exercise a release tree using *only* its installed files. The CI Linux
// runner and the extracted Windows ZIP run the same check without a VPS.
import {strict as assert} from 'node:assert'
import {execFileSync} from 'node:child_process'
import {readFileSync,realpathSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {VERSION} from '../shared/classes.mjs'

const root=realpathSync(process.argv[2])
const installed=path=>pathToFileURL(resolve(root,path)).href
const {startServer}=await import(installed('server/index.mjs'))
const {gatewayPath}=await import(installed('server/transport/gateway.mjs'))
const exe=process.platform==='win32'?'everchime-gate.exe':'everchime-gate-'+process.arch
const gate=realpathSync(resolve(root,'bin',exe))
assert.equal(readFileSync(resolve(root,'VERSION'),'utf8').trim(),VERSION)
assert.equal(realpathSync(gatewayPath()),gate)
assert.equal(execFileSync(gate,['--version'],{windowsHide:true,encoding:'utf8'}).trim(),VERSION)
const realm=startServer({host:'127.0.0.1',port:0,database:':memory:',quic:'local',fallback:false})
try{
 const {port,udp}=await realm.ready
 assert(udp.port>0&&udp.pin.length>=256)
 const health=await fetch('http://127.0.0.1:'+port+'/health',{signal:AbortSignal.timeout(5000)})
 assert.equal(health.status,200)
 assert.deepEqual(await health.json(),{version:VERSION,quic:udp.port,online:0,fallback:false})
 console.log('Verified the installed realm with its matching '+exe+' and WebSocket fallback disabled.')
}finally{realm.stop()}
