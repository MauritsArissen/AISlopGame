// Combine attributions for the Windows game, updater and all gateway targets.
// Identical licenses are printed once and referenced from the package list.
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,readdirSync,existsSync,mkdirSync} from 'node:fs'
import {dirname,join} from 'node:path'
const flags=['metadata','--locked','--format-version','1','--filter-platform','x86_64-pc-windows-msvc']
if(process.argv.includes('--offline'))flags.push('--offline')
const deps=JSON.parse(execFileSync('cargo',flags,{maxBuffer:24e6})).packages.filter(p=>p.source)
// The gate has no graphics or platform audio dependencies. Check only
// the gate subtree on Linux so a Windows developer can work offline.
const notices=new Set(deps.map(p=>p.name+' v'+p.version))
for(const cpu of ['x86_64','aarch64']){
 const args=['tree','--locked','--no-dedupe','--target',cpu+'-unknown-linux-musl','-p','everchime-gate','--format','{p}','--prefix','none']
 if(flags.includes('--offline'))args.push('--offline')
 const entries=execFileSync('cargo',args,{encoding:'utf8'}).trim().split(/\r?\n/)
 for(const name of new Set(entries.map(n=>n.split(' (')[0]))){
  if(!name.startsWith('everchime-')&&!notices.has(name))throw Error('Missing Linux notices for '+name)
 }
}
const packs=[],texts=new Map()
function ref(text){
 const normalized=text.replaceAll('\r','').trim()
 if(!texts.has(normalized))texts.set(normalized,texts.size+1)
 return '#'+texts.get(normalized)
}
let apache
for(const p of deps){
 const dir=dirname(p.manifest_path)
 const list=readdirSync(dir,{withFileTypes:true}).filter(f=>f.isFile()&&/license|copying|notice/i.test(f.name)).map(f=>f.name).sort()
 if(p.name==='epaint_default_fonts')for(const f of readdirSync(join(dir,'fonts')).filter(f=>f.endsWith('.txt')))list.push('fonts/'+f)
 const entries=list.map(f=>{
  const id=ref(readFileSync(join(dir,f),'utf8'))
  if(f==='LICENSE-APACHE'&&!apache)apache=id
  return id
 })
 const unique=new Set(entries)
 if(p.license?.includes('Apache-2.0')&&!list.some(f=>/apache/i.test(f)))unique.add('@Apache')
 if(p.license==='BSL-1.0'&&!list.length)unique.add(ref(readFileSync('tools/licenses/boost.txt','utf8')))
 packs.push(p.name+' '+p.version+'   '+p.license+'   '+[...unique].join(' ')+'\n  https://crates.io/crates/'+p.name+'/'+p.version)
}
if(!apache)throw Error('Missing Apache license')
const doc='Everchime  /  Third-party software, Windows x64 and Linux gateways (x64 and ARM64)\n\n'+packs.join('\n').replaceAll('@Apache',apache)+'\n\n'+
 [...texts].map(([text,id])=>'--- #'+id+' ---\n\n'+text+'\n').join('\n')
mkdirSync('client/assets/licenses',{recursive:true})
writeFileSync('client/assets/licenses/THIRD-PARTY.txt',doc)
console.log(deps.length,'dependencies and',texts.size,'notice files.')
