// Run from a normal developer checkout. Without an explicit switch this only
// reports what would be published. Never add releases, local saves or keys.
import {execFileSync} from 'node:child_process'
import {lstatSync,existsSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {validate} from './check-version.mjs'
import assert from 'node:assert/strict'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const version=validate(),tag='v'+version
const mode=process.argv[2]||'--check'
// A tag needs the real signing keys, or its game could never update.
if(mode==='--release')validate(tag)
assert(['--check','--main','--release','--source'].includes(mode),'Choose --check, --main, --source or --release.')
const repo='https://github.com/MauritsArissen/AISlopGame.git'
const sources=['.cargo/config.toml','.github/workflows/release.yml','.gitattributes','.gitignore','.node-version','Cargo.toml','Cargo.lock',
 'Play Everchime.bat','Publish Everchime.bat','README.md','todo.txt','package.json','client','crates','server',
 'shared','tests','tools','docs','deploy','snapshots/'+version]
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:10e6,windowsHide:true}).trimEnd()
const lists=(...args)=>git(...args).split('\0').filter(Boolean)
const paths=lists('ls-files','-z','--cached','--others','--exclude-standard','--',...sources)
const pathsSet=new Set(paths)
for(const name of lists('ls-files','-z','--cached')){
 if(!pathsSet.has(name)&&!/^snapshots\/[0-9]+\.[0-9]+\.[0-9]+\/[\w-]+\.png$/.test(name))throw Error('Check tracked file '+name)
}
let size=0
for(const p of paths){
 if(!existsSync(p))continue
 if(/(^|\/)(?:target|tmp|data|\.env[^/]*|node_modules|\.ssh)(\/|$)|\.(?:db|key|pem|pfx|ppk|sqlite.*|log|zip|exe|dll|bak|pdb)$/i.test(p))throw Error('Check private path '+p)
 const stat=lstatSync(p)
 assert(stat.isFile()&&stat.size<100*1024*1024,'Check source '+p)
 size+=stat.size
 if(!/\.(png|ogg|ico)$/.test(p)&&/-----BEGIN (?:OPENSSH |RSA |EC |DSA )?PRIVATE KEY-----/.test(readFileSync(p,'utf8')))throw Error('Private key in '+p)
}
console.log('GitHub destination',repo,'branch main',tag)
console.log(paths.length,'files,',(size/1048576).toFixed(1),'MiB. Sources, assets and screenshots only.')
if(mode==='--source'){
 const {archive}=await import('./source.mjs')
 archive(paths.filter(existsSync),version)
 process.exit(0)
}
if(mode==='--check'){
 console.log('No changes. Use --main to publish sources or --release to also publish the tag and start Actions.')
 process.exit(0)
}
assert.equal(git('branch','--show-current'),'main','Switch to the main branch first')
assert.equal(git('diff','--cached','--name-only'),'','Commit or unstage existing staged edits first')
const remotes=git('remote').split('\n')
if(!remotes.includes('origin'))git('remote','add','origin',repo)
for(const url of git('remote','get-url','--push','--all','origin').split('\n')){
 assert([repo,repo.slice(0,-4),'git@github.com:MauritsArissen/AISlopGame.git'].includes(url),'Unexpected origin '+url)
}
const push=(...refs)=>execFileSync('git',['push','--atomic','--set-upstream','origin',...refs],{stdio:'inherit'})
const tagExists=mode==='--release'&&git('tag','--list',tag)===tag
if(tagExists){
 assert.equal(git('rev-parse',tag+'^{}'),git('rev-parse','HEAD'),'A tag exists for another commit')
 assert.equal(git('status','--porcelain','--',...sources),'','This version is already tagged. Bump the version first.')
}else{
 const scope=sources.filter(s=>existsSync(s)||git('ls-files','--',s))
 git('add','--all','--',...scope)
 if(git('diff','--cached','--name-only'))console.log(git('commit','-m','Everchime '+version))
 if(mode==='--release')git('tag','-a',tag,'-m','Everchime '+version)
}
push('refs/heads/main:refs/heads/main',...(mode==='--release'?['refs/tags/'+tag]:[]))
console.log('https://github.com/MauritsArissen/AISlopGame/actions')

