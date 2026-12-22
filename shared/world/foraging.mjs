// Local growing conditions group materials into recognisable habitats.
// Keep early ingredients available on both sides of the old sea crossing.
import {zone,ground,foothold,approachable,bridgeAt,water,river,channel,shoreline,rng,limit,pathDistance,dist,settlements} from './terrain.mjs'
import {inArena} from './highroads.mjs'
import {lakes} from './provinces.mjs'
import {npcs,waystones,landmarks} from './sites.mjs'
import {indoors} from './rooms.mjs'
import {occupied,lineOfSight,solid} from './footprints.mjs'
import {trades} from '../catalog/harvest.mjs'
const {abs,hypot,sin,cos}=Math
const tables=[
 ['bud','ore','boll','pottery','oaklog'],
 ['bud','bud','lily','curlfern','oaklog','oaklog','birch','fossil'],
 ['ore','ore','iron','gold','pottery','tablet','thistle'],
 ['bud','bud','boll','ore','oaklog','pottery'],
 ['ore','iron','tablet','lily','curlfern','aureus'],
 ['bud','lily','ore','birch','oaklog','shell','boll'],
 ['oaklog','birch','bud','bud','boll','boll','curlfern','pottery'],
 ['cedar','nightwood','curlfern','lily','lily','bud','fossil','iron'],
 ['birch','silver','iron','silver','ore','tablet','sapphire','thistle'],
 ['ore','ore','iron','iron','quartz','gold','pottery','aureus'],
 ['palm','cedar','shell','shell','boll','pottery','thistle','lily'],
 ['birch','palm','shell','shell','sunpetal','bud','curlfern','turquoise','boll'],
 ['nightwood','heartwood','glowcap','lily','curlfern','tablet','fossil','sapphire'],
 ['gold','silver','turquoise','tablet','carapace','sunpetal','quartz','shell','aureus'],
 ['rose','rose','rose','cedar','oaklog','birch','iron','silver','quartz','thistle','boll','pottery'],
 ['heartwood','nightwood','cedar','glowcap','glowcap','thistle','curlfern','fossil','tablet','sapphire','lily'],
 ['palm','palm','sunpetal','sunpetal','gold','iron','turquoise','turquoise','quartz','carapace','pottery','aureus']
]

const gatherClearance=[...waystones,...npcs,...landmarks]
export function resources(spawns){
 const nodes=[],rand=rng(7842)
 const add=(kind,x,z,extra={})=>{
  if(!Object.hasOwn(trades,kind))throw Error('Missing harvest '+kind)
  nodes.push({kind,x,z,trade:trades[kind],...extra})
 }
 for(const [kind,x,z] of [['bud',6,-20],['bud',-7,-21],['ore',16,-19],['ore',24,6],['bud',-8,28],['lily',-21,5]])add(kind,x,z)
 add('fish',river(-5)+5.16,-5,{bank:[river(-5)+9.21,-5]})
 function patch(x,z,kind){
  if(inArena(x,z)||!approachable(x,z)||pathDistance(x,z)<3.15||ground(x,z)<-.04||occupied(x,z,2.4)||shoreline(x,z)<7.8||indoors(x,z))return false
  if(settlements.some(s=>hypot(s.x-x,s.z-z)<s.r+1))return false
  if(gatherClearance.some(v=>hypot(x-v.x,z-v.z)<4)||nodes.some(v=>(v.x-x)**2+(v.z-z)**2<6.2**2))return false
  if(spawns.some(v=>(v.x-x)**2+(v.z-z)**2<3.6**2))return false
  const list=tables[zone(x,z)]
  add(kind||list[Math.floor(rand()*list.length)],x,z)
  return true
 }
 // Apprentice circuits near the mill and west orchard. The starter tools
 // can work these without venturing past the first set of sentries.
 for(const [kind,u,v] of [['oaklog',-19,34],['oaklog',-31,19],['pottery',27,31],['birch',19,43],['boll',-24,29],['boll',21,-32],['curlfern',-16,-31],['iron',33,-19]]){
  for(let i=0;i<80;i++)if(patch(u+sin(i*2.39)*i*.212,v+cos(i*2.39)*i*.212,kind))break
 }
 for(let i=0;i<5300;i++)patch((rand()-.5)*1064,(rand()-.5)*1064)
 for(let i=0;i<9500;i++){
  const x=(rand()-.5)*(2*limit-40),z=(rand()-.5)*(2*limit-40)
  if(Math.max(abs(x),abs(z))>532&&z<500)patch(x,z)
 }

 function pool(kind,x,z,u,v){
  if(bridgeAt(x,z,5)||bridgeAt(u,v,2.4)||ground(x,z)>water-.221||ground(u,v)<=water+.152||occupied(u,v,1.3)||solid(x,z))return
  if(!foothold(u,v)||!lineOfSight({x:u,z:v},{x,z}))return
  if(!nodes.some(a=>dist(a,{x,z})<4.2||dist(a,{x:u,z:v})<3.4))add(kind,x,z,{bank:[u,v]})
 }
 // The water sample and its bank sit on a normal to the shore. A lake
 // with a craggy rim may have only a few places to stand.
 for(const course of [river,channel])for(let z=-706;z<492;z+=13)for(let side of [-1,1]){
  const x=course(z)+side*5.16
  const fish=z< -315?'trout':z>330?'eel':'fish'
  pool(fish,x,z,x+side*4.05,z)
 }
 const shallows=[
  [-247,-87,31,18,'catfish'],[76,220,21,17,'puffer'],[-146,248,14,22,'jelly'],[309,132,12,14,'craw'],
  ...lakes.map(([x,z,w,d],i)=>[x,z,w,d,['trout','trout','puffer','catfish','eel','jelly','catfish','craw','trout','eel','craw','puffer','jelly'][i]??(z< -460?'trout':x<0?'eel':'puffer')])
 ]
 for(const [cx,cz,w,d,kind] of shallows)for(let i=0;i<16;i++){
  const a=i*Math.PI/8,u=sin(a),v=cos(a)
  const reach=1/hypot(u/w,v/d)
  for(let j=-5;j<=6;j++){
   const k=nodes.length,x=cx+u*(reach+j*.51),z=cz+v*(reach+j*.51)
   pool(kind,x,z,x+u*4.19,z+v*4.19)
   if(nodes.length>k)break
  }
 }
 for(let x=-701;x<707;x+=17){
  const z=509+9*sin(x*.047)+6*cos(x*.117)+5*cos(x*.022)-5
  pool(x%2?'craw':'jelly',x,z,x,z-4.11)
 }
 return nodes
}
