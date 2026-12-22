// Room floors still belong to the terrain. A roof is a separate surface
// above the same XZ position, with a clear passage under its ceiling.
import {rooms,localPoint} from './rooms.mjs'
import {ground} from './terrain.mjs'
const {abs,min,max,ceil,floor,hypot}=Math
export const roofPitch={haven:.94,cross:.79,marsh:1.31,frost:1.4,kiln:.58,lantern:.77,tide:.74,veil:.92,
 crown:.9,penny:1.14,rookery:.83,kettle:1.2,moss:.81,rose:.87,arbor:1.34,silk:.72,fox:.86,lion:.87,reed:.86,chord:1.04,wren:1.28,brass:.67,sleet:1.26,firn:1.47}
export const domeProfile=[[0,.94],[.037,1],[.09,1.016],[.164,1.008],[.312,.926],[.456,.792],[.598,.596],[.712,.371],[.773,.245],[.854,.168],[.933,.097],[1,.029]]
export function roofPlan(room){
 const {town,kind,ceiling}=room,inn=kind==='inn',hall=kind==='hall'
 const w=room.w+(inn?.46:0),d=room.d+(inn?.46:0),y=ceiling+(inn?2.54:0)
 const sail=['lantern','rookery','reed'].includes(town),straw=['cross','tide','penny'].includes(town)
 const a=w/2+(straw?.835:.558),b=d/2+(['frost','kettle'].includes(town)?.921:.591)
 const rise=min(hall?8.69:6.62,w*.5*roofPitch[town])
 const curve=(s,t,u)=>[s*a*t,y+rise*(1-(1+(sail?.184:.36))*t+(sail?.184:.36)*t*t)+.175*u*u+.177*t**4+(sail?.53*u**6:0),b*u]
 return {a,b,y,w,d,rise,curve}
}

export const roofs=[]
const grid=new Map()
function layer(room,u,v,a,b,n,m,top){
 const {x,z}=localPoint(room,u,v),side=room.q%2!==0
 const base=ground(room.x,room.z),bottom=base+room.ceiling
 const r={room:room.id,x,z,a:side?b:a,b:side?a:b,n:side?m:n,m:side?n:m,bottom,levels:[]}
 // Only whole quarter turns are used. Bake the rotation once and send
 // the client the same millimetre samples the realm will query.
 for(let j=0;j<=r.m;j++)for(let i=0;i<=r.n;i++){
  const p=localPoint({x:0,z:0,q:-room.q},r.a*(2*i/r.n-1),r.b*(2*j/r.m-1))
  r.levels.push(Math.round(1000*(base+top(p.x,p.z))))
 }
 roofs.push(r)
 for(let i=floor((x-r.a)/8);i<=floor((x+r.a)/8);i++)for(let j=floor((z-r.b)/8);j<=floor((z+r.b)/8);j++){
  const k=i*1024+j
  if(!grid.has(k))grid.set(k,[])
  grid.get(k).push(r)
 }
}
for(const room of rooms){
 const {town,kind}=room,hall=kind==='hall'
 const {a,b,y,w,d,rise,curve}=roofPlan(room)
 const dome=town==='silk'||town==='lion'
 if(dome||town==='kiln'){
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
   return lo+(hi-lo)*(9*t-i)+max(0,.222-abs(x),.169-(a-abs(x)),.172-(b-abs(z)))
  })
  if(hall)layer(room,0,-d*.145,2.95,2.95,1,1,()=>y+rise+10.2)
  else if(kind==='inn'||kind==='forge'||room.use==='kitchen'){
   layer(room,-w*.196,-d*.26,.58,.54,1,1,()=>y+rise*.863+1.063)
  }
 }
}

export function roofAt(x,z){
 const group=grid.get(floor(x/8)*1024+floor(z/8))
 if(!group)return null
 let result=null
 for(const r of group){
  const u=x-r.x,v=z-r.z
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
