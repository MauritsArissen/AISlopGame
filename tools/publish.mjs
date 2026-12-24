// Run from a normal developer checkout through npm run ship. Without an
// explicit switch this only reports what would be sent. Never add releases,
// local saves or keys.
import {execFileSync} from 'node:child_process'
import {lstatSync,existsSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {validate} from './check-version.mjs'
import assert from 'node:assert/strict'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const version=validate(),tag='v'+version
const mode=process.argv[2]||'--check'
// A release needs the real signing keys, or its game could never update.
if(mode==='--release')validate(tag)
assert(['--check','--main','--release'].includes(mode),'Choose --check, --main or --release.')
const repo='https://github.com/MauritsArissen/AISlopGame.git'
const sources=['.cargo/config.toml','.github/workflows/release.yml','.gitattributes','.gitignore','.node-version','Cargo.toml','Cargo.lock',
 'AGENTS.md','README.md','package.json','client','crates','server',
 'shared','tests','tools','docs','deploy','snapshots/'+version]
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:10e6,windowsHide:true}).trimEnd()
const lists=(...args)=>git(...args).split('\0').filter(Boolean)
const paths=lists('ls-files','-z','--cached','--others','--exclude-standard','--',...sources)
const pathsSet=new Set(paths)
for(const name of lists('ls-files','-z','--cached')){
 if(!pathsSet.has(name)&&!/^snapshots\/([0-9]+\.[0-9]+\.[0-9]+)\/(?:[\w-]+\.png|Everchime-\1\.mp4)$/.test(name))throw Error('Check tracked file '+name)
}
let size=0
for(const p of paths){
 if(!existsSync(p))continue
 if(/(^|\/)(?:target|tmp|data|\.env[^/]*|node_modules|\.ssh)(\/|$)|\.(?:db|key|pem|pfx|ppk|sqlite.*|log|zip|exe|dll|bak|pdb)$/i.test(p))throw Error('Check private path '+p)
 const stat=lstatSync(p)
 assert(stat.isFile()&&stat.size<100*1024*1024,'Check source '+p)
 size+=stat.size
 if(!/\.(png|jpg|ogg|ico)$/.test(p)&&/-----BEGIN (?:OPENSSH |RSA |EC |DSA )?PRIVATE KEY-----/.test(readFileSync(p,'utf8')))throw Error('Private key in '+p)
}
console.log('GitHub destination',repo,'branch main',tag)
console.log(paths.length,'files,',(size/1048576).toFixed(1),'MiB. Sources, assets and screenshots only.')
if(mode==='--check'){
 console.log('Nothing sent. Use npm run ship to push main, which releases a new version.')
 process.exit(0)
}
assert.equal(git('branch','--show-current'),'main','Switch to the main branch first')
assert.equal(git('diff','--cached','--name-only'),'','Commit or unstage existing staged edits first')
const remotes=git('remote').split('\n')
if(!remotes.includes('origin'))git('remote','add','origin',repo)
for(const url of git('remote','get-url','--push','--all','origin').split('\n')){
 assert([repo,repo.slice(0,-4),'git@github.com:MauritsArissen/AISlopGame.git'].includes(url),'Unexpected origin '+url)
}
// The release workflow runs for every push to main and creates the tag
// itself after delivery. A version that already has one releases nothing.
if(mode==='--release')assert.equal(git('ls-remote','--tags','origin','refs/tags/'+tag),'',tag+' is already released. Set a new version first.')
const scope=sources.filter(s=>existsSync(s)||git('ls-files','--',s))
git('add','--all','--',...scope)
if(git('diff','--cached','--name-only'))console.log(git('commit','-m','Everchime '+version))
execFileSync('git',['push','--set-upstream','origin','refs/heads/main:refs/heads/main'],{stdio:'inherit'})
console.log('https://github.com/MauritsArissen/AISlopGame/actions')

