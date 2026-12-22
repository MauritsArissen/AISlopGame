// Bellhaven courier charger. The athlete, harness and rider are three
// legible silhouettes. Hooves, bit and saddle occupy the animation pivots.
import {skinRange,encode,paintWeights as mix} from '../render/cage.mjs'
import {sculptHorse,paintHorse} from './destrier.mjs'
import {bridle} from './bridle.mjs'
import {livery,drape} from './liveries.mjs'
import {Mesh} from '../render/mesh.mjs'
import {I,T,X,Y,Z,chain,PI} from '../render/math.mjs'
import {lock,band,ring,stud,shade,hue,cream,gold,metal,leather,fabric,surface,hair} from './people/sculpt.mjs'
import {crest,pocket,jewel} from './people/insignia.mjs'
const sides=[-1,1]
const saddle='773d26',strap='442728'
const {cos,sin,abs}=Math

function stirrup(m,s,trim){
 // The rider's instep goes through the opening. The rounded bow clears
 // the toe cap and drops onto the flat top of a fluted tread.
 const x=s*.452,z=.139
 const bow=[[-.117,-.194,.007],[-.119,-.128,.012],[-.101,-.074,.016],
  [-.059,-.035,.013],[0,-.013,.018],[.062,-.034,.015],[.116,-.072,.014],
  [.123,-.129,.012],[.117,-.194,.009]]
 band(m,bow.map(([u,y,d])=>[x+s*u,y,z+d]),.014,trim,metal,9)
 m.loft([[-.23,.093,.028,x,z],[-.222,.123,.064,x,z],[-.203,.133,.067,x,z],
  [-.196,.128,.065,x,z]],17,trim,metal,{power:.58})
 for(let j=-1;j<=1;j++){
  const t=z+.033*j
  band(m,[[x-.098,-.196,t],[x+.094,-.196,t]],.004,'57312c',leather)
 }
 const d=s*.094
 lock(m,[[s*.21,.264,.04,.021,.022],[s*.364,.231,.146,.039,.013],
  [x-d,.135,.18,.04,.016],[x-.435*d,.035,.163,.032,.016],[x,-.018,.158,.036,.014]],strap,[s,.285,.23],leather)
 band(m,[[x-.037,.003,.156],[x-.039,-.026,.156],[x+.039,-.026,.156],[x+.037,.003,.156],[x-.037,.003,.156]],.008,trim,metal)
 stud(m,x,-.007,.171,.011,gold)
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
  return [x,.339+(.094-.039*front)*(1-w)**2-.18*edge**2.27,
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
  stirrup(m,s,clasp)
  m.tube([[s*.204,.27,.25,.034],[s*.305,.104,.158,.036],[s*.291,-.19,.124,.036],[s*.06,-.317,.154,.038]],strap,leather)
  m.tube([[s*.201,.234,-.336,.042],[s*.171,.34,-.16,.031],[s*.164,.31,.158,.036],[s*.186,.292,.27,.059]],saddle,leather)
  // Leather breast collar with blue inlay.
  const path=[[s*.223,.257,.191],[s*.334,.117,.448],[s*.302,.078,.617],[s*.21,.065,.719],[0,.043,.783]]
  band(m,path,.064,strap,leather,10)
  band(m,path.map(([x,y,z])=>[x+.012*s,y+.025,z+.018]),.048,royal,fabric)
  for(const [x,y,z] of path.slice(1,4))stud(m,x+.048*s,y+.032,z+.049,.025,gold)
  // A point at -t on the grip-to-bend segment blended with the same
  // point on bend-to-bit by t is a quadratic Bézier. Keep both edges of
  // the leather continuous while the hand and muzzle move independently.
  const j=s>0?22:20,start=m.v.length
  const strapPath=(x,r)=>Array.from({length:21},(_,i)=>[x,-i/20,0,r])
  m.tube(strapPath(0,.013),strap,leather,8,1.22)
  for(const x of [-.011,.011])m.tube(strapPath(x,.004),'93532e',leather,5)
  for(const k of [.884,.93])m.tube([[0,-k,.001,.018],[0,-k-.013,.001,.018]],clasp,metal,8)
  skinRange(m,start,I(),p=>mix(j,j+1,Math.max(0,Math.min(1,-p[1]))))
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
function maneLocks(m,{mane,tip},loose=false){
 const start=m.v.length
 // Follow the curved crest from the withers to the poll. The grain
 // turns over it and sweeps towards the shoulder on the leading side.
 const ridge=t=>[.312+.592*t,.268+.063*t+.264*t*t]
 const line=(u,t)=>{
  const [y,z]=ridge(t)
  const k=2*u-1,w=(.216-.089*t*t)*(.761+.22*sin(t*PI))
  return [k*w,y+.087-.139*k*k,z-.033+.126*k*k]
 }
 surface(m,19,23,line,(u,t)=>shade(mane,.813+.12*sin(31*t+7*u)),hair,{flip:1})
 const joint=t=>neck(Math.min(1,.044+1.01*Math.max(0,t)**1.56))
 if(loose)skinRange(m,start,I(),([,y,z])=>joint((y-.374-.21*(z-.31))/.554))
 for(const s of sides)for(let j=0;j<16;j++){
  const t=(j+.21*s)/15,f=sin(j*3.47),[high,z]=ridge(t)
  const h=high+.031*f
  const x=.186+.014*f-.041*t
  const w=(.067+.023*cos(2.518*j))*(s<0?.91:1)
  const short=s<0?.81:1.074
  const length=short*(.19+.078*sin(j*.616))+.056*f+.065*sin(t*PI)
  const rake=.028+.053*cos(j*2.83)+.077*t
  const drift=.031-.06*cos(t*PI)
  const colour=shade(mane,.948+.174*cos(j*3.86)+.051*s)
  const path=[
   [s*.014,h-.031,z+.087,.059,.046],
   [s*.028,h+.057,z+.024,w,.047],
   [s*.089,h+.061,z+.011,w*1.04,.057],
   [s*x,h-.018,z+.019+rake*.48,w,.043],
   [s*(x+.061),h-.574*length,z+rake*.871+.011*f,.876*w,.042],
   [s*(x+.052),h-.811*length,z+rake+.027*f,.493*w,.029],
   [s*(x+.021+drift),h-length,z+rake-.026+.043*f,.002,.001]
  ]
  const strand=m.v.length
  lock(m,path,colour,[s*.913,.263,-.315],hair)
  const highLight=hue(colour,tip,.397+.179*cos(4.127*j))
  lock(m,path.map(([u,v,q,r,d],k)=>[u+s*d*.863,v+.016,q-.264*r-.016*d,r*.143,d*.214]),highLight,[s,0,-.18],hair)
  if(loose)skinRange(m,strand,I(),()=>joint(t))
 }
 if(loose)return
 skinRange(m,start,I(),([,y,z])=>{
  const share=Math.min(.988,Math.max(0,(y-.348)*1.62+(z-.324)*.47))
  return mix(0,1,share)
 })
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
 const body=sculptHorse()
 body.draw(m,(group,v)=>paintHorse(group,v,style))
 maneLocks(m,style);tail(m,style);feathering(m,style)
 m.part(0,()=>tack(m,style))
 bridle(m,body,style)
 return m
}

// Loose horses have neither saddle nor reins. Reassign two rein frames
// to the base and middle of the neck to follow the poll down to the grass.
function neck(share){
 const t=Math.min(1,Math.pow(share/.9,.69)),s=1-t
 return {0:s*s*s,20:3*t*s*s,21:3*t*t*s,1:t*t*t}
}
export function pasture(id){
 const body=sculptHorse(),m=new Mesh(),style=livery(id)
 for(const v of body.v){
  const w=v.weights
  if(!w[0]||!w[1])continue
  const sum=w[0]+w[1],curve=neck(w[1]/sum)
  delete w[0];delete w[1]
  for(const [j,t] of Object.entries(curve))w[j]=t*sum
  v.binding=encode(w)
 }
 body.draw(m,(group,v)=>paintHorse(group,v,style))
 maneLocks(m,style,true);tail(m,style);feathering(m,style)
 bridle(m,body,style,true)
 return m
}
