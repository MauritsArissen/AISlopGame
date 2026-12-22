import {Mesh,dye} from '../render/mesh.mjs'
import {T,X,Y,Z,S,chain,PI} from '../render/math.mjs'
import {fabricPatch,slab,rose,sides,oak,walnut,heart,honey,gilt,chalk,linen,wine} from './joinery.mjs'
import {lamp} from './structures.mjs'
import {cask} from './props.mjs'
import {gem} from '../models/regalia.mjs'
const {cos,sin,abs}=Math
const teal='236678',red='a92331',plum='6c2862'
const colors=[red,'e07837',teal,'429276',plum]
const tints={
 fruit:[red,linen],paper:['315386','b1bfdc'],dyes:[plum,'d67f7a'],honey:['ca6826','f6b849'],
 roots:['34644e','aed783'],gems:['176895','34aaa7'],spice:['df6b23','942442'],
 roses:['851337','ed6978'],catch:[teal,linen],rope:['a66f4c','de9e56']
}

function cloth(m,tint,town){
 const silk=town==='silk'||town==='lion',wood=town==='arbor'||town==='fox'
 const back=silk?3.16:2.86,front=silk?2.54:2.42
 for(const s of sides)for(const k of sides){
  const y=k===1?front:back
  const x=s*2.114,z=k*1.127
  m.tube([[x,-.072,z,.114],[x,.29,z,.099],[x,1.756,z,.074],[x+.037*s,y+.091,z,.086]],walnut,6,7)
  m.loft([[y-.258,.102,.101,x,z],[y-.213,.113,.113,x,z],[y-.147,.096,.092,x,z]],7,gilt,12)
  m.beam([x,y-.548,z],[s*1.569,y-.075,z],.086,.092,oak)
  if(wood){
   m.tube([[x,y-.741,z,.06],[x+s*.093,y-.421,z+.137,.057],[x+s*.207,y-.406,z+.05,.014]],honey,6,6)
   m.card(x+s*.092,y-.479,z+.141,.602,.623,0,.264,.316*s,16,'7ace78',.346)
  }
 }
 for(const s of sides)m.beam([s*2.116,back-.126,-1.136],[s*2.116,front-.069,1.17],.086,.082,honey)
 for(const k of sides){
  const y=(k===1?front:back)-.043
  m.beam([-2.321,y,1.128*k],[2.321,y,1.128*k],.104,.097,walnut)
 }
 const n=12,depth=7
 const p=(i,j)=>{
  const u=i/n,v=j/depth
  const dip=sin(PI*v)*(.176+.151*sin(3.142*u))
  const wave=sin(u*6*PI)*.035+cos(u*PI*12)*.013
  return [4.951*(u-.5),back+(front-back)*v-dip+wave+(silk?.139*abs(u-.5):0),-1.433+v*2.928]
 }
 for(let i=0;i<n;i++){
  const c=tint[i%2]
  for(let j=0;j<depth;j++)fabricPatch(m,[p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1)],
   [0,0,0,0],j===depth-2&&silk?gilt:c,[0,1,.25])
  const a=p(i,depth),b=p(i+1,depth),q=(u,v)=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u-v,a[2]+.057*v]
  const cut=wood?.283:silk?.203:.151
  fabricPatch(m,[a,b,q(.962,.189),q(.041,.189)],[0,0,.391,.391],dye(c,.89))
  fabricPatch(m,[q(.041,.189),q(.962,.189),q(.5,.142+cut)],[.391,.391,.697],dye(c,1.12))
  if(i===2||i===9){
   m.tube([[a[0],front-.038,1.128,.01],[a[0],a[1]-.324,a[2]-.26,.012]],gilt,12,4)
   lamp(m,a[0],a[1]-.581,a[2]-.26,.613)
  }
 }
}
function fabric(m,col,l){
 for(let i=0;i<3;i++)m.at(chain(T((i-1)*.177,.172,0),Z((i-1)*.153)),()=>{
  const c=colors[(l+i)%5]
  m.loft([[-.22,.093],[-.173,.132],[.357,.097],[.44,.107],[.451,.052],[.401,.048]],9,c,15,{u:1.381,v:1.183})
  m.loft([[.213,.113],[.279,.108]],9,col,15)
 })
}
function wares(m,kind,j){
 const col=colors[j]
 if(kind==='dyes'){
  fabric(m,linen,j)
 }else if(kind==='spice'||kind==='honey'){
  m.loft([[-.021,.312],[.122,.38],[.274,.354],[.316,.371],[.384,.354],[.369,.314],[.239,.288]],12,kind==='honey'?oak:linen,kind==='honey'?6:15)
  m.loft([[.344,.311],[.421,.26],[.513,.126],[.543,.013]],11,kind==='honey'?'ee9e17':[red,honey,'a15e23','f1be38'][j],14)
  m.tube([[.029,.471,.009,.017],[.29,.733,-.02,.024]],oak,6,7)
  if(kind==='honey')for(let k=0;k<5;k++)m.tube([[.246-.017*k,.707-.017*k,-.018,.056],[.224-.017*k,.688-.017*k,-.018,.071]],walnut,6,6)
 }else if(kind==='paper'){
  for(let i=0;i<5;i++){
   const h=i*.079
   m.at(chain(T(.082*cos(i*4),h,.026*sin(i*7)),Y(sin(j*2.1+i)*.441)),()=>{
    slab(m,0,0,0,.449,.076,.631,colors[(i+j)%5],15,.101)
    slab(m,.018,.014,0,.427,.051,.618,linen,15)
   })
  }
 }else if(kind==='catch'){
  for(let i=-1;i<=1;i++)m.at(chain(T(.225*i,.198,-.013),Y(i*.101)),()=>{
   const fish=j%2?'4a9ea9':'d6815e'
   m.tube([[0,.036,.366,.021],[-.017,.041,.271,.093],[-.071,.041,.104,.099],[-.012,.03,-.176,.062],[.04,.031,-.251,.038],[.021,.041,-.337,.094]],fish,13,7,.716)
   m.loft([[.097,.018,.03,.046,.263],[.128,.029,.026,.046,.263],[.15,.011,.021,.046,.263]],6,heart,13)
   m.relief([[-.06,.062,.168],[-.203,.134,.034],[-.021,.092,.064]],.047,linen,15)
  })
 }else if(kind==='roots'||kind==='gems'){
  for(let i=0;i<5;i++)m.at(chain(T((i%3-1)*.21,.161,(i>2?1:-1)*.133),Y(i*2.159)),()=>{
   wine(m,0,0,0,.782+.123*(i%3),kind==='roots'?'438c53':colors[(i+j)%5])
   if(kind==='gems'){
    m.loft([[.439,.042],[.557,.116],[.649,.043]],6,j%2?'5f8ee1':'41e2ae',13,{smooth:false})
   }else m.card(0,.622,0,.417,.409,0,.13,.36,16,'96b13b',.138)
  })
 }else if(kind==='roses'){
  m.loft([[.042,.193],[.186,.242],[.387,.196],[.401,.222],[.444,.213]],9,j%2?teal:plum,15)
  for(let i=0;i<8;i++)m.at(Y(2.399*i),()=>{
   const y=.659+.119*cos(i*7)
   m.tube([[0,.322,0,.016],[.045,.489,.111,.013],[.003,y,.212,.013]],'5b9138',7,5)
   m.at(chain(T(0,y,.212),X(-.723)),()=>rose(m,0,0,0,.133,i%2?red:j%2?'fa8277':chalk,gilt))
  })
 }else if(kind==='rope'){
  for(let i=0;i<4;i++)m.at(chain(T(0,.184+i*.073,0),X(PI/2)),()=>m.loop(0,0,0,.294,.048,linen,15,14,.91))
  for(let i=-1;i<=1;i++)m.tube([[-.266,.406,.047*i,.021],[.277,.396,.047*i,.021],[.344,.319,.047*i,.019]],col,15,6)
 }else{
  for(let i=0;i<9;i++){
   const x=(i%3-1)*.224,z=(Math.floor(i/3)-1)*.213
   m.loft([[.133,.054,.047,x,z],[.209,.109,.111,x,z],[.316,.108,.107,x,z],[.364,.061,.061,x,z]],8,['c8471c','df921a','99b639','953f6a'][j],14)
   m.tube([[x,.326,z,.016],[x+.021,.408,z,.012]],walnut,6,4)
  }
 }
}
export function stall({town,w,d,kind}){
 const m=new Mesh(),tint=tints[kind]
 m.at(S(w/5,1,d/3),()=>{
  cloth(m,tint,town)
  for(const s of sides)for(const k of sides)m.beam([1.983*s,-.045,.847+.457*k],[1.896*s,.88,.811+.397*k],.156,.168,oak)
  for(let j=0;j<15;j++){
   const x=(j-7)*.278
   m.timber(x,.462,1.192,.287,.794,.137,dye(oak,.862+.12*cos(3*j)),6)
   if(!(j%3))gem(m,x,.162,1.261,.029,gilt)
  }
  for(const y of [.062,.891])slab(m,0,y,.787,4.387,.126,1.108,walnut)
  for(let i=0;i<4;i++){
   const x=(i-1.5)*.993
   slab(m,x,.994,.767,.961,.151,.829,dye(honey,.814),6)
   m.at(T(x,1.012,.767),()=>wares(m,kind,i))
  }
  cask(m,1.601,0,-.499)
  for(let k=0;k<8;k++)m.timber(-.991+k*.267,.478,-1.061,.257,.836,.092,walnut)
  slab(m,0,.93,-.861,2.426,.116,.674,oak)
  for(let j=-1;j<=1;j++)m.at(T(.737*j,1.013,-.837),()=>wares(m,kind==='spice'?'gems':'dyes',j+2))
 })
 return m
}
