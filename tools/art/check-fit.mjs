// Measure how clothing sits on the bodies that wear it.
//   node tools/art/check-fit.mjs [poses.json] [--worst]
// From every point of skin a short ray looks for cloth. Skin that has come
// out through a garment is counted, and so is the air under the first layer.
// `poses.json` is an EVERCHIME_RIG_CAPTURE file from the native pose test.
// Without it only the rest pose is measured.
import {readFileSync} from 'node:fs'
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {availableParallelism} from 'node:os'
import {fileURLToPath} from 'node:url'
import {costume,equipment} from './models/hero.mjs'
import {body,bodyBind,figure} from './models/people/body.mjs'
import {outfit,identity} from './models/people/identity.mjs'
import {Mesh,stride} from './render/mesh.mjs'
import {mul,I} from './render/math.mjs'
import {orders} from './models/people/orders.mjs'
import {inverseBind} from './render/cage.mjs'

const {floor,hypot,max,min}=Math
const cell=.05,key=(x,y,z)=>x+64+128*(y+64)+16384*(z+64)
const at=v=>floor(v/cell)

// Every slot a hero can wear, as whole outfits, then the people of the vale.
const plain={shirt:'homespun',pants:'trousers',feet:'shoes'}
export const outfits=()=>{
 const wear=[['plain',plain],['linen',{shirt:'linen',pants:'breeches',feet:'boots'}],['mail',{shirt:'linen',chest:'mail',pants:'chausses',hands:'fists',feet:'wing',head:'visor'}],
  ['robe',{shirt:'tide',chest:'robe',pants:'breeches',hands:'grips',feet:'boots',head:'hood'}]]
 const sets={}
 for(const [slot,ids] of Object.entries(equipment))for(const id of ids){
  const set=outfit({c:0,style:0,gear:{[slot]:id}}).set
  if(set)(sets[set]??={})[slot]=id
 }
 wear.push(...Object.entries(sets))
 const jobs=[]
 for(let form=0;form<8;form++)for(const [name,gear] of wear)jobs.push({name:name+form,actor:{c:form%4,style:form>>2,gear},slots:Object.keys(equipment).filter(s=>s!=='weapon'&&s!=='head')})
 for(let npc=8;npc<160;npc++){
  const a=identity({c:0,npc})
  if(a.id===npc)jobs.push({name:'npc'+npc+' '+(a.job||''),actor:{c:0,npc},slots:[undefined]})
 }
 for(const type of Object.keys(orders))jobs.push({name:type,actor:{c:4,type},slots:[undefined]})
 return jobs
}

function dress({actor,slots}){
 const a=outfit(actor),pos=[],ids=[],shares=[],tris=[]
 for(const slot of slots){
  const m=costume(actor,slot),skin=new Mesh()
  body(skin,a,slot)
  const from=skin.v.length/stride,shift=pos.length/3-from
  for(let i=from;i<m.v.length/stride;i++){
   const o=i*stride,bone=m.v[o+12],w=m.v[o+13]
   pos.push(m.v[o],m.v[o+1],m.v[o+2])
   if(w<0&&Number.isInteger(w)){
    const k=-1-w,s=[k&255,k>>8&255,k>>16&255]
    s.push(255-s[0]-s[1]-s[2])
    for(let j=0;j<4;j++){ids.push(bone>>5*j&31);shares.push(s[j]/255)}
   }else{ids.push(bone,0,0,0);shares.push(-1,0,0,0)}
  }
  for(let i=0;i<m.idx.length;i+=3)if(m.idx[i]>=from&&!headgear(m,m.idx[i]))tris.push(m.idx[i]+shift,m.idx[i+1]+shift,m.idx[i+2]+shift)
 }
 const v=figure(a).v,group=new Array(v.length)
 for(const f of figure(a).faces)if(f.group!=='head:face')for(const i of f.vertices)group[i]??=f.group
 const ring=v.map(()=>new Set())
 for(const {vertices} of figure(a).faces)for(const i of vertices)for(const k of vertices)if(i!==k)ring[i].add(k)
 const near=ring.map((s,i)=>{const all=new Set(s);for(const k of s)for(const j of ring[k])all.add(j);all.delete(i);return [...all].filter(k=>group[k])})
 return {a,pos,ids,shares,tris,v,group,near,bind:bodyBind(a)}
}
const headgear=(m,i)=>{const b=m.v[i*stride+12],w=m.v[i*stride+13];return w>=0&&(b===2||b>=16&&b<24&&b!==16)}

function place(d,pose){
 const rest=!pose,joint=Array.from({length:30},(_,j)=>pose?mul(pose[j],d.bind[j]):I())
 const loose=j=>rest?j<15?inverseBind(d.bind[j]):I():pose[j]
 const cloth=new Float32Array(d.pos.length)
 for(let i=0;i<d.pos.length/3;i++){
  const x=d.pos[3*i],y=d.pos[3*i+1],z=d.pos[3*i+2],free=d.shares[4*i]<0
  for(let k=0;k<(free?1:4);k++){
   const w=free?1:d.shares[4*i+k]
   if(!w)continue
   const m=free?loose(d.ids[4*i]):joint[d.ids[4*i+k]]
   for(let j=0;j<3;j++)cloth[3*i+j]+=w*(m[j]*x+m[4+j]*y+m[8+j]*z+m[12+j])
  }
 }
 const skin=d.v.map(({pos:[x,y,z],normal:[u,v,w],weights})=>{
  const p=[0,0,0],n=[0,0,0]
  let sum=0
  for(const k in weights)sum+=weights[k]
  for(const k in weights){
   const m=joint[k],s=weights[k]/sum
   for(let j=0;j<3;j++){p[j]+=s*(m[j]*x+m[4+j]*y+m[8+j]*z+m[12+j]);n[j]+=s*(m[j]*u+m[4+j]*v+m[8+j]*w)}
  }
  const l=hypot(...n)
  return {p,n:n.map(v=>v/l)}
 })
 return {cloth,skin}
}
function measure(d,pose){
 const {cloth,skin}=place(d,pose),cells=new Map(),{tris}=d
 for(let t=0;t<tris.length;t+=3){
  const lo=[9,9,9],hi=[-9,-9,-9]
  for(let k=0;k<3;k++)for(let j=0;j<3;j++){const v=cloth[3*tris[t+k]+j];lo[j]=min(lo[j],v);hi[j]=max(hi[j],v)}
  for(let x=at(lo[0]);x<=at(hi[0]);x++)for(let y=at(lo[1]);y<=at(hi[1]);y++)for(let z=at(lo[2]);z<=at(hi[2]);z++){
   const k=key(x,y,z)
   if(!cells.has(k))cells.set(k,[])
   cells.get(k).push(t)
  }
 }
 const hit=(p,n,far)=>{
  const seen=new Set(),hits=[]
  const e=p.map((v,j)=>v+n[j]*far)
  for(let x=at(min(p[0],e[0]));x<=at(max(p[0],e[0]));x++)for(let y=at(min(p[1],e[1]));y<=at(max(p[1],e[1]));y++)for(let z=at(min(p[2],e[2]));z<=at(max(p[2],e[2]));z++)
   for(const t of cells.get(key(x,y,z))||[]){
    if(seen.has(t))continue
    seen.add(t)
    const [a,b,c]=[0,1,2].map(k=>3*tris[t+k])
    const u=[0,1,2].map(j=>cloth[b+j]-cloth[a+j]),v=[0,1,2].map(j=>cloth[c+j]-cloth[a+j]),r=[0,1,2].map(j=>p[j]-cloth[a+j])
    const q=[n[1]*v[2]-n[2]*v[1],n[2]*v[0]-n[0]*v[2],n[0]*v[1]-n[1]*v[0]],det=u[0]*q[0]+u[1]*q[1]+u[2]*q[2]
    if(Math.abs(det)<1e-12)continue
    const s=(r[0]*q[0]+r[1]*q[1]+r[2]*q[2])/det
    if(s<0||s>1)continue
    const w=[r[1]*u[2]-r[2]*u[1],r[2]*u[0]-r[0]*u[2],r[0]*u[1]-r[1]*u[0]],k=(n[0]*w[0]+n[1]*w[1]+n[2]*w[2])/det
    if(k<0||s+k>1)continue
    const l=(v[0]*w[0]+v[1]*w[1]+v[2]*w[2])/det
    if(l>1e-5&&l<=far)hits.push(l)
   }
  return hits.sort((a,b)=>a-b)
 }
 const out={},cover=skin.map(({p,n},i)=>d.group[i]?hit(p,n,.12):[])
 for(const [i,{p,n}] of skin.entries()){
  const g=d.group[i]
  if(!g)continue
  const over=cover[i],r=out[g]??={skin:0,poke:0,deep:0,cover:0,air:0,wide:0}
  r.skin++
  if(over.length){r.cover++;r.air+=over[0];r.wide=max(r.wide,over[0])}
  else if(d.near[i].filter(k=>cover[k].length).length>d.near[i].length*.6){
   // Bare skin amid covered skin, with cloth just beneath it.
   const under=hit(p,n.map(v=>-v),.03)
   if(under.length){r.poke++;r.deep=max(r.deep,under.at(-1));if(process.env.FIT_WHERE)(d.where??=[]).push([g,...d.v[i].pos.map(v=>+v.toFixed(2)),+under[0].toFixed(3),+under.at(-1).toFixed(3)])}
  }
 }
 return out
}
const clips=['rest00','run01','run05','run09','run13','walk02','walk06','walk10','walk14','cast04','cast08','jump06','ride03']
export function inspect(job,poses){
 const d=dress(job),n=job.name.match(/(\d)$/),rig=poses&&!('npc' in job.actor)&&!job.actor.type&&poses['hero'+n[1]]
 const report={rest:measure(d)}
 if(d.where)console.log(job.name+'\n'+d.where.map(w=>w.join(' ')).sort().join('\n'))
 if(rig)for(const c of clips)if(rig[c])report[c]=measure(d,rig[c].slice(0,30).map(m=>[...m]))
 return report
}

if(!isMainThread){
 const poses=workerData.file&&JSON.parse(readFileSync(workerData.file,'utf8'))
 const only=workerData.only,jobs=outfits().filter(j=>!only||j.name.match(only)).filter((_,i)=>i%workerData.count===workerData.lane)
 parentPort.postMessage(jobs.map(j=>[j.name,inspect(j,poses)]))
}else if(process.argv[1]===fileURLToPath(import.meta.url)){
 const file=process.argv.slice(2).find(s=>s.endsWith('.json')),only=process.argv.find(s=>s.startsWith('--only='))?.slice(7)
 const count=min(8,availableParallelism()-1)
 const lanes=await Promise.all(Array.from({length:count},(_,lane)=>new Promise((done,fail)=>{
  const w=new Worker(new URL(import.meta.url),{workerData:{lane,count,file,only}})
  w.on('message',done);w.on('error',fail)
 })))
 const all=lanes.flat(),area={},worst=[]
 for(const [name,report] of all)for(const [clip,groups] of Object.entries(report))for(const [g,r] of Object.entries(groups)){
  const kind=clip==='rest'?'rest':'moving',s=(area[g]??={})[kind]??={skin:0,poke:0,deep:0,cover:0,air:0,wide:0}
  for(const k of ['skin','poke','cover','air'])s[k]+=r[k]
  s.deep=max(s.deep,r.deep);s.wide=max(s.wide,r.wide)
  if(r.poke)worst.push([r.poke,r.deep,name,clip,g])
 }
 console.log(all.length+' outfits')
 for(const [g,kinds] of Object.entries(area).sort())console.log(g.padEnd(14),Object.entries(kinds).map(([k,r])=>`${k}: ${String(r.poke).padStart(5)} of ${String(r.skin).padStart(6)} through, deepest ${r.deep.toFixed(3)}, air ${(r.air/max(1,r.cover)).toFixed(3)} (max ${r.wide.toFixed(3)})`).join('   '))
 const total=worst.reduce((n,[k])=>n+k,0)
 console.log('through in all:',total)
 if(process.argv.includes('--worst'))for(const w of worst.sort((a,b)=>b[0]-a[0]).slice(0,30))console.log(w.join('  '))
}
