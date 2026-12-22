import {Mesh,dye} from '../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI} from '../render/math.mjs'
import {emblem,gem,gilt,edge,dark,leather,iron} from '../models/regalia.mjs'
import {bell,flag,lamp,wood,oak,stone,steel} from './structures.mjs'
import {bottle,cask} from './props.mjs'
import {ground,furniture} from '../../../shared/world.mjs'
const {sin,cos,abs}=Math

function wheel(m,r){
 m.loop(0,0,0,r,.067,wood,6,24)
 m.loop(0,0,0,r+.056,.032,steel,13,24)
 for(let i=0;i<6;i++)m.at(Z(PI*i/6),()=>m.timber(0,0,0,.056,r*1.94,.075,oak))
 m.tube([[0,0,-.17,.094],[0,0,.087,.146],[0,0,.164,.115],[0,0,.191,.063]],steel,13,9)
}
function wagon(m){
 for(let side of [-1,1]){
  m.at(chain(T(side*.948,.616,-.43),Y(side*PI*.5)),()=>wheel(m,.564))
  m.at(chain(T(side*.948,.434,.792),Y(side*PI*.5)),()=>wheel(m,.373))
  m.beam([side*.623,.74,.5],[side*.402,1.127,2.127],.091,.118,wood)
  m.timber(side*.782,1.078,0,.085,.652,2.48,oak)
  for(const z of [-1.052,-.67,.67,1.052])m.timber(side*.841,1.112,z,.068,.758,.082,steel,13)
  m.timber(side*.78,1.406,0,.184,.078,2.628,wood)
 }
 m.timber(0,.768,0,1.739,.19,2.576,wood)
 m.timber(0,1.026,-1.167,1.632,.571,.093,oak)
 for(let i=0;i<3;i++)cask(m,.341*(i===0?-1:1),.824,-.757+.67*i,.79)
 // Waxed cloth stretched over five hoops.
 const curve=(a,z)=>[.89*sin(a),1.335+.981*cos(a)-.085*cos(z*4.64),z]
 for(let j=0;j<8;j++){
  const z=j*.286-1.304
  for(let i=0;i<16;i++){
   const a=PI*(i/16-.5),b=a+PI/16
   m.face(curve(a,z),curve(b,z),curve(b,z+.287),curve(a,z+.287),j%3?'ccad7e':'af4931',5,.5,.5,[sin(a),cos(a),0])
  }
 }
 for(const z of [-1.32,-.734,.442,.997])m.tube(Array.from({length:17},(_,i)=>[...curve(PI*(i/16-.5),z),.046]),wood,6)
 m.timber(-.283,1.042,1.004,.784,.43,.423,'b98a5a')
 for(let j=0;j<13;j++){
  const x=-.584+(j%5)*.135,z=.852+.14*Math.floor(j/5)
  m.loft([[1.22,.046,.048,x,z],[1.312,.089,.083,x,z],[1.382,.052,.05,x,z]],7,j%4?'bd321f':'e5a839',14)
 }
 lamp(m,.886,1.385,1.188,.7)
}
export function planter(m){
 m.loft([[-.145,.596,.276],[.431,.736,.336],[.49,.78,.36],[.547,.781,.36]],10,'ab663f',6,{power:.32})
 m.loft([[.492,.798,.368],[.556,.809,.369]],10,'e5ad6a',6,{power:.32})
 for(let i=0;i<9;i++){
  const x=sin(i*2.311)*.585,z=cos(i*3.71)*.167,y=.766+.144*sin(i*1.663)
  m.card(x,.713,z,.798,.801,i*1.962,.09,0,18,'a8ec69',.48)
  m.tube([[x,.482,z,.013],[x+.035,y,z+.04,.009]],'3e7524',-1,4)
  m.at(chain(T(x+.034,y,z+.042),Y(i*.61),X(-.628)),()=>{
   for(let j=0;j<6;j++)m.at(Z(j*PI/3),()=>{
    m.loft([[.01,.028],[.075,.046],[.095,.032],[.114,.008]],5,['f1f0cc','ec5053','ed8fab','ad88e3'][i%4],-1)
   })
   gem(m,0,0,.03,.046,'ffbc30')
  })
 }
}
function rack(m){
 for(const s of [-1,1]){
  m.timber(s*.633,.844,0,.119,1.757,.129,wood)
  m.timber(s*.633,.154,0,.207,.28,.553,steel,13)
  gem(m,s*.633,1.73,0,.095,gilt)
 }
 for(const y of [.29,1.32])m.timber(0,y,-.084,1.526,.117,.094,oak)
 for(let j=0;j<4;j++)m.at(chain(T(-.42+j*.287,.17,.029),Z(.075)),()=>{
  m.tube([[0,.032,0,.014],[0,.192,.01,.061],[0,1.033,.01,.08],[0,1.106,0,.041]],j%2?'a8c6df':'a9aebb',13,6,.41)
  m.beam([-.139,1.094,0],[.134,1.094,0],.053,.062,gilt,12)
  m.tube([[0,1.063,0,.041],[0,1.353,0,.037]],leather,6)
  gem(m,0,1.383,0,.052,gilt)
 })
}
function notices(m){
 for(let s of [-1,1]){
  m.timber(.723*s,1.037,0,.14,2.128,.14,wood)
  m.beam([s*.963,1.924,0],[0,2.27,0],.158,.623,oak)
  m.timber(.724*s,.145,0,.277,.413,.264,stone,4)
 }
 m.timber(0,1.298,0,1.642,1.084,.124,wood)
 for(let i=0;i<6;i++){
  const x=(i%3-1)*.434,y=1.109+.415*Math.floor(i/3)
  m.at(chain(T(x,y,.083+i*.004),Z(.19*sin(4*i))),()=>{
   m.timber(0,0,0,.375,.407,.013,i===2?'d59557':'f9e1a0',5)
   for(let k=0;k<4;k++)m.timber(0,.097-.048*k,.011,.255-.057*sin(k+i),.012,.011,'835540')
   gem(m,.084,-.116,.019,.057,'bd492d')
  })
 }
 emblem(m,0,2.033,.324,.291,gilt,'85d4ff')
}
function brazier(m){
 m.light(0,1.356,0,5.08,1.56,'ff8531',.125)
 m.loft([[-.084,.318],[.182,.33],[.299,.198],[.673,.164],[.831,.269],[.95,.38],[1.009,.366]],9,'756270',13,{smooth:false})
 for(const y of [.217,.692,.927])m.loft([[y,y<.9?.246:.374],[y+.062,y<.9?.237:.391]],9,gilt,12)
 for(let n=0;n<9;n++){
  const a=n*TAU/9
  m.tube([[.26*sin(a),.943,.26*cos(a),.094],[.19*sin(a),1.172,.163*cos(a),.12],[.18*sin(a),1.352+.172*sin(6.91*n),.118*cos(a),.008]],n%2?'ff7815':'ffca3b',-25,5)
 }
}
function trough(m){
 m.loft([[-.04,.645,.29],[.445,.75,.386],[.65,.739,.367]],10,wood,6,{power:.376})
 m.loft([[.62,.76,.39],[.687,.757,.393]],10,steel,13,{power:.369})
 m.loft([[.683,.69,.32],[.696,.69,.32]],10,'9ed3dd',11,{power:.369})
}
function press(m){
 m.timber(0,.513,0,1.249,1.02,.985,oak)
 m.timber(0,1.02,0,1.398,.133,1.09,wood)
 for(let i=0;i<8;i++)bottle(m,(i%4-1.5)*.255,1.083,i<4?.278:.015,['8d4a90','5f9251','448aa3'][i%3])
 m.loft([[1.093,.218,.204,0,-.246],[1.444,.358,.322,0,-.246],[1.58,.294,.258,0,-.246]],9,steel,13)
 m.loft([[1.57,.246,.224,0,-.246],[1.591,.238,.222,0,-.246]],9,'7aff77',-2)
 for(let i=0;i<4;i++)gem(m,sin(i*3.62)*.154,1.69+i*.117,-.247,.039,'bcff7a')
}
function garland(m,x,z,endX,endZ,h,sag,palette){
 const at=(t,off=0)=>[x+(endX-x)*t,h-4*t*(1-t)*sag+off,z+(endZ-z)*t]
 const count=Math.ceil(Math.hypot(x-endX,z-endZ)*1.61)
 m.tube(Array.from({length:count+1},(_,i)=>[...at(i/count),.021]),wood,6,4)
 for(let i=0;i<count;i++){
  const j=i/count,k=(i+.94)/count,p=(j+k)*.5
  const bottom=at(p,-.598-.103*sin(3.77*i))
  bottom[2]+=.079
  const color=palette[i%palette.length]
  const a=m.vertex(at(j),[0,.13,1],[0,0],color,15)
  m.vertex(at(k),[0,.13,1],[1,0],color,15)
  m.vertex(bottom,[0,.13,1],[.5,1],color,15,1.28)
  m.tri(a,a+1,a+2)
  if(i%6===3){
   m.tube([[...at(p,-.097),.015],[...at(p,-.621),.014]],wood,6,4)
   lamp(m,...at(p,-.807),.522)
  }
 }
}
export function market(){
 const m=new Mesh()
 const props={rack,board:notices,wagon,planter,trough,press,braziers:brazier}
 for(const [kind,x,z] of furniture){
  if(!props[kind])continue
  let a=kind==='planter'?-.1:kind==='rack'?-1.15:kind==='board'?1.26:kind==='trough'?-.8:kind==='wagon'?.11:0
  m.at(chain(T(x,ground(x,z),z),Y(a)),()=>props[kind](m))
 }
 // Three banners share the colours of the keeper and the guard.
 garland(m,-6.84,-5.95,7.88,-8.07,6.69,1.13,['d05043','f8cc62','3276aa','ffdfa0'])
 garland(m,-7.33,9.122,8.615,11.86,5.646,.814,['1d737c','e3b650','a63337','edd095'])
 garland(m,-4.993,23.36,5.66,22.69,5.25,.931,['c54634','f5c659','214a82'])
 for(const [x,z,rot] of [[-6.55,13.89,PI*.49],[8.65,14.24,-PI*.5],[-5.65,21.8,PI*.5],[8.36,-5.23,-.88],[-6.047,-1.78,1.23]]){
  m.at(chain(T(x,0,z),Y(rot),S(.86)),()=>planter(m))
 }
 // Narrow carpet beneath the street market, a sun compass inlaid in stone.
 for(const [x,z,c] of [[4.837,-.52,'973641'],[-4.32,-6.95,'294b7a']]){
  m.timber(x,.015,z,2.71,.024,4.929,c,15)
  for(const s of [-1,1]){
   m.timber(x+s*1.25,.032,z,.064,.013,4.836,edge,12)
   for(let i=0;i<21;i++)m.timber(x+(.121*i-1.21),.029,z+s*2.48,.052,.034,.18,'e1c28d',5)
  }
 }
 m.at(chain(T(0,.025,3),X(-PI*.5)),()=>{
  for(const r of [1.32,1.48,3.54,3.692])m.loop(0,0,0,r,.024,r===1.32?'dbb873':'9c753e',12,48)
  for(let i=0;i<16;i++)m.at(Z(PI*i/8),()=>{
   const r=i%2?2.16:3.34
   m.relief([[-.326,1.512],[0,r],[.326,1.512],[0,1.73]],.011,i%2?'b68d50':'dfa958',12)
   m.relief([[0,1.726],[0,r],[.309,1.522]],.012,'957345',12)
  })
 })
 return m
}

