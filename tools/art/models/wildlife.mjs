// Bind-space meshes for the pass creatures. The client animates each wing,
// webbed foot, claw, scuttling leg and curling antenna as a separate joint.
import {Mesh,dye} from '../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI} from '../render/math.mjs'
import {gilt,edge,dark,leather,gem,emblem} from './regalia.mjs'
import {ramBody} from './fauna.mjs'

const sides=[-1,1],ink='21172c',ivory='fff1cc'
const profile=(m,tint,rows,n=12,tex=14)=>m.at(X(PI/2),()=>m.loft(rows,n,tint,tex))
function eye(m,x,y,z,r,iris){
 m.at(chain(T(x,y,z),Y(Math.sign(x)*.52)),()=>{
  m.loft([[-r,.2*r,.15*r],[-r*.49,r*.92,r*.76],[.18*r,r,.84*r],[.89*r,r*.59,.37*r],[r,.17*r,.12*r]],10,ink)
  m.loft([[-.74*r,.32*r,.1*r,0,.58*r],[-.26*r,.65*r,.17*r,0,.73*r],[.41*r,.61*r,.16*r,0,.72*r],[.76*r,.21*r,.13*r,0,.54*r]],9,iris)
  m.tube([[0,-r*.51,r*.81,.05*r],[0,.03*r,r*.88,.39*r],[0,.56*r,r*.84,.15*r]],ink,-1,7,.54)
  gem(m,-.26*r,.28*r,.94*r,r*.22,'fffde1')
 })
}
function band(m,x,y,z,w,d,color){
 m.loft([[y-.045,w*.97,d*.97,x,z],[y-.032,w,d,x,z],[y+.032,w,d,x,z],[y+.045,w*.97,d*.97,x,z]],14,color,12)
}
function crown(m,h){
 band(m,0,h,0,.201,.187,gilt)
 for(let i=0;i<8;i++)m.at(Y(i*TAU/8),()=>{
  const tall=i%2===0
  m.relief([[-.073,h+.031,.177],[0,h+(tall?.218:.126),.213],[.073,h+.031,.177]],.027,tall?gilt:edge,12)
  if(tall)gem(m,0,h+.075,.196,.035,'f22c53',1.33)
 })
}

export function goose(m,mayor){
 const white=mayor?'ffecd0':'e9e9d8',shadow=mayor?'bc8654':'8e94af',feet='cc571b',beak='f58f25'
 // Plump pear-shaped stern and layered scallops of the mantle.
 profile(m,white,[[-.75,.045,.055,0,-.17],[-.58,.166,.133,0,-.06],[-.35,.312,.227],[-.14,.373,.318],[.12,.364,.325],[.33,.291,.263],[.49,.162,.209,0,-.06],[.56,.039,.096,0,-.085]],16)
 for(let k=-2;k<=2;k++)m.tube([[k*.086,.136,-.26,.092],[k*.09,.168,-.565,.068],[k*.114,.27-.026*Math.abs(k),-.82+.06*Math.abs(k),.005]],k%2?shadow:white,14,7,.64)
 m.part(2,()=>{
  m.tube([[0,-.085,-.078,.208],[0,.154,-.031,.179],[0,.356,-.046,.137],[0,.577,-.13,.124],[0,.733,-.056,.135],[0,.8,.046,.16]],white,14,14)
  band(m,0,.262,-.056,.166,.168,mayor?'901c3f':'20417b')
  band(m,0,.326,-.053,.153,.151,gilt)
  emblem(m,0,.172,.143,.11,gilt,'dd3033',1)
 })
 m.part(1,()=>{
  m.loft([[-.162,.094,.096,0,-.037],[-.118,.189,.215],[-.043,.219,.238],[.092,.194,.217,0,.018],[.157,.13,.166],[.184,.054,.083]],14,white,14)
  profile(m,beak,[[.13,.124,.08,0,.036],[.198,.123,.082,0,.051],[.307,.104,.041,0,.066],[.435,.138,.034,0,.102],[.48,.078,.016,0,.113]],12)
  profile(m,'a53b1f',[[.23,.093,.023,0,.114],[.32,.128,.018,0,.137],[.45,.108,.022,0,.14],[.473,.056,.008,0,.14]],10)
  for(const s of sides){
   eye(m,s*.153,.029,.147,.053,'dda438')
   m.tube([[s*.087,.072,.191,.011],[s*.165,.119,.149,.032],[s*.226,.145,.05,.002]],mayor?'96512b':'554131',14,7)
   m.tube([[s*.066,.017,.26,.007],[s*.062,.008,.283,.013],[s*.057,-.012,.309,.003]],'863319')
   m.tube([[s*.167,-.037,.024,.047],[s*.222,-.06,-.036,.044],[s*.254,-.1,-.104,.003]],white,14)
  }
  if(mayor)crown(m,.173)
  else for(let j=0;j<3;j++)m.tube([[(j-1)*.056,.104,-.041,.051],[(j-1)*.06,.213,-.131,.041],[(j-1)*.089,.247,-.3+.04*j,.004]],j===1?white:shadow,14)
 })
 for(const [i,s] of sides.entries()){
  m.part(3+i,()=>{
   profile(m,shadow,[[-.69,.035,.041,0,.09],[-.48,.115,.147,0,.025],[-.23,.124,.212],[.014,.099,.156],[.123,.013,.087]],11)
   for(let j=0;j<7;j++){
    const f=j/6
    m.tube([[s*.047,.104-f*.115,-.058,.096],[s*.093,.132-f*.218,-.297,.106],[s*.1,.146-f*.323,-.563+.205*f,.074],[s*.078,.171-f*.405,-.811+.42*f,.007]],dye(mayor?'74234a':white,.94-.23*f),14,8,.64)
   }
   for(let j=0;j<5;j++)m.tube([[s*.063,.142,-.033-.067*j,.077],[s*.139,.056,-.092-.066*j,.072],[s*.17,-.045,-.18-.077*j,.006]],mayor?gilt:'e9dcbf',14,8)
  })
  m.part(5+i,()=>{
   m.tube([[0,.054,0,.094],[0,-.1,.035,.082],[0,-.252,-.063,.043],[0,-.375,-.016,.031]],feet,14,8)
  })
  m.part(7+i,()=>{
   m.loft([[-.051,.109,.116,0,.087],[-.028,.138,.149,0,.097],[.006,.095,.135,0,.071],[.041,.037,.053]],9,beak,14)
   for(let j=-1;j<2;j++)m.tube([[0,0,0,.026],[j*.08,-.021,.151,.031],[j*.145,-.038,.246-.034*Math.abs(j),.005]],beak,14)
  })
 }
}

const wingContours=[
 [[0,0],[.22,.31],[.59,.66],[.92,.76],[1.13,.71],[1.23,.62],[1.16,.41],[1.05,.17],[.91,.068],[.88,-.055],[.71,-.1],[.45,-.08],[.14,-.045]],
 [[0,0],[.36,.103],[.72,-.001],[.84,-.16],[.73,-.331],[.77,-.471],[.64,-.601],[.72,-.91],[.59,-.84],[.43,-.58],[.254,-.485],[.1,-.237]]
]
function wing(m,side,lower,palette){
 const [rim,base,light,iris]=palette,contour=wingContours[+lower]
 const center=lower?[.456,-.24]:[.61,.271]
 const points=(k,depth)=>contour.map(([x,y])=>[side*(x*k+center[0]*(1-k)),y*k+center[1]*(1-k),depth])
 // Black trailing edges, splashes of jewel colour and veins on both sides.
 m.relief(points(1,.014),.028,rim,14)
 for(const d of sides){
  const z=d*.021
  m.relief(points(.91,z),0,base,14)
  m.relief(points(.73,z*1.17),0,light,14)
  const l=lower?-.36:.406
  for(const j of [1,3,5,7,9]){
   const [x,y]=contour[j]
   m.tube([[side*.066,0,z*1.7,.014],[side*x*.54,y*.34,z*1.73,.012],[side*x*.94,y*.95,z*1.54,.005]],rim,14,5)
  }
  const x=side*(lower?.584:.845)
  const eye=(rx,ry,c,h)=>{
   const p=Array.from({length:11},(_,i)=>[x+rx*Math.cos(i*TAU/11),l+ry*Math.sin(i*TAU/11),d*h])
   m.relief(p,0,c,14)
  }
  eye(.156,.151,rim,.043);eye(.115,.118,iris,.045);eye(.078,.08,base,.047)
  gem(m,x,l,.05*d,.046,ivory,1.42)
  for(let i=0;i<3;i++)gem(m,side*(lower?.42+i*.082:.94+i*.067),lower?-.49-.047*i:.268+.148*i,.04*d,.031,edge)
 }
}
export function moth(m,type){
 const tailor=type==='couture',lantern=type==='lanternfly'
 const palette=tailor?['271742','843ab9','e67395','fbd277']:lantern?['351735','d24535','fd9620','ffda63']:['23234e','5a3c95','38aead','ffcc6c']
 const [rim,base,light,iris]=palette
 profile(m,rim,[[-.617,.024,.035,0,.258],[-.47,.128,.101,0,.16],[-.19,.166,.174,0,.036],[.038,.191,.206],[.184,.137,.157],[.31,.069,.056]])
 for(let j=0;j<4;j++)profile(m,j%2?base:light,[[-.27-j*.074,.164-j*.015,.146-j*.016,0,.072+j*.04],[-.29-j*.074,.163-j*.015,.14-j*.016,0,.09+j*.04]])
 m.part(1,()=>{
  m.loft([[-.151,.054,.093],[-.096,.158,.147],[.015,.212,.192],[.15,.161,.156],[.209,.057,.091]],14,rim,14)
  for(const s of sides){
   eye(m,s*.137,.05,.137,.093,iris)
   m.tube([[s*.047,-.053,.132,.029],[s*.042,-.13,.19,.015],[0,-.141,.249,.004]],gilt,12)
  }
  gem(m,0,.115,.155,.037,iris,1.46)
  if(tailor)crown(m,.174)
 })
 for(let i=0;i<15;i++){
  const a=i*TAU/15,x=Math.cos(a),y=Math.sin(a)
  m.tube([[x*.106,y*.095,.118,.074],[x*.204,y*.186,.144,.069],[x*.243,y*.251,.051,.003]],i%2?ivory:edge,14)
 }
 for(const [i,s] of sides.entries()){
  m.part(2+i,()=>wing(m,s,false,palette))
  m.part(4+i,()=>wing(m,s,true,palette))
  m.part(6+i,()=>{
   m.tube([[0,0,0,.022],[s*.085,.196,.083,.012],[s*.182,.285,.134,.015],[s*.277,.341,.13,.037],[s*.366,.355,.053,.003]],gilt,14,7)
   for(let j=0;j<4;j++)m.tube([[s*(.084+j*.041),.212+j*.033,.09,.013],[s*(.14+j*.054),.312+j*.04,.12,.002]],edge)
  })
  m.part(8+i,()=>{
   for(let j=0;j<3;j++)m.tube([[0,0,-j*.11,.027],[s*.12,-.124,.074-j*.097,.022],[s*.165,-.226,.036-j*.128,.016],[s*.12,-.29,-j*.173,.003]],gilt,14)
   if(tailor){
    m.tube([[s*.096,-.09,.059,.046],[s*.242,-.434,.1,.047],[s*.31,-.71,-.099,.028],[s*.231,-.948,-.121,.004]],light,14,8,.58)
    gem(m,s*.257,-.855,-.121,.041,gilt,2.)
   }
  })
 }
}

export function crab(m,type){
 const hermit=type==='hermit',sea=type==='fiddler'
 const shell=hermit?'44728f':sea?'35636b':'ce4830',lip=hermit?'77e2c7':sea?'82c5af':'ff9a48'
 const under=hermit?'1a2643':sea?'222841':'7c2630'
 m.loft([[-.235,.196,.183],[-.194,.367,.256],[-.084,.491,.341],[.046,.537,.388],[.193,.459,.344],[.281,.308,.245],[.328,.115,.103]],18,shell,14,
  {power:.81,shade:(c,j,i)=>j<2?under:j===3?lip:dye(c,.89+.12*Math.cos(i*.72))})
 for(const s of sides){
  for(let j=0;j<4;j++){
   let x=s*(.39-.021*j),z=.163-j*.124
   m.tube([[x,.038,z,.093],[x+s*.097,.114,z,.085],[x+s*(.155+.033*j),.206-j*.013,z-.11,.004]],j%2?lip:shell,14,7)
  }
  m.tube([[s*.406,.147,-.089,.046],[s*.243,.244,.092,.044],[s*.131,.265,.181,.027],[s*.051,.279,.199,.003]],lip,14)
  m.tube([[s*.21,-.076,.276,.071],[s*.124,-.031,.382,.051],[s*.102,-.106,.446,.016],[s*.047,-.179,.461,.003]],edge,14)
 }
 m.part(1,()=>{
  for(const s of sides){
   m.tube([[s*.16,-.082,-.057,.072],[s*.175,.092,.012,.052],[s*.205,.183,.081,.072]],under,14,8)
   eye(m,s*.2,.184,.128,.096,'f6cf46')
   m.tube([[s*.119,.191,.157,.019],[s*.195,.254,.123,.039],[s*.299,.295,.052,.004]],shell,14)
  }
 })
 for(const [i,s] of sides.entries()){
  const big=hermit||sea&&s===1
  m.part(2+i,()=>{
   m.tube([[0,0,0,.108],[s*.181,.008,.044,.094],[s*.286,.069,.121,.113],[s*.289,.139,.223,.083]],shell,14,9)
   m.tube([[s*.197,.026,.097,.057],[s*.325,.083,.05,.061],[s*.394,.174,.017,.007]],lip,14)
  })
  // Each finger has an opposing serrated edge, articulated at the claw base.
  m.part(4+i,()=>m.at(S(big?1.18:.91),()=>{
   profile(m,shell,[[-.128,.053,.08],[.005,.148,.157],[.187,.183,.173,0,-.041],[.302,.112,.12,s*.037,-.05],[.427,.067,.088,s*.082,-.083],[.572,.022,.021,s*.064,-.021]],11)
   m.tube([[s*.097,.171,.078,.071],[s*.134,.187,.219,.069],[s*.115,.219,.299,.008]],lip,14)
   m.tube([[s*.068,.089,.42,.074],[s*.086,.063,.527,.044],[s*.051,.015,.594,.005]],ivory,14,8)
   for(let j=0;j<3;j++)m.tube([[0,-.006,.225+.092*j,.037],[s*.021,-.088,.263+.092*j,.003]],edge,14)
  }))
  m.part(6+i,()=>m.at(S(big?1.18:.91),()=>{
   m.tube([[0,0,0,.083],[s*.047,-.085,.129,.072],[s*.063,-.108,.249,.051],[s*.079,-.067,.372,.026],[s*.061,-.024,.406,.003]],lip,14,9)
   for(let j=0;j<3;j++)m.tube([[s*.042,-.096,.125+.081*j,.041],[s*.055,-.019,.15+.081*j,.003]],edge,14)
  }))
  for(let j=0;j<4;j++){
   const k=8+2*(j+4*i),dz=.19-.123*j
   m.part(k,()=>{
    m.tube([[0,0,0,.078],[s*.193,.052,dz*.65,.063],[s*.326,.032,dz,.081],[s*.369,-.013,dz*1.1,.053]],j%2?shell:under,14,8)
   })
   m.part(k+1,()=>{
    m.tube([[0,.036,0,.069],[s*.059,-.048,dz*.31,.076],[s*.131,-.236,dz*.59,.043],[s*.138,-.371,dz*.56,.029],[s*.096,-.427,dz*.51,.005]],lip,14,8)
   })
  }
 }
 if(hermit){
  // The missing mail is strapped to the boss's shell.
  m.at(chain(T(0,.387,-.052),X(-.32)),()=>{
   m.timber(0,0,0,.59,.403,.34,leather,14,.32)
   m.timber(0,.051,.157,.544,.226,.083,'a35b36',14)
   m.timber(0,.031,.216,.142,.156,.033,gilt,12)
   m.timber(0,.043,.236,.09,.092,.018,leather,14)
   for(let k=-1;k<=1;k++)m.at(chain(T(k*.112,.179,-.05),Z(-k*.33)),()=>{
    m.timber(0,.067,0,.186,.19,.037,ivory,14)
    gem(m,0,.083,.029,.045,'cb2639')
   })
  })
 }
}

export function ram(m,type){
 const hot=type==='copperhorn',boss=type==='flue'
 const coat=hot?'824034':boss?'917154':'8e94a0',wool=hot?'db682d':boss?'fee2ac':'dbebef'
 const core=hot?'ff6d28':boss?'ffbb39':'73d6de'
 const hide=hot?'3e2732':boss?'553429':'383444'
 // Wool tufts are clustered along the two shoulder blades, throat and rump.
 for(const s of sides){
  for(let k=0;k<8;k++){
   let t=k/8,x=(.136+.115*Math.sin(t*PI))*s
   m.tube([[x,.156,.128+t*.422,.149],[x+s*.085,.011,.094+t*.393,.143],[x+s*.11,-.144,.13+t*.364,.116],[x+s*.049,-.341+.059*Math.cos(21*t),.148+t*.346,.009]],dye(k%3?wool:coat,.79+t*.21),14,9)
  }
  for(let k=0;k<6;k++){
   let z=-.53+.15*k
   m.tube([[s*.073,.086,z,.12],[s*.141,.242,z,.146],[s*.148,.321,z-.021,.111],[s*.159,.392,z-.079,.004]],dye(wool,.99-.056*(k%3)),14,9)
  }
 }
 m.part(1,()=>{
  for(const s of sides){
   const path=[]
   // A changing radius gives the ridged horn a convex outside and a
   // tapered ivory return, with a second curve for the growth bands.
   for(let k=0;k<=34;k++){
    const p=k/34,a=.18+p*5.82,r=.325-.185*p
    const radius=(.115-.106*p)*(k%2?1.126:.963)
    path.push([s*(.121+.28*Math.sin(Math.min(p*4.2,PI/2))+.079*p),.057+r*Math.cos(a)-.142*p,-.035-r*Math.sin(a),radius])
   }
   m.tube(path.slice(0,28),boss?gilt:hot?'65383b':'b48764',14,10)
   m.tube(path.slice(27),ivory,14,9)
   for(const k of [6,14,22])m.tube(path.slice(k,k+2).map(([x,y,z,r])=>[x,y,z,r*1.065]),k===14?core:edge,12,10)
   m.tube([[s*.112,.187,-.055,.084],[s*.244,.142,-.119,.092],[s*.366,.083,-.221,.008]],wool,14)
   eye(m,s*.162,.046,.179,.043,core)
   m.tube([[s*.055,.154,.174,.039],[s*.149,.105,.174,.047],[s*.227,.112,.13,.001]],hide,14)
   m.tube([[s*.093,-.159,.235,.047],[s*.067,-.271,.245,.066],[s*.023,-.444,.213,.002]],wool,14)
  }
  m.tube([[0,.212,.077,.085],[0,.124,.199,.077],[0,.029,.258,.049],[0,-.133,.423,.044]],wool,14)
  gem(m,0,.121,.247,.057,core,1.42)
 })
 band(m,0,.029,.067,.338,.481,hide)
 if(boss)m.at(chain(T(0,.521,-.12),X(.16)),()=>{
  m.loft([[-.16,.098],[-.141,.186],[.046,.202],[.122,.164],[.139,.102]],14,'ca833c',12)
  band(m,0,.096,0,.213,.207,gilt)
  m.loop(0,.17,0,.145,.024,hide,14)
  m.tube([[.12,0,0,.084],[.247,.019,0,.052],[.343,.181,0,.043]],gilt,12,9)
  gem(m,0,0,.205,.048,core)
 })
}
export const passKinds=['gander','reeve','moth','couture','lanternfly','crab','hermit','fiddler','ram','flue','copperhorn']
export function wildlife(type){
 const wool=['ram','flue','copperhorn'].includes(type)
 const m=wool?ramBody():new Mesh()
 if(wool)ram(m,type)
 else if(type==='gander'||type==='reeve')goose(m,type==='reeve')
 else if(['crab','hermit','fiddler'].includes(type))crab(m,type)
 else moth(m,type)
 return m
}
