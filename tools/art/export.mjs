// Offline art compiler for the native client. The executable contains cooked
// geometry, world definitions and recordings. No JS engine ships with it.
import {readFileSync,writeFileSync,readdirSync,mkdirSync} from 'node:fs'
import {join,resolve,dirname,relative} from 'node:path'
import {fileURLToPath} from 'node:url'
import {deflateRawSync} from 'node:zlib'
import {costume,equipment} from './models/hero.mjs'
import {animal} from './models/fauna.mjs'
import {identity} from './models/people/identity.mjs'
import {oak,spruce,rockModel,grass,mountains} from './world/landscape.mjs'
import {structure,sails} from './world/structures.mjs'
import {cartography,extent} from './world/cartography.mjs'
import {market} from './world/market.mjs'
import {relic,waystone} from './world/relics.mjs'
import {Mesh} from './render/mesh.mjs'
import {details,resource,crossing,stand} from './world/props.mjs'
import * as world from '../../shared/world.mjs'
import * as rules from '../../shared/classes.mjs'
import * as content from '../../shared/content.mjs'
import {spellbooks,talentTrees} from '../../shared/spellbook.mjs'
import {actorFields} from '../../shared/protocol.mjs'

const root=fileURLToPath(new URL('../../',import.meta.url))
const output=resolve(process.argv[2]||join(root,'target','everchime.pak'))
const index={},chunks=[]
let size=0
function put(id,data,zip=false){
 if(Object.hasOwn(index,id))throw Error('Duplicate asset '+id)
 const chunk=zip?deflateRawSync(data,{level:4}):data
 index[id]=[size,chunk.length,zip?data.length:0]
 chunks.push(chunk);size+=chunk.length
}
let triangles=0
function mesh(name,m){
 if(!m.idx.length||m.v.length%14||!m.v.every(Number.isFinite)||m.idx.some(i=>i<0||i>=m.v.length/14))throw Error('Bad mesh '+name)
 const v=Buffer.from(Float32Array.from(m.v).buffer)
 const idx=Buffer.from(Uint32Array.from(m.idx).buffer)
 triangles+=m.idx.length/3
 const header=Buffer.alloc(4)
 header.writeUInt32LE(v.length)
 put('mesh/'+name,Buffer.concat([header,v,idx]),true)
}
const rigs={}
for(let i=0;i<8;i++){
 const a={c:i%4,style:i>>2}
 rigs[i]=identity(a)
 for(const shirt of equipment.shirt.slice(1))mesh(i+'/chest/'+shirt,costume({...a,gear:{shirt}},'chest'))
 for(const [slot,list] of Object.entries(equipment))for(const item of list){
  // Identical costume pieces shared by both styles need only one copy.
  if(i>=4&&slot!=='head'&&slot!=='shirt'&&slot!=='hands'&&slot!=='chest')continue
  const gear=item==='base'?{}:{[slot]:item}
  mesh(i+'/'+slot+'/'+item,costume({...a,gear},slot))
 }
}
for(const {face,c} of world.npcs){
 if(rigs[face])continue
 const a={c,npc:face}
 rigs[face]=identity(a)
 mesh('npc/'+face,costume(a))
}
for(const type of ['horse','wolf','dire','spirit','boar','alpha'])mesh(type,animal(type))
for(const type of ['guard','shade','cantor','king']){
 const a={c:4,type}
 rigs[type]=identity(a)
 mesh(type,costume(a))
}
for(let i=0;i<4;i++)for(let lod=0;lod<2;lod++){
 mesh('oak/'+i+'/'+lod,oak(i,!!lod))
 mesh('pine/'+i+'/'+lod,spruce(i,!!lod))
}
for(let i=0;i<2;i++){
 mesh('rock/'+i,rockModel(i));mesh('grass/'+i,grass(!!i))
}
mesh('mountains',mountains())
mesh('town',details())
mesh('market',market())
mesh('crossing',crossing())
mesh('waystone',waystone())
const merchant=new Mesh()
stand(merchant)
mesh('stall',merchant)
mesh('sails',sails())
for(const k of Object.keys(content.trades))mesh('node/'+k,resource(k))
const buildings=[{kind:'market',name:'market',x:0,z:0,y:0,yaw:0}]
for(const {x,z,alongZ} of world.bridges)buildings.push({name:'crossing',kind:'bridge',x,z,y:0,yaw:alongZ?-Math.PI*.5:0})
for(const {x,z} of world.waystones)buildings.push({name:'waystone',kind:'waystone',x,z,y:world.ground(x,z),yaw:Math.atan2(-x,-z)})
for(const {x,z,form} of world.landmarks){
 if(!form)continue
 if(!index['mesh/relic/'+form])mesh('relic/'+form,relic(form))
 buildings.push({kind:'relic',name:'relic/'+form,x,z,y:world.ground(x,z),yaw:Math.atan2(-x,-z)})
}
for(const spec of world.buildings){
 const [kind,x,z,q,w,d,roof]=spec
 if(kind==='well')continue
 if(kind==='stall'){
  buildings.push({name:'stall',kind,x,z,y:world.ground(x,z),yaw:q*Math.PI/2});continue
 }
 const name=[kind,w,d,roof].join('/')
 if(!index['mesh/'+name])mesh(name,structure(spec))
 buildings.push({name,kind,x,z,y:world.ground(x,z)-.069,yaw:q*Math.PI/2})
}
function terrainGrid(){
 const {ground,height,zone,bridge,pathDistance,smooth,clamp,limit,river}=world
 const {max,hypot,sin,cos,abs}=Math
 const radius=Math.ceil((limit+34)/24)*24
 const width=radius*2+1
 const buffer=Buffer.alloc(width*width*12)
 let k=0
 for(let z=-radius;z<=radius;z++)for(let x=-radius;x<=radius;x++){
  const y=ground(x,z),cell=zone(x,z)
  const town=world.paving?.(x,z)??1-smooth(15,24,hypot(x,z-3))
  const path=pathDistance(x,z)+.19*sin(.85*x+z*1.1)+.09*cos(2.4*z)
  const paved=1-smooth(1.13+town*.88,2.52+town*.86,path)
  const center=1-smooth(5.4,8.2,hypot(x,z-3))
  const dirt=max(paved,center,world.shoreline(x,z)<10?1-smooth(-.2,.46,y):0)
  const crag=world.crag?.(x,z)??max(smooth(32,86,x)*.7,smooth(-48,-81,z)*.92,smooth(96,133,hypot(x,z)))
  buffer.writeFloatLE(y,k)
  buffer.writeFloatLE(height(x,z),k+4)
  buffer[k+8]=Math.round(255*clamp(dirt,0,1))
  buffer[k+9]=Math.round(255*clamp(town,0,1))
  buffer[k+10]=Math.round(255*clamp(crag,0,1))
  buffer[k+11]=cell+(bridge(x,z)?128:0)
  k+=12
 }
 put('terrain',buffer,true)
 put('art/chart',cartography(buffer,radius),true)
 return radius
}
const {CLASSES,VERSION,slots,colors,qualities,levelCap,xpFor}=rules
const {items,trades,recipes,quests,objective}=content
const {water,trees,rocks,limit,blocks,zones,npcs,landmarks,nodes,spawns,beasts,roads}=world
for(const q of Object.values(quests))q.labels=q.objectives.map(objective)
const data={
 version:VERSION,spellbooks,trees_of_talents:talentTrees,classes:CLASSES.map(({skills,...info})=>info),
 cap:levelCap,xp:Array.from({length:levelCap+1},(_,l)=>xpFor(l)),
 slots,colors,qualities,actor_fields:actorFields,items,trades,recipes,quests,
 extent,radius:terrainGrid(),grades:world.grades,water,limit,buildings,blocks,trees,rocks,npcs,landmarks,nodes,spawns,beasts,zones,roads,rigs,
 skins:world.skins||{},waystones:world.waystones||[],buffs:rules.buffs||{}
}
put('rules',Buffer.from(JSON.stringify(data)),true)
const assets=join(root,'client/assets')
for(const f of readdirSync(assets,{recursive:true}).sort()){
 if(!/\.(ogg|png)$/i.test(f)||/chimevale\.png|faces\.png/.test(f))continue
 put(f.replaceAll('\\','/'),readFileSync(join(assets,f)))
}
const directory=Buffer.from(JSON.stringify(index))
const header=Buffer.alloc(8)
header.write('EC02')
header.writeUInt32LE(directory.length,4)
mkdirSync(dirname(output),{recursive:true})
writeFileSync(output,Buffer.concat([header,directory,...chunks]))
console.log('Compiled',Object.keys(index).length,'assets,',triangles,'mesh triangles,',(size/1048576).toFixed(2),'MiB')

