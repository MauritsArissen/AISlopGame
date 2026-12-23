import {T,X,Y,Z,S,chain,TAU,PI} from '../../render/math.mjs'
import {localGlove,localBoot,localMantle,localLeg} from './finery.mjs'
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
 // A quilted sleeve fills the lip of the pauldron. A raised arm pulls
 // the inner edge into the chest while the outer plates follow the arm.
 if(a.set||a.plate||!a.civil&&!(a.c===3&&s===1)){
  ring(m,[[-.156,.098,.105],[-.127,.128,.131],[-.061,.144,.146],[.031,.137,.139],[.092,.078,.099]],a.palette[1],fabric,
   {warp:([x,y,z],t)=>[x-.014*s,y-.021*Math.abs(cos(t)),z]})
 }
 if(a.set)return localMantle(m,a,s)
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
export function bracer(m,a,s){
 if(a.set)localGlove(m,a,s)
 const [cloth,deep,trim,light,steel,accent]=a.palette
 const plate=a.plate||a.gear.hands==='fists',sleeve=a.robes&&a.job!=='smith'
 const base=a.civil&&['smith','miller','vendor'].includes(a.job)
 const color=a.gear.hands==='grips'?'894321':plate?steel:sleeve?cloth:base?a.skin:belt
 const mat=plate?metal:sleeve?fabric:base?skin:leather
 if(!base&&!sleeve)ring(m,[[-.038,.092,.102],[.002,.093,.099],[.034,.086,.095]],plate?shade(steel,.74):boot,plate?metal:leather)
 if(sleeve&&!a.set){
  const fold=([x,y,z],t,j)=>[x,y+.42*min(0,z),z-.006*(3-j)]
  m.loft([[-.256,.102,.136],[-.186,.099,.128],[-.104,.118,.139],[-.022,.114,.117],[.036,.078,.078]],14,deep,fabric,{warp:fold})
  ring(m,[[-.27,.11,.14],[-.248,.118,.15],[-.226,.114,.143]],trim,metal,{warp:fold})
 }
 if(!base&&!a.set)m.at(Y(s*.77),()=>{
  const outline=[[0,.017,.104],[-.08,-.041,.071],[-.064,-.2,.063],[0,-.262,.079],[.063,-.2,.062],[.08,-.041,.071]]
  patch(m,outline,trim,metal,.034)
  patch(m,outline.map(([x,y,z])=>[x*.81,y*.86-.02,z+.012]),plate?steel:deep,plate?metal:fabric)
  jewel(m,0,-.116,.117,.029,light,1.71,trim)
 })
 ring(m,[[-.271,.06,.067],[-.255,.069,.075],[-.215,.07,.078]],plate?trim:boot,plate?metal:leather)
 if(!base&&!sleeve)ring(m,[[-.078,.092,.103,0,.008],[-.051,.097,.107,0,.008],[-.043,.09,.102,0,.008]],trim,metal)
}

export function hand(m,a,s){
 const [cloth,deep,trim,light,steel]=a.palette
 const plate=a.plate||a.gear.hands==='fists',bare=a.civil&&a.job!=='smith'&&!plate
 if(a.gear.hands&&!a.set)m.at(chain(T(s*.063,-.074,.012),Y(s*1.382)),()=>{
  patch(m,[[-.051,.039,.004],[0,.055,.006],[.058,.031,.003],[.044,-.035,.004],[0,-.051,.005],[-.052,-.026,.004]],plate?steel:boot,plate?metal:leather,.023)
  jewel(m,0,0,.022,.026,a.gear.hands==='grips'?'abe5fa':'ff931a',1.31,gold)
 })
 if(a.set==='cinder')for(let j=0;j<3;j++)m.tube([[.059*s,-.073,-.03+j*.038,.016],[.071*s,-.119,-.03+j*.038,.012],[.056*s,-.161,-.028+j*.038,.001]],cream,metal,6)
 if(plate)m.at(Y(s*1.39),()=>{
  patch(m,[[-.054,-.02,.067],[.052,-.02,.067],[.07,-.101,.061],[0,-.122,.069],[-.063,-.097,.068]],steel,metal)
  stud(m,0,-.063,.078,.012,trim)
 })
}

// A curved plate, thickest at its lower lip. Both ends close on the cloth.
function lame(m,y,tall,h,color,trim){
 const wide=1.21,edge=t=>.026*cos(t*1.3)**2
 const at=(t,out,v)=>{
  const hug=1-(abs(t)/wide)**6,r=out*hug-.004*(1-hug)
  return [(.128+r)*sin(t),v,.008+(.146+r)*cos(t)]
 }
 surface(m,18,5,(u,k)=>{
  const t=(u*2-1)*wide,low=y-edge(t),i=Math.round(k*5)
  return at(t,h+[-.012,.001,.008,.013,.004,-.006][i],[y+tall-.004,y+tall,low+tall*.52,low+.006,low,low+.02][i])
 },(u,k)=>shade(color,1.08-.22*k),metal,{flip:-1})
 band(m,Array.from({length:19},(_,i)=>{const t=(i/9-1)*wide;return at(t,h+.013,y-edge(t)+.004)}),.0065,trim,metal,6)
}
export function thigh(m,a,s){
 if(a.set&&!a.plate)return localLeg(m,a,s)
 const [cloth,deep,trim,light,steel]=a.palette
 const long=a.robes||a.civil&&a.job==='vendor'
 if(a.gear.pants)for(let y of [-.395,-.342])ring(m,[[y,.103,.117,0,.005],[y+.021,.108,.123,0,.007]],a.gear.pants==='breeches'?'be975f':a.set?trim:'83b6cf',fabric)
 ring(m,[[-.301,.115,.137,0,.01],[-.25,.126,.144,0,.009]],boot,leather,{warp:([x,y,z])=>[x,y-.19*x*s,z]})
 m.at(Y(s*1.17),()=>{
  if(a.plate||a.gear.pants==='chausses'){
   // Three lames wrap the thigh, each tucked under the one above it.
   for(let j=0;j<3;j++)lame(m,-.258+j*.075,.1+.004*j,.011+j*.009,shade(steel,.9+.07*j),trim)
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
 if(a.set)localBoot(m,a,s)
 if(a.set==='silken')return
 const [cloth,deep,trim,light,steel]=a.palette
 const plate=a.plate||a.gear.feet==='wing'
 const fold=([x,y,z],t,j)=>[x,y+.035*cos(t)+s*x*.19,z]
 if(plate){
  // Leather lining meets the shin on both sides of the raised knee boss.
  ring(m,[[-.402,.079,.085,0,-.003],[-.306,.086,.096,0,-.014],[-.144,.109,.132,0,-.018],[-.043,.107,.126,0,-.006],[.016,.099,.114]],shade(steel,.62),leather)
  for(const [y,w,d] of [[-.32,.085,.095],[-.13,.113,.136]])ring(m,[[y,w,d,0,-.014],[y+.028,w+.004,d+.004,0,-.015]],boot,leather)
  const k=[[0,-.416,.102],[.073,-.346,.065],[.118,-.124,.077],[.112,-.022,.11],[0,.051,.157],[-.106,-.021,.117],[-.113,-.128,.074],[-.071,-.352,.068]]
  patch(m,k,trim,metal,.026)
  patch(m,k.map(([x,y,z])=>[x*.826,.85*y-.018,z+.013]),steel,metal)
  patch(m,[[0,.087,.164],[.116,-.024,.117],[.077,-.114,.14],[0,-.165,.178],[-.077,-.117,.14],[-.116,-.025,.116]],deep,fabric,.031)
  jewel(m,0,-.039,.176,.052,light,1.46,trim)
  if(a.gear.feet==='wing')m.at(chain(T(s*.103,-.24,-.056),Y(s*1.27),Z(-.62*s),S(.222)),()=>plume(m,cream,trim))
 }else{
  ring(m,[[-.172,.106,.13,0,-.018],[-.143,.113,.135,0,-.016],[-.061,.112,.134,0,-.009],[-.034,.111,.129,0,-.007]],belt,leather,{warp:fold})
  ring(m,[[-.064,.116,.138,0,-.009],[-.031,.116,.134,0,-.007]],shade(trim,.86),leather,{warp:fold})
  m.at(Y(s*.71),()=>clasp(m,0,-.102,.127,.064,.043,trim,boot))
 }
 if(a.gear.feet==='boots')for(let j of [0,1]){
  const h=-.226+.071*j
  ring(m,[[h,.1+.011*j,.124+.01*j,0,-.019],[h+.041,.109+.006*j,.132+.005*j,0,-.017]],'915025',leather,{warp:fold})
  clasp(m,0,h+.034,.125,.07,.043,gold,belt)
 }
 for(let [y,w] of [[-.35,.079],[-.309,.086]])ring(m,[[y,w,w+.007,0,-.007],[y+.023,w+.003,w+.012,0,-.01]],y===-.35?belt:trim,y===-.35?leather:metal)
}
export function shoe(m,a,s){
 const [cloth,deep,trim,light,steel]=a.palette
 const plate=a.plate||a.gear.feet==='wing'
 const opts={power:.687,warp:([x,y,z])=>[x+z*.04*s,y+.086*max(0,z-.17),z]}
 if(plate)for(let i=0;i<3;i++){
  const z=.106+i*.044,h=.036-i*.026
  band(m,[[-.101,h-.069,z],[-.063,h,z+.02],[.01,h+.012,z+.031],[.084,h-.004,z+.016],[.104,h-.072,z]],.016,i===0?trim:shade(steel,1.09),metal)
 }
}
