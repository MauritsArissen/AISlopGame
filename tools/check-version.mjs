import {readFileSync} from 'node:fs'
import {VERSION} from '../shared/classes.mjs'
import assert from 'node:assert/strict'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
export function validate(tag){
 assert.match(VERSION,/^(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})$/)
 assert.equal(JSON.parse(read('package.json')).version,VERSION)
 assert.equal(read('Cargo.toml').match(/^version = "([^"]+)"$/m)?.[1],VERSION)
 for(const name of ['everchime','everchime-update','everchime-wire','everchime-gate']){
  const pkg=read('Cargo.lock').split('[[package]]').find(section=>section.includes('name = "'+name+'"'))
  assert.equal(pkg?.match(/^version = "([^"]+)"$/m)?.[1],VERSION)
 }
 if(tag){
  assert.equal(tag,'v'+VERSION,'Use a stable vX.Y.Z matching every component')
  // A tagged game without real keys could never accept an update.
  assert.equal(read('crates/update/src/keys.rs').match(/^\s*"(?!0{64})[0-9a-f]{64}",$/gm)?.length,2,'Run node tools/signing.mjs --keygen before the first release')
 }
 return VERSION
}
if(process.argv[1]?.endsWith('check-version.mjs'))console.log(validate(process.argv[2]))
