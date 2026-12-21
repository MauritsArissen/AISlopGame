import {T,X,Y,Z,S,chain,TAU,PI} from '../../render/math.mjs'
import {mix,smooth} from '../../../../shared/world.mjs'
import {hue,shade,lock,band,stud,ring,patch,stoneCut,stone,skin,ink,fabric,metal,leather,cream,gold,boot,belt,sole,surface} from './sculpt.mjs'
import {jewel,clasp,pocket,crest,plume} from './insignia.mjs'
const {abs,cos,sin,max,min}=Math

import {neckline} from './travel.mjs'
function collar(m,a){
 const [cloth,deep,trim,light,steel,accent]=a.palette
 const scarf=a.c===3&&!a.civil||a.job==='ferry'||a.job==='keeper'
 if(scarf||a.hood||a.robes){
  const color=scarf?accent:a.robes?deep:cloth
  for(let i=0;i<3;i++){
   const h=.448+i*.042,r=.254-i*.026
   ring(m,[[h,r*.89,r*.91],[h+.032,r,r*.9],[h+.071,r*.91,r*.71]],i===0?deep:shade(color,.81+.11*i),fabric,
    {sides:23,warp:([x,y,z],t)=>[x,y-.148*z+.121*x*(i%2?-1:1)+.013*sin(t*4),z]})
  }
  if(a.hood||a.robes)ring(m,[[.489,.192,.172],[.566,.179,.168],[.655,.208,.184]],deep,fabric,{warp:([x,y,z],t,j)=>[x,y-.114*j*max(0,cos(t)),z]})
 }else{
  m.loft([[.425,.219,.146],[.456,.197,.152],[.518,.149,.124],[.558,.133,.119]],16,deep,fabric)
  ring(m,[[.51,.163,.133],[.535,.15,.13],[.543,.146,.126]],trim,metal)
 }
}

function chestplate(m,a){
 const [cloth,deep,trim,light,steel,accent]=a.palette
 const hostile=a.foe
 const panels=[
  [-.204,.31,.16],[-.131,.222,.21],[0,.186,.244],[.13,.221,.214],[.208,.312,.162],
  [.262,.446,.113],[.201,.496,.132],[.113,.443,.187],[0,.398,.224],[-.112,.442,.186],
  [-.205,.496,.132],[-.262,.447,.113]
 ]
 // Tapered ridged breastplate with a separate border and abdominal lames.
 for(let i=0;i<3;i++){
  const y=.035+i*.067,w=.207+i*.019,d=.146+i*.009
  const warp=([x,y,z],t,j)=>[x,y-.03*max(0,cos(t))**3+.014*sin(t)**2,z+.02*max(0,cos(t))**4]
  ring(m,[[y,w+.007,d],[y+.021,w+.018,d+.014],[y+.084,w+.005,d-.003]],shade(steel,.79+i*.081),metal,{warp})
  ring(m,[[y+.007,w+.014,d+.013],[y+.02,w+.022,d+.018]],i===2?trim:shade(steel,1.26),metal,{warp})
 }
 m.loft([[.204,.216,.162],[.273,.266,.185],[.367,.306,.199],[.429,.297,.178],[.476,.217,.151]],18,steel,metal,{power:.84})
 patch(m,panels,trim,metal,.031)
 patch(m,panels.map(([x,y,z])=>[x*.924,.353+.857*(y-.353),z+.009]),steel,metal,.02)
 for(let s of [-1,1]){
  const mid=hostile?'4b2d42':cloth
  patch(m,[[s*.006,.211,.259],[s*.128,.246,.222],[s*.198,.351,.173],[s*.176,.432,.158],[s*.102,.416,.202],[s*.002,.386,.239]],mid,fabric,.017)
  for(let j=0;j<2;j++){
   const h=.278+j*.049
   patch(m,[[s*.036,h,.253],[s*.137,h+.04,.223],[s*.19,h+.096,.188],[s*.099,h+.069,.239],[s*.033,h+.029,.259]],j===1?cream:trim,metal,.018)
  }
  band(m,[[s*.238,.458,.152],[s*.183,.489,.137],[s*.132,.512,0],[s*.193,.45,-.163],[s*.156,.21,-.162]],.029,boot,leather)
  stud(m,s*.224,.454,.17,.016)
 }
 crest(m,a,0,.323,.269,.106)
}

function layers(m,a){
 const [cloth,deep,trim,light,steel,accent]=a.palette
 if(a.job==='smith'||a.job==='vendor'||a.job==='miller'){
  const apron=a.job==='smith'
  const color=apron?'865332':accent
  for(let s of [-1,1])band(m,[[s*.13,.331,.181],[s*.147,.479,.144],[s*.157,.503,0],[s*.156,.433,-.152],[0,.231,-.184],[-s*.176,.069,-.119]],.026,apron?boot:cream,apron?leather:fabric)
  patch(m,[[-.161,.391,.196],[.161,.391,.196],[.177,.209,.179],[.215,.06,.148],[0,-.061,.177],[-.209,.067,.148],[-.185,.21,.177]],color,apron?leather:fabric,.014)
  band(m,[[-.158,.366,.201],[0,.352,.222],[.158,.366,.201]],.0088,apron?'b57d46':cloth,fabric)
  for(let s of [-1,1])stud(m,s*.134,.378,.202,.012)
  if(apron)pocketAt(m,.057,.236,.205,.135,.111,'603723')
  else crest(m,a,0,.27,.214,.069,2)
  return
 }
 const robe=a.robes
 const cross=a.c===3&&!a.job||a.job==='ferry'
 for(let s of [-1,1]){
  const flap=[[s*.206,.441,.139],[s*.14,.498,.115],[s*.091,.401,.194],[s*.033,.272,.21],[-s*.054,.147,.175],[-s*.127,.049,.156]]
  if(robe){
   const flap2=flap.map(([x,y,z])=>[x*s<0?x*.51:x*1.17,y,z])
   const fold=[[s*.243,.12,.099],[s*.148,.115,.159],[s*.166,.268,.181],[s*.238,.388,.133]]
   patch(m,fold,shade(cloth,1.19),fabric)
   lock(m,flap.map(([x,y,z],i)=>[x,y,z,.035+.04*sin(i*.61),.012]),deep,[0,0,1],fabric)
   band(m,flap2,.011,trim)
  }else if(!cross){
   band(m,[[s*.14,.029,.116],[s*.148,.174,.129],[s*.174,.344,.154],[s*.227,.439,.123]],.028,belt,leather)
   for(let i=0;i<4;i++){
    let y=.406-i*.039
    m.at(chain(T(s*(.139+.021*i),y,.202-.009*i),Z(-s*(.99+.13*i)),S(.182)),()=>plume(m,i%2?accent:'56a36b',trim,true))
   }
  }
  if(a.c===2||cross)band(m,[[s*.2,.041,.088],[s*.098,.195,.161],[0,.278,.201],[s*-.123,.397,.183],[s*-.201,.483,.097]],.011,shade(cream,.83),fabric)
 }
 if(cross){
  // Oilcloth baldric, buckle and small arrow-colored stitches.
  const path=[[-.181,.011,.11,.053],[-.107,.169,.164,.053],[.035,.304,.204,.059],[.157,.421,.172,.062],[.22,.487,.069,.061],[.196,.478,-.093,.052],[.133,.396,-.173,.063],[-.17,.032,-.137,.057]]
  lock(m,path.map(([x,y,z,w])=>[x,y,z,w,.017]),belt,[0,0,1],leather)
  m.at(chain(T(.091,.357,.213),Z(-.811)),()=>clasp(m,0,0,0,.128,.09,trim,belt))
  for(let i=0;i<3;i++)stud(m,-.09+i*.03,.188+i*.031,.184+i*.011,.009)
 }else crest(m,a,0,robe?.287:.37,robe?.228:.223,robe?.099:.086)
}
const pocketAt=(m,x,y,z,w,h,c)=>m.at(T(x,y,z),()=>pocket(m,w,h,c))

function tunic(m,a){
 const blue=a.gear.shirt==='tide'
 const [cloth,deep,trim]=a.palette
 const accent=blue?'ffcb64':'deae7a'
 const piping=blue?'abdef2':'ffebcd'
 patch(m,[[-.094,.496,.16],[0,.282,.198],[.094,.496,.16],[0,.481,.17]],deep,fabric,.009)
 for(const s of [-1,1]){
  const fold=[[s*.058,.467,.168],[s*.14,.517,.139],[s*.235,.457,.104],[s*.064,.336,.199]]
  patch(m,fold,blue?deep:piping,fabric,.019)
  band(m,[fold[1],fold[2],fold[3]],.007,accent,fabric)
  band(m,[[s*.113,.442,.17],[s*.044,.351,.205],[s*.014,.272,.201]],.0083,piping,fabric)
  for(let i=0;i<3;i++){
   const y=.384-i*.038
   band(m,[[s*.045,y,.21],[-s*.043,y-.029,.212]],.006,blue?accent:'86512a',leather)
   stud(m,s*.044,y,.209,.009)
  }
  for(let i=0;i<2;i++){
   const x=.118+i*.039
   lock(m,[[s*x,.24,.13,.01,.006],[s*x*.95,.137,.134,.016,.009],[s*x*.68,.079,.151,.011,.007]],shade(cloth,.91-i*.13),[0,0,1],fabric)
  }
  if(blue){
   patch(m,[[s*.008,.307,.223],[s*.072,.237,.202],[s*.033,.139,.191],[-s*.013,.195,.19]],accent,fabric,.008)
  }
 }
 if(blue)jewel(m,0,.289,.223,.026,'1ba9c9',1.33,trim)
 ring(m,[[.492,.143,.127],[.532,.136,.127],[.554,.144,.123]],blue?deep:cloth,fabric,
  {warp:([x,y,z],t,i)=>[x,y-.048*i*max(0,cos(t)),z]})
}
export function torso(m,a){
 const [cloth,deep,trim,light,steel,accent]=a.palette
 const waisted=a.fine&&!a.plate,stocky=a.job==='miller'||a.job==='smith'
 const r=waisted?.174:stocky?.255:.204
 const broad=a.plate?.31:.28
 m.loft([[-.034,r+.036,.157],[.053,r+.017,.146],[.108,r,.14],[.195,r+.014,.153],[.269,r+.039,.166],[.331,broad*.94,.185],
  [.394,broad,.178],[.451,broad*.971,.151],[.492,.211,.144],[.53,.126,.112]],18,a.plate?deep:cloth,fabric,{
   power:.87,shade:(c,j,i)=>shade(c,.74+sin(.221*j)*.24+.054*cos(i*4.186))})
 m.loft([[.471,.118,.089],[.54,.113,.11],[.612,.111,.105],[.691,.12,.113]],14,a.foe?deep:shade(a.skin,.82),a.foe?ink:skin)
 if(!a.civil&&!a.foe&&!a.gear.chest){
  if(!a.gear.shirt||a.gear.shirt==='homespun')neckline(m,a)
  else tunic(m,a)
  return
 }
 if(a.plate)chestplate(m,a)
 else layers(m,a)
 collar(m,a)
}
export function backpack(m,a){
 const [cloth,deep,trim,light,steel,accent]=a.palette
 if(a.gear.bag){
  m.at(chain(T(0,.224,-.528),Y(PI)),()=>{
   pocket(m,.448,.472,a.gear.bag==='pack'?'433852':'965528')
   m.tube([[-.24,.182,0,.065],[-.203,.182,0,.076],[.195,.182,0,.076],[.233,.182,0,.062]],accent,fabric,12)
   for(let s of [-1,1]){
    band(m,[[s*.114,.231,-.061],[s*.114,.259,0],[s*.114,.218,.069],[s*.114,.142,.112],[s*.114,-.143,.107]],.017,boot,leather)
    stud(m,s*.117,.106,.133,.015)
   }
  })
 }
}

export function waist(m,a){
 const [cloth,deep,trim,light,steel,accent]=a.palette
 const w=a.fine?.221:a.job==='smith'||a.job==='miller'?.29:.247
 m.loft([[-.19,w*.95,.146],[-.098,w+.011,.163],[.041,w,.158],[.151,w*.82,.14]],16,deep,fabric)
 const lean=([x,y,z])=>[x,y-.113*x,z]
 ring(m,[[-.073,w+.012,.174],[-.017,w+.012,.173],[.057,w,.166],[.084,w*.93,.168]],belt,leather,{warp:lean})
 for(let y of [-.072,.061])ring(m,[[y,w+.02,.18],[y+.016,w+.019,.179]],y>0?trim:'a35a2e',y>0?metal:leather,{warp:lean})
 m.at(chain(T(0,0,.189),Z(-.07)),()=>{
  if(a.plate){
   patch(m,[[0,-.107],[-.105,-.039],[-.1,.074],[0,.093],[.1,.074],[.102,-.039]],trim)
   patch(m,[[0,-.08,.007],[-.078,-.027,.007],[-.075,.061,.007],[0,.075,.007],[.079,.054,.007],[.077,-.027,.007]],deep,fabric)
   jewel(m,0,0,.012,.042,light,1.19,trim)
  }else clasp(m,0,0,0,.15,.118,trim,boot)
 })
 for(let s of [-1,1]){
  const pouch=s===-1||a.civil||a.c===3
  m.at(chain(T(s*(w+.012),-.09,.079),Y(s*1.096),Z(s*.117)),()=>{
   if(pouch)pocket(m,.178,.182,'8d4b28',trim)
   else{
    m.loft([[-.126,.018],[-.107,.061],[-.027,.067],[.023,.033],[.078,.028]],9,light,stone)
    ring(m,[[-.076,.071],[-.049,.073]],boot,leather)
    m.loft([[.067,.037],[.09,.035]],9,trim,metal)
   }
  })
 }
}

// A panel is cut on the bias. The lower edge trails back as the legs move.
// Side panels follow the thigh bones so the robe can part during a long stride.
export function skirt(m,a){
 if(a.gear.shirt&&!a.gear.chest)return
 const [cloth,deep,trim,light,steel,accent]=a.palette
 const length=a.robes?.794:a.job==='vendor'?.655:a.c===2?.52:a.job==='smith'?.46:a.c===3?.34:.454
 const apron=['smith','miller','vendor'].includes(a.job)
 const color=apron?a.job==='smith'?'865332':accent:a.plate?cloth:a.c===2?cloth:deep
 const width=apron?.228:a.robes?.162:.109
 const shape=(u,t)=>{
  const k=u*2-1,w=width*(1+.14*t-.17*t*t*t)
  return [k*w,-.042-length*t+(.034+(apron?.024:.071)*abs(k))*t*t,
   .173+.056*sin(t*2.7)+.017*cos(k*8)*t-.043*k*k+.013*t]
 }
 surface(m,14,9,shape,(u,v)=>shade(color,.88+.13*cos(u*16-.31)*v),a.job==='smith'?leather:fabric,{flip:-1})
 for(let u of [.035,.965])band(m,Array.from({length:10},(_,i)=>shape(u,i/9)),.009,trim,a.plate?metal:fabric)
 band(m,Array.from({length:15},(_,i)=>shape(i/14,.966)),.013,trim,a.plate?metal:fabric)
 if(!apron){
  if(a.robes)crest(m,a,0,-length*.49,.258,Math.min(.109,length*.23))
  else jewel(m,0,-length*.49,.256,.039,light,1.77,trim)
  for(let s of [-1,1])band(m,[[.025*s,-length*.59,.247],[.047*s,-length*.714,.245],[0,-length*.851,.239,.2]],.005,trim,metal)
 }
 if(apron&&a.job==='vendor')pocketAt(m,0,-.189,.251,.214,.119,'8a5032')
}

