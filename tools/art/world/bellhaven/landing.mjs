// The former ferry stop now serves fishing boats. Build it on the very
// same lines as the platforms, so the open water is still open to a cast.
import {Mesh,dye} from '../../render/mesh.mjs'
import {T,X,Y,Z,chain,TAU,PI} from '../../render/math.mjs'
import {sides,oak,walnut,heart,honey,gilt,iron,steel,linen} from '../joinery.mjs'
import {lamp} from '../structures.mjs'
import {quay,pontoon,posts,ramp,gangway} from '../../../../shared/world/bellhaven/quay.mjs'
import {wherry} from './wherry.mjs'
const {abs,cos,sin,ceil}=Math

function boards(m,rect,pale=false){
 const [a,b,x,z]=rect,w=x-a,d=z-b,n=ceil(d/.362)
 for(let j=0;j<n;j++){
  const h=d/n,v=b+(j+.5)*h
  const col=dye(pale?'c79259':'966044',1+.158*cos(5.831*j+d)+.062*sin(3.836*j))
  m.timber((a+x)*.5,-.058,v,w-.008,.116,h-.008,col,6,.037)
  for(const u of [a+.158,x-.158])m.loft([[0,.022,.021,u,v-.065],[.013,.019,.019,u,v-.065]],5,iron,13)
 }
 for(const u of [a+.155,x-.155])m.timber(u,-.227,(b+z)*.5,.251,.25,d-.024,walnut)
 for(const v of [b+.121,z-.121])m.timber((a+x)*.5,-.206,v,w-.062,.18,.213,'834131')
}
function approach(m){
 const [a,b,x,z]=ramp,h=quay.level
 for(let i=0;i<8;i++){
  const d=(z-b)/8,v=b+(i+.5)*d,l=Math.hypot(x-a,h)
  m.at(chain(T((a+x)/2,-h/2,v),Z(-Math.atan2(h,x-a))),()=>{
   m.timber(0,-.045,0,l-.012,.09,d-.007,dye(oak,1+.11*cos(i*27)),6,.051)
  })
 }
}
function pile(m,lit){
 const y=lit?1.556:.663
 m.loft([[-1.714,.146],[-1.378,.172],[-.834,.184],[-.331,.162],[-.092,.133],
  [.119,.142],[.306,.128],[y-.047,.12],[y,.104]],10,'874a32',6,{v:1.75,phase:.152})
 for(const h of [-.47,.111,y-.137]){
  const r=h<0?.176:.147
  m.loft([[h-.048,r-.01],[h-.034,r],[h+.032,r],[h+.046,r-.01]],10,iron,13)
 }
 for(let i=0;i<3;i++){
  const y=.185+i*.046
  m.tube(Array.from({length:15},(_,j)=>{
   const a=j*TAU/14
   return [.147*sin(a),y+.015*cos(a),.147*cos(a),.026]
  }),linen,6,6)
 }
 if(lit){
  m.loft([[y-.05,.109],[y+.033,.171],[y+.112,.14],[y+.179,.193]],8,'1e5856',13)
  lamp(m,0,y+.49,0,1.05)
 }else m.loft([[y-.03,.136],[y+.034,.129],[y+.066,.067]],9,honey,6)
}
function net(m){
 // A diamond weave. Each join hangs on the same catenary as the corks.
 const path=(u,v)=>[1.593*(u-.5),1.518-1.159*v-(.161-.079*v)*sin(u*PI),.076*sin(7*u+v)]
 for(const s of sides){
  m.timber(s*.794,.854,0,.099,1.768,.118,walnut)
  m.at(T(s*.794,1.703,0),()=>m.loft([[-.097,.099],[-.045,.082],[.042,.077],[.065,.047]],7,gilt,13))
 }
 for(const v of [0,1])m.tube(Array.from({length:17},(_,i)=>[...path(i/16,v),.023]),walnut,6,6)
 for(let i=0;i<=10;i++)for(let j=0;j<=7;j++){
  if((i+j)%2)continue
  for(const s of sides)if(i+s>=0&&i+s<=10&&j<7){
   m.tube([[...path(i/10,j/7),.009],[...path((i+s)/10,(j+1)/7),.009]],'a3a683',6,4)
  }
 }
 for(let i=0;i<7;i++){
  const [x,y,z]=path((i+.5)/7,0)
  m.at(chain(T(x,y,z),Z(-.35+.117*i)),()=>{
   m.loft([[-.094,.019],[-.079,.054],[-.029,.073],[.013,.076],[.081,.039],[.097,.016]],8,i%2?'f0ae37':'ba4628',6)
   m.loft([[-.019,.077],[.008,.078]],8,'ffe2a3',6)
  })
 }
}
function creel(m){
 const curve=t=>.257+.066*sin(t*PI*1.12)
 const rim=(a,t,r)=>[r*cos(a),t*.893,r*.901*sin(a)]
 for(let i=0;i<21;i++){
  const a=i*TAU/21
  m.tube(Array.from({length:10},(_,j)=>[...rim(a,j/9,curve(j/9)),.016]),honey,6,5)
 }
 for(let i=0;i<13;i++){
  const t=(i+1)/14,r=curve(t)
  m.tube(Array.from({length:43},(_,j)=>[...rim(j*TAU/42,t,r+.017*cos((i+j*.5)*PI)),.039]),dye(oak,.87+.161*sin(i)),6,5)
 }
 m.loft([[.839,.227],[.901,.179],[.92,.133],[.937,.154]],18,'704033',6)
 m.loft([[.943,.136],[.948,.129]],18,heart,6)
}
function haul(m){
 m.at(chain(T(-.317,0,0),X(.083),Z(-.062)),()=>creel(m))
 // Fishmonger's slatted box with silvery backs peeking out.
 m.timber(.337,.086,0,.648,.132,.737,walnut)
 for(const s of sides){
  for(const y of [.205,.346])m.timber(.337+s*.308,y,0,.045,.123,.719,oak)
  m.timber(.337,.255,s*.34,.634,.267,.059,honey)
 }
 for(let i=0;i<4;i++){
  const u=.13+.137*i,t=.396-.031*cos(i*4.29)
  m.at(chain(T(u,t,0),X(1.43+.062*i),Y(i*.21)),()=>{
   m.loft([[-.292,.01],[-.255,.031,.062],[-.16,.058,.081],[-.047,.063,.109],[.062,.056,.072],[.191,.019,.028],[.257,.018,.078]],10,i%2?'688788':'8ea7a1',13,
    {shade:(c,j,k)=>dye(c,k>2&&k<8?1.31:.716)})
   m.loft([[-.144,.06,.085],[-.118,.06,.09]],10,'f9d998',13)
   m.at(T(.023,-.209,-.054),()=>m.loft([[-.012,.011],[0,.016],[.012,.01]],6,heart))
  })
 }
}
export function landing(){
 const m=new Mesh()
 for(const rect of pontoon)boards(m,rect)
 boards(m,gangway,true);approach(m)
 for(const [x,z,type] of posts)m.at(T(x,0,z),()=>pile(m,type!==undefined))
 for(let i=0;i<2;i++){
  const y=.611-i*.264
  m.tube(Array.from({length:17},(_,j)=>[.218+2.169*j/16,y-.102*sin(j*PI/16),1.56,.027]),linen,6,6)
 }
 for(const x of [.287,-4.779]){
  for(const s of sides)m.beam([x,-1.167,-3.718+s*1.134],[x,-.278,-3.718-s*1.134],.106,.151,walnut)
 }
 for(const [x,z] of [[.157,-1.994],[-4.8,-3.393],[.24,.878]]){
  m.at(chain(T(x-.165,-.422,z),Y(PI/2)),()=>{
   m.loop(0,0,0,.239,.062,'89462a',6,16,1.23)
   for(const a of [0,PI])m.at(Z(a),()=>m.timber(0,.29,0,.106,.145,.096,gilt,13))
  })
 }
 m.at(T(-1.094,0,-2.817),()=>net(m))
 m.at(T(1.435,0,-5.069),()=>haul(m))
 wherry(m)
 return m
}
