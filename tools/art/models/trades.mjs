// Worn wood, wrapped grips and peened edges use the character materials.
// +Y is the length of the shaft, the origin is the rear hand.
import {Mesh} from '../render/mesh.mjs'
import {T,X,Y,Z,chain,PI} from '../render/math.mjs'
import {gilt,edge,iron,leather,gem} from './regalia.mjs'
const {cos,sin}=Math
const brass='c37a3c',steel='5b657a',ash='a66634'
function grip(m,top,r){
 m.loft([[-.264,r*.17],[-.219,r*1.13],[-.169,r],[-.121,r*.78],[top,r*.79]],10,ash,-14)
 m.loft([[-.087,r],[.348,r*.919]],10,leather,-14)
 for(let i=0;i<9;i++){
  const y=i*.051-.081
  m.at(chain(T(0,y,0),Z(i%2?.13:-.13)),()=>m.loft([[-.011,r*1.037],[.012,r*1.056]],10,i%3?'9d582f':brass,-14))
 }
 for(const y of [-.226,-.108,.353,top-.058])m.loft([[y-.03,r],[y-.021,r*1.14],[y+.021,r*1.14],[y+.034,r]],10,gilt,-12)
}
export function fishingRod(){
 const m=new Mesh()
 grip(m,.672,.041)
 m.tube([[0,.62,0,.033],[0,1.284,.013,.024],[0,1.817,.079,.014],[0,2.218,.18,.011],[0,2.481,.302,.008]],ash,-14,9)
 for(const [y,z,r] of [[.658,0,.036],[1.281,.015,.028],[1.812,.078,.023],[2.219,.186,.018],[2.472,.301,.014]]){
  m.tube([[0,y-.017,z-.004,r],[0,y+.021,z+.009,r]],gilt,-12,8)
  m.at(chain(T(0,y,z+.034),X(PI*.5)),()=>m.loop(0,0,0,.031,.007,edge,-12,9))
 }
 m.at(chain(T(.092,.091,.088),Z(PI*.5)),()=>{
  m.loft([[-.072,.09],[-.05,.105],[-.044,.076],[.056,.076],[.062,.109],[.078,.087]],14,steel,-12)
  m.loft([[-.028,.084],[.034,.084]],14,'e8e4ce',-11)
  for(const s of [-1,1])m.loft([[s*.094,.051],[s*.084,.097]],14,gilt,-12)
  m.tube([[0,-.099,0,.017],[0,-.12,.119,.017],[0,-.177,.122,.022]],brass,-12,7)
 })
 return m
}
export function pick(){
 const m=new Mesh()
 grip(m,1.135,.049)
 m.loft([[.861,.043],[.938,.076],[1.119,.081],[1.145,.052]],10,brass,-12)
 for(const s of [-1,1])m.at(Y(s*PI*.5),()=>{
  m.tube([[0,1.034,0,.115],[.147,1.037,0,.096],[.265,.993,0,.071],[.378,.912,0,.041],[.47,.816,0,.003]],steel,-12,7,.774)
  m.tube([[.032,1.139,0,.011],[.118,1.128,0,.017],[.269,1.065,0,.011],[.394,.942,0,.01],[.467,.82,0,.003]],edge,-12,5)
  m.tube([[0,1.024,.076,.031],[.149,1.036,.063,.021],[.259,.993,.048,.014],[.392,.905,.019,.004]],iron,-12,5)
 })
 m.timber(0,1.028,0,.218,.2,.205,brass,-12,.28)
 for(const s of [-1,1])gem(m,.108*s,1.026,0,.052,'7cdaff',1.17)
 return m
}
export function sickle(){
 const m=new Mesh()
 grip(m,.384,.032)
 m.at(T(.093,.602,.015),()=>{
  const arc=(t,r,z)=>[-cos(t)*r,sin(t)*r,z]
  const at=t=>-.998+4.217*t
  for(let i=0;i<17;i++){
   const a=i/17,b=(i+1)/17
   const band=(k,point)=>arc(at(k),.264-(.045+.065*sin(k*PI))*(1-k)*1.5*point,point*.018)
   m.face(band(a,0),band(b,0),band(b,1),band(a,1),i%3?'bdcfdb':iron,-12)
   m.face(band(a,.72),band(b,.72),band(b,1),band(a,1),'f7efd3',-12)
  }
  m.tube(Array.from({length:18},(_,j)=>[...arc(at(j/17),.264,0),.018*(1-j/18)]),brass,-12)
 })
 m.timber(0,.387,.01,.131,.088,.087,gilt,-12)
 gem(m,0,.401,.053,.041,'8dfa76')
 return m
}
