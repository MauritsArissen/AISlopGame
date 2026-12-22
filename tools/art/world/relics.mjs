import {tokens} from './tokens.mjs'
import {Mesh,dye} from '../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI} from '../render/math.mjs'
import {emblem,gem,gilt,edge,dark,leather,iron} from '../models/regalia.mjs'
import {bell,flag,lamp,wood,oak,stone,steel} from './structures.mjs'
const {sin,cos}=Math

function base(m,c=stone){
 m.loft([[-.54,1.138],[.055,1.082],[.157,.899],[.335,.698],[.629,.675],[.757,.828],[.87,.854]],8,c,4,{u:2,smooth:false})
 m.loft([[.197,.829],[.284,.821]],8,'bf8e47',12)
}
export function waystone(){
 const m=new Mesh()
 m.loft([[-.416,.977],[.057,.981],[.145,.84],[.223,.79],[.35,.629],[.418,.625]],8,'91a2ae',4,{u:1.75})
 for(let i=0;i<8;i++)m.at(Y(i*PI/4),()=>{
  m.loft([[.153,.11,.08,0,.722],[.27,.079,.053,0,.727],[.416,.016,.024,0,.641]],5,gilt,12)
 })
 for(const s of [-1,1]){
  m.tube([[.32*s,.37,0,.208],[.62*s,.837,.012,.162],[.784*s,1.684,0,.144],[.721*s,2.246,0,.139],[.54*s,2.607,0,.015]],'b1cccd',4,7)
  m.tube([[.34*s,.4,.191,.058],[.62*s,.837,.157,.052],[.784*s,1.684,.155,.05],[.721*s,2.246,.155,.046],[.54*s,2.607,.013,.011]],gilt,12,6)
  for(let i=0;i<4;i++)m.at(chain(T(.594*s,.964+.206*i,0),Z(-s*(.55-.05*i))),()=>{
   m.loft([[0,.073],[.346,.136],[.88-i*.026,.057],[1.046-i*.032,.008]],5,i%2?edge:'deb773',12)
  })
  m.at(Y(s*PI/2),()=>emblem(m,0,1.02,.656,.283,edge,'6fffea',1))
 }
 m.loop(0,1.585,0,.66,.038,gilt,12,36,1.39)
 m.loft([[.856,.026],[1.345,.304],[1.894,.278],[2.375,.014]],6,'46add3',13,{smooth:false})
 gem(m,0,1.587,.213,.232,'a7efff',2.605)
 gem(m,0,1.586,-.21,.232,'a7efff',2.605)
 for(let i=0;i<3;i++)m.at(Y(i*TAU/3),()=>{
  gem(m,0,1.383+.266*i,.38,.064,'72ebff',1.64)
 })
 return m
}
function wreck(m){
 // A broken prow whose ribs are exposed as the keel rises.
 for(let i=0;i<12;i++){
  const p=(j,s,t)=>[s*(1.59-.093*j)*(1-.69*t),.78+.0077*j*j-1.42*t,j*.369-2.27]
  for(const s of [-1,1]){
   const a=p(i,s,0),b=p(i+1,s,0)
   if(i!==8||s===1)m.face(a,b,p(i+1,s,1),p(i,s,1),oak,6,.45,1.47,[s*.78,.15,.41])
   m.beam(a,b,.137,.107,i%2?wood:oak)
   if(i%2===0)m.beam(p(i,s,1),p(i,s,-.263),.125,.096,wood)
  }
 }
 m.tube([[0,-.8,1,.144],[0,2.074,2.241,.199],[0,2.319,2.714,.053]],wood,6,9)
 m.tube([[0,-.178,0,.221],[.38,2.46,.163,.163],[.714,5.55,.379,.119]],wood,7,9)
 m.timber(.55,4.52,.252,4.4,.136,.153,oak)
 for(let j=0;j<9;j++){
  const p=(i,t)=>[(i-4.5)*.406+.515+.265*t,4.53-(2.44+.344*cos(i*27))*t,.39+.648*sin(t*PI)]
  for(let i=0;i<5;i++){
   const t=i*.2
   m.face(p(j,t),p(j+1,t),p(j+1,t+.2),p(j,t+.2),j%3?'e5cda9':'904435',5,1,.2,[0,.06,1],.54)
  }
 }
 lamp(m,.044,1.67,2.711,.768)
}
function beehive(m){
 base(m,'a5947b')
 for(let j=0;j<11;j++){
  const y=.942+.128*j,w=.726-.425*Math.pow(j/11,2.46)
  m.loft([[y-.071,w*.97],[y,w+.046],[y+.093,w*.94]],14,j%2?'f6ba41':'d7882b',6,{u:3})
 }
 m.loft([[2.277,.382],[2.429,.297],[2.491,.168]],14,edge,6)
 m.tube([[0,1.123,.737,.152],[0,1.123,.805,.151]],'57301e',13,10)
 for(const s of [-1,1])m.at(chain(T(s*.893,.745,0),Z(-s*.327)),()=>{
  m.tube([[0,0,0,.048],[0,.292,0,.03],[0,.645,0,.022]],'4f9142')
  m.card(0,.419,0,.84,1.01,.71,.12,0,19,'ffc269')
 })
}
function book(m){
 base(m,'bacce8')
 m.loft([[.74,.458],[.938,.34],[1.38,.254],[1.5,.436]],10,'386086',4)
 for(let s of [-1,1])m.at(chain(T(0,1.592,0),X(.41),Z(s*.182)),()=>{
  m.timber(s*.45,-.08,0,.936,.078,1.276,'5e3533',6)
  m.timber(s*.417,0,.013,.813,.162,1.181,'ffe6ae',5)
  for(let i=0;i<10;i++)m.timber(s*.421,.091,-.467+i*.102,.625-.152*sin(i*3.1),.01,.028,'73513e')
 })
 m.loop(0,2.441,-.282,.766,.046,gilt,12,26)
 emblem(m,0,2.45,-.271,.561,edge,'a9eeff',4)
}
function mirror(m){
 base(m,'786673')
 for(let i=0;i<24;i++)m.at(chain(T(0,2.22,0),Z(i*TAU/24)),()=>{
  m.loft([[1.241,.123],[1.356,.193],[i%3?1.56:1.845,.013]],6,i%2?'b8603a':gilt,12)
  m.face([0,0,0],[0,1.305,0],[.345,1.271,0],null,dye('fc845a',.8+.22*sin(i)),-2,1,1,[0,0,1])
 })
 for(let z of [-.126,.126])m.loop(0,2.22,z,1.25,.126,steel,13,38)
 for(let a=0;a<3;a++)m.at(chain(T(0,2.22,.226),Z(a*TAU/3)),()=>{
  m.tube([[0,0,.021,.028],[.358,.367,.019,.023],[.264,.716,.032,.019],[.412,1.179,.035,.01]],dark,13,4)
 })
}
function beacon(m){
 base(m)
 m.loft([[.834,.648],[1.289,.52],[2.983,.34],[3.233,.846],[3.493,.921]],10,'dee2cd',4,{u:3})
 for(let y of [1.672,2.571,3.257])m.loft([[y,y>3?.911:.53],[y+.184,y>3?.966:.521]],10,'97432b',15)
 for(let i=0;i<6;i++)m.at(Y(i*PI/3),()=>m.timber(0,4.14,.611,.098,1.56,.098,steel,13))
 lamp(m,0,4.22,0,2.61)
 m.loft([[4.766,.938],[4.914,.984],[5.41,.283],[5.741,.054]],10,'802218',8)
 gem(m,0,5.883,0,.179,gilt)
}
function bloom(m){
 base(m,'796f97')
 m.loft([[.879,.231],[1.227,.116],[1.385,.353],[1.745,.785],[1.83,.832]],9,'6f3a78',13)
 for(let i=0;i<14;i++)m.at(Y(i*TAU/14),()=>{
  const inner=i%2
  m.tube([[0,1.356,.267,.066],[0,1.74,.55,.183],[0,2.177,inner?.552:1.05,.184],[0,inner?2.585:2.331,inner?.402:1.442,.009]],inner?'9874f0':'c766ba',15,7,.4)
 })
 gem(m,0,2.268,0,.371,'63faff',1.621)
 m.loop(0,2.254,0,.483,.042,gilt,12,28,1.35)
}
function throne(m){
 base(m)
 m.timber(0,1.682,-.639,1.726,3.743,.464,'809fb1',4)
 m.timber(0,.975,-.038,1.9,.283,1.475,'539799',15)
 for(let s of [-1,1]){
  m.timber(s*.846,1.163,.086,.328,.92,1.689,stone,4)
  m.tube([[s*.82,.23,-.352,.166],[s*.905,3.37,-.484,.186],[s*.551,4.002,-.345,.137],[0,4.564,-.383,.05]],gilt,12,8)
  gem(m,s*.818,1.611,.908,.18,'6ef2fa')
 }
 bell(m,0,2.454,.028,1.073)
}
export function relic(kind){
 const m=new Mesh()
 const model={...tokens,hive:beehive,wreck,book,glass:mirror,beacon,flower:bloom,bell:throne}[kind]
 if(!model)throw Error('Missing relic '+kind)
 model(m)
 return m
}

