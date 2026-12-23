import {platforms} from './terraces.mjs'
import {settlements,landmarksGrades,water} from './atlas.mjs'
import {width,depth,bounds,inside,indexOf,mix,spatial,smooth,clamp} from './geography.mjs'
import {climate} from './coasts.mjs'
import {bridgeAt,nearbyBridges,deckHeight,shoreline} from './waterways.mjs'
import {roadDistance} from './routes.mjs'
import {foothills,relief} from './highlands.mjs'
import {inVault,floorOf} from './tollgrave.mjs'

export {dist,rng,clamp,mix,smooth,inside,bounds,width,depth,indexOf} from './geography.mjs'
export {start,settlements,zones,regions,water,grades,landmarksGrades} from './atlas.mjs'
export {zone,climate,coastDistance} from './coasts.mjs'
export {bridges,bridgeAt,bridge,deckHeight,river,shoreline,bridgePoint,coordinates} from './waterways.mjs'
export {roads} from './routes.mjs'

const {abs,min,max,sin,cos,hypot,floor,round}=Math
const galleries=spatial(platforms,a=>max(a.w,a.d)*.5+8)
export function platformAt(x,z,extra=0){
 for(const a of galleries(x,z)){
  if(abs(x-a.x)<=a.w*.5+extra&&abs(z-a.z)<=a.d*.5+extra)return a
 }
 return null
}
export function height(x,z){
 const b=bridgeAt(x,z)
 if(b)return deckHeight((x-b.x)*b.dx+(z-b.z)*b.dz,b)
 const a=platformAt(x,z)
 if(!a)return ground(x,z)
 const t=a.t
 return t.base+t.rise*(a.stairs?((x-t.ax)*t.dx+(z-t.az)*t.dz)/t.run:1)
}


const apron=a=>a.apron??max(23,1.9*a.h+11)
const pads=spatial([...settlements,...landmarksGrades],a=>a.r+apron(a))
export function paving(x,z){
 let p=0
 for(const town of pads(x,z))if(town.id)p=max(p,1-smooth(town.r-6,town.r,hypot(x-town.x,z-town.z)))
 return p
}

export function pathDistance(x,z){
 let d=roadDistance(x,z)
 for(const t of pads(x,z))if(t.id)d=min(d,hypot(x-t.x,z-t.z)-(t.id==='haven'?4.7:4))
 return d
}

export function crag(x,z){
 return smooth(14,46,ground(x,z))
}
export function foothold(x,z){
 if(ground(x,z)>35&&!pads(x,z).some(a=>hypot(a.x-x,a.z-z)<a.r-1))return false
 const h=ground(x,z)
 for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])if(abs(ground(x+a,z+b)-h)>.74)return false
 return true
}
// A level triangle alone could be the top of an isolated rock. Require
// two paths several metres away on different headings before placing a
// resource or a creature. The route tests also check the entire graph.
export function approachable(x,z){
 // Reserve the isolated scree above the lower shoulders for scenery.
 if(!foothold(x,z)||relief(x,z)>3&&!pads(x,z).some(a=>hypot(a.x-x,a.z-z)<a.r-1))return false
 let routes=0
 for(let i=0;i<8;i++){
  const u=cos(i*Math.PI/4),v=sin(i*Math.PI/4)
  let k=1
  for(;k<=14;k++){
   const a=x+k*u,b=z+k*v
   if(steep(a,b)||ground(a,b)<=water||abs(ground(a,b)-ground(a-u,b-v))>.83)break
  }
  if(k===15&&++routes===2)return true
 }
 return false
}

// Signed fixed point keeps all client and server triangles bit-identical.
// An unvisited vertex costs two bytes and deep sea is a constant value.
const unknown=-32768,cache=new Int16Array((width+1)*(depth+1)).fill(unknown)
export const deepWater=-1.65
function vertex(x,z){
 if(!inside(x,z))return -3
 const k=indexOf(x,z)
 let h=cache[k]
 if(h===unknown)cache[k]=h=round(rawHeight(x,z)*128)
 return h/128
}
export function ground(x,z){
 const a=floor(x),b=floor(z),u=x-a,v=z-b
 const low=vertex(a,b)
 if(!u&&!v)return low
 return low*(1-max(u,v))+vertex(a+1,b+1)*min(u,v)+(u>v?vertex(a+1,b)*(u-v):vertex(a,b+1)*(v-u))
}
// Gradient of the exact triangle under the feet. A component-wise
// speed limit alone would allow climbing a steep diagonal by zigzagging.
export const maxGrade=.94
export function steep(x,z){
 if(bridgeAt(x,z)||platformAt(x,z))return false
 const a=floor(x),b=floor(z),low=vertex(a,b),high=vertex(a+1,b+1)
 const side=x-a>z-b?vertex(a+1,b):vertex(a,b+1)
 return (side-low)**2+(high-side)**2>maxGrade**2
}

// Build a blended base elevation on a coarse grid. Sharp changes of
// biome must never become steps or seams across an otherwise level trail.
const scale=16,stride=width/scale+1
const upland=new Float32Array(stride*(depth/scale+1))
for(let z=0;z<=depth/scale;z++)for(let x=0;x<stride;x++){
 let v=0
 for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
  const t=climate(bounds.west+x*scale+a*10,bounds.north+z*scale+b*10)
  v+=t===3?14:t===1?10:7.3
 }
 upland[x+z*stride]=v/9
}
function elevation(x,z){
 const u=clamp((x-bounds.west)/scale,0,stride-1.0001)
 const v=clamp((z-bounds.north)/scale,0,depth/scale-.0001)
 const i=floor(u)+floor(v)*stride,f=u-floor(u)
 return mix(mix(upland[i],upland[i+1],f),mix(upland[i+stride],upland[i+stride+1],f),v-floor(v))
}

function rawHeight(x,z){
 if(inVault(x,z))return floorOf(x,z)
 const bank=shoreline(x,z)
 const spans=nearbyBridges(x,z)
 let shoal=0
 // A fall from a viaduct always leaves a way back along the piers.
 for(const b of spans)if(b.stone){
  const u=abs((x-b.x)*b.dx+(z-b.z)*b.dz),v=abs((z-b.z)*b.dx-(x-b.x)*b.dz)
  if(u<b.half)shoal=max(shoal,1-smooth(b.halfWidth+9,b.halfWidth+17,v))
 }
 if(bank<=4.5)return -1.35-1.65*smooth(0,-11,bank)*(1-shoal)
 const lane=roadDistance(x,z),h=foothills(x,z,elevation(x,z),x> -918&&z< -540&&climate(x,z)===4)
 // A cut through a spur rises gradually on the shoulder. The flanks
 // remain steep and walkable gaps occur only at the actual passes.
 const ridge=relief(x,z)*smooth(5,30,lane)
 let dry=min(h,.16+max(0,bank-7)*.49)+ridge*smooth(8,40,bank)
 let levels=0,total=1
 for(const a of pads(x,z)){
  const d=hypot(x-a.x,z-a.z)
  if(d>=a.r+apron(a))continue
  // Three levels around the crossing. The inclines lie between plots,
  // leaving shop floors and the pads beneath their thresholds level.
  const level=a.id==='haven'?2.875*smooth(26,35,-z)+1.75*smooth(29,38,x)*smooth(32,23,-z)*smooth(31,27,z):a.h
  if(d<=a.r){dry=level;total=1;break}
  const strength=smooth(a.r,a.r+apron(a),d)
  const weight=(1-strength)/strength
  levels+=weight*level
  total+=weight
 }
 if(total>1)dry=(dry+levels)/total
 for(const b of spans){
  const along=abs((x-b.x)*b.dx+(z-b.z)*b.dz)
  const side=abs((z-b.z)*b.dx-(x-b.x)*b.dz)
  const d=hypot(max(0,along-b.half-(b.stone?4:1.8)),max(0,side-b.halfWidth-(b.stone?9:1)))
  if(d>45)continue
  const fall=b.stone?.218:.42
  const approach=clamp(dry,b.base-d*fall,b.base+d*fall)
  dry=mix(mix(approach,dry,smooth(32,45,d)),dry,smooth(b.half-1.7,b.half-21,along))
  if(b.stone&&along<b.half){
   // Cut an inlet beneath each arch, right back to the abutments.
   // The banks rise again beyond the piers so a fall has a way out.
   const bed=mix(b.base,-1.35,smooth(1.7,23,b.half-along))
   dry=mix(min(dry,bed),dry,smooth(b.halfWidth+2,b.halfWidth+29,side))
  }
 }
 return mix(-1.35,dry,smooth(4.5,9,bank))
}
