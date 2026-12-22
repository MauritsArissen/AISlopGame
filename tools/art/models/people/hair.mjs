import {PI,TAU,T,X,chain} from '../../render/math.mjs'
import {mix,smooth} from '../../../../shared/world.mjs'
import {surface,hair,shade,band,metal,gold,ring,profile} from './sculpt.mjs'
import {contour} from './face.mjs'
import {tress,bun,plait,crownBraid} from './tresses.mjs'
export {beard} from './whiskers.mjs'
const {cos,sin,abs,pow,max,min}=Math

function scalp(m,a,tucked){
 const {hair:c,cut,low}=a,shorn=cut==='cropped'||cut==='ridge',grey=cut==='elder'
 const {shape}=contour(a)
 const width=shorn?.009:tucked?.014:.027
 // The hairline drops in front of the ear, slips back above its rim and
 // broadens at the nape. Match the cranium for both short and long cuts.
 surface(m,low?23:48,low?8:15,(u,t)=>{
  const yaw=u*TAU,x=sin(yaw),front=cos(yaw),f=smooth(-.23,.86,front)
  const widow=.014*pow(max(front,0),44)
  const edge=.097+.219*f+.036*abs(x)+.006*sin(5*yaw)-widow
              +.024*pow(abs(x),35)+(grey?.067*f:0)
  const v=sin(t*PI*.498)
  const y=mix(edge,.446,v)
  const [,r,d,z]=profile(shape,y)
  const swish=1+.016*sin(14*yaw+v*5)
  const w=(.38+.62*smooth(0,.15,t))*width*cos(t*PI*.5)
  return [x*(r+w)*swish,y+width*smooth(.28,.92,v),front*(d+w+.006)*swish+z]
 },(u,t)=>shade(c,(shorn?.71:.63)+.254*t+.081*cos(u*TAU*15-5*t)),hair,{closed:true})
 // Give sideburns a separate edge over the side of the upper cheek.
 for(const s of [-1,1]){
  const tip=shorn?.207:a.fine?.111:.152
  tress(m,[[s*.127,.362,.089,.011],[s*.158,.313,.094,.037],[s*.168,.242,.077,.023],[s*.163,tip,.091,.002]],shade(c,.84),[s*.67,0,.73],low)
 }
}

function drape(m,a){
 const {cut,hair:c,low}=a
 const bob=cut==='bob',wave=cut==='cascade',long=wave||cut==='silk',braided=cut==='braid'||cut==='pony'
 const short=['short','elder','coils','bun','curly'].includes(cut)
 const wind=cut==='windswept'||cut==='swept'
 const n=low?8:14
 for(let i=0;i<n;i++){
  const u=i/(n-1),yaw=1.156+u*(TAU-2.312),s=sin(yaw),z=cos(yaw),depth=sin(u*PI)
  const angle=i*4.68
  const bottom=(short?.166:wind?.092:.132)-.047*depth+.029*sin(angle)+.013*sin(i*1.35)
  let path=[[s*.048,.452,z*.064,.032],[s*.142,.393,z*.153-.025,.064],[s*.182,.285,z*.208-.026,.065]]
  const ruffle=.027*sin(3*angle)
  if(long||bob){
   let end=bob?.028-.039*abs(s)+.026*cos(3*u):wave?-.296-.126*depth:-.119-.068*depth
   const spread=wave?.092:.021
   const sway=wave?.063*cos(4.626*u):.009*s
   path.push([s*(.203+spread*.12),.132,z*.215-.049,.067,.039,.14])
   if(!bob)path.push([s*(.189+spread*.21)+sway,.024,z*.218-.066,.07,.046,-.2])
   if(wave)path.push([s*.221-sway,-.125,z*.206-.093,.081,.05,.22])
   path.push([s*(.212+spread*.72)-.013*cos(angle),end+(bob?.06:.094),z*.224-.077,.058,.038,.12],
    [s*(bob?.165:.209+spread)+sway,end+ruffle,z*.212-(bob?.036:.143),.002,.001,-.07])
  }else if(braided){
   path[2]=[s*.182,.236,z*.211-.04,.075]
   path.push([s*.149,.137+.096*depth,z*.155-.119,.039],[s*.186,.061+.148*depth,z*.145-.161,.001])
  }else{
   const width=wind?.053+.044*depth:short?.004:.021
   path.push([s*(.184+width*.28),bottom+.076,z*.21-.043-width*.33,.053,.039],
     [s*(.158+width)+.044*sin(i*1.62),bottom,z*.169-.057-width,.002])
  }
  const tone=shade(c,.86+.13*sin(i*1.72)+.046*s)
  if(long)m.part(19,()=>tress(m,path,tone,[s,0,z],low))
  else tress(m,path,tone,[s,0,z],low)
 }
}

function curtain(m,a){
 const {cut,hair:c,low}=a
 const wave=cut==='cascade',bob=cut==='bob'
 for(let s of [-1,1]){
  const edge=.203+.021*s
  const side=[s*.49,0,.92]
  const x=bob?.054*s:.031
  tress(m,[[x,.425,.061,.034],[s*.096,.433,.138,.059],[s*.162,.35,.148,.055,.036],
   [s*.183,.204,.105,.047,.03],[s*edge,.099,.149,.034,.021],[s*.148,.034,.168,.002]
  ],shade(c,1.126),side,low)
  for(let i=0;i<(wave?3:2);i++){
   const k=i*.023
   const end=(bob?.021:wave?-.184:-.124)+.047*i+.012*s
   const path=[
    [x,.426,.075,.02],[s*(.145+k),.373,.101-k,.061,.035,.28],
    [s*(.19+k),.252,.093,.047],[s*(.17+k),.144,.14,.037],
   ]
   if(!bob)path.push([s*(.203+k),.023,.166-k,.044,.032,-.24])
   if(wave)path.push([s*(.173+k),-.087,.217,.032])
   path.push([s*(wave?.221+k:.129+k),end,.21-.018*i,.002])
   tress(m,path,shade(c,1.067-i*.082),side,low)
  }
 }
 if(bob)tress(m,[[.117,.343,.109,.024],[.072,.384,.168,.048],[.014,.344,.204,.048],
   [-.042,.335,.207,.037],[-.078,.279,.196,.001]],shade(c,1.07),[0,0,1],low)
 else tress(m,[[.038,.417,.108,.028],[.004,.426,.148,.041],[-.078,.378,.181,.036],
   [-.123,.326,.168,.036],[-.094,.271,.194,.001]],shade(c,1.13),[0,0,1],low)
}

// Separate the front into triangular sections. Each one crosses its part
// at a slightly different angle so light moves across the entire fringe.
function swept(m,a){
 const {cut,hair:c,low}=a
 const crown=cut==='crest',short=cut==='short',flare=cut==='swept',fan=cut==='windswept'
 const side=fan?1:-1
 const volume=crown?.052:short?-.019:fan?.031:.008
 if(flare){
  for(const s of [-1,1])for(let i=0;i<4;i++){
   let start=.006*s+.006*sin(i*3),k=.018*i
   const path=[[start,.32+i*.021,.173-i*.021,.011],[s*(.071+k),.351+k*1.35,.194-k,.056],
    [s*(.149+k*.36),.374+k,.114-k,.06],[s*(.186-k*.51),.352+k*.93,.009-k,.054,.034,-.44],
    [s*(.199-k*.61),.297+k*1.72,-.118-k,.049,.03,-.55],[s*(.141+.018*sin(i*2)),.261+k*1.9,-.263+.028*sin(5*i),.001]]
   tress(m,path,shade(c,1.08+i*.031),[s*.267,.63,.77],low)
  }
  tress(m,[[-.043,.317,.194,.015],[-.008,.375,.182,.056],[.012,.439,.105,.07],
    [.031,.481,-.025,.069],[.018,.452,-.155,.053],[-.026,.394,-.258,.002]],shade(c,1.09),[0,0,1],low)
  return
 }
 const part=short?.099:.061
 const n=low?3:5
 for(let i=0;i<n;i++){
  const j=i*4/(n-1),k=j*.024
  const path=[
   [-side*part,.366,-.109-k*.56,.047],
   [-side*(part-j*.039),.438+volume-j*.012,-.015,.074,.047,.05],
   [side*(.018+.042*j),.427+volume-.026*j,.137-k*.84,.081-j*.005,.052,-.15],
   [side*(.087+j*.028),.361+volume*.62-.021*j,.183-k,.063-j*.004,.032,-.28],
   [side*(.126+j*.021),.303-.015*j+(fan?.046:0),.168-k,.031-j*.003,.017,-.12],
   [side*((short?.169:fan?.218:.14)+.018*j),.269-.017*j+.024*sin(2.42*j),.138-.033*j,.001]
  ]
  tress(m,path,shade(c,1.097+.066*cos(i*4)-.041*j),[0,.62,.65],low)
 }
 for(let i=0;i<3;i++){
  const y=.381+volume*.7-.024*i
  tress(m,[[-side*part,.428+volume,-.061,.026],[-side*.122,.4+volume*.7-.017*i,.053-i*.055,.057],
    [-side*(.164+i*.017),y-.021,.111-i*.062,.048],[-side*(.179+.02*i),.262-.008*i,.08-.102*i,.001]
  ],shade(c,1.01-i*.09),[-side*.56,.36,.71],low)
 }
 if(crown||fan||cut==='pony'){
  const swing=fan?.065:0
  tress(m,[[-side*.061,.413+volume,.067,.028],[-side*.059,.402+volume,.149,.046],
   [-side*.033,.36,.202,.036],[-side*(.041-swing*.39),.311,.216,.019],
   [-side*(.015-swing),.272,.225,.001]],shade(c,1.237),[0,0,1],low)
 }
}

function curls(m,a){
 const {cut,hair:c,low}=a
 const coils=cut==='coils'
 // Nest the whorls on a common rounded cap, then grow them taller
 // towards the back and break the rhythm against the forehead.
 surface(m,low?21:44,low?8:16,(u,t)=>{
  const yaw=TAU*u,z=cos(yaw),theta=mix(-.29+.202*z,PI*.499,t)
  const r=cos(theta)*(.215+.016*sin(7*yaw-3*t)+.012*sin(13*yaw+6*t))
  return [r*sin(yaw),.354+.162*sin(theta)+.015*sin(yaw*4)*cos(theta),r*z-.029]
 },(u,t)=>shade(c,.82+.12*sin(7*u*TAU-3*t)+.091*sin(13*u*TAU+6*t)),hair,{closed:true})
 const n=low?7:13
 for(let i=0;i<n;i++){
  const yaw=i*TAU/n,s=sin(yaw),z=cos(yaw)
  const r=(coils?.063:.081)+.016*cos(i*11)
  bun(m,s*.153,.315+.054*z+.019*sin(i*2.38),z*.147-.016,r,shade(c,.93+.099*sin(i*3.1)),true)
 }
 if(coils){
  bun(m,0,.443,-.101,.139,c,low)
  if(a.job==='herbalist'){
   m.loft([[.316,.206,.219],[.377,.215,.23],[.409,.198,.22]],19,'687866',-11,{warp:([x,y,z],a,j)=>[x,y-.14*x,z]})
   band(m,[[-.146,.369,.166],[.02,.342,.221],[.157,.316,.149]],.011,'b89b43',metal)
  }
  for(const s of [-1,1]){
   const cc=a.fine?shade(c,1.16):c
   tress(m,[[s*.127,.351,.119,.03],[s*.191,.265,.133,.05],[s*.188,.19,.146,.044],[s*.184,.147,.171,.037]],cc,[s*.37,0,1],low)
   plait(m,a,[s*.184,.184,.146],cc,a.job==='herbalist'?4:6,.863,s)
  }
 }else if(cut==='bun'){
  bun(m,.034,.468,-.152,.142,c,low)
  m.at(chain(T(.034,.401,-.131),X(-.6)),()=>ring(m,[[-.044,.133,.132],[.013,.15,.142],[.029,.146,.139]],'39777a',-11))
  for(let s of [-1,1])tress(m,[[s*.168,.318,.113,.034],[s*.193,.242,.115,.028],[s*.173,.194,.146,.021],[s*.195,.143,.151,.012],[s*.161,.123,.151,.002]],c,[0,0,1],low)
 }else{
  for(const s of [-1,1])bun(m,s*.091,.448,.057,.091,shade(c,1.03),low)
  tress(m,[[-.098,.431,.113,.009],[-.031,.422,.198,.042],[-.009,.35,.2,.04],
   [.019,.307,.199,.024],[-.016,.287,.2,.011],[-.028,.304,.203,.001]],shade(c,1.15),[0,0,1],low)
 }
}

function fringe(m,a){
 const {cut,hair:c,low}=a
 if(cut==='ridge'||cut==='elder')return
 for(let s of [-1,1]){
  const long=['silk','cascade','bob'].includes(cut)
  const tip=long?.029:.128
  tress(m,[[s*.113,.365,.111,.032],[s*.158,.298,.117,.037],
    [s*.171,.209,.102,.027],[s*.157,tip,.128,.001]],shade(c,.91),[s*.52,0,.81],low)
 }
 if(cut==='coils'||cut==='bun'||cut==='curly'){
  for(let i=-2;i<=2;i++)bun(m,i*.059,.332+.018*cos(i*2),.178-.013*i*i,.038,shade(c,1+i*.047),true)
 }else if(cut!=='short'){
  tress(m,[[.076,.374,.119,.022],[.044,.353,.176,.039],[-.008,.324,.198,.03],
   [-.074,.304,.184,.023],[-.11,.268,.169,.001]],shade(c,1.04),[0,0,1],low)
 }
}

// Each silhouette grows out of the fitted scalp. Keep top knots on the
// skull and weight the free ends of the longer braids to the hair joint.
function highroadStyle(m,a){
 const {cut,hair:c,low}=a
 if(cut==='buns'||cut==='trails'){
  swept(m,{...a,cut:'pony'})
  for(const s of [-1,1]){
   const twin=cut==='buns',x=s*(twin?.166:.149),y=twin?.432:.298,z=twin?-.051:-.132
   bun(m,x,y,z,twin?.123:.081,shade(c,.91),low)
   if(twin){
    for(let i=0;i<3;i++){
     const d=i*.019
     tress(m,[[s*.113,.433,z+d,.019],[s*.202,.503,z+d,.029],[s*.263,.441,z+d,.024],[s*.213,.361,z+d,.002]],shade(c,1+i*.086),[s,0,.4],low)
    }
   }else m.part(19,()=>plait(m,a,[x,y,z-.053],c,6,.94,s,true))
  }
 }else if(cut==='wreath'){
  curtain(m,{...a,cut:'bob'})
  crownBraid(m,c,low)
  for(let i=-3;i<=3;i++){
   const yaw=i*.424,x=.193*sin(yaw),z=.194*cos(yaw),y=.37+.018*cos(3*yaw)
   for(let j=0;j<5;j++){
    const u=j*TAU/5,h=.028*sin(u),v=.028*cos(u)
    tress(m,[[x,y,z,.005],[x+h,y+v,z+.015,.016],[x+h*1.21,y+v*1.24,z+.019,.001]],i%2?'f5ab82':'f45264',[0,0,1],low)
   }
  }
 }else if(cut==='mane'||cut==='brush'){
  const long=cut==='mane'
  if(long)curtain(m,{...a,cut:'cascade'})
  for(let j=0;j<(long?4:6);j++)for(let i=-4;i<=4;i++){
   const u=i*.31,v=j*.22,r=.148+.057*v
   const x=r*sin(u),z=(.16-.24*v)*cos(u),y=.353+.076*cos(u)+.032*v
   const h=long?.127-.057*abs(i/4):.046
   tress(m,[[x*.71,y-.052,z,.018],[x,y,z,.044],[x*1.12,y+h*.68,z-.041,.049],[x*1.33,y+h,z-(long?.172:.057),.001]],shade(c,.91+.102*sin(i+j*3)),[0,.62,1],low)
  }
 }else if(cut==='siren'){
  swept(m,{...a,cut:'braid'})
  for(let i=0;i<7;i++){
   const path=Array.from({length:13},(_,j)=>{
    const u=j/12,t=u*TAU*1.18-.6,r=.17-.129*u
    return [.054+cos(t)*r,.326+sin(t)*r,-.15-.018*i+.026*u,j===12?.002:.046]
   })
   tress(m,path,shade(c,.92+.035*i),[0,0,-1],low)
  }
 }else if(cut==='crestfall'||cut==='rook'){
  const s=cut==='rook'?1:-1
  for(let i=0;i<8;i++){
   const u=i/7,z=.135-u*.294,y=.418-.061*u*u
   tress(m,[[s*.106,.339,z*.66,.031],[s*.079,y,z,.064],[-s*.038,y+.052,z+.053,.061],
    [-s*.169,y-.026,z+.086,.052],[-s*(.194+.041*u),.254-.122*u,z+.026,.001]],shade(c,1.16-u*.37),[0,.71,1],low)
  }
  if(s>0)for(let j=0;j<3;j++)plait(m,a,[.144,.375-j*.037,-.07],shade(c,.91),3,.62,1,true)
 }else return false
 return true
}

export function haircut(m,a){
 const {cut,hair:c,hood,job,low}=a
 if(cut==='bare')return
 const tucked=a.turban||a.crown||a.set||hood||job==='miller'||job==='ferry'||a.gear.head==='visor'||a.gear.head==='regent'
 scalp(m,a,tucked)
 if(cut==='cropped')return
 if(tucked){
  if(cut==='coils'&&a.civil)curls(m,a)
  else fringe(m,a)
  return
 }
 if(cut==='ridge'){
  for(let i=0;i<8;i++){
   const yaw=.873-i*.319,h=.094+.05*sin(.3+i*.65)
   const z=sin(yaw)*.192,y=.271+cos(yaw)*.185
   tress(m,[[.012,y,z,.014],[.017,y+.036,z+.013,.047],[-.008,y+h,z-.043,.053],
     [-.027,y+h+.038,z-.081,.024],[-.019,y+h+.047,z-.161,.001]],shade(c,1+.11*sin(i*3.1)),[0,.21,1],low)
  }
  return
 }
 drape(m,a)
 if(highroadStyle(m,a))return
 if(cut==='elder'){
  for(let s of [-1,1])for(let i=0;i<3;i++)tress(m,[
   [s*.066,.413,.111,.039],[s*(.154+i*.013),.389-i*.026,.126-i*.039,.049],
   [s*(.177+i*.01),.31-i*.013,.042-i*.062,.043],[s*.209,.248-i*.018,-.095-i*.054,.002]
  ],shade(c,1.01-i*.061),[s*.5,0,.7],low)
  if(job==='keeper')tress(m,[[-.136,.376,.122,.021],[-.087,.397,.178,.044],[.008,.392,.177,.047],[.076,.371,.181,.036],[.132,.318,.158,.001]],c,[0,0,1],low)
 }else if(['curly','bun','coils'].includes(cut))curls(m,a)
 else if(['silk','cascade','bob'].includes(cut))curtain(m,a)
 else swept(m,a)
 if(cut==='braid')crownBraid(m,c,low)
 if(cut==='braid'||cut==='pony')m.part(19,()=>{
  bun(m,0,.32,-.206,.096,shade(c,.71),low)
  if(cut==='braid')plait(m,a,[0,.318,-.232],c,7,1.125,1,true)
  else{
   m.at(chain(T(0,.334,-.238),X(1.11)),()=>ring(m,[[-.036,.084,.093],[.005,.082,.083],[.023,.089,.092]],gold))
   for(let j=-2;j<=2;j++)tress(m,[[0,.326,-.214,.062],[j*.051,.298,-.338,.065],[j*.052,.122,-.356,.077],
    [j*.054,-.074,-.312,.067],[j*.066,-.219+.047*abs(j),-.37,.041],[j*.063,-.304+.054*abs(j),-.461,.001]
   ],shade(c,.968+.121*sin(j*4)),[0,0,-1],low)
  }
 })
}
