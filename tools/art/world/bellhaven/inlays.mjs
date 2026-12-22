// Inlaid floors are assembled edge to edge in XZ. The height never
// depends on the surrounding terrain or the angle of the building.
import {dye} from '../../render/mesh.mjs'
import {T,Y,PI,TAU} from '../../render/math.mjs'
import {rug} from '../rugs.mjs'
import {sides,heart,honey,gilt,steel,chalk,linen} from '../joinery.mjs'
const {cos,sin}=Math
function inlay(m,plot,w,d,cloth){
 const isStar=plot==='hours',scale=.217
 const r=Math.min(w*scale,d*.276)
 const base=plot==='sound'?'175766':isStar?'1a2549':cloth
 const n=isStar?96:plot==='watch'?56:plot==='sound'?84:48
 const mat=plot==='briar'||plot==='sound'?15:4
 const pt=(i,t,h)=>[r*t*sin(TAU*i/n),h,r*t*cos(TAU*i/n)]
 let last=Array.from({length:n},(_,i)=>pt(i,1,.004))
 const circle=(scale,color,h=.016,material=mat)=>{
  const next=last.map((_,i)=>pt(i,typeof scale==='function'?scale(i):scale,h))
  for(let i=0;i<n;i++){
   const j=(i+1)%n,c=typeof color==='function'?color(i):color
   const slice=[last[i],last[j],next[j],scale===0?null:next[i]]
   m.face(...slice,c,material,.171,.414,[0,1,0])
  }
  last=next
 }
 circle(.973,heart)
 circle(.948,gilt)
 circle(.86,i=>isStar?(i%4===0?honey:base):i%2?dye(cloth,.83):cloth)
 circle(.839,linen)
 if(isStar){
  circle(.752,base)
  circle(i=>i%8===0?.479:i%8===4?.675:.738,i=>i%4===0?'99bcea':base)
  circle(.451,base)
  circle(.443,gilt)
  circle(.33,base)
  circle(i=>i%12===0?.113:.324,i=>i%12<1?honey:i%12===11?chalk:base)
  circle(.089,base)
  circle(0,gilt)
 }else if(plot==='sound'){
  for(let j=0;j<4;j++){
   const wave=i=>.754-.165*j+.039*sin(i*TAU/14+j*.73)
   circle(wave,j%2?'367078':'235170')
   circle(i=>wave(i)-.047,j%2?'70dbcc':'c8f7e1')
  }
  circle(.088,base)
  circle(0,linen)
 }else{
  const leaf=plot==='briar'
  circle(.747,base)
  circle(i=>i%4===0?.287:i%2?.671:.744,i=>i%4===0?honey:i%4===3?linen:base)
  circle(.247,base)
  circle(.213,leaf?'92c265':gilt)
  circle(.128,base)
  circle(0,leaf?'edd59e':honey)
 }
}

// Tanners leave the working floor clear. In a weaver's shop the cloth
// runner is a sample of the three working dyes at the loom.
export function tradeFloor(m,room,p){
 const {plot,w,d}=room
 switch(plot){
  case 'watch':case 'hours':case 'sound':case 'briar':
   inlay(m,plot,w,d,p.cloth)
   break
  case 'copper':case 'kiln':case 'hide':case 'elm':case 'saddle':{
   const width=w*.173
   for(const s of sides){
    const c=plot==='saddle'||plot==='elm'?'663823':steel
    for(const k of [.043,.154]){
     const u=s*(width+k),v=d*.5-.51
     m.face([u-.021,.011,v],[u+.021,.011,v],[u+.021,.011,-v],[u-.021,.011,-v],c,6,.053,d*.75)
    }
   }
   break
  }
  case 'needle':case 'fletchers':{
   const colors=plot==='needle'?['314f69','982650','448989']:['21564a','8a652c','21564a']
   for(let i=-1;i<=1;i++)m.at(T(0,0,i*d*.24),()=>rug(m,1.411,d*.112,colors[i+1],p.post,5))
   break
  }
  case 'key':case 'facet':
   m.at(Y(PI*.25),()=>rug(m,1.455,1.455,p.cloth,p.post,plot==='key'?4:6))
   break
  case 'boat':case 'wort':case 'apiary':case 'lodge':
   m.at(T(.347,0,.387),()=>m.at(Y(PI*.5+.132),()=>rug(m,.811,1.472,p.cloth,p.post,6)))
   break
  default:return false
 }
 return true
}
