// The list of everything in the art pack. export.mjs runs it on several
// threads at once. All of them walk the same list and build whatever they
// claim first, so the pack never depends on how many took part.
import * as tollgrave from '../../shared/world/tollgrave.mjs'
import {door,yard} from '../../shared/world/lychgate.mjs'
import {vaultPieces,smallBell} from './world/vault.mjs'
import {distant} from './render/distance.mjs'
import {readFileSync,writeFileSync,readdirSync,mkdirSync,openSync,writeSync,closeSync} from 'node:fs'
import {join,resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {availableParallelism} from 'node:os'
import {pack,bind} from './blocks.mjs'
import {checkArtwork} from './icons.mjs'
import {necklace,signet} from './models/people/jewelry.mjs'
import {luggage,arrows,carrier,fits} from './models/people/luggage.mjs'
import {armament} from './models/people/callings.mjs'
import {bodyBind} from './models/people/body.mjs'
import {costume,equipment} from './models/hero.mjs'
import {wildlife} from './models/wild/index.mjs'
import {breeds,flock} from '../../shared/world/livestock.mjs'
import {neutral} from '../../shared/world/tempers.mjs'
import {wights,shapes,callers} from '../../shared/guises.mjs'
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
import {oak,spruce,rockModel,grass,undergrowth,plant} from './world/landscape.mjs'
import {stronghold} from './world/citadels.mjs'
import {pageant} from './world/pageant.mjs'
import {gardenArt} from './world/gardens.mjs'
import {gallery} from './world/galleries.mjs'
import {monument} from './world/monuments.mjs'
import {outbuilding,rotor} from './world/outbuildings/index.mjs'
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
import {pathsByClass,arsenal,allowance,barSlots,rowSlots} from '../../shared/spellbook.mjs'
import {bonuses} from '../../shared/catalog/vestments.mjs'
import {guilds,barding} from '../../shared/catalog/guilds.mjs'
import {actorFields} from '../../shared/protocol.mjs'
import {districts} from '../../shared/world/highroads.mjs'
import {localPoint} from '../../shared/world/plan.mjs'

const root=fileURLToPath(new URL('../../',import.meta.url))

export async function compile({lane,claims,others,output}){
const main=!!others
const order=[],listed=new Set(),built=new Map(),groups=new Map()
// Work on one body or landscape stays on the thread that began it. Pieces of
// the same group follow each other there and may share what they computed.
function mine(group){
 if(!groups.has(group))groups.set(group,groups.size)
 const slot=groups.get(group)
 if(slot>=claims.length)throw Error('Too many art jobs')
 const owner=Atomics.compareExchange(claims,slot,0,lane)
 return !owner||owner===lane
}
function list(id,group,make){
 if(listed.has(id))throw Error('Duplicate asset '+id)
 listed.add(id);order.push(id)
 if(mine(group))built.set(id,make())
}
function put(id,make,{group=id}={}){
 list(id,group,()=>({chunk:make()}))
}
const json=make=>()=>Buffer.from(JSON.stringify(make()))
function mesh(name,make,group=name){
 list('mesh/'+name,group,()=>{
  const m=make()
  if(!m.idx.length||m.v.length%14||!m.v.every(Number.isFinite))throw Error('Bad mesh '+name)
  return {chunk:geometry(m.v,m.idx),triangles:m.idx.length/3,lamps:m.lamps}
 })
}
const has=name=>listed.has('mesh/'+name)
// The longest jobs come first. Nobody should wait for them at the end.
let grid
put('terrain',()=>grid=landGrid(),{group:'land'})
put('trails',trails)
put('art/chart',()=>cartography(grid),{group:'land'})
put('art/bellhaven',localSurvey)
put('item-art',json(()=>checkArtwork(content.items,{...rules.buffs,...rules.marks},[...arsenal,...pathsByClass.flat(2).flatMap(p=>[p,...p.resource?[p.resource]:[],...p.spells,...p.tree.flatMap(n=>n.options||[n])])])))
wardrobe(mesh)
const rigs={}
for(let i=0;i<8;i++){
 const a={c:i%4,style:i>>2}
 rigs[i]=identity(a)
 // Shadehands share the archer's body in a shirt of their own colour.
 if(a.c===3)for(const slot of ['chest','shirt']){
  mesh(i+'/'+slot+'/homespun4',()=>costume({...a,dye:'713165',gear:{shirt:'homespun'}},slot),'hero'+i)
 }
 for(const shirt of equipment.shirt.slice(1))mesh(i+'/chest/'+shirt,()=>costume({...a,gear:{shirt}},'chest'),'hero'+i)
 for(const [slot,list] of Object.entries(equipment))for(const item of list){
  // Identical costume pieces shared by both styles need only one copy.
  if(i>=4&&slot==='weapon')continue
  const gear=item==='base'?{}:{[slot]:item}
  mesh(i+'/'+slot+'/'+item,()=>costume({...a,gear},slot),'hero'+i)
 }
}
for(const [id,item] of Object.entries(content.items)){
 if(item.slot==='weapon'&&['implements','relics'].includes(item.sheet)){
  // Knives, tideforks and kiln mauls, whichever class carries them today.
  const kind=4+(item.icon>>2),tier=item.sheet==='relics'?3+item.icon%4:item.icon%4
  mesh(kind+'/weapon/'+(['starter','dawn','star'][tier]||id),()=>armament(kind,tier))
 }
 if(item.sheet==='armory')mesh(item.c+'/weapon/'+id,()=>costume({c:item.c,gear:{weapon:id}},'weapon'))
 if(item.slot==='ring')mesh('ring/'+id,()=>signet(id))
 if(item.slot==='charm')for(const fit of equipment.chest)mesh('charm/'+fit+'/'+id,()=>necklace(id,fit))
}
mesh('carrier/loops',()=>carrier())
for(const fit of Object.keys(fits)){
 mesh('carrier/'+fit,()=>carrier(fit))
 for(const [id,item] of Object.entries(content.items)){
  if(item.slot==='bag')mesh('bag/'+fit+'/'+id,()=>luggage(id,fit))
 }
 mesh('arrows/'+fit+'/strapped',()=>arrows(null,fit))
 mesh('arrows/'+fit+'/packed',()=>arrows('pack',fit))
}
for(const {face,c} of [...world.npcs,...world.couriers,...world.walkers]){
 if(rigs[face])continue
 const a={c,npc:face}
 rigs[face]=identity(a)
 let person
 const sculpt=()=>person??=costume(a)
 mesh('npc/'+face,sculpt)
 // The head keeps twice the detail of a coat.
 mesh('npc/'+face+'/far',()=>distant(sculpt(),joint=>joint===2?.023:.045),'npc/'+face)
}
const animals=[]
function rigAnimal(id,family){
 let body
 const sculpt=()=>body??=wildlife(id,family)
 mesh(id,()=>sculpt().mesh,id)
 put('bind/'+id,json(()=>sculpt().bind),{group:id})
 list('pivots/'+id,id,()=>({value:sculpt().joints}))
 animals.push(id)
 const o=guilds.find(o=>o.species===id)
 if(o)mesh('friend/'+o.friend,()=>companion([12,13,18].includes(family)?wildlife(id,family,true).mesh:sculpt().mesh,id),id)
}
for(const [id,[,family]] of Object.entries(world.beasts))if(!orders[id])rigAnimal(id,family)
for(const [id,[family]] of Object.entries(wights))rigAnimal(id,family)
// Livestock shares the skeletons of the wild. A herd is seen from far off
// more than from close by, so every kind also has a lighter skin.
for(const [id,{family}] of Object.entries(breeds)){
 rigAnimal(id,family)
 mesh(id+'/far',()=>wildlife(id,family,true).mesh,id)
}
mesh('horse',()=>charger())
for(const coat of new Set(world.paddock.map(p=>p.coat)))mesh('pasture/'+coat,()=>pasture(coat))
for(const {id} of barding)mesh('horse/'+id,()=>charger(id))
put('bind/horse',json(()=>horseBind()))
for(const type of Object.keys(orders)){
 const a={c:4,type}
 rigs[type]=identity(a)
 mesh(type,()=>costume(a))
}
for(const [id,rig] of Object.entries(rigs)){
 put('bind/'+id,json(()=>bodyBind({...rig,foe:!!rig.type})))
}
for(const type of Object.keys(world.beasts))if(!has(type))throw Error('Missing enemy '+type)
for(let i=0;i<4;i++)for(let lod=0;lod<2;lod++){
 mesh('oak/'+i+'/'+lod,()=>oak(i,!!lod))
 for(const region of [14,15,16])mesh('regional/'+region+'/'+i+'/'+lod,()=>localTree(region,i,!!lod))
 mesh('pine/'+i+'/'+lod,()=>spruce(i,!!lod))
}
for(let lod=0;lod<2;lod++)mesh('oak/4/'+lod,()=>oak(4,!!lod))
for(let i=0;i<2;i++){
 mesh('rock/'+i,()=>rockModel(i));mesh('grass/'+i,()=>grass(!!i))
 mesh('pebble/'+i,()=>rockModel(i,1))
}
undergrowth.forEach(([name],i)=>mesh('plant/'+name,()=>plant(i)))
mesh('tool/pick',pick)
mesh('tool/rod',fishingRod)
mesh('tool/sickle',sickle)
for(const [tool,m] of Object.entries(workshop()))mesh('tool/'+tool,()=>m)
mesh('market',market)
mesh('crossing',crossing)
mesh('waystone',waystone)
mesh('sails',sails)
for(const [kind,trade] of Object.entries(content.trades))mesh('node/'+kind,()=>resource(kind,trade))
const buildings=[{kind:'market',name:'market',x:0,z:0,y:0,yaw:0}]
for(const b of world.bridges){
 if(b.stone)viaduct(b,(name,model,x,z,yaw)=>{
  mesh(name,()=>model)
  buildings.push({name,kind:'bridge',x,z,y:0,yaw})
 })
 else buildings.push({name:'crossing',kind:'bridge',x:b.x,z:b.z,y:0,yaw:b.alongZ?-Math.PI*.5:0})
}
for(const {x,z} of world.waystones)buildings.push({name:'waystone',kind:'waystone',x,z,y:world.ground(x,z),yaw:Math.atan2(-x,-z)})
for(const {x,z,kind,region,yaw} of world.scenery){
 const name='camp/'+kind+(Object.hasOwn(habitats,kind)||['glass','jaws','hiveyard','orchard','starcap'].includes(kind)?'':'/'+region)
 if(!has(name))mesh(name,()=>campsite(kind,region))
 buildings.push({name,kind:'camp',x,z,y:world.ground(x,z),yaw})
}
for(const {x,z,form} of world.landmarks){
 if(!form)continue
 const local=['washing','ballot','satchel','spring'].includes(form)
 if(!has('relic/'+form))mesh('relic/'+form,()=>local?campsite(form,world.zone(x,z)):relic(form))
 buildings.push({kind:'relic',name:'relic/'+form,x,z,y:world.ground(x,z),yaw:Math.atan2(-x,-z)})
}
function instance(name,kind,x,z,y,yaw,build,extra={}){
 if(!has(name))mesh(name,build)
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
 if(!has(name)){
  const m=courtyard(kind)??marketProp(kind)
  if(!m)continue
  mesh(name,()=>m)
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
for(const spec of world.outbuildings){
 const {kind,town,x,z,q}=spec,y=world.ground(x,z),yaw=q*Math.PI/2
 instance(['works',town,kind].join('/'),'works',x,z,y,yaw,()=>outbuilding(spec))
 const wheel=rotor(spec)
 if(!wheel)continue
 const [u,up,v]=wheel.hub,hub=localPoint(spec,u,v)
 instance(['rotor',town,kind].join('/'),'rotor',hub.x,hub.z,y+up,yaw+wheel.turn,wheel.build,{spin:wheel.spin})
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
vaultPieces(instance)
mesh('vault/bell',smallBell)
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
 if(!has(name))mesh(name,()=>(special&&localTower(style))||structure(spec))
 const base={name,kind,x,z,y:world.ground(x,z)-.069,yaw:q*Math.PI/2}
 buildings.push(base)
 if(style&&!special){
  const detail='trim/'+style+'/'+name
  if(!has(detail)){
   const dress=trim(spec,style)
   if(dress)mesh(detail,()=>dress)
  }
  if(has(detail))buildings.push({...base,kind:'eaves',name:detail})
 }
}
if(!main)return [...built]
for(const share of await others)for(const [id,item] of share)built.set(id,item)
const pivots=Object.fromEntries(animals.map(id=>[id,built.get('pivots/'+id).value]))
const {CLASSES,VERSION,slots,colors,qualities,levelCap,xpFor}=rules
const {items,trades,recipes,quests,objective}=content
const {water,trees,rocks,blocks,npcs,landmarks,nodes,spawns,beasts,roads}=world
const zones=[...world.zones,yard.zone]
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
 for(const {pos:[u,h,v],...lamp} of built.get('mesh/'+name).lamps??[]){
  const interior=kind==='furnishing'||kind==='ceiling'
  lights.push({...lamp,pos:[x+c*u+s*v,y+h,z+c*v-s*u],room:interior?room:0})
 }
}
const [,bellX,bellZ]=world.buildings.find(([kind])=>kind==='belfry')
const anvils=[
 ...world.furniture.filter(([k])=>k==='anvil').map(([,x,z])=>[x,z]),
 ...world.rooms.flatMap(r=>r.furnishings.filter(p=>p.name==='anvil').map(p=>[p.x,p.z]))
]
const data={
 fauna:breeds,flock,wights,shapes,callers,
 paddock:world.paddock.map(({x,z,q,size,coat})=>({x,z,yaw:q*Math.PI/2,size,mesh:'pasture/'+coat})),
 districts,lights,roofs:world.roofs,bell:[bellX,bellZ],anvils,
 version:VERSION,styles,paths:pathsByClass,arsenal,marks:rules.markIds.map(key=>({key,...rules.marks[key]})),bars:[rowSlots,barSlots],allowance:Array.from({length:levelCap+1},(_,l)=>l?allowance(l):[0,0]),classes:CLASSES,
 cap:levelCap,xp:Array.from({length:levelCap+1},(_,l)=>xpFor(l)),
 slots,colors,qualities,actor_fields:actorFields,items,trades,guilds,barding,bonuses,recipes,quests,quest_drops:content.questDrops,searches:content.searches,guaranteed_drops:content.guaranteedDrops,chance_drops:content.chanceDrops,
 platforms:world.platforms.map(({t,x,z,w,d,stairs})=>{
  const pitch=stairs?t.rise/t.run:0
  return {x,z,w,d,y:t.base+t.rise*(stairs?.5:1),dx:pitch*t.dx,dz:pitch*t.dz}
 }),
 venues:world.rooms.map(r=>r.title||''),arrival:[world.start.x,world.start.z],bounds:world.bounds,regions:world.regions,bridges:world.bridges,grades:[...world.grades,yard.grade],water,deep_water:world.deepWater,buildings,rooms:world.rooms.map(({id,x,z,w,d,door,axis,ceiling})=>({id,x,z,w,d,door,axis,ceiling:world.ground(x,z)+ceiling})),blocks,trees,rocks,npcs,landmarks,nodes,spawns,beasts,neutral:[...neutral],zones,roads,rigs,pivots,
 // The plan of the vault, in metres of the world.
 vault:(({vault,spaces,gates,openings,arrival,exit,residents,watch,inscriptions})=>({
  x:vault.x,z:vault.z,w:vault.w,d:vault.d,zone:vault.index,name:vault.name,level:vault.level,party:vault.party,door:[door.x,door.z],
  arrival:[arrival.x,arrival.z],exit:[exit.x,exit.z],
  spaces:spaces.map(({id,name='',shape,h,from,to,top,spring,reach,lair=''})=>({id,name,lair,top,spring,reach,floor:[h].flat(),
   run:from?[...from,...to].map((n,i)=>n+(i%2?vault.z:vault.x)):[],shape:shape.map(([u,v])=>[vault.x+u,vault.z+v])})),
  gates:gates.map(({id,x,z,w,d})=>({id,x,z,w,d})),
  openings:openings.map(({u,v,r,top,floor,foot:[a,b]})=>({from:[vault.x+u,top,vault.z+v],to:[vault.x+a,floor,vault.z+b],r})),
  wardens:residents.map(({type,x,z})=>({type,x,z})),packs:watch.map(({type,x,z})=>({type,x,z})),
  inscriptions:inscriptions.map(({id,name,x,z})=>({id,name,x,z}))
 }))(tollgrave),
 walkers:world.walkers.map(({stops,pace,...n})=>n),
 camps,couriers:world.couriers.map(({stops,...n})=>({...n,stops:stops.filter(([, ,wait])=>wait>=7).map(([x,z])=>[x,z])})),
 skins:world.skins||{},waystones:world.waystones.map(s=>({...s,region:world.zone(s.x,s.z)})),buffs:rules.buffs||{}
}
put('rules',json(()=>data))
const assets=join(root,'client/assets')
for(const f of readdirSync(assets,{recursive:true}).sort()){
 if(!/\.(ogg|png|jpg)$/i.test(f)||/chimevale\.png|faces\.png|textures.tiles\.png/.test(f))continue
 put(f.replaceAll('\\','/'),()=>readFileSync(join(assets,f)))
}
const entries=[]
let triangles=0
for(const id of order){
 const {chunk,triangles:count=0}=built.get(id)
 if(!chunk)continue
 entries.push([id,chunk]);triangles+=count
}
const {index,parts}=bind(await pack(entries,{level:Number(process.env.EVERCHIME_ART_LEVEL)||3,
 threads:Math.min(8,availableParallelism()-1)}))
output=resolve(output||join(root,'target','everchime.data'))
mkdirSync(dirname(output),{recursive:true})
// The program carries the list alone. The file has the list and the blocks.
writeFileSync(output.replace(/(\.\w+)?$/,'.index'),index)
const file=openSync(output,'w')
let size=0
for(const part of [index,...parts])size+=writeSync(file,part)
closeSync(file)
console.log('Compiled',entries.length,'assets in',parts.length,'blocks,',triangles,'mesh triangles,',(size/1048576).toFixed(2),'MiB')
}
