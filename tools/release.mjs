import {cpSync,existsSync,mkdirSync,readFileSync,writeFileSync,readdirSync,renameSync,mkdtempSync,rmdirSync,statSync} from 'node:fs'
import {join,dirname,relative} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {validate} from './check-version.mjs'
import {zip} from './package/zip.mjs'
import assert from 'node:assert/strict'

const root=fileURLToPath(new URL('../',import.meta.url))
const VERSION=validate()
const releases=join(root,'releases')
const target=join(releases,VERSION)
const archive='Everchime-'+VERSION+'.zip'
// Linux gateway builds are added in CI. Do not give an incomplete archive the deployment filename.
const serverArchive='Everchime-realm-source-'+VERSION+'.tar.gz'
const filename='Everchime.exe'
const client=join(root,'target','release',filename)
assert.equal(process.platform,'win32','Build the Windows friends package on Windows')
assert.equal(process.arch,'x64')
const runtime=readFileSync(join(root,'.node-version'),'utf8').trim()
assert.equal(process.versions.node,runtime,'Use the pinned Node version to match its bundled notices')
for(const path of [target,...[archive,serverArchive].map(n=>join(releases,n))]){
 if(existsSync(path))throw Error('Release already exists. Increment the version to preserve existing builds and player data.')
}
const env={...process.env,EVERCHIME_TEST_SILENT:'1'}
const execute=(cmd,args,cwd=root)=>execFileSync(cmd,args,{cwd,windowsHide:true,env,stdio:'inherit'})
if(!process.argv.includes('--built'))execute('cargo',['build','--release','--locked'])
execute(client,['--verify-package',VERSION])
mkdirSync(releases,{recursive:true})
const work=mkdtempSync(join(releases,'.pack-')),bundle=join(work,VERSION)
mkdirSync(bundle)
const hash=file=>createHash('sha256').update(readFileSync(file)).digest('hex')
const copy=(from,to=from)=>{
 const dest=join(bundle,to)
 mkdirSync(dirname(dest),{recursive:true})
 cpSync(join(root,from),dest)
}
copy('target/release/Everchime.exe','client/Everchime.exe')
// The art beside the game. It leads the ZIP, where installed games find it.
const art='client/Everchime.data'
copy('target/release/Everchime.data',art)
const gate=join(root,'target','release','everchime-gate.exe')
assert.equal(execFileSync(gate,['--version'],{windowsHide:true,encoding:'utf8'}).trim(),VERSION,'QUIC gateway version mismatch')
copy('target/release/everchime-gate.exe','bin/everchime-gate.exe')
copy('client/assets/licenses/THIRD-PARTY.txt','client/THIRD-PARTY.txt')
for(const dir of ['server','shared']){
 for(const file of readdirSync(join(root,dir),{recursive:true,withFileTypes:true})){
  if(file.isFile()&&file.name.endsWith('.mjs'))copy(relative(root,join(file.parentPath,file.name)))
 }
}
writeFileSync(join(bundle,'VERSION'),VERSION+'\n')
execute('tar.exe',['-czf',join(work,serverArchive),'VERSION','server','shared'],bundle)
for(const entry of ['deploy/everchime.conf','deploy/everchime.service','deploy/receive.py','deploy/backup.py','deploy/README.md','deploy/site/index.html','docs/RELEASING.md','tools/local.mjs','docs/ART.md','docs/AUDIO.md'])copy(entry)
copy('tools/package/Play Everchime.bat','Play Everchime.bat')
copy('deploy/todo.txt','todo.txt')
// Source-only references in the operator notes should resolve even from
// the portable bundle, which deliberately omits the authoring workspace.
for(const doc of ['docs/ART.md','docs/RELEASING.md']){
 const path=join(bundle,doc)
 const linked=readFileSync(path,'utf8').replace(/\]\(([^):#]+)\)/g,(link,ref)=>{
  const local=join(dirname(doc),ref)
  if(existsSync(join(bundle,local)))return link
  assert(!local.startsWith('..')&&existsSync(join(root,local)),'Missing reference '+ref)
  return '](https://github.com/MauritsArissen/AISlopGame/blob/v'+VERSION+'/'+local.replaceAll('\\','/')+')'
 })
 writeFileSync(path,linked)
}
copy('docs/PLAY.md','README.md')
writeFileSync(join(bundle,'README.md'),readFileSync(join(bundle,'README.md'),'utf8').replaceAll('(../','(./'))
copy('tools/licenses/node-v'+runtime+'.txt','runtime/LICENSE.txt')
cpSync(process.execPath,join(bundle,'runtime','node.exe'))
const manifest={}
for(const path of readdirSync(bundle,{recursive:true,withFileTypes:true})){
 if(!path.isFile())continue
 const file=join(path.parentPath,path.name),name=relative(bundle,file).replaceAll('\\','/')
 if(/\.sqlite|\.env|\.log$|\.bat\.bak|(^|\/)tmp\//.test(name))throw Error('Private file in release '+name)
 manifest[name]=hash(file)
}
writeFileSync(join(bundle,'manifest.json'),JSON.stringify(manifest,null,2)+'\n')
const names=[...Object.keys(manifest).filter(n=>n!==art).sort(),'manifest.json']
zip(join(work,archive),[art,...names].map(n=>[VERSION+'/'+n,join(bundle,n)]))
// Games up to 0.11.0 refuse a larger program. The receiver on the VPS refuses
// a larger ZIP until its administrator installs the current one, which takes
// two gigabytes. See docs/RELEASING.md.
for(const path of [join(bundle,'client',filename),join(work,archive)]){
 const size=statSync(path).size,limit=384*1024*1024
 console.log(path.split(/[\\/]/).at(-1),(size/1024/1024).toFixed(1)+' of 384 MiB')
 if(size>limit)throw Error('Too large to deliver. See "Room to grow" in docs/RELEASING.md')
}
const sums=[manifest['client/Everchime.exe']+'  '+filename]
for(const name of [archive,serverArchive]){
 const digest=hash(join(work,name))
 writeFileSync(join(work,name+'.sha256'),digest+'  '+name+'\n')
 sums.push(digest+'  '+name)
}
writeFileSync(join(work,'SHA256SUMS-'+VERSION+'.txt'),sums.join('\n')+'\n')
for(const name of readdirSync(work))renameSync(join(work,name),join(releases,name))
rmdirSync(work)
console.log('Packaged',Object.keys(manifest).length,'files in',target)
console.log(sums.join('\n'))
