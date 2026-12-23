// The rear elevation is its own wall. Door and side cutaways can hide
// around it without leaving a floating banner or stained-glass window.
import {dye} from '../../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI} from '../../render/math.mjs'
import {gem} from '../../models/regalia.mjs'
import {mark} from './frontages.mjs'
import {sides,casement,rose,oak,walnut,heart,honey,gilt,iron,steel,chalk,linen} from '../joinery.mjs'
const {cos,sin,abs}=Math

function clothOfGold(m,u,y,w,h,plot,color){
 m.tube([[u-w*.66,y,.067,.042],[u+w*.66,y,.067,.042]],gilt,12,7)
 for(const s of sides)gem(m,u+w*.674*s,y,.077,.113,honey)
 for(let i=0;i<16;i++){
  const p=(j,k)=>[u+w*(j/16-.5),y-h*k*(1-.241*abs(j/8-1)),.094+.038*sin(j*1.41)+.018*k]
  m.face(p(i,1),p(i+1,1),p(i+1,0),p(i,0),i===0||i===15?gilt:dye(color,.886+.122*sin(1.41*i)),15,.176,1.77)
 }
 m.at(chain(T(u,y-.382*h,.144),S(w*.503)),()=>mark(m,plot,'fce09c',heart))
}

function tidal(m,w,h,cloth){
 // The pattern is labour divided into separate carved boards. Follow
 // each line through its neighbour even at the ends of the wave.
 const a=w*.366
 for(let i=0;i<28;i++){
  const pt=(j,k)=>[(j/14-1)*a,.516+.241*k+.121*sin(PI*j/7+k*.43),.064+.007*cos(j*.991)]
  for(let k=0;k<8;k++)m.face(pt(i,k),pt(i+1,k),pt(i+1,k+1),pt(i,k+1),dye(k===7?'7bcdce':k%2?cloth:'0b4a63',.914+.09*sin(i*7)),6,.18,.27)
 }
 for(const s of sides){
  const u=w*.283*s
  m.at(T(u,h*.731,.129),()=>{
   m.at(X(PI*.5),()=>m.loft([[-.055,.622],[0,.591]],18,'72b9d1',-24))
   m.loop(0,0,.048,.669,.093,walnut,6,24)
   m.loop(0,0,.084,.589,.044,gilt,12,24)
   for(let j=0;j<4;j++)m.at(Z(PI*.5*j),()=>m.timber(0,.285,.057,.068,.594,.056,oak))
  })
 }
}
function glass(m,w,h,post,light){
 const r=w*.099
 for(let i=-1;i<=1;i++){
  casement(m,i*r*2.311,.821,.014,r,1.477,'bower',light)
 }
 for(const s of sides){
  const path=[]
  for(let i=0;i<12;i++){
   const t=i/11*PI*.485,x=cos(t)*s*w*.393,y=.366+sin(t)*(h-.667)
   path.push([x,y,.098,.168-i*.011])
   if(i%2===0)rose(m,x,y,.164,.164,i%4?'88bca7':'dd92b6',honey,6)
  }
  m.tube(path,post,6,8)
 }
}
function firmament(m,w,h){
 const r=h*.794
 m.at(T(0,.421,0),()=>{
  for(let i=0;i<36;i++){
   const p=(k,t)=>[cos(k*PI/36)*r*t,sin(k*PI/36)*r*t,.026]
   const a=p(i,.999),b=p(i+1,.999)
   m.face(a,b,[0,0,.026],null,dye('21204c',.942+sin(i+5)*.11),15)
   m.tube([[...a,.057],[...b,.057]],gilt,12,5)
   for(const k of [.569,.813,.941]){
    m.tube([[...p(i,k).slice(0,2),.061,.012],[...p(i+1,k).slice(0,2),.061,.012]],'867258',12,4)
   }
   for(let j=0;j<2;j++){
    const [x,y]=p(i+j*.47,.701+.242*sin(i*7.112+j*2.457))
    const star=.033+.074*(i%9===1)
    gem(m,x,y,.087,star,j?'fdce64':'cbe6fb',1.331)
   }
  }
  const route=[[-2.81,1.61],[-2.314,1.924],[-2.403,2.569],[-1.147,3.027],[-.141,3.679],[.946,3.204],[1.61,3.106],[1.816,2.061],[2.012,1.747],[2.647,1.616]]
  m.tube(route.map(([x,y])=>[x,y,.123,.017]),'94a2d4',-2,5)
  route.forEach(([x,y],i)=>gem(m,x,y,.135,i%3?.079:.132,'ffcf7e',1.72))
 })
}

function fumes(m,w,h){
 // Narrow hot seams and draught bells behind the teaching crucible.
 for(const s of sides){
  const u=s*1.989
  m.timber(u,h*.5,.014,.63,h,.161,'503036',4)
  for(let i=0;i<6;i++)m.timber(u,1.214+i*.34,.128,.347,.136,.083,i%2?'f6762b':'dc581c',-2)
  m.tube([[u,h*.653,.098,.237],[u,h-.971,.116,.176],[u-s*.327,h-.527,.126,.184],[u-s*.947,h-.389,.146,.204],[u-s*1.297,h-.114,.154,.263]],'bb592a',13,8,.69)
 }
 for(let i=0;i<13;i++){
  const x=(i-6)*.257
  m.timber(x,1.887,.044,.194,2.611-.635*abs(x),.086,'512d31',4)
 }
 clothOfGold(m,0,h-.441,1.697,2.443,'kiln','8f2211')
}

const teaching=['watch','briar','hours','sound','kiln','key','fletchers','saddle','print','needle','copper','elm','hide','flour','wort']
export const owned=room=>teaching.includes(room.plot)
// Reserve outer bays for real windows. The teacher's tools occupy a
// deeper, uninterrupted stretch of wall in the middle.
export function rear(m,room,depth,p){
 const {w,ceiling:h,plot}=room
 const style=p.style
 const windows=(fraction,r=.552,b=1.147,y=1.121)=>{
  for(const s of sides){
   const x=w*fraction*s
   casement(m,x,y,.022,r,b,style,p.light)
   m.at(chain(T(x,y,-depth-.01),Y(PI)),()=>casement(m,0,0,0,r,b,style,p.light,true))
  }
 }
 if(!owned(room))return false
 m.at(chain(T(0,0,-depth),Y(PI)),()=>{
  if(plot==='hours')firmament(m,w,h)
  else if(plot==='sound')tidal(m,w,h,p.cloth)
  else if(plot==='briar')glass(m,w,h,p.post,p.light)
  else if(plot==='kiln')fumes(m,w,h)
  else if(plot==='watch'){
   for(const s of sides){
    clothOfGold(m,s*2.866,h-.571,1.292,3.411,'watch',p.cloth)
    m.timber(s*1.453,2.334,.041,.201,4.087,.139,'a47355',4)
    m.beam([s*1.532,3.739,.066],[s*.078,4.742,.074],.192,.21,'ad8662',4)
   }
   m.at(chain(T(0,3.985,.106),S(.879)),()=>mark(m,'watch',p.cloth))
  }else if(plot==='key'){
   for(let k=-6;k<=6;k++){
    const y=h-.511-.114*abs(k)
    m.timber(k*.316,.252+y*.5,.047,.31,y,.077,k%2?heart:'5e3944')
    if(k%2===1||k%2===-1)gem(m,k*.316,y-.01,.124,.063,gilt)
   }
   m.at(chain(T(0,h-.691,.143),Z(PI*.333)),()=>mark(m,'key'))
  }else if(plot==='fletchers'){
   // The arrow backs point up like the palisade on the training field.
   for(let i=-6;i<=6;i++){
    const x=i*.292,y=3.817-.231*abs(i)
    m.timber(x,(y+.268)*.5,.063,.272,y-.268,.114,i%2?walnut:oak)
    m.relief([[x-.136,y,.112],[x,y+.227,.112],[x+.136,y,.112]],.099,honey,6)
   }
   m.at(T(0,3.162,.184),()=>mark(m,'fletchers'))
  }else{
   const c=plot==='copper'?iron:p.post
   for(const s of sides){
    m.beam([s*1.743,.381,.064],[s*1.546,h-.262,.081],.142,.16,c)
    m.beam([s*1.54,h-1.153,.076],[s*.456,h-.286,.08],.151,.131,c)
   }
   m.timber(0,h-.32,.055,3.31,.148,.166,c)
   if(plot!=='copper')clothOfGold(m,0,h-.408,1.716,2.415,plot,p.cloth)
  }
 })
 if(plot==='watch')windows(.367,.722,1.681,1.365)
 else if(plot==='hours')windows(.396,.45,1.524,1.37)
 else if(plot==='briar'){
  for(const k of [-1,0,1])casement(m,k*w*.229,.821,.015,w*.099,1.477,'bower',p.light)
 }else if(plot==='sound'){
  for(const s of sides)m.at(T(s*w*.283,h*.731,.062),()=>{
   m.at(X(PI/2),()=>m.loft([[-.054,.592],[0,.607]],18,p.light,-24))
   m.loop(0,0,.042,.639,.081,gilt,12,18)
  })
 }else if(plot==='kiln')windows(.387,.333,.938,1.871)
 else windows(.337,.559,1.073,1.373)
 return true
}
