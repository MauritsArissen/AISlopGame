// Release manifests for the download server. The private key signs the exact
// payload bytes in the release workflow. The game verifies them with the
// public keys compiled in from crates/update/src/keys.rs.
//   node tools/signing.mjs --keygen <folder outside the project>
//   node tools/signing.mjs --manifest <version> <output> <file>...
//   node tools/signing.mjs --verify <manifest>
import {createHash,createPrivateKey,createPublicKey,generateKeyPairSync,sign,verify} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,statSync,writeFileSync} from 'node:fs'
import {basename,join,relative,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const root=fileURLToPath(new URL('../',import.meta.url))
const keyFile=join(root,'crates/update/src/keys.rs')
const VERSION=/^(?:0|[1-9]\d{0,7})\.(?:0|[1-9]\d{0,7})\.(?:0|[1-9]\d{0,7})$/
const PREFIX=Buffer.from('302a300506032b6570032100','hex')

const raw=key=>Buffer.from(createPublicKey(key).export({format:'jwk'}).x,'base64url').toString('hex')
const publicKey=hex=>createPublicKey({key:Buffer.concat([PREFIX,Buffer.from(hex,'hex')]),format:'der',type:'spki'})
export const trusted=()=>[...readFileSync(keyFile,'utf8').matchAll(/^\s*"([0-9a-f]{64})",$/gm)].map(m=>m[1]).filter(k=>/[1-9a-f]/.test(k))
export const allowed=(version,name)=>name==='Everchime.exe'||name==='Everchime-'+version+'.zip'

export function seal(version,files,pem,published=new Date()){
 assert(VERSION.test(version),'Expected a stable version')
 assert(files.some(f=>f.name==='Everchime.exe'),'The manifest needs Everchime.exe')
 for(const f of files)assert(allowed(version,f.name)&&Number.isSafeInteger(f.size)&&f.size>0&&/^[0-9a-f]{64}$/.test(f.sha256),'Check '+f.name)
 assert.equal(new Set(files.map(f=>f.name)).size,files.length,'Duplicate file')
 const key=createPrivateKey(pem)
 assert.equal(key.asymmetricKeyType,'ed25519','Use an Ed25519 signing key')
 const payload=JSON.stringify({product:'Everchime',version,published:published.toISOString().replace(/\.\d+Z$/,'Z'),
  files:files.map(({name,size,sha256})=>({name,size,sha256}))})
 return JSON.stringify({payload,signature:sign(null,Buffer.from(payload),key).toString('hex')})+'\n'
}
export function open(text,keys=trusted()){
 const envelope=JSON.parse(text)
 assert(typeof envelope.payload==='string'&&/^[0-9a-f]{128}$/.test(envelope.signature),'Not a release manifest')
 const data=Buffer.from(envelope.payload),signature=Buffer.from(envelope.signature,'hex')
 assert(keys.some(k=>verify(null,data,publicKey(k),signature)),'No key compiled into the game accepts this manifest')
 return JSON.parse(envelope.payload)
}
function describe(path){
 const hash=createHash('sha256').update(readFileSync(path)).digest('hex')
 return {name:basename(path),size:statSync(path).size,sha256:hash}
}
function keygen(folder){
 assert(folder,'Name a folder outside the project for the private keys')
 const target=resolve(folder)
 assert(relative(root,target).startsWith('..'),'Keep the private keys outside the project folder')
 mkdirSync(target,{recursive:true})
 const names=['everchime-signing-current.pem','everchime-signing-spare.pem'].map(n=>join(target,n))
 for(const n of names)assert(!existsSync(n),n+' already exists. Players with keys from it would lose updates.')
 const keys=names.map(n=>{
  const pair=generateKeyPairSync('ed25519')
  writeFileSync(n,pair.privateKey.export({format:'pem',type:'pkcs8'}),{flag:'wx',mode:0o600})
  return raw(pair.publicKey)
 })
 const source=readFileSync(keyFile,'utf8')
 const next=source.replace(/(KEYS: \[&str; 2\] = \[\r?\n)[\s\S]*?(\r?\n\];)/,(_,a,b)=>a+keys.map(k=>'    "'+k+'",').join('\n')+b)
 assert.notEqual(next,source,'Could not update '+keyFile)
 writeFileSync(keyFile,next)
 console.log('Public keys written to crates/update/src/keys.rs')
 console.log('Private keys:\n '+names.join('\n '))
 console.log('Store the first as the EVERCHIME_SIGNING_KEY secret of the production environment.')
 console.log('Move the spare to offline storage. Never commit, upload to the server or share either file.')
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const [mode,...args]=process.argv.slice(2)
 if(mode==='--keygen')keygen(args[0])
 else if(mode==='--manifest'){
  const [version,output,...paths]=args
  assert(output&&paths.length,'Give a version, an output path and the release files')
  const pem=process.env.EVERCHIME_SIGNING_KEY
  assert(pem,'Set EVERCHIME_SIGNING_KEY to the private signing key')
  const text=seal(version,paths.map(describe),pem)
  const release=open(text)
  writeFileSync(output,text)
  console.log('Signed Everchime',release.version,'with',release.files.length,'files')
 }else if(mode==='--verify'){
  const release=open(readFileSync(args[0],'utf8'))
  console.log('Everchime',release.version,release.published)
  for(const f of release.files)console.log(' '+f.sha256+'  '+f.size+'  '+f.name)
 }else{
  console.error('Use --keygen, --manifest or --verify.')
  process.exit(1)
 }
}
