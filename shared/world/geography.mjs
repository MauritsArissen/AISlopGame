// The mainland, the ice shelf and the dune islands share one nautical
// chart. A chart unit represents 2.5 metres. North is decreasing Z.
// Bellhaven keeps its local origin for the tutorial and old saves.
export const bounds={west:-3840,north:-1968,east:960,south:720}
export const width=bounds.east-bounds.west, depth=bounds.south-bounds.north
export const indexOf=(x,z)=>x-bounds.west+(z-bounds.north)*(width+1)
export const inside=(x,z,m=0)=>x>=bounds.west+m&&x<=bounds.east-m&&z>=bounds.north+m&&z<=bounds.south-m
export const chart=(u,v)=>[Math.round(u*2.5)+bounds.west,Math.round(v*2.5)+bounds.north]
export const ink=(x,z)=>[(x-bounds.west)*.4,(z-bounds.north)*.4]
export function point(u,v){
 const [x,z]=chart(u,v)
 return {x,z}
}
export const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n))
export const mix=(a,b,t)=>a+(b-a)*t
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function rng(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}

// Lookup of fixed features, including long coast/road segments. Empty
// bins share one immutable array. Use a distinct key across the full map.
const none=Object.freeze([])
export function spatial(entries,padding,size=32){
 const bins=new Map(),key=(x,z)=>x*4096+z
 function insert(a){
  const r=typeof padding==='function'?padding(a):padding
  const w=r+(a.rx||0),d=r+(a.rz||0)
  for(let i=Math.floor((a.x-w)/size);i<=Math.floor((a.x+w)/size);i++)
   for(let j=Math.floor((a.z-d)/size);j<=Math.floor((a.z+d)/size);j++){
    const k=key(i,j)
    let list=bins.get(k)
    if(!list){list=[];bins.set(k,list)}
    list.push(a)
   }
 }
 for(const a of entries)insert(a)
 const near=(x,z)=>bins.get(key(Math.floor(x/size),Math.floor(z/size)))||none
 near.insert=insert
 return near
}
export function lineSegments(points){
 const out=[]
 for(let i=1;i<points.length;i++){
  const [a,b]=points[i-1],[u,v]=points[i],dx=u-a,dz=v-b
  if(dx||dz)out.push({a,b,dx,dz,x:(a+u)*.5,z:(b+v)*.5,rx:Math.abs(dx)*.5,rz:Math.abs(dz)*.5,inv:1/(dx*dx+dz*dz)})
 }
 return out
}
export function distance2(edge,x,z){
 const u=x-edge.a,v=z-edge.b,f=clamp((u*edge.dx+v*edge.dz)*edge.inv,0,1)
 return (u-edge.dx*f)**2+(v-edge.dz*f)**2
}
export function distances(lines,reach){
 const near=spatial(lines.flatMap(lineSegments),reach)
 return (x,z)=>{
  let d=reach*reach
  for(const s of near(x,z))d=Math.min(d,distance2(s,x,z))
  return Math.sqrt(d)
 }
}

// Sample cubic arcs between authored bends. Sharp gates, doorways and
// bridge decks are supplied as exact straight stretches by the road plan.
export function arcs(points,loop=false,step=12){
 const n=points.length,at=i=>points[loop?(i+n)%n:clamp(i,0,n-1)],out=[]
 for(let i=0;i<n-(loop?0:1);i++){
  const p=at(i-1),a=at(i),b=at(i+1),q=at(i+2)
  const count=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/step))
  for(let j=0;j<count;j++){
   const t=j/count
   out.push([0,1].map(k=>a[k]+.5*t*(b[k]-p[k]+t*(2*p[k]-5*a[k]+4*b[k]-q[k]+t*(3*(a[k]-b[k])+q[k]-p[k])))))
  }
 }
 out.push(at(loop?0:n-1))
 return out
}
