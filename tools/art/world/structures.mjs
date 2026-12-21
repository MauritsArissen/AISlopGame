import {Mesh,dye} from '../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI} from '../render/math.mjs'
import {emblem,gem,gilt,edge,dark,leather,iron} from '../models/regalia.mjs'
const {sin,cos,hypot}=Math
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
export function lamp(m,x,y,z,s=1){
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
function door(m){
 arch(m,0,.01,.124,.91,1.72,.17,beam,6)
 frame(m,0,.01,.15,.967,1.706,'ded5c7',.158)
 for(let i=-4;i<=4;i++){
  let h=1.7+Math.sqrt(.83-i*i*.04)
  m.timber(i*.197,h*.5,.169,.189,h,.079,oak)
 }
 for(let y of [.236,1.615])m.timber(0,y,.222,1.79,.138,.07,steel,13)
 m.loop(.471,1.062,.288,.089,.023,gilt,12,13)
 for(let i=-4;i<=4;i++)gem(m,i*.19,1.615,.264,.039,gilt)
 m.timber(0,.081,.423,2.52,.184,.782,stone,4)
 m.timber(0,.176,.288,2.234,.137,.531,stone,4)
}
function roof(m,w,d,y,rise,material){
 const outer=w*.5+.79,half=d*.5+.73
 function p(s,t,z){
  const u=z/half
  return [s*outer*t,y+rise*(1-t*1.36+.36*t*t)+.196*u*u+.184*t*t*t*t,z]
 }
 for(let s of [-1,1]){
  for(let i=0;i<7;i++)for(let j=0;j<6;j++){
   let a=i/7,b=(i+1)/7,z1=-half+j*half/3,z2=z1+half/3
   const positions=[p(s,b,z1),p(s,b,z2),p(s,a,z2),p(s,a,z1)]
   let ids=positions.map(([x,y,z],i)=>m.vertex([x,y,z],[s*.74,.82,-z*.01],[(z+half)*.408,Math.abs(x)*.487],'e8e5e9',material))
   m.tri(ids[0],ids[1],ids[2]);m.tri(ids[0],ids[2],ids[3])
  }
  for(let z of [-half,half]){
   let pts=Array.from({length:10},(_,i)=>[...p(s,i/9,z),.182])
   m.tube(pts,beam,6,8)
   m.tube(pts.map(([x,y,z])=>[x,y-.091,z+Math.sign(z)*.132,.049]),oak,6,6)
  }
  m.tube([-1,-.5,0,.5,1].map(t=>[...p(s,1,t*half),.174]),beam,6,8)
 }
 m.tube([-1,-.75,-.5,-.25,0,.25,.5,.75,1].map(t=>[...p(1,0,t*half),.23]),'977358',6,10)
 for(let s of [-1,1]){
  m.at(chain(T(0,0,s*d*.5),Y(s===1?0:PI)),()=>{
   m.face([-w*.5,y,0],[w*.5,y,0],[0,y+rise-.013,0],null,'fff6d8',5,2,1,[0,0,1])
   for(let f of [-1,1]){
    m.beam([0,y+.142,.082],[w*.207*f,y+rise*.504,.082],.164,.144,beam)
    m.beam([w*.42*f,y,.076],[0,y+rise-.076,.076],.213,.147,beam)
   }
   m.timber(0,y+rise*.5,.091,.211,rise,.174,beam)
   windowGlass(m,0,y+.3,.194,.49,.684)
  })
 }
}
export function cottage(m,w,d,mat,kind){
 const levels=kind==='inn'?2:1,baseH=3.18
 m.timber(0,.308,0,w+.12,1.376,d+.12,stone,4)
 for(let j=0;j<levels;j++){
  const h=j*baseH,ww=w+j*.532,dd=d+j*.532
  m.timber(0,h+1.62,0,ww,3.226,dd,'fff6dd',5)
  for(let i=0;i<4;i++)m.at(Y(PI*.5*i),()=>{
   const width=i%2?dd:ww,length=i%2?ww:dd
   m.at(T(0,h,length*.5),()=>{
    for(let s of [-1,1]){
     for(let v of [.472,.168]){
      const x=s*width*v
      m.timber(x,1.67,.041,.242,3.367,.211,beam)
      m.beam([x,2.22,.065],[x-s*.739,3.092,.065],.127,.138,beam)
     }
     if(j)m.beam([s*width*.451,-.589,-.237],[s*width*.451,.052,.245],.252,.183,beam)
     windowGlass(m,s*width*.312,1.023,.041,.483,1.115,width>7)
    }
    for(let u of [.261,3.143])m.timber(0,u,.084,width+.29,.249,.263,beam)
    if(i===0&&!j){
     door(m)
     lamp(m,-1.37,2.233,.34)
    }else if(j||i%2===0)windowGlass(m,0,.914,.018,.54,1.27)
   })
  })
 }
 const h=levels*baseH+.08
 roof(m,w+(levels-1)*.52,d+(levels-1)*.52,h,w*.437,mat)
 m.timber(-w*.283,h+1.428,-d*.257,1.04,4.96,1.09,'ddd0ba',4)
 for(let y of [3.65,4.03])m.timber(-w*.283,h+y,-d*.257,1.28,.236,1.316,stone,4)
 if(kind==='inn'){
  m.timber(0,3.178,d/2+.63,w*.87,.3,1.42,wood)
  for(let i=-7;i<=7;i++)m.timber(i*w*.052,3.738,d/2+1.24,.104,1.03,.099,beam)
  m.timber(0,4.21,d/2+1.24,w*.82,.115,.132,oak)
  flag(m,-2.61,4.162,d/2+1.361,1.14,2.41,'952234')
  flag(m,2.61,4.162,d/2+1.361,1.14,2.41)
 }
 if(kind==='forge'){
  m.timber(0,1.146,d*.5+.371,3.02,2.28,1.21,'a29b96',4)
  m.at(T(0,.17,d*.5+1.024),()=>{
   arch(m,0,0,.061,.942,.843,.107,'512830',13)
   frame(m,0,0,.126,.98,.834,'b9b1ae',.154)
   for(let i=-4;i<=4;i++)m.tube([[i*.17,.187,.18,.164],[i*.168,.46+.1*cos(i*12),.171,.116],[i*.131,.621+.226*sin(i*8),.112,.001]],i%2?'ff6914':'ffbc22',-2)
  })
 }
}
function spire(m,y,r,h,mat){
 m.loft([[y-.2,r*.901],[y,r*1.09],[y+h*.085,r],[y+h*.3,r*.61],[y+h*.52,r*.37],[y+h*.89,r*.119],[y+h,r*.04]],12,'dce1ea',mat,{u:r*2.7,v:h*.46})
 for(let i=0;i<12;i++){
  m.at(Y(i*PI/6),()=>m.tube([[0,y,r*1.11,.079],[0,y+h*.085,r,.079],[0,y+h*.3,r*.62,.057],[0,y+h*.53,r*.38,.046],[0,y+h*.9,r*.112,.029],[0,y+h,.01,.013]],'b4925b',12,5))
 }
 m.loft([[y+h-.182,.107],[y+h+.062,.164],[y+h+.64,.018]],9,gilt,12)
 m.loft([[y-.17,r*.981],[y-.05,r*1.107],[y+.114,r*1.117]],12,stone,4,{u:r*2})
}
function tower(m,x,z,s,gate){
 m.at(chain(T(x,0,z),S(s)),()=>{
  const h=gate?6.9:10.2,r=2.536
  m.loft([[-1,r+.39],[.57,r+.39],[1.317,r],[h-.72,r*.887],[h-.32,r+.069],[h,r+.133]],12,'eee7df',4,{u:5,v:h*.75})
  for(let y of [1.18,h-.59,h-.12])m.loft([[y-.133,r+.079],[y,r+.233],[y+.097,r+.222]],12,'c1a796',4,{u:5})
  for(let i=0;i<8;i++)m.at(Y(i*PI/4),()=>{
   windowGlass(m,0,h-2.962,2.322,.278,1.07)
   if(!gate)flag(m,0,h-3.54,2.52,.94,3.289,i%2?'273781':'952234')
  })
  if(!gate){
   for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{
    m.timber(1.59,h+2.068,1.59,.841,4.662,.841,stone,4)
    frame(m,0,h,1.596,1.615,2.266,stone,.34)
    m.at(T(1.84,0,1.84),()=>spire(m,h+4,.809,3.718,8))
   })
   m.timber(0,h+4.413,0,4.716,.81,4.716,stone,4)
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
   m.timber(s*3.072,2.95,0,.704,5.91,2.408,'ded8cb',4)
  }
  for(let z of [-1.12,1.12])frame(m,0,-.154,z,3.029,2.856,stone,.489)
  m.timber(0,6.18,0,7.982,1.427,2.831,stone,4)
  for(let i=-3;i<=3;i++)m.timber(i*1.193,7.159,0,.673,.711,2.744,stone,4)
  emblem(m,0,6.262,1.655,.878,gilt,'fff28a')
 }else if(kind==='mill'){
  m.loft([[-.76,3.6],[1.72,3.31],[7.873,2.23],[8.216,2.742]],14,'efe2c8',5,{u:6,v:3})
  for(let i=0;i<10;i++)m.at(Y(i*PI/5),()=>{
   m.beam([0,.31,3.533],[0,8.31,2.331],.239,.239,wood)
   windowGlass(m,0,3.78,2.952,.463,.941)
  })
  spire(m,8.21,3.441,4.17,9)
  m.tube([[0,6.38,1,.34],[0,6.38,4.24,.341]],wood,6,12)
 }else if(kind==='ruin'){
  for(let s of [-1,1])m.at(T(s*w*.4,0,0),()=>{
   m.loft([[-1,1.524],[.55,1.496],[.882,.97],[6,.742],[6.399,1.178],[6.875,1.213]],8,'7c7a8b',4,{u:3,v:4})
   for(let j=0;j<4;j++)m.at(Y(j*PI/2),()=>flag(m,0,5.9,1.014,.974,2.97,'752141'))
   spire(m,6.846,1.719,5.127,8)
  })
  frame(m,0,-.62,0,w*.397,3.031,'56425c',.612)
 }else cottage(m,w,d,roof,kind)
 return m
}
export function sails(){
 let m=new Mesh()
 for(let j=0;j<4;j++)m.at(Z(j*PI*.5),()=>{
  m.timber(0,2.681,0,.185,5.57,.221,wood)
  m.face([.043,1.182,.035],[.875,1.245,.31],[1.302,5.42,.061],[.04,5.513,.015],'ffffff',5,.54,1.526)
  for(let i=0;i<8;i++)m.beam([0,1.219+.607*i,.051],[.958+.067*i,1.219+.607*i,.351-.032*i],.085,.076,oak)
 })
 return m
}

