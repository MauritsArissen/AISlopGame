import {T,X,Y,Z,S,chain,TAU,PI} from '../../render/math.mjs'
import {shade,lock,band,stud,ring,patch,stoneCut,stone,ink,fabric,metal,leather,cream,gold,boot,belt,sole,surface} from './sculpt.mjs'
import {jewel,clasp,pocket,plume} from './insignia.mjs'
const {cos,sin,abs,max,min}=Math
const dyes=[
 ['995e36','552b22','d29958','ffeca8','c59568','235c99','efd9ac','ba915f','8c4f30','724025'],
 ['548127','254738','a1bf46','c8f594','5c872e','689634','a0c436','335036','7aa338','527726'],
 ['a92635','4d1f37','e7cb8f','f3918b','a1aabe','dc3633','ac2030','872839','9eabc1','8a92a9'],
 ['1a848b','145061','ecae44','18ddc2','f0bb60','da5d2a','eeae44','228f92','bd7627','7e4025'],
 ['412959','261832','af79cb','f6e1ca','5c437d','784b96','9958a2','473454','6d388a','4e2a72'],
 ['3d3240','211b2c','d86a19','ffb334','484151','f05521','493b49','423343','332c3d','3d3445']
]
export function dyed(piece){
 const row=dyes[piece.i],out=row.slice(0,6)
 const column={shirt:6,pants:7,hands:8,feet:9}[piece.slot]
 if(column)out[0]=row[column]
 return out
}
function moon(m,size,tint){
 const arc=(t,r,z)=>[size*(cos(t)*r-.137),size*sin(t)*r,z]
 for(let j=0;j<20;j++){
  const k=t=>.684+4.91*t
  const p=(u,v)=>arc(k(u),1-v*.584*sin(u*PI),v*.012)
  const a=j/20,b=(j+1)/20
  m.face(p(a,0),p(b,0),p(b,1),p(a,1),tint,metal)
 }
}
export function localHead(m,a){
 const [cloth,deep,trim,light,steel,accent]=a.palette
 switch(a.set){
  case 'vale':
   m.at(chain(T(0,.334,-.011),Z(.048)),()=>{
    const color='a23c28'
    m.loft([[-.033,.221,.245],[-.016,.246,.269],[.018,.268,.321,0,.048],[.068,.238,.309,.031,.028],[.113,.161,.211,.075],[.146,.031,.042,.101]],19,color,fabric,{warp:([x,y,z])=>[x,y-.071*z-.652*max(0,z-.266),z]})
    ring(m,[[-.032,.225,.251],[-.018,.242,.261]],'772d22',fabric)
    m.at(chain(T(.157,.013,.224),Z(-.636),X(-.239),S(.309)),()=>plume(m,'fff2d6',cream))
    stud(m,.161,.01,.237,.029,trim)
   })
   break
  case 'briar':
   lock(m,[[0,.451,-.129,.146],[.011,.499,-.294,.134],[.059,.436,-.449,.081],[.087,.208,-.468,.031],[.044,.164,-.49,.004]],cloth,[0,1,0],fabric)
   stud(m,.047,.165,-.49,.025,light)
   break
  case 'rosen':
   m.loft([[.297,.226,.255],[.334,.248,.273],[.431,.226,.241],[.515,.154,.172],[.559,.046,.078]],18,steel,metal)
   ring(m,[[.294,.232,.264],[.303,.251,.277],[.33,.247,.279]],cream,metal)
   for(let s of [-1,1]){
    band(m,[[s*.113,.058,.191],[s*.17,.084,.173],[s*.219,.216,.122],[s*.212,.342,.102]],.021,trim,metal)
    patch(m,[[s*.242,.302,.093],[s*.231,.125,.129],[s*.107,.025,.197],[s*.132,.156,.186],[s*.181,.283,.18]],steel,metal,.034)
    stud(m,s*.221,.242,.15,.043,'e1dbd0')
   }
   for(let i=0;i<6;i++)m.at(T((i-2.5)*.021,0,.016*cos(i)),()=>{
    lock(m,[[0,.507,.088,.043],[0,.611,.036,.087],[0,.672,-.137,.109],[0,.574,-.323,.076],[0,.391,-.39,.039],[0,.318,-.447,.002]],shade(accent,.766+.086*i),[1,0,0],fabric)
   })
   break
  case 'silken':
   m.loft([[.282,.218,.249],[.349,.279,.298],[.471,.257,.253],[.546,.167,.174],[.551,.004]],20,'fff4de',fabric)
   for(let j=0;j<4;j++)m.at(Z((j%2?1:-1)*.172),()=>{
    let y=.33+j*.043,r=.251-j*.004
    ring(m,[[y-.027,r,r+.025],[y+.011,r+.028,r+.046],[y+.077,r,r+.011]],j%2?'f6e8d0':'dac1a6',fabric,{sides:23,warp:([x,y,z])=>[x,y-.396*x*(j%2?1:-1),z]})
   })
   lock(m,[[-.099,.423,-.23,.063],[-.156,.128,-.237,.071],[-.215,-.049,-.201,.079],[-.159,-.19,-.227,.061]],cream,[0,0,-1],fabric)
   jewel(m,0,.387,.316,.079,'16cfc4',1.272,trim)
   break
  case 'night':
   m.loft([[.288,.237,.262],[.302,.443,.414],[.343,.436,.421],[.368,.263,.282],[.383,.231,.273]],22,'61307c',fabric,{warp:([x,y,z],t,j)=>[x,y+.063*sin(t*3)*max(0,abs(x)+abs(z)-.26)*4,z]})
   m.loft([[.339,.246,.271],[.421,.251,.243],[.559,.184,.198],[.718,.105,.116,.067],[.842,.074,.09,.16],[.864,.052,.061,.274],[.772,.036,.048,.329],[.688,.029,.026,.267]],19,'753f96',fabric,{warp:([x,y,z],t,j)=>[x,y+.021*sin(t*5+1.663*j),z]})
   ring(m,[[.362,.247,.272],[.416,.255,.261],[.438,.254,.245]],deep,fabric)
   m.at(chain(T(0,.413,.277),Z(-.263)),()=>moon(m,.071,light))
   stud(m,.265,.686,.012,.029,light)
   break
  case 'cinder':
   ring(m,[[.272,.227,.259],[.307,.246,.279],[.368,.238,.263]],steel,metal,{warp:([x,y,z],t)=>[x,y+.072*sin(t)**2,z]})
   for(let s of [-1,1]){
    m.tube([[.061*s,.319,.228,.057],[.172*s,.384,.168,.061],[.284*s,.459,.021,.042],[.367*s,.576,-.093,.037],[.409*s,.735,-.108,.019],[.367*s,.826,-.079,.001]],steel,metal,9)
    m.tube([[s*.276,.431,.071,.047],[s*.229,.597,.071,.027],[s*.261,.709,.096,.003]],shade(steel,1.3),metal,8)
    m.tube([[s*.286,.468,.011,.036],[s*.456,.481,-.003,.029],[s*.529,.613,.091,.002]],steel,metal,7)
   }
   jewel(m,0,.339,.269,.093,light,1.357,trim)
 }
}
function bladeLeaf(m,x,y,z,color,w=.098){
 const shape=[[x-w,y,z],[x-w*.766,y-.121,z+.041],[x,y-.217,z+.037],[x+w*.78,y-.108,z+.036],[x+w,y,z]]
 patch(m,shape,color,leather,.019)
 band(m,[[x,y,z+.016],[x,y-.069,z+.04],[x,y-.201,z+.04,.193]],.009,shade(color,1.314),leather)
}
export function localMantle(m,a,s){
 const [cloth,deep,trim,light,steel,accent]=a.palette
 const armored=a.plate,green=a.set==='briar'
 if(a.set==='vale')return
 const r=armored?.171:.143,mat=armored?metal:fabric
 m.loft([[-.116,r*.832,r*.907],[-.05,r,r*1.107],[.033,r*.982,r*1.036],[.119,r*.664,r*.814],[.136,r*.147,r*.261]],16,armored?steel:cloth,mat,{warp:([x,y,z])=>[x,y+.178*x*s-.034*cos(6*z),z]})
 ring(m,[[-.102,r*.873,r*.981],[-.068,r*.993,r*1.087]],trim,mat)
 if(green)for(let k=-2;k<=2;k++)m.at(chain(Y(s*(k*.638+1.271)),X(-.219)),()=>bladeLeaf(m,0,.078,.147,k%2?trim:cloth,.079))
 if(a.set==='cinder')for(let j=0;j<3;j++){
  const u=j*.044
  const wing=[[s*.048,.103-u,.071],[s*.118,.166-u,.023],[s*.261,.205-u,-.217],[s*.246,.131-u,-.116],[s*.227,.061-u,-.067],[s*.142,-.043-u,.069]]
  patch(m,wing,j%2?trim:accent,metal,.027)
  band(m,wing.slice(0,3),.014,light,metal)
 }
 if(a.set==='rosen')for(let k=0;k<2;k++){
  const y=-.03-.068*k
  ring(m,[[y-.068,.166,.18],[y-.028,.173,.181],[y+.025,.156,.175]],k?shade(steel,.886):steel,metal,{warp:([x,y,z])=>[x,y-.091*x*s,z]})
 }
}

export function localShirt(m,a){
 const [cloth,deep,trim,light,steel,accent]=a.palette
 if(a.set==='vale'){
  for(let i=0;i<2;i++)ring(m,[[.434+i*.054,.196,.163],[.495+i*.054,.167,.164]],i?accent:'27497d',fabric,{warp:([x,y,z])=>[x,y-.224*z,z]})
  for(const s of [-1,1])lock(m,[[0,.443,.218,.019],[s*.047,.363,.224,.042],[s*.091,.326,.208,.01]],accent,[0,0,1],fabric)
  stud(m,0,.443,.214,.032,accent)
 }else if(a.set==='silken'||a.set==='night'){
  for(const s of [-1,1]){
   const tie=a.set==='night',color=tie?deep:trim
   lock(m,[[s*.113,.506,.139,.043],[s*.046,.42,.216,.041],[s*.013,.354,.222,.036],[s*(tie?.066:-.086),.248,.197,.04],[s*(tie?.03:-.16),.175,.166,.024]],color,[0,0,1],fabric)
  }
  if(a.set==='night')stud(m,0,.392,.237,.038,deep)
 }else if(a.set==='rosen'){
  lock(m,[[0,.482,.191,.057],[0,.351,.23,.041],[0,.191,.191,.042],[0,.035,.169,.043]],cream,[0,0,1],fabric)
 }else if(a.set==='cinder'){
  for(let i=0;i<3;i++)for(let s of [-1,1]){
   const y=.44-i*.09
   band(m,[[s*.061,y,.218],[-s*.064,y-.064,.213]],.011,trim,leather)
  }
 }
}
export function localSleeve(m,a,s){
 const [cloth,deep,trim]=a.palette
 const cut=a.set==='rosen'||a.set==='vale',puff=a.set==='briar'||a.set==='night'
 const r=puff?.136:.111
 const y=cut?-.149:-.227
 if(!cut)m.loft([[y+.018,.081,.099],[y+.044,r,r+.013],[y+.09,r,r+.021],[-.037,.126,.123]],15,cloth,fabric,{warp:([x,y,z],t)=>[x,y+.016*sin(4*t),z+.008]})
 ring(m,[[y-.012,.097,.11,0,.008],[y,.114,.123,0,.009],[y+.023,.114,.124,0,.009],[y+.031,.109,.119,0,.009]],a.set==='vale'?shade(cloth,1.116):trim,fabric)
}
export function localChest(m,a){
 const [cloth,deep,trim,light,steel,accent]=a.palette
 switch(a.set){
  case 'vale':
   for(const s of [-1,1]){
    patch(m,[[s*.234,.41,.13],[s*.099,.469,.165],[s*.013,.291,.206],[s*.006,.061,.17],[s*.172,.083,.113],[s*.186,.278,.154]],s>0?cloth:shade(cloth,.91),leather,.022)
    band(m,[[s*.109,.47,.168],[s*.013,.291,.211],[s*.007,.061,.184]],.009,trim)
   }
   lock(m,[[-.186,.071,.153,.049],[0,.247,.221,.053],[.127,.391,.219,.051],[.203,.466,.103,.057]],deep,[0,0,1],leather)
   m.at(chain(T(.082,.327,.258),Z(.777)),()=>clasp(m,0,0,0,.105,.093,trim,deep))
   break
  case 'briar':
   for(let j=0;j<3;j++)for(let k=-1;k<=1;k++){
    const y=.228+j*.106
    m.at(Y(k*.758),()=>bladeLeaf(m,0,y,.169+.014*j,j===2?trim:j?cloth:shade(cloth,.72),.102))
   }
   break
  case 'rosen':
   patch(m,[[0,.432,.272],[-.124,.38,.263],[-.101,.243,.264],[0,.156,.27],[.101,.243,.264],[.124,.38,.263]],cloth,fabric,.036)
   for(let j=0;j<5;j++)m.at(chain(T(0,.334,.284),Z(j*TAU/5)),()=>{
    patch(m,[[0,-.013,.003],[-.031,.031,.011],[-.008,.074,.022],[.036,.058,.011],[.039,.014,.017]],j%2?light:'ffc1b3',fabric,.018)
   })
   stud(m,0,.334,.317,.022,trim)
   band(m,[[0,.281,.291],[0,.187,.281]],.01,trim,metal)
   break
  case 'silken':
   for(const s of [-1,1]){
    const lapel=[[s*.124,.489,.171],[s*.081,.354,.223],[s*.043,.212,.213],[s*.076,.056,.17]]
    band(m,lapel,.026,trim,fabric)
   }
   ring(m,[[.031,.229,.181],[.084,.247,.191],[.128,.221,.186]],accent,fabric,{warp:([x,y,z])=>[x,y+.21*x,z]})
   break
  case 'night':
   for(let i=0;i<8;i++)m.at(chain(T(0,.383,.248),Z(i*TAU/8)),()=>{
    patch(m,[[-.028,.002,0],[0,i%2?.081:.125,.027],[.026,.004,0]],light,metal,.015)
   })
   jewel(m,0,.383,.277,.054,trim)
   break
  case 'cinder':
   for(const s of [-1,1])for(let j=0;j<3;j++){
    const h=.172+j*.081
    const l=[[0,h,.276],[s*.194,h+.083,.198],[s*.178,h+.107,.185],[0,h+.089,.27]]
    patch(m,l,shade(steel,.84+.143*j),metal,.024)
    band(m,l.slice(0,2),.009,j===1?accent:trim)
   }
   break
 }
}
export function localGlove(m,a,s){
 const [cloth,deep,trim,light,steel]=a.palette
 m.at(Y(s*1.082),()=>{
  if(a.set==='briar'){
   for(let k=0;k<3;k++)m.at(chain(T(0,k*.064-.114,0),S(.896,.643,.827)),()=>bladeLeaf(m,0,.026,.153,k%2?trim:cloth))
  }else if(a.set==='night'){
   band(m,[[-.052,-.142,.074],[.014,-.179,.085],[.054,-.142,.071],[.02,-.082,.098],[-.046,-.053,.09],[-.01,-.11,.098]],.008,trim,fabric)
  }else if(a.set==='silken'){
   ring(m,[[-.242,.068,.075],[-.212,.08,.088],[-.109,.093,.107],[-.059,.108,.127]],trim,metal)
   jewel(m,0,-.137,.108,.05,light,1.211,'ffdb78')
  }else if(a.set==='vale'){
   clasp(m,0,-.117,.1,.098,.076,trim,deep)
  }else if(a.set==='cinder'){
   for(let j=0;j<2;j++){
    const y=-.181+j*.104
    band(m,Array.from({length:9},(_,i)=>{const t=(i/4-1)*1.35;return [(.074+j*.012)*sin(t),y+.03*cos(t),.004+(.083+j*.012)*cos(t)]}),.011,trim,metal)
   }
  }else ring(m,[[-.111,.09,.101],[-.07,.097,.108],[-.04,.1,.112]],cloth,fabric)
 })
}
export function localLeg(m,a,s){
 const [cloth,deep,trim]=a.palette
 if(a.set==='vale'||a.set==='silken'){
  const depth=a.set==='silken'?.172:.152,w=depth*.85
  m.loft([[-.411,.081,.11],[-.352,w,depth],[-.238,w,depth+.019],[-.117,w*.929,depth]],13,cloth,fabric,{warp:([x,y,z],t)=>[x,y+.022*sin(5*t),z+.012]})
  ring(m,[[-.416,.101,.117,0,.004],[-.389,.112,.127,0,.005],[-.354,.112,.13,0,.006]],a.set==='silken'?deep:trim,fabric)
 }else if(a.set==='briar'){
  patch(m,[[-.079,-.279,.142],[-.086,-.36,.133],[0,-.431,.147],[.093,-.378,.123],[.073,-.282,.152]],'a77142',leather,.03)
 }else if(a.set==='night'){
  m.at(Y(s*.689),()=>{
   for(let k=0;k<2;k++){
    patch(m,[[-.141,-.09,.124],[.139,-.04,.131],[.191,-.331,.103],[.154,-.547+k*.166,.138],[-.048,-.338+k*.086,.181]],shade(trim,.875+.161*k),fabric,.021)
   }
  })
 }
}
export function localBoot(m,a,s){
 const [cloth,deep,trim,light,steel]=a.palette
 if(a.set==='cinder')for(let j=0;j<3;j++)m.at(chain(T(s*.108,-.229+j*.026,-.036),Y(s*1.49),Z(-s*(.827-j*.196)),S(.163+.019*j)),()=>plume(m,j===1?light:gold,trim))
 if(a.set==='silken'||a.set==='briar'){
  for(let i=0;i<2;i++)band(m,Array.from({length:24},(_,j)=>{
   const angle=i*PI+j*.678,h=-.354+j*.012,up=max(0,min(1,(h+.36)/.2))
   return [sin(angle)*(.084+.027*up),h,cos(angle)*(.093+.038*up)-.015]
  }),.016,a.set==='silken'?boot:cream,leather)
 }else if(a.set==='night')m.at(chain(T(.074*s,-.144,.138),Y(.45*s)),()=>moon(m,.064,cream))
 else if(a.set==='rosen')band(m,[[-.108,-.166,.094],[0,-.221,.139],[.102,-.166,.084]],.016,gold)
 else if(a.set==='vale')ring(m,[[-.151,.119,.149],[-.084,.139,.152],[-.049,.132,.163]],trim,leather)
}
