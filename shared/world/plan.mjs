// Floor plans face local +Z, measured clockwise from south in quarter
// turns. Keep cardinal work exact and store the basis for oblique plots.
// An axis is [cos(yaw), sin(yaw)]. The Rust client receives these same
// coefficients, including the samples used by roof and sight queries.
const cardinal=[[1,0],[0,1],[-1,0],[0,-1]]
export function facing(q){
 return Number.isInteger(q)?cardinal[(q%4+4)%4]:[Math.cos(q*Math.PI/2),Math.sin(q*Math.PI/2)]
}
export function localPoint(plan,u,v){
 const [c,s]=plan.axis||facing(plan.q)
 return {x:plan.x+c*u+s*v,z:plan.z-s*u+c*v}
}
export function onPlan(plan,x,z){
 const [c,s]=plan.axis||facing(plan.q)
 x-=plan.x;z-=plan.z
 return {u:c*x-s*z,v:s*x+c*z}
}
export function footprint(x,z,q,w,d){
 if(Number.isInteger(q))return q%2?{x,z,w:d,d:w}:{x,z,w,d}
 return {x,z,w,d,axis:facing(q)}
}
export function localBox(room,u,v,w,d){
 const p=localPoint(room,u,v)
 return footprint(p.x,p.z,room.q,w,d)
}
export function extent(w,d,axis){
 if(!axis)return [w,d]
 const c=Math.abs(axis[0]),s=Math.abs(axis[1])
 return [c*w+s*d,s*w+c*d]
}
export function overlaps(b,x,z,r=0){
 const dx=x-b.x,dz=z-b.z
 if(!b.axis)return Math.abs(dx)<b.w*.5+r&&Math.abs(dz)<b.d*.5+r
 const [c,s]=b.axis
 return Math.abs(dx*c-dz*s)<b.w*.5+r&&Math.abs(dx*s+dz*c)<b.d*.5+r
}
// Separating axes for putting a second house or a garden object beside
// an angled wall. Padding is measured perpendicular to each tested face.
export function separated(a,b,padding=0){
 for(const [u,v] of [a.axis||cardinal[0],b.axis||cardinal[0]]){
  const [ac,as]=a.axis||cardinal[0],[bc,bs]=b.axis||cardinal[0]
  const [aw,ad]=extent(a.w,a.d,[u*ac+v*as,u*as-v*ac])
  const [bw,bd]=extent(b.w,b.d,[u*bc+v*bs,u*bs-v*bc])
  const dx=b.x-a.x,dz=b.z-a.z
  if(Math.abs(dx*u-dz*v)>=(aw+bw)*.5+padding||Math.abs(dx*v+dz*u)>=(ad+bd)*.5+padding)return true
 }
 return false
}
