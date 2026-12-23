import {PI,TAU,T,X,Y,Z,S,chain} from '../../render/math.mjs'
import {mix,smooth,clamp} from '../../../../shared/world.mjs'
import {surface,skin,ink,hair,eye,hue,shade,lock,band,profile,stud,metal,cream,signed} from './sculpt.mjs'

const {sin,cos,sqrt,abs,exp,min,max,pow}=Math
const falloff=(t,w)=>exp(-((t/w)**2))
const lid='351924'
export const eyeLine=.226

// Anatomical rings give a real back of the skull, jaw, cheek ridge and brow.
// The facial details evaluate the same surface, including asymmetric marks.
export function contour(a){
 const fine=a.fine
 const wide=a.job==='smith'||a.job==='miller'
 const jaw=a.elf?(fine?a.paint==='sun'?.83:.76:.916):fine?(a.smile?.87:a.freckles?.84:.8):wide?1.14:a.beard==='scruff'?.927:1.086
 const chin=fine?.8:wide?1.06:1
 const wt=fine?.976:wide?1.065:1
 const nose=(fine?a.freckles?.027:a.smile?.029:.032:wide?.056:a.elf?.05:.046)+a.age*.006
 const shape=[
  [.014,.024*jaw,.045, .081], [.023,.064*jaw,.094,.061],
  [.045,.101*jaw,.13,.033], [.064,.123*jaw,.147,.019],
  [.083,.138*jaw,.15,.016], [.105,.147*jaw,.157,.015],
  [.122,.151*jaw,.16,.012], [.141,.158*mix(jaw,wt,.57),.163,.009],
  [.16,.164*wt,.166,.01], [.182,.171*wt,.169,.005],
  [.205,.171*wt,.171,.002], [.225,.167*wt,.169,.002],
  [.247,.166*wt,.173,.006], [.269,.17*wt,.18,.007],
  [.29,.173*wt,.184,.004], [.327,.173*wt,.189,-.004],
  [.364,.164*wt,.183,-.007], [.397,.144*wt,.163,-.009],
  [.427,.107*wt,.122,-.009], [.441,.056*wt,.073,-.015], [.446,.002,.003,-.014]
 ]
 // A finer skull narrows steadily from the cheekbones to a small chin.
 if(fine){
  const width=[.02,.05,.077,.096,.111,.123,.132,.1425,.1525,.1615,.1645,.162,.161,.1635,.166,.165,.156,.137,.102,.053,.002]
  const own=a.elf?.93:a.smile>.8?1.035:a.freckles?1.015:.985
  for(const [i,row] of shape.entries())row[1]=width[i]*mix(own,1,smooth(.1,.19,row[0]))
 }
 // Each feature is a plane of the face: a bridge between two sockets, a
 // brow that shades them, cheekbones over a hollow and a firm chin.
 const heavy=fine?.06:wide?1.2:1
 function face(x,y){
  const [,r,d,z]=profile(shape,y),q=abs(x),u=q/r,w=max(0,1-pow(min(u,1),2.42))**.45
  const rise=y>.163?mix(nose,.011,smooth(.163,.247,y))*(1-smooth(.247,.284,y)):nose*falloff(y-.163,.0115)
  const ridge=rise*falloff(x,mix(fine?.0142:.023,fine?.0098:.016,smooth(.158,.2,y)))
  const wing=(fine?.0056:.0145)*falloff(q-(fine?.019:.0245),fine?.009:.0115)*falloff(y-.1565,.0105)
  const socket=.0185*falloff(q-.075,.046)*falloff(y-eyeLine,.0235)+.009*falloff(q-.034,.014)*falloff(y-.228,.017)
  const brow=.0135*heavy*falloff(y-.2645,.0165)*falloff(q-.068,.058)+.005*heavy*falloff(y-.258,.013)*falloff(x,.03)
  const cheek=(fine?.0064:.0145)*falloff(q-(fine?.096:.108),fine?.052:.043)*falloff(y-(fine?.179:.184),fine?.044:.0285)
  const hollow=(fine?.0004:.0078)*falloff(q-.101,.034)*falloff(y-.133,.024)
  const muzzle=.0075*falloff(y-.107,.028)*falloff(x,.057)
  const lips=((fine?.0098:.0062)*falloff(y-.1125,.0074)+(fine?.0128:.0078)*falloff(y-.0915,.0084)-.0046*falloff(y-.1015,.0036))*falloff(x,fine?.036:.041)
  const under=.0075*falloff(y-.0735,.0085)*falloff(x,.043)
  const point=(fine?.0072:.0145*heavy)*falloff(y-.047,.0185)*falloff(x,fine?.031:.052)+(fine?.0045*falloff(y-.325,.055)*falloff(x,.1):0)
  const groove=.0018*falloff(x,.006)*falloff(y-.13,.011)
  return z+d*w+(ridge+wing-socket+brow+cheek-hollow+muzzle+lips-under+point-groove)*min(1,w*3)+.021*(chin-1)
 }
 return {shape,face}
}

function eyes(m,a,face,s){
 const youthful=a.fine,stern=a.brow<-.16
 const w=youthful?.0475:stern?.041:.0405,center=a.job==='smith'?.08:youthful?.0755:.0745
 const tilt=a.smile?.002:a.elf?.009:youthful?.0085:stern?.009:.004
 const radius=youthful?.0215:.0158
 const height=youthful?.0245:stern?.0142:a.smile?.0168:.0156
 const brows=a.civil||a.foe?hue(a.hair,'22131e',a.age>.7?.42:.57):shade(a.hair,.61)
 const extent=t=>max(0,1-t*t)
 const upper=t=>eyeLine+tilt*t+height*extent(t)**.72-.002
 const lower=t=>eyeLine+tilt*t-(youthful?.0135:.0092)*extent(t)**.84-.002
 const at=t=>s*(center+t*w)
 const front=(x,y)=>face(x,y)+.0058+.0062*max(0,1-((abs(x)-center)/w)**2)
 const line=(func,start,count,step,r,z)=>Array.from({length:count},(_,i)=>{
  let t=start+i*step
  const x=at(t),y=func(t)
  return [x,y,front(x,y)+z,r*(.27+.73*sin(i/(count-1)*PI)**.56)]
 })
 // The almond and its lashes close together on a separate pair of lid joints.
 m.part(17,()=>{
  surface(m,a.low?7:14,a.low?2:6,(u,v)=>{
   const t=u*2-1,x=at(t),y=mix(lower(t),upper(t),v)
   return [x,y,front(x,y)]
  },a.iris,eye,{flip:s,uv:(u,v,[x,y])=>[(x-s*(center-.005))/radius,(y-eyeLine-.001)/radius]})
  m.tube(line(upper,-1,11,.214,youthful?.0062:.0043,.0008),lid,ink,6,.82)
  m.tube(line(lower,-.94,9,.24,.0023,0),hue(a.skin,lid,.52),ink,5,.79)
  if(youthful&&!a.low){
   const x=at(.97)
   m.relief([[x,upper(.97)-.002,front(x,upper(.97))+.001],
             [at(1.24),upper(.76)+.008,front(at(1.24),upper(.76))+.001],
             [at(.49),upper(.49)+.004,front(at(.49),upper(.49))+.003]],.003,lid,ink)
  }
 })
 // Sculpted brows taper into the temples, with a warmer crease underneath.
 const brow=t=>eyeLine+(youthful?.0445:.034)+(youthful?.0044:.0052)*cos((t-.36)*PI*.89)-a.brow*t*(youthful?.012:.05)-(t>.56?.014*(t-.56):0)
 m.part(18,()=>{
  const arc=[-1.12,-.92,-.36,.34,.86,1.36].map((t,i)=>{
   let x=at(t),y=brow(t)
   return [x,y,face(x,y)+.008,([.2,.89,1,.86,.54,.055][i])*(youthful?.0052:.0102),.0052]
  })
  lock(m,arc,brows,[0,0,1],hair,a.low)
 })
 if(a.low)return
 function wrinkle(t,f){let x=at(t),y=f(t);return [x,y,face(x,y)+.0023]}
 const fold=Array.from({length:9},(_,i)=>[...wrinkle(i*.228-.89,t=>upper(t)+.0095+.0055*extent(t)),max(.08,sin(i*PI/8))])
 band(m,fold,youthful?.0014:.00185,hue(a.skin,lid,youthful?.3:.46),ink,4)
 if(a.age){
  for(let n=0;n<2;n++)band(m,Array.from({length:8},(_,i)=>[...wrinkle(i*.22-.63,t=>lower(t)-.012-.007*n+.004*t),max(.04,sin(i*PI/7))]),youthful?.0013:.0021,hue(a.skin,lid,(youthful?.2:.33)*a.age),ink,4)
 }
 if(a.glasses)spectacles(m,s)
}

function spectacles(m,s){
  m.at(chain(T(s*.081,.22,.186),Y(s*.295)),()=>{
   m.loop(0,0,0,.057,.0048,'a66c36',metal,16,.91)
   m.loop(0,0,.002,.053,.0016,cream,ink,16,.91)
  })
  band(m,[[s*.134,.226,.166],[s*.17,.245,.113],[s*.189,.212,.013]],.0043,'69432b',metal)
  band(m,[[s*.026,.227,.2],[0,.237,.212]],.0039,'bb8842',metal)

}
function tattoo(m,s,face,style){
 // Paint raised strokes against the same curving cheek and brow as the face.
 const dab=(x,y,w,h,angle,color,cut=1)=>{
  surface(m,4,9,(u,v)=>{
   const q=2*v-1,l=(u*2-1)*w*max(.0001,1-abs(q)**cut)**(1/cut)
   const a=s*(x+q*h*sin(angle)+l*cos(angle)),b=y+q*h*cos(angle)-l*sin(angle)
   return [a,b,face(a,b)+.004]
  },color,ink,{flip:s})
 }
 if(style==='flame')for(let i=0;i<3;i++){
  dab(.061+i*.026,.167+i*.008,.009,.018+.003*i,-.44,i===1?'ffaf42':'bd4024')
  dab(.061+i*.026,.151+i*.008,.003,.006,-.4,'ffce72')
 }
 if(style==='quill')for(let i=0;i<4;i++)dab(.064+.018*i,.156+i*.01,.006,.026-.002*i,.62,i%2?'473e77':'21233d')
 if(style==='rain'){
  dab(.079,.162,.01,.024,0,'267297',1.22)
  dab(.073,.159,.003,.006,.16,'b0fff7',1.86)
  dab(.108,.177,.006,.014,.1,'69cacc',1.4)
 }
 if(style==='tide'){
  for(let i=0;i<2;i++)surface(m,2,14,(u,v)=>{
   const x=s*(.038+v*.112)
   const y=.172+.013*sin(5.4*v-.26)+v*.008-.021*i+(u-.5)*.021*sin(PI*v)**.52
   return [x,y,face(x,y)+.004]
  },i?'56dacf':'216376',ink,{flip:-s})
 }
 if(style==='stars'){
  const mark=(x,y,r)=>{
   for(let j=0;j<2;j++)dab(x,y,r*.28,r,j*PI*.5,'fce4a0',.83)
  }
  mark(.1,.173,.018)
  if(s<0){mark(.126,.188,.009);mark(.059,.182,.008)}
  else mark(.079,.15,.007)
  for(const [x,y] of [[.135,.174],[.071,.188],[.112,.148],[.086,.16]])dab(x,y,.002,.003,.4,'ffe4a0',2)
 }
 if(style==='laurel'&&s>0){
  const axis=t=>[.07+.07*t,.134+.055*t-.008*sin(t*PI)]
  const path=Array.from({length:14},(_,j)=>{
   const [x,y]=axis(j/13)
   return [x,y,face(x,y)+.003,.14+.86*sin(j/13*PI*.87)]
  })
  band(m,path,.0031,'215c40',ink,4)
  for(let i=0;i<4;i++){
   const [x,y]=axis(.96-.22*i)
   dab(x-.009,y+.011,.0067,.015,-.51,i%2?'37754f':'93ae47',1.45)
   dab(x+.013,y-.003,.0056,.014,1.66,i%2?'78a744':'245641',1.4)
  }
 }
}

function details(m,a,face){
 const blush=hue(a.skin,a.fine?'a8323c':'8f3130',a.fine?.46:.2)
 const mouth=hue(a.skin,'3d1521',.74)
 const width=a.fine?a.smile?.048:.0435:a.smile?.052:.049
 const crease=t=>.102+(.0015+.012*(a.fine?max(a.smile,.34):a.smile)+.035*(a.brow+.1))*t*t-.0021*cos(t*PI)+(a.scar?.004:.0012)*t
 if(!a.low){
  for(let s of [-1,1]){
   const tip=Array.from({length:6},(_,i)=>{
    let x=s*(.013+i*.0046),y=.15+.002*cos((i-3)*.84)
    return [x,y,face(x,y)+.0012,.0024*max(.1,sin(i/5*PI))]
   })
   m.tube(tip,hue(a.skin,lid,.6),ink,5)
  }
  for(const s of [-1,1]){
   surface(m,14,2,(u,v)=>{
    let t=u*2-1,x=t*width,y=crease(t)+s*v*(1-t*t)*(s>0?(.0072-.0022*cos(t*8))*(a.fine?1.35:1):a.fine?.0128:.0098)
    return [x,y,face(x,y)+.0038+.0016*sin(v*PI)]
   },(u,v)=>shade(blush,(s===1?.79:1.04)+.06*v),skin)
  }
 }
 band(m,Array.from({length:15},(_,j)=>{
  let t=j/7-1,x=width*t,y=crease(t)
  return [x,y,face(x,y)+.0051,.54+.46*(1-abs(t))]
 }),.0024,mouth,ink,5)
 if(!a.civil&&!a.foe||a.low)return
 markings(m,a,face)
}

export function paintMarks(m,a,mark){
 const {face}=contour(a)
 if(mark==='specs'){for(const s of [-1,1])spectacles(m,s);return}
 markings(m,{...a,scar:mark==='scar',freckles:mark==='freckles',paint:['sun','violet'].includes(mark)?mark:'',mark},face)
}
function markings(m,a,face){
 for(let s of [-1,1]){
  if(a.mark)tattoo(m,s,face,a.mark)
  if(a.scar&&s<0){
   for(let [x0,y0,x1,y1] of [[.091,.204,.069,.151],[.129,.304,.107,.253]]){
    const path=Array.from({length:8},(_,i)=>{
     let x=s*mix(x0,x1,i/7),y=mix(y0,y1,i/7)
     return [x,y,face(x,y)+.004,.1+.9*sin(i/7*PI)]
    })
    band(m,path,.0043,hue(a.skin,'793335',.72),ink)
    band(m,path.map(([x,y,z,w])=>[x-.003,y,z+.0015,w]),.0018,hue(a.skin,cream,.41),skin)
   }
  }
  if(a.freckles){
   for(let j=0;j<12;j++){
    const x=s*(.058+.07*((j*7)%13)/13),y=.184+.012*Math.sin(13*j+7*s)
    const r=.0024+.0011*sin(j*77)
    surface(m,4,1,(u,v)=>{
     const t=u*2-1
     return [x+t*r,y+(v*2-1)*sqrt(1-t*t)*r,face(x,y)+.003]
    },shade(a.skin,.55),skin)
   }
  }
  if(a.paint){
   for(let j=0;j<(a.paint==='sun'?3:1);j++){
    const color=a.paint==='sun'?'ffd46e':'9057a5'
    surface(m,2,6,(u,v)=>{
     let x=s*(.086+j*.019+.029*v+.006*(2*u-1)*(1-v))
     let y=.192+.005*j-(.047-.006*j)*v
     return [x,y,face(x,y)+.003]
    },color,ink)
   }
  }
 }
}

// Helix, bowl and lobe in one closed skin. A pointed ear draws the same rim
// out behind the head.
function ear(m,a,s){
 const near=a.fine?.957:1,size=a.fine?.92:1.06,[cx,cy,cz]=[s*.166*near,.193,-.012]
 const back=[s*.5,.02,-.866],up=[s*.12,.98,-.16],out=[s*.84,-.08,.53]
 const place=(p,q,h)=>[0,1,2].map(i=>[cx,cy,cz][i]+back[i]*p+up[i]*q+out[i]*h)
 const rim=t=>{
  // Zero points to the back of the head, a quarter turn is up.
  const c=cos(t),n=sin(t)
  let p=.0305*c*(1+.2*n),q=.059*n*(1-.08*c)
  if(a.elf){const k=exp(-(((t-.92)/.42)**2)),tip=pow(max(0,1-abs(t-.92)/1.05),1.7);p+=.075*tip+.012*k;q+=.1*tip+.012*k}
  return [p*size,q*size]
 }
 const n=a.low?14:28,rows=a.low?4:9
 surface(m,n,rows,(u,v)=>{
  const [p,q]=rim(u*TAU),front=v<.68,k=front?v/.68:1-(v-.68)/.32*.8
  const fold=front?.0125*falloff(k-.88,.12)+.006*falloff(k-.52,.12)*(q>-.02?1:.3)-.009*falloff(k,.4):-.007*sin((1-k)*4)
  return place(p*k,q*k,fold+.004)
 },(u,v)=>{
  const k=min(1,v/.68)
  return shade(hue(a.skin,'7c2824',v<.68?.42*falloff(k,.5)+.2*falloff(k-.7,.09):.1),v<.68?.82+.24*falloff(k-.9,.13):.8)
 },skin,{closed:true,flip:s})
 if(a.low)return
 if(a.fine||s<0&&a.job!=='keeper'){
  m.loop(s*.185*near,.127,.008,.0165,.0043,'e9ac45',metal,12,1.3)
  stud(m,s*.186*near,.144,.012,.0075)
 }
}
export function complexion(a,x,y,f){
 const q=abs(x),front=clamp(f*1.7,0,1),man=a.fine?0:1
 // Painted shade gathers under the brow, beside the nose and below the
 // cheekbone. Light rests on the forehead, bridge, cheeks and chin.
 const dark=(.08+.22*man)*falloff(y-.243,.017)*falloff(q-.066,.05)
  +.2*falloff(y-.236,.02)*falloff(q-.031,.014)
  +(.06+.11*man)*falloff(q-.034,.0095)*falloff(y-.185,.036)
  +(.15+.08*man)*falloff(y-.1475,.0062)*falloff(x,.031)
  +(.1+.05*man)*falloff(y-.0765,.0075)*falloff(x,.037)
  +(.015+.1*man)*falloff(q-.108,.034)*falloff(y-.134,.031)
  +.13*man*falloff(q-.049-.42*max(0,.15-y),.0075)*falloff(y-.128,.024)
  +(1-man)*.13*falloff(y-.249,.0105)*falloff(q-.078,.042)+.1*falloff(q-.15,.025)*falloff(y-.252,.05)+.2*(1-smooth(.012,.05,y))
 const bright=.1*falloff(x,.0115)*falloff(y-.195,.052)+.12*falloff(x,.013)*falloff(y-.166,.011)
  +.12*falloff(q-.107,.034)*falloff(y-.193,.0145)+.07*falloff(y-.305,.034)*falloff(x,.09)
  +.07*falloff(y-.047,.013)*falloff(x,.03)+.05*falloff(q-.07,.045)*falloff(y-.2655,.008)
 const cheek=falloff(y-.172,.027)*falloff(q-.1,.047)*front
 const tip=falloff(y-.163,.017)*falloff(x,.024)*front
 const stubble=man*(a.age>.7?.05:.11)*front*(1-smooth(.09,.152,y))
 let c=hue(a.skin,'b33b34',cheek*(a.fine?.17:.13)+tip*(a.fine?.1:.15))
 c=hue(c,'5b4a4c',stubble)
 c=hue(c,'6d2a2f',front*dark*.62)
 return shade(c,.8+.2*front-.1*smooth(.28,.398,y)+front*(bright-dark*.72))
}
export function visage(m,a){
 const {face}=contour(a)
 details(m,a,face)
 for(let s of [-1,1]){ear(m,a,s);eyes(m,a,face,s)}
}
