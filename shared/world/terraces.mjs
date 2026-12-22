// Solid terraces and the stair flights that reach them. Quarter-turns
// measure ascent from south. The surface follows the nosing of each
// tread, with no small vertical jumps for the camera to follow.
import {landing} from './bellhaven/quay.mjs'
import {towns,local,place} from './atlas.mjs'

export const terraces=[],overlooks=[],balustrades=[]
export function stairPoint(t,along,across=0){
 return {x:t.ax+t.dx*along+t.dz*across,z:t.az+t.dz*along-t.dx*across}
}
function terrace(town,id,name,bounds,ascent,rise,mark){
 const base=towns[town].h
 const [x0,z0]=local(town,bounds[0],bounds[1]),[x1,z1]=local(town,bounds[2],bounds[3])
 const [ax,az]=local(town,ascent[0],ascent[1]),[,,q,span]=ascent
 const dx=Math.round(Math.sin(q*Math.PI/2)),dz=Math.round(Math.cos(q*Math.PI/2))
 const run=dx===1?x0-ax:dx===-1?ax-x1:dz===1?z0-az:az-z1
 if(run<=0||rise/run>.8)throw Error('Stair pitch at '+id)
 const t={town,id,x0,z0,x1,z1,ax,az,q,dx,dz,span,run,base,rise}
 const {x,z}=stairPoint(t,run)
 const stairW=span*Math.abs(dz),stairD=span*Math.abs(dx)
 if(x-stairW/2<x0||x+stairW/2>x1||z-stairD/2<z0||z+stairD/2>z1)throw Error('Stair landing at '+id)
 terraces.push(t)
 overlooks.push({id,name,...place(town,...mark),overlook:true})
 // Lower rails along stair flights, high backs on the exposed sides
 // of the deck. Visitors can jump these or use the open ends.
 function rail(a,b,u,v,low=false){
  const n=low?Math.ceil(run/.43):1
  for(let i=0;i<n;i++){
   const k=(i+.5)/n
   balustrades.push({id,x:a+(u-a)*k,z:b+(v-b)*k,w:Math.abs(u-a)/n||.14,d:Math.abs(v-b)/n||.14,h:low?.87:1.04})
  }
 }
 for(const s of [-1,1]){
  const offset=s*(span/2-.155)
  const a=stairPoint(t,.38,offset),b=stairPoint(t,run-.05,offset)
  rail(a.x,a.z,b.x,b.z,true)
 }
 if(town==='rose'){
  rail(x0+.18,z0+.18,x-span/2+.11,z0+.18)
  rail(x+span/2-.11,z0+.18,x1-.18,z0+.18)
 }else if(dx){
  for(const z of [z0+.18,z1-.18])rail(x0+.19,z,x1-.19,z)
 }else{
  for(const x of [x0+.18,x1-.18])rail(x,z0+.19,x,z1-.19)
 }
}
terrace('rose','portwatch','West signal bell',[-36,35.25,-11.5,39.75],[-17.5,21,0,4],8.929,[-29,37.75])
terrace('rose','starwatch','East signal bell',[11.5,35.25,36,39.75],[15.25,22.625,0,3.75],8.929,[29,37.75])
terrace('arbor','rookloft','Nest of the blue shrike',[-36.5,19,-30.5,30],[-33.75,6,0,3.5],6.552,[-33.5,27])
terrace('arbor','windloft','Nest of the golden shrike',[14.5,31.5,24.5,37.5],[4,34.5,1,3.5],7.176,[21,34.5])
terrace('silk','morningstar','The wandering telescope',[16,35,32,42],[6,38.5,1,4.5],3.7,[27.5,38.25])

// The interaction point stays on the open side of each object. This lets
// the compass route end on clear boards instead of through a plinth.
export const displays=[
 {id:'portwatch',kind:'signal',...place('rose',-29,38.94),w:2.86,d:.83,h:3.71,q:2},
 {id:'starwatch',kind:'signal',...place('rose',29,38.94),w:2.86,d:.83,h:3.71,q:2},
 {id:'rookloft',kind:'nest',...place('arbor',-35.53,27),w:1.04,d:1.47,h:1.87,q:1},
 {id:'windloft',kind:'nest',...place('arbor',21,36.58),w:1.47,d:1.04,h:1.87,q:2},
 {id:'morningstar',kind:'glass',...place('silk',27.5,40.52),w:1.79,d:1.74,h:2.36,q:0}
]

// Placing an index on each of the two rectangles avoids testing the
// empty part of the L when laying streets or placing props.
export const platforms=terraces.flatMap(t=>{
 const {x0,z0,x1,z1,run,dx,dz,span}=t
 return [
  {t,x:(x0+x1)/2,z:(z0+z1)/2,w:x1-x0,d:z1-z0,stairs:false},
  {t,...stairPoint(t,run/2),w:dx?run:span,d:dz?run:span,stairs:true}
 ]
})
platforms.push(...landing)
