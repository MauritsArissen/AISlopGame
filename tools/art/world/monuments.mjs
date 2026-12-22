// Landmarks give the three capitals silhouettes that carry above the roofs.
import {Mesh,dye} from '../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI} from '../render/math.mjs'
import {flag,bell,lamp} from './structures.mjs'
import {rose,casement,arcade,span,sides,oak,walnut,heart,honey,gilt,iron,steel,chalk,linen} from './joinery.mjs'
import {gem} from '../models/regalia.mjs'
import {rng} from '../../../shared/world.mjs'
const {cos,sin,abs}=Math
const teal='197378',lime='b9ce61',copper='99522d',blue='226481'
function bole(m,r,h,home){
 const bark=home?'956043':'815844',random=rng(257+h*10)
 // The spreading toe of each buttress root carries a separate high bough.
 m.loft([[-1,.91],[.379,.889],[h*.121,.627],[h*.272,.532],[h*.479,.491],[h*.583,.61],[h*.864,.43],[h,.064]].map(([y,k])=>[y,r*k,.968*r*k,.79*sin(y*.481),.63*sin(y*.347)]),20,bark,7,{u:r*1.526,v:h*.384,
  warp:([x,y,z],a)=>[x+.176*cos(a*8),y,z+.131*sin(9*a)],shade:(c,j,i)=>dye(c,.832+.126*sin(i*3+.4*j)+j*.043)})
 for(let j=0;j<12;j++){
  const a=j*PI/6+.159*random()
  m.at(Y(a),()=>{
   const head=.598+.183*random()
   const branch=r*(1.696+.837*random())
   const color=dye(bark,.85+random()*.27)
   m.tube([[-.419,-.45,r*1.376,.043],[.479,.174,r*.938,.373],[.333,h*.066,r*.644,.711],
    [-.653,h*.218,r*.481,.521],[-.266,h*.313,r*.403,.603],[.309,h*(head-.183),r*.489,.866],
    [.593,h*head,r*.874,.669],[-.45,h*(head+.051),branch*.821,.446],[-.19,h*(head+.172),branch,.146]],color,7,9)
   m.tube([[-.451,h*(head+.046),branch*.752,.317],[.753,h*(head+.131),branch*.884,.259],[2.116,h*(head+.153),branch*.983,.08]],color,7,6)
   const size=5.443+random()*3.04
   for(let i=0;i<8;i++){
    const t=i*2.36
    m.card(.05+sin(t)*1.411,h*(head+.187)+i*.23,branch-.581+cos(t)*1.464,size+i*.329,size*.881,t,t*.043-.44,sin(i*2.26)*.65,16,dye(i%3?'65d4a9':'bfdaa9',.729+random()*.395),.93)
   }
   for(let i=0;i<6;i++){
    const x=-1.195+i*.547,z=branch-.201+random()*1.076,y=h*(head+.186),l=3.1+random()*5.42
    m.tube([[x,y,z,.052],[x+.279,y-l*.47,z+.274,.038],[x-.069,y-l,z-.202,.008]],'43856c',7,4)
    for(let k=1;k<=5;k++)m.card(x+.224*cos(k*4),y-l*k/5,z,.714,1.486+(i%2)*.521,a+k,.17*sin(k*2),.34*cos(k*3.1),16,k%2?'79dc85':'5ecbb5',.843)
    if(i===2||i===5)lamp(m,x-.074,y-l-.15,z-.201,.94)
   }
  })
 }
 for(let i=0;i<10;i++)m.card(1.973*sin(i*2),h-.91+.26*i,1.966*cos(i*2),12,8.35,i*2.381,i*.093,.28*sin(i*4),16,'94dab5',.77)
 const y=h*.312
 // Corkscrew catwalk supported by tendons rooted in the living wood.
 for(let i=0;i<49;i++)m.at(Y(i*.26),()=>{
  const low=1.21+(y-1.21)*i/48,a=r*.743+.211*sin(i*.27)
  if(i<11||i%4===0){
   m.tube([[0,low-1.044,a-1.278,.193],[0,low-.262,a+.267,.142],[0,low-.103,a+.876,.123]],oak,6,6)
   m.tube([[0,low,a+.833,.074],[0,low+.794,a+.859,.058]],walnut,6,6)
   const rail=[0,low+.779,a+.859,.034]
   const b=r*.743+.211*sin((i+4)*.27)+.859
   if(i>=12&&i<48)m.tube([rail,[sin(.52)*a,low+.696,cos(.52)*(a+.75),.041],[sin(1.04)*b,low+.779+4*(y-1.21)/48,cos(1.04)*b,.034]],linen,15,5)
  }
  m.timber(0,low,a,a*.303,.142,1.93,oak,6,.193)
 })
 for(const [a,up,size,isHut] of home?[[.87,y,2.1,1],[-1.85,y+4.317,1.617,0]]:
  [[.17,y,2.826,1],[2.57,y+2.691,2.188,1],[-1.659,y+6.242,1.864,1]])m.at(chain(Y(a),T(0,up,r*.849),S(size)),()=>{
  m.loft([[-1.372,.164,.186,0,-.726],[-.649,.721,.647,0,-.46],[-.223,1.097,1.049,0,-.066],[-.143,1.286,1.23],[-.017,1.327,1.283],[.039,1.271,1.27]],13,walnut,6,{u:4,smooth:false})
  if(isHut){
   m.loft([[0,.756],[.486,.825],[1.061,.841],[1.327,1.091],[1.458,1.116]],12,'daca9a',5,{u:3.74})
   m.loft([[1.288,1.224],[1.356,1.284],[1.612,1.028],[2.093,.568,.516,.026],[2.336,.167,.126,.284],[2.44,.051,.041,.448]],14,teal,15,{u:5,v:1.291})
   for(let i=0;i<6;i++)m.at(Y(i*PI/3),()=>{
    casement(m,0,.443,.82,.127,.356,'bower','ffcd64')
    m.tube([[.233,0,.716,.058],[.271,.776,.79,.051],[.119,1.321,.991,.044]],walnut,6,6)
   })
  }
  for(let i=0;i<12;i++)m.at(Y(i*PI/6),()=>{
   m.tube([[0,.017,1.236,.042],[0,.482,1.239,.024]],honey,6,5)
   m.tube([[0,.429,1.24,.03],[.318,.411,1.203,.031],[.617,.429,1.074,.039]],oak,6,5)
   if(i%3===0)lamp(m,0,-.34,1.23,.362)
  })
 })
}

function obelisk(m,h){
 const stone='dbad77'
 m.loft([[-.129,1.851],[.377,1.869],[.491,1.621],[1.371,1.556],[1.479,1.707],[1.671,1.686],[1.791,1.231],[h-3.428,.671],[h-2.67,.994],[h-2.32,1.02],[h-2.117,.693],[h,.011]],8,stone,4,{power:.475,phase:PI/8,smooth:false,u:3,v:6,
  shade:(c,j)=>dye(j===9?gilt:c,j===7?.766:1)})
 for(const [y,r] of [[.511,1.612],[1.433,1.769],[h-2.331,1.043],[h-2.169,.756]])
  m.loft([[y-.053,r],[y+.062,r*.993]],8,y===.511?copper:gilt,12,{power:.478,phase:PI/8})
 for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{
  m.at(chain(T(0,1.829,1.224),X(-.527/(h-4.684))),()=>{
   const h1=h-5.017
   m.relief([[0,.166],[.421,.598],[.283,h1-.451],[0,h1-.021],[-.277,h1-.482],[-.417,.606]],.128,teal,15)
   for(let j=0;j<4;j++)m.at(T(0,.881+j*h1*.209,.061),()=>{
    m.relief([[-.213,0],[0,-.324],[.213,0],[0,.316]],.088,gilt,12)
    m.relief([[-.099,0,.059],[0,-.174,.059],[.099,0,.059],[0,.156,.059]],.078,blue,15)
   })
  })
  m.tube([[0,h-2.18,.814,.116],[0,h-1.419,1.071,.16],[0,h-.584,1.257,.108],[0,h+.64,.827,.011]],gilt,12,8)
 })
 gem(m,0,h+.598,0,.736,'5ddbe0',1.366)
}
function basin(m,garden){
 const stone=garden?'d7b8ab':'e4c09a',w=garden?2.919:5.957,d=2.86
 // A stepped basin, inlaid rim and inner lip lead to an actual waterline.
 for(const [k,h,c] of [[.989,.197,stone],[.952,.43,stone],[.91,.612,garden?'b98765':teal],[.922,.784,stone],[.897,.894,gilt]]){
  m.loft([[h-.241,k*w*.985,k*d*.986],[h-.052,k*w,k*d],[h,k*w,k*d],[h,k*w-.241,k*d-.211],[h-.207,k*w-.297,k*d-.273]],28,c,c===gilt?12:4,{u:w*3.446,v:.469,power:garden?1:.597,smooth:false})
 }
 m.loft([[.724,w*.821,d*.823],[.771,w*.851-.139,d*.827]],32,'3aa2a8',13,{power:garden?1:.597})
 for(const y of [.846,1.771,2.769]){
  const r=y===.846?1.293:y===1.771?1.029:.627
  m.loft([[y-.064,.294],[y+.217,.287],[y+.544,r*.446],[y+.764,r],[y+.918,r*1.013],[y+.958,r*.941],[y+.821,r*.839]],16,stone,4)
  m.loft([[y+.791,r],[y+.871,r*1.041]],16,gilt,12)
  for(let j=0;j<9;j++)m.at(Y(j*TAU/9+(y%1)*.719),()=>{
   m.tube([[0,y+.923,r*.846,.068],[0,y+1.013,r+.064,.082],[0,y+.917,r+.201,.068],[0,y+.641,r+.287,.041],[0,y-.089,r+.409,.033]],'68ccda',13,5)
  })
 }
 if(garden)for(let i=0;i<5;i++)m.at(chain(Y(i*TAU/5),T(0,3.966,.242),X(-.427)),()=>rose(m,0,0,0,.462,'bd183a',gilt))
 else{
  m.loop(0,4.157,0,.624,.086,gilt,12,19)
  gem(m,0,4.22,0,.316,'50e9d8',1.281)
 }
}
function beacon(m,h){
 m.loft([[-1,2.845],[1.723,2.564],[3.214,2.114],[h*.638,1.73],[h*.69,2.33],[h*.719,2.38]],16,'e8d1b3',4,{u:5,v:6})
 for(const y of [2.91,6.115,8.113,10.891])m.loft([[y,y<4?2.24:2.16],[y+.389,y<4?2.184:2.139]],16,blue,15)
 for(let j=0;j<8;j++)m.at(Y(TAU*j/8),()=>{
  m.tube([[0,h*.693,2,.143],[0,h*.865,1.941,.111]],walnut,6,7)
  if(j%2===0)flag(m,0,h*.694,2.439,1.139,2.394,blue)
  casement(m,0,4.292,2.111,.29,1.184,'harbour','ffce76')
 })
 m.loft([[h*.735,.248],[h*.754,1.18],[h*.823,1.174],[h*.861,.212]],12,'ff9232',-2)
 m.loft([[h*.867,2.574],[h*.89,2.27],[h,.03]],12,teal,8,{u:5})
}
function belfry(m){
 const stone='dbb99b',tile='74334e'
 // Six buttresses carry a pierced bell chamber above the archivists' stairs.
 m.loft([[-.62,3.54],[.28,3.56],[.53,3.33],[1.16,3.27],[1.54,2.85],[8.95,2.63],[9.36,3.03],[9.74,2.96]],12,stone,4,{u:8,v:5,smooth:false})
 for(let i=0;i<6;i++)m.at(Y(i*TAU/6),()=>{
  m.at(T(0,0,2.72),()=>{
   casement(m,0,3.45,.14,.622,2.94,'fort','ffc463')
   rose(m,0,7.53,.014,.67,tile,gilt,6)
  })
  m.at(chain(Y(PI/6),T(0,0,2.51)),()=>{
   m.loft([[.1,.94],[1.25,.78],[2,.54],[8.77,.35],[9.72,.59],[10.23,.42],[13.84,.29],[14.12,.52],[14.51,.44],[17,.022]],8,chalk,4,{u:2,v:8.2,smooth:false})
   flag(m,0,8.52,.46,.625,2.2,tile)
  })
  for(const s of sides)m.beam([s*1.23,12.33,2.19],[s*.17,14.18,2.19],.19,.25,walnut,6)
 })
 bell(m,0,12.32,0,2.42)
 m.loft([[13.88,2.6],[14.16,3.16],[14.46,3.19],[14.63,2.93]],12,stone,4,{u:7})
 m.loft([[14.41,3.18],[14.71,2.91],[16.39,1.53],[18.14,.91],[20.56,.039]],12,tile,8,{u:8,v:3})
 for(const [y,r] of [[1.37,3.22],[9.44,3.08],[14.47,3.25],[18.16,.94]])m.loft([[y-.091,r],[y+.117,r]],12,gilt,12)
 gem(m,0,20.54,0,.27,'e6ae51',1.72)
}
function springhouse(m){
 const rock='d69758'
 m.loft([[-.49,3.12],[.19,3.18],[.32,2.9],[1.02,2.74],[1.21,2.93],[1.31,2.91],[1.33,2.48],[.64,2.42]],16,rock,4,{u:8,v:1})
 m.loft([[.76,2.39],[.84,2.46]],24,'50bfc6',13)
 for(let i=0;i<8;i++)m.at(Y(i*PI*.25),()=>{
  m.loft([[.98,.37],[1.58,.33],[1.82,.21],[4.63,.163],[4.97,.31],[5.41,.4]].map(([h,r])=>[h,r,r,0,2.48]),8,gilt,12)
  m.tube([[0,1.71,2.39,.14],[0,2.06,2.19,.12],[0,2.12,1.93,.11],[0,1.97,1.76,.083],[0,1.49,1.48,.065],[0,.8,1.395,.046]],'7de5df',13,7)
  m.beam([0,4.27,2.49],[.87,5.27,2.16],.14,.23,walnut,6)
 })
 m.loft([[5.12,3.16],[5.47,2.98],[5.64,2.68],[6.71,2.38],[7.53,1.39],[8.61,.08]],16,teal,8,{u:7,v:2})
 for(const [y,r] of [[1.22,2.99],[5.31,3.2],[7.52,1.44]])m.loft([[y-.086,r],[y+.074,r]],16,gilt,12)
 gem(m,0,8.64,0,.27,'ffca57',1.43)
}
export function monument({kind,w,height}){
 const m=new Mesh()
 if(kind==='mother'||kind==='canopy')bole(m,w*.5,height,kind==='canopy')
 else if(kind==='belfry')belfry(m)
 else if(kind==='springhouse')springhouse(m)
 else if(kind==='obelisk')obelisk(m,height)
 else if(kind==='baths'||kind==='rosewell')basin(m,kind==='rosewell')
 else if(kind==='beacon')beacon(m,height)
 else throw Error('Unknown monument '+kind)
 return m
}
