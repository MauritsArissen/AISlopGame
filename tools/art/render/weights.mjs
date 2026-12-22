import {encode} from './cage.mjs'

export const ease=value=>{
 const t=Math.max(0,Math.min(1,value))
 return t*t*(3-2*t)
}

// Paint a soft transition through the volume at limb sockets. Rest-space
// distances keep both sides of the same fold moving together. Weight by
// surface area to avoid bias from the fine loops around hems or joints.
export function feather(mesh,rule,width,split=-Infinity){
 const {v,faces}=mesh
 const cells=new Map(),sq=width*width
 const hash=(x,y,z)=>x+512*y+262144*z
 const area=new Float64Array(v.length),ends=new Uint32Array(v.length+1)
 const ids=[],samples=[],coords=new Float64Array(v.length*3)
 for(const {vertices} of faces){
  const [a,b,c,d]=vertices
  const p=v[a].pos,q=v[b].pos,r=v[c].pos,s=v[d].pos
  const u=p[0]-r[0],k=p[1]-r[1],w=p[2]-r[2]
  const x=q[0]-s[0],y=q[1]-s[1],z=q[2]-s[2]
  const t=(k*z-w*y)**2+(w*x-u*z)**2+(u*y-k*x)**2
  const size=Math.sqrt(t)
  area[a]+=size;area[b]+=size;area[c]+=size;area[d]+=size
 }
 // Store the samples in cell order, with linear arrays for the
 // positions and influences traversed in the inner loop.
 const span=width*.5
 const cellKey=([x,y,z])=>hash(Math.floor(x/span),Math.floor(y/span),Math.floor(z/span))
 const keys=v.map(p=>cellKey(p.pos)),order=Array.from(v.keys()).sort((a,b)=>keys[a]-keys[b])
 for(const [j,i] of order.entries()){
  const key=keys[i]
  if(!cells.has(key))cells.set(key,[j,j+1])
  else cells.get(key)[1]=j+1
  coords.set(v[i].pos,3*j)
  for(const [joint,t] of Object.entries(v[i].weights))if(t>0){
   ids.push(+joint);samples.push(t*area[i])
  }
  ends[j+1]=ids.length
 }
 const offsets=[]
 for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)for(let c=-2;c<=2;c++)offsets.push(hash(a,b,c))
 const totals=new Float64Array(32)
 for(const [i,p] of v.entries()){
  const [x,y,z]=p.pos
  const r=rule(x,y,z,p)
  if(!r)continue
  totals.fill(0)
  const threshold=Math.min(sq,r*r)
  // Keep the far knee out of the paint sample. Taper the constraint
  // near the crotch, where both thighs share a row of vertices.
  const opposite=ease((y-split)*7)
  for(const off of offsets){
   const cell=cells.get(keys[i]+off)
   if(!cell)continue
   for(let j=cell[0];j<cell[1];j++){
    const a=3*j,dx=x-coords[a],dy=y-coords[a+1],dz=z-coords[a+2]
    const d=dx*dx+dy*dy+dz*dz
    if(d>=threshold)continue
    const w=1-d/threshold
    const k=w*w*w*(coords[a]*x<0?opposite:1)
    for(let n=ends[j];n<ends[j+1];n++)totals[ids[n]]+=k*samples[n]
   }
  }
  const weights={}
  let all=0
  for(let k=0;k<totals.length;k++)all+=totals[k]
  if(!all)continue
  for(let k=0;k<totals.length;k++)if(totals[k]>0)weights[k]=totals[k]/all
  p.weights=weights
  p.binding=encode(weights)
 }
 return mesh
}
