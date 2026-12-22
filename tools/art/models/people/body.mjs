// One closed control surface from the soles through the shoulders and jaw.
// The hip and shoulder openings share points with the extending limbs. The
// finger webs share edges across the palm. No capped limb is buried in a joint.
import {TAU,PI,T,S,Z,chain,point,I} from '../../render/math.mjs'
import {Cage,inverseBind,paintWeights as mix} from '../../render/cage.mjs'
import {feather,ease} from '../../render/weights.mjs'
import {contour,complexion} from './face.mjs'
import {unveiled} from './visors.mjs'
import {hue,shade,skin,ink,fabric,metal,leather,sole,signed} from './sculpt.mjs'

const {sin,cos,abs,min,max,exp}=Math
const nape=.594
const side=i=>2*i-1
const bell=(v,width)=>exp(-((v/width)**2))
const arc=(count,f)=>Array.from({length:count},(_,i)=>f(TAU*i/count,i))
const center=(a,s)=>(a.foe?.30:.264)*s*a.width
// Author the rest pose with the arms held away from the torso. It gives
// the underarm room for deformation and a clean, inspectable silhouette.
function reach(a,i){
 const s=side(i),x=center(a,s)
 return chain(T(x,.419,0),Z(s*.666),T(-x,-.419,0))
}
function stance(a,i){
 const s=side(i),x=.117*a.width*s
 return chain(T(x,-.052,0),Z(s*.095),T(-x,.052,0))
}
function bind(a){
 const frames=Array.from({length:30},I)
 frames[2]=T(0,nape,.021)
 for(let i=0;i<2;i++){
  const x=center(a,side(i)),leg=.117*a.width*side(i)
  const rotation=reach(a,i)
  frames[3+i*3]=chain(rotation,T(x,.419,0),S(.88,1,.94))
  frames[4+i*3]=chain(rotation,T(x,.115,0))
  frames[5+i*3]=frames[24+i]=frames[26+i]=frames[28+i]=chain(rotation,T(x,-.18,0))
  const spread=stance(a,i)
  frames[9+i*3]=chain(spread,T(leg,-.052,0))
  frames[10+i*3]=chain(spread,T(leg,-.481,0))
  frames[11+i*3]=chain(spread,T(leg,-.905,0))
 }
 return frames.map(inverseBind)
}
export const bodyBind=a=>bind(a)

function trunk(m,a){
 const waist=a.fine?.179:a.job==='miller'||a.job==='smith'?.25:.204
 const rows=[
  // height, width, depth, center, share of the spine, occlusion
  [-.109,.246,.163,-.017,0,.72],[-.038,.246,.168,-.009,.12,.87],
  [.017,.231,.154,0,.42,.71],[.067,waist+.013,.151,.001,.7,.85],
  [.105,waist,.144,.002,.81,.93],[.161,waist+.008,.15,.003,.94,.98],
  [.216,waist+.036,.163,.003,1,.97],[.266,.253,.168,0,1,.99],
  [.316,.257,.183,.002,1,1.04],[.389,.267,.183,.001,1,1.04],
  [.443,.242,.157,0,1,1],[.498,.201,.132,0,1,1.03],
  [.521,.161,.114,0,1,1.01],[.548,.122,.103,.003,1,.86],
  [.558,.103,.094,.004,1,.76],[.603,.095,.089,.009,1,.74]
 ]
 const rings=rows.map(([y,w,d,z,body,shade],k)=>arc(16,(t,i)=>{
  const left=sin(t),front=cos(t),s=Math.sign(left)
  const upper=3+(s>0?3:0)
  const tuck=bell(y-.279,.082)*abs(left)**4
  const muscle=bell(y-.373,.089)*max(0,front)*abs(left)
  const x=(w*signed(left,.91)-s*.007*tuck)*a.width
  const dy=(k===0?.023*abs(left):0)-.014*abs(left)**2*bell(y-.5,.068)
  const dz=.025*muscle-.015*tuck*front-.015*bell(y-.086,.12)*max(0,-front)
  const skinfold=bell(y-.12,.084)*(.004*sin(7*t+2*y)+.002*cos(11*t+41*y))
  const wt=k>=14?mix(1,2,k===15?.48:.099):k>=7&&k<=11&&abs(left)>.65?mix(1,upper,(k===11?.11:.26)*abs(left)**3):mix(0,1,body)
  return m.vertex([x+skinfold*left,y+dy,z+d*signed(front,.88)+dz+skinfold*front],wt,
   shade+.072*muscle-.27*tuck+.035*sin(t*4.31)*bell(y-.135,.124))
 }))
 for(let i=1;i<rings.length;i++)m.join(rings[i-1],rings[i],i===1?'pants:seat':i>13?'chest:neck':'chest:tunic',
  j=>i>=8&&i<=11&&(j>=2&&j<6||j>=10&&j<14))
 return rings
}

function skull(m,a,base){
 const {face,shape}=contour(a)
 // The underside of the jaw turns outward from the front of the neck.
 // The back turns gradually from nape to occiput.
 let prev=base
 for(const [j,[y,r,d,z]] of shape.entries()){
  if(j===0||j===shape.length-1)continue
  const ring=arc(32,t=>{
   const f=cos(t),x=sin(t),rear=max(0,-f),chin=max(0,f)
   const t1=max(0,1-(y-.023)/.114)
   const w=r+t1*(.034*rear+.021*(1-chin))
   const h=y+t1*(.059*rear+.003*(1-chin))
   const front=f>=0?face(x*r,y):z+d*f
   const depth=front-(z+.099-d)*t1*(1-chin)**.81*.56
   return m.vertex([w*x,nape+h,.021+depth],mix(1,2,min(1,.875+j*.04)),1-.11*t1)
  })
  m.join(prev,ring,'head:face')
  prev=ring
 }
 m.face(prev,'head:face')
 // Replace the small loss of definition from subdivision at the lips,
 // nostrils, eye sockets and brow with the same contour used by the lids.
 return ({pos:p})=>{
  const y=p[1]-nape
  if(y<.056||y>.392||p[2]<.043)return
  const t=min(1,(p[2]-.043)/.068,(y-.056)/.022,(.392-y)/.052)
  p[2]+=t*(.021+face(p[0],y)-p[2])
 }
}

function legs(m,a,trunk){
 const hips=trunk[0]
 const bridge=[hips[8],...[-1,0,1].map(k=>m.vertex([0,-.153-.014*(1-abs(k)),k*.084-.009],0,.44+.12*abs(k))),hips[0]]
 for(let i=0;i<2;i++){
  const s=side(i),j=9+i*3,h=.117*a.width*s
  const begin=m.v.length
  let rim=i?[...hips.slice(0,8),...bridge.slice(0,-1)]:[...bridge.slice(1).reverse(),...hips.slice(8)]
  const rows=[
   // y, lateral, front/back depth, forward offset, lower blend, tone, cloth
   [-.169,.126,.159,-.008,-.81,.82,'seat'],[-.224,.128,.148,.004,-.97,.91,'twill'],
   [-.279,.123,.143,.012,-1,1.03,'twill'],[-.34,.113,.132,.011,-1,1,'twill'],
   [-.398,.1,.116,.004,-1,.91,'twill'],[-.436,.099,.108,.006,-.95,.94,'tuck'],
   [-.482,.093,.106,.007,-.54,.9,'knee'],[-.516,.093,.099,0,-.11,.8,'knee'],
   [-.549,.099,.116,-.008,0,.99,'wrap'],[-.582,.106,.125,-.012,0,1.09,'edge'],
   [-.642,.104,.126,-.019,0,.98,'wrap'],[-.69,.097,.117,-.02,0,1.04,'wrap2'],
   [-.732,.086,.102,-.019,0,.91,'wrap'],[-.772,.079,.086,-.015,0,.97,'wrap2'],
   [-.819,.07,.078,-.009,0,.87,'wrap'],[-.854,.071,.077,-.004,.08,.91,'collar'],
   [-.884,.079,.089,.002,.28,1.1,'seam'],[-.914,.087,.11,.015,.78,.85,'upper'],
   [-.946,.096,.159,.05,1,1.02,'upper'],[-.964,.099,.191,.069,1,1.11,'upper'],
   [-.991,.104,.197,.068,1,.98,'upper'],[-.999,.108,.2,.068,1,.84,'welt'],
   [-1.012,.11,.2,.066,1,.94,'sole'],[-1.035,.103,.195,.065,1,.72,'sole']
  ]
  for(const [k,[y,w,d,z,flex,light,section]] of rows.entries()){
   const hand=k<7?'pants:':'feet:',shoe=k>16
   const ring=arc(12,(t,b)=>{
    const l=signed(sin(t),shoe?.67:.93),f=signed(cos(t),shoe?.71:.97)
    const inset=l*s<0&&k<6?min(1,(abs(h)-.004)/w):1
    const calf=(1+.087*l*s*bell(y+.634,.071))*(a.fine?.91:1)
    const tilt=shoe?.016*max(f,0)**3:.009*l*s*sin(k*.81)+.004*sin(t*3)*bell(y+.411,.087)
    const p=[h+l*w*inset*calf+(shoe?s*.007*f:0),y+tilt,z+d*f]
    const wt=k<2?mix(0,j,-flex):k<8?mix(j,j+1,1+flex):mix(j+1,j+2,flex)
    return m.vertex(p,wt,light+.048*l*s+.034*f-.136*max(0,-l*s)*bell(y+.234,.187))
   })
   m.join(rim,ring,hand+section)
   rim=ring
  }
  m.face(rim,'feet:sole')
  const rot=stance(a,i)
  for(let k=begin;k<m.v.length;k++)m.v[k].pos=point(rot,m.v[k].pos)
 }
}

function digits(m,a,rim,s,j,x){
 // The distal palm contour has four knuckles on each side. Each web
 // edge is shared between neighbouring fingers, leaving no caps.
 const cuts=[0,1,2,3,4].map(i=>{
  const z=.078-.037*i,y=-.269+.002*abs(i-1.6)+.001*i
  return [1,-1].map(k=>m.vertex([x+(.038*k+.017*s)*(i===0||i===4?.77:1),y,z],j,.96))
 })
 const palm=[...cuts.map(r=>r[0]),...cuts.map(r=>r[1]).reverse()]
 m.join([...rim.slice(1),rim[0]],palm,'hands:palm')
 for(let f=0;f<4;f++){
  const length=[.077,.084,.076,.062][f],w=[.0169,.0171,.0168,.0156][f],z=.059-f*.037
  const i=s>0?1:0
  let prev=[...cuts[f],...cuts[f+1].slice().reverse()]
  for(const [u,curl,r] of [[.14,.017,1],[.36,.018,1],[.51,.017,1.03],[.68,.016,.95],[.94,.014,.85],[1,.013,.56]]){
   const loop=arc(8,t=>{
    const v=PI*.25-t
    const flex=u+.025*(f-1)
    const wt=flex<.45?mix(j,24+i,min(1,flex*2.88)):mix(24+i,26+i,min(1,(flex-.45)*4))
    return m.vertex([x+s*(curl-u*u*(.001+.0015*f))+sin(v)*w*r,-.275-u*length+.001*f,z+cos(v)*w*r+.002*u*(1.5-f)],wt,.8+.16*abs(cos(v)))
   })
   // Start at the outside-front corner and run towards the inside.
   m.join(prev,loop,'hands:finger')
   prev=loop
  }
  m.face(prev,'hands:finger')
 }
}
function arm(m,a,torso,i){
 const s=side(i),upper=3+i*3,x=center(a,s),thick=a.fine?.885:a.job==='smith'?1.06:1
 const begin=m.v.length
 const hole=m.rim(torso,7,11,i?2:10,4).reverse()
 const start=hole.indexOf(torso[9][i?2:14])
 let prev=[...hole.slice(start),...hole.slice(0,start)]
 const rows=[
  // y, half-width, depth, lateral offset, fore/aft, tilt, joint share, tone, section
  [.375,.036,.122,.007,.001,.093,-.44,.95,'yoke'],
  [.344,.068,.121,.011,.002,.058,-.81,1.04,'sleeve'],
  [.309,.087,.113,.009,.004,.022,-1,1.08,'sleeve'],
  [.267,.092,.113,.008,.011,.016,-1,.95,'sleeve'],
  [.241,.094,.111,.008,.013,.009,-1,.91,'pleat'],
  [.22,.093,.11,.006,.009,.012,-1,1.03,'hem'],
  [.208,.089,.103,.004,.008,.011,-1,.91,'braid'],
  [.194,.081,.099,.004,.006,.008,-1,.84,'elbow'],
  [.145,.073,.082,.001,-.002,0,.09,.96,'elbow'],
  [.115,.074,.082,0,-.004,0,.48,.9,'elbow'],
  [.079,.083,.093,.002,.003,.002,.91,.96,'elbow'],
  [.031,.085,.092,.008,.009,.008,1,1.04,'arm'],
  [-.026,.08,.085,.008,.007,0,1,1.02,'arm'],
  [-.092,.064,.071,.006,.005,0,1,.99,'arm'],
  [-.141,.053,.059,.002,.001,0,1.06,.92,'arm'],
  [-.18,.05,.058,0,.002,0,1.51,.91,'wrist'],
  [-.199,.055,.067,.002,.005,0,1.92,.98,'palm'],
  [-.225,.059,.077,.007,.007,0,2,1.04,'palm'],
  [-.246,.054,.078,.011,.005,0,2,1,'palm']
 ]
 const palm=[]
 for(const [k,[y,w,d,ox,z,rise,wgt,ambient,name]] of rows.entries()){
  const ring=arc(k<2?16:12,(t,n)=>{
   const l=sin(t),f=cos(t),crease=bell(y-.268,.078)
   const fold=.0048*crease*sin(t*6+k*.8)
   const outer=l*s
   const p=[x+(ox*s+l*(w+fold))*thick,y+outer*rise+.004*crease*cos(t*3),z+f*(d+fold)*thick]
   const wt=wgt<0?mix(1,upper,min(1,max(.07,-wgt+(k===0?.085*outer:0)))):
    wgt<=1?mix(upper,upper+1,wgt):mix(upper+1,upper+2,wgt-1)
   return m.vertex(p,wt,ambient+.069*outer-.18*max(-outer,0)*bell(y-.321,.099)+.044*f+.048*crease*sin(6*t+k*.8))
  })
  const edge=(q)=>i?(q===10||q===11):(q===0||q===1)
  m.join(prev,ring,(k<10?'shirt:':'hands:')+name,q=>k>=16&&k<=17&&edge(q))
  if(k>=15&&k<=17)palm.push(ring)
  prev=ring
 }
 let thumb=m.rim(palm,0,2,i?10:0,2)
 // Traverse the saddle joint from its anterior edge towards the outside.
 const first=thumb.indexOf(palm[1][0])
 thumb=[...thumb.slice(first),...thumb.slice(0,first)]
 // Trace the radial edge of the palm, joint and pad of the thumb.
 for(const [px,y,z,w,flex] of [
  [-.054,-.209,.057,.027,.064],[-.062,-.224,.074,.025,.413],
  [-.068,-.245,.084,.021,.78],[-.072,-.261,.084,.022,.952],
  [-.075,-.279,.078,.018,1],[-.073,-.287,.073,.014,1],[-.071,-.292,.071,.007,1]
 ]){
  const next=arc(8,t=>m.vertex([x+s*px+sin(t)*w*.647,y-s*sin(t)*w*.744,z+w*cos(t)],mix(upper+2,28+i,flex),.97+.119*cos(t)))
  m.join(thumb,next,'hands:thumb')
  thumb=next
 }
 m.face(thumb,'hands:thumb')
 digits(m,a,prev,s,upper+2,x)
 const rot=reach(a,i)
 for(let k=begin;k<m.v.length;k++)m.v[k].pos=point(rot,m.v[k].pos)
}

export function sculptBody(a){
 const m=new Cage(),rings=trunk(m,a)
 const correct=skull(m,a,rings.at(-1))
 legs(m,a,rings)
 for(let i=0;i<2;i++)arm(m,a,rings,i)
 return feather(m.finish(1,correct),(x,y)=>{
  // Measure distance along the angled arm in the bind pose. Shorten
  // the radius across the wrist and hand to keep finger curls local.
  const length=.618*(abs(x)-.253)+.786*(.419-y)
  const hand=ease((length-.353)*4.11)*ease((abs(x)-.278)*9.1)
  const fingers=ease((length-.582)*9.4)*ease((abs(x)-.397)*9)
  const shoulder=ease((.635-y)*6)
  const heels=ease((y+.918)*3.58)
  return (.423-.033*ease((y+.049)*8))*(1-.72*hand)*(1-.86*fingers)*heels*shoulder*(.889+.111*ease((.01-y)*5))
 },.44,-.264)
}

const bodies=new Map()
function person(a){
 return a.foe?{...a,age:0,smile:0,brow:-.184,skin:'221630',...unveiled[a.helm]}:a
}
export function body(m,model,slot){
 const a=person(model),key=a.type||a.id
 if(!bodies.has(key))bodies.set(key,sculptBody(a))
 const [cloth,deep,trim,light,steel]=a.palette
 const {gear}=a
 const townsfolk=a.foe||a.civil
 const exposed=!townsfolk||['smith','miller','vendor','courier','herbalist'].includes(a.job)
 const pants=a.set?cloth:townsfolk?deep:({trousers:'584031',breeches:'915132',chausses:'3c627f'})[gear.pants]||'827563'
 const gloves=gear.hands||a.foe||a.job==='smith'||a.plate
 const plate=gear.hands==='fists'||a.plate
 const shod=gear.feet||townsfolk,iron=gear.feet==='wing'||a.plate
 const toe=a.set?cloth:iron?steel:gear.feet==='boots'?'8e502d':shod?'76412d':'997e66'
 const calf=a.set?deep:iron?steel:gear.feet==='boots'||townsfolk?'512b23':shod?'644932':'96846d'
 const part=slot?slot+':':null
 bodies.get(key).draw(m,(group,{pos:[x,y,z],normal,light:lum})=>{
  const [cut,name]=group.split(':')
  let base=cloth,mat=fabric
  const bare=()=>{base=a.skin;mat=skin}
  switch(cut){
   case 'head':
    base=complexion(a,x,y-nape,(z-.025)*6);mat=skin
    break
   case 'chest':
    if(name==='neck'){bare();lum*=.85}
    if(a.plate&&name!=='neck')base=deep
    break
   case 'shirt':
    if(name==='elbow'&&exposed){bare();break}
    if(name==='hem')lum*=1.2
    if(name==='braid'){base=townsfolk?trim:gear.shirt==='tide'?'efbe49':hue(cloth,'ffe7b9',.48)}
    if(name==='pleat')lum*=.8
    break
   case 'hands':
    if(!gloves&&(exposed||!['arm','elbow','wrist'].includes(name))){bare();break}
    base=a.set?cloth:gloves?plate?shade(steel,.76):'854123':deep
    mat=gloves?plate?metal:leather:fabric
    if(name==='finger'&&gloves){base=a.set?shade(cloth,.919):'47272b';mat=leather;if(a.set==='vale')bare()}
    break
   case 'pants':
    base=pants
    if(name==='tuck')lum*=1.14
    if(gear.pants==='chausses')mat=metal
    break
   case 'feet':
    base=calf
    if(['upper','welt','sole'].includes(name))base=name==='upper'?toe:name==='welt'?(iron?trim:'a66a3d'):sole
    else if(name==='wrap2')lum*=1.18
    else if(name==='edge'||name==='seam')lum*=1.28
    mat=name==='sole'?leather:iron?metal:shod||name==='upper'?leather:fabric
    break
  }
  if(mat===fabric)lum*=.96+.037*sin(x*63+z*13+2.6*cos(y*18))+.024*sin(y*72+z*32)
  else if(mat===leather)lum*=.962+.048*sin(y*96+z*22)
  if(mat===skin&&cut!=='head'&&cut!=='chest'){
   base=hue(base,'b53d2c',.19*bell(y-.114,.063)+.14*bell(y+.272,.038))
   lum*=.971+.04*normal[2]
  }
  return [shade(base,lum),mat]
 },g=>!part||g.startsWith(part))
 // Only the eight player forms are repeatedly recut during the build.
 if(townsfolk)bodies.delete(key)
}
