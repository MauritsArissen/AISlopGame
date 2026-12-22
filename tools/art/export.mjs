// Offline art compiler for the native client. The executable contains cooked
// geometry, world definitions and recordings. No JS engine ships with it.
import {readFileSync,writeFileSync,readdirSync,mkdirSync} from 'node:fs'
import {join,resolve,dirname,relative} from 'node:path'
import {fileURLToPath} from 'node:url'
import {deflateRawSync} from 'node:zlib'
import {checkArtwork} from './icons.mjs'
import {necklace,signet} from './models/people/jewelry.mjs'
import {luggage,arrows,carrier} from './models/people/luggage.mjs'
import {armament} from './models/people/callings.mjs'
import {bodyBind} from './models/people/body.mjs'
import {costume,equipment} from './models/hero.mjs'
import {wildlife} from './models/wild/index.mjs'
import {companion} from './models/company.mjs'
import {horseBind} from './models/destrier.mjs'
import {charger,pasture} from './models/stable.mjs'
import {workshop} from './models/workshop.mjs'
import {pick,fishingRod,sickle} from './models/trades.mjs'
import {orders} from './models/people/orders.mjs'
import {wardrobe} from './models/head.mjs'
import {styles} from '../../shared/appearance.mjs'
import {identity} from './models/people/identity.mjs'
import {localTree} from './world/biomes.mjs'
import {oak,spruce,rockModel,grass} from './world/landscape.mjs'
import {stronghold} from './world/citadels.mjs'
import {pageant} from './world/pageant.mjs'
import {gardenArt} from './world/gardens.mjs'
import {gallery} from './world/galleries.mjs'
import {monument} from './world/monuments.mjs'
import {floor,upper,wall,soffit} from './world/homes.mjs'
import {furnishing} from './world/woodwork.mjs'
import {landing} from './world/bellhaven/landing.mjs'
import {courtyard} from './world/bellhaven/yards.mjs'
import {carillon,firstBell,hand} from './world/bellhaven/carillon.mjs'
import {structure,sails} from './world/structures.mjs'
import {district,localTower,trim} from './world/skyline.mjs'
import {trails} from './world/trails.mjs'
import {landGrid} from './world/land-grid.mjs'
import {localSurvey} from './world/bellhaven/chart.mjs'
import {cartography} from './world/cartography.mjs'
import {habitats} from './world/habitats.mjs'
import {campsite} from './world/camps.mjs'
import {market,marketProp} from './world/market.mjs'
import {relic,waystone} from './world/relics.mjs'
import {geometry} from './render/packing.mjs'
import {resource} from './world/resources.mjs'
import {stall} from './world/stalls.mjs'
import {viaduct} from './world/viaduct.mjs'
import {details,crossing} from './world/props.mjs'
import * as world from '../../shared/world.mjs'
import * as rules from '../../shared/classes.mjs'
import * as content from '../../shared/content.mjs'
import {pathsByClass} from '../../shared/spellbook.mjs'
import {bonuses} from '../../shared/catalog/vestments.mjs'
import {guilds,barding} from '../../shared/catalog/guilds.mjs'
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
put('item-art',Buffer.from(JSON.stringify(checkArtwork(content.items,rules.buffs))))
const fixtures=new Map()
let triangles=0
function mesh(name,m){
 if(m.lamps?.length)fixtures.set(name,m.lamps)
 if(!m.idx.length||m.v.length%14||!m.v.every(Number.isFinite))throw Error('Bad mesh '+name)
 const v=Buffer.from(Float32Array.from(m.v).buffer)
 triangles+=m.idx.length/3
 put('mesh/'+name,geometry(v,m.idx),true)
}
wardrobe(mesh)
const rigs={}
for(let i=0;i<8;i++){
 const a={c:i%4,style:i>>2}
 rigs[i]=identity(a)
 for(const [j,fit] of [3,2,0].entries())if(a.c===fit)for(const slot of ['chest','shirt']){
  mesh(i+'/'+slot+'/homespun'+(j+4),costume({...a,dye:['713165','1a807c','9d4432'][j],gear:{shirt:'homespun'}},slot))
 }
 for(const shirt of equipment.shirt.slice(1))mesh(i+'/chest/'+shirt,costume({...a,gear:{shirt}},'chest'))
 for(const [slot,list] of Object.entries(equipment))for(const item of list){
  // Identical costume pieces shared by both styles need only one copy.
  if(i>=4&&slot==='weapon')continue
  const gear=item==='base'?{}:{[slot]:item}
  mesh(i+'/'+slot+'/'+item,costume({...a,gear},slot))
 }
}
for(const [id,item] of Object.entries(content.items)){
 if(item.slot==='weapon'&&item.c>=4){
  const tier=item.sheet==='relics'?3+item.icon%4:item.icon%4
  mesh(item.c+'/weapon/'+(['starter','dawn','star'][tier]||id),armament(item.c,tier))
 }
 if(item.sheet==='armory')mesh(item.c+'/weapon/'+id,costume({c:item.c,gear:{weapon:id}},'weapon'))
 if(item.slot==='ring')mesh('ring/'+id,signet(id))
 if(item.slot==='charm')for(const fit of equipment.chest)mesh('charm/'+fit+'/'+id,necklace(id,fit))
}
mesh('carrier/loops',carrier())
for(const fit of ['light','cloak']){
 const over=fit==='cloak'
 mesh('carrier/'+fit,carrier(over))
 for(const [id,item] of Object.entries(content.items)){
  if(item.slot==='bag')mesh('bag/'+fit+'/'+id,luggage(id,over))
 }
 mesh('arrows/'+fit+'/strapped',arrows(null,over))
 mesh('arrows/'+fit+'/packed',arrows('pack',over))
}
for(const {face,c} of [...world.npcs,...world.couriers,...world.walkers]){
 if(rigs[face])continue
 const a={c,npc:face}
 rigs[face]=identity(a)
 mesh('npc/'+face,costume(a))
}
const pivots={}
function rigAnimal(id,family){
 const body=wildlife(id,family)
 mesh(id,body.mesh)
 pivots[id]=body.joints
 put('bind/'+id,Buffer.from(JSON.stringify(body.bind)),true)
 const o=guilds.find(o=>o.species===id)
 if(o){
  const dressed=[12,13,18].includes(family)?wildlife(id,family,true).mesh:body.mesh
  mesh('friend/'+o.friend,companion(dressed,id))
 }
}
for(const [id,[,family]] of Object.entries(world.beasts))if(!orders[id])rigAnimal(id,family)
rigAnimal('spirit',12)
mesh('horse',charger())
for(const coat of new Set(world.paddock.map(p=>p.coat)))mesh('pasture/'+coat,pasture(coat))
for(const {id} of barding)mesh('horse/'+id,charger(id))
put('bind/horse',Buffer.from(JSON.stringify(horseBind())),true)
for(const type of Object.keys(orders)){
 const a={c:4,type}
 rigs[type]=identity(a)
 mesh(type,costume(a))
}
for(const [id,rig] of Object.entries(rigs)){
 put('bind/'+id,Buffer.from(JSON.stringify(bodyBind({...rig,foe:!!rig.type}))),true)
}
for(const type of Object.keys(world.beasts))if(!index['mesh/'+type])throw Error('Missing enemy '+type)
for(let i=0;i<4;i++)for(let lod=0;lod<2;lod++){
 mesh('oak/'+i+'/'+lod,oak(i,!!lod))
 for(const region of [14,15,16])mesh('regional/'+region+'/'+i+'/'+lod,localTree(region,i,!!lod))
 mesh('pine/'+i+'/'+lod,spruce(i,!!lod))
}
for(let lod=0;lod<2;lod++)mesh('oak/4/'+lod,oak(4,!!lod))
for(let i=0;i<2;i++){
 mesh('rock/'+i,rockModel(i));mesh('grass/'+i,grass(!!i))
}
mesh('tool/pick',pick())
mesh('tool/rod',fishingRod())
mesh('tool/sickle',sickle())
for(const [tool,m] of Object.entries(workshop()))mesh('tool/'+tool,m)
mesh('market',market())
mesh('crossing',crossing())
mesh('waystone',waystone())
mesh('sails',sails())
for(const [kind,trade] of Object.entries(content.trades))mesh('node/'+kind,resource(kind,trade))
const buildings=[{kind:'market',name:'market',x:0,z:0,y:0,yaw:0}]
for(const b of world.bridges){
 if(b.stone)viaduct(b,(name,model,x,z,yaw)=>{
  mesh(name,model)
  buildings.push({name,kind:'bridge',x,z,y:0,yaw})
 })
 else buildings.push({name:'crossing',kind:'bridge',x:b.x,z:b.z,y:0,yaw:b.alongZ?-Math.PI*.5:0})
}
for(const {x,z} of world.waystones)buildings.push({name:'waystone',kind:'waystone',x,z,y:world.ground(x,z),yaw:Math.atan2(-x,-z)})
for(const {x,z,kind,region,yaw} of world.scenery){
 const name='camp/'+kind+(Object.hasOwn(habitats,kind)||['glass','jaws','hiveyard','orchard','starcap'].includes(kind)?'':'/'+region)
 if(!index['mesh/'+name])mesh(name,campsite(kind,region))
 buildings.push({name,kind:'camp',x,z,y:world.ground(x,z),yaw})
}
for(const {x,z,form} of world.landmarks){
 if(!form)continue
 const local=['washing','ballot','satchel','spring'].includes(form)
 if(!index['mesh/relic/'+form])mesh('relic/'+form,local?campsite(form,world.zone(x,z)):relic(form))
 buildings.push({kind:'relic',name:'relic/'+form,x,z,y:world.ground(x,z),yaw:Math.atan2(-x,-z)})
}
function instance(name,kind,x,z,y,yaw,build,extra={}){
 if(!index['mesh/'+name])mesh(name,build())
 buildings.push({name,kind,x,z,y,yaw,...extra})
}
details(instance)
for(const spec of world.siege){
 const {kind,x,z,q,w,d,height}=spec
 instance(['stronghold',kind,w,d,height].join('/'),kind,x,z,world.ground(x,z),q*Math.PI/2,()=>stronghold(spec))
}
for(const spec of world.markets){
 const {id,x,z,q}=spec
 instance('market/'+id,'stall',x,z,world.ground(x,z),q*Math.PI/2,()=>stall(spec))
}
for(const [kind,x,z,,,,q] of world.furniture){
 const name='grounds/'+kind
 if(!index['mesh/'+name]){
  const m=courtyard(kind)??marketProp(kind)
  if(!m)continue
  mesh(name,m)
 }
 buildings.push({name,kind:'civic',x,z,y:world.ground(x,z),yaw:q*Math.PI/2})
}
for(const spec of world.civic){
 const {kind,town,x,z,q}=spec
 const build=['regatta','netrack','woodcarver','armour','playhouse'].includes(kind)?pageant:gardenArt
 const district=['rose','silk','lion','arbor','reed','fox'].includes(town)?town:'valley'
 const mark=kind==='regatta'?Number(x>0):kind==='woodcarver'?Number(x<-410):''
 instance(['civic',district,kind,mark].join('/'),'civic',x,z,world.ground(x,z),q*Math.PI/2,()=>build(spec))
}
instance('quay/landing','quay',world.quay.x,world.quay.z,world.quay.level,0,landing)
for(const spec of world.terraces){
 const {id,x0,x1,z0,z1,base}=spec
 instance('gallery/'+id,'gallery',(x0+x1)/2,(z0+z1)/2,base,0,()=>gallery(spec))
}
for(const spec of world.monuments){
 const {kind,x,z,yaw,w,height}=spec
 instance(['monument',kind,w,height].join('/'),kind,x,z,world.ground(x,z),yaw,()=>monument(spec))
}
function interior(room){
 const {x,z,w,d,q,id,town,kind,roof,use}=room
 const y=world.ground(x,z),yaw=q*Math.PI/2
 const name=[town,kind,w,d,room.plot||'town'].join('/')
 instance('soffit/'+name,'ceiling',x,z,y,yaw,()=>soffit(room),{room:id})
 instance('floor/'+name,'floor',x,z,y,yaw,()=>floor(room),{room:id})
 instance('upper/'+name+'/'+roof+'/'+(use==='kitchen'?'hearth':'plain'),'upper',x,z,y,yaw,()=>upper(room),{room:id})
 for(let i=0;i<4;i++){
  const angle=(q+i)*Math.PI/2,nx=Math.sin(angle),nz=Math.cos(angle)
  const depth=i%2?w:d,width=i%2?d:w
  const side=[town,kind,width,i===0?use:i===2&&room.plot?'back':'rear',room.plot||'town'].join('/')
  instance('wall/'+side,'wall',x+nx*depth/2,z+nz*depth/2,y,angle,
   ()=>wall({...room,w:width},!i,i===2),{room:id,wall:[nx,nz]})
 }
 for(const a of room.furnishings){
  const key=a.name+(['hearth','bed'].includes(a.name)?'/'+town:'')
  instance('furnishing/'+key,'furnishing',a.x,a.z,y+.022,(q+a.turn)*Math.PI/2,()=>furnishing(a.name,town),{room:id})
 }
}
for(const spec of world.buildings){
 const [kind,x,z,q,w,d,roof]=spec
 if(kind==='belfry'){
  const yaw=q*Math.PI/2,y=world.ground(x,z)
  instance('bells/crossing',kind,x,z,y,yaw,carillon)
  instance('bells/voice','clapper',x,z,y+13.18,yaw,firstBell)
  for(const s of [-1,1])for(const part of ['minute','hour']){
   const dist=s*(part==='hour'?3.88:3.98)
   instance('bells/'+part,part,x+Math.sin(yaw)*dist,z+Math.cos(yaw)*dist,y+16.635,yaw+(s<0?Math.PI:0),()=>hand(part==='hour'))
  }
  continue
 }
 if(kind==='well')continue
 const room=world.roomAt(x,z)
 if(room){interior(room);continue}
 if(kind==='stall')continue
 const style=district(spec,world.settlements)
 const special=kind==='tower'&&style
 const name=special?'tower/'+style:[kind,w,d,roof].join('/')
 if(!index['mesh/'+name])mesh(name,(special&&localTower(style))||structure(spec))
 const base={name,kind,x,z,y:world.ground(x,z)-.069,yaw:q*Math.PI/2}
 buildings.push(base)
 if(style&&!special){
  const detail='trim/'+style+'/'+name
  if(!index['mesh/'+detail]){
   const dress=trim(spec,style)
   if(dress)mesh(detail,dress)
  }
  if(index['mesh/'+detail])buildings.push({...base,kind:'eaves',name:detail})
 }
}
function terrainGrid(){
 const buffer=landGrid()
 put('terrain',buffer,true)
 put('trails',trails(),true)
 put('art/chart',cartography(buffer),true)
 put('art/bellhaven',localSurvey(),true)
}
terrainGrid()
const {CLASSES,VERSION,slots,colors,qualities,levelCap,xpFor}=rules
const {items,trades,recipes,quests,objective}=content
const {water,trees,rocks,blocks,zones,npcs,landmarks,nodes,spawns,beasts,roads}=world
for(const q of Object.values(quests))q.labels=q.objectives.map(objective)
// Map pins sit at an actual spawn, even if a ridge displaced the whole camp.
let firstSpawn=0
const camps=world.camps.map(({type,x,z,count})=>{
 const sites=spawns.slice(firstSpawn,firstSpawn+count)
 firstSpawn+=count
 if(sites.some(a=>a.type!==type))throw Error('Incorrect camp grouping '+type)
 const camp=sites.sort((a,b)=>Math.hypot(x-a.x,z-a.z)-Math.hypot(x-b.x,z-b.z))[0]
 return {...camp,boss:world.bosses.includes(type)}
})
const lights=[]
for(const {name,x,y,z,yaw,kind,room} of buildings){
 const c=Math.cos(yaw),s=Math.sin(yaw)
 for(const {pos:[u,h,v],...lamp} of fixtures.get(name)??[]){
  const interior=kind==='furnishing'||kind==='ceiling'
  lights.push({...lamp,pos:[x+c*u+s*v,y+h,z+c*v-s*u],room:interior?room:0})
 }
}
import {districts} from '../../shared/world/highroads.mjs'
const [,bellX,bellZ]=world.buildings.find(([kind])=>kind==='belfry')
const anvils=[
 ...world.furniture.filter(([k])=>k==='anvil').map(([,x,z])=>[x,z]),
 ...world.rooms.flatMap(r=>r.furnishings.filter(p=>p.name==='anvil').map(p=>[p.x,p.z]))
]
const data={
 paddock:world.paddock.map(({x,z,q,size,coat})=>({x,z,yaw:q*Math.PI/2,size,mesh:'pasture/'+coat})),
 districts,lights,roofs:world.roofs,bell:[bellX,bellZ],anvils,
 version:VERSION,styles,paths:pathsByClass,classes:CLASSES.map(({skills,...info})=>info),
 cap:levelCap,xp:Array.from({length:levelCap+1},(_,l)=>xpFor(l)),
 slots,colors,qualities,actor_fields:actorFields,items,trades,guilds,barding,bonuses,recipes,quests,quest_drops:content.questDrops,searches:content.searches,guaranteed_drops:content.guaranteedDrops,chance_drops:content.chanceDrops,
 platforms:world.platforms.map(({t,x,z,w,d,stairs})=>{
  const pitch=stairs?t.rise/t.run:0
  return {x,z,w,d,y:t.base+t.rise*(stairs?.5:1),dx:pitch*t.dx,dz:pitch*t.dz}
 }),
 venues:world.rooms.map(r=>r.title||''),arrival:[world.start.x,world.start.z],bounds:world.bounds,regions:world.regions,bridges:world.bridges,grades:world.grades,water,deep_water:world.deepWater,buildings,rooms:world.rooms.map(({id,x,z,w,d,door,axis,ceiling})=>({id,x,z,w,d,door,axis,ceiling:world.ground(x,z)+ceiling})),blocks,trees,rocks,npcs,landmarks,nodes,spawns,beasts,zones,roads,rigs,pivots,
 walkers:world.walkers.map(({stops,pace,...n})=>n),
 camps,couriers:world.couriers.map(({stops,...n})=>({...n,stops:stops.filter(([, ,wait])=>wait>=7).map(([x,z])=>[x,z])})),
 skins:world.skins||{},waystones:world.waystones.map(s=>({...s,region:world.zone(s.x,s.z)})),buffs:rules.buffs||{}
}
put('rules',Buffer.from(JSON.stringify(data)),true)
const assets=join(root,'client/assets')
for(const f of readdirSync(assets,{recursive:true}).sort()){
 if(!/\.(ogg|png)$/i.test(f)||/chimevale\.png|faces\.png/.test(f))continue
 put(f.replaceAll('\\','/'),readFileSync(join(assets,f)))
}
const directory=Buffer.from(JSON.stringify(index))
const header=Buffer.alloc(8)
header.write('EC03')
header.writeUInt32LE(directory.length,4)
mkdirSync(dirname(output),{recursive:true})
writeFileSync(output,Buffer.concat([header,directory,...chunks]))
console.log('Compiled',Object.keys(index).length,'assets,',triangles,'mesh triangles,',(size/1048576).toFixed(2),'MiB')
