import {dye} from '../render/mesh.mjs'
import {sides,linen,honey} from './joinery.mjs'

// A woven field and mitred bands share edges. There is only one point
// of cloth at each height, even at shallow angles down the whole room.
export function rug(m,w,d,cloth,welt,petals=8){
 const y=.019
 const ring=(x,z,h=y)=>[[-x,h,z],[x,h,z],[x,h,-z],[-x,h,-z]]
 let outer=ring(w,d,-.002)
 const border=(inner,c)=>{
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   m.face(outer[i],outer[j],inner[j],inner[i],c,15,i%2?d:w,.08)
  }
  outer=inner
 }
 border(ring(w-.009,d-.009),dye(welt,.67))
 for(const [k,hue] of [[.026,welt],[.052,honey],[.129,cloth],[.148,linen],[.172,welt]]){
  border(ring(w*(1-k),d-w*k),hue)
 }
 m.face(...outer,cloth,15,w*.87,d*.84)
 // Embroider a single flat star. Inset its centre instead of stacking
 // a second stamp across the middle of the runner.
 const a=y+.003,r=Math.min(w*.573,d*.451)
 const point=(j,s)=>[r*s*Math.sin(j*Math.PI/petals),a,r*s*Math.cos(j*Math.PI/petals)]
 for(let i=0;i<petals*2;i++){
  const p=point(i,i%2?.542:1),q=point(i+1,i%2?1:.542)
  const u=point(i,.274),v=point(i+1,.274)
  m.face(p,q,v,u,i%2?honey:linen,15)
  m.face(u,v,[0,a,0],null,dye(cloth,1.4),15)
 }
 for(const s of sides)for(const t of sides){
  for(const k of [.41,.713]){
   const x=s*w*.591,z=t*d*k,b=Math.min(w*.137,d*.066)
   m.face([x-b,a,z],[x,a,z+b],[x+b,a,z],[x,a,z-b],k>.5?honey:linen,15)
  }
 }
}
