// The seven schools keep their teaching pieces in view of the entrance.
// Models face the aisle (+Z), with the bottom of the feet on the floor.
import {dye} from '../../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI} from '../../render/math.mjs'
import {gem} from '../../models/regalia.mjs'
import {sides,rose,slab,oak,walnut,heart,honey,gilt,iron,steel,chalk,linen} from '../joinery.mjs'
const {cos,sin,abs}=Math
const light='ffe8a6',crimson='99283d',navy='1f3856',sky='4f99b6'

export function trestle(m,w,d,h,stain=oak){
 for(const s of sides){
  const u=w*s*.369
  slab(m,u,0,0,.199,.136,d,dye(stain,.71))
  for(const k of sides)m.tube([
   [u,.064,k*d*.313,.082],[u-s*.02,.18,k*d*.269,.093],
   [u-s*.08,h*.525,k*d*.019,.071],[u,h-.131,-k*d*.234,.08]
  ],stain,6,6)
 }
 m.timber(0,h*.411,0,w*.883,.105,.126,stain)
 slab(m,0,h-.172,0,w,.161,d*.99,stain)
 slab(m,0,h-.062,0,w+.03,.062,d+.029,dye(stain,1.3))
}

// A shield beaten over a wooden last, edged up both sides and supported
// at its point. The two practice swords are blunted on the back edge.
function aegis(m){
 trestle(m,1.84,.908,.46,walnut)
 m.timber(0,1.216,-.177,.17,1.763,.184,walnut)
 m.timber(0,1.877,-.12,1.898,.177,.142,oak)
 for(const s of sides)m.at(chain(T(-s*.401,.531,-.081),Z(-s*.568),S(1.27,1.226,1)),()=>{
  m.tube([[0,0,0,.061],[0,.476,0,.053]],iron,15)
  m.tube([[0,.089,0,.069],[0,.149,0,.058]],gilt,12)
  gem(m,0,.022,0,.11,gilt)
  m.tube([[-.336,.423,0,.026],[-.187,.506,0,.048],[0,.509,0,.068],[.232,.52,0,.044],[.332,.482,0,.028]],gilt,12)
  for(const t of sides){
   const b=[t*.103,.522,.005],a=[t*.081,2.382,.004],p=[0,.51,.069],q=[0,2.391,.039]
   m.face(p,b,a,q,s===t?'cccac2':'8594ad',13)
   m.face(q,a,[0,2.691,.004],null,t===s?'ece8d1':'a8abc0',13)
   m.face([0,.516,-.055],b,a,[0,2.668,.004],steel,13)
  }
 })
 const edge=[[.57,0],[.752,.612],[1.023,.829],[1.72,.918],[2.318,.777],[2.455,.341],[2.606,0]]
 for(const s of sides){
  const corner=(i,k)=>[edge[i][1]*s*k,edge[i][0],.198+.172*(1-k*k)-.039*abs(edge[i][0]-1.59)]
  for(let i=1;i<edge.length;i++){
   for(let j=0;j<4;j++){
    const a=corner(i-1,j*.25),b=corner(i-1,(j+1)*.25),c=corner(i,(j+1)*.25),d=corner(i,j*.25)
    m.face(a,b,c,d,i<3?'792237':crimson,13,.31,.32,[s*.21*j,.02,1])
   }
   m.face(corner(i-1,1),corner(i,1),[...corner(i,1).slice(0,2),.061],[...corner(i-1,1).slice(0,2),.061],walnut,6)
   m.face([...corner(i-1,0).slice(0,2),.061],[...corner(i,0).slice(0,2),.061],[...corner(i,1).slice(0,2),.061],[...corner(i-1,1).slice(0,2),.061],heart,6)
  }
  m.tube(edge.map((_,i)=>[...corner(i,1),.061]),gilt,12,8)
  m.tube(edge.map((_,i)=>[...corner(i,.812),.022]),honey,12,6)
  for(let i=2;i<=4;i++)gem(m,...corner(i,.911),.046,light)
  m.tube([[.286*s,.441,.214,.051],[.296*s,.682,.247,.043],[.238*s,.821,.268,.025]],gilt,12)
 }
 m.at(T(0,1.723,.384),()=>{
  for(let i=0;i<12;i++)m.at(Z(TAU*i/12),()=>{
   const r=i===6?.891:i%2?.466:.637
   m.relief([[-.102,.337],[0,r],[.079,.321],[0,.245]],.079,i%2?honey:light,12)
  })
  m.loop(0,0,.041,.273,.046,gilt,12,18)
  gem(m,0,0,.11,.211,'fac44a')
 })
}

function bowstand(m){
 trestle(m,2.25,.875,.44)
 for(const side of sides){
  const x=.963*side
  m.tube([[x,.397,-.272,.119],[x,.618,-.268,.079],[x-side*.053,1.642,-.264,.081],[x,2.083,-.288,.097],[x+.014*side,2.35,-.29,.018]],walnut,6,8)
  m.tube([[x,.676,-.258,.082],[x,1.063,-.243,.061],[x-side*.429,1.663,-.272,.055]],oak,6,7)
 }
 for(const y of [.583,1.713])m.timber(0,y,-.211,1.946,.158,.121,oak)
 for(const side of sides)m.at(chain(T(.594*side,1.503,.026),Z(side*.041)),()=>{
  const length=side===1?1.03:.904,dy=side===1?'ead295':'90472e'
  for(const s of sides){
   const tip=[side*-.162,s*length,.023]
   m.tube([[side*.166,0,0,.045],[side*.213,s*.267,0,.057],[side*.163,s*.48,0,.042],[side*.098,s*.607,0,.041],[side*-.19,s*(length-.179),.03,.026],[side*-.214,s*(length-.08),.024,.021],[...tip,.011]],dy,6,7,1.4)
   m.tube([[side*-.172,0,.021,.009],[...tip,.008]],linen,15,4)
   m.tube([[side*.163,s*.47,0,.051],[side*.129,s*.557,0,.05]],'1b706d',15)
   m.tube([[side*.163,s*.458,0,.055],[side*.167,s*.497,0,.048]],gilt,12)
  }
  m.tube([[side*.182,-.159,0,.063],[side*.171,.159,0,.066]],heart,15,7)
  for(const [y,u] of [[-.911,-.176],[.208,.214]])m.tube([[side*u,y,-.228,.034],[side*u,y,.102,.039],[side*u,y+.083,.126,.019]],iron,13,6)
 })
 // Fan the shafts in a stitched leather quiver. The vanes share a quill.
 m.loft([[.421,.183,.154,0,.141],[.473,.197,.159,0,.151],[1.027,.179,.153,0,.149],[1.31,.223,.171,-.02,.148],[1.36,.231,.186,-.014,.143]],10,'35655c',15)
 for(const y of [.59,1.248])m.loft([[y,.222,.179,0,.144],[y+.044,.229,.186,0,.144]],10,gilt,12)
 for(let i=-3;i<=3;i++)m.at(chain(T(i*.038,1.21,.134+.066*sin(i*8)),Z(-.137*i)),()=>{
  let h=.624+.112*cos(i*4)
  m.tube([[0,0,0,.017],[0,h,0,.013]],honey,6,5)
  for(const s of sides)m.relief([[0,h-.193],[s*.049,h-.162],[s*.046,h-.006],[0,h-.071]],.027,i%2?crimson:linen,15)
 })
}

// A healed tree over the spring. Each folded leaf is drawn on its
// midrib, so the outside contour changes when seen from the door.
function moonwell(m){
 const moss='35694e',leaf='80b057'
 const rim=[[0,.793],[.11,.828],[.174,.642],[.261,.57],[.315,.648],[.416,.696],[.56,.844],[.638,.858],[.678,.816],[.679,.727],[.57,.685],[.337,.38]]
 m.loft(rim,16,'6b9581',4,{u:1.9,smooth:false})
 m.loft([[.563,.695],[.581,.693]],20,'45cbd0',-2)
 for(let j=0;j<12;j++)m.at(Y(j*TAU/12),()=>{
  m.tube([[-.21,.545,.791,.019],[0,.354,.666,.021],[.214,.545,.789,.019]],gilt,12,5)
  if(j%2===0)gem(m,0,.485,.775,.074,'74e4c5',1.31)
 })
 m.tube([[.07,.473,-.26,.381],[.11,.866,-.379,.287],[-.078,1.202,-.364,.216],[-.221,1.451,-.286,.151],[-.166,1.865,-.166,.149],[.037,2.164,-.113,.119],[.051,2.537,-.19,.079],[-.127,2.886,-.206,.034],[-.063,3.012,-.181,.011]],walnut,6,9,1.15)
 for(const s of sides)m.tube([[.128,.977,-.362,.194],[s*.279,.728,-.307,.104],[s*.442,.666,-.052,.074],[s*.368,.514,.211,.028]],oak,6,7)
 function frond(x,y,z,angle,size,k){
  m.at(chain(T(x,y,z),Z(angle),Y(k*.43),S(size)),()=>{
   const p=[0,0,0],q=[0,.639,.082],r=[0,1.1,.401]
   for(const s of sides){
    const l=[s*.263,.469,.056],e=[s*.216,.784,.231]
    m.face(p,l,q,null,s===1?moss:leaf,15)
    m.face(q,l,e,null,dye(k%2?'62994c':leaf,.98+.118*s),15)
    m.face(q,e,r,null,leaf,15)
   }
  })
 }
 for(let i=0;i<8;i++){
  const s=i%2?1:-1
  const y=1.233+i*.191,h=y+.41+(i%3)*.116
  const x=y<2?-.11:0,z=sin(i*1.72)*.32-.09
  let w=.988-.018*i*i+.146*cos(i*7)
  const p=[x+w*s,h,z]
  m.tube([[x,y,-.235,.119],[x+.42*w*s,y+.112,z-.073,.077],[x+.811*w*s,h-.235,z,.055],[...p,.033],[x+1.106*w*s,h+.144,z+.021,.009]],i>3?oak:walnut,6,7)
  for(let j=0;j<6;j++){
   frond(...p,(j-2.5)*.81,.324+.17*abs(sin(i+j*3)),j+i)
  }
  if(i<6){
   const b=.374-i*.021
   m.tube([[...p,.021],[p[0],h-b*.341,z,.018],[p[0]-.042,h-b,z+.044,.013]],moss,-1,6)
   m.at(T(p[0]-.042,h-b,z+.044),()=>{
    for(let j=0;j<5;j++)m.at(Y(j*TAU/5),()=>{
     m.tube([[0,0,0,.027],[0,-.116,.061,.061],[0,-.222,.088,.058],[0,-.257,.137,.011]],j%2?'a487cf':'d6bcfb',15,6,.551)
    })
    gem(m,0,-.247,0,.081,'fffba0',1.251)
   })
  }
 }
 for(let k=0;k<8;k++)frond(-.046,2.867,-.134,(k-3.5)*.57,.339,k)
 m.light(0,1.16,.045,4.14,.91,'55f9bb',.036)
}

// The Sounding House was once a ferry office. A little stitched-sail
// cutter sits in its shaped cradle. Tension stays link mast and bow.
function votive(m){
 trestle(m,1.688,.753,.448,walnut)
 for(const s of sides){
  const x=s*.511
  m.tube([[x,.685,-.31,.044],[x,.466,-.089,.052],[x,.456,.072,.062],[x,.685,.337,.045]],gilt,12,6)
 }
 const section=(t,h,s)=>{
  const x=(t-.5)*2,a=abs(x),w=.399*(1-.966*a**1.846)
  return [x*(.883+h*.341),.486+.414*h+a**3*.251*(1+x*.28),s*w*(.163+1.419*h-.619*h*h)]
 }
 for(const s of sides){
  for(let i=0;i<14;i++){
   for(let j=0;j<4;j++){
    const pt=(a,b)=>section((i+a)/14,(j+b)/4,s)
    m.face(pt(0,0),pt(1,0),pt(1,1),pt(0,1),[heart,'125965','2a8492',navy][j],6)
   }
   m.face(section(i/14,1,s),section((i+1)/14,1,s),section((i+1)/14,1,0),section(i/14,1,0),honey,6)
  }
  m.tube(Array.from({length:15},(_,j)=>[...section(j/14,1,s),.032]),gilt,12)
 }
 for(const [x,y,w,c] of [[-.325,2.492,1.313,linen],[.481,2.156,.747,'7ad8d2']]){
  m.tube([[x,.856,0,.055],[x,y+.194,0,.024]],oak,6,7)
  for(const z of [-1,1])m.tube([[x,y+.036,0,.013],[x+.106,1.152,z*.294,.009],[x+.216,.92,z*.299,.011]],walnut,6,5)
  m.tube([[x-w*.49,y,-w*.086,.026],[x+w*.457,y,.092,.032]],walnut,6,6)
  const sail=(u,v)=>[x+w*(u-.5)*(.91-.129*v)+.031*sin(v*PI),y-v*w*(.879-.104*(1-(u*2-1)**2)),.113*(u-.5)+.202*sin(PI*v)*(.74+sin(PI*u)*.8)]
  for(let i=0;i<6;i++)for(let j=0;j<5;j++){
   const p=(a,b)=>sail((i+a)/6,(j+b)/5)
   m.face(p(0,0),p(0,1),p(1,1),p(1,0),i===0||i===5?'176473':i===1||i===4?chalk:c,15,.3,.3)
  }
  m.relief([[x,y+.166],[x-.218,y+.168],[x-.376,y+.141],[x-.239,y+.053],[x,y+.064]],.016,crimson,15)
 }
 m.tube([[1.088,1.1,0,.06],[1.441,1.424,0,.019]],oak,6,6)
 m.tube([[1.402,1.381,0,.011],[.481,2.2,0,.009],[-.327,2.543,0,.011],[-1.181,1.061,0,.01]],linen,15,5)
}

function tumblers(m){
 // Pip's cutaway lock. Wards of different lengths catch the teeth.
 trestle(m,2.079,1.101,.868,'753e35')
 const plate=(w,h,z,c)=>{
  m.relief([[-w,.837],[-w,h-.289],[-w*.61,h-.151],[0,h],[w*.67,h-.203],[w,h-.249],[w,.837]].map(([x,y])=>[x,y,z]),.093,c,6)
 }
 plate(.976,2.149,-.206,heart)
 plate(.911,2.061,-.171,'634367')
 for(let j=0;j<4;j++){
  const x=.044+j*.223,h=.025+.088*cos(j*2.636)
  m.tube([[x,1.313+h,.021,.063],[x,1.73,.021,.072]],gilt,12,8)
  m.tube([[x,1.704,.021,.077],[x,1.785,.021,.068]],iron,13,7)
  gem(m,x,1.97-.061*j,-.129,.041,light)
 }
 m.timber(.337,1.498,-.034,1.027,.182,.238,walnut)
 m.timber(.407,1.574,.086,.867,.036,.023,honey,12)
 m.tube([[-.413,1.107,.023,.056],[.727,1.107,.023,.054]],gilt,12,6)
 for(let j=0;j<4;j++)m.timber(.044+j*.223,1.197+.036*cos(j*2.636),.019,.133,.231+.081*cos(j*2.636),.113,honey,12)
 m.loop(-.627,1.12,.021,.216,.054,gilt,12)
 m.loop(-.571,1.602,-.186,.269,.093,honey,12,16)
 gem(m,-.571,1.602,-.107,.177,'7a59ba')
 // Three working keys slot into the crest.
 for(let i=0;i<3;i++)m.at(chain(T(-.358+.254*i,2.009,-.071),Z(i*.187-.154)),()=>{
  m.loop(0,0,.002,.091,.022,gilt,12,9)
  m.tube([[0,.074,0,.019],[0,.369,.007,.026]],steel,13,5)
  for(const y of [.291,.366])m.timber(.039,y,0,.122,.037,.089,steel,13)
 })
 for(const x of [-.839,.832]){
  for(const y of [.87,1.008])slab(m,x,y,.267,.321,.137,.397,y>.9?navy:crimson,15)
  m.timber(x,.99,.421,.072,.258,.082,gilt,12)
 }
}

function crucible(m){
 // A two-handed tilting pot on rockers, secured by the wheel brake.
 for(const s of sides){
  const u=s*.933
  slab(m,u,0,0,.398,.224,1.056,iron,13)
  for(const z of [-1,1])m.tube([[u,.195,z*.337,.144],[u,.39,z*.277,.112],[u,1.12,z*.172,.087],[u,1.56,0,.119]],iron,13,8)
  m.tube([[u*.703,1.291,0,.096],[u*1.268,1.291,0,.123]],honey,12,8)
  gem(m,u,1.423,.159,.119,'fb8035')
 }
 m.at(chain(T(0,1.291,0),X(.217),T(0,-1.291,0)),()=>{
  const shell=[[.471,.34],[.547,.491],[.722,.611],[1.046,.721],[1.428,.819],[1.521,.837],[1.544,.728],[1.462,.707],[.752,.379]]
  const lip=([x,y,z],a)=>[x,y,z+.326*(Math.max(0,cos(a))**20)*Math.max(0,(y-1.144)/.31)]
  m.loft(shell,20,'70433e',13,{warp:lip,smooth:false})
  for(const y of [.836,1.372]){
   const w=y>1?.83:.681
   m.loft([[y,w],[y+.06,w+.018],[y+.115,w+.014]],20,y>1?gilt:iron,13,{warp:lip})
  }
  m.loft([[1.387,.712],[1.428,.713],[1.461,.551],[1.437,.021]],20,'ff821b',-2,{warp:lip})
  for(let i=0;i<9;i++){
   const k=i*2.412,r=.514-.361*(i%3)*.51
   m.loft([[1.438,.101,.063,r*sin(k),r*cos(k)],[1.476,.052,.044,r*sin(k),r*cos(k)]],6,i%2?'ffe47c':'c93817',-2)
  }
 })
 m.at(chain(T(-1.217,1.293,0),Y(-PI/2)),()=>{
  m.loop(0,0,0,.548,.056,walnut,6,18)
  for(let i=0;i<6;i++)m.at(Z(PI*i/3),()=>{
   m.tube([[0,.045,0,.034],[0,.699,0,.052],[0,.743,0,.031]],oak,6,6)
   gem(m,0,.552,.039,.061,gilt)
  })
  m.loop(0,0,.017,.117,.051,gilt,12,12)
 })
 m.light(.137,1.693,.709,4.52,1.684,'ff5d13',.089)
}

// A sidereal dial on a fork. The crooked pointer casts a shadow across
// the northern stars and a train of ratchets marks the four tide hours.
function astrolabe(m){
 m.loft([[0,.68,.523],[.11,.734,.541],[.21,.641,.46],[.28,.431,.393],[.437,.271,.246],[.641,.204,.186],[.742,.34,.262],[.836,.312,.224]],16,navy,13)
 for(const s of sides){
  m.tube([[0,.494,0,.116],[s*.414,.82,0,.092],[s*.877,1.069,-.064,.053],[s*1.206,1.541,-.171,.059],[s*1.225,2.146,-.209,.086]],gilt,12,9)
  m.tube([[s*.936,2.08,-.199,.041],[s*1.362,2.08,-.199,.076]],gilt,12,7)
  gem(m,s*1.247,2.249,-.196,.144,'7ca9f9',1.731)
 }
 m.at(chain(T(0,2.069,-.199),X(-.152)),()=>{
  m.at(X(PI/2),()=>m.loft([[-.044,.997],[.012,1.017],[.038,.947]],32,navy,13))
  for(const r of [.283,.855,1.034])m.loop(0,0,.066,r,r>1?.063:.022,gilt,12,36)
  for(let i=0;i<36;i++)m.at(Z(TAU*i/36),()=>{
   m.timber(0,.944,.089,i%3?.015:.049,i%3?.067:.136,.05,light,12)
   if(i%3===0){
    const t=i*.416+.176,r=.564+.086*sin(i*1.3)
    gem(m,0,r,.106,.064,i%2?light:sky,1.481)
    m.tube([[0,r,.082,.01],[-.5*(.564+.086*sin(i*1.3+3.9)),.866*(.564+.086*sin(i*1.3+3.9)),.082,.009]],'a2bed3',12,4)
    gem(m,.131,.661+.095*sin(t),.075,.027,light)
   }
  })
  m.at(Z(-.638),()=>{
   m.relief([[-.08,-.799],[-.115,.063],[-.086,.679],[0,.869],[.091,.721],[.055,-.708],[0,-.927]].map(([x,y])=>[x,y,.173]),.033,honey,12)
   m.tube([[0,0,.159,.066],[0,.292,.433,.041],[0,.762,.173,.027]],'f2db95',12)
  })
  rose(m,0,0,.166,.294,honey,'f7c861',8)
  gem(m,0,0,.229,.127,'fff7b2')
 })
 m.light(0,1.947,.289,4.3,.81,'7fbbfa')
}

export const equipment={aegis,bowstand,moonwell,votive,tumblers,crucible,astrolabe}
