import {PI,TAU} from '../../render/math.mjs'
import {mix,smooth} from '../../../../shared/world.mjs'
import {contour} from './face.mjs'
import {surface,hair,shade,hue,gold,ring,profile,metal} from './sculpt.mjs'
import {tress} from './tresses.mjs'

const {abs,cos,sin,max,min,pow}=Math

function whiskers(m,a,kind,face){
 const {hair:c,low}=a,handle=kind==='moustache',anchor=kind==='goatee'
 const neat=kind==='trim'||anchor
 for(let s of [-1,1]){
  const length=handle?.148:neat?.081:.113
  const p=(u,y,r,raise,angle)=>{
   const x=s*length*u
   return [x,y,face(x,y)+raise,r,r*.49,angle*s]
  }
  // Start below the nostril. Curl up at the end of the handlebar and
  // follow the upper lip very closely on the two shorter styles.
  const path=[
   p(.006,.129,.004,.004,0),p(.18,.132,.012,.008,0),
   p(.43,.128,neat?.012:.017,.01,.093),p(.717,.117,neat?.009:.016,.014,.025),
   p(.91,handle?.122:anchor?.092:.103,neat?.005:.012,.015,-.14),
   p(1,handle?.137:anchor?.079:.095,.001,.012,-.2)
  ]
  if(handle){
   path.splice(3,3,[s*.105,.123,.179,.016],[s*.139,.145,.176,.011],[s*.143,.163,.173,.005],[s*.128,.16,.17,.001])
  }
  tress(m,path,shade(c,1.08),[s*.26,0,1],low)
 }
}

function mantle(m,a,kind,face,shape){
 const {hair:c,low}=a,stubble=kind==='scruff',short=stubble||kind==='trim'
 const style=kind==='sage'?.236:kind==='full'?.114:kind==='forge'?.104:kind==='goatee'?.066:.018
 const chin=kind==='goatee'
 const tone=stubble?(a.civil?hue(c,a.skin,.49):'ffffff'):c
 const mat=stubble&&!a.civil?-30:hair
 // A single curved strip follows the cheeks into the beard. Its lower edge
 // rolls back under the chin. Darker grooves meet the tufts at the hem.
 surface(m,low?24:48,low?7:13,(u,v)=>{
  const t=u*2-1,k=abs(t)
  const angle=t*(chin?.407:1.328)
  const side=smooth(.68,1,k)
  const top=(chin?.077:.076+.071*pow(k,1.9)+.068*side)+.004*cos(9*angle)+.003*cos(33*angle)
  const arc=min(1,(1-v)/(short?.919:.724))
  const y=mix(top,chin?.029:.026+.06*k*k,arc)
  const [,r]=profile(shape,y)
  const x=r*sin(angle),z=face(x,y)
  const white=stubble?.0035:short?.009:.016
  const raised=white*(.36+.65*smooth(0,.134,arc))+.0024
  const curl=smooth(.64,1,1-v)
  const push=stubble?.004:short?.014:.023
  const w=x+sin(angle)*raised
  const d=z+cos(angle)*raised
  const down=stubble?.012:style*(1-.59*k*k)
  const strain=1+.39*max(0,sin(arc*PI-k))*(short?.09:.42)
  return [w*strain*(1-.219*curl),y-down*curl,d+push*arc*(short?.41:1)*(.46+.54*cos(4*angle))-.036*curl*curl]
 },(u,v)=>shade(tone,.826+.086*sin(31*u+v)+.058*cos(121*u+4*v)+.075*v),mat)
 if(stubble)return
 const n=short?4:chin?2:6
 for(let i=-n;i<=n;i++){
  const t=i/n,k=abs(t),s=t<0?-1:1
  const x=t*(chin?.041:.128)
  const root=chin?.072:.074+.089*k**2
  const r=short?.027:chin?.028:.033
  const z=face(x,root)+.002
  const end=short?-.011+.079*k*k+.006*cos(i*3.1):chin?-.074+.03*k+.004*sin(i*3.17):-.006-style*(1-.47*k)+.088*k*k+.011*cos(i*2.82)
  const front=short?.18:chin?.183:.188
  const zz=front-k*k*(chin?.018:.047)
  const path=[
   [x,root,z-.006,r*.35],[x*1.04,root-.019,z+.012,r*.81],
   [x*.981,.026+(chin?.005:.061)*k*k,zz+.005,r,.017],
   [x*.94,.5*(root+end)-.03,zz+.015,r*.82,.013,.21],
   [x*(chin?.59:.77)+.008*sin(i*3),end,zz+(short?-.029:.002),.001]
  ]
  if(short)path.splice(3,1)
  tress(m,path,shade(c,.97+.13*sin(i*4.116)),[s*k*.56,0,1],low)
 }
}

export function beard(m,a){
 const kind=a.whiskers||a.beard
 if(!kind||kind==='none')return
 const {face,shape}=contour(a),c=a.hair
 if(kind==='walrus'||kind==='fork'){
  if(kind==='fork')mantle(m,a,'trim',face,shape)
  for(const s of [-1,1])for(let i=0;i<4;i++){
   let x=s*(.008+i*.011)
   const line=kind==='fork'?[[x,.064,.165,.011],[x,.028,.181,.024],[x+s*.021,-.054,.191,.02],[x+s*.046,-.108+.007*i,.176,.001]]:
    [[x,.128,.187,.013],[x+s*.026,.119,.201,.019],[x+s*.044,.095,.181,.022],[x+s*.05,.057+.004*i,.165,.001]]
   tress(m,line,shade(c,.95+.043*i),[0,0,1],a.low)
  }
  return
 }
 if(!['moustache','sideburns'].includes(kind))mantle(m,a,kind,face,shape)
 if(!['scruff','sideburns'].includes(kind))whiskers(m,a,kind,face)
 if(!['moustache','goatee','scruff'].includes(kind)){
  const side=kind==='sideburns'
  for(let s of [-1,1]){
   const wing=[[s*.164,.241,.077,.016],[s*.155,.171,.098,.024],
    [s*.144,.122,.113,.029],[s*.123,.083,.132,.027],
    [s*.098,side?.108:.062,.145,.001]]
   tress(m,wing,shade(c,.78),[s*.79,0,1],a.low)
   if(side)tress(m,[[s*.151,.144,.091,.012],[s*.14,.087,.114,.028],[s*.101,.057,.151,.022],[s*.077,.069,.157,.001]],c,[s*.68,0,1],a.low)
  }
 }
 if(kind==='forge'){
  for(const s of [-1,1]){
   for(let j=0;j<3;j++){
    const path=Array.from({length:13},(_,i)=>{
     const phase=i*.79+j*TAU/3
     return [s*(.049+.016*sin(phase)),.011-i*.015,.202+.014*cos(phase*2),i===12?.001:.025]
    })
    tress(m,path,shade(c,.92+j*.092),[0,0,1],a.low)
   }
   ring(m,[[-.128,.041,.039,s*.049,.203],[-.121,.044,.047,s*.05,.203],[-.1,.042,.044,s*.053,.203]],gold,metal)
  }
 }
}
