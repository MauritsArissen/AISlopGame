// Give the settlements a recognisable skyline even when the map is closed.
// Alternate towers stay inside the original stone plinths at foot level.
import {Mesh,dye} from '../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI} from '../render/math.mjs'
import {emblem,gem,gilt,edge,dark} from '../models/regalia.mjs'
import {bell,flag,lamp,wood,oak,stone,steel} from './structures.mjs'
import {hewn,brace,drum,masonry,portal,mix} from './masonry.mjs'
const {cos,sin,abs}=Math
const sides=[-1,1]
const chalk='f2dac2',slate='56718b',midnight='222b45',brass='c3873a'
const colors={sleet:'36568b',firn:'357c8a',penny:'8c352c',rookery:'1a6579',kettle:'36649e',moss:'722580',marsh:'973633',
  cross:'b56523',frost:'274375',kiln:'bf5526',lantern:'176c77',tide:'26478e',veil:'6a3783',crown:'783948',watch:'2b4384'}
export function district([kind,x,z],towns){
 if(['gate','ruin','stall','well'].includes(kind))return ''
 const town=towns.find(o=>Math.hypot(x-o.x,z-o.z)<o.r+5)
 if(town?.id==='haven')return ''
 if(!town)return kind==='tower'?'watch':''
 return town.id
}
function around(m,n,draw,phase=0){
 for(let i=0;i<n;i++)m.at(Y(i*TAU/n+phase),()=>draw(i))
}
function slit(m,r,y,w,h,lit='ffb149'){
 m.at(T(0,y,r),()=>{
  m.timber(0,0,0,w+.22,h+.26,.225,steel,4)
  m.timber(0,.01,.129,w,h,.064,lit,-2)
  m.timber(0,-h*.5-.073,.066,w+.38,.176,.393,chalk,4)
  m.timber(0,0,.187,.055,h,.057,brass,12)
  m.timber(0,h*.21,.19,w,.074,.059,brass,12)
  m.relief([[-w*.78,h*.5+.09,.15],[0,h*.5+w*.52,.14],[w*.78,h*.5+.09,.15]],.25,stone,4)
 })
}
function foundation(m,r,h,tint){
 m.loft([[-1.85,r-.052],[.27,r-.052],[.924,r*.859],[h-.2,r*.799],[h,r*.868]],16,tint,4,{u:7,v:h*.52})
 const wall=y=>y<.27?r-.052:y<.924?r*mix(.98,.859,(y-.27)/.654):r*mix(.859,.799,(y-.924)/(h-1.124))
 drum(m,wall,-.58,.86,tint,{high:.48,wide:.98,proud:.16,seed:r})
 drum(m,wall,1.3,h-.62,tint,{high:.5,wide:.86,proud:.07,keep:.42,seed:h})
 drum(m,()=>r*.86,h-.5,h+.02,dye(tint,1.12),{high:.5,wide:.8,proud:.2,seed:h+2})
 for(const [y,w] of [[.62,r*.98],[1.04,r*.903],[h-.38,r*.885],[h,r*.97]]){
  m.loft([[y-.178,w-.184],[y-.08,w],[y+.133,w],[y+.191,w-.067]],16,stone,4,{u:6})
 }
 around(m,4,i=>{
  m.timber(0,2.1,r*.8,.52,4.4,.7,'8b8580',4)
  masonry(m,-.37,.37,-.4,4.2,r*.838+.33,.13,stone,{high:.47,wide:.6,seed:i,back:false})
  m.timber(0,4.33,r*.87,.88,.24,1.04,chalk,4)
  if(i%2===0)lamp(m,0,3.456,r*1.03,1.13)
 },PI*.25)
 around(m,4,i=>i%2?slit(m,r*.831,2.946,.474,1.446):portal(m,.66,1.5,r*.86+.08,dye(tint,1.05)))
}
function gallery(m,y,r,sides,post,metal=false){
 const rail=metal?brass:oak,mat=metal?12:6
 m.loft([[y-.24,r-.51],[y-.146,r+.154],[y+.151,r+.16]],sides,post,mat,{u:r*3,smooth:false,phase:PI/sides})
 around(m,sides,i=>{
  const x=r*sin(PI/sides),z=r*cos(PI/sides)
  m.timber(x,y+.581,z,.146,1.136,.146,post,mat)
  m.timber(0,y+1.046,z,x*2+.073,.173,.166,rail,mat)
  m.beam([x*.643,y-1.526,z*.613],[x,y-.158,z],.234,.23,post,mat)
  for(const s of [-1,1])m.beam([s*x*.925,y+.185,z],[0,y+1.03,z],.092,.096,rail,mat)
  if(i%2===1)gem(m,x,y+1.257,z,.118,gilt)
 })
}
function canopy(m,y,r,h,cloth,material=15){
 const knots=[[0,1.02],[.095,.91],[.27,.64],[.58,.315],[.91,.132],[1,.071]]
 m.loft(knots.map(([a,b])=>[y+a*h,r*b]),14,cloth,material,{u:4,v:2,smooth:false})
 around(m,14,i=>{
  m.tube(knots.map(([a,b])=>[0,y+a*h,b*r+.035,.067*(1-.451*a)]),i%2?edge:brass,12,5)
  if(i%2===0)gem(m,0,y-.139,r*1.019,.156,gilt,1.77)
 })
 for(const [offset,w] of [[0,1.025],[.09,.931],[.84,.184]])m.loft([[y+h*offset-.09,w*r],[y+h*offset+.053,w*r+.024]],14,gilt,12)
 m.loft([[y+h-.14,.177],[y+h+.128,.247],[y+h+.837,.041]],9,brass,12)
}
function watch(m,cloth){
 foundation(m,2.44,4.44,'b6adb0')
 const h=10.4
 for(const s of sides)for(const d of sides){
  const a=[s*1.65,4.16,d*1.65],b=[s*1.27,h,d*1.27]
  hewn(m,[a,b],.52,.52,wood,{seed:s+d*2})
  hewn(m,[[s*1.62,4.39,d*1.62],[-s*1.33,h-1.377,d*1.33]],.3,.25,oak)
 }
 around(m,4,()=>{
  for(const s of sides){
   hewn(m,[[s*1.54,4.28,1.57],[-s*1.28,h-.44,1.28]],.25,.23,oak)
   m.timber(s*1.812,h+1.339,1.817,.21,3.176,.21,wood)
  }
  m.timber(0,h-.3,1.391,3.215,.26,.282,wood)
  flag(m,0,h-.257,1.718,1.21,2.37,cloth)
  lamp(m,1.827,h+1.977,2.099,1.3)
 })
 gallery(m,h,3.46,8,wood)
 bell(m,0,h+1.954,0,.895)
 canopy(m,h+2.713,3.866,3.493,cloth)
 m.tube([[0,h+6.37,0,.134],[0,h+8.415,0,.078]],wood)
 m.wind=.59
 m.face([0,h+7.109,0],[2.5,h+7.85,.158],[1.1,h+8.085,.06],[0,h+8.288,0],cloth,15)
 m.wind=0
}
function lighthouse(m,cloth){
 foundation(m,2.91,6.65,'dedbd1')
 m.loft([[6.72,2.423],[11.897,1.967],[12.32,2.562]],16,'ffedd7',5,{u:5,v:2})
 for(const y of [6.8,9.78]){
  const r=2.477-.087*(y-6.8)
  m.loft([[y,r],[y+.81,r-.057]],16,cloth,15,{u:5})
  for(const d of [0,.83])m.loft([[y+d-.038,r-d*.07],[y+d+.048,r-d*.07]],16,brass,12)
 }
 around(m,6,()=>slit(m,2.205,8.739,.295,1.32))
 gallery(m,12.49,3.25,12,steel,true)
 m.loft([[12.633,1.92],[13.288,2.21],[15.693,2.21],[16.024,2.521]],12,steel,13)
 m.loft([[13.286,2.247],[14.49,2.27],[15.596,2.215]],12,'ffce67',-2,{smooth:false})
 around(m,12,i=>{
  m.timber(0,14.479,2.22,.136,3.124,.187,steel,13)
  if(i%3===0)flag(m,0,12.386,3.49,1.34,2.593,cloth)
 })
 for(const y of [13.3,14.13,15.596])m.loft([[y-.064,2.359],[y+.083,2.361]],12,gilt,12)
 canopy(m,15.926,2.96,2.63,'cf6b39',12)
}
function dovecote(m,cloth){
 foundation(m,2.851,5.397,'e4c9a6')
 m.loft([[5.12,2.15],[5.532,2.961],[10.824,2.982],[11.2,2.797]],12,'fff4d8',5,{u:6,v:3})
 around(m,12,()=>m.timber(0,8.222,2.969,.162,5.861,.187,wood))
 for(let i=0;i<3;i++){
  const y=5.478+i*1.737
  m.loft([[y,3.022],[y+.174,3.341],[y+.289,3.166]],12,i===2?brass:oak,6,{u:5})
  around(m,12,j=>{
   m.at(T(0,y+.747,2.904),()=>{
    m.relief([[-.396,-.51],[.396,-.51],[.396,.25],[.286,.447],[0,.54],[-.284,.447],[-.396,.25]],.197,midnight,14)
    m.timber(0,-.469,.197,1.082,.139,.876,oak)
    for(const s of sides)m.beam([0,.676,.1],[.55*s,.314,.1],.126,.196,cloth,15)
    if((i*3+j)%5===0){
     m.loft([[-.395,.096,.135,0,.428],[-.245,.164,.222,0,.464],[-.024,.103,.119,0,.505],[.091,.128,.139,0,.527],[.18,.042,.054,0,.546]],8,j%2?'f5ebcc':'a3b5ce',14)
     m.tube([[0,.05,.611,.07],[0,.026,.809,.01]],gilt,12,5)
     for(const s of sides)gem(m,.095*s,.104,.607,.022,dark)
    }
   })
  },PI/12)
 }
 canopy(m,10.869,3.713,3.546,cloth)
 m.loft([[14.327,.682],[14.524,.97],[15.758,.851]],8,chalk,5)
 around(m,4,()=>slit(m,.849,15.064,.29,.581))
 canopy(m,15.731,1.342,2.827,'b04430')
}
function observatory(m,cloth){
 foundation(m,2.94,8.2,'bcc4d3')
 gallery(m,8.37,3.456,12,slate,true)
 m.loft([[8.52,2.61],[12.38,2.609],[12.61,2.88]],12,cloth,15,{u:3,v:1})
 around(m,4,()=>{
  m.at(T(0,10.601,2.749),()=>{
   m.at(X(PI*.5),()=>m.loft([[-.087,1.461],[.223,1.469]],24,midnight,14))
   for(const r of [.88,1.34,1.52])m.loop(0,0,.269,r,.061,brass,12,24)
   for(let j=0;j<12;j++)m.at(Z(PI*j/6),()=>m.timber(0,1.106,.299,.1,j%3===0?.34:.17,.083,edge,12))
   m.beam([-.56,-.39,.356],[.984,.676,.356],.108,.099,gilt,12)
   m.beam([0,0,.391],[-.575,.936,.391],.123,.111,gilt,12)
   gem(m,0,0,.433,.192,'73fbfe')
  })
 })
 m.loft([[12.492,2.955],[12.653,3.31],[12.996,3.081],[13.124,2.698]],16,stone,4)
 m.at(T(0,15.763,0),()=>{
  for(const [x,y,z,r] of [[0,0,0,3.211],[.82,-.5,-.563,2.88],[1.384,.628,.138,2.576],[.297,-.817,0,2.213]]){
   m.at(chain(Y(y),Z(z),X(x)),()=>{
    m.loop(0,0,0,r,.119,brass,12,36)
    for(let i=0;i<7;i++)gem(m,cos(TAU*i/7)*r,sin(TAU*i/7)*r,0,.18,i%3?'f39942':'82edff')
   })
  }
  m.loft([[-2.08,.065],[-1.669,.356],[-.541,.766],[0,.877],[.541,.766],[1.669,.356],[2.08,.065]],10,'91ddfa',-2)
  for(const s of sides)m.timber(0,2.973*s,0,.238,2.584,.254,brass,12)
  emblem(m,0,4.23,0,.869,gilt,'cafffc')
 })
}


function furnace(m,cloth){
 foundation(m,2.878,6.11,'af7b69')
 m.loft([[6.1,2.55],[7.09,2.93],[7.74,2.51],[10.16,2.426],[11.3,1.44],[14.93,1.09],[15.27,1.446],[15.812,1.413]],14,'dc9b7c',4,{u:5,v:5,cap:false})
 for(const [y,w] of [[6.78,2.97],[7.617,2.89],[9.981,2.462],[11.46,1.575],[14.574,1.307],[15.705,1.562]]){
  m.loft([[y-.157,w-.068],[y-.07,w+.071],[y+.149,w]],14,steel,13)
 }
 around(m,7,i=>{
  m.tube([[0,5.627,2.333,.352],[0,6.135,3.349,.293],[0,7.166,3.564,.293],[0,9.034,3.564,.311],[0,9.716,3.348,.282],[0,11.284,1.257,.229]],'c97435',12,9)
  for(const y of [7.03,8.94])m.at(T(0,y,3.564),()=>m.loft([[-.169,.335],[-.117,.414],[.104,.418],[.157,.326]],9,steel,13))
  if(i%2===0)flag(m,0,6.219,3.642,1.376,2.481,cloth)
 })
 around(m,7,()=>slit(m,2.455,8.884,.727,1.38,'ff7e22'),PI/7)
 m.loft([[15.53,1.348],[15.967,.9],[16.36,.497],[16.732,.124]],10,'ff9220',-2)
 for(let i=0;i<8;i++){
  const c=cos(i*2.39),s=sin(i*2.39),h=1.09+.429*s
  m.wind=.26
  m.tube([[c*.689,15.77,s*.689,.373],[c*.813,16+h*.297,s*.67,.271],[c*.457+.25,16+h,s*.383,.012]],i%2?'f66013':'ffcb44',-2,6)
 }
 m.wind=0
}
function cap(m,y,r,c){
 const bend=(p,t)=>[p[0],p[1]+r*(.042*sin(4*t)+.028*cos(7*t)),p[2]]
 m.at(T(0,y,0),()=>{
  m.loft([[0,r*.18],[.16*r,.66*r],[.19*r,.97*r],[.26*r,1.04*r]],32,'e1a777',14,{warp:bend})
  m.loft([[.24*r,r*1.042],[.35*r,.979*r],[.59*r,.738*r],[.744*r,.46*r],[.815*r,.093*r]],32,c,15,{warp:bend,shade:(c,j)=>dye(c,.865+j*.091)})
  around(m,16,i=>{
   const t=i*TAU/16,off=r*(.042*sin(4*t)+.028*cos(7*t))
   m.tube([[0,-.071,r*.263,.092],[0,r*.119+off,r*.68,.066],[0,r*.192+off,r*.94,.061]],'ffdca8',14,5)
   m.at(chain(T(0,.492*r+off,.841*r),X(.76)),()=>{
    const s=i%2?.077:.105
    m.loft([[-.11,r*s*1.09],[.038,r*s],[.111,r*s*.33]],8,'f9d7af',14)
   })
   if(i%2===1){
    const drop=r*(.16+.11*cos(i*.736))
    m.tube([[0,r*.176+off,r*.931,.031],[0,off-drop,r*.931,.025]],brass,12,5)
    gem(m,0,off-drop-.139,r*.931,.156,'a2f9f8',1.795)
   }
  })
 })
}
function bower(m,cloth){
 m.loft([[-1,2.72],[.221,2.88],[1.49,2.17],[4.327,2.06,2.01,-.363,.171],[8.467,1.687,1.713,.117,.127],[10.773,2.47]],16,'83543c',6,{u:5,v:4})
 around(m,8,i=>{
  const k=.168*cos(2*i)
  m.tube([[0,-.32,2.503,.53],[0,1.376,1.986,.343],[.262,3.221,1.822,.234],[.893,5.934,1.39,.297],[1.044,7.696,1.614,.23],[1.39,9.562,2.437,.34]],i%2?'c68753':'956343',6)
  m.at(T(.32,0,-.028),()=>slit(m,1.964,4.016+k,.348,1.72,'7feae4'))
 })
 gallery(m,9.432,3.57,12,wood)
 m.loft([[9.49,2.655],[11.458,2.507],[12.279,2.689]],12,cloth,15)
 around(m,8,()=>slit(m,2.574,10.956,.635,1.25,'ffe783'))
 cap(m,11.813,5.741,cloth)
 for(const s of sides)m.at(chain(T(s*2.515,6.657,0),Z(-s*.189)),()=>cap(m,0,2.452,'ba4a6e'))
}
const towerForms={watch,marsh:watch,rookery:dovecote,frost:observatory,kettle:observatory,kiln:furnace,
 lantern:lighthouse,tide:lighthouse,crown:lighthouse,veil:bower}
export function localTower(id){
 const fn=towerForms[id]
 if(!fn)return
 const m=new Mesh()
 fn(m,colors[id])
 return m
}

function wing(m,x,y,z,cloth){
 for(const s of sides)m.at(T(x,y,z),()=>{
  for(let j=0;j<4;j++)m.at(chain(T(.475*s,-.05,-.03),Z(s*(.161+.169*j))),()=>{
   let w=.664+.102*j
   m.relief([[0,-.116],[s*w*.739,-.064],[s*w,.154],[s*w*.413,.113],[0,.058]],.083,j%2?edge:'ffeec5',14)
  })
 })
 m.timber(x,y,z,1.194,.786,.158,'f7c169',14)
 m.relief([[x-.584,y+.384,z+.089],[x+.582,y+.383,z+.089],[x,y-.14,z+.112]],.016,'ffeaad',14)
 m.loop(x,y,z+.118,.135,.04,cloth,15,12)
 gem(m,x,y,z+.114,.121,'af392d')
}
function goose(m,x,y,z,k){
 m.at(chain(T(x,y,z),S(k)),()=>{
  m.timber(0,-.779,0,.104,1.84,.104,brass,12)
  m.timber(0,-.379,0,2.64,.077,.07,gilt,12)
  for(const s of sides)m.relief([[s*1.202,-.222],[s*1.481,-.383],[s*1.182,-.516]],.076,brass,12)
  m.loft([[-.238,.131,.074],[-.094,.559,.245],[.156,.672,.279,.049],[.312,.493,.194],[.39,.216,.072]],10,gilt,12)
  m.tube([[-.376,.138,0,.218],[-.521,.542,0,.123],[-.481,.923,0,.119],[-.584,1.047,0,.2],[-.77,1.017,0,.147],[-1.126,.942,0,.031]],gilt,12)
  for(const s of sides) {
   gem(m,-.669,1.099,.161*s,.046,dark)
   for(let j=0;j<4;j++)m.at(chain(T(-.126,.102,.164*s),Z(.129+j*.186)),()=>{
    m.relief([[0,-.073],[.556,-.05],[.948,.033],[.535,.113],[0,.119]],.078,j%2?'edb850':'e39433',12)
   })
  }
 })
}
// Eaves carry a deep snow lip following the actual roof profile.
function drifts(m,width,depth,y,rise){
 const w=width*.5+.79,d=depth*.5+.73
 for(const s of sides){
  const at=(k,z,i)=>[s*w*k,y+rise*(1-k*1.36+.36*k*k)+.196*(z/d)**2+.184*k**4+.127+.046*cos(i*2.34),z]
  for(let j=0;j<13;j++){
   const a=d*(j/6.5-1),b=d*((j+1)/6.5-1)
   for(let i=0;i<7;i++){
    const start=v=>.152+.081*sin(v*1.19)+.043*sin(v*2.86)
    const p=(n,z,v)=>at(start(v)+(1.016-start(v))*n/7,z,v)
    const quad=[p(i,a,j),p(i,b,j+1),p(i+1,b,j+1),p(i+1,a,j)]
    if(s<0)quad.reverse()
    m.face(...quad,'ebfaff',-1,1,1,[s*.46,.89,0])
   }
   const [x,h,z]=at(1,b,j+1)
   if(j%3!==1)m.tube([[x,h-.063,z,.101],[x,h-.366-.193*sin(j*6.67),z,.051],[x,h-.659-.264*sin(j*6.67),z,.006]],'cbeafa',-1,5)
  }
  m.tube(Array.from({length:14},(_,j)=>[...at(1,d*(j/6.5-1),j),.221+.056*sin(j*1.387)]),'d7ecff',-1,8)
 }
}
function garden(m,x,z,tint){
 m.timber(x,.888,z,.995,.336,.441,wood)
 m.timber(x,1.026,z,1.123,.094,.526,oak)
 for(let i=-2;i<=2;i++){
  const u=x+i*.178,h=1.154+cos(i*4.672)*.066
  m.tube([[u,.994,z,.087],[u,h-.021,z+.081,.167],[u+.043,h+.119,z+.134,.034]],i%2?'48731b':'79a12d',14,5)
  m.at(T(u,h+.072,z+.173),()=>m.loft([[-.088,.043],[.015,.116],[.068,.068]],6,i%2?tint:'f9bf4c',15))
 }
}
export function trim(spec,id){
 const [kind,,,,w,d]=spec,cloth=colors[id]
 if(!cloth)return
 const m=new Mesh()
 if(kind==='mill'){
  if(id==='penny'){
   goose(m,0,14.206,0,1.38)
   around(m,4,()=>flag(m,0,7.5,2.908,1.41,2.,cloth),PI*.25)
  }else if(id==='moss')cap(m,9.512,3.776,cloth)
  else return
  return m
 }
 if(!['house','inn','forge'].includes(kind))return
 const levels=kind==='inn'?2:1,span=w+.52*(levels-1),depth=d+.52*(levels-1)
 const y=levels*3.18+.08,peak=y+w*.437
 if(id==='kettle'||id==='frost')drifts(m,span,depth,y,w*.437)
 if(id==='penny')goose(m,0,peak+.937,depth*.339,.88)
 const front=depth/2
 if(id==='moss'||id==='veil'){
  for(const s of sides) {
   m.tube([[s*(span*.49),-.631,front,.354],[s*span*.429,2.174,front+.16,.223],[s*span*.367,y+.11,front+.22,.176],[s*span*.24,y+.67,front+.579,.094]],'995137',6)
   m.at(T(s*span*.413,y+.056,front+.24),()=>cap(m,0,1.49,s<0?cloth:'44568a'))
  }
 }
 if(id==='rookery')wing(m,0,2.99,front+.654,cloth)
 else if(['tide','crown','lantern','marsh','kiln'].includes(id)){
  for(const s of sides){
   flag(m,s*span*.426,y+.121,front+.49,.776,1.886,cloth)
   lamp(m,s*span*.43,2.64,front+.61,.936)
  }
 }
 if(['penny','cross','moss','veil','rookery'].includes(id)){
  for(const s of sides)garden(m,w*s*.314,d/2+.386,cloth)
 }
 if(!m.idx.length)return
 return m
}
