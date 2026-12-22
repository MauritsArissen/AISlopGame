import {readFileSync,mkdtempSync,mkdirSync,existsSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {VERSION} from '../shared/classes.mjs'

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
run(runtime,['tests/bundle.mjs',extracted])
run(runtime,['--test','tests/launcher.test.mjs'])
run(runtime,['tools/native-test.mjs'])
run(runtime,['tools/native-test.mjs','--websocket'])
run(runtime,['tools/native-test.mjs','--mixed'])
console.log('Verified',Object.keys(manifest).length,'files, native game, local launcher, realm sources and two-player sessions on both transports in',extracted)
