import test from 'node:test'
import assert from 'node:assert/strict'
import {generateKeyPairSync} from 'node:crypto'
import {seal,open,allowed} from '../tools/signing.mjs'

const pair=()=>{
 const {privateKey,publicKey}=generateKeyPairSync('ed25519')
 return {pem:privateKey.export({format:'pem',type:'pkcs8'}),hex:Buffer.from(publicKey.export({format:'jwk'}).x,'base64url').toString('hex')}
}
const files=[{name:'Everchime.exe',size:3,sha256:'a'.repeat(64)},{name:'Everchime-1.2.3.zip',size:9,sha256:'b'.repeat(64)}]

test('a release manifest is accepted only with its signing key and exact bytes',()=>{
 const a=pair(),b=pair()
 const text=seal('1.2.3',files,a.pem,new Date('2026-12-21T10:11:12.345Z'))
 const release=open(text,[b.hex,a.hex])
 assert.deepEqual(release,{product:'Everchime',version:'1.2.3',published:'2026-12-21T10:11:12Z',files})
 assert.throws(()=>open(text,[b.hex]))
 assert.throws(()=>open(text,[]))
 const envelope=JSON.parse(text)
 assert.throws(()=>open(JSON.stringify({...envelope,payload:envelope.payload.replace('"size":3','"size":4')}),[a.hex]))
 assert.throws(()=>open(JSON.stringify({payload:envelope.payload}),[a.hex]))
})

test('a manifest names only the game and the ZIP for its own version',()=>{
 const {pem}=pair()
 assert(allowed('1.2.3','Everchime.exe')&&allowed('1.2.3','Everchime-1.2.3.zip'))
 for(const name of ['../Everchime.exe','Everchime-1.2.4.zip','manifest.json','everchime.exe'])assert(!allowed('1.2.3',name),name)
 assert.throws(()=>seal('1.2.3',files.slice(1),pem))
 assert.throws(()=>seal('v1.2.3',files,pem))
 assert.throws(()=>seal('1.2.3',[...files,files[0]],pem))
 assert.throws(()=>seal('1.2.3',[{...files[0],sha256:'A'.repeat(64)}],pem))
 const rsa=generateKeyPairSync('rsa',{modulusLength:2048}).privateKey.export({format:'pem',type:'pkcs8'})
 assert.throws(()=>seal('1.2.3',files,rsa))
})
