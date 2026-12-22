import {archCount,deckHeight} from './waterways.mjs'
import {dressStreets} from './civic.mjs'
import {linkStreets} from './streets.mjs'
import {balustrades,displays} from './terraces.mjs'
import {siege,monuments} from './capitals.mjs'
import {roofAt} from './roofs.mjs'
import {roomAt} from './rooms.mjs'
import {height,bridges,bridgePoint} from './terrain.mjs'
import {buildings,furniture,barrels,barrelShape,lamps,fences,railSpacing} from './sites.mjs'

export const blocks=[]
const grid=new Map()
export function block(x,z,w,d=w,h=8,cutaway=false,room=0){
 const b={x,z,w,d,h,base:height(x,z),cutaway,...(room?{room}:{})}
 blocks.push(b)
 // Shape insertion with a safety margin keeps walking, camera checks and
 // line-of-sight queries constant time for a local neighborhood.
 for(let i=Math.floor((b.x-b.w*.5-1)/8);i<=Math.floor((b.x+b.w*.5+1)/8);i++){
  for(let j=Math.floor((b.z-b.d*.5-1)/8);j<=Math.floor((b.z+b.d*.5+1)/8);j++){
   const k=i*1024+j
   if(!grid.has(k))grid.set(k,[])
   grid.get(k).push(b)
  }
 }
}
for(const [type,x,z,q,w,d] of buildings){
 const side=q%2!==0
 if(type==='gate'||type==='ruin'){
  for(const s of [-1,1]){
   const off=s*(type==='gate'?5:w*.4),size=type==='gate'?4.83:2.44
   block(x+(side?0:off),z+(side?off:0),size,size,type==='gate'?11:8)
  }
  continue
 }
 const room=roomAt(x,z)
 if(room){
  const high=room.ceiling
  for(const a of room.walls)block(a.x,a.z,a.w,a.d,high,false,room.id)
  for(const a of room.furnishings)block(a.x,a.z,a.w,a.d,a.h,true)
  continue
 }
 const h={well:3.34,stall:2.85,tower:17,mill:11}
 block(x,z,side?d:w,side?w:d,h[type])
}
for(const a of siege){
 if(a.kind==='portal')continue
 block(a.x,a.z,a.q%2?a.d:a.w,a.q%2?a.w:a.d,a.height)
}
for(const a of displays)block(a.x,a.z,a.w,a.d,a.h,true)
for(const a of balustrades)block(a.x,a.z,a.w,a.d,a.h,true)
for(const a of monuments)block(a.x,a.z,a.w,a.d,a.height)
for(const [kind,x,z,w,d,h] of furniture){
 if(kind==='table'){
  block(x,z,.92,2.302,.935,true)
  for(const s of [-1,1])block(x+s*.876,z,.49,2.16,.557,true)
 }else block(x,z,w,d,h,true)
}
for(const [x,z] of barrels){
 const {w,h}=barrelShape(x,z)
 block(x,z,w,w,h,true)
}
for(const [x,z,n,dx,dz] of fences){
 for(let i=0;i<n;i++){
  const a=x+i*dx*railSpacing,b=z+i*dz*railSpacing
  block(a,b,.196,.192,1.22,true)
  if(i+1<n)block(a+dx*railSpacing/2,b+dz*railSpacing/2,dx?railSpacing:.128,dz?railSpacing:.128,.983,true)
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
// Keep normal ground navigation separate from three-dimensional movement.
const solidsAt=(x,z)=>grid.get(Math.floor(x/8)*1024+Math.floor(z/8))
export function solidAtFoot(x,z,y,ignoreRoof=false){
 const roof=!ignoreRoof&&roofAt(x,z)
 if(roof&&y>=roof.bottom-.015&&y+.015<roof.top)return true
 return solidsAt(x,z)?.some(b=>Math.abs(x-b.x)<b.w*.5+.37&&Math.abs(z-b.z)<b.d*.5+.37&&
   y+.015<b.base+b.h)??false
}
export function supportAt(x,z,floor,feet=floor){
 const roof=roofAt(x,z)
 let top=roof&&feet>=roof.bottom-.015?Math.max(floor,roof.top):floor
 const obstacles=solidsAt(x,z)
 if(obstacles)for(const b of obstacles)if((b.h<=1.55||feet+.015>=b.base+b.h)&&Math.abs(x-b.x)<b.w*.5+.37&&Math.abs(z-b.z)<b.d*.5+.37)top=Math.max(top,b.base+b.h)
 return top
}
export function solid(x,z,r=.37){
 return grid.get(Math.floor(x/8)*1024+Math.floor(z/8))?.some(b=>Math.abs(x-b.x)<b.w*.5+r&&Math.abs(z-b.z)<b.d*.5+r)??false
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
   const u=b.x-a.x,v=b.z-a.z,w=b.w*.5+r,d=b.d*.5+r
   if(dx===0&&Math.abs(u)>=w||dz===0&&Math.abs(v)>=d)continue
   const nearX=dx===0?0:(u-Math.sign(dx)*w)/dx
   const farX=dx===0?1:(u+Math.sign(dx)*w)/dx
   const nearZ=dz===0?0:(v-Math.sign(dz)*d)/dz
   const farZ=dz===0?1:(v+Math.sign(dz)*d)/dz
   if(Math.max(0,nearX,nearZ)<Math.min(1,farX,farZ))return true
  }
 }
 return false
}
// Used by the world compiler for broad crowns, camp boundaries and rocks.
export function occupied(x,z,r){
 for(let i=Math.floor((x-r)/8);i<=Math.floor((x+r)/8);i++){
  for(let j=Math.floor((z-r)/8);j<=Math.floor((z+r)/8);j++){
   const group=grid.get(i*1024+j)
   if(group?.some(b=>Math.abs(x-b.x)<b.w*.5+r&&Math.abs(z-b.z)<b.d*.5+r))return true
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
   for(const [p,d,c,r] of [[a.x,dx,block.x,block.w*.5],[a.z,dz,block.z,block.d*.5],[y0,dy,block.base+block.h*.5,block.h*.5+.03]]){
    if(Math.abs(d)<1e-8){
     if(Math.abs(c-p)>r){hi=-1;break}
    }else{
     const u=(c-r-p)/d,v=(c+r-p)/d
     lo=Math.max(lo,Math.min(u,v))
     hi=Math.min(hi,Math.max(u,v))
     if(hi<lo)break
    }
   }
   if(lo<=hi)return false
  }
 }
 return true
}
