import {T,X,Y,Z,S,chain,TAU,PI} from '../../render/math.mjs'
import {hue,shade,lock,band,stud,ring,patch,stoneCut,skin,ink,fabric,metal,leather,cream,gold,boot,belt,sole,surface} from './sculpt.mjs'
import {jewel,clasp,pocket,crest,plume} from './insignia.mjs'
const {abs,cos,sin,max,min}=Math

function shoulderPlate(m,a,s){
 const [cloth,deep,trim,light,steel]=a.palette
 const armored=a.plate,templar=a.c===0||a.c===4
 const scale=a.civil?.83:a.foe?a.type==='queen'?.866:1.043:armored?s<0?.914:.964:.81
 m.at(chain(T(.036*s,.018,0),Z(-s*.219),S(scale)),()=>{
  // The articulation fans away from the torso to clear raised arms.
  for(let j=0;j<3;j++){
   const r=.139+.023*j,y=-.188+.096*j
   const warp=([x,y,z],t,k)=>[x,y-.055*abs(cos(t))**.81+.013*sin(4*t)+.024*k*s*sin(t),z]
   ring(m,[[y,r,.02+r],[y+.044,r+.011,r+.036],[y+.122,r-.021,r-.009]],j===1?cloth:shade(steel,.91+.045*j),metal,{sides:16,warp})
   ring(m,[[y-.009,r-.004,.013+r],[y+.014,r+.016,r+.034],[y+.032,r+.018,r+.035]],j===0?shade(trim,.86):trim,metal,{sides:16,warp})
  }
  m.loft([[.014,.193,.206],[.089,.172,.181],[.154,.121,.137],[.19,.043,.066]],16,steel,metal,{warp:([x,y,z])=>[x,y+.093*s*x-.052*abs(z),z]})
  for(let d of [0,PI])m.at(Y(d),()=>{
   patch(m,[[-.134,.063,.165],[0,.128,.187],[.131,.063,.165],[.098,-.034,.215],[0,-.106,.227],[-.098,-.032,.216]],trim,metal)
   patch(m,[[-.11,.06,.182],[0,.108,.193],[.106,.053,.183],[.076,-.023,.223],[0,-.084,.238],[-.08,-.027,.221]],deep,fabric)
   if(templar&&!a.foe){
    for(let s of [-1,1])patch(m,[[s*.012,-.041,.247],[s*.078,.058,.222],[s*.035,.039,.242],[0,.001,.249]],cream,metal,.011)
    jewel(m,0,.031,.241,.023,light,1.22,trim)
   }else crest(m,a,0,.022,.236,.081)
  })
  // Heraldic wings sweep back rather than sticking straight up.
  for(let i=0;i<3;i++){
   let x=s*(.098+.034*i),h=.274-.046*i
   const points=[[x-s*.044,.128-i*.022,.088],[x+s*.021,.187-i*.035,.043],[x+s*(.071+.021*i),h,-.188],[x-s*.022,.139-i*.016,-.106]]
   patch(m,points,i===1?trim:cream,metal,.033)
  }
  if(a.foe&&['guard','king','crucible'].includes(a.type))lock(m,[[s*.069,.079,-.067,.096],[s*.14,.22,-.077,.072],[s*.176,.363,.016,.005]],steel,[.4*s,0,1],metal)
 })
}

export function mantle(m,a,s){
 const [cloth,deep,trim,light,steel,accent]=a.palette
 if(a.plate)return shoulderPlate(m,a,s)
 if(a.civil||a.c===3&&s===1)return
 const leaves=a.c===2
 const r=leaves?.185:.17
 const curl=([x,y,z],t,j)=>[x,y-.041*abs(cos(t))**3-.021*sin(t*3),z]
 m.loft([[-.103,r*.83,r*.98],[-.042,r,r*1.14],[.055,r*.94,r],[.133,r*.69,r*.67],[.163,.041,.046]],16,a.c===3?belt:cloth,a.c===3?leather:fabric,{warp:curl})
 ring(m,[[-.082,r*.898,r*1.07],[-.057,r,r*1.148],[-.034,r*1.02,r*1.148]],trim,metal,{warp:curl})
 if(leaves||a.c===3){
  for(let j=-3;j<=3;j++){
   const i=j+3,w=j*.033
   m.at(chain(T(s*.041,.091,w),X(j*.18),Z(-s*(1.399+.062*j)),S(leaves?.216:.235)),()=>{
    plume(m,leaves?(i%2?'3b915c':'a2bd4b'):(i%2?trim:'3d8fbc'),cream,a.low)
   })
  }
  crest(m,a,.026*s,.011,.217,.078)
 }else{
  for(let k=0;k<2;k++){
   let t=.152+.074*k
   const path=[[s*.048,.105,.065,.059],[s*t,.144,.012,.057],[s*(t+.054),.244,-.06,.029],[s*(t+.041),.286+.046*k,-.106,.001]]
   lock(m,path,k?trim:accent,[0,0,1],k?metal:fabric,a.low)
  }
  jewel(m,0,.02,.217,.054,light,1.56,trim)
 }
}
export function arm(m,a,s){
 const [cloth,deep,trim,light,steel,accent]=a.palette
 const short=a.job==='smith'||a.job==='miller'
 const cuff=short||a.job==='vendor'
 const exposed=cuff||(!a.civil&&a.c===2)
 const size=a.fine?.93:short?1.025:1
 m.at(S(size,1,size),()=>{
  m.loft([[-.377,.053,.061,0,.01],[-.334,.083,.086],[-.291,.08,.096,0,.01],[-.192,.101,.116,0,.019],
    [-.117,.12,.128],[-.017,.125,.129],[.064,.104,.116],[.088,.057,.076]],13,exposed?a.skin:deep,exposed?skin:fabric)
  if(!a.plate||a.gear.shirt){
   const h=a.gear.shirt?-.267:cuff?-.202:-.131,r=short?.124:.135
   m.loft([[h,r*.82,r*.87],[h+.032,r,r*1.1],[h+.089,r*1.12,r*1.24],[.021,r*1.06,r*1.04],[.08,.104,.117],[.105,.062,.054]],14,a.gear.shirt?(a.gear.shirt==='tide'?'2976a4':'efd6a4'):short?accent:cloth,fabric,
    {warp:([x,y,z],t,j)=>[x*(1+.036*sin(t*7)),y+.014*sin(t*4.2),z]})
   ring(m,[[h-.018,r*.81,r*.91],[h+.001,r*.91,r*1.05],[h+.023,r*1.03,r*1.09]],cuff?cream:trim,cuff?fabric:metal)
  }else{
   ring(m,[[-.284,.09,.102],[-.243,.101,.114],[-.208,.108,.119]],belt,leather)
  }
 })
}

export function bracer(m,a,s){
 const [cloth,deep,trim,light,steel,accent]=a.palette
 const plate=a.plate||a.gear.hands==='fists',sleeve=a.robes&&a.job!=='smith'
 const base=a.civil&&['smith','miller','vendor'].includes(a.job)
 const color=a.gear.hands==='grips'?'894321':plate?steel:sleeve?cloth:base?a.skin:belt
 const mat=plate?metal:sleeve?fabric:base?skin:leather
 const w=a.fine?.897:1
 m.at(S(w,1,w),()=>{
  m.loft([[-.306,.066,.059],[-.253,.072,.077],[-.137,.091,.101,0,.012],[-.073,.099,.111,0,.018],[.002,.088,.096],[.046,.076,.081],[.071,.041,.046]],13,color,mat)
  if(!base&&!sleeve)ring(m,[[-.038,.106,.114],[.002,.11,.11],[.034,.105,.109]],plate?shade(steel,.74):boot,plate?metal:leather)
  if(sleeve){
   const fold=([x,y,z],t,j)=>[x,y+.42*min(0,z),z-.006*(3-j)]
   m.loft([[-.256,.102,.136],[-.186,.099,.128],[-.104,.118,.139],[-.022,.114,.117],[.036,.078,.078]],14,deep,fabric,{warp:fold})
   ring(m,[[-.27,.11,.14],[-.248,.118,.15],[-.226,.114,.143]],trim,metal,{warp:fold})
  }
  if(!base)m.at(Y(s*.77),()=>{
   const outline=[[0,.017,.106],[-.092,-.041,.072],[-.075,-.204,.069],[0,-.303,.094],[.074,-.204,.068],[.092,-.041,.072]]
   patch(m,outline,trim,metal,.034)
   patch(m,outline.map(([x,y,z])=>[x*.81,y*.86-.02,z+.018]),plate?steel:deep,plate?metal:fabric)
   jewel(m,0,-.116,.132,.029,light,1.71,trim)
  })
  ring(m,[[-.271,.073,.079],[-.255,.084,.085],[-.215,.082,.089]],plate?trim:boot,plate?metal:leather)
  if(!base&&!sleeve)ring(m,[[-.078,.104,.123,0,.009],[-.051,.109,.126,0,.011],[-.043,.101,.122,0,.012]],trim,metal)
 })
}

export function hand(m,a,s){
 const [cloth,deep,trim,light,steel]=a.palette
 const plate=a.plate||a.gear.hands==='fists',bare=a.civil&&a.job!=='smith'&&!plate
 const color=a.gear.hands==='grips'?'9a512b':bare?a.skin:plate?shade(steel,.68):boot,mat=bare?skin:plate?metal:leather
 const side=bare?a.skin:boot
 m.loft([[-.142,.049,.067,0,.021],[-.111,.068,.086],[-.042,.071,.087],[.011,.069,.074],[.047,.062,.066]],11,color,mat)
 for(let j=0;j<4;j++){
  const z=-.047+j*.036,r=.02+(j===1?.003:0),bend=bare?.021:.049
  m.tube([[s*.048,-.062,z,r],[s*.036,-.114,z+.003,r+.002],[-s*.003,-.147+j*.004,z+.008,r],[-s*bend,-.129,z+.009,r*.81]],side,bare?skin:leather,a.low?4:6)
 }
 m.tube([[-s*.032,-.023,.047,.03],[-s*.069,-.064,.061,.03],[-s*.052,-.099,.044,.024],[-s*.019,-.098,.023,.013]],side,bare?skin:leather)
 if(a.gear.hands)m.at(chain(T(s*.081,-.074,.039),Y(s*1.382)),()=>jewel(m,0,0,0,.026,a.gear.hands==='grips'?'abe5fa':'ff931a',1.31,gold))
 if(plate)m.at(Y(s*1.39),()=>{
  patch(m,[[-.054,-.02,.067],[.052,-.02,.067],[.07,-.101,.061],[0,-.122,.069],[-.063,-.097,.068]],steel,metal)
  stud(m,0,-.063,.078,.012,trim)
 })
}

export function thigh(m,a,s){
 const [cloth,deep,trim,light,steel]=a.palette
 const long=a.robes||a.civil&&a.job==='vendor'
 m.loft([[-.474,.084,.088],[-.416,.091,.108],[-.313,.113,.124,0,.011],[-.178,.134,.144,0,.011],[-.052,.137,.148],[.037,.123,.142]],14,a.gear.pants?(a.gear.pants==='breeches'?'915738':'3c627f'):deep,fabric)
 if(a.gear.pants)for(let y of [-.395,-.342])ring(m,[[y,.118,.139],[y+.021,.124,.144]],a.gear.pants==='breeches'?'be975f':'83b6cf',fabric)
 ring(m,[[-.301,.115,.137,0,.01],[-.25,.126,.144,0,.009]],boot,leather,{warp:([x,y,z])=>[x,y-.19*x*s,z]})
 m.at(Y(s*1.17),()=>{
  if(a.plate){
   for(let j=0;j<3;j++){
    const y=-.312+j*.08
    const points=[[-.125,y+.046,.113],[0,y-.027,.178],[.127,y+.042,.109],[.106,y+.143,.113],[-.111,y+.136,.132]]
    patch(m,points,trim,metal,.042)
    patch(m,points.map(([x,v,z])=>[x*.9,y+(v-y)*.91+.012,z+.013]),steel,metal,.006)
   }
  }else{
   const h=long?.69:.368
   for(let j=0;j<2;j++){
    let w=.159+.015*j
    let shape=[[0,-h*(1-.18*j),.18+j*.027],[w,-h*.71,.089+j*.038],[.149,-.038,.106],[0,.034,.174],[-.149,-.046,.117],[-w,-h*.69,.103+j*.027]]
    patch(m,shape,j?cloth:shade(deep,1.14),fabric,.029)
    band(m,[shape[5],shape[0],shape[1]],.009,j?trim:cloth,j?metal:fabric)
   }
  }
 })
}

export function greave(m,a,s){
 const [cloth,deep,trim,light,steel]=a.palette
 const plate=a.plate||a.gear.feet==='wing'
 const fold=([x,y,z],t,j)=>[x,y+.035*cos(t)+s*x*.19,z]
 m.loft([[-.46,.079,.086],[-.393,.083,.086],[-.336,.08,.089],[-.252,.092,.107,0,-.011],[-.17,.109,.129,0,-.023],[-.079,.116,.127,0,-.017],[-.035,.112,.117],[.024,.09,.106]],13,plate?steel:boot,plate?metal:leather)
 if(plate){
  const k=[[0,-.416,.102],[.073,-.346,.065],[.118,-.124,.077],[.112,-.022,.11],[0,.051,.157],[-.106,-.021,.117],[-.113,-.128,.074],[-.071,-.352,.068]]
  patch(m,k,trim,metal,.026)
  patch(m,k.map(([x,y,z])=>[x*.826,.85*y-.018,z+.013]),steel,metal)
  patch(m,[[0,.087,.164],[.116,-.024,.117],[.077,-.114,.14],[0,-.165,.178],[-.077,-.117,.14],[-.116,-.025,.116]],deep,fabric,.031)
  jewel(m,0,-.039,.176,.052,light,1.46,trim)
  if(a.gear.feet==='wing')m.at(chain(T(s*.103,-.24,-.056),Y(s*1.27),Z(-.62*s),S(.222)),()=>plume(m,cream,trim))
 }else{
  ring(m,[[-.172,.108,.135],[-.143,.127,.144],[-.061,.132,.159],[-.034,.132,.157]],belt,leather,{warp:fold})
  ring(m,[[-.064,.137,.161],[-.031,.137,.162]],shade(trim,.86),leather,{warp:fold})
  m.at(Y(s*.71),()=>clasp(m,0,-.102,.139,.064,.043,trim,boot))
 }
 if(a.gear.feet==='boots')for(let j of [0,1]){
  const h=-.226+.071*j
  ring(m,[[h,.123,.146],[h+.041,.132,.153]],'915025',leather,{warp:fold})
  clasp(m,0,h+.055,.16,.07,.043,gold,belt)
 }
 for(let [y,w] of [[-.35,.091],[-.309,.094]])ring(m,[[y,w,w+.007],[y+.023,w+.003,w+.014]],y===-.35?belt:trim,y===-.35?leather:metal)
}
export function shoe(m,a,s){
 const [cloth,deep,trim,light,steel]=a.palette
 const plate=a.plate||a.gear.feet==='wing'
 const opts={power:.687,warp:([x,y,z])=>[x+z*.04*s,y+.086*max(0,z-.17),z]}
 m.loft([[-.124,.106,.183,0,.06],[-.071,.11,.205,0,.071],[-.038,.104,.189,0,.056],[.012,.094,.133,0,.022],[.067,.089,.092]],15,a.gear.feet==='boots'?'89502e':plate?steel:boot,plate?metal:leather,opts)
 m.loft([[-.133,.106,.193,0,.062],[-.121,.111,.202,0,.062],[-.092,.115,.208,0,.066]],15,sole,leather,opts)
 ring(m,[[-.092,.115,.209,0,.066],[-.081,.113,.212,0,.068]],plate?trim:'b46d3b',plate?metal:leather,opts)
 if(plate)for(let i=0;i<3;i++){
  const z=.106+i*.044,h=.036-i*.026
  band(m,[[-.101,h-.069,z],[-.063,h,z+.02],[.01,h+.012,z+.031],[.084,h-.004,z+.016],[.104,h-.072,z]],.016,i===0?trim:shade(steel,1.09),metal)
 }
}
