// An open stair has very different silhouettes from the street and on
// the landing. The side profile, nosing, balusters and corner returns
// all follow the same rise and run as the movement model.
import {Mesh,dye} from '../render/mesh.mjs'
import {T,X,Y,Z,chain,TAU,PI} from '../render/math.mjs'
import {arcade,rose,sides,oak,walnut,heart,honey,gilt,steel,chalk,linen} from './joinery.mjs'
import {lamp,bell} from './structures.mjs'
import {gem} from '../models/regalia.mjs'
import {displays} from '../../../shared/world.mjs'
const {cos,sin,ceil,round,min}=Math
const teal='197783',bronze='925329',wine='8e1538',mint='7eca9e'
const trim={
 rose:{stone:'ae8c79',wall:'875f5d',lid:'e1c4a0',paint:wine,tex:4},
 arbor:{stone:walnut,wall:heart,lid:oak,paint:'278881',tex:6},
 silk:{stone:'d49351',wall:'ac6744',lid:'f5c27e',paint:teal,tex:4}
}
function stile(m,t,x,y,z,h,first){
 const {stone,lid,paint,tex}=trim[t.town],tree=t.town==='arbor'
 m.at(T(x,y,z),()=>{
  if(tree){
   m.tube([[.027,-.179,0,.112],[-.016,.26,.033,.078],[.018,h-.133,-.031,.057],[0,h+.083,0,.088]],oak,6,7)
   m.tube([[.014,h*.47,.012,.026],[-.064,h-.102,.152,.036],[.022,h+.15,.207,.007]],mint,7,5)
  }else{
   m.loft([[-.103,.159],[.119,.151],[.181,.103],[h*.52,.082],[h-.191,.099],[h-.14,.138],[h+.024,.128],[h+.104,.068]],8,lid,tex,
    {power:.51,phase:PI/8,smooth:false,shade:(c,j)=>dye(j===3?stone:c,j%3===0?.81:1)})
  }
  m.loft([[h-.062,.103],[h-.011,.139],[h+.061,.113]],8,gilt,12)
  if(first){
   m.tube([[0,h,0,.114],[.012,h+.563,.053,.085],[-.008,h+.717,0,.135],[0,h+.831,0,.119]],stone,tex,8)
   m.loft([[h+.63,.132],[h+.695,.176],[h+.811,.137]],8,gilt,12)
   lamp(m,0,h+1.106,0,.961)
   m.loop(0,h+1.197,0,.351,.034,paint,15,12,1.581)
  }
 })
}

function rail(m,t,from,to,h,stairs=false){
 const {paint}=trim[t.town],tree=t.town==='arbor'
 const n=ceil(Math.hypot(to[0]-from[0],to[2]-from[2])/(stairs?1.708:1.946))
 const p=(u,off=0)=>from.map((x,j)=>x+(to[j]-x)*u+(j===1?off:0))
 for(let i=0;i<=n;i++)stile(m,t,...p(i/n),h,stairs&&!i)
 for(let i=0;i<n;i++){
  const a=i/n,b=(i+1)/n,c=(a+b)/2
  if(tree){
   for(const k of [.61,1])m.tube([[...p(a,k*h),.039],[...p(c,k*h-.145),.032],[...p(b,k*h),.044]],linen,15,5)
   m.tube([[...p(c,h-.145),.026],[...p(c,h*.61-.145),.024],[...p(c,.216),.016]],honey,6,5)
   if(!(i%2))gem(m,...p(c,.21),.074,mint)
  }else{
   m.beam(p(a,h-.043),p(b,h-.043),.128,.117,paint,15)
   m.beam(p(a,h+.017),p(b,h+.017),.107,.046,gilt,12)
   m.beam(p(a,.209),p(b,.209),.074,.071,bronze,12)
   const draw=(u,y,v,z)=>m.tube([[...p(u,y),.027],[...p(v,z),.027]],gilt,12,5)
   for(const u of [a,b]){
    draw(u,h*.55,c,.23)
    draw(u,h*.55,c,h-.087)
   }
  }
 }
}

// The ribs of the lower treetop walks are grown and trained around
// the dark heartwood. Bright young tips hold the light.
function root(m,h,w){
 m.tube([[-.163,-.54,-.281,.458],[.137,.248,.082,.362],[.275,h*.409,-.048,.227],
  [-.054,h*.678,-.017,.278],[-.14,h-.426,.105,.142],[-.401,h-.041,.076,.114]],'9c6741',7,8)
 for(const s of sides){
  m.tube([[.132,h*.39,-.147,.162],[s*w*.178,h*.692,.04,.135],[s*w*.344,h*.84,.054,.152],[s*w*.45,h-.106,.03,.067]],oak,7,7)
  const n=ceil(h*.781)
  for(let i=0;i<n;i++)m.card(.282*s+.16*sin(i*1.63),h-.274-i*.493,.075,.579,1.03,i*.502,.221,-s*.441,16,dye(mint,1-i*.083),.46)
 }
}
function recess(m,t,h,w){
 const tree=t.town==='arbor',sun=t.town==='silk'
 const {paint,stone,wall,lid}=trim[t.town]
 if(tree){root(m,h,w);return}
 const a=w*.359,j=h*.427,u=min(h*.31,w*.47)
 // Deep painted reveals behind fluted jambs and alternating voussoirs.
 const path=[[-a,-.06,.029],[a,-.06,.029]]
 for(let k=0;k<=14;k++){
  const b=k*PI/14
  path.push([cos(b)*a,j+sin(b)*u,.039])
 }
 m.relief(path,.067,dye(wall,.626),4)
 arcade(m,a,j,u,.172,.19,.157,dye(lid,.954),4,11)
 for(const s of sides){
  m.loft([[-.18,.214],[.215,.186],[.265,.129],[j-.184,.113],[j-.103,.195],[j+.043,.178]].map(([y,r])=>[y,r,r,(a+.08)*s,.079]),8,stone,4,{phase:PI/8,power:sun?.719:.276,smooth:false})
 }
 if(sun){
  for(const s of sides){
   const b=s*w*.193
   m.relief([[0,.19,.088],[b,j*.69,.086],[s*w*.087,j+u*.318,.088],[0,j+u*.829,.086]],.061,paint,15)
  }
  rose(m,0,j,.092,w*.138,lid,gilt,8)
 }else{
  m.relief([[0,j*.366,.09],[w*.156,j*.681,.09],[w*.201,j+u*.253,.09],[0,j+u*.538,.09],[-w*.201,j+u*.253,.09],[-w*.156,j*.681,.09]],.069,paint,15)
  rose(m,0,j,.098,w*.157,'eabf77',wine)
 }
}

function flight(m,t){
 const {span:w,run:d,rise:h}=t,b=w*.5,tree=t.town==='arbor'
 const {stone,wall,lid,paint,tex}=trim[t.town]
 const n=ceil(h/(tree?.176:.184)),step=h/n,len=d/n
 for(let i=0;i<n;i++){
  const z=i*len,y=step*(i+.5),end=z+len
  const tone=dye(lid,.834+.172*(.5+.5*sin(i*3.743)))
  // A rounded lip catches light on the front edge only. The half-riser
  // offset centres each step on the continuous collision plane.
  m.face([-b,y,z],[b,y,z],[b,y,end],[-b,y,end],tone,tex,w*.46,len*.541,[0,1,0])
  m.face([b,y-.04,z-.019],[-b,y-.04,z-.019],[-b,y,z],[b,y,z],dye(lid,1.178),tex,w*.47,.09)
  m.face([b,y-step,z],[-b,y-step,z],[-b,y-.04,z-.019],[b,y-.04,z-.019],dye(stone,.872),tex,w*.47,.177)
  for(const s of sides){
   const x=s*b
   m.face([x,y-step-.181,z],[x,y-step-.181,end],[x,y,end],[x,y,z],tone,tex,.281,.247,[s,0,0])
   if(!tree){
    const u=s*(b-.49)
    m.face([u-.083,y+.004,z],[u+.083,y+.004,z],[u+.083,y+.004,end],[u-.083,y+.004,end],i%4?paint:gilt,15)
   }
  }
 }
 for(const s of sides){
  const k=s*(b-.011)
  m.face([k,-.23,-.016],[k,-.23,d],[k,h-.087,d],[k,-.051,0],wall,tex,d*.487,h*.389,[s,0,0])
  m.beam([k,-.068,0],[k,h-.082,d],.203,.251,stone,tex)
  m.beam([k,-.228,0],[k,h-.254,d],.141,.088,lid,tex)
  const x=s*(b-.155)
  rail(m,t,[x,.38*h/d,.38],[x,h-.05*h/d,d-.05],.87,true)
  const count=4
  for(let i=1;i<count;i++){
   const z=d*(i+.5)/count,y=i*h/count-.347
   m.at(chain(T(k,0,z),Y(s*PI/2)),()=>recess(m,t,y,d/count))
  }
 }
}

function landing(m,t){
 const {rise:h,x0,x1,z0,z1}=t,w=x1-x0,d=z1-z0
 const {stone,wall,lid,tex,paint}=trim[t.town]
 const tree=t.town==='arbor',sun=t.town==='silk'
 const l=t.ax-(x0+x1)/2
 for(let k=0;k<4;k++){
  const w1=k%2?d:w,b=(k%2?w:d)*.5
  if(k===0&&t.town==='rose')continue
  m.at(chain(Y(k*PI/2),T(0,0,b-.096)),()=>{
   m.face([-w1/2,-.33,0],[w1/2,-.33,0],[w1/2,h-.19,0],[-w1/2,h-.19,0],wall,tex,w1*.42,h*.46)
   const n=round(w1/(tree?3:4))
   for(let j=0;j<n;j++){
    const u=w1*((j+.5)/n-.5)
    if((t.dx?k===3:k===2)&&Math.abs(u+l)<t.span*.5+w1/n*.37)continue
    m.at(T(u,0,0),()=>recess(m,t,h-.31,w1/n))
   }
   for(const [y,s,col] of [[.317,.217,stone],[h-.583,.143,stone],[h-.323,.263,lid]])
    m.timber(0,y,-.021,w1,s,.273,col,tex)
  })
 }
 m.timber(0,h-.136,0,w,.266,d,stone,tex,.031)
 if(tree){
  // Slightly separate boards laid across the grain of the trunk.
  m.at(Y(t.q*PI/2),()=>{
   const a=t.dx?d:w,b=t.dx?w:d,n=round(b/.357)
   for(let j=0;j<n;j++){
    const z=((j+.5)/n-.5)*b
    m.timber(.032*sin(j*4),h-.042,z,a+.1*cos(j*.743),.099,b/n-.014,dye(lid,.99+.129*cos(j*7.274)),tex,.093)
    for(const s of sides)m.loft([[h,.031,.031,s*(a*.5-.273),z],[h+.021,.023,.023,s*(a*.5-.273),z]],6,steel,13)
   }
  })
 }else{
  m.face([-w/2,h,d/2],[w/2,h,d/2],[w/2,h,-d/2],[-w/2,h,-d/2],lid,4,w*.353,d*.416)
  for(const s of sides){
   const b=s*(d*.5-.494)
   m.face([-w/2,h+.004,b-.087],[w/2,h+.004,b-.087],[w/2,h+.004,b+.087],[-w/2,h+.004,b+.087],paint,15,w*.7,.168)
  }
  if(sun)for(const a of [-4,0,4])m.at(chain(T(a,h+.006,0),X(-PI*.5)),()=>{
   for(const [r,color] of [[1.63,teal],[1.37,gilt],[.59,wine]])m.loop(0,0,0,r,.051,color,15,12)
   for(let i=0;i<12;i++)m.at(Z(i*PI/6),()=>{
    m.relief([[0,.32],[.197,.649],[0,1.272],[-.197,.646]],.014,i%2?gilt:teal,15)
   })
  })
 }
 // Use the physical rail extents, leaving the stair mouth and the
 // ungated ends open. The opposite lip at Crownfast is the battlement.
 if(t.town==='rose'){
  for(const s of sides)rail(m,t,[s*(w*.5-.18),h,-d*.5+.18],[l+s*(t.span*.5-.11),h,-d*.5+.18],1.04)
 }else if(t.dx){
  for(const s of sides)rail(m,t,[-w*.5+.19,h,s*(d*.5-.18)],[w*.5-.19,h,s*(d*.5-.18)],1.04)
 }else for(const s of sides)rail(m,t,[s*(w*.5-.18),h,-d*.5+.19],[s*(w*.5-.18),h,d*.5-.19],1.04)
 if(sun){
  // A shaded tea gallery on one side of the open-air observatory.
  const hang=(i,j)=>{
   const a=i/16,b=j/8
   return [-7.77+a*7.94,h+3.717-.612*sin(a*PI)-.491*sin(b*PI)+.167*cos(PI*6*a)*b,-3.3+b*2.52]
  }
  for(const x of [-7.624,-.09]){
   m.tube([[x,h-.192,-3.32,.142],[x,h+3.546,-3.263,.084],[x,h+3.826,-3.271,.123]],bronze,12)
   m.beam([x,h+2.406,-3.333],[x,h+3.492,-.994],.116,.104,walnut)
   m.beam([x,h+3.623,-3.411],[x,h+3.652,-.379],.132,.132,honey)
   gem(m,x,h+3.821,-3.271,.136,gilt)
   m.tube([[x,h+3.658,-.47,.021],[x,h+3.428,-.47,.021]],bronze,12,6)
   lamp(m,x,h+3.028,-.47,.966)
  }
  for(let i=0;i<16;i++){
   for(let j=0;j<8;j++)m.face(hang(i,j),hang(i+1,j),hang(i+1,j+1),hang(i,j+1),j===6?gilt:i%4<2?'aa3645':'cf5226',15)
   const a=hang(i,8),b=hang(i+1,8)
   m.face(a,b,[(a[0]+b[0])/2,(a[1]+b[1])/2-.413,a[2]],null,gilt,15)
  }
 }
}
function chime(m){
 for(const s of sides){
  m.loft([[-.05,.354],[.28,.37],[.557,.224],[2.539,.16],[2.74,.22],[2.919,.177]].map(([h,r])=>[h,r,r,s*1.117,0]),8,chalk,4,{phase:PI/8,power:.377,smooth:false})
  m.tube([[s*1.124,.411,.167,.041],[s*1.117,2.626,.154,.059],[s*.484,3,.126,.055]],gilt,12,6)
  m.loop(s*1.117,1.625,.197,.082,.021,wine,15,6,3.876)
 }
 arcade(m,.908,2.599,.698,.26,.471,.231,chalk,4,11,.46)
 m.beam([-1.181,2.702,0],[1.181,2.702,0],.193,.197,oak)
 bell(m,0,1.849,0,1.123)
 m.tube([[.286,1.699,.226,.047],[.512,1.178,.019,.042],[.66,.934,.162,.04],[.714,.486,.282,.043]],linen,15,7)
 m.loop(.707,.381,.269,.106,.037,bronze,12,11,1.322)
 rose(m,0,3.246,.307,.338,wine)
}

function shrike(m,blue){
 // A hand-whittled windup shrike, on a nest of discontinuous twigs.
 m.tube([[.038,-.18,.023,.358],[-.178,.247,.057,.246],[-.043,.643,.138,.119],[.143,1.048,.033,.174]],walnut,7,9)
 for(const s of sides){
  m.tube([[.052,.574,.113,.103],[s*.504,.855,.057,.079],[s*.617,1.234,.053,.048],[s*.584,1.619,0,.015]],oak,7,5)
  for(let i=0;i<4;i++)m.card(s*(.446+.13*cos(i*2)),1.146+i*.069,.042,.38,.576,2*i,.259,.26,16,i%2?mint:'c5da83',.35)
 }
 for(let i=0;i<23;i++){
  const a=i*2.4,r=.319+(i%7)*.036,y=.918+(i%9)*.031
  m.at(Y(a),()=>{
   m.tube([[-.529,y+.09,.046,.017],[-.317,y-.073,r*.798,.032],[.139,y,r,.042],[.425,y+.043,r*.35,.016]],i%2?oak:honey,6,5)
  })
 }
 m.at(chain(T(0,1.166,0),Y(.77)),()=>{
  const col=blue?'318fcc':'f09628'
  m.loft([[0,.068,.084],[.028,.137,.139],[.164,.196,.275],[.224,.201,.254,0,.024],[.288,.143,.163,0,.092],[.346,.138,.116,0,.148],[.476,.151,.169,0,.178],[.569,.108,.103,0,.186],[.592,.038,.049,0,.176]],11,col,15,
   {shade:(c,j,i)=>dye(j<4&&i<2?linen:c,.82+.038*j)})
  m.tube([[0,.431,.229,.077],[0,.423,.361,.066],[0,.404,.502,.006]],gilt,12,7,.607)
  for(const s of sides){
   gem(m,s*.121,.485,.26,.036,heart)
   for(let i=0;i<4;i++)m.tube([[s*.149,.254,.116,.061],[s*.198,.228,-.076,.067],[s*(.164+i*.033),.209+i*.043,-.283+i*.034,.009]],i===2?linen:dye(col,.68+.085*i),15,5,.64)
   m.tube([[s*.035,.156,-.119,.053],[s*.082,.28,-.352,.048],[s*.125,.421,-.537,.012]],col,15,5,.61)
  }
  m.loop(-.228,.329,-.116,.074,.022,gilt,12,8)
  m.loop(-.228,.448,-.116,.074,.022,gilt,12,8)
 })
}

function spyglass(m){
 // Sandalwood tripod, embossed hour circle, twin brass tubes and lens.
 for(let i=0;i<3;i++)m.at(Y(i*TAU/3+.26),()=>{
  m.tube([[0,.01,.811,.118],[0,.186,.713,.081],[0,1.117,.274,.117],[0,1.426,.129,.072]],walnut,6,8)
  m.tube([[0,.429,.579,.043],[.268,.571,.096,.043],[.547,.431,-.277,.044]],gilt,12,6)
  m.loft([[0,.119,.119,0,.839],[.141,.089,.092,0,.752]],7,bronze,12)
 })
 m.loft([[1.137,.22],[1.319,.339],[1.348,.367],[1.404,.311],[1.471,.227]],16,bronze,12)
 m.at(chain(T(0,1.637,0),Y(-.376)),()=>{
  m.at(Y(PI*.5),()=>{
   m.loop(0,0,0,.523,.048,gilt,12,24)
   m.loop(0,0,0,.466,.024,teal,15,24)
   for(let i=0;i<24;i++)m.at(Z(i*PI/12),()=>m.timber(0,.503,0,.028,.132,.064,bronze,12))
  })
  m.at(X(PI*.331),()=>{
   m.loft([[-1.001,.115],[-.896,.122],[-.852,.083],[-.624,.134],[-.614,.171],[.162,.194],[.177,.243],[.811,.316],[1.018,.297]],16,teal,15,{u:3.47,v:1.763})
   for(const [y,r] of [[-.952,.139],[-.638,.185],[-.161,.217],[.137,.254],[.787,.339],[.944,.327]])
    m.loft([[y-.053,r-.008],[y-.046,r+.018],[y+.033,r+.014],[y+.06,r-.003]],16,gilt,12)
   m.loft([[1.016,.287],[1.069,.214],[1.096,.089]],16,'489cbb',15)
   m.loft([[1.084,.061,.037,.086],[1.097,.043,.041,.086]],12,'a4e6f4',-2)
   for(const s of sides)m.loft([[-.614,.056,.056,.266*s],[-.476,.074,.074,.269*s],[.388,.104,.104,.306*s]],9,bronze,12)
  })
 })
}

export function gallery(t){
 const m=new Mesh(),x=(t.x0+t.x1)/2,z=(t.z0+t.z1)/2
 landing(m,t)
 m.at(chain(T(t.ax-x,0,t.az-z),Y(t.q*PI/2)),()=>flight(m,t))
 const a=displays.find(o=>o.id===t.id)
 m.at(chain(T(a.x-x,t.rise,a.z-z),Y(a.q*PI/2)),()=>{
  if(a.kind==='signal')chime(m)
  if(a.kind==='nest')shrike(m,a.id==='rookloft')
  if(a.kind==='glass')spyglass(m)
 })
 return m
}
