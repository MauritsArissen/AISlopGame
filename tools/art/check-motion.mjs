// Optional authoring check. Run from the repository root with Blender 5
// on PATH (or set BLENDER). Produces no runtime or publish dependency.
import {spawnSync} from 'node:child_process'
import {mkdirSync,writeFileSync,readFileSync,mkdtempSync,rmSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {outfit} from './models/people/identity.mjs'
import {sculptBody,bodyBind} from './models/people/body.mjs'
import {sculptHorse,horseBind} from './models/destrier.mjs'
import {wildlife} from './models/wild/index.mjs'
import {beasts} from '../../shared/world.mjs'
import {wights} from '../../shared/guises.mjs'

const run=(cmd,args,env={})=>{
 const result=spawnSync(cmd,args,{windowsHide:true,stdio:'inherit',env:{...process.env,...env,EVERCHIME_TEST_SILENT:'1'}})
 if(result.error)throw result.error
 if(result.status)throw Error(cmd+' exited with '+result.status)
}
function model(id){
 if(id==='horse')return {sculpture:sculptHorse(),bind:horseBind()}
 if(/^(?:(?:hero|work)[0-7]|armed(?:[0-9]|1[0-3]))$/.test(id)){
  const n=Number(id.match(/\d+$/)[0])
  const i=n<8?n:[3,7,2,6,0,4][n-8],a=outfit({c:i%4,style:i>>2})
  return {sculpture:sculptBody(a),bind:bodyBind(a)}
 }
 return wildlife(id,wights[id]?.[0]??beasts[id]?.[1])
}
const requested=process.argv.slice(2).filter(s=>s!=='--strict')
const players=['hero','armed','work'].flatMap(group=>Array.from({length:group==='armed'?14:8},(_,i)=>group+i))
const ids=requested.length?requested:[...players,'horse','crab','hermit','fiddler','moth','couture','lanternfly','gander','wolf','boar','ram','stag','fisher','vixen','plume','lapis','vine','vespers','rootsong','hourglass','chough','whisk','widow','lanternhart','emberasp','bronzeax',...Object.keys(wights)]
mkdirSync('tmp',{recursive:true})
const work=mkdtempSync(resolve('tmp/rig-check-'))
try{
 const file=process.env.EVERCHIME_RIG_CAPTURE||join(work,'frames.json')
 if(!process.env.EVERCHIME_RIG_CAPTURE){
  run('cargo',['test','--release','--locked','-p','everchime','--','animated_bones_stay_finite'],{EVERCHIME_RIG_CAPTURE:file})
 }
 const poses=JSON.parse(readFileSync(file,'utf8'))
 for(const id of ids){
  const {sculpture:m,bind}=model(id)
  if(!poses[id])throw Error('Missing motion samples for '+id)
  const data={
   bind,poses:poses[id],positions:m.v.map(v=>v.pos),bone:m.v.map(v=>v.binding),
   faces:m.faces.map(f=>f.vertices),groups:m.faces.map(f=>f.group)
  }
  writeFileSync(join(work,id+'.json'),JSON.stringify(data))
 }
 run(process.env.BLENDER||'blender',['--background','--factory-startup','--disable-autoexec','--offline-mode','-noaudio','--python-exit-code','1','--python','tools/art/check-motion.py','--',work,...ids])
 const result=JSON.parse(readFileSync('tmp/motion-report.json','utf8'))
 const frames=Object.values(result).flatMap(v=>Object.values(v))
 const contacts=frames.filter(frame=>Object.keys(frame.contacts).length)
 const below=frames.filter(frame=>frame.floor<-.002)
 console.log(ids.length,'rigs,',frames.length,'poses,',contacts.length,'poses with folds,',below.length,'poses more than 2 mm below the floor')
 if(process.argv.includes('--strict')&&(contacts.length||below.length))throw Error('Check the contacts in tmp/motion-report.json')
}finally{
 rmSync(work,{force:true,recursive:true})
}
