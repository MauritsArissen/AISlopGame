// Room floors still belong to the terrain. A roof is a separate surface
// above the same XZ position, with a clear passage under its ceiling.
import {sweptRoof,stacks} from './bellhaven/houses.mjs'
import {rooms,localPoint} from './rooms.mjs'
import {extent,onPlan} from './plan.mjs'
import {ground} from './terrain.mjs'
const {abs,min,max,ceil,floor,hypot}=Math
export const roofPitch={haven:.94,cross:.79,marsh:1.31,frost:1.4,kiln:.58,lantern:.77,tide:.74,veil:.92,
 crown:.9,penny:1.14,rookery:.83,kettle:1.2,moss:.81,rose:.87,arbor:1.34,silk:.72,fox:.86,lion:.87,reed:.86,chord:1.04,wren:1.28,brass:.67,sleet:1.26,firn:1.47}
export const domeProfile=[[0,.94],[.037,1],[.09,1.016],[.164,1.008],[.312,.926],[.456,.792],[.598,.596],[.712,.371],[.773,.245],[.854,.168],[.933,.097],[1,.029]]
export function roofPlan(room){
 const {town,kind,ceiling}=room,inn=kind==='inn',hall=kind==='hall'
 const w=room.w+(inn?.46:0),d=room.d+(inn?.46:0),y=ceiling+(inn?2.54:0)
 const sail=room.plot==='sound'||room.plot==='boat'||['lantern','rookery','reed'].includes(town),straw=['fletchers','apiary'].includes(room.plot)||['cross','tide','penny'].includes(town)
 const a=w/2+(straw?.835:.558),b=d/2+(['frost','kettle'].includes(town)?.921:.591)
 const rise=min(hall?8.69:6.62,w*.5*(room.pitch||roofPitch[town]))
 const curve=(s,t,u)=>[s*a*t,y+rise*(1-(1+(sail?.184:.36))*t+(sail?.184:.36)*t*t)+.175*u*u+.177*t**4+(sail?.53*u**6:0),b*u]
 return {a,b,y,w,d,rise,curve}
}

export const roofs=[]
const grid=new Map()
function layer(room,u,v,a,b,n,m,top){
 const {x,z}=localPoint(room,u,v)
 const base=ground(room.x,room.z),bottom=base+room.ceiling
 const r={room:room.id,x,z,a,b,n,m,axis:room.axis,bottom,levels:[]}
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
  r.levels.push(Math.round(1000*(base+top(a*(2*i/n-1),b*(2*j/m-1)))))
 }
 roofs.push(r)
 const [w,d]=extent(a,b,r.axis)
 for(let i=floor((x-w)/8);i<=floor((x+w)/8);i++)for(let j=floor((z-d)/8);j<=floor((z+d)/8);j++){
  const k=i*1024+j
  if(!grid.has(k))grid.set(k,[])
  grid.get(k).push(r)
 }
}
for(const room of rooms){
 const {town,kind}=room,hall=kind==='hall'
 const {a,b,y,w,d,rise,curve}=roofPlan(room)
 const dome=town==='silk'||town==='lion'
 const profile=sweptRoof(room.shape)
 if(profile){
  layer(room,0,0,a,b,40,36,(x,z)=>y+.112+rise*profile(abs(x)/a,abs(z)/b))
  if(room.shape==='glasshouse')layer(room,0,0,1.26,1.26,8,8,(x,z)=>y+rise+1.141+2.18*max(0,1-hypot(x,z)/1.44))
  if(room.plot==='key')layer(room,w*.323,-d*.261,1.07,1.07,8,8,(x,z)=>y+rise*.49+3.26+3.75*max(0,1-hypot(x,z)/1.37))
 }else if(['foundry','parapet','observatory'].includes(room.shape)){
  const observatory=room.shape==='observatory',edge=room.shape==='parapet'?1.31:.737
  const rad=min(w,d)*.406
  layer(room,0,0,w/2+.528,d/2+.528,42,42,(u,v)=>{
   const rim=min(w/2-abs(u),d/2-abs(v))<.021?edge:.457
   if(observatory){
    const t=hypot(u,v)/rad
    if(t<1.008)return y+1.967+4.05*Math.sqrt(max(0,1-t*t))
   }
   return y+rim
  })
  if(room.shape==='foundry')for(const [x,z,r,h] of stacks)layer(room,w*x,d*z,r*.79,r*.79,1,1,()=>y+h)
  if(room.shape==='parapet')layer(room,0,-d*.185,2.4,2.4,1,1,()=>y+6.84)
 }else if(dome||town==='kiln'){
  const over=dome?.493:.327,r=min(w,d)*(hall?.414:.391)
  const deck=y+.357
  layer(room,0,0,w/2+over,d/2+over,2*ceil(w*2),2*ceil(d*2),(x,z)=>{
   const edge=min(w/2-abs(x),d/2-abs(z))
   const rail=edge<.19?y+.98:deck
   if(!dome)return rail
   const t=hypot(x,z)/r
   for(let j=domeProfile.length-1;j>=3;j--){
    const [h,k]=domeProfile[j],[lo,l]=domeProfile[j-1]
    if(t<=l)return max(rail,y+.289+r*(hall?1.52:1.168)*(h+(lo-h)*max(0,(t-k)/(l-k))))
   }
   return rail
  })
  if(!dome)layer(room,-w*.283,-d*.086,.57,.57,1,1,()=>y+2.301)
 }else if(['veil','arbor','fox','moss'].includes(town)){
  const r=w*.613,l=d*.635,h=min(8,r*roofPitch[town])
  layer(room,0,0,r,l,36,36,(x,z)=>{
   const radius=min(1,hypot((x-.48)/r,z/l))
   return y+.18+h*(1-Math.pow(max(0,(radius-.183)/.889),1/1.26))
  })
 }else{
  // Use the tile vertices, with extra samples for the ridge cap.
  layer(room,0,0,a,b,36,8,(x,z)=>{
   const t=abs(x)/a,i=min(8,floor(t*9)),u=z/b
   const lo=curve(1,i/9,u)[1],hi=curve(1,(i+1)/9,u)[1]
   // Feet rest on the raised lips of the shingles.
   return lo+(hi-lo)*(9*t-i)+.055+max(0,.247-abs(x),.169-(a-abs(x)),.172-(b-abs(z)))
  })
  if(hall)layer(room,0,-d*.145,2.95,2.95,1,1,()=>y+rise+10.2)
  else if(kind==='inn'||kind==='forge'||room.use==='kitchen'){
   layer(room,-w*.196,-d*.26,.58,.54,1,1,()=>y+rise*.863+1.063)
  }else layer(room,w*.09,-d*.3,.47,.44,1,1,()=>y+rise*.94+.62)
 }
}

export function roofAt(x,z){
 const group=grid.get(floor(x/8)*1024+floor(z/8))
 if(!group)return null
 let result=null
 for(const r of group){
  const {u,v}=onPlan(r,x,z)
  if(abs(u)>r.a||abs(v)>r.b)continue
  const p=(u/r.a+1)*.5*r.n,q=(v/r.b+1)*.5*r.m
  const i=min(floor(p),r.n-1),j=min(floor(q),r.m-1)
  const s=p-i,t=q-j,k=j*(r.n+1)+i,h=r.levels
  const a=h[k]*(1-s)+h[k+1]*s,b=h[k+r.n+1]*(1-s)+h[k+r.n+2]*s
  const top=(a*(1-t)+b*t)*.001
  if(!result||top>result.top)result={top,bottom:r.bottom,room:r.room}
 }
 return result
}
