// Most steps need just one collision sample. If a trunk or a house blocks
// the way, search a small area around that encounter and keep the corners
// until the destination moves. Pets and enemies use the same ground rules.
import {blockedPath} from '../../shared/world/footprints.mjs'
import {solid,walkable,inside,lineOfSight,dist} from '../../shared/world.mjs'

const grid=.8, offsets=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]]
function clear(a,x,z,planning=false){
 if(!inside(x,z)||blockedPath(a,x,z,.36))return false
 if(planning&&solid(x,z,.399))return false
 const dx=x-a.x,dz=z-a.z,n=Math.ceil(Math.hypot(dx,dz)/.20)
 let u=a.x,v=a.z
 for(let i=1;i<=n;i++){
  const p=a.x+dx*i/n,q=a.z+dz*i/n
  // Check in both directions. A route home cannot climb back up a cliff.
  if(!walkable(u,v,p,q)||!walkable(p,q,u,v))return false
  u=p;v=q
 }
 return true
}

function corners(begin,end,reach){
 const first={x:begin.x,z:begin.z,i:0,j:0,cost:0,key:0,score:0}
 const pending=[first],seen=new Map([[0,0]]),closed=new Set()
 // Bound work per blocked chase. Prefer direct progress, and smooth the
 // result so a creature needn't turn at every point on the grid.
 while(pending.length&&closed.size<208){
  let low=0
  for(let i=1;i<pending.length;i++)if(pending[i].score<pending[low].score)low=i
  const p=pending[low]
  pending[low]=pending.at(-1);pending.pop()
  // An oblique wall creates a lot of equal-cost approaches. Do not spend
  // the expansion budget on stale queue entries or floating-point ties.
  if(seen.get(p.key)!==p.cost||closed.has(p.key))continue
  closed.add(p.key)
  if(p!==first&&(clear(p,end.x,end.z,true)||dist(p,end)<reach&&lineOfSight(p,end))){
   const path=[]
   for(let q=p;q.prev;q=q.prev)path.push({x:q.x,z:q.z})
   path.reverse()
   const out=[]
   for(let here=begin,i=0;i<path.length;){
    let j=path.length-1
    while(j>i&&!clear(here,path[j].x,path[j].z,true))j--
    out.push(path[j]);here=path[j];i=j+1
   }
   return out
  }
  for(const [di,dj] of offsets){
   const i=p.i+di,j=p.j+dj,key=i+j*512
   const cost=p.cost+(di*dj?Math.SQRT2:1)*grid
   if(closed.has(key)||(seen.get(key)??Infinity)<=cost+1e-8)continue
   const x=begin.x+grid*i,z=begin.z+grid*j
   if(!clear(p,x,z,true))continue
   const score=cost+1.23*Math.hypot(end.x-x,end.z-z)
   pending.push({i,j,x,z,score,cost,key,prev:p})
   seen.set(key,cost)
  }
 }
 return []
}
function stride(a,to,step,known=false){
 const d=dist(a,to)
 if(d<.00001)return true
 const t=Math.min(1,step/d),x=a.x+(to.x-a.x)*t,z=a.z+(to.z-a.z)*t
 if(!known&&!clear(a,x,z))return false
 a.angle=Math.atan2(x-a.x,z-a.z)
 a.x=x;a.z=z;a.walk=true
 return true
}

export function approach(a,to,step,now,reach=1.35){
 let route=a.route
 if(route&&(now>=route.until||dist(route,to)>2.7))a.route=route=null
 if(route?.points.length){
  const next=route.points[0]
  if(stride(a,next,step)){
   if(dist(a,next)<.0001){
    route.points.shift()
    if(!route.points.length)a.route=null
   }
   return true
  }
  a.route=route=null
 }
 if(stride(a,to,step))return true
 if(route)return false
 const points=corners(a,to,reach)
 a.route={x:to.x,z:to.z,until:now+(points.length?4:.88),points}
 if(!points.length)return false
 return stride(a,points[0],step)
}

// Save only turns needed to get back across the same ground. This also
// bounds the search cost when a whole group disengages at once.
export function chase(a,to,step,now){
 const previous={x:a.x,z:a.z}
 if(!approach(a,to,step,now,(a.reach||1.9)-.15))return false
 const trail=a.trail??=[a.home]
 const last=trail.at(-1)
 if(dist(a,last)>4.8||!clear(a,last.x,last.z))trail.push(previous)
 else if(trail.length>1){
  const turn=trail.at(-2)
  if(dist(a,turn)<4.4&&clear(a,turn.x,turn.z))trail.pop()
 }
 return true
}

export function homeward(a,step,now){
 const trail=a.trail
 if(!trail?.length)return approach(a,a.home,step,now,0)
 const turn=trail.at(-1)
 if(!blockedPath(a,turn.x,turn.z,.36)){
  stride(a,turn,step,true)
 }else if(!approach(a,turn,step,now,0))return false
 if(dist(a,turn)<.0001)trail.pop()
 return true
}

// Idle creatures wait at banks and walls. They keep an open path home.
export function wander(a,to,step){
 const d=dist(a,to)
 if(!d)return false
 const t=Math.min(1,step/d)
 if(!clear(a.home,a.x+(to.x-a.x)*t,a.z+(to.z-a.z)*t))return false
 return stride(a,to,step)
}
