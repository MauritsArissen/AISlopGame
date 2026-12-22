import {courses,stacks} from '../../../../shared/world/bellhaven/houses.mjs'
import {roofPlan} from '../../../../shared/world/roofs.mjs'
import {dye} from '../../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI} from '../../render/math.mjs'
import {flag} from '../structures.mjs'
import {gem} from '../../models/regalia.mjs'
import {sides,casement,oak,walnut,heart,honey,gilt,iron,chalk} from '../joinery.mjs'
import {mark,awning,planterBox} from './frontages.mjs'
import {onion} from './carillon.mjs'
const {cos,sin,abs,min,max,ceil}=Math

function dormer(m,w,h,d,p,plot){
 const {tile,post,plaster,light,style}=p
 for(const s of sides){
  const skin=t=>[s*(w*.64*t),h+(1-t)**1.318*h*.48-.061*t]
  for(let j=0;j<6;j++){
   const [x,y]=skin(j/6),[u,v]=skin((j+1)/6)
   m.face([x,y,.166],[u,v,.166],[u,v,-d],[x,y,-d],tile,8,.139,d*.41,[s*.6,.8,0])
   m.tube([[x,y,.174,.064],[u,v,.174,.062]],post,6,6)
  }
  m.face([s*w*.49,-.493,.03],[s*w*.49,h,.03],[s*w*.49,h,-d],[s*w*.49,-.493,-d],plaster,5,.46,d*.52,[s,0,0])
 }
 m.relief([[-w*.49,-.445],[-w*.49,h],[0,h*1.426],[w*.49,h],[w*.49,-.445]],.097,plaster,5)
 m.timber(0,-.106,0,w*1.09,.212,.302,post,6)
 casement(m,0,.033,.026,min(.439,w*.298),h*.51,style,light)
 if(plot==='needle')planterBox(m,0,-.116,.271,w,'cb3761')
}

function swept(m,room,p){
 const {shape,plot}=room
 const {y,rise,a,b}=roofPlan(room)
 const {post,tile,cloth}=p
 const crystal=shape==='glasshouse',keel=shape==='hull',slate=shape==='mansard'
 const cap=crystal?gilt:keel?oak:post,rings=courses(shape)
 // Bevel each face separately to preserve the angle of the hips.
 // Use the length of the slope for courses of painted tile.
 const at=([t,u,v],s,j)=>[a*u*s,y+rise*t,b*v*j]
 for(let i=1;i<rings.length;i++){
  const lo=rings[i-1],hi=rings[i]
  for(const s of sides){
   for(const front of [true,false]){
    const face=(r,k)=>front?at(r,k,s):at(r,s,k)
    const n=front?[0,(lo[2]-hi[2])*b/((hi[0]-lo[0])*rise),s]:[s,(lo[1]-hi[1])*a/((hi[0]-lo[0])*rise),0]
    const panel=[face(lo,-1),face(lo,1),face(hi,1),face(hi,-1)]
    const ids=panel.map(v=>m.vertex(v,n,[v[front?0:2]*.426,-v[1]*.672],dye(tile,crystal?.622+i*.025:.903+i*.028),crystal?13:room.roof))
    m.tri(ids[0],ids[1],ids[2]);m.tri(ids[0],ids[2],ids[3])
    if(crystal||keel){
     const count=front?10:14,bar=crystal?'286551':'744031'
     for(let j=1;j<count;j++){
      const k=j*2/count-1
      m.tube([[...face(lo,k),.058],[...face(hi,k),.061]],bar,6,6)
     }
     m.tube([[...face(lo,-1),.072],[...face(lo,1),.073]],bar,6,7)
    }
   }
   for(const j of sides)m.tube([[...at(lo,s,j),.157],[...at(hi,s,j),.15]],cap,crystal?12:6,7)
  }
 }
 const last=rings.at(-1)
 m.timber(0,y+rise,0,last[1]*a*2+.176,.239,last[2]*b*2+.201,cap,crystal?12:6)
 for(let i=0;i<4;i++)m.at(Y(PI*.5*i),()=>{
  const length=i%2?b:a,depth=i%2?a:b
  m.timber(0,y+.021,depth,length*2+.17,.197,.283,post)
  for(const s of sides){
   m.beam([s*(length-1.11),y-.694,depth-.591],[s*(length-.67),y+.051,depth-.084],.169,.234,post)
   if(keel)m.tube([[s*(length-.31),y-.024,depth,.176],[s*length,y+.06,depth,.193],[s*(length+.295),y+.437,depth+.07,.11],[s*(length+.16),y+.659,depth+.14,.051]],honey,6,8)
  }
  if(slate||shape==='hip'){
   const k=slate?.16:.106
   for(const s of sides)m.at(T(s*length*.451,y+rise*k,depth*(slate?.892:.799)),()=>dormer(m,1.373,1.126,2.788,p,plot))
   if(i===0)m.at(T(0,y+rise*(k+.064),depth*(slate?.904:.828)),()=>dormer(m,1.732,1.423,2.856,p,plot))
  }
 })
 if(keel){
  const z=b*.537
  m.tube([[0,y+.497,z,.218],[0,y+rise,z,.17],[0,y+rise+2.208,z,.067]],post,6,9)
  flag(m,0,y+rise+1.93,z+.092,1.391,1.748,cloth)
 }
 if(crystal)m.at(T(0,y+rise-.473,0),()=>{
  m.loft([[0,1.192],[.422,1.181],[1.545,.993]],12,'22684e',6,{u:3})
  for(let i=0;i<8;i++)m.at(Y(i*PI/4),()=>casement(m,0,.562,1.083,.277,.575,'bower','adffb1'))
  m.at(T(0,1.502,0),()=>onion(m,1.531,2.407,'78b789',8,8))
 })
 if(plot==='key')m.at(T(room.w*.323,y+rise*.49,-room.d*.261),()=>{
  m.loft([[-1,.967],[2.85,.812],[2.971,1.12],[3.269,1.161]],10,p.plaster,4,{courses:[.403,.399]})
  for(let i=0;i<5;i++)m.at(Y(i*TAU/5),()=>casement(m,0,1.199,.866,.319,.746,'fort',p.light))
  m.at(T(0,3.257,0),()=>onion(m,1.452,3.75,p.tile))
 })
}

function workshop(m,room,p){
 const {shape}=room,{y,w,d}=roofPlan(room)
 const {post,plaster,cloth}=p
 const observatory=shape==='observatory',watch=shape==='parapet'
 for(const [k,h,x,c] of [[-.101,.11,.23,post],[.08,.42,.34,plaster],[.38,.529,.15,watch?chalk:gilt]]){
  m.timber(0,y+k+x*.5,0,w+2*h,x,d+2*h,c,c===gilt?12:4,.137)
 }
 m.timber(0,y+.39,0,w,.136,d,dye(plaster,.803),4)
 for(let i=0;i<4;i++)m.at(Y(i*PI*.5),()=>{
  const length=i%2?d:w,b=(i%2?w:d)*.5
  const n=ceil(length/1.351)
  for(let j=0;j<n;j++){
   const x=length*((j+.5)/n-.5)
   m.timber(x,y-.246,b+.222,.218,.647,.532,post)
   if(watch){
    m.loft([[0,.327],[.153,.366],[.696,.397],[.79,.335]].map(([h,r])=>[h+y+.493,r,.293,x,b+.16]),8,plaster,4,{power:.264,phase:PI/8,smooth:false})
    m.timber(x,y+1.219,b+.22,.753,.13,.688,chalk,4)
   }
  }
  m.timber(0,y+.601,b+.261,length+1.026,.251,.511,post)
  if(i===0&&watch)for(const s of sides)flag(m,length*.38*s,y+.937,b+.652,1.356,3.841,cloth)
 })
 if(watch)m.at(T(0,y,-.185*d),()=>{
  m.loft([[.432,2.32],[.812,2.46],[1.02,2.214],[3.537,2.092],[3.881,2.392]],10,'eaca97',4,{courses:[.39,.364]})
  for(let i=0;i<10;i++)m.at(Y(i*TAU/10),()=>casement(m,0,1.406,2.103,.291,.93,'fort','ffb947'))
  for(const h of [1,3.5])m.loft([[h,2.24],[h+.151,2.272]],10,walnut,6,{u:3})
  m.at(T(0,3.792,0),()=>onion(m,2.74,2.76,'bf5135',9,10))
 })
 if(observatory){
  const r=min(w,d)*.406
  m.loft([[y+.387,r],[y+.601,r*1.04],[y+1.861,r],[y+1.997,r*1.033]],28,'53537b',4,{courses:[.333,.4]})
  for(let i=0;i<18;i++)m.at(Y(i*TAU/18),()=>{
   casement(m,0,y+.766,r*1.019,.299,.416,'dome',p.light)
  })
  const profile=Array.from({length:13},(_,i)=>[y+1.976+4.05*sin(i*PI/24),Math.max(.09,r*cos(i*PI/24))])
  m.loft(profile,36,'4094bf',8,{u:10,v:2.774})
  for(let j=0;j<12;j++)m.at(Y(j*TAU/12),()=>{
   m.tube(profile.map(([h,u])=>[0,h,u,.084]),gilt,12,7)
   gem(m,0,y+3.1,r*.97,.114,'8efffa')
  })
  for(const h of [.64,1.941])m.loft([[y+h,r],[y+h+.067,r*1.075],[y+h+.21,r*1.045]],28,gilt,12)
  m.at(T(0,y+7.128,0),()=>{
   m.timber(0,-.693,0,.18,2.316,.18,gilt,12)
   for(let j=0;j<3;j++)m.at(chain(Y(j*1.047),X(.529+j*.492)),()=>m.loop(0,0,0,1.542,.061,gilt,12,40))
   gem(m,0,0,0,.592,'85ceee')
  })
  // An equatorial telescope projects from a circular copper bearing.
  m.at(chain(T(0,y+2.712,0),Y(.71),X(1.11)),()=>{
   m.loft([[2.734,.788],[4.12,.561],[7.1,.469],[7.341,.54]],14,'503863',13,{v:2})
   for(const [l,u] of [[3.861,.761],[4.31,.602],[5.06,.573],[6.88,.587],[7.241,.616]])m.loft([[l-.107,u],[l,u+.093],[l+.092,u]],14,gilt,12)
   m.loft([[7.337,.499],[7.401,.41],[7.437,.156]],16,'87dcff',-2)
  })
 }
 if(!watch&&!observatory)for(const [x,z,r,h] of stacks)m.at(T(w*x,y,z*d),()=>{
  m.loft([[.316,r*1.26],[1.02,r*1.088],[h-.741,r*.697],[h-.432,r*.726],[h-.322,r*.937],[h,r*.878]],14,'b0644d',4,{courses:[.536,.409]})
  for(const t of [.22,.639,.847]){
   const b=r*(1.189-.484*t)
   m.loft([[h*t,b],[h*t+.086,b+.098],[h*t+.235,b]],14,iron,13)
   for(let i=0;i<7;i++)m.at(Y(i*TAU/7),()=>gem(m,0,h*t+.124,b+.074,.076,honey))
  }
  m.loft([[h-.062,.776*r],[h+.021,.708*r]],12,'ff822a',-2)
 })
}

// The last storey of the inn is jettied over the public room. Set the
// balcony above the deep sunblind and meet the right-hand return with
// a bay of leaded windows instead of repeating another flat gable.
function tinCup(m,room,p){
 const {w,d,y,b,rise,curve}=roofPlan(room)
 const base=room.ceiling
 const a=w/2,u=d/2
 for(let i=0;i<4;i++)m.at(Y(i*PI*.5),()=>{
  const length=i%2?d:w,z=i%2?a:u
  for(const s of sides){
   for(const t of [.156,.381]){
    m.timber(length*t*s,base+1.24,z+.05,.162,2.553,.154,p.post)
   }
   m.beam([s*.381*length,base,z+.075],[s*(length*.5-.127),base+1.54,z+.064],.163,.161,p.post)
   m.beam([s*.381*length,y,z+.064],[s*(length*.5-.127),base+1.54,z+.074],.163,.161,p.post)
   planterBox(m,s*length*.282,base+.389,z+.261,1.56,'ec4651')
   m.timber(s*(length*.5-.167),base+.467,z+.028,.407,.162,.232,honey)
  }
  m.timber(0,base+2.274,z+.066,length,.146,.171,p.post)
  if(i===0){
   awning(m,0,base+2.312,z+.081,a*.931,1.007,p.cloth,11)
   planterBox(m,0,base+.856,z+1.107,3.682,'fc5c6e')
  }
 })
 // A copper tankard above the bay, read from as far as the bridge.
 m.at(T(0,y+rise*.303,u+.351),()=>{
  m.at(X(PI/2),()=>m.loft([[-.371,1.217],[-.04,1.239],[.046,1.172],[.09,1.139]],24,p.cloth,15))
  for(const r of [1.124,1.226])m.loop(0,0,.079,r,.052,gilt,12,32)
  m.at(chain(T(0,0,.153),S(1.59)),()=>mark(m,'cup'))
 })
 for(const s of sides)for(const t of sides){
  m.at(chain(T(s*(a-.04),curve(s,.848,0)[1]-.071,t*.247*d),Y(s*PI/2)),()=>dormer(m,1.836,1.369,2.953,p,'cup'))
 }
 // Two rows of baked coping tiles gather under the central ridge.
 for(const s of sides){
  const [x,h]=curve(1,.284,s)
  m.tube([[s*x,h-.071,b,.166],[s*x*.69,h+.861,b+.026,.16],[0,h+1.437,b+.116,.135],[-s*.366,h+1.603,b+.213,.086]],p.post,6,8)
 }
}

function stag(m,room,p){
 const {y,w,d,rise,b}=roofPlan(room)
 // Carved antlers join the converging bargeboards above the longhouse.
 m.at(T(0,y+rise-.585,b+.022),()=>{
  m.loft([[-.176,.126,.31,0,.471],[.251,.436,.671,0,.206],[.716,.32,.438],[.864,.194,.207]],10,oak,6,{power:.72})
  for(const s of sides){
   const antler=[ [.149,.519,.015,.152],[.46,.717,.038,.147],[.829,.847,.134,.125],[1.271,1.073,.218,.092],[1.662,1.557,.289,.076],[1.692,2.041,.261,.016] ]
   m.tube(antler.map(([x,y,z,r])=>[x*s,y,z,r]),chalk,5,8)
   for(let j=1;j<=3;j++){
    const [x,y,z]=antler[j]
    m.tube([[x*s,y,z,.086],[(x+.091)*s,y+.446,z+.051,.057],[(x+.058)*s,y+.762,z+.149,.009]],chalk,5,7)
   }
   gem(m,s*.286,.357,.68,.076,heart)
   flag(m,s*w*.321,y*.016-.55*rise+.73,-.193,1.211,3.451,p.cloth)
  }
 })
}

// Gabled roofs keep their traditional profile under new carved
// fittings. Other schools own the complete upper silhouette.
export function schoolRoof(m,room,p){
 if(!room.plot)return false
 if(courses(room.shape)){swept(m,room,p);return true}
 if(['parapet','foundry','observatory'].includes(room.shape)){workshop(m,room,p);return true}
 if(room.plot==='cup')tinCup(m,room,p)
 if(room.plot==='fletchers')stag(m,room,p)
 return false
}
