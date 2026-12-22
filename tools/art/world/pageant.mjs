// Town landmarks built at hand scale. The royal displays borrow the
// very armour sold by the court. Foxrun's carving is cut from its fox
// sculpture in the round and bolted to a hewn cedar column.
import {Mesh,dye} from '../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI} from '../render/math.mjs'
import {fabricPatch,slab,rose,arcade,sides,oak,walnut,heart,honey,gilt,steel,chalk,linen} from './joinery.mjs'
import {lamp,flag} from './structures.mjs'
import {gem,emblem} from '../models/regalia.mjs'
import {outfit} from '../models/people/identity.mjs'
import {torso,waist} from '../models/people/tailoring.mjs'
import {localHead,localMantle} from '../models/people/finery.mjs'
import {beast} from '../models/wild/beast.mjs'
const {abs,min,sin,cos}=Math
const teal='197776',wine='8f153a',ink='282236',sky='293579',core='ec6e28'
export function pageant({kind,town,x}){
 const m=new Mesh()
 switch(kind){
  case 'armour':armature(m,town==='rose');break
  case 'woodcarver':carving(m,x<-410);break
  case 'regatta':wherry(m,x>0?teal:sky);break
  case 'netrack':net(m);break
  case 'playhouse':booth(m);break
  default:throw Error('Missing procession piece '+kind)
 }
 return m
}
function armature(m,roseward){
 const a=outfit({c:0,gear:{head:'rosenhead',chest:'rosenchest'}})
 if(!roseward){
  a.palette[0]=sky;a.palette[5]='3657ac';a.palette[2]=chalk
 }
 m.loft([[-.163,.581,.508],[.129,.604,.517],[.167,.524,.426],[.378,.481,.379],[.42,.563,.454],[.528,.568,.454],[.577,.462,.396]],8,'b69c81',4,{phase:PI/8,power:.516,smooth:false,shade:(c,j)=>j===4?chalk:c})
 m.loft([[.52,.244],[.709,.183],[.811,.146],[.881,.183],[1.211,.107],[1.34,.238],[1.713,.204],[1.967,.141]],11,walnut,6)
 m.at(chain(T(0,1.016,0),S(1.191)),()=>{
  torso(m,a)
  waist(m,a)
  for(const s of sides)m.at(T(.299*s,.398,0),()=>localMantle(m,a,s))
  m.at(T(0,.542,-.012),()=>{
   localHead(m,a)
   m.loft([[.032,.128,.145],[.095,.176,.173],[.193,.224,.233],[.283,.21,.232],[.368,.126,.112]],14,ink,13)
   // Hinged sallet with a flared bevor and narrow eye slit.
   m.loft([[.021,.096,.124,0,.075],[.111,.174,.198,0,.051],[.213,.239,.23,0,.059],[.241,.22,.236,0,.039]],14,a.palette[4],12,
    {warp:([x,y,z])=>[x,y-.22*z,z+.021*cos(x*9)]})
   for(let j=-2;j<=2;j++){
    const x=j*.039,z=.306-x*x*3.1
    m.tube([[x,.036,z-.05,.01],[x,.138,z,.009]],ink,13,5)
   }
  })
 })
 for(const s of sides){
  m.tube([[s*.434,.449,.057,.032],[s*.561,1.622,.045,.041],[s*.579,1.843,.029,.026]],walnut,6,6)
  m.at(chain(T(s*.569,1.8,.044),Z(-s*.083)),()=>{
   m.relief([[0,-.061],[.106,.227],[0,.49],[-.074,.167]],.038,steel,12)
   m.tube([[0,-.114,0,.037],[0,.26,.061,.019],[0,.487,0,.001]],gilt,12,5)
  })
 }
}

function carving(m,sable){
 const bark=sable?'91543d':'ad6b3b'
 m.loft([[-.209,1.266],[.224,1.223],[.862,.787],[1.319,.746],[1.583,.868],[1.742,.866],[2.109,.56],[3.079,.437],[4.197,.76],[4.488,.98],[4.737,.989]],
   14,bark,7,{u:3,v:4,warp:([x,y,z],a)=>[x+.077*sin(y*1.526),y,z+.131*sin(3*a)*Math.exp(-y)]})
 for(let i=0;i<8;i++)m.at(Y(i*PI*.25),()=>{
  m.tube([[0,1.407,.517,.268],[.107,.604,.852,.188],[-.122,.027,1.119,.14],[.04,-.106,1.34,.027]],walnut,7,6)
  m.tube([[0,1.963,.667,.038],[-.14,2.553,.407,.071],[.103,3.223,.489,.077],[0,3.87,.713,.046]],sable?teal:wine,15,7)
  m.relief([[0,2.312,.529],[.176,2.946,.503],[0,3.621,.636],[-.213,3.004,.532]],.186,dye(honey,1-.085*sin(i*7)),6)
  rose(m,0,1.439,.809,.251,i%2?teal:linen,honey)
 })
 for(const s of sides){
  m.tube([[s*.42,3.008,0,.175],[s*.659,3.539,-.031,.235],[s*1.168,3.815,.01,.131],[s*1.364,4.323,.117,.074],[s*1.511,4.742,.08,.008]],oak,7,8)
  m.tube([[s*.562,3.431,.032,.091],[s*1.116,3.424,.076,.059],[s*1.333,3.551,.15,.022]],honey,6,6)
  lamp(m,s*1.324,3.248,.135,.712)
 }
 m.loft([[4.437,1.131,.736],[4.608,1.476,.838],[4.673,1.489,.857],[4.806,1.356,.774]],12,honey,6,{power:.613,shade:(c,j)=>j===0?walnut:j===1?teal:c})
 m.at(chain(T(0,4.791,0),Y(sable?.891:-1.074),S(1.331)),()=>{
  const {mesh,joints}=beast('vixen')
  const k=m.v.length/14
  for(let i=0;i<mesh.v.length;i+=14){
   const v=mesh.v
   const d=v[i+13]<0?[0,0,0]:joints[v[i+12]]
   let x=v[i]+d[0],y=v[i+1]+d[1],z=v[i+2]+d[2]
   const light=.63+.519*(v[i+8]+v[i+9]*.66)
   const pigment=v[i+9]>.53?linen:v[i+8]<.25?heart:sable?'79402e':oak
   m.vertex([x,y,z],[v[i+3],v[i+4],v[i+5]],[z*.57+x*.61,y*.699],dye(pigment,light),6)
  }
  for(const i of mesh.idx)m.idx.push(k+i)
 })
}
function net(m){
 for(const s of sides){
  m.beam([s*1.471,-.126,-.15],[s*1.39,2.116,.122],.12,.114,walnut)
  m.beam([s*1.317,-.1,.469],[s*1.412,1.119,-.017],.119,.134,oak)
 }
 const p=(u,v)=>[1.363*u,1.952-.442*cos(1.547*u)-1.193*v,.112+.278*v+.12*cos(5.2*u+1.714*v)]
 for(let i=0;i<=12;i++){
  const u=i/6-1
  const path=[]
  for(let j=0;j<=6;j++)path.push([...p(u+.047*(j%2),j/6),.013])
  m.tube(path,linen,15,4)
  if(i%2===0)m.at(T(...p(u,0)),()=>m.loft([[-.103,.051],[0,.081],[.14,.073],[.176,.04]],7,i%4?core:chalk,15))
 }
 for(let j=0;j<=6;j++){
  const path=[]
  for(let i=0;i<=12;i++)path.push([...p(i/6-1+.047*(j%2),j/6),j?.013:.025])
  m.tube(path,j?'b6956d':walnut,15,5)
 }
 for(const i of [-.61,.268,.587])m.at(chain(T(...p(i,0)),Z(i*.34)),()=>{
  m.loft([[-.698,.013,.028],[-.569,.121,.064],[-.388,.109,.081],[-.235,.048,.045],[-.094,.103,.034]],8,'559a9a',13)
  m.relief([[-.016,-.558,.078],[.139,-.381,.053],[.035,-.446,.057]],.03,core,15)
  gem(m,-.028,-.613,.049,.022,linen)
 })
}

function wherry(m,sail){
 // Clinker-built hull. The strakes follow the rocker of the keel and
 // open toward the thwarts, then sweep back in at the stern.
 const n=19
 const at=(u,v,s,t=0)=>[
  3.546*u+.263*(v-1)*u,
  .425+v*.93+u*u*(.247+.281*(1+u)),
  s*(.089+.958*v**.526)*min(1,1.036-abs(u+.056)**2.12*.887)+s*t
 ]
 for(const s of sides){
  for(let i=0;i<n;i++)for(let j=0;j<7;j++){
   const k=i*2/n-1,r=k+2/n,y=j/7
   const c=dye(j===6?sail:j===4?chalk:oak,.871+.121*cos(j*2.129))
   m.face(at(k,y,s,.013),at(r,y,s,.013),at(r,y+1/7,s,.041),at(k,y+1/7,s,.041),c,j===6?15:6,.476,.136)
   m.face(at(k,y,s,.016),at(r,y,s,.016),at(r,y,s,.043),at(k,y,s,.043),walnut,6)
  }
  m.tube(Array.from({length:n+1},(_,i)=>[...at(i*2/n-1,1,s,.025),.081]),walnut,6,6)
  m.tube(Array.from({length:n+1},(_,i)=>[...at(i*2/n-1,0,s),.15]),walnut,6,7)
  const p=Array.from({length:8},(_,j)=>[...at(s,j/7,-1),.093])
  m.tube(p,walnut,6,7)
  for(let i=1;i<=7;i++){
   const x=i*.25-1
   m.tube(Array.from({length:7},(_,i)=>[...at(x,.15*i,s,-.061),.068]),honey,6,5)
  }
  for(const z of sides)m.beam([s*1.711,-.089,z*1.096],[s*1.733,.927,-z*.459],.139,.189,oak)
 }
 for(let j=0;j<7;j++)for(const s of sides)m.face(at(s,j/7,-1),at(s,j/7,1),at(s,(j+1)/7,1),at(s,(j+1)/7,-1),walnut,6)
 for(const x of [-.61,-.19,.233,.621]){
  const [u,y,z]=at(x,.796,1)
  m.timber(u,y,0,.342,.107,1.958*z,honey,6)
 }
 m.tube([[.372,.461,0,.104],[.229,2.911,0,.092],[.176,4.729,.121,.054]],oak,6,8)
 m.beam([-1.412,3.669,-.139],[1.786,4.396,.214],.091,.089,walnut,6)
 for(const s of sides){
  m.tube([[s*2.574,1.69,.314,.021],[.231,4.147,.098,.017]],linen,15,4)
  m.tube([[s*1.221,1.348,-.756,.029],[.231,3.742,.098,.021]],linen,15,5)
 }
 const sheet=(i,j)=>{
  const u=i/12,v=j/8
  const spread=u*3.132
  return [-1.391+spread+.416*v*(1-u),3.619+u*.749-v*(1.243+.639*sin(u*PI)),
    -.121+.345*u+.436*sin(v*PI)+.121*v*sin(18*u)]
 }
 for(let i=0;i<12;i++)for(let j=0;j<8;j++){
  const a=sheet(i,j),b=sheet(i+1,j),c=sheet(i+1,j+1),d=sheet(i,j+1)
  const col=i%4===0||j===6?sail:linen
  fabricPatch(m,[a,b,c,d],[j,j,j+1,j+1].map(u=>u*.057),col)
 }
}
function booth(m){
 // The stage in Lionglass is crooked. The carpenters balanced it with
 // gilded feet and a false horizon on the painted cloth.
 for(const s of sides){
  for(let i=0;i<=3;i++){
   const x=(i+.5)*1.177*s
   slab(m,x,.162,0,1.108,.749,2.911,dye(walnut,1+.12*sin(2*i)),6,.113)
   m.tube([[x,-.15,1.059,.293],[x,.15,1.121,.254],[x,.657,1.189,.216]],honey,6,7)
   rose(m,x,.579,1.457,.271,teal,gilt,8)
  }
 }
 slab(m,0,.939,0,9.79,.238,3.288,oak)
 for(const s of sides){
  const x=s*4.257
  m.loft([[1.03,.47],[1.46,.468],[1.616,.352],[5.41,.246],[5.97,.403],[6.104,.391]].map(([h,r])=>[h,r,r,x+.116*(h-2)*s,.393]),10,honey,6,
    {shade:(c,j)=>j===1||j===3?gilt:c})
  lamp(m,x,4.94,.76,1.69)
  flag(m,x,3.95,.788,.794,2.347,'71359a')
 }
 const curtain=(u,v)=>[u*4.179,1.134+v*4.753,-.968+.128*cos(18*u)+.475*sin(PI*v)]
 for(let i=-16;i<16;i++)for(let j=0;j<8;j++){
  const u=i/16,v=j/8
  m.face(curtain(u,v),curtain(u+1/16,v),curtain(u+1/16,v+1/8),curtain(u,v+1/8),dye(sky,.681+j*.038+.112*cos(i)),15,.317,.41)
 }
 for(const s of sides){
  const at=(i,j)=>{
   const u=i/14,v=j/10
   const fold=.341*(1-cos(u*PI*6))
   return [s*(4.212-u*(1.052+.497*(1-v)+v**4*1.243)-.281*cos(PI*2*v)),
    1.146+4.666*v+.123*cos(u*18)*(1-v),.167+.488*sin(PI*v)+.672*fold]
  }
  for(let i=0;i<14;i++)for(let j=0;j<10;j++)
   m.face(at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),i===13||!j?gilt:dye(wine,.96+.166*cos(i*1.05)),15,.308,.318)
  m.tube(Array.from({length:14},(_,i)=>[...at(i,5).map((v,j)=>v+(j===2?.073:0)),.067]),gilt,12,6)
 }
 // Painted sun and moon hang between two painted wings. From the
 // audience a brass hand-crank is just visible below the lower crescent.
 for(let i=0;i<20;i++){
  const x=2.478*sin(38.769*i),y=1.647+3.717*((i*1.38193)%1)
  if(abs(x)<1.02&&y>2.317&&y<4.2)continue
  emblem(m,x,y,-.319,i%3?.082:.166,gilt,linen,1)
 }
 m.at(T(-.594,3.01,.162),()=>{
  for(let i=0;i<13;i++)m.at(Z(i*TAU/13),()=>{
   m.relief([[-.153,.713],[0,1.299],[.171,.716]],.079,i%2?honey:gilt,12)
  })
  m.at(X(PI*.5),()=>{
   m.loft([[-.141,.559],[0,.799],[.179,.726],[.279,.471],[.349,.077]],19,core,15)
  })
  for(const s of sides){
   m.loop(s*.307,.118,.307,.083,.026,ink,15,12,1.443)
   m.tube([[.022,-.307,.347,.034],[s*.244,-.253,.314,.036],[s*.381,-.154,.271,.009]],ink,15,6)
  }
  m.tube([[0,.873,-.157,.016],[0,2.776,-.157,.016]],linen,15,4)
 })
 for(let i=0;i<18;i++){
  const moon=(j,u)=>{
   const a=j*PI/18,t=1.626+a*1.25
   return [1.207+cos(t)*(1-.43*sin(a)*u),3.788+sin(t),.332+.123*u]
  }
  m.face(moon(i,0),moon(i+1,0),moon(i+1,1),moon(i,1),chalk,15)
 }
 m.tube([[1.047,4.608,.341,.016],[1.047,5.888,.335,.016]],linen,15,4)
 m.timber(0,5.93,0,9.52,.324,2.007,oak)
 arcade(m,4.491,5.883,1.21,.721,.967,.368,gilt,12,19)
 for(let i=0;i<26;i++){
  const p=(j,k)=>[-4.518*cos(PI*j/26),5.978+1.204*k*sin(PI*j/26),.521]
  m.face(p(i,0),p(i+1,0),p(i+1,1),p(i,1),i%4<2?sky:teal,15)
 }
 rose(m,0,6.586,.788,.711,'e0ad42',wine,8)
}
