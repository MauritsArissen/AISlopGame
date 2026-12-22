// Local growing conditions group materials into recognisable habitats.
// Keep early ingredients available on both sides of the old sea crossing.
import {zone,ground,platformAt,foothold,approachable,bridgeAt,water,river,shoreline,rng,pathDistance,dist,settlements} from './terrain.mjs'
import {inArena} from './highroads.mjs'
import {lakes,streams,lakeRadius} from './waterways.mjs'
import {coasts} from './coasts.mjs'
import {spatial,bounds,width,depth} from './geography.mjs'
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
 ['palm','palm','sunpetal','sunpetal','gold','iron','turquoise','turquoise','quartz','carapace','pottery','aureus'],
 ['birch','cedar','silver','silver','sapphire','iron','quartz','tablet','thistle','turquoise','fossil']
]

const gatherClearance=[...waystones,...npcs,...landmarks]
export function resources(spawns){
 const nodes=[],rand=rng(7842)
 const near=spatial([],8),dens=spatial(spawns,4)
 const add=(kind,x,z,extra={})=>{
  if(!Object.hasOwn(trades,kind))throw Error('Missing harvest '+kind)
  nodes.push({kind,x,z,trade:trades[kind],...extra})
  near.insert(nodes.at(-1))
 }
 for(const [kind,x,z] of [['bud',6,-26.75],['bud',-21.5,47.75],['ore',57,-19],['ore',47,-27],['bud',-5.75,43],['lily',-30.25,-6],['bud',-19.5,-30],['boll',10.25,33],['lily',-30.5,54]])add(kind,x,z)
 add('fish',river(-5)+5.16,-5,{bank:[river(-5)+9.21,-5]})
 function patch(x,z,kind){
  if(ground(x,z)<-.04||inArena(x,z)||pathDistance(x,z)<3.15||!approachable(x,z)||occupied(x,z,2.4)||shoreline(x,z)<7.8||indoors(x,z))return false
  if(settlements.some(s=>hypot(s.x-x,s.z-z)<s.r+1))return false
  if(gatherClearance.some(v=>hypot(x-v.x,z-v.z)<4)||near(x,z).some(v=>(v.x-x)**2+(v.z-z)**2<6.2**2))return false
  if(dens(x,z).some(v=>(v.x-x)**2+(v.z-z)**2<3.6**2))return false
  const list=tables[zone(x,z)]
  add(kind||list[Math.floor(rand()*list.length)],x,z)
  return true
 }
 // Apprentice circuits near the mill and west orchard. The starter tools
 // can work these without venturing past the first set of sentries.
 for(const [kind,u,v] of [['oaklog',-23,76],['oaklog',-57,56],['pottery',58,59],['birch',30,74],['boll',-31,74],['boll',48,-65],['curlfern',-17,-79],['iron',73,-39]]){
  for(let i=0;i<80;i++)if(patch(u+sin(i*2.39)*i*.212,v+cos(i*2.39)*i*.212,kind))break
 }
 for(let i=0;i<35000;i++)patch(bounds.west+rand()*width,bounds.north+rand()*depth)

 function pool(kind,x,z,u,v){
  if(platformAt(x,z,1.5)||platformAt(u,v,1.5)||bridgeAt(x,z,5)||bridgeAt(u,v,2.4)||ground(x,z)>water-.221||ground(x,z)<-1.42||ground(u,v)<=water+.152||occupied(u,v,1.3)||solid(x,z))return
  if(!approachable(u,v)||!lineOfSight({x:u,z:v},{x,z}))return
  if(!near(x,z).some(a=>dist(a,{x,z})<4.2||dist(a,{x:u,z:v})<3.4))add(kind,x,z,{bank:[u,v]})
 }
 // Walk the curved banks by arc length. Search along their normals so
 // the cast always begins on a real piece of shore with open water ahead.
 function sample(line,spacing,coastal=false){
  let next=spacing*.4
  for(let i=1;i<line.length;i++){
   const [a,b]=line[i-1],[u,v]=line[i],len=hypot(u-a,v-b)
   if(!len)continue
   const nx=(b-v)/len,nz=(u-a)/len
   for(;next<len;next+=spacing*(.8+.4*rand())){
    const m=a+nz*next,n=b-nx*next
    const id=zone(m,n)
    for(const sign of coastal?[1]:[-1,1]){
     const kind=coastal?(id===16?'puffer':rand()<.51?'jelly':'craw'):
      id===8||id===17?'trout':id===15||id===12?'eel':id===14?'catfish':'fish'
     for(let r=coastal?-11:4.65;r<(coastal?10:6.25);r+=.5){
      const x=m+nx*r*sign,z=n+nz*r*sign
      const k=nodes.length
      pool(kind,x,z,x+nx*sign*4.05,z+nz*sign*4.05)
      if(nodes.length>k)break
     }
    }
   }
   next-=len
  }
 }
 for(const channel of streams)sample(channel,29)
 for(const edge of coasts)sample(edge,43,true)
 for(const [i,[cx,cz,w,d]] of lakes.entries())for(let j=0;j<16;j++){
  const kind=['trout','puffer','catfish','eel','jelly','craw'][i%6]
  const a=j*Math.PI/8,u=sin(a),v=cos(a),reach=lakeRadius(i,Math.atan2(u/w,v/d))/hypot(u/w,v/d)
  for(let q=-7;q<=6;q++){
   const k=nodes.length,x=cx+u*(reach+q*.5),z=cz+v*(reach+q*.5)
   pool(kind,x,z,x+u*4.19,z+v*4.19)
   if(nodes.length>k)break
  }
 }
 return nodes
}
