// Crownfast is built around the west to east trade road. Public and
// court-facing sides have separate detail, including over the open gates.
import {Mesh,dye} from '../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI} from '../render/math.mjs'
import {flag,lamp} from './structures.mjs'
import {rose,casement,arcade,span,sides,honey,gilt,iron} from './joinery.mjs'
import {stone,masonry,drum,shingles,hewn,crown,chance} from './masonry.mjs'
const {cos,sin,abs,round,ceil}=Math
const courses=[.349,.62]
const marble='ddcbbb',parapet='b39785',wine='891531',battleship='51425b'

function cap(m,x,y,z,w,d){
 m.loft([[0,.51,.5],[.23,.469,.443],[.859,.463,.442],[.866,.504,.508],[.989,.504,.513],[1.121,.434,.449]]
   .map(([h,a,b])=>[y+h,w*a,d*b,x,z]),8,marble,4,{power:.213,phase:PI/8,courses,shade:(c,j)=>dye(c,j===2?.66:1)})
}
function curtain(m,w,d,h){
 const y=h-1.071
 const a=d*.5
 // Battered weather course with a recessed string, walk and drip edge.
 const profile=[[-1.714,a],[.467,a],[1.86,a-.267],[y-1.201,a-.267],[y-.741,a],[y-.72,a+.146],[y-.447,a+.167],[y-.326,a+.292],[y,a+.273]]
 for(const s of sides)m.at(Y(s===1?0:PI),()=>{
  for(let i=1;i<profile.length;i++){
   const [lo,u]=profile[i-1],[hi,v]=profile[i]
   const c=[1,3,7].includes(i)?marble:parapet
   m.face([-w/2,lo,u],[w/2,lo,u],[w/2,hi,v],[-w/2,hi,v],c,4,w*.349,(hi-lo)*.62)
  }
  masonry(m,-w/2,w/2,-.9,.48,a,.2,parapet,{high:.62,wide:1.25,seed:w+s})
  masonry(m,-w/2,w/2,y-.72,y-.4,a+.05,.26,marble,{high:.32,wide:1.5,seed:w+s+1,back:false})
  // Weathering has left single blocks standing out of the face.
  for(let k=0;k<w*1.05;k++){
   const x=(chance(k,w,s)-.5)*(w-1.6),h=2.1+chance(k,w,s+5)*(y-4),l=.36+.4*chance(k,w,2)
   stone(m,x-l,x+l,h,h+.46,a-.267,.1,k%4?parapet:marble,k)
  }
  const n=ceil(w/8)
  for(let j=0;j<n;j++){
   const x=(j+.5-n/2)*w/n
   if((j+Number(s>0))%2){
    flag(m,x,y-.973,a+.161,1.547,4.76,wine)
    rose(m,x,y-4.1,a+.482,.348,gilt,wine)
   }else{
    m.loft([[-.86,.842,.377,x,a-.167],[.363,.766,.348,x,a-.147],[2.113,.491,.254,x,a-.186],[y-1.84,.438,.25,x,a-.186],[y-.429,.73,.363,x,a-.147]],8,parapet,4,{power:.227,courses})
    masonry(m,x-.86,x+.86,-.9,1.4,a+.12,.24,marble,{high:.57,wide:.8,seed:j,back:false})
    masonry(m,x-.55,x+.55,1.7,y-1.7,a+.03,.16,parapet,{high:.55,wide:.7,seed:j+3,back:false})
    for(const t of [1.476,y-1.446])m.timber(x,t,a-.146,1.42,.28,.95,marble,4)
    if(s===1)m.relief([[x-.065,3.8,a+.143],[x+.075,3.8,a+.143],[x+.069,5.6,a+.143],[x,5.817,a+.143],[x-.069,5.6,a+.143]],.158,battleship,4)
   }
  }
 })
 m.face([-w/2,y,a+.296],[w/2,y,a+.296],[w/2,y,-a-.296],[-w/2,y,-a-.296],parapet,4,w*.328,1)
 const n=round(w/2.053)
 for(let j=0;j<n;j++)for(const s of sides)cap(m,(j+.5-n/2)*w/n,y-.03,s*(a-.04),1.296,.738)
}

function conical(m,r,h,tile=wine){
 const rows=[[0,.966],[.024,1.051],[.093,.924],[.245,.637],[.472,.392],[.79,.123],[.99,.034],[1,.018]]
 m.loft(rows.map(([k,a])=>[h*k,r*a]),16,dye(tile,.45),9,{u:r*3,v:h*.608})
 shingles(m,crown(rows.slice(1),r,h),dye(tile,1.35),{tex:9,wrap:true,wide:r>1.6?.86:.52,high:r>1.6?.66:.42,lift:r>1.6?.11:.07,from:.04,lost:0,seed:r})
 for(let i=0;i<8;i++)m.at(Y(i*PI*.25),()=>{
  m.tube(rows.map(([k,a])=>[0,k*h,a*r+.033,.079-k*.058]),gilt,12,5)
 })
 m.loft([[h-.633,.056],[h,.133],[h+.161,.188],[h+.332,.071],[h+.865,.024]],10,gilt,12)
}
function pennant(m,h,w){
 m.tube([[0,h-.297,0,.048],[0,h+1.958,0,.038]],gilt,12,7)
 for(let i=0;i<12;i++){
  const p=(j,s)=>{
   const u=j/12
   return [u*w,h+1.176+.127*u+.143*sin(7*u)+s*.622*(1-u),.439*sin(6*u)]
  }
  m.face(p(i,-1),p(i+1,-1),p(i+1,1),p(i,1),i===1||i===3?honey:wine,15)
 }
}
function tower(m,kind,r,h){
 const keep=kind==='spire',bastion=kind==='bastion'
 const y=keep?h-7:h-1.192
 const rows=[[-1.22,1],[.691,1],[1.733,.923],[2.04,.93],[2.194,.94],[2.476,.879],[y-2.139,.839],[y-1.391,.923],[y-1.116,1.037],[y-.491,1.085],[y-.137,1.011],[y,1.08]]
 m.loft(rows.map(([b,a])=>[b,a*r]),16,marble,4,{courses,
   shade:(c,j)=>dye(c,[.68,.78,.91,.86,.92,1,.86,.76,.98,.85,.77][j])})
 const lean=h=>r*(h<.691?1:h<1.733?1-.077*(h-.691)/1.042:h<2.476?.93:.879-.04*(h-2.476)/(y-4.615))
 drum(m,lean,-.9,1.7,parapet,{high:.62,wide:1.28,proud:.2,seed:r})
 drum(m,lean,2.7,y-2.2,parapet,{high:.62,wide:1.2,proud:.09,keep:.16,seed:r+2})
 drum(m,()=>r*1.05,y-1.12,y-.42,marble,{high:.35,wide:1.2,proud:.2,seed:r+5})
 for(const [b,radius] of [[1.836,.946],[2.296,.944],[y-1.199,1.069],[y-.296,1.096]]){
  m.loft([[b-.138,r*radius-.079],[b,r*radius+.043],[b+.173,r*radius+.082]],16,parapet,4,{courses})
 }
 const n=bastion?12:10
 for(let i=0;i<n;i++)m.at(Y(i*TAU/n),()=>{
  if(!keep)cap(m,0,y,1.001*r,r*.427,.717)
  m.loft([[y-2.002,.154,.094,0,.868*r],[y-1.788,.254,.178,0,.891*r],[y-1.361,.292,.307,0,.973*r],[y-1.19,.326,.298,0,.994*r]],6,parapet,4,{power:.52,courses})
 })
 for(let j=0;j<8;j++)m.at(Y(j*PI/4),()=>{
  if(j%2){
   flag(m,0,y-1.693,.939*r,1.354,4.906,wine)
   rose(m,0,y-4.867,.939*r+.258,.294,gilt,wine)
  }else{
   casement(m,0,y-4.732,.871*r,.249,1.382,'fort','ffac4a')
   casement(m,0,y-8.817,.891*r,.221,1.249,'fort','fc8223')
  }
 })
 if(keep){
  m.at(T(0,y-.026,0),()=>conical(m,r*1.249,h-y,wine))
  pennant(m,h-.061,4.465)
  for(let i=0;i<4;i++)m.at(chain(Y(i*PI/2+PI/4),T(0,y-4.726,r*.892)),()=>{
   m.loft([[-.214,.139],[.949,.746],[1.36,.846],[4.087,.746],[4.361,.938]],10,marble,4,{courses})
   casement(m,0,2.117,.761,.217,.917,'fort','fcd577')
   m.at(T(0,4.28,0),()=>conical(m,.949,3.028))
  })
 }else if(bastion){
  m.at(T(0,y-.06,0),()=>{
   m.loft([[0,r*.527],[2.693,r*.486],[2.94,r*.581]],12,marble,4,{courses})
   for(let j=0;j<6;j++)m.at(Y(j*PI/3),()=>casement(m,0,.552,r*.509,.354,1.108,'fort','ffb947'))
   m.at(T(0,2.86,0),()=>conical(m,r*.634,6.682,battleship))
  })
  pennant(m,y+9.294,3.981)
 }else{
  m.at(T(0,y-.063,0),()=>conical(m,r*.761,5.864,wine))
  pennant(m,y+5.705,2.963)
 }
}
function gate(m,w,d,h){
 const r=3.98,jamb=4.753,rise=3.901
 m.at(T(0,0,d*.5),()=>span(m,w,h-1,r,jamb,rise,d,marble,4,.486))
 for(const s of sides)m.at(Y(s===1?0:PI),()=>{
  const z=d/2
  arcade(m,r,jamb,rise,z+.312,.411,.566,parapet,4,19,.486)
  for(const a of sides){
   masonry(m,a>0?r-.05:-w/2,a>0?w/2:-r+.05,-.4,jamb,z,.24,parapet,{high:.6,wide:1,seed:a+s,back:false})
  }
  masonry(m,-w/2,w/2,h-1.95,h-1.3,z,.2,marble,{high:.33,wide:1.2,seed:s,back:false})
  for(let j=-2;j<=2;j++)cap(m,j*1.815,h-1.081,z-.143,1.213,.883)
  for(let j=-3;j<=3;j++){
   const x=j*1.303
   m.loft([[h-2.254,.147,.117,x,z],[h-1.384,.318,.424,x,z],[h-1.214,.372,.43,x,z]],6,parapet,4,{power:.302,courses})
  }
  m.timber(0,h-1.163,z,w+.261,.208,1.133,parapet,4)
  // Portcullis teeth are visibly stowed above riding height.
  for(let j=-7;j<=7;j++){
   const x=j*.51,y=jamb+rise*(1-(abs(j)/7)**1.37)*.787
   m.tube([[x,y-.35,z-.229,.024],[x,y+.067,z-.229,.116],[x,9.174,z-.229,.096]],iron,13,6)
  }
  const center=9.541+(h-12)*.172
  m.loop(0,center,z+.381,1.093,.087,gilt,12,21)
  rose(m,0,center,z+.435,1.052,wine,honey)
  for(const a of sides){
   flag(m,a*2.425,h-1.601,z+.271,1.261,3.826,wine)
   lamp(m,a*3.911,4.422,z+.677,2.261)
   m.tube([[a*4.081,5.39,z,.164],[a*3.911,5.419,z+.831,.098]],iron,13)
  }
 })
}
export function stronghold({kind,w,d,height}){
 const m=new Mesh()
 if(kind==='curtain')curtain(m,w,d,height)
 else if(kind==='portal')gate(m,w,d,height)
 else tower(m,kind,w*.5,height)
 return m
}
