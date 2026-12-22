import {T,X,Y,Z,S,chain,TAU,PI} from '../../render/math.mjs'
import {shade,lock,band,stud,ring,patch,stoneCut,stone,ink,fabric,metal,leather,cream,gold,surface} from './sculpt.mjs'
import {jewel,crest,plume} from './insignia.mjs'
import {head} from '../head.mjs'

const sides=[-1,1]
const {sin,cos,abs}=Math
export const unveiled={
 tiara:{skin:'84acc5',hair:'e2f4ff',iris:'52e6ea',cut:'silk',elf:true,paint:'violet',brow:-.199},
 sail:{skin:'aa5e37',hair:'412534',iris:'92745d',cut:'windswept',beard:'trim',scar:true,smile:.58},
 plumes:{skin:'b26b4e',hair:'7b2822',iris:'f1be46',cut:'short',beard:'forge',scar:true,age:.56,brow:-.23},
 reeds:{skin:'97a776',hair:'552c29',iris:'fff272',cut:'braid',elf:true,paint:'sun',fine:true,brow:-.226}
}

function circlet(m,a){
 const {helm:k,palette:[cloth,deep,trim,light,steel,accent]}=a
 const royal=k==='tiara'
 const r=royal?.244:.216
 ring(m,[[.339,r,r*.984],[.382,r*1.04,r*1.04],[.411,r,r*1.01]],trim)
 for(let i=0;i<12;i++)m.at(Y(i*TAU/12),()=>{
  let t=i%3===0
  let h=(i%2?.089:.184)+(t?.091:.016)
  let d=r+.017
  const p=[[-.071,.379,d],[0,.397+h,d+.04],[.071,.379,d],[0,.342,d+.024]]
  patch(m,p,i%2?steel:trim,metal,.024)
  if(i%2===0)jewel(m,0,.427,d+.031,.039,light,1.688,cream)
  else stud(m,0,.381,d+.011,.019,cream)
 })
 if(royal)for(const s of sides){
  // Scalloped fan of shell and coral behind each ear.
  for(let j=0;j<5;j++){
   const k=j/4
   lock(m,[[s*.113,.212,.077,.011],[s*.213,.221,-.066,.068],[s*(.24+k*.082),.258+k*.188,-.161,.056],[s*(.46-.172*k),.28+.383*k,-.243,.004]],j%2?trim:steel,[s*.3,0,1],metal)
  }
  for(let j=0;j<8;j++){
   const x=.176+.037*sin(j*PI/6),y=.307+.231*j/7,z=.133-.082*j/7
   stud(m,s*x,y,z,.021,cream)
  }
  band(m,[[s*.221,.253,.061],[s*.235,.133,.067],[s*.238,.059,.071]],.007,gold)
  jewel(m,s*.238,.033,.077,.024,light,1.97)
 }
 jewel(m,0,.329,.279,.057,light,1.476,cream)
}
function tricorn(m,a){
 const {helm:k,palette:[cloth,deep,trim,light,steel,accent]}=a
 const captain=k==='plumes'
 m.loft([[.29,.214,.223],[.328,.232,.26],[.381,.207,.227],[.499,.163,.164],[.54,.064,.075]],19,deep,leather)
 m.loft([[.309,.212,.248],[.357,.23,.26]],18,accent,fabric,{warp:([x,y,z])=>[x,y-.074*x,z]})
 if(captain){
  const rim=(angle,f)=>{
   let lift=.5+.5*cos(angle*3-PI),r=.211+(.133+.054*cos(angle*3))*f
   return [sin(angle)*r,.342+.171*lift*f-.071*cos(3*angle)*f,cos(angle)*r]
  }
  surface(m,42,5,(u,v)=>rim(TAU*u,v),(u,v)=>shade(cloth,1.01-.27*cos(u*TAU*3)),fabric,{closed:true})
  band(m,Array.from({length:43},(_,i)=>rim(i*TAU/42,1)),.021,trim)
  for(let i=0;i<3;i++)m.at(chain(T(-.218,.425,-.174),Y(.45),X(-.661+i*.18),Z(.931-.29*i),S(.282+.097*i)),()=>plume(m,i===2?accent:cream))
  crest(m,a,0,.441,.294,.099,3)
 }else{
  m.loft([[.34,.213,.252],[.392,.223,.261],[.432,.193,.246]],18,accent,fabric,{warp:([x,y,z])=>[x,y+.143*x,z]})
  for(const s of sides)m.loop(s*.208,.149,.061,.038,.007,trim,metal,11,1.3)
  for(let i=0;i<3;i++)lock(m,[[-.202,.364,0,.041],[-.293,.332,-.044,.051],[-.331,.112+i*.06,-.228,.018],[-.25,.04+i*.041,-.279,.002]],accent,[1,0,0],fabric)
 }
 band(m,[[-.211,.288,.029],[-.111,.224,.165],[.113,.261,.146],[.197,.313,.021]],.012,deep,leather)
 patch(m,[[-.132,.229,.173],[-.091,.262,.199],[-.023,.244,.203],[-.026,.206,.209],[-.066,.182,.197],[-.112,.196,.181]],deep,leather,.031)
 stud(m,-.075,.223,.214,.013,trim)
}
function skin(m,a){
 const k=a.helm,[cloth,,trim,light,steel]=a.palette
 head(m,{...a,age:0,smile:0,brow:-.184,...unveiled[k]})
 if(k==='tiara')circlet(m,a)
 else if(k==='sail'||k==='plumes')tricorn(m,a)
 else{
  // Rushes, horn comb and a lacquered lower face guard.
  for(const s of sides){
   for(let j=0;j<4;j++)m.at(chain(T(.157*s,.336-j*.019,-.041-j*.048),Z(-s*(.302+.201*j)),X(-.373),S(.162+.071*sin(j))),()=>plume(m,j%2?'e6a14e':'7a9a44'))
   patch(m,[[0,.184,.236],[s*.144,.144,.131],[s*.124,.069,.154],[0,-.015,.206]],steel,metal,.023)
   band(m,[[s*.161,.157,.109],[s*.104,.145,.191],[0,.178,.239]],.015,trim)
   m.tube([[s*.061,.038,.206,.023],[s*.113,.096,.226,.018],[s*.117,.177,.221,.002]],cream,metal,6)
  }
  ring(m,[[.292,.219,.236],[.322,.228,.226]],cloth)
  jewel(m,0,.311,.246,.033,light,1.5)
 }
}
function hood(m,a){
 const {helm:k,palette:[cloth,deep,trim,light,steel]}=a
 const blind=k==='blind',crypt=k==='pages'||blind
 const edge=(u,t)=>{
  const w=u*TAU,r=(1-.918*t*t)
  return [sin(w)*(.238-.039*cos(w))*r,.213+.276*cos(w)*r+.16*t,.098+.146*cos(w)-.429*t]
 }
 surface(m,26,8,edge,(u,t)=>shade(cloth,.85+.22*cos(u*TAU*8)),fabric,{closed:true})
 band(m,Array.from({length:28},(_,i)=>edge(i/27,.031)),.014,trim,metal)
 for(const s of sides){
  lock(m,[[s*.201,.312,.063,.049],[s*.195,.156,.123,.039],[s*.145,-.057,.211,.036],[s*.238,-.269,.162,.003]],shade(cloth,1.28),[0,0,1],fabric)
  patch(m,[[s*.012,.187,.178],[s*.111,.164,.172],[s*.131,.094,.133],[s*.039,.013,.168]],crypt?'89b4c8':'c8bcbc',metal)
  if(crypt){
   for(let i=0;i<4;i++)m.at(chain(T(s*.134,.289-i*.026,.062),Z(-s*(.414+i*.266)),S(.292-.026*i)),()=>{
    plume(m,i%2?steel:cream,trim)
    for(let j=1;j<=4;j++)band(m,[[-.104,.198+.117*j,.091],[.134,.209+.117*j,.091]],.018,deep,ink,4)
   })
  }
  if(k==='moth'){
   lock(m,[[s*.117,.283,.063,.029],[s*.161,.492,.069,.023],[s*.267,.609,-.053,.012],[s*.32,.612,-.079,.004]],trim,[0,0,1],metal)
   for(let i=0;i<3;i++)m.at(chain(T(s*.132,.22,.07),Z(-s*(.876+i*.461)),S(.321-i*.037)),()=>plume(m,i===0?light:cloth,light))
  }
  if(k==='shell'||k==='rope'){
   for(let i=0;i<4;i++)lock(m,[[s*.136,.114,.111,.038],[s*(.184+i*.028),.267,.067,.039],[s*(.25+i*.042),.448-i*.051,-.049,.011],[s*(.251+i*.036),.493-i*.044,-.147,.003]],i%2?cream:trim,[0,0,1],metal)
   for(let i=0;i<4;i++)m.loop(s*(.19+.016*sin(i)),.174-.078*i,.126,.041,.009,trim,metal,10,1.42)
  }
  if(k==='veil'||k==='mute'){
   for(let j=0;j<3;j++){
    const x=s*(.023+j*.031)
    band(m,[[x,.152,.19-j*.009],[x,.061,.186-j*.009],[x*.69,-.028,.168-j*.011]],.009,trim)
   }
  }
 }
 if(blind){
  for(let j=0;j<3;j++)band(m,[[-.197,.201+j*.011,.082],[-.118,.234+j*.013,.191],[0,.235-j*.011,.216],[.132,.217+j*.023,.188],[.187,.231+j*.024,.094]],.025,j===1?trim:cream,fabric,8)
  crest(m,a,0,.23,.247,.067,1)
 }
 if(k==='lantern'){
  for(let i=-2;i<=2;i++)m.tube([[.055*i,.404,.15,.021],[.075*i,.518,.153,.022],[.067*i,.642-.039*abs(i),.162,.009]],trim,metal,7)
  m.loop(0,.554,.136,.152,.017,trim,metal,16)
  stoneCut(m,0,.544,.159,.059,light,1.77)
 }
 if(k==='mute'){
  m.loop(0,.301,-.137,.377,.027,trim,metal,25)
  for(let j=-4;j<=4;j++)m.at(chain(T(0,.301,-.117),Z(.311*j)),()=>jewel(m,0,.38,0,.036,light,1.97,trim))
 }
}


function sallet(m,a){
 const {helm:k,palette:[cloth,deep,trim,light,steel,accent]}=a
 m.loft([[.286,.197,.193],[.368,.19,.181],[.426,.121,.149],[.487,.051,.056]],16,steel,metal)
 for(const s of sides){
  const guard=[[.124,.202,.169],[.201,.284,.064],[.217,.143,.031],[.158,.006,.094],[.024,.029,.217],[.016,.138,.222]]
  patch(m,guard.map(([x,y,z])=>[x*s,y,z]),steel,metal,.027)
  band(m,[[.199*s,.252,.071],[.163*s,.156,.141],[.097*s,.124,.188],[.028*s,.148,.221]],.016,trim)
  for(let i=0;i<3;i++){
   const x=s*(.033+i*.036)
   band(m,[[x,.121-i*.004,.231-i*.019],[x,.064,.224-i*.019],[x*.74,.019,.213-i*.016,.42]],.009,k==='kiln'?light:deep,k==='kiln'?stone:ink)
  }
  if(k==='shards'||k==='kiln')for(let j=0;j<4;j++){
   const x=.116+j*.028
   m.at(chain(T(x*s,.334-j*.036,-.018),Z(-s*(.449+j*.229)),X(-.137)),()=>{
    const h=(k==='kiln'?.331:.264)-.042*j
    m.loft([[-.073,.099],[.014,.078],[h*.76,.052],[h,.002]],6,j%2?steel:light,j%2?metal:stone,{smooth:false})
   })
  }
  if(k==='pearls'){
   for(let j=0;j<4;j++)m.at(chain(T(.157*s,.211+j*.019,-.023),Z(-s*(1.269-j*.281)),X(-.52),S(.161+j*.046)),()=>plume(m,j%2?steel:cream,trim))
   for(let j=0;j<7;j++)stud(m,s*.177,.138+.028*j,.112-.062*cos(j*.677),.019,cream)
  }
  if(k==='coal'||k==='crown'){
   const h=k==='crown'?.64:.52
   lock(m,[[s*.122,.27,.013,.081],[s*.213,.291,-.042,.084],[s*.338,.413,-.118,.046],[s*.342,h,-.108,.003]],trim,[0,0,1],metal)
   m.at(chain(T(.203*s,.288,.027),Y(.692*s)),()=>crest(m,a,0,0,.026,.097,0))
  }
 }
 if(k==='coal'){
  for(let j=0;j<4;j++)lock(m,[[0,.331,.101-j*.052,.049],[0,.49,.055-j*.067,.057],[0,.562,-.161-j*.059,.042],[0,.527-j*.026,-.289-j*.042,.003]],j%2?accent:shade(cloth,1.289),[0,0,1],fabric)
 }
 if(k==='crown')circlet(m,a)
 if(k==='kiln')for(let j=-1;j<2;j++)m.at(chain(T(j*.084,.379,.012),Z(-j*.228),X(-.41)),()=>{
  m.loft([[.019,.067],[.119,.061],[.163,.086],[.197,.084]],9,steel,metal)
  ring(m,[[.127,.074],[.152,.092]],trim)
  m.loft([[.181,.077],[.223,.049],[.291,.003]],9,light,-2)
 })
}
export function mask(m,a){
 if(unveiled[a.helm]){skin(m,a);return}
 const {helm:k,palette:[cloth,deep,trim,light,steel]}=a
 const mage=a.robes
 m.loft([[.021,.096,.131],[.124,.172,.189],[.278,.181,.18],[.379,.136,.143],[.429,.067,.079]],16,'160f29',ink)
 for(let s of sides){
  const slit=[[s*.024,.209,.191,.011],[s*.083,.225,.183,.026],[s*.12,.237,.157,.021],[s*.155,.26,.131,.004]]
  m.tube(slit,light,-2,8)
  m.tube([[.073*s,.211,.204,.004],[s*.08,.226,.208,.009],[s*.086,.247,.199,.002]],cream,-2,5)
  patch(m,[[s*.011,.227,.212],[s*.111,.281,.189],[s*.198,.323,.082],[s*.146,.421,.053],[s*.037,.394,.174]],mage?cloth:steel)
  band(m,[[s*.009,.222,.212],[s*.099,.271,.196],[s*.194,.329,.082]],.016,trim)
 }
 if(mage)hood(m,a)
 else sallet(m,a)
 jewel(m,0,.317,.234,.053,light,1.72,trim)
}
