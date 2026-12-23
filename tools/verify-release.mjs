import {copyFileSync,cpSync,readFileSync,readdirSync,mkdtempSync,mkdirSync,existsSync,unlinkSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {execFile,execFileSync} from 'node:child_process'
import {promisify} from 'node:util'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {VERSION} from '../shared/classes.mjs'
import {serve} from './package/serve.mjs'

const version=process.argv[2]||VERSION
assert.match(version,/^\d+\.\d+\.\d+$/)
mkdirSync('tmp',{recursive:true})
const temp=mkdtempSync(resolve('tmp/release-check-'))
const hash=file=>createHash('sha256').update(readFileSync(file)).digest('hex')
for(const name of ['Everchime-'+version+'.zip','Everchime-realm-source-'+version+'.tar.gz']){
 const archive=resolve('releases',name)
 assert.equal(hash(archive),readFileSync(archive+'.sha256','utf8').split(' ')[0])
 const dest=name.endsWith('.zip')?temp:join(temp,'deployment')
 mkdirSync(dest,{recursive:true})
 execFileSync('tar.exe',['-xf',archive],{cwd:dest,windowsHide:true})
}
const extracted=join(temp,version)
const manifest=JSON.parse(readFileSync(join(extracted,'manifest.json')))
for(let [path,expected] of Object.entries(manifest)){
 assert.equal(hash(join(extracted,path)),expected,path)
 assert.equal(hash(join('releases',version,path)),expected,path)
 if(/^(?:server\/|shared\/|VERSION$)/.test(path))assert.equal(hash(join(temp,'deployment',path)),expected,path)
}
const exe=join(extracted,'client','Everchime.exe')
const runtime=join(extracted,'runtime','node.exe')
assert(!existsSync(join(extracted,'client','index.html')))
for(const path of ['todo.txt','README.md','deploy/README.md','deploy/site/index.html','docs/RELEASING.md']){
 assert(manifest[path],`Missing release instructions or host file: ${path}`)
}
assert(existsSync(exe)&&existsSync(runtime)&&existsSync(join(extracted,'bin','everchime-gate.exe')))
const env={...process.env,BUILD_DIR:extracted,EVERCHIME_TEST_SILENT:'1',EVERCHIME_EXE:exe}
const run=(tool,args)=>execFileSync(tool,args,{windowsHide:true,stdio:'inherit',env,timeout:150000})
run(exe,['--verify-package',version])
run(exe,['--audit-sound'])

// An update as installed games receive it: the program alone, then only the
// art it misses, out of the published ZIP.
const alone=join(temp,'alone'),content=join(alone,'content'),game=join(alone,'Everchime.exe')
mkdirSync(alone)
copyFileSync(exe,game)
const host=await serve('/v'+version+'/Everchime-'+version+'.zip',resolve('releases','Everchime-'+version+'.zip'))
const start=async(folder,timeout,args)=>(await promisify(execFile)(game,args,{windowsHide:true,timeout,
 env:{...env,EVERCHIME_CONTENT:folder,EVERCHIME_LOCAL_DOWNLOADS:host.url}})).stdout.trim().split(/\r?\n/)
const play=(...args)=>start(content,150000,args)
try{
 assert.match((await play('--verify-package',version)).at(-1),/art still has to be fetched/)
 assert(!host.asked.length&&!existsSync(content),'A check of the program must not use the network')
 const [done,total]=(await play('--fetch-content')).at(-1).split(' ').map(Number)
 assert(done===total&&total>50e6,'The art did not arrive')
 assert.equal(host.asked.reduce((n,[,size])=>n+size,0),total)
 await play('--verify-package',version)
 const blocks=readdirSync(content)
 assert(blocks.every(n=>/^[0-9a-f]{64}\.block$/.test(n)))
 // A later version that changes one block fetches one block.
 const lost=blocks[blocks.length>>1],size=readFileSync(join(content,lost)).length
 unlinkSync(join(content,lost))
 host.asked.length=0
 await play('--fetch-content')
 assert.deepEqual(host.asked.map(a=>a[1]),[size])
 assert.equal(hash(join(content,lost)),lost.slice(0,64))
 host.asked.length=0
 await play('--fetch-content')
 assert.equal(host.asked.length,0)
 // A first start fetches it in a window, here a hidden one, and then opens
 // the game. One that finds a damaged block repairs it the same way. A
 // machine without a graphics card needs minutes for each, so both run at once.
 const other=join(alone,'damaged'),broken=join(other,blocks[7])
 cpSync(content,other,{recursive:true})
 unlinkSync(join(content,lost))
 const bytes=readFileSync(broken)
 bytes[bytes.length>>1]^=1
 writeFileSync(broken,bytes)
 const windows=await Promise.all([content,other].map(folder=>start(folder,720000,['--window-check'])))
 for(const lines of windows)console.log(lines.at(-1))
 assert.equal(hash(join(content,lost)),lost.slice(0,64))
 assert.equal(hash(broken),blocks[7].slice(0,64))
 console.log('The game alone fetched',(total/1048576).toFixed(1),'MiB of art in',blocks.length,'blocks, then one block of',(size/1048576).toFixed(1),'MiB')
}finally{host.close()}
run(runtime,['tests/bundle.mjs',extracted])
run(runtime,['--test','tests/launcher.test.mjs'])
run(runtime,['tools/native-test.mjs'])
run(runtime,['tools/native-test.mjs','--websocket'])
run(runtime,['tools/native-test.mjs','--mixed'])
console.log('Verified',Object.keys(manifest).length,'files, native game, local launcher, realm sources and two-player sessions on both transports in',extracted)
