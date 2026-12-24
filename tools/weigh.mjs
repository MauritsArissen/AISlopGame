// Weigh the whole game at once. Many small trials share a few quiet threads.
// `node tools/weigh.mjs delve 6,8 8 usual finds 3,5` prints one row per party.
// `node tools/weigh.mjs hunt 2,5,9 24 new quests` prints one row per path.
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {fileURLToPath} from 'node:url'
import os from 'node:os'

const self=fileURLToPath(import.meta.url)
export function share(jobs,{threads=6}={}){
 return new Promise((done,fail)=>{
  const out=Array(jobs.length);let next=0,open=0
  for(let i=0;i<Math.min(threads,jobs.length);i++){
   const w=new Worker(self,{workerData:{weigh:true}});open++
   const feed=()=>next<jobs.length?w.postMessage([next,jobs[next++]]):(w.terminate(),--open||done(out))
   w.on('message',([i,result])=>{if(i>=0)out[i]=result;feed()}).on('error',fail)
  }
 })
}
if(!isMainThread&&workerData?.weigh){
 const {party}=await import('./delve.mjs'),{hunt}=await import('./hunt.mjs')
 parentPort.on('message',([i,{kind,args}])=>parentPort.postMessage([i,(kind==='delve'?party:hunt)(...args)]))
 parentPort.postMessage([-1])
}
const mean=(all,pick)=>all.reduce((n,l)=>n+(+pick(l)||0),0)/(all.length||1)
export async function weighDelve({levels=[6],runs=8,skills=['usual'],grades=['finds'],sizes=[3],threads}={}){
 const {lineups}=await import('./delve.mjs'),rows=[]
 for(const level of levels)for(const skill of skills)for(const grade of grades)for(const size of sizes)for(const lineup of lineups[size])rows.push({level,skill,grade,size,lineup})
 const all=await share(rows.flatMap(({level,lineup,skill,grade})=>Array.from({length:runs},()=>({kind:'delve',args:[level,lineup,{skill,grade}]}))),{threads})
 return rows.map((row,i)=>({...row,logs:all.slice(i*runs,(i+1)*runs)}))
}
if(isMainThread&&process.argv[1]?.endsWith('weigh.mjs')){
 os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL)
 const [kind='delve',levels='6',runs='8',skills='usual',grades='finds',sizes='3',threads='6']=process.argv.slice(2),list=s=>s.split(',')
 if(kind==='delve'){
  for(const {level,skill,grade,size,lineup,logs} of await weighDelve({levels:list(levels).map(Number),runs:+runs,skills:list(skills),grades:list(grades),sizes:list(sizes),threads:+threads})){
   const stuck={},boss=k=>{const v=logs.map(l=>l.bosses[k]).filter(Boolean);return v.length?Math.round(mean(v,b=>b.time))+'s x'+mean(v,b=>b.tries).toFixed(1):'-'}
   for(const l of logs)if(!l.clear)stuck[l.stuck]=(stuck[l.stuck]||0)+1
   console.log('level',level,skill.padEnd(9),grade.padEnd(6),'size',size,lineup.map(v=>v.join('')).join(' ').padEnd(14),'cleared',(Math.round(mean(logs,l=>l.clear)*100)+'%').padStart(4),'wipes',mean(logs,l=>l.wipes).toFixed(1),'deaths',mean(logs,l=>l.deaths).toFixed(1),mean(logs,l=>l.time/60).toFixed(0)+' min','tallow',boss('tallow'),'sexton',boss('sexton'),'unrung',boss('unrung'),Object.entries(stuck).map(([k,n])=>'stuck '+k+' '+n).join(' '))
  }
 }else{
  const {camps}=await import('./hunt.mjs')
  for(const level of list(levels).map(Number))for(const skill of list(skills))for(const grade of list(grades)){
   const rows=[];for(let c=0;c<5;c++)for(let spec=0;spec<(c===2?3:2);spec++)rows.push([c,spec])
   const prey=camps(level,+runs),all=await share(rows.flatMap(([c,spec])=>prey.map(s=>({kind:'hunt',args:[c,spec,level,s,{skill,grade}]}))),{threads:+threads})
   rows.forEach(([c,spec],i)=>{
    const logs=all.slice(i*prey.length,(i+1)*prey.length).filter(Boolean)
    console.log('level',String(level).padStart(2),skill,grade,''+c+spec,'won',(Math.round(mean(logs,l=>l.won)*100)+'%').padStart(4),'health left',(Math.round(mean(logs,l=>l.left)*100)+'%').padStart(4),'fight',mean(logs,l=>l.time).toFixed(0)+'s','foes',mean(logs,l=>l.most).toFixed(1))
   })
  }
 }
}
