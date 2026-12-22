// The last passenger wherry on this bank. The old canvas has been
// recut for angling. Keep the low starboard step level with the quay.
import {dye} from '../../render/mesh.mjs'
import {T,Y,Z,chain,TAU,PI} from '../../render/math.mjs'
import {sides,oak,walnut,heart,honey,gilt,linen,fabricPatch} from '../joinery.mjs'
import {hull,sheer,planking,mast} from '../../../../shared/world/bellhaven/quay.mjs'
const {abs,cos,sin,ceil}=Math
const teal='197378',dark='163c48',sailcloth='fff0c7'
function shell(m){
 // Carvel planking fans out below the gunwale. At each end the stem
 // rises before turning back into the boat at the beak.
 const rim=(s,t,k)=>{
  const flare=1-abs(t)**3.65
  const crown=.069*t*t+.48*t**8
  const breadth=.033+(hull.beam-.032)*flare*Math.pow(k,.54)
  return [t*(hull.half-.311*(1-k)**2),-.97+1.013*k+crown,s*breadth]
 }
 const colours=[heart,'6b3f36','944f34','975234',dark,teal,teal]
 for(const s of sides){
  const n=28
  for(let i=0;i<n;i++){
   const t=i*2/n-1,b=t+2/n
   for(let j=0;j<7;j++){
    const u=j/7,v=(j+1)/7
    m.face(rim(s,t,u),rim(s,b,u),rim(s,b,v),rim(s,t,v),dye(colours[j],.974+.121*sin(3.37*j+.46*i)),6,.221,.095,[t**3,.28,s])
   }
   m.face(rim(s,t,1),rim(s,b,1),[b*hull.half,-.077,0],[t*hull.half,-.077,0],walnut,6,.25,.56,[0,1,0])
  }
  for(const k of [.57,.78,.901,1]){
   m.tube(Array.from({length:n+1},(_,i)=>[...rim(s,i*2/n-1,k),k===1?.061:.021]),k===1?walnut:k===.78?honey:dark,6,6)
  }
  m.tube([[s*2.519,-.741,0,.099],[s*2.818,.027,0,.093],[s*2.868,.584,0,.108],
    [s*2.721,.746,0,.091],[s*2.553,.71,0,.074],[s*2.489,.598,0,.023]],honey,6,8)
  m.timber(s*2.045,.191,0,.364,.103,1.08,honey)
  for(const d of sides)m.timber(s*2.045,.092,d*.294,.228,.194,.082,walnut)
  m.at(T(s*2.038,.269,0),()=>{
   m.loft([[-.049,.135],[.016,.138],[.047,.098],[.217,.092],[.244,.113],[.326,.083]],10,walnut,6)
   m.timber(0,.224,0,.118,.113,.681,gilt,13)
   for(let i=0;i<3;i++)m.tube(Array.from({length:15},(_,j)=>[.109*cos(j*TAU/14),.069+i*.047,.109*sin(j*TAU/14),.026]),linen,6,5)
  })
 }
}
function rail(m,a,b){
 for(const [x,z] of [a,b]){
  m.tube([[x,-.029,z,.055],[x,.063,z,.043],[x,.137,z,.041],[x,.221,z,.064]],walnut,6,6)
 }
 m.tube([[a[0],.204,a[1],.052],[b[0],.204,b[1],.052]],oak,6,7)
}
function ticket(m){
 // Punched corners, the ferryman's strokes and Mira's unmistakable dot.
 m.relief([[-.167,.203],[.153,.203],[.197,.162],[.197,-.18],[.149,-.221],[-.173,-.221],[-.209,-.187],[-.209,.158]],.017,sailcloth,15)
 for(const x of [-.172,.163])for(let i=0;i<6;i++)m.timber(x,.14-i*.059,.004,.014,.026,.008,walnut,6,0)
 for(let i=0;i<3;i++)m.timber(-.017,.087-i*.032,.004,.174+.019*sin(i*3),.007,.007,walnut,6,0)
 m.at(T(.068,-.076,.012),()=>{
  m.relief(Array.from({length:14},(_,i)=>[.054*cos(i*PI/7),.051*sin(i*PI/7)]),.013,'c62533',15)
 })
 for(const x of [-.114,-.065])m.timber(x,-.063,.008,.015,.062,.007,heart,6,0)
 m.tube([[-.114,-.091,.011,.008],[-.095,-.108,.011,.008],[-.065,-.091,.011,.008]],heart,6,5)
 m.at(T(0,.162,.024),()=>m.relief([[-.021,0],[-.012,.018],[.012,.018],[.021,0],[.012,-.018],[-.012,-.018]],.031,gilt,13))
}
function sprit(m){
 const u=mast.x-hull.x
 m.tube([[u,0,0,.153],[u,.123,0,.14],[u,.268,0,.118],[u,3.892,0,.091],
  [u,4.114,0,.094],[u,6.879,0,.063],[u,7.079,0,.033]],'ac622d',6,11)
 m.at(chain(T(u-.128,1.396,.048),Y(-1.252),Z(-.15)),()=>ticket(m))
 for(const [y,r] of [[.171,.142],[4.05,.112],[6.71,.082]]){
  m.loft([[y-.075,r],[y-.047,r+.006],[y+.044,r+.006],[y+.063,r*.78]].map(([h,k])=>[h,k,k,u,0]),9,dark,13)
 }
 m.tube([[-2.419,4.328,.137,.041],[.187,4.037,.137,.079],[1.271,3.904,.137,.053]],walnut,6,8)
 m.tube([[-2.301,4.292,.141,.032],[-.691,5.651,.131,.066],[1.113,6.926,.131,.032]],walnut,6,8)
 const dy=(a,t)=>{
  const l=.115*sin(PI*t),curl=sin(PI*a)*sin(PI*t)
  return [.79-2.9*a+.11*l,4.049+.302*a+(2.547-2.411*a)*t+.086*curl,
    .143+.097*sin(PI*a)+.474*curl+.047*sin(12*a+2*t)*sin(t*PI)]
 }
 const colour=(i,j)=>{
  // Teal scallops and a narrow ochre braid beneath the gulls.
  if(i===0||i===19||j===0||j===13)return dark
  if(j===1||j===12)return linen
  if(j<3+((i%5)===3?1:0))return teal
  if(j===3)return 'dfa23a'
  return j>10?linen:sailcloth
 }
 for(let i=0;i<20;i++)for(let j=0;j<14;j++){
  const p=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([u,v])=>dy(u/20,v/14))
  const weights=p.map(([x,y])=>.063+.21*sin(y*1.35)**2)
  const c=dye(colour(i,j),.983+.083*cos(i*1.41)-.064*sin(j*.476))
  fabricPatch(m,p,weights,c,[.1,-.068,1])
 }
 // A brushstroke bends over the same belly as the cloth behind it.
 // Give each edge the same wind weight as its seam.
 for(const [u,v,w] of [[.327,.497,.224],[.604,.369,.167]]){
  const stroke=(t,edge)=>{
   const f=abs(t)
   const a=u+t*w,b=v+w*(.99*sin(f*2.83)+f*.249+edge*.368*(1-f)+t*.114)
   const [x,y,z]=dy(a,b)
   return [x,y,z+.029]
  }
  for(let i=0;i<24;i++){
   const j=i/12-1,k=(i+1)/12-1
   const ps=[stroke(j,0),stroke(k,0),stroke(k,1),stroke(j,1)]
   fabricPatch(m,ps,ps.map(([,y])=>.063+.21*sin(y*1.35)**2),dark)
  }
 }
 for(const i of [1,6,11,16,19]){
  const p=Array.from({length:15},(_,j)=>{
   const [x,y,z]=dy(i/20,j/14)
   return [x,y,z+.016,.007]
  })
  m.tube(p,linen,6,4)
 }
 for(const s of sides){
  const x=s>0?1.749:-1.6
  m.tube([[x,.219,-.74,.021],[u,6.627,-.071,.024]],'a88151',6,5)
  m.tube([[x,.232,-.739,.021],[x+.043*s,.621,-.692,.032]],heart,6,6)
 }
 // Each strip shares its neighbour's two flutter weights.
 for(let i=0;i<11;i++){
  const p=(j,k)=>[u+j*.136,6.937-.357*k+.094*sin(j*.607)-j*.014+.145*k*j/11,.061*cos(j*.875)]
  const q=(j,k)=>j===11?[u+1.47,k?6.614:6.914,.051]:p(j,k)
  const w=i*.094,v=(i+1)*.094
  fabricPatch(m,[q(i,0),q(i,1),q(i+1,1),q(i+1,0)],[w,w,v,v],i===2||i===8?linen:'ce412b')
 }
}
export function wherry(m){
 m.at(T(hull.x,0,hull.z),()=>{shell(m);sprit(m)})
 for(const [a,b,x,z] of planking){
  const w=x-a,d=z-b,n=ceil(d/.282)
  for(let j=0;j<n;j++){
   const v=b+(j+.5)*d/n
   m.timber((a+x)*.5,-.047,v,w-.008,.094,d/n-.005,dye('c08546',.85+.22*cos(j*2.21)),6,.044)
  }
 }
 for(const {a,b} of sheer)rail(m,a,b)
 // Lash both cleats to piles on the north side. The boarding gap
 // between the two lines remains open for players and their mounts.
 for(const [u,x] of [[-4.913,-4.789],[-.837,-1.88]]){
  m.tube(Array.from({length:15},(_,i)=>{
   const t=i/14
   return [u+(x-u)*t,.375-.14*t-.166*sin(PI*t),hull.z+.256+1.633*t,.027]
  }),linen,6,6)
 }
}
