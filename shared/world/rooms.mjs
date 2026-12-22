// All house dimensions are measured in metres. The porch faces local +Z.
// Render meshes, collision boxes and the camera use these same door jambs.
import {settlements} from './terrain.mjs'
import {buildings} from './buildings.mjs'

const sides=[[1,0],[0,1],[-1,0],[0,-1]]
export function localPoint(room,u,v){
 const [c,s]=sides[(room.q+4)%4]
 return {x:room.x+u*c+v*s,z:room.z-u*s+v*c}
}
export function localBox(room,u,v,w,d){
 const side=room.q%2!==0
 return {...localPoint(room,u,v),w:side?d:w,d:side?w:d}
}

const districts={
 haven:['home','library','kitchen','woodshop','tailor','apothecary','home','home','home'],
 cross:['kitchen','home','apothecary'],marsh:['home'],frost:['library','tailor'],
 kiln:['woodshop','home'],lantern:['kitchen','tailor'],tide:['home'],veil:['apothecary','library'],
 crown:['home','library'],penny:['kitchen'],rookery:['library','woodshop'],kettle:['home'],moss:['tailor']
}
const serial={}
export const rooms=[]
for(const [kind,x,z,q,w,d,roof,job] of buildings){
 if(!['house','inn','forge','hall'].includes(kind))continue
 const town=settlements.find(t=>Math.hypot(x-t.x,z-t.z)<t.r+4)?.id||'haven'
 const count=serial[town]||0
 const use=job||(kind==='inn'?'tavern':kind==='forge'?'foundry':districts[town]?.[count]||'home')
 if(kind==='house')serial[town]=count+1
 const door=kind==='hall'?5.2:w>=9?3.12:2.56
 const ceiling=kind==='hall'?7.6:kind==='inn'?4.15:kind==='forge'?3.94:3.72
 const room={id:rooms.length+1,x,z,q,w,d,kind,town,use,door,roof,ceiling}
 const depth=kind==='hall'?.58:.34,a=w/2,b=d/2
 const walls=[],furnishings=[]
 const wall=(u,v,width,length)=>walls.push(localBox(room,u,v,width,length))
 wall(0,-b+depth/2,w,depth)
 for(const s of [-1,1]){
  wall(s*(a-depth/2),0,depth,d)
  wall(s*(a+door/2)*.5,b-depth/2,a-door/2,depth)
 }
 const add=(name,u,v,turn,width,length,h)=>{
  const bounds=localBox(room,u,v,turn%2?length:width,turn%2?width:length)
  furnishings.push({name,u,v,turn,h,...bounds})
 }
 // The central strip remains clear from the street into the room.
 const left=-a+.92,right=a-.97,back=-b+.92
 if(kind==='hall'){
  const court=use==='court'
  add(court?'throne':'orrery',0,back+1,0,1.91,2.04,court?3.9:3.38)
  for(const s of [-1,1]){
   for(const v of [-b*.51,0,b*.51])add('column',s*a*.64,v,0,1.08,1.08,7.6)
   for(const v of [-b*.3,b*.3])add(court?'seat':'shelf',s*a*.85,v,-s,2.01,.92,1.96)
   for(const v of [-b*.27,b*.27])add('brazier',s*3.1,v,0,.92,.92,1.45)
  }
 }else{
  const hearth=use==='foundry'||use==='kitchen'||use==='tavern'
  const workingHeight={apothecary:1.75,woodshop:1.17,tailor:2.08,lapidary:3.38,library:1.26,foundry:1.1,kitchen:1.09}
  const craft={apothecary:'elixirs',woodshop:'bench',tailor:'loom',lapidary:'orrery',library:'desk',foundry:'anvil',kitchen:'board'}
  if(use==='tavern'){
   add('hearth',0,back+.12,0,2.2,1.18,3.74)
   add('bar',left+.28,-.38,1,2.9,1.08,1.17)
   add('cask',left+.19,b-1.11,0,1.06,1.06,1.38)
   add('table',right-.46,-.22,3,2.47,1.81,1.12)
  }else if(use==='home'){
   add('bed',left+.24,-.31,0,1.38,2.74,1.03)
   add('dresser',right,-.27,-1,1.66,.97,2.19)
   if(w>=7)add('chest',.09,back,0,1.73,.91,1.06)
  }else{
   add(craft[use],left+(use==='lapidary'?.66:.34),-.16,1,2.24,use==='lapidary'?1.84:1.34,workingHeight[use])
   add(hearth?'hearth':'shelf',right-.15,-.06,-1,2.23,1.17,hearth?3.74:2.67)
   if(w>=8)add(use==='foundry'?'rack':'chest',0,back,0,1.77,.97,use==='foundry'?2:1.02)
  }
 }
 Object.assign(room,{walls,furnishings,threshold:localPoint(room,0,b),approach:localPoint(room,0,b+1.6)})
 rooms.push(room)
}
export const roomAt=(x,z)=>rooms.find(r=>r.x===x&&r.z===z)
export function indoors(x,z){
 return rooms.find(r=>Math.abs(x-r.x)<(r.q%2?r.d:r.w)*.5&&Math.abs(z-r.z)<(r.q%2?r.w:r.d)*.5)
}
