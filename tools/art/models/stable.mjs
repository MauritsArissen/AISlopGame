// Bellhaven courier charger. The athlete, harness and rider are three
// legible silhouettes. Hooves, bit and saddle occupy the animation pivots.
import {skinRange,paintWeights as mix} from '../render/cage.mjs'
import {sculptHorse,paintHorse} from './destrier.mjs'
import {livery,drape,parade} from './liveries.mjs'
import {Mesh} from '../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI} from '../render/math.mjs'
import {lock,band,ring,patch,stud,shade,cream,gold,metal,leather,fabric,surface,hair,ink} from './people/sculpt.mjs'
import {crest,pocket,jewel} from './people/insignia.mjs'
const sides=[-1,1]
const socket='2a1624',saddle='773d26',strap='442728'
const {cos,sin,abs}=Math

// Paint a broken blaze and keep the eye and bridle in head-local space.
function face(m,style){
 const {mane,pale,clasp,royal,gem}=style
 lock(m,[[0,.184,-.093,.085],[0,.237,.031,.067],[0,.194,.147,.079],[0,.116,.306,.042],[0,.087,.454,.027],[0,.047,.545,.056]],pale,[0,1,.4],hair)
 for(const [i,s] of sides.entries()){
  m.at(chain(T(s*.161,.052,.197),Y(s*.852),Z(.136*s)),()=>{
   m.loft([[-.051,.032,.022],[.001,.069,.046],[.049,.057,.032],[.066,.022,.018]],11,socket,hair)
   m.loft([[-.034,.017,.007,0,.027],[.001,.041,.016,0,.037],[.035,.033,.014,0,.029],[.044,.009,.009,0,.027]],10,style.id==='nightbloom'?gem:'b15a23',ink)
   m.loft([[-.029,.01,.004,0,.046],[.006,.022,.012,0,.048],[.036,.016,.009,0,.039]],10,socket,ink)
   stud(m,-.016*s,.016,.058,.013,'fffdfa')
   lock(m,[[-.081*s,.014,.026,.008],[.006,.061,.034,.021],[.068*s,.059,.026,.017],[.112*s,.044,.007,.002]],mane)
  })
  m.at(chain(T(.091*s,-.033,.588),Y(s*.57),Z(-s*.41)),()=>{
   m.loft([[-.053,.019,.016],[.001,.036,.021],[.057,.011,.008]],10,socket,ink)
  })
  band(m,[[s*.122,-.106,.478,.29],[s*.139,-.113,.522],[s*.126,-.118,.57],[s*.087,-.113,.609],[0,-.106,.621]],.006,socket,ink)
  // Straps wrap around the cheek and underneath the jaw. Reins are posed
  // separately so their ends remain at the bit while the head nods.
  band(m,[[s*.12,.201,-.047],[s*.214,.11,-.016],[s*.229,-.014,.077],[s*.176,-.081,.219],[s*.155,-.121,.412]],.021,strap,leather)
  band(m,[[s*.228,-.013,.071],[s*.211,-.127,.059],[s*.073,-.246,.063],[0,-.248,.092]],.017,saddle,leather)
  band(m,[[0,.092,.441],[s*.116,.036,.421],[s*.151,-.061,.42],[s*.154,-.118,.422],[s*.103,-.164,.413],[0,-.197,.427]],.023,saddle,leather)
  band(m,[[s*.135,.198,.064],[s*.181,.142,.115],[s*.223,.05,.083]],.026,royal,fabric)
  m.at(chain(T(s*.232,.034,.079),Y(s*PI*.467)),()=>crest(m,style,0,0,.011,.063))
  m.at(chain(T(s*.157,-.127,.426),Y(s*PI*.5)),()=>m.loop(0,0,0,.047,.009,gold,metal,12))
  for(let j=0;j<3;j++)stud(m,s*(.192-j*.012),-.031-j*.026,.167+j*.067,.014,clasp)
 }
 for(let i=-1;i<=1;i++)lock(m,[[.048*i,.17,-.063,.041],[.064*i,.267,.038,.071],[.056*i,.236,.127,.053],[.102*i,.167,.229,.003]],mane,[0,1,1],hair)
 band(m,[[-.203,.131,.079],[-.113,.186,.166],[0,.176,.208],[.116,.188,.166],[.205,.133,.079]],.023,clasp)
 jewel(m,0,.183,.222,.051,gem,1.31,gold)
 parade(m,style)
}


function tack(m,style){
 const {clasp,royal,deep,gem}=style
 // Padded saddle, skirt and saddlecloth have separate contours. The two
 // stirrup bottoms sit directly under the boots at the riding pose pivot.
 const seat=(u,v)=>{
  const t=u*2-1,w=sin(v*PI),front=cos(v*PI),edge=abs(t)
  const x=t*(.299-.034*w-.021*front)
  // Wide leather skirts bend down over the blanket, a shallow tree
  // under the rider and a raised padded cantle at the back.
  return [x,.383+(.066-.028*front)*(1-w)**2-.191*edge**2.27,
   .23-.659*v-edge**2*(.082*front+.039)]
 }
 surface(m,26,16,seat,(u,v)=>shade(saddle,.85+.146*cos((u-.5)*5)+.046*sin(v*PI*9)),leather)
 for(let i=0;i<2;i++){
  const rail=Array.from({length:27},(_,j)=>seat(j/26,i))
  band(m,rail,.043,'582b24',leather,10)
  band(m,rail.map(([x,y,z])=>[x,y+.026,z+(i?-.028:.028)]),.011,clasp,metal)
 }
 for(const s of sides){
  const cut=(u,v)=>{
   const z=.284-.872*u
   const x=.199+.16*sin(.081+v*1.772)+.016*cos(u*3.141)
   return [s*x,.274-v*(.353+.117*sin(u*PI)+.121*u)+.014*cos(6.283*u),z]
  }
  surface(m,14,9,cut,(u,v)=>shade(royal,1.016-.28*u+.087*cos(u*4*PI)),fabric,{flip:-s})
  for(const v of [.881,.998])band(m,Array.from({length:15},(_,j)=>cut(j/14,v)),v>.91?.022:.009,v>.91?clasp:cream)
  for(const u of [0,1])band(m,Array.from({length:10},(_,i)=>cut(u,i/9)),.013,gold)
  if(style.id==='chestnut')m.at(chain(T(s*.361,.005,-.421),Y(s*PI/2)),()=>{
   pocket(m,.33,.31,'733a24',gold)
   band(m,[[-.073,.089,.073],[-.078,-.069,.083],[-.082,-.137,.061]],.024,strap,leather)
   stud(m,-.078,-.055,.111,.023,clasp)
   jewel(m,.068,.011,.094,.035,gem,1.23)
  })
  const skirt=(u,v)=>{
   const q=u*2-1,z=-.075-q*(.283-.061*v)
   return [s*(.226+.135*sin(v*1.36)+.012*cos(4.19*q)),.286-v*(.229+.067*(1-q*q))-.041*q*q,z]
  }
  surface(m,18,8,skirt,(u,v)=>shade('874428',1.14-.37*v+.06*cos(8*u)),leather,{flip:s})
  band(m,Array.from({length:19},(_,j)=>skirt(j/18,1)),.013,'502424',leather)
  band(m,Array.from({length:19},(_,j)=>skirt(j/18,.913)),.0052,'cf944e',leather)
  for(const u of [0,1])band(m,Array.from({length:9},(_,j)=>skirt(u,j/8)),.014,'502424',leather)
  for(const u of [.071,.93]){const [x,y,z]=skirt(u,.752);stud(m,x,y,z,.014,gold)}
  m.tube([[s*.21,.289,-.114,.024],[s*.322,.08,-.064,.026],[s*.356,-.066,.018,.019]],strap,leather,9)
  m.loop(s*.357,-.132,.045,.112,.014,clasp,metal,12,1.22)
  m.timber(s*.357,-.248,.053,.213,.025,.113,gold,metal)
  m.tube([[s*.204,.27,.25,.034],[s*.305,.104,.158,.036],[s*.291,-.19,.124,.036],[s*.06,-.317,.154,.038]],strap,leather)
  m.tube([[s*.201,.234,-.336,.042],[s*.171,.34,-.16,.031],[s*.164,.31,.158,.036],[s*.186,.292,.27,.059]],saddle,leather)
  // Leather breast collar with blue inlay.
  const path=[[s*.223,.257,.191],[s*.334,.117,.448],[s*.302,.078,.617],[s*.21,.065,.719],[0,.043,.783]]
  band(m,path,.064,strap,leather,10)
  band(m,path.map(([x,y,z])=>[x+.012*s,y+.025,z+.018]),.048,royal,fabric)
  for(const [x,y,z] of path.slice(1,4))stud(m,x+.048*s,y+.032,z+.049,.025,gold)
  // Rein portions are scaled and rotated by the client with the rider.
  for(let i=0;i<2;i++)m.part(20+(s>0?2:0)+i,()=>{
   m.tube([[0,0,0,.014],[s*.018,-.499,.023,.013],[0,-1.,0,.014]],strap,leather,7)
   if(i===1)m.tube([[0,-.872,0,.02],[0,-.926,0,.019]],gold,metal,7)
  })
 }
 m.at(chain(T(0,.032,.822),X(.285)),()=>{
  m.loop(0,0,0,.15,.021,gold,metal,16)
  m.relief([[0,.157],[-.137,.091],[-.129,-.078],[0,-.177],[.139,-.086],[.15,.077]],.066,deep,fabric)
  crest(m,style,0,0,.039,.127)
  jewel(m,0,-.182,.016,.028,gem,1.673)
 })
 if(style.id!=='chestnut'){
  drape(m,style)
  return
 }
 // A rolled bed blanket lashed under the cantle.
 m.at(chain(T(0,.286,-.579),Z(PI/2)),()=>{
  m.loft([[-.279,.071],[-.236,.107],[.236,.111],[.271,.093]],12,royal,fabric)
  for(let s of sides)ring(m,[[s*.116,.113],[s*.157,.111]],saddle,leather)
  for(let s of sides)ring(m,[[s*.181,.115],[s*.204,.113]],clasp)
 })
}
// Long, uneven locks run down the neck. Each root shares the neck's
// head/withers weights, giving the crest a continuous bend.
function maneLocks(m,{mane,tip}){
 const start=m.v.length
 for(const s of sides)for(let j=0;j<12;j++){
  const t=(j+.21*s)/11,f=sin(j*3.47),h=.328+.56*t
  const z=.237+.069*t+.236*t*t
  const x=.199+.019*f-.051*t
  const w=(.094+.019*cos(4.128*j))*(s<0?.91:1)
  const length=(s<0?.192:.278)+.067*f+.079*sin(4*t)
  const path=[
   [s*.008,h-.044,z+.146,.067,.053],
   [s*.029,h+.057,z+.023,w,.046],
   [s*.094,h+.034,z-.007,.923*w,.054],
   [s*x,h-.071,z+.006+.026*f,w*.764,.041],
   [s*(x+.046),h-length*.76,z-.033+.053*f,w*.417,.021],
   [s*(x+.067),h-length,z-.066+.071*f,.002,.001]
  ]
  lock(m,path,hueMane(j,mane),[s*.82,.23,-.52],hair)
  if(j%3!==0)lock(m,path.map(([u,v,w,r,d],k)=>[u+s*d*.57,v+.016,w-d*.763,r*.211,d*.234]),
    j%2?shade(tip,.86):tip,[s,0,-.53],hair,true)
 }
 skinRange(m,start,T(0,0,0),([,y,z])=>mix(0,1,Math.min(.988,Math.max(0,(y-.348)*1.62+(z-.324)*.47))))
}
function hueMane(j,mane){return shade(mane,.83+.14*(j%3)+.19*sin(j*4.112))}
function tail(m,{mane,tip}){
 const start=m.v.length
 for(let k=0;k<14;k++){
  const a=k*2.399,x=sin(a)*.093,z=cos(a)*.092
  const h=-.967+.137*cos(3*a)
  const path=[[.014*sin(a),.045,-.02,.067],[x*.681,.043,-.153+z*.44,.088],
   [x*.922,-.096,-.261+z*.58,.091],[x,-.285,-.349+z,.089],[x*1.14,-.546,-.365+z,.074],
   [x*1.18+.029,-.732,-.411+z,.064],[x*1.53+.019,h,-.51+z+.076*cos(4*a),.004]]
  lock(m,path,hueMane(k,mane),[sin(a),.11,cos(a)],hair)
  if(k%2===0)lock(m,path.map(([u,y,d,w])=>[u+x*.381,y,d+z*.372,w*.253]),shade(tip,.89),[sin(a),0,cos(a)],hair,true)
 }
 skinRange(m,start,T(0,.176,-.689),([,y])=>{
  const t=Math.max(0,Math.min(2,(.095-y)*2.65))
  return t<1?mix(10,14,t):mix(14,15,t-1)
 })
}
function feathering(m,{pale}){
 for(let i=0;i<4;i++)m.part(16+i,()=>{
  for(let j=0;j<5;j++){
   const k=j-2,t=k*.58,x=.069*sin(t),z=-.067*cos(t)
   lock(m,[[x*.68,.122,z*.6,.021],[x,.078,z,.025],[x*1.354,.026,z*1.45,.017],[x*1.474,.008+.01*cos(k*4),z*1.64,.002]],shade(pale,.91+.07*sin(k*7.51)),[x,0,z],hair,true)
  }
 })
}
export function charger(id){
 const m=new Mesh(),style=livery(id)
 sculptHorse().draw(m,(group,v)=>paintHorse(group,v,style))
 maneLocks(m,style);tail(m,style);feathering(m,style)
 m.part(0,()=>tack(m,style))
 m.part(1,()=>face(m,style))
 return m
}
