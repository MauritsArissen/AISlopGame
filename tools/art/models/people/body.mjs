// One closed control surface from the soles through the shoulders and jaw.
// The hip and shoulder openings share points with the extending limbs. The
// finger webs share edges across the palm. No capped limb is buried in a joint.
import {TAU,PI,T,S,X,Z,chain,point,I} from '../../render/math.mjs'
import {Cage,inverseBind,paintWeights as mix} from '../../render/cage.mjs'
import {feather,ease} from '../../render/weights.mjs'
import {contour,complexion} from './face.mjs'
import {unveiled} from './visors.mjs'
import {hue,shade,skin,ink,fabric,metal,leather,sole,signed,profile} from './sculpt.mjs'

const {sin,cos,abs,min,max,exp}=Math
export const nape=.594
const side=i=>2*i-1
const bell=(v,width)=>exp(-((v/width)**2))
const arc=(count,f)=>Array.from({length:count},(_,i)=>f(TAU*i/count,i))
// Keep in step with Build::shoulder in the native client.
const center=(a,s)=>(a.dummy?.303:a.foe?.33:a.fine?.238:.256)*s*a.width

// Muscle over the control surface, evaluated on the refined points. The
// shade in the furrows is painted along with the change of plane.
function anatomy(a){
 const power=a.fine?.5:a.job==='smith'?1.3:.9
 const arms=[0,1].map(i=>({s:side(i),x:center(a,side(i)),to:inverseBind(reach(a,i)),from:reach(a,i)}))
 const legs=[0,1].map(i=>({s:side(i),x:.117*a.width*side(i),to:inverseBind(stance(a,i)),from:stance(a,i)}))
 const swell=(v,{x,s,to,from},rule)=>{
  const [px,y,z]=point(to,v.pos),o=(px-x)*s,r=Math.hypot(o,z)
  if(r<.004)return
  const co=o/r,cz=z/r
  const [d,tone,share]=rule(y,co,cz)
  v.pos=point(from,[x+s*(o+d*co*share),y,z+d*cz*share])
  v.light*=1-(1-tone)*share
 }
 return v=>{
  const w=v.weights,[x,y]=v.pos,q=abs(x)/a.width
  if(y>nape+.02)return
  for(let i=0;i<2;i++){
   const j=3+i*3,arm=min(1,(w[j]||0)+(w[j+1]||0))
   if(arm>.05)swell(v,arms[i],(h,co,cz)=>{
    const f=max(0,cz),b=max(0,-cz),out=max(0,co),within=max(0,-co)
    const d=power*(.013*bell(h-.335,.062)*(.45+.55*out)+.0205*bell(h-.215,.05)*f**1.5+.016*bell(h-.235,.06)*b**1.4
     +.0165*bell(h-.058,.062)*max(0,.74*co+.52*cz)**1.4+.0115*bell(h-.036,.066)*(.6*within+.4*b)+.007*bell(h-.117,.026)*b)
     -.0085*power*bell(h-.122,.03)*f-.007*power*bell(h-.075,.06)*max(0,1-abs(co*.52-cz*.74)*3.2)*(cz>0?1:.4)-.005*bell(h+.13,.04)
    const furrow=.3*bell(cz-.05,.2)*out*bell(h-.215,.085)+.26*bell(cz+.1,.2)*within*bell(h-.205,.08)
     +.26*bell(h-.128,.022)*f+.3*bell(co*.52-cz*.74,.17)*f*bell(h-.035,.085)+.22*bell(co*.7+cz*.72+.08,.16)*b*bell(h-.03,.08)+.16*bell(h-.268-.05*out,.02)*out*(1-.5*b)+.13*bell(.7*co-.6*cz-.1,.17)*bell(h-.03,.07)
    const crown=.15*bell(h-.222,.036)*f**3+.07*bell(h-.345,.035)*out**2+.13*bell(h-.055,.042)*max(0,.74*co+.52*cz)**3+.08*bell(h-.235,.04)*b**3
    return [d,1-power*(furrow-crown),arm]
   })
   const k=9+i*3,leg=min(1,(w[k]||0)+(w[k+1]||0))
   if(leg>.05&&y<-.1)swell(v,legs[i],(h,co,cz)=>{
    const f=max(0,cz),b=max(0,-cz),out=max(0,co)
    const d=power*(.012*bell(h+.275,.095)*f**1.3+.009*bell(h+.27,.1)*out+.01*bell(h+.3,.085)*b+.006*bell(h+.475,.026)*f)
    const furrow=.13*bell(cz+.05,.24)*out*bell(h+.29,.11)+.16*bell(h+.445,.018)*f+.14*bell(h+.485,.028)*b
    return [d,1-furrow,leg]
   })
  }
  const trunkShare=min(1,(w[0]||0)+(w[1]||0))
  if(trunkShare>.05&&y>-.03){
   const [,,z]=v.pos,f=ease((z-.02)*14),b=ease((-z-.02)*14)
   const pec=bell(y-(a.fine?.35:.378),a.fine?.054:.052)*bell(q-(a.fine?.086:.112),a.fine?.056:.074)*f
   const blade=bell(y-.4,.06)*bell(q-.12,.055)*b
   v.pos[2]+=trunkShare*((a.fine?.041:.0225)*pec-.011*blade-.005*bell(y-.2,.09)*bell(q,.05)*b*-1)
   v.pos[1]+=trunkShare*(a.fine?.005:.013)*bell(y-.535,.026)*bell(q-.125,.045)
   const furrow=.2*bell(y-(a.fine?.292:.312)-.12*max(0,q-.1),.017)*bell(q-.1,.075)*f+.17*bell(q,.014)*bell(y-.385,.085)*f
    +.15*bell(q,.017)*bell(y-.28,.2)*b+.1*bell(q-.2,.03)*bell(y-.25,.1)
   v.light*=1-trunkShare*(furrow-.06*pec-.05*blade)
  }
 }
}
// Author the rest pose with the arms held away from the torso. It gives
// the underarm room for deformation and a clean, inspectable silhouette.
export function reach(a,i){
 const s=side(i),x=center(a,s)
 return chain(T(x,.419,0),Z(s*.666),T(-x,-.419,0))
}
function stance(a,i){
 const s=side(i),x=.117*a.width*s
 return chain(T(x,-.052,0),Z(s*.095),T(-x,.052,0))
}
export function restFrames(a){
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
 // Cloaks are sewn on the body itself. Joints 15 and 23 hang from
 // the yoke. Keep in step with pose.rs.
 if(!a.foe&&!a.dummy)frames[15]=frames[23]=chain(T(0,.483,-.099),X(.027))
 return frames
}
export const bodyBind=a=>restFrames(a).map(inverseBind)

// Half width and half depth from the crotch up to the ribs. A broad ribcage
// tapers to the waist, and the hips and thighs stand wider than the waist.
const flank={
 strong:[[.25,.165],[.255,.171],[.247,.163],[.234,.154],[.224,.149],[.221,.149],[.232,.157],[.251,.169],[.267,.182],[.274,.184]],
 fine:[[.251,.166],[.257,.172],[.246,.16],[.228,.146],[.214,.139],[.209,.139],[.217,.146],[.234,.157],[.25,.175],[.261,.178]],
 stout:[[.25,.167],[.26,.176],[.26,.177],[.256,.178],[.252,.178],[.25,.177],[.254,.179],[.263,.183],[.27,.187],[.273,.186]],
 // Clothes add to a waist. The people of the towns start a little slimmer.
 folk:[[.25,.165],[.254,.17],[.245,.161],[.23,.15],[.216,.142],[.211,.141],[.225,.151],[.248,.167],[.267,.182],[.274,.184]],
 folkfine:[[.251,.166],[.257,.172],[.244,.158],[.222,.141],[.201,.13],[.193,.128],[.206,.138],[.229,.154],[.249,.175],[.259,.178]],
 // The tailor's dummy. Every garment is drawn on it, then carried over.
 dummy:[[.246,.163],[.244,.165],[.239,.16],[.232,.157],[.217,.15],[.214,.151],[.24,.163],[.253,.168],[.257,.183],[.267,.183]]
}
function trunk(m,a){
 const line=flank[a.dummy?'dummy':a.fine?a.folk?'folkfine':'fine':a.job==='miller'||a.job==='smith'?'stout':a.folk?'folk':'strong']
 const bull=a.fine||a.dummy?0:1
 // Broad people are deep as well. Nobody is a plank or a pipe.
 const girth=a.dummy?1:.62+.38*a.width/.86
 // A narrow frame still holds a whole waist.
 const full=a.dummy?1:max(1,(.86/a.width)**.25)
 const rows=[
  // height, center, share of the spine, occlusion
  [-.109,-.017,0,.72],[-.038,-.009,.12,.87],[.017,0,.42,.71],[.067,.001,.7,.85],[.105,.002,.81,.93],
  [.161,.003,.94,.98],[.216,.003,1,.97],[.266,0,1,.99],[.316,.002,1,1.04],[.389,.001,1,1.04]
 ].map(([y,z,...rest],k)=>[y,line[k][0]*(1+(full-1)*bell(y-.13,.12)),line[k][1]*girth,z,...rest]).concat([
  [.443,.242,.157*(.5+.5*girth),0,1,1],[.498,.201+.02*bull,.132+.006*bull,0,1,1.03],
  [.521,.161+.028*bull,.114+.01*bull,0,1,1.01],[.548,.122+.027*bull,.103+.012*bull,.003,1,.86],
  [.558,.103+.026*bull,.094+.015*bull,.004,1,.76],[.603,.095+.025*bull,.089+.017*bull,.009,1,.74]
 ])
 const rings=rows.map(([y,w,d,z,body,shade],k)=>arc(16,(t,i)=>{
  const left=sin(t),front=cos(t),s=Math.sign(left)
  const upper=3+(s>0?3:0)
  const tuck=bell(y-.279,.082)*abs(left)**4
  const muscle=bell(y-.373,.089)*max(0,front)*abs(left)
  // A lighter frame narrows through the ribs and neck and keeps its hips.
  const slim=a.fine?1-.075*ease((y-.13)*7)-.24*ease((y-.505)*16):1
  const x=(w*signed(left,.91)*slim-s*.007*tuck)*a.width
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
 // Rows and columns gather around the eyes, nose and mouth.
 const rows=[.023,.036,.05,.064,.077,.09,.101,.112,.126,.14,.151,.163,.177,.192,.207,.221,.235,.249,.263,.28,.305,.336,.367,.398,.427,.441]
 for(const [j,y] of rows.entries()){
  const [,r,d,z]=profile(shape,y),gather=.52*ease(j/4)
  const ring=arc(36,u=>{
   const t=u-gather*sin(u),f=cos(t),x=sin(t),rear=max(0,-f),chin=max(0,f)
   const t1=max(0,1-(y-.023)/.114)
   const w=r+t1*(.034*rear+(a.fine?.006:.021)*(1-chin))
   const h=y+t1*(.059*rear+.003*(1-chin))
   const front=f>=0?face(x*r,y):z+d*f
   const depth=front-(z+.099-d)*t1*(1-chin)**.81*.56
   return m.vertex([w*x,nape+h,.021+depth],mix(1,2,min(1,.875+j*.034)),1-.11*t1)
  })
  m.join(prev,ring,'head:face')
  prev=ring
 }
 m.face(prev,'head:face')
 // Replace the small loss of definition from subdivision at the lips,
 // nostrils, eye sockets and brow with the same contour used by the lids.
 return ({pos:p})=>{
  const y=p[1]-nape
  if(y<.034||y>.392||p[2]<.043)return
  const t=min(1,(p[2]-.043)/.068,(y-.034)/.022,(.392-y)/.052)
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
   [-.169,.129,.16,-.008,-.81,.82,'seat'],[-.224,.131,.15,.004,-.97,.91,'twill'],
   [-.279,.126,.144,.012,-1,1.03,'twill'],[-.34,.114,.132,.011,-1,1,'twill'],
   [-.398,.1,.116,.004,-1,.91,'twill'],[-.436,.096,.107,.006,-.95,.94,'tuck'],
   [-.482,.09,.105,.007,-.54,.9,'knee'],[-.516,.089,.098,0,-.11,.8,'knee'],
   [-.549,.095,.112,-.008,0,.99,'wrap'],[-.582,.101,.121,-.012,0,1.09,'edge'],
   [-.642,.1,.122,-.019,0,.98,'wrap'],[-.69,.093,.114,-.02,0,1.04,'wrap2'],
   [-.732,.086,.102,-.019,0,.91,'wrap'],[-.772,.079,.086,-.015,0,.97,'wrap2'],
   [-.819,.07,.078,-.009,0,.87,'wrap'],[-.854,.071,.077,-.004,.08,.91,'collar'],
   [-.884,.079,.089,.002,.28,1.1,'seam'],[-.914,.082,.106,.013,.78,.85,'upper'],
   [-.946,.087,.142,.041,1,1.02,'upper'],[-.964,.089,.167,.055,1,1.11,'upper'],
   [-.991,.093,.172,.054,1,.98,'upper'],[-.999,.097,.175,.054,1,.84,'welt'],
   [-1.012,.099,.175,.052,1,.94,'sole'],[-1.035,.092,.17,.051,1,.72,'sole']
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
 const s=side(i),upper=3+i*3,x=center(a,s),thick=a.fine?.76:a.job==='smith'&&!a.dummy?1.06:1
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
  [.079,.079,.09,.002,.003,.002,.91,.96,'elbow'],
  [.031,.08,.088,.007,.008,.008,1,1.04,'arm'],
  [-.026,.074,.08,.007,.006,0,1,1.02,'arm'],
  [-.092,.061,.068,.005,.005,0,1,.99,'arm'],
  [-.141,.053,.059,.002,.001,0,1.06,.92,'arm'],
  [-.18,.05,.058,0,.002,0,1.51,.91,'wrist'],
  [-.199,.055,.067,.002,.005,0,1.92,.98,'palm'],
  [-.225,.059,.077,.007,.007,0,2,1.04,'palm'],
  [-.246,.054,.078,.011,.005,0,2,1,'palm']
 ]
 const palm=[]
 for(const [k,[y,wide,deep,ox,z,rise,wgt,ambient,name]] of rows.entries()){
  // A strong arm carries its muscle across the elbow into the forearm.
  const even=a.fine||a.dummy,joint=even?0:bell(y-.128,.05),swell=even?0:bell(y-.03,.05)
  const w=wide*(1+.1*joint-.03*swell),d=deep*(1+.1*joint-.02*swell)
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
 const flex=a.dummy?()=>{}:anatomy(a)
 return feather(m.finish(1,v=>{flex(v);correct(v)}),(x,y)=>{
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
// Carved once per person. The player forms and the dummy stay for the whole
// build, a townsperson only until the next few have been dressed.
export function figure(a){
 const who=person(a),key=who.type||who.id
 let found=bodies.get(key)
 if(!found){
  found=sculptBody(who)
  bodies.set(key,found)
  for(const k of bodies.keys())if(bodies.size>16&&k!=='dummy'&&!(k<8))bodies.delete(k)
 }
 return found
}
export const dummy={id:'dummy',dummy:true,width:1,brow:-.1,smile:0,age:0,skin:'c98f6a',hair:'402a22',iris:'447788'}
// Roll the end of a short sleeve back on itself. The fold is raised from the
// sleeve's own surface and closes against it along both edges, so it keeps
// the girth, tilt and bend of any arm.
export function cuff(m,model,i,light,edge){
 const a=person(model),{v,faces}=figure(model),rows=['shirt:pleat','shirt:hem','shirt:braid']
 const mine=f=>f.vertices.every(k=>v[k].pos[0]*side(i)>0)
 const band=faces.filter(f=>rows.includes(f.group)&&mine(f))
 const row=new Map(),near=new Map()
 for(const f of faces)if(f.group==='shirt:sleeve'&&mine(f))for(const k of f.vertices)near.set(k,true)
 let front=[...new Set(band.flatMap(f=>f.vertices))].filter(k=>near.has(k))
 for(const k of front)row.set(k,0)
 // Rows are counted down the quads from the seam above the fold.
 for(let n=1;front.length;n++){
  const next=[]
  for(const {vertices:f} of band)for(let j=0;j<f.length;j++)for(const [p,q] of [[f[j],f[(j+1)%f.length]],[f[(j+1)%f.length],f[j]]]){
   if(row.get(p)===n-1&&!row.has(q)){row.set(q,n);next.push(q)}
  }
  front=next
 }
 const last=max(...row.values()),axis=restFrames(a)[3+3*i].slice(4,7),fold=new Cage()
 const index=new Map()
 for(const [k,n] of row){
  const {pos,normal,binding}=v[k],u=n/last,lift=.0145*max(0,sin(PI*u))**.6+.0005
  index.set(k,fold.v.length)
  const lean=[0,1,2].map(j=>normal[j]+axis[j]*1.1*cos(PI*u)),size=Math.hypot(...lean)
  fold.v.push({pos:pos.map((p,j)=>p+normal[j]*lift),normal:lean.map(p=>p/size),binding,light:.9+.12*sin(PI*u),u})
 }
 fold.faces=band.map(f=>({group:f.group,vertices:f.vertices.map(k=>index.get(k))}))
 fold.draw(m,(group,p)=>[shade(p.u>.8?edge:light,p.light+.03*sin(p.pos[0]*61+p.pos[2]*47)),fabric])
}
export function person(a){
 return a.foe?{...a,age:0,smile:0,brow:-.184,skin:'221630',...unveiled[a.helm]}:a
}
export function body(m,model,slot){
 const a=person(model)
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
 figure(model).draw(m,(group,{pos:[x,y,z],normal,light:lum})=>{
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
}
