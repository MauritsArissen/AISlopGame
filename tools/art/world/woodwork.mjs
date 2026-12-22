// Furnishings are made at working scale. +Z is the operator's side.
// A piece has one mesh, instanced in all of the rooms that use it.
import {Mesh,dye} from '../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI} from '../render/math.mjs'
import {goblet,wine,slab,rose,arcade,span,sides,oak,walnut,heart,honey,gilt,iron,steel,chalk,linen} from './joinery.mjs'
import {gem} from '../models/regalia.mjs'
import {work} from './bellhaven/shops.mjs'
import {hide} from './bellhaven/yards.mjs'
import {equipment} from './bellhaven/schools.mjs'
import {keepsakes} from './keepsakes.mjs'
import {localStyle} from './homes.mjs'
import {fireside} from './fireside.mjs'
const {cos,sin,abs}=Math
const teal='197777',claret='98223c',midnight='222139'
const colors=[claret,'42666b','b56529','737f3d',midnight,'69445d']
const feet=[[1,1],[1,-1],[-1,1],[-1,-1]]

// An ogee at the knee, a stretched taper to the ankle and a pad foot.
function leg(m,x,z,h,k=1){
 const sx=Math.sign(x)*k,sz=Math.sign(z)*k
 m.loft([[0,.064],[.038,.088],[.096,.091],[.132,.056],[.169,.065],[h*.29,.05],[h*.64,.075],
  [h*.701,.09],[h*.77,.075],[h*.847,.113],[h*.902,.099],[h,.095]]
  .map(([y,r])=>[y,r*k,.9*r*k,x+sx*(.092*(1-y/h)**2-.03*sin(y/h*PI)),z+.079*sz*(1-y/h)**2]),
  8,walnut,6,{power:.68,shade:(c,j)=>dye(c,j===2||j===9?1.42:.81+j*.028)})
}
function brace(m,w,d,y){
 for(const s of sides)m.beam([s*w,y,-d],[s*w,y,d],.079,.103,oak,6,.22)
 m.beam([-w,y,0],[w,y,0],.133,.127,walnut,6,.17)
}
function top(m,w=2,d=1,h=.865){
 const a=w/2-.246,b=d/2-.197
 for(const [x,z] of feet)leg(m,x*a,z*b,h-.125)
 brace(m,a+.013,b,.267)
 for(const s of sides){
  m.timber(0,h-.201,s*b,w-.449,.193,.109,walnut)
  m.timber(s*a,h-.216,0,.101,.136,d-.344,heart)
  for(const end of sides){
   const u=end*a
   m.tube([[u,h-.468,s*b,.049],[u-end*.029,h-.353,s*b,.054],[u-end*.122,h-.267,s*b,.04],[u-end*.251,h-.238,s*b,.024]],oak,6,6)
   gem(m,u,h-.212,s*(b+.104),.037,gilt)
  }
 }
 const n=Math.round(d/.302)
 for(let i=0;i<n;i++)slab(m,0,h-.135,(i-(n-1)/2)*d/n,w-.023*cos(i*4),.135,d/n-.005,dye(oak,1.08+.063*sin(i*8)),6,.19,.093)
}
function candle(m,x,y,z,h){
 m.light(x,y+h+.073,z,2.46,.794,'ff9948',.106)
 m.at(T(x,y,z),()=>{
  m.loft([[0,.078],[.017,.096],[.049,.101],[.041,.071],[.076,.046]],10,gilt,12)
  m.loft([[.058,.048],[h*.8,.044],[h,.039],[h+.014,.032],[h,.018]],9,linen,15,{warp:([x,y,z],a)=>[x,y+.01*cos(3*a),z]})
  m.tube([[0,h,0,.021],[.005,h+.049,0,.037],[.012,h+.076,0,.018],[.027,h+.156,.01,.001]],'ffbd4b',-26,7)
 })
}
function cushion(m,x,y,z,w,h,d,c){
 m.loft([[y,w*.39,d*.39,x,z],[y+h*.18,w*.49,d*.48,x,z],[y+h*.52,w*.5,d*.5,x,z],[y+h*.83,w*.464,d*.46,x,z],[y+h,w*.34,d*.28,x,z]],16,c,15,{power:.39,
  warp:([x,y,z],a,j)=>[x,y+sin(a*4+.24)*h*(j<4?.069:.17),z],shade:(c,j)=>dye(c,.72+j*.102)})
}
function seat(m,royal=false){
 const w=royal?1.57:1.75,h=royal?.66:.51,d=royal?1.27:.717
 const tall=royal?3.52:1.44,a=w*.5-.122,b=d*.5-.115
 for(const [x,z] of feet)leg(m,x*a,z*b,h-.09,royal?1.21:.78)
 brace(m,a,b,.214)
 slab(m,0,h-.128,0,w,.128,d,oak,6,.24)
 cushion(m,0,h,.046,w-.219,.152,d-.18,royal?claret:teal)
 for(const s of sides){
  const u=s*a
  m.tube([[u,h,-b,.079],[u,h+.75,-b-.093,.075],[u,tall*.954,-b-.186,.09],[u,tall+.05,-b-.17,.048]],walnut,6,8)
  const arm=h+(royal?.54:.38)
  m.tube([[u,h,b,.055],[u,h+.171,b-.062,.061],[u,arm-.021,b-.032,.086]],oak,6,7)
  m.tube([[u,arm+.076,-b-.051,.077],[u,arm,0,.071],[u,arm,b-.135,.089],[u,arm+.051,b,.103],[u,arm+.101,b+.089,.031]],royal?gilt:walnut,royal?12:6,8)
  gem(m,u,tall+.038,-b-.184,.094,royal?gilt:oak)
 }
 const rise=royal?1.07:.32
 const back=[[-a,h], [a,h],[a,tall-.171],[a*.62,tall-.16],[a*.37,tall-.168+rise*.32],[0,tall-.153+rise*.51],
   [-a*.37,tall-.168+rise*.32],[-a*.62,tall-.16],[-a,tall-.171]]
 m.at(chain(T(0,.01,-b+.063),X(-.11)),()=>{
  m.relief(back,.135,royal?gilt:oak,royal?12:6)
  m.relief(back.map(([x,y])=>[x*.815,h+.036+(y-h)*.896,.047]),.06,royal?claret:teal,15)
  if(royal)rose(m,0,2.669,.084,.368,gilt,'c53444',6)
  else for(let j=-2;j<=2;j++)gem(m,j*.249,.89,.061,.031,honey)
 })
}
function bed(m,region){
 for(const [x,z] of feet){
  const h=z<0?1.22:.73
  m.loft([[0,.099],[.095,.11],[.157,.081],[h-.176,.09],[h-.121,.106],[h-.054,.055],[h+.024,.092],[h+.13,.023]].map(([y,r])=>[y,r,r,x*.574,z*1.231]),8,walnut,6,{power:.68})
  gem(m,x*.574,h-.085,z*1.231,.082,gilt)
 }
 for(const s of sides)m.timber(s*.573,.302,0,.133,.195,2.441,oak)
 for(const s of sides){
  const h=s>0?.471:.897
  m.at(T(0,0,s*1.233),()=>{
   const head=[[-.572,.26],[.572,.26],[.584,h],[.351,h+.108],[.23,h+.118],[0,h+.25],[-.23,h+.118],[-.351,h+.108],[-.584,h]]
   m.relief(head,.105,walnut,6)
   m.tube(head.slice(2).map(([x,y])=>[x,y,.019,.045]),honey,6,7)
   if(s<0)rose(m,0,.913,.029,.126,gilt,claret)
  })
 }
 cushion(m,0,.361,0,1.27,.291,2.394,'e6c594')
 // Quilt folds drape over the sides. Bind the corners with a woven cord.
 const points=[[-.659,.29],[-.653,.47],[-.602,.596],[-.541,.662],[-.37,.68],[-.13,.685],[.151,.676],[.39,.68],[.574,.65],[.655,.561],[.664,.342]]
 const p=(j,k)=>[points[j][0]+.021*cos(k*1.62+j),points[j][1]+.027*cos(j*2.7+k*1.81),-.562+(k/14)*1.712+.034*sin(j*2.14)]
 for(let i=0;i<points.length-1;i++)for(let j=0;j<14;j++){
  const c=[0,2,12].includes(j)?honey:j===1?walnut:dye(region.cloth,1+.07*sin(j*.91+i))
  m.face(p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j),c,15)
 }
 m.tube(points.map((_,i)=>[...p(i,0),.044]),linen,15,7)
 m.tube(points.map((_,i)=>[...p(i,14),.036]),oak,15,7)
 m.at(chain(T(-.056,.626,-.855),Y(.08),X(.103)),()=>cushion(m,0,0,0,.911,.245,.532,'f1deb1'))
}
function brassHandle(m,x,y,z,s=1){
 m.at(chain(T(x,y,z),S(s)),()=>{
  m.relief([[-.128,0],[0,-.106],[.128,0],[0,.106]],.036,iron,13)
  m.loop(0,-.049,.04,.063,.017,gilt,12,10)
  gem(m,0,.028,.043,.039,gilt)
 })
}
function chest(m){
 for(const [x,z] of feet)m.loft([[.02,.087],[.06,.094],[.19,.114],[.233,.11]].map(([y,r])=>[y,r,r,x*.696,z*.314]),6,iron,13)
 for(const s of sides){
  for(let i=0;i<3;i++)slab(m,0,.161+i*.151,s*.391,1.57,.148,.08,i===1?oak:walnut,6,.119)
  slab(m,s*.783,.164,0,.127,.493,.812,walnut)
  for(const j of sides)slab(m,s*.582,.112,j*.428,.129,.582,.042,iron,13)
 }
 const lid=(a,x,r=.439)=>[x,.631+.791*r*sin(a),r*cos(a)]
 for(let j=0;j<11;j++){
  const a=j*PI/11,b=(j+1)*PI/11
  m.face(lid(a,-.798),lid(a,.798),lid(b,.798),lid(b,-.798),dye(oak,1+.096*cos(j*4)),6,.76,.14)
  for(const s of sides){
   m.face(lid(a,s*.799),lid(b,s*.799),[s*.799,.631,0],null,walnut,6,.5,.5,[s,0,0])
   const u=s*.582
   m.face(lid(a,u-.069,.453),lid(a,u+.069,.453),lid(b,u+.069,.453),lid(b,u-.069,.453),iron,13)
  }
 }
 for(const s of sides){
  m.tube(Array.from({length:12},(_,i)=>[...lid(i*PI/11,s*.793),.042]),gilt,12,6)
  for(const k of [.212,.558,.767])gem(m,s*.58,k,k>.7?.426:.462,.026,gilt)
 }
 brassHandle(m,0,.59,.489,1.24)
}
function book(m,x,y,z,s,i,k){
 m.at(chain(T(x,y,z),Z(k)),()=>{
  const col=colors[i%colors.length],w=.089+.021*sin(i*5)
  slab(m,0,0,0,w,s,.234,col,14,.067)
  slab(m,0,.022,-.025,w*.8,s-.032,.21,linen)
  for(const t of [.084,.81])m.timber(0,s*t,.119,w*.96,.022,.018,honey,12,.21)
 })
}
function cupboard(m,drawers=false){
 const w=drawers?1.621:2.182,h=drawers?2:2.42,d=drawers?.793:.788
 for(const [x,z] of feet)leg(m,x*(w/2-.21),z*.224,.46,.81)
 slab(m,0,.127,0,w+.047,.178,d+.056,oak,6,.201)
 slab(m,0,.272,-d/2+.065,w,h-.278,.125,heart)
 for(const s of sides){
  slab(m,s*(w/2-.088),.271,0,.156,h-.26,d,walnut)
  m.loft([[.247,.099],[.47,.081],[.59,.102],[.721,.082],[h-.169,.067],[h-.05,.109],[h,.109]].map(([y,r])=>[y,r,r,s*(w/2-.092),d/2-.02]),8,oak,6)
 }
 for(const j of [0,1])slab(m,0,h+j*.094,0,w+.04+j*.058,.094,d+j*.062,oak,6,.27)
 if(drawers){
  for(let j=0;j<3;j++){
   const y=.316+.28*j
   slab(m,0,y,0,w-.346,.263,d-.045,walnut)
   slab(m,0,y+.021,d/2,w-.415,.219,.091,oak)
   for(const s of sides)brassHandle(m,s*.423,y+.142,d/2+.087,.67)
  }
  for(const s of sides){
   slab(m,s*.315,1.151,d/2-.007,.612,.819,.104,walnut)
   m.at(T(s*.31,1.498,d/2+.076),()=>{
    m.relief([[-.237,-.274],[.237,-.274],[.237,.231],[0,.398],[-.237,.231]],.043,oak,6)
    rose(m,0,.121,.02,.142,honey,gilt)
    gem(m,-s*.198,-.124,.049,.043,gilt)
   })
  }
 }else{
  for(let j=0;j<4;j++){
   const y=.306+j*.428
   if(j)slab(m,0,y-.069,0,w-.318,.068,d,oak)
   for(let i=0;i<12;i++){
    const x=-.844+i*.129
    if(j===2&&i>7||j===1&&i<4)continue
    book(m,x,y,.109,.291+.057*sin(i*29+j*3),i*2+j,i===11||j===2&&i===7?-.311:.037*sin(i*4))
   }
  }
  slab(m,0,1.938,0,w-.318,.078,d,oak)
  for(let i=0;i<6;i++)wine(m,-.741+i*.302,2.018,0,.548+.08*cos(i),colors[5-i])
  candle(m,.556,1.16,.101,.192)
  wine(m,-.671,.734,.022,.53,teal)
 }
}
function cask(m){
 const r=y=>.446+.077*sin(PI*y/1.26)
 m.loft(Array.from({length:9},(_,i)=>[1.26*i/8,r(1.26*i/8)]),16,oak,6,{smooth:false,shade:(c,j,i)=>dye(c,.93+.127*sin(i*2.51))})
 for(const y of [.044,.236,.923,1.143]){
  m.loft([y,y+.032,y+.067,y+.082].map(t=>[t,r(t)+.017]),16,iron,13,{smooth:false})
  for(let j=0;j<8;j++)gem(m,sin(j*PI/4)*(r(y)+.021),y+.037,cos(j*PI/4)*(r(y)+.021),.028,gilt)
 }
 m.tube([[0,.317,.407,.071],[0,.305,.578,.06],[0,.269,.639,.044],[0,.183,.637,.032]],gilt,12,8)
 m.tube([[-.094,.413,.556,.034],[0,.385,.576,.051],[.112,.41,.562,.032]],walnut,6,6)
 m.loft([[1.25,.079,.081,.197],[1.29,.087,.089,.197]],8,walnut,6)
}
function tavern(m,bar){
 if(bar){
  for(const s of sides){
   slab(m,s*1.296,.06,0,.171,.98,.826,walnut)
   m.tube([[s*1.29,.091,.323,.126],[s*1.29,.173,.377,.148],[s*1.26,.826,.371,.086],[s*1.266,.986,.428,.14]],oak,6,9)
  }
  for(let i=0;i<11;i++)slab(m,(i-5)*.216,.094,.341,.212,.9,.103,i%3===0?walnut:oak)
  m.tube([[-1.28,.174,.37,.036],[-1.18,.212,.539,.028],[1.18,.212,.539,.033],[1.28,.174,.37,.036]],gilt,12,8)
  for(const y of [.016,.877])slab(m,0,y,0,2.782,.133,.856,walnut)
  slab(m,0,1,0,2.877,.171,1.066,oak,6,.217)
  for(let i=0;i<4;i++)wine(m,-1.153+i*.223,1.171,-.217,.691+.248*sin(i),colors[i])
  for(const x of [.391,.667,.909])goblet(m,x,1.171,-.194,.098,gilt)
  candle(m,1.153,1.17,.23,.313)
 }else{
  top(m,2.281,.911,.849)
  for(const s of sides){
   const z=s*.706
   slab(m,0,.436,z,2.127,.115,.39,oak,6,.2)
   for(const k of sides)leg(m,k*.764,z,.464,.966)
   goblet(m,-s*.647,.85,-s*.223,.097,gilt)
   m.at(T(s*.623,.85,s*.072),()=>{
    m.loft([[0,.143],[.02,.194],[.051,.235],[.074,.211],[.046,.162]],12,linen,13)
    m.loft([[.045,.158,.104],[.092,.147,.113],[.172,.106,.066],[.192,.048,.03]],10,'e29c48',6)
   })
  }
  candle(m,0,.849,0,.217)
 }
}


// Warp-weighted loom. The shed opens across the shuttle and then closes
// around the cloth beam. Each yarn ends in a loose knotted fringe.
function loom(m){
 for(const s of sides){
  const u=s*.842
  m.tube([[u*1.1,0,.517,.069],[u*1.08,.063,.48,.112],[u,.384,.032,.104],[u,1.496,-.237,.072],[u,1.89,-.298,.105],[u,2.081,-.344,.041]],walnut,6,8)
  m.tube([[u*1.1,0,-.586,.089],[u,1.213,-.174,.069]],oak,6,8)
  m.tube([[u,.412,-.481,.078],[u,.618,.02,.062],[u,.71,.471,.106]],oak,6,7)
  for(const [x,y,z] of [[u,.722,.425],[u,1.837,-.296]])gem(m,x*1.168,y,z,.096,gilt)
 }
 for(const [y,z,r] of [[1.841,-.296,.108],[.727,.443,.113],[1.241,-.102,.058],[.446,-.13,.061]]){
  m.tube([[-.987,y,z,r*.706],[-.836,y,z,r],[-.698,y,z,r*.87],[.698,y,z,r*.87],[.86,y,z,r],[.987,y,z,r*.72]],oak,6,11)
 }
 for(let i=0;i<34;i++){
  const u=(i-16.5)*.0417
  m.tube([[u,1.93,-.271,.008],[u,1.333,-.188,.009],[u,1.124,i%2?-.146:.057,.009],[u,.968,.193,.008]],i%5?linen:gilt,15,4)
  m.tube([[u,.492,.54,.013],[u+.015,.418,.567,.019],[u-.008,.322+.061*sin(i),.548,.004]],i%3?teal:honey,15,4)
 }
 for(const [a,b] of [[[.982,.182],[.835,.493]],[[.835,.493],[.785,.55]],[[.785,.55],[.51,.576]]]){
  for(let i=-6;i<6;i++)m.face([i*.115,b[0],b[1]],[(i+1)*.115,b[0],b[1]],[(i+1)*.115,a[0],a[1]],[i*.115,a[0],a[1]],[0,2,9,11].includes(i+6)?honey:teal,15)
 }
 for(let i=-2;i<=2;i++)m.at(T(i*.181,.678,.568),()=>m.relief([[-.08,0],[0,-.071],[.08,0],[0,.078]],.014,linen,15))
 for(const s of sides){
  m.tube([[s*.636,1.794,-.248,.021],[s*.606,1.191,.046,.017],[s*.596,1.092,.056,.031]],linen,15,5)
  m.beam([s*.674,1.324,.071],[s*.674,1.07,.108],.038,.057,walnut)
 }
 for(const [y,z] of [[1.288,.057],[1.073,.113]])m.tube([[-.703,y,z,.034],[.712,y,z,.031]],honey,6,6)
 m.tube([[-.345,1.029,.13,.011],[-.211,1.021,.116,.061],[.103,1.022,.114,.057],[.296,1.053,.091,.005]],oak,6,7,.54)
 m.tube([[-.147,1.032,.149,.029],[.067,1.034,.141,.032]],claret,15,7)
}

function coals(m,y,r){
 for(let j=0;j<12;j++){
  const a=TAU*j/12,h=.21+.23*(1+sin(j*3.8))
  m.at(chain(T(0,y,0),Y(a),S(r)),()=>{
   m.tube([[0,0,.14,.08],[.039,.042,.261,.152],[.086,h*.7,.324,.077],[.042,h,.279,.009]],j%3?'e45a15':'ffbc58',-25,5,.73)
  })
 }
}
function hearth(m,region,town){
 m.light(0,.713,.728,5.61,2.4,'ff7126',.124)
 const rock=dye(region.plaster,.742)
 for(const s of sides){
  for(let j=0;j<3;j++)slab(m,s*.852,.117+.316*j,0,.411,.308,1.018,dye(rock,.81+.073*cos(j)),4,.128)
 }
 slab(m,0,.143,-.452,1.461,1.296,.24,'40313b',4)
 m.at(T(0,0,.501),()=>{
  span(m,2.094,1.733,.669,.984,.436,.929,rock,4)
  arcade(m,.651,.972,.429,.073,.976,.218,'c99a73',4,9)
 })
 slab(m,0,.009,0,2.144,.173,1.192,'75666d',4)
 slab(m,0,1.644,0,2.194,.164,1.161,walnut,6,.26)
 m.loft([[1.804,1.074,.527],[1.997,.989,.494],[2.744,.611,.346,0,-.154],[3.928,.531,.293,0,-.181]],12,region.plaster,5,{power:.243,u:2,v:1.266,smooth:false})
 m.tube([[-.603,.207,.205,.117],[.571,.343,.215,.132]],heart,6,7)
 m.tube([[.431,.187,.241,.104],[-.46,.332,.021,.133]],walnut,6,7)
 m.at(T(0,.179,.119),()=>coals(m,0,1.35))
 for(const s of sides){
  m.tube([[s*.804,.157,.394,.071],[s*.8,.292,.432,.042],[s*.802,.662,.444,.049]],iron,13,6)
  wine(m,s*.897,1.808,.422,.547,s<0?teal:claret)
 }
 for(let j=0;j<4;j++)m.tube([[-.819,.286+j*.105,.442,.019],[.822,.286+j*.105,.442,.019]],iron,13,6)
 fireside(m,region,town)
}

function bench(m,job){
 top(m,2.152,1.199,.857)
 if(job==='desk'){
  for(let i=0;i<4;i++)m.at(chain(T(.764,.859+i*.095,-.194),Y(i*.42),Z(PI/2)),()=>book(m,.061,-.269,0,.563,i+2,0))
  m.at(chain(T(-.187,.862,.084),Y(.064)),()=>{
   m.face([-.423,0,.369],[.421,0,.367],[.434,0,-.361],[-.394,0,-.334],linen,15)
   for(const s of sides)m.tube([[s*.381,.047,-.386,.068],[s*.38,.044,.401,.064]],linen,15,9)
   for(let j=0;j<7;j++)m.tube([[-.219,.009,-.224+.057*j,.005],[.163+.119*cos(j*3),.01,-.215+.057*j,.005]],heart,14,4)
  })
  candle(m,-.817,.861,-.279,.333)
  m.loft([[.86,.079,.077,.589,.246],[.981,.083,.086,.589,.246],[1.038,.051,.056,.589,.246]],7,midnight,13)
  m.at(chain(T(.582,1.027,.254),Z(.447)),()=>{
   m.tube([[0,0,0,.012],[0,.313,0,.019],[.061,.692,0,.006]],honey,6,5)
   m.relief([[0,.122],[.078,.232],[.079,.423],[.037,.448],[.078,.49],[.063,.754],[-.074,.551],[-.09,.393],[-.056,.386],[-.105,.336],[-.081,.241]],.016,linen,15)
  })
 }else if(job==='board'){
  slab(m,.239,.858,.022,.89,.059,.571,honey,6,.18,.51)
  for(let i=0;i<5;i++){
   const x=-.821+.133*sin(i*3),z=-.346+i*.169
   m.loft([[.868,.047,.061,x,z],[.911,.091,.088,x,z],[.978,.082,.074,x,z],[1.011,.036,.053,x,z]],8,i%2?'9a983a':'d14324',15)
   m.tube([[x,.996,z,.014],[x-.048,1.065,z,.009]],walnut,6,5)
  }
  m.at(chain(T(.11,.917,.116),Z(-.483)),()=>{
   m.relief([[-.026,0],[.346,.077],[.359,.226],[-.019,.134]],.034,steel,13)
   m.tube([[.344,.173,0,.039],[.639,.173,0,.041]],walnut,6,7)
  })
  m.loft([[.846,.137,.127,.684,-.209],[1,.201,.198,.684,-.209],[1.111,.199,.206,.684,-.209],[1.127,.188,.186,.684,-.209],[.949,.114,.127,.684,-.209]],12,'b7502e',13)
 }else if(job==='elixirs'){
  for(let i=0;i<6;i++)wine(m,-.922+.338*i,.862,-.368,.8+.193*cos(i*4),colors[i])
  m.at(T(-.078,.854,.161),()=>{
   m.loft([[0,.217],[.072,.246],[.119,.184],[.211,.141]],9,iron,13)
   coals(m,.129,.421)
   m.loft([[.234,.156],[.389,.283],[.586,.257],[.733,.091],[.851,.087]],12,'327675',13)
   m.tube([[0,.731,0,.149],[0,.844,0,.123],[.244,.908,0,.082],[.521,.807,.124,.057],[.647,.668,.149,.047],[.642,.459,.171,.033]],gilt,12,8)
   m.loft([[0,.176,.161,.654,.139],[.193,.134,.145,.654,.139],[.294,.047,.058,.642,.159],[.408,.063,.052,.642,.171]],10,'8853aa',13)
  })
  for(let i=0;i<3;i++)wine(m,-.626+.112*cos(i*4),.862,.293-i*.23,.68+.13*sin(i),['739a21','872f88','28688b'][i])
 }else{
  m.tube([[-.944,1.064,-.311,.171],[-.51,1.079,-.34,.191],[.274,1.084,-.328,.188],[1.081,1.037,-.321,.152]],walnut,6,9)
  for(let j=0;j<3;j++)slab(m,0,.866+j*.083,.058,1.914,.081,.294,dye(oak,1+j*.14))
  m.at(T(-.438,1.097,.071),()=>{
   slab(m,0,0,0,.625,.124,.229,walnut,6,.211,.469)
   m.beam([.02,.06,0],[.192,.312,0],.061,.178,steel,13)
   m.tube([[.182,.087,0,.084],[.22,.192,0,.084],[.149,.266,0,.064]],oak,6,7)
  })
  for(let i=0;i<4;i++){
   const pts=Array.from({length:14},(_,j)=>[.178+i*.193+.021*cos(j*.639),1.136+.065*sin(j*.581),.284+.092*cos(j*.581),.015])
   m.tube(pts,honey,6,4,.37)
  }
  m.tube([[-.911,.902,.544,.041],[-.072,.922,.342,.038]],oak,6,7)
  m.tube([[-.126,.942,.199,.059],[-.073,.93,.369,.073],[-.048,.925,.486,.056]],iron,13,7)
 }
}


function anvil(m){
 // Split stump, cinched where the grain starts to open.
 m.loft([[-.073,.74,.518],[.164,.632,.443],[.471,.593,.397],[.527,.58,.406]],12,walnut,6,{warp:([x,y,z],a)=>[x+.026*sin(7*a),y,z+.032*cos(3*a)],smooth:false})
 for(const y of [.041,.399])m.loft([[y,.692-.161*y,.452-.071*y],[y+.062,.673-.148*y,.456-.079*y]],12,iron,13)
 m.loft([[.523,.567,.312],[.587,.551,.293],[.706,.339,.174],[.793,.307,.166],[.958,.632,.204],[1.074,.656,.193]],12,iron,13,{smooth:false,power:.332})
 m.tube([[-.331,.961,0,.142],[-.691,.962,0,.114],[-.943,.995,0,.079],[-1.077,1.04,0,.018]],steel,13,9,1.21)
 slab(m,.106,1.055,0,1.308,.061,.419,steel,13,.19)
 m.tube([[.252,1.146,.032,.029],[.815,1.223,.281,.038]],oak,6,8)
 m.tube([[.328,1.158,-.158,.059],[.266,1.179,.027,.093],[.193,1.179,.139,.051]],iron,13,8)
}
function rack(m){
 slab(m,0,.068,0,1.672,.217,.872,walnut)
 for(const s of sides){
  m.tube([[s*.729,0,.016,.105],[s*.73,1.297,0,.078],[s*.739,1.47,-.116,.016]],oak,6,6)
 }
 for(const s of sides)m.timber(0,1.021,s*.096,1.537,.114,.083,walnut)
 for(let j=0;j<4;j++)m.at(chain(T(-.5+.324*j,.286,0),Z(.118)),()=>{
  m.tube([[0,0,0,.035],[0,1.548,0,.026]],oak,6,7)
  const c=j%2?steel:iron
  m.relief([[-.091,1.303],[.096,1.303],[.126,1.441],[.043,1.52],[0,1.767],[-.063,1.481],[-.139,1.432]],.037,c,13)
  m.tube([[0,1.139,0,.048],[0,1.316,0,.046]],claret,15,7)
 })
}
function brazier(m){
 m.light(0,1.537,0,5.22,1.81,'ff993a',.087)
 m.loft([[0,.436],[.077,.423],[.187,.261],[.291,.164],[.46,.136],[.942,.186],[1.131,.401],[1.284,.47],[1.345,.443],[1.282,.366]],12,iron,13)
 for(const [y,r] of [[.348,.186],[.873,.204],[1.218,.46]])m.loft([[y,r],[y+.029,r+.025],[y+.071,r]],12,gilt,12)
 for(let i=0;i<6;i++)m.at(Y(i*PI/3),()=>{
  m.tube([[0,.989,.17,.074],[0,1.088,.36,.069],[0,1.34,.412,.041],[0,1.579,.501,.009]],gilt,12,6)
 })
 coals(m,1.269,.897)
}
function column(m){
 const rock='e4cfbd'
 m.loft([[.02,.531],[.142,.53],[.214,.453],[.424,.436],[.512,.397],[.58,.284],[1.756,.301],[4.863,.247],[6.469,.333],[6.741,.379],[7.072,.426],[7.333,.533],[7.631,.537]],16,rock,4,{u:1.55,v:5})
 for(const y of [.57,1.57,6.52,6.85])m.loft([[y,.393],[y+.079,.399],[y+.142,.361]],16,y===6.85?claret:gilt,12)
 for(let j=0;j<8;j++)m.at(Y(j*PI/4),()=>{
  m.tube([[0,1.669,.263,.077],[0,4.291,.253,.046],[0,6.571,.331,.089]],'c0a08a',4,6,.51)
  m.tube([[0,6.571,.315,.093],[0,6.934,.449,.147],[0,7.263,.552,.119],[0,7.443,.451,.05]],gilt,12,7,.54)
 })
}
function orrery(m){
 m.light(0,2.219,0,4.724,.813,'80cfff',.064)
 for(let j=0;j<3;j++)m.at(Y(TAU*j/3),()=>{
  m.tube([[0,0,.663,.083],[0,.138,.577,.099],[0,.371,.211,.072],[0,.863,.227,.061],[0,1.075,.729,.048]],gilt,12)
 })
 m.loft([[.139,.189],[.466,.266],[.966,.227],[1.01,.793],[1.118,.879],[1.174,.808]],16,midnight,13)
 m.at(T(0,2.079,0),()=>{
  for(let i=0;i<4;i++)m.at(chain(Y(i*.46),Z(.471*i),X(.41+i*.316)),()=>{
   const r=.39+i*.184
   m.loop(0,0,0,r,.032,gilt,12,24)
   m.at(Z(i*2.3),()=>gem(m,r,0,0,.078+i*.016,['b84630','d19a3a','2e847b','549ed3'][i]))
  })
  m.tube([[-.121,-1.03,0,.052],[0,0,0,.038],[.194,1.299,0,.021]],honey,12,6)
  rose(m,0,0,0,.294,gilt,'ffffa6',8)
  gem(m,0,0,-.013,.159,'ffbc44')
 })
}
const plans={...keepsakes,...equipment,...work,tanningFrame:hide,
 bed,chest,seat:m=>seat(m),throne:m=>seat(m,true),column,brazier,
 dresser:m=>cupboard(m,true),shelf:m=>cupboard(m),cask,
 bar:m=>tavern(m,true),table:m=>tavern(m,false),hearth,loom,rack,orrery,anvil,
 ...Object.fromEntries(['elixirs','bench','desk','board'].map(job=>[job,m=>bench(m,job)]))
}
export function furnishing(id,town='haven'){
 if(!Object.hasOwn(plans,id))throw Error('Missing furnishing '+id)
 const m=new Mesh()
 plans[id](m,localStyle(town),town)
 return m
}
