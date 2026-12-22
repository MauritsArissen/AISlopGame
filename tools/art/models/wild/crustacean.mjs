import {PI,TAU,T,X,Y,Z,S,chain} from '../../render/math.mjs'
import {hue,hair,shade,surface,lock,cream,leather,stud,band,metal,gold,fabric} from '../people/sculpt.mjs'
import {jewel} from '../people/insignia.mjs'
import {arc,steps,mix,sat,fall,socket,Creature,trunk,gaze} from './sculpt.mjs'
const {cos,sin,abs,min,max}=Math
const paint={
 crab:['bc4230','722337','ff8c35','ffd486','ffcb42'],
 fiddler:['27777b','162947','5cdcb3','abf1ce','ffc95e'],
 hermit:['375c89','241f46','43b5c7','adefcf','f5bc45']
}
const outline=[
 [.071,.569,.416,-.428],[.243,.692,.333,-.372],[.356,.774,.301,-.315],
 [.41,.807,.278,-.277],[.451,.819,.265,-.232],[.482,.831,.242,-.199],
 [.52,.836,.238,-.144],[.548,.829,.23,-.098],[.569,.826,.224,-.053],
 [.578,.813,.226,-.012],[.573,.788,.232,.032],[.572,.767,.238,.077],
 [.563,.752,.247,.111],[.549,.734,.26,.159],[.503,.712,.278,.215],
 [.453,.683,.293,.274],[.378,.656,.315,.343],[.261,.622,.344,.403],
 [.143,.579,.391,.44],[.063,.529,.438,.46]
]
function leg(a,rows,s,i){
 const c=a.c,j=8+2*(i+(s>0?4:0)),q=2+3*i
 const z=outline[q+1][3],width=outline[q+1][0]
 const spread=(i-1.88)/2.17
 const mid=.754+.064*spread
 a.joint(j,s*(width-.107),.378,z)
 a.joint(j+1,s*mid,.474,z+.275*spread)
 let rim=socket(c,rows,q,q+2,s>0?2:19,3,rows[q+2][s>0?4:20],s)
 const rings=[
  [width*1.024,.375,.018,.041,.039,-.36,.203],
  [width+.059,.389,.038,.049,.043,-.853,-.189],
  [mid-.143,.428,.12,.064,.05,.058,-.428],
  [mid-.075,.473,.211,.061,.058,.337,-.181],
  [mid,.491,.275,.064,.061,.525,.328],
  [mid+.064,.443,.319,.07,.057,.777,.944],
  [mid+.124,.337,.341,.052,.04,.961,1.255],
  [mid+.168,.209,.352,.039,.037,1,1.477],
  [mid+.169,.089,.361,.026,.027,1,1.743],
  [mid+.138,.037,.353,.016,.014,1,2.104],
  [mid+.102,.006,.343,.005,.006,1,2.437]
 ]
 for(const [k,[x,y,d,r,h,u,t]] of rings.entries()){
  const ring=arc(10,theta=>{
   const high=-sin(theta)
   const pos=[(x+high*r*sin(t))*s,y+high*r*cos(t),z+spread*d+cos(theta)*h]
   return c.vertex(pos,u<0?mix(0,j,-u):mix(j,j+1,u),.936+.175*high)
  })
  c.join(rim,ring,k===4?'hinge':k>7?'tip':'limb')
  rim=ring
 }
 c.face(rim,'tip')
}

// The claw grows across the body and turns forward at the elbow. Split
// an opening on its lower edge to draw out an opposing movable finger.
function claw(a,rows,s){
 const c=a.c,j=s>0?3:2
 const factor=a.kind==='hermit'?1.09:a.kind==='fiddler'?(s>0?1.208:.712):.94
 const at=(x,y,z)=>[s*(.729+factor*x),.533+y*factor,.589+z*factor]
 const wrist=at(0,0,0)
 const finger=at(-.031,-.108,.163)
 a.joint(j,s*.349,.459,.278);a.joint(j+2,...wrist);a.joint(j+4,...finger)
 let rim=socket(c,rows,14,17,s>0?3:16,5,rows[17][s>0?6:18],s)
 const arm=[
  [s*.448,.497,.329,.096,.072,-.328,1.104],
  [s*.54,.504,.39,.093,.076,-.869,.971],
  [s*.612,.493,.433,.101,.087,.027,1.045],
  [s*.699,.513,.461,.097,.097,.232,.694],
  [s*.719,.524,.536,.078,.069,.534,.207],
  [...wrist,.081*factor,.083*factor,.751,0]
 ]
 const palm=[
  [.014,.026,.067,.137,.126,.936,-.12],
  [.008,.058,.127,.169,.149,1,-.168],
  [-.004,.088,.211,.183,.166,1,-.264],
  [-.039,.109,.297,.148,.137,1,-.394],
  [-.084,.132,.376,.114,.11,1,-.454],
  [-.134,.136,.463,.076,.079,1,-.536],
  [-.165,.112,.511,.047,.067,1,-.551],
  [-.189,.068,.547,.031,.053,1,-.614],
  [-.214,.019,.584,.006,.007,1,-.691]
 ]
 for(const [x,y,z,w,h,b,q] of palm)arm.push([...at(x,y,z),w*factor,h*factor,b,q])
 const rings=[]
 for(const [k,[x,y,z,w,h,u,yaw]] of arm.entries()){
  const ring=arc(16,t=>{
   const high=-sin(t),side=-cos(t)
   const pos=[x+s*side*w*cos(yaw),y+high*h,z-side*w*sin(yaw)]
   return c.vertex(pos,u<0?mix(0,j,-u):mix(j,j+2,u),.936+.142*high)
  })
  c.join(rim,ring,k===4?'hinge':k<6?'limb':k>=13?'tip':'pincer',i=>k>6&&k<=9&&i>=2&&i<6)
  rim=ring;rings.push(ring)
 }
 c.face(rim,'tip')
 rim=socket(c,rings,6,9,2,4,rings[9][4],-1)
 const hook=[
  [-.016,-.097,.161,.106,.107,.131,0],
  [-.029,-.141,.163,.084,.093,.529,.623],
  [-.042,-.189,.212,.072,.089,.852,1.027],
  [-.069,-.213,.292,.061,.071,1,1.484],
  [-.115,-.207,.378,.043,.057,1,1.813],
  [-.166,-.168,.462,.027,.039,1,2.139],
  [-.194,-.101,.51,.006,.007,1,2.588]
 ]
 for(const [k,[x,y,z,w,d,t,q]] of hook.entries()){
  const ring=arc(12,v=>{
   const f=d*cos(v)
   const x1=x+sin(v)*w
   return c.vertex(at(x1,y+f*sin(q),z+f*cos(q)),mix(j+2,j+4,t),.943+.071*cos(v))
  })
  c.join(rim,ring,k>4?'tip':'claw')
  rim=ring
 }
 c.face(rim,'tip')
 // Serrated inside edge and a folded spike at each wrist.
 const [shell,rimColor,lip,ivory]=paint[a.kind]
 a.attach(j+2,m=>{
  for(let i=0;i<3;i++){
   const k=i*.063
   lock(m,[[...at(-.071-.53*k,.082,.332+k),.031,.037],[...at(-.07-.526*k,-.007,.339+k),.023,.024],
    [...at(-.102-.536*k,-.029,.367+k),.003,.002]],ivory,[s,0,.1],leather)
  }
  for(let i=0;i<3;i++){
   const dz=i*.054
   lock(m,[[...at(.033,.137,.28-dz),.056],[...at(.076,.199,.259-dz),.047],
    [...at(.115,.26+i*.026,.167-dz),.002]],i%2?shell:lip,[s,0,0],leather)
  }
 })
}
function eyes(a,rows,s){
 const c=a.c,b=s>0?25:24
 const col=s>0?8:13
 let rim=socket(c,rows,14,17,col,3,rows[17][s>0?9:15],1)
 a.joint(b,s*.201,.644,.292)
 const path=[
  [.194,.694,.292,.081,.063,-.34],
  [.195,.733,.322,.069,.061,-.79],
  [.194,.775,.366,.069,.066,.266],
  [.206,.821,.392,.109,.096,.747],
  [.217,.891,.401,.117,.103,.971],
  [.223,.963,.391,.078,.073,1],
  [.234,.98,.372,.026,.022,1]
 ]
 for(const [k,[x,y,z,w,d,t]] of path.entries()){
  const ring=arc(12,u=>c.vertex([s*x+sin(u)*w,y-sin(u)*s*.012,z+cos(u)*d],t<0?mix(0,1,-t):mix(1,b,t),.989+.118*cos(u)))
  c.join(rim,ring,k>4?'crown':k>2?'socket':'stalk')
  rim=ring
 }
 c.face(rim,'crown')
}

function expression(a,s){
 const [shell,dark,lip,ivory,iris]=paint[a.kind]
 const b=s>0?25:24
 a.attach(b,m=>m.at(chain(T(s*.231,.868,.493),Y(s*.289),X(-.121),S(s,1,1)),()=>{
  gaze(m,.074,iris,true,s)
  lock(m,[[-.094,.037,-.031,.003],[-.046,.058,-.003,.022],[.044,.086,-.013,.028],
   [.096,.097,-.038,.017],[.117,.138,-.041,.001]],shell,[0,.352,.971],leather)
 }))
 a.attach(1,m=>{
  lock(m,[[s*.116,.434,.383,.062,.032],[s*.153,.498,.449,.041,.039],
   [s*.11,.487,.518,.031,.023],[s*.044,.412,.523,.002,.001]],lip,[0,0,1],leather)
  band(m,[[s*.057,.528,.432,.767],[s*.084,.584,.496],[s*.119,.611,.57,.729],[s*.207,.592,.636,.189]],.009,ivory,hair)
 })
}
function letter(m,x,y,z,theta,face,i){
 m.at(chain(T(x,y,z),Z(theta),X(face)),()=>{
  const edge=(u,t)=>{
   const l=u-.5
   return [l*.217,.161*(t-.5),-.048*l*l+.007*t]
  }
  surface(m,6,3,edge,i?'ffe3af':'f7ebd8',fabric)
  for(const s of [-1,1])band(m,steps(9,t=>edge(.5+s*.5*t,.28+.59*t)),.004,'9a6b55',leather)
  m.at(chain(T(0,-.021,.009),X(PI/2)),()=>{
   m.loft([[-.01,.021],[0,.029],[.014,.028],[.018,.021]],10,'a9252c',leather,{warp:([x,y,z],t)=>[x+.003*sin(4*t),y,z]})
   m.loft([[.016,.005],[.019,.011],[.021,.005]],5,'ecc980',metal)
  })
 })
}
function postbag(a){
 a.attach(0,m=>{
  // A satchel bulging with damp letters. The buckled flap has a broken
  // seam so the address and three different wax seals show above it.
  m.at(chain(T(0,.928,-.106),X(-.211),Z(-.116)),()=>{
   const curve=t=>Math.sign(t)*abs(t)**.532
   const skin=(t,v)=>{
    const x=curve(sin(t)),z=curve(cos(t))
    return [.32*x*(.914+.113*sin(PI*v)),.399*v-.231-.046*(1-x*x)*v,
     .212*z*(.772+.298*sin(v*PI))-.013*fall(x-.29,.154)*sin(v*PI)]
   }
   surface(m,36,13,(u,v)=>skin(TAU*u,v),
    (u,v)=>shade('874133',.861+.133*sin(v*3)+.076*cos(u*TAU*8)),leather,{closed:true})
   for(const v of [.011,.981])band(m,steps(37,t=>skin(TAU*t,v)),.018,'482431',leather)
   surface(m,18,8,(u,v)=>{
    const x=2*u-1
    return [x*.313,.101-.224*v+.044*x*x+.016*cos(x*PI),.221+.036*sin(v*PI)-.055*x*x-.018*v]
   },(u,v)=>shade('b45b32',.814+.184*sin(v*PI)+.147*abs(u-.5)),leather)
   for(let j=0;j<21;j++){
    const x=(j-10)/10
    const y=-.099+.044*x*x+.016*cos(x*PI),z=.219-.055*x*x
    band(m,[[.294*x-.009,y-.003*x,z],[.294*x+.009,y+.003*x,z]],.004,cream,fabric,4)
   }
   for(const s of [-1,1]){
    const x=s*.228
    band(m,[[x,-.207,.13],[x,-.174,.202],[x,.048,.224],[x,.125,.204],[x,.163,.136]],.03,'48202a',leather)
    band(m,[[x-.039,-.049,.251],[x-.039,.026,.251],[x+.039,.026,.251],[x+.039,-.049,.251],[x-.039,-.049,.251]],.009,gold)
    stud(m,x,-.093,.24,.014,gold)
    band(m,[[x,-.21,.096],[s*.356,-.212,.064],[s*.515,-.298,.045],[s*.584,-.368,.027],[s*.562,-.442,.023]],.037,'723231',leather)
   }
   jewel(m,0,.022,.261,.069,'43ced0',1.125)
   for(let i=-1;i<=1;i++)letter(m,.157*i,.178-.033*abs(i),-.019+.092*(i===0),-.421*i,-.192+i*.29,i)
   // Goose quill, borrowed from the toll keeper.
   lock(m,[[.119,.043,-.114,.011],[.228,.226,-.093,.052],[.308,.337,-.108,.074],
    [.389,.463,-.068,.002]],cream,[0,.26,1],hair)
   band(m,[[.119,.053,-.094],[.213,.201,-.047],[.306,.341,-.061,.723],[.376,.451,-.062,.236]],.012,gold)
  })
 })
}
function carapace(a,p){
 const [shell,dark,lip,ivory,iris]=p
 for(const s of [-1,1])a.attach(0,m=>{
  for(let i=0;i<5;i++){
   const k=i/4,z=.139-.412*k,x=.525-.09*k+.046*sin(k*PI)
   const size=.087+.039*sin(PI*k)+(a.kind==='fiddler'?.071:0)
   lock(m,[[s*(x-.138),.596,z,.074,.054],[s*(x-.03),.622,z-.017,.062,.051],
    [s*(x+.035),.639,z-.057,.051,.041],[s*(x+size),.652+.054*k,z-.113,.002,.001]],
    i%2?shell:lip,[s,.468,.152],leather)
  }
  for(let j=0;j<3;j++){
   const d=.105*j
   lock(m,[[s*.018,.729+d*.324,.143-d,.004],[s*.152,.783-.05*j,.079-d,.027],
    [s*.323,.752-.019*j,.022-d,.041],[s*.477,.673-.036*j,-.097-d,.002]],lip,[s,.467,.15],leather)
  }
 })
 if(a.kind==='hermit')postbag(a)
}

export function crustacean(kind){
 const a=new Creature(kind),[shell,dark,lip,ivory,iris]=paint[kind]
 a.joint(0,0,.457,0)
 a.joint(1,0,.54,.249)
 const holes=[[14,17,3,5],[14,17,16,5],[14,17,8,3],[14,17,13,3]]
 for(const q of [2,5,8,11])for(const i of [2,19])holes.push([q,q+2,i,3])
 const lines=outline.map(([w,y,lo,z],i)=>['shell',w,y,z,lo,z,i>=15?mix(0,1,.103):0])
 const rows=trunk(a.c,lines,24,holes,([x,y,z],i,t)=>{
  const ridge=.044*fall(cos(t),.163)
  return [x*(1+ridge),y+.013*cos(4*t+4.19)*fall(i-8,6.12),z]
 })
 for(const s of [-1,1]){
  for(let i=0;i<4;i++)leg(a,rows,s,i)
  claw(a,rows,s)
  eyes(a,rows,s)
  expression(a,s)
 }
 carapace(a,paint[kind])
 return a.finish((group,{pos:[x,y,z],normal:[nx,ny,nz],light})=>{
  let c=shell
  switch(group){
   case 'shell':{
    c=hue(dark,shell,sat(.63+ny))
    c=hue(c,lip,sat(1.42*fall(y-.55,.046)+.237*abs(nx)))
    break
   }
   case 'limb': c=hue(dark,shell,sat(.744+.171*ny)); break
   case 'claw':c=hue(dark,lip,sat(.53+ny*.463));break
   case 'hinge':c=hue(shell,dark,.687);break
   case 'stalk':case 'socket':c=dark;break
   case 'tip':c=ivory;break
   case 'pincer':{
    const ripple=kind==='fiddler'?.512*cos(44*z+13*y+abs(x)*21):.12*sin(37*z)
    c=hue(shell,lip,sat(.44+.543*ny+ripple))
    break
   }
  }
  return [shade(c,light+.071+.037*sin(x*71-y*26+z*13)),leather]
 })
}
