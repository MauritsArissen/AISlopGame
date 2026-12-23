import {Mesh,dye} from '../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI} from '../render/math.mjs'
import {emblem,gem,gilt,edge,dark,leather,iron} from '../models/regalia.mjs'
import {hewn,brace,stone as block,masonry,drum,shingles,portal,crown,chance,mix} from './masonry.mjs'
const {sin,cos,hypot,min,max,round}=Math
const abs_=Math.abs
export const wood='82533f',oak='ad7352',beam='804f39',stone='c9c4bd',steel='594447'
export function bell(m,x,y,z,s){
 m.at(chain(T(x,y,z),S(s)),()=>{
  m.loft([[-.74,.673],[-.673,.7],[-.49,.531],[-.209,.434],[.248,.386],[.428,.333],[.516,.15],[.584,.1],[.7,.1]],24,'eea43b',12)
  for(let [y,r] of [[-.689,.71],[-.495,.557],[.254,.4],[.327,.389]])m.loft([[y-.021,r],[y,r+.019],[y+.028,r-.006]],24,edge,12)
  m.loft([[-1,.032],[-.952,.121],[-.86,.158],[-.75,.084],[-.63,.045]],12,'a36130',12)
  for(let i=0;i<6;i++)m.at(Y(i*TAU/6),()=>emblem(m,0,-.06,.454,.186,edge,'ffb231'))
 })
}
export function flag(m,x,y,z,w,h,color='22418a'){
 m.at(T(x,y,z),()=>{
  m.beam([-w*.73,0,0],[w*.73,0,0],.082,.082,gilt,12)
  for(let i=0;i<10;i++){
   let x1=(i/10-.5)*w,x2=((i+1)/10-.5)*w
   let at=(x,f)=>[x,-h*f*(.79+.21*(1-Math.abs(x)*2/w)),sin(x*15)*.027+.15*f]
   m.face(at(x1,1),at(x2,1),at(x2,0),at(x1,0),!i||i===9?gilt:color,!i||i===9?12:15,.13,1)
  }
  for(let s of [-1,1]){
   m.tube([[s*w*.49,-h*.79,.165,.029],[0,-h,.169,.026]],edge,12)
   gem(m,s*w*.714,0,0,.071,gilt)
  }
  emblem(m,0,-h*.385,.11,w*.36,gilt,'ffbe52')
 })
}
export function lamp(m,x,y,z,s=1,lit=true){
 if(lit)m.light(x,y-.07*s,z,4.7+Math.min(1.43,s),.85+.28*s,'ffab53',.034)
 m.at(chain(T(x,y,z),S(s)),()=>{
  m.loft([[-.44,.061],[-.288,.191],[-.183,.133],[.129,.204],[.144,.235],[.305,.047],[.371,.048]],6,steel,13,{smooth:false})
  m.loft([[-.223,.166],[.107,.229]],6,'ffb342',-2,{smooth:false})
  for(let i=0;i<6;i++)m.at(Y(i*TAU/6),()=>m.tube([[0,-.258,.148,.014],[0,.124,.223,.016]],gilt,12,4))
  m.loop(0,.381,0,.079,.014,steel,13,9)
 })
}
function arch(m,x,y,z,r,h,depth,c,tex){
 const points=[[-r,0,z],[r,0,z]]
 for(let j=0;j<=12;j++)points.push([r*cos(PI*j/12),h+r*sin(PI*j/12),z])
 m.at(T(x,y,0),()=>m.relief(points,depth,c,tex))
}
function frame(m,x,y,z,r,h,color,w){
 let path=[[-r,0,z,w]]
 for(let i=0;i<=14;i++)path.push([-r*cos(PI*i/14),h+r*sin(PI*i/14),z,w])
 path.push([r,0,z,w])
 m.at(T(x,y,0),()=>m.tube(path,color,6,6))
}
function windowGlass(m,x,y,z,r,h,shutters=false){
 m.at(T(x,y,z),()=>{
  arch(m,0,0,.065,r,h,.085,'ffba59',-2)
  frame(m,0,0,.106,r,h,beam,.085)
  m.timber(0,(h+r)*.5,.142,.065,h+r,.06,wood)
  for(let y of [h*.48,h])m.timber(0,y,.145,r*2,.071,.061,wood)
  m.timber(0,-.06,.139,r*2+.32,.147,.311,oak)
  if(shutters)for(let s of [-1,1])m.at(chain(T(s*(r+.09),0,.085),Y(-s*.34)),()=>{
   m.timber(s*r*.45,h*.5,.014,r*.84,h,.094,'a48163')
   for(let y of [.087,h-.091])m.timber(s*r*.45,y,.073,r*.89,.103,.071,beam)
   m.beam([s*.073,.082,.08],[s*r*.77,h-.084,.08],.064,.05,beam)
  })
 })
}
export function spire(m,y,r,h,mat){
 const rows=[[y,r*1.09],[y+h*.085,r],[y+h*.3,r*.61],[y+h*.52,r*.37],[y+h*.89,r*.119],[y+h,r*.04]]
 m.loft([[y-.2,r*.901],...rows],12,'5b5f6c',mat,{u:r*2.7,v:h*.46})
 const big=r>1.3
 shingles(m,crown(rows),'dce1ea',{tex:mat,wrap:true,wide:big?.8:.5,high:big?.6:.4,lift:big?.1:.06,from:.05,lost:0,seed:r})
 for(let i=0;i<(big?6:4);i++){
  m.at(Y(i*TAU/(big?6:4)),()=>m.tube([[0,y,r*1.13,.1],[0,y+h*.085,r*1.03,.1],[0,y+h*.3,r*.66,.075],[0,y+h*.53,r*.41,.06],[0,y+h*.9,r*.13,.036],[0,y+h,.01,.02]],'b4925b',12,5))
 }
 m.loft([[y+h-.182,.107],[y+h+.062,.164],[y+h+.64,.018]],9,gilt,12)
 m.loft([[y-.17,r*.981],[y-.05,r*1.107],[y+.114,r*1.117]],12,stone,4,{u:r*2})
}
function tower(m,x,z,s,gate){
 m.at(chain(T(x,0,z),S(s)),()=>{
  const h=gate?6.9:10.2,r=2.536
  m.loft([[-1,r+.39],[.57,r+.39],[1.317,r],[h-.72,r*.887],[h-.32,r+.069],[h,r+.133]],12,'eee7df',4,{u:5,v:h*.75})
  const batter=y=>y<.57?r+.39:y<1.317?r+.39*(1.317-y)/.747:mix(r,r*.887,(y-1.317)/(h-2.037))
  drum(m,batter,-.7,1.22,'d6cdc5',{high:.48,wide:.98,proud:.15,seed:1})
  drum(m,batter,1.4,h-1,'eee7df',{high:.53,wide:.94,proud:.06,keep:.3,seed:2})
  drum(m,()=>r+.06,h-.76,h-.02,'dccdbf',{high:.37,wide:.86,proud:.2,seed:3})
  // Corbels under the walk, one to every pair of stones.
  for(let i=0;i<14;i++)m.at(Y(i*TAU/14),()=>hewn(m,[[0,h-1.32,r*.88],[0,h-.78,r+.2]],.29,.32,'c1a796',{tex:4,seed:i}))
  if(!gate)for(const s of [0,PI])m.at(Y(s+PI/8),()=>portal(m,.72,1.52,r+.36,'d6cdc5'))
  for(let i=0;i<8;i++)m.at(Y(i*PI/4),()=>{
   windowGlass(m,0,h-2.962,2.322,.278,1.07)
   if(!gate)flag(m,0,h-3.54,2.52,.94,3.289,i%2?'273781':'952234')
  })
  if(!gate){
   for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{
    m.timber(1.59,h+2.068,1.59,.7,4.662,.7,'8d8680',4)
    for(const [u,q] of [[1.59,0],[1.59,1]])m.at(q?chain(T(1.59,0,1.59),Y(PI/2),T(-1.59,0,-1.59)):T(0,0,0),()=>masonry(m,u-.42,u+.42,h-.1,h+4.3,1.59+.33,.12,stone,{high:.44,wide:.62,seed:i+q,back:false}))
    m.at(T(0,h,1.42),()=>{for(let j=0;j<11;j++){
     const a=PI*j/11,b=PI*(j+1)/11,c=(a+b)/2
     m.at(chain(T(-cos(c)*1.42,2.266+sin(c)*1.42,0),Z(PI/2-c)),()=>block(m,-.21,.21,-.17,.32,.12,.24,stone,j))
    }})
    m.at(T(1.84,0,1.84),()=>spire(m,h+4,.809,3.718,8))
   })
   m.timber(0,h+4.413,0,4.5,.81,4.5,'8d8680',4)
   for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>masonry(m,-2.38,2.38,h+4.02,h+4.81,2.25,.16,stone,{high:.4,wide:.96,seed:i,back:false}))
   bell(m,0,h+2.633,0,1.528)
   spire(m,h+4.941,3.882,8.48,8)
  }else spire(m,h+.21,3.38,6.52,8)
 })
}
export function structure([kind,x,z,q,w,d,roof]){
 const m=new Mesh()
 if(kind==='tower')tower(m,0,0,1.1,false)
 else if(kind==='gate'){
  for(let s of [-1,1]){
   tower(m,s*5,0,.943,true)
   flag(m,s*5,4.722,2.672,1.177,3.18)
   lamp(m,s*2.49,2.862,1.577,1.36)
   m.timber(s*3.072,2.95,0,.6,5.91,2.3,'9d968c',4)
   for(const f of [0,PI])m.at(Y(f),()=>masonry(m,s*3.072-.36,s*3.072+.36,-.1,5.9,1.15,.13,'ded8cb',{high:.47,wide:.7,seed:s+f,back:false}))
  }
  for(const f of [0,PI])m.at(Y(f),()=>{
   for(let j=0;j<15;j++){
    const c=PI*(j+.5)/15,k=j===7
    m.at(chain(T(-cos(c)*3,2.7+sin(c)*2.86,0),Z(PI/2-c)),()=>block(m,-.3,.3,-.3,k?.72:.46,1.2,k?.42:.3,j%2?'e6ded2':'cfc5ba',j))
   }
   masonry(m,-3.9,3.9,5.5,6.78,1.28,.16,'d9d1c6',{high:.43,wide:.98,seed:f,back:false,keep:.93})
   masonry(m,-4.02,4.02,6.76,6.98,1.3,.3,'ece4d8',{high:.22,wide:1.3,seed:f+4,back:false})
   for(let i=-3;i<=3;i++)masonry(m,i*1.193-.34,i*1.193+.34,6.98,7.56,1.24,.16,'d9d1c6',{high:.3,wide:.8,seed:i+f,back:false})
  })
  m.timber(0,6.18,0,7.982,1.3,2.6,'8d8680',4)
  for(let i=-3;i<=3;i++)m.timber(i*1.193,7.209,0,.66,.8,2.6,stone,4)
  emblem(m,0,6.262,1.655,.878,gilt,'fff28a')
 }else if(kind==='mill'){
  m.loft([[-.76,3.6],[1.72,3.31],[7.873,2.23],[8.216,2.742]],14,'efe2c8',5,{u:6,v:3})
  const side=y=>y<1.72?mix(3.6,3.31,(y+.76)/2.48):mix(3.31,2.23,(y-1.72)/6.153)
  drum(m,side,-.62,1.34,'b5aba0',{high:.44,wide:.86,proud:.15,seed:5})
  drum(m,side,1.8,7.4,'c9bba6',{high:.4,wide:.5,proud:.045,keep:.07,seed:8})
  m.loft([[1.34,side(1.34)+.05],[1.42,side(1.4)+.2],[1.6,side(1.6)+.19],[1.66,side(1.66)+.05]],14,wood,6,{u:8})
  for(let i=0;i<10;i++)m.at(Y(i*PI/5),()=>{
   hewn(m,[[0,1.6,side(1.6)+.02],[0,4.8,side(4.8)+.03],[0,8.31,2.36]],.31,.28,wood,{seed:i})
   for(const y of [4.35,7.35])m.at(Y(PI/10),()=>hewn(m,[[-side(y)*.31,y,side(y)*.97],[side(y)*.31,y,side(y)*.97]],.23,.22,wood))
   if(i%2)m.at(Y(PI/10),()=>windowGlass(m,0,4.98,side(5.5)*.955,.42,.86,true))
   else m.at(Y(PI/10),()=>brace(m,[-side(2)*.27,1.72,side(1.8)*.97],[side(4)*.27,4.2,side(4.2)*.97],.19,.17,wood,.06))
  })
  for(const s of [0,PI])m.at(Y(s),()=>m.at(Y(PI/10),()=>portal(m,.82,1.72,side(1)*.98+.06,'b5aba0')))
  spire(m,8.21,3.441,4.17,9)
  m.tube([[0,6.38,1,.34],[0,6.38,4.24,.341]],wood,6,12)
 }else if(kind==='ruin'){
  for(let s of [-1,1])m.at(T(s*w*.4,0,0),()=>{
   m.loft([[-1,1.524],[.55,1.496],[.882,.97],[6,.742],[6.399,1.178],[6.875,1.213]],8,'4b4a57',4,{u:3,v:4})
   const shaft=y=>y<.55?1.5:y<.882?mix(1.496,.97,(y-.55)/.332):mix(.97,.742,(y-.882)/5.118)
   drum(m,()=>1.42,-.8,.58,'8b899b',{high:.46,wide:.92,proud:.17,seed:s})
   drum(m,shaft,.92,5.95,'7c7a8b',{high:.5,wide:.8,proud:.13,keep:.88,seed:s+4})
   drum(m,()=>1.08,6.2,6.86,'8f8da0',{high:.33,wide:.8,proud:.2,seed:s+7})
   for(let j=0;j<4;j++)m.at(Y(j*PI/2),()=>flag(m,0,5.9,1.014,.974,2.97,'752141'))
   spire(m,6.846,1.719,5.127,8)
  })
  // The span has shed a few of its stones.
  const r=w*.397,n=Math.ceil(r*PI/.86)
  for(const f of [0,PI])m.at(Y(f),()=>{
   for(let j=0;j<n;j++){
    if(chance(j,w,3)<.09&&abs_(j-n/2)>2)continue
    const c=PI*(j+.5)/n,l=r*PI/n*.54,key=j===(n>>1)
    m.at(chain(T(-cos(f?PI-c:c)*r,2.411+sin(c)*r,0),Z((f?-1:1)*(PI/2-c))),()=>block(m,-l,l,-.47,key?.74:.52,.14,.42+.1*chance(j,w),dye(key?'8a7690':'6a5a74',.9+.25*chance(j,3)),j))
   }
  })
  frame(m,0,-.62,0,r,3.031,'3c2f42',.44)
 }else throw Error('Unsupported structure '+kind)
 return m
}
export function sails(){
 let m=new Mesh()
 for(let j=0;j<4;j++)m.at(Z(j*PI*.5),()=>{
  hewn(m,[[0,-.1,0],[0,5.47,0]],.25,.26,wood,{taper:.7})
  m.face([.043,1.182,.035],[.875,1.245,.31],[1.302,5.42,.061],[.04,5.513,.015],'ffffff',5,.54,1.526)
  for(let i=0;i<8;i++)hewn(m,[[-.05,1.219+.607*i,.051],[.958+.067*i,1.219+.607*i,.351-.032*i]],.1,.09,oak,{seed:i})
  hewn(m,[[.93,1.1,.36],[1.4,5.6,.11]],.09,.09,oak)
 })
 return m
}
