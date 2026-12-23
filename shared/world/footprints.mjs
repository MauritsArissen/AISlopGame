import {extent,localPoint,overlaps,footprint} from './plan.mjs'
import {archCount,deckHeight} from './waterways.mjs'
import {quay,fixtures} from './bellhaven/quay.mjs'
import {paddock} from './bellhaven/grounds.mjs'
import {dressStreets} from './civic.mjs'
import {linkStreets} from './streets.mjs'
import {balustrades,displays} from './terraces.mjs'
import {siege,monuments} from './capitals.mjs'
import {outbuildings,works} from './outbuildings.mjs'
import {roofAt} from './roofs.mjs'
import {roomAt} from './rooms.mjs'
import {height,bridges,bridgePoint} from './terrain.mjs'
import {walls,fittings,thickness,spaces,below,barred} from './tollgrave.mjs'
import {buildings,furniture,barrels,barrelShape,lamps,fences,railSpacing} from './sites.mjs'

export const blocks=[]
const grid=new Map()
export function block(x,z,w,d=w,h=8,cutaway=false,room=0,axis){
 const b={x,z,w,d,h,base:height(x,z),cutaway,...(room?{room}:{})}
 if(axis)b.axis=axis
 blocks.push(b)
 const [bw,bd]=extent(w,d,axis)
 // Shape insertion with a safety margin keeps walking, camera checks and
 // line-of-sight queries constant time for a local neighborhood.
 for(let i=Math.floor((b.x-bw*.5-1)/8);i<=Math.floor((b.x+bw*.5+1)/8);i++){
  for(let j=Math.floor((b.z-bd*.5-1)/8);j<=Math.floor((b.z+bd*.5+1)/8);j++){
   const k=i*1024+j
   if(!grid.has(k))grid.set(k,[])
   grid.get(k).push(b)
  }
 }
}
export function rotatedBlock(x,z,q,w,d,h,cutaway=false){
 const shape=footprint(x,z,q,w,d)
 block(x,z,shape.w,shape.d,h,cutaway,0,shape.axis)
}
for(const [type,x,z,q,w,d] of buildings){
 if(type==='belfry'){
  for(const s of [-1,1]){
   const p=localPoint({x,z,q},4.75*s,0)
   rotatedBlock(p.x,p.z,q,3.54,8.35,21)
  }
  continue
 }
 if(type==='gate'||type==='ruin'){
  for(const s of [-1,1]){
   const off=s*(type==='gate'?5:w*.4),size=type==='gate'?4.83:2.44
   const p=localPoint({x,z,q},off,0)
   rotatedBlock(p.x,p.z,q,size,size,type==='gate'?11:8)
  }
  continue
 }
 const room=roomAt(x,z)
 if(room){
  const high=room.ceiling
  for(const a of room.walls)block(a.x,a.z,a.w,a.d,high,false,room.id,a.axis)
  for(const a of room.furnishings)block(a.x,a.z,a.w,a.d,a.h,true,0,a.axis)
  continue
 }
 const h={well:3.34,stall:2.85,tower:17,mill:11}
 rotatedBlock(x,z,q,w,d,h[type])
}
for(const a of siege){
 if(a.kind==='portal')continue
 block(a.x,a.z,a.q%2?a.d:a.w,a.q%2?a.w:a.d,a.height)
}
for(const a of displays)block(a.x,a.z,a.w,a.d,a.h,true)
for(const a of balustrades)block(a.x,a.z,a.w,a.d,a.h,true)
for(const a of monuments)block(a.x,a.z,a.w,a.d,a.height)
for(const a of outbuildings)for(const [u,v,w,d,h,see=false,turn=0] of works[a.kind].parts){
 const p=localPoint(a,u,v)
 rotatedBlock(p.x,p.z,a.q+turn,w,d,h,see)
}
for(const [kind,x,z,w,d,h,q] of furniture){
 if(kind==='table'){
  rotatedBlock(x,z,q,2.302,.92,.935,true)
  for(const s of [-1,1]){
   const p=localPoint({x,z,q},0,s*.876)
   rotatedBlock(p.x,p.z,q,2.16,.49,.557,true)
  }
 }else rotatedBlock(x,z,q,w,d,h,true)
}
for(const [u,v,w,d,h,q=0] of fixtures){
 const x=quay.x+u,z=quay.z+v
 rotatedBlock(x,z,q,w,d,h+quay.level-height(x,z),true)
}
for(const horse of paddock){
 const {x,z,q,size:k}=horse
 rotatedBlock(x,z,q,.669*k,1.58*k,1.296*k,true)
 const nose=localPoint(horse,0,1.009*k)
 rotatedBlock(nose.x,nose.z,q,.374*k,.604*k,1.218*k,true)
}
for(const [x,z] of barrels){
 const {w,h}=barrelShape(x,z)
 block(x,z,w,w,h,true)
}
for(const [x,z,n,dx,dz] of fences){
 for(let i=0;i<n;i++){
  const a=x+i*dx*railSpacing,b=z+i*dz*railSpacing
  block(a,b,.196,.192,1.22,true)
  if(i+1<n)rotatedBlock(a+dx*railSpacing/2,b+dz*railSpacing/2,Math.atan2(-dz,dx)*2/Math.PI,railSpacing,.128,.983,true)
 }
}
// Short segments follow the actual deck, including diagonal viaducts.
for(const b of bridges){
 if(b.stone)for(let i=0;i<=archCount(b);i++)for(const side of [-1,1]){
  const d=b.half*(i*2/archCount(b)-1),end=!i||i===archCount(b)
  const [x,z]=bridgePoint(b,d,side*(b.halfWidth+.71))
  block(x,z,end?1.54:1.26,end?1.54:1.26,deckHeight(d,b)+(end?8.2:3.72)-height(x,z),true)
 }
 const n=Math.ceil(2*b.half/(b.stone?.27:.625)),len=b.half*2/n
 for(const side of [-1,1])for(let i=0;i<n;i++){
  const [x,z]=bridgePoint(b,(i+.5)*len-b.half,side*(b.halfWidth-(b.stone?.14:.077)))
  block(x,z,b.stone?.29:b.alongZ?.14:len,b.stone?.29:b.alongZ?len:.14,b.stone?1.18:1.103,true)
 }
}
for(const [x,z] of lamps)block(x,z,.38,.38,4,true)
// The vault. Its walls stand just outside the floor plan and reach the roof.
for(const {from:[a,b],to:[c,d],normal:[n,m],space} of walls){
 const length=Math.hypot(c-a,d-b),off=thickness/2
 const at=below((a+c)/2+n*off,(b+d)/2+m*off)
 rotatedBlock(at.x,at.z,Math.atan2(-(d-b),c-a)/(Math.PI/2),length+.7,thickness,spaces.find(s=>s.id===space).top)
}
for(const f of fittings)rotatedBlock(f.x,f.z,f.turn,f.w,f.d,f.h,f.kind!=='furnace')
// Keep normal ground navigation separate from three-dimensional movement.
const solidsAt=(x,z)=>grid.get(Math.floor(x/8)*1024+Math.floor(z/8))
export function solidAtFoot(x,z,y,ignoreRoof=false){
 const roof=!ignoreRoof&&roofAt(x,z)
 if(roof&&y>=roof.bottom-.015&&y+.015<roof.top)return true
 return solidsAt(x,z)?.some(b=>overlaps(b,x,z,.37)&&
   y+.015<b.base+b.h)??false
}
export function supportAt(x,z,floor,feet=floor){
 const roof=roofAt(x,z)
 let top=roof&&feet>=roof.bottom-.015?Math.max(floor,roof.top):floor
 const obstacles=solidsAt(x,z)
 if(obstacles)for(const b of obstacles)if((b.h<=1.55||feet+.015>=b.base+b.h)&&overlaps(b,x,z,.37))top=Math.max(top,b.base+b.h)
 return top
}
export function solid(x,z,r=.37){
 return grid.get(Math.floor(x/8)*1024+Math.floor(z/8))?.some(b=>overlaps(b,x,z,r))??false
}
// The static layout is now complete. Reserve streets before any trees,
// hunting camps or market activities are positioned.
export const {streets,streetEdge}=linkStreets(solid)
export const civic=dressStreets({solid,block,streetEdge})

// Sweep a ground-level radius along a line. Sampling points alone can
// miss the corner of a post when the return stride is longer than the chase.
export function blockedPath(a,x,z,r){
 const dx=x-a.x,dz=z-a.z,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)))
 let previous
 for(let i=0;i<=n;i++){
  const group=solidsAt(a.x+dx*i/n,a.z+dz*i/n)
  if(previous===group)continue
  previous=group
  if(!group)continue
  for(const b of group){
   if(intersects(b,a.x,a.z,dx,dz,r,0,1,false))return true
  }
 }
 return false
}
// Used by the world compiler for broad crowns, camp boundaries and rocks.
export function occupied(x,z,r){
 for(let i=Math.floor((x-r)/8);i<=Math.floor((x+r)/8);i++){
  for(let j=Math.floor((z-r)/8);j<=Math.floor((z+r)/8);j++){
   const group=grid.get(i*1024+j)
   if(group?.some(b=>overlaps(b,x,z,r)))return true
  }
 }
 return false
}
// The same spatial buckets drive collision and sight. Test each obstacle
// as a solid prism, including its height, so a ray cannot skip thin trunks.
export function lineOfSight(a,b){
 const dx=b.x-a.x,dz=b.z-a.z
 const span=Math.hypot(dx,dz)
 if(!Number.isFinite(span))return false
 if(span<.001&&Math.abs((a.lift||0)-(b.lift||0))<.001)return true
 if((a.barred||b.barred)&&barred(a.barred||b.barred,a,b))return false
 const y0=height(a.x,a.z)+(a.lift||0)+(a.face<=13&&a.home?.type ? .85:1.34)
 const dy=height(b.x,b.z)+(b.lift||0)+(b.face<=13&&b.home?.type ? .85:1.34)-y0
 let old=-Infinity
 const steps=Math.max(1,Math.ceil(span/.48),Math.ceil(Math.abs(dy)/.4))
 for(let i=0;i<=steps;i++){
  const t=i/steps,x=a.x+dx*t,z=a.z+dz*t
  const y=y0+dy*t
  if(height(x,z)>y-.06)return false
  const roof=roofAt(x,z)
  if(roof&&y>=roof.bottom-.03&&y<=roof.top+.03)return false
  const key=Math.floor(x/8)*1024+Math.floor(z/8)
  if(key===old)continue
  old=key
  const obstacles=grid.get(key)
  if(!obstacles)continue
  for(const block of obstacles){
   let lo=0,hi=1
   const bottom=block.base-.03,top=block.base+block.h+.03
   if(Math.abs(dy)<1e-8){
    if(y0<bottom||y0>top)continue
   }else{
    const a=(bottom-y0)/dy,b=(top-y0)/dy
    lo=Math.max(0,Math.min(a,b));hi=Math.min(1,Math.max(a,b))
    if(hi<lo)continue
   }
   if(intersects(block,a.x,a.z,dx,dz,0,lo,hi,true))return false
  }
 }
 return true
}
// Clip in the obstacle's basis. A swept foot may touch an edge but a
// ray touching a jamb loses sight. Never project a whole diagonal on XZ.
function intersects(b,x,z,dx,dz,r,lo,hi,closed){
 const w=b.w*.5+r,d=b.d*.5+r
 x-=b.x;z-=b.z
 if(b.axis){
  const [c,s]=b.axis,u=x*c-z*s,du=dx*c-dz*s
  z=x*s+z*c;x=u
  dz=dx*s+dz*c;dx=du
 }
 if(Math.abs(dx)<1e-8){
  if(closed?Math.abs(x)>w:Math.abs(x)>=w)return false
 }else{
  const a=(-w-x)/dx,h=(w-x)/dx
  lo=Math.max(lo,Math.min(a,h));hi=Math.min(hi,Math.max(a,h))
  if(hi<lo)return false
 }
 if(Math.abs(dz)<1e-8){
  if(closed?Math.abs(z)>d:Math.abs(z)>=d)return false
 }else{
  const a=(-d-z)/dz,h=(d-z)/dz
  lo=Math.max(lo,Math.min(a,h));hi=Math.min(hi,Math.max(a,h))
 }
 return closed?lo<=hi:lo<hi
}
