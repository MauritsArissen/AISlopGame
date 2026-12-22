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
 const jaw=a.elf?(fine?a.paint==='sun'?.946:.817:.916):fine?(a.smile?1.048:a.freckles?.971:.897):wide?1.14:a.beard==='scruff'?.927:1.086
 const chin=fine?.89:wide?1.06:1
 const wt=fine?.976:wide?1.065:1
 const nose=(fine?a.freckles?.032:a.smile?.041:.047:wide?.068:a.elf?.061:.054)+a.age*.01
 const shape=[
  [.014,.026*jaw,.045, .081], [.023,.068*jaw,.094,.061],
  [.045,.107*jaw,.13,.033], [.064,.13*jaw,.147,.019],
  [.083,.143*jaw,.15,.016], [.105,.149*jaw,.157,.015],
  [.122,.152*jaw,.16,.012], [.141,.161*mix(jaw,wt,.57),.163,.009],
  [.16,.164*wt,.166,.01], [.182,.173*wt,.169,.005],
  [.205,.175*wt,.171,.002], [.225,.176*wt,.169,.002],
  [.247,.178*wt,.173,.006], [.269,.177*wt,.18,.007],
  [.29,.176*wt,.184,.004], [.327,.173*wt,.189,-.004],
  [.364,.164*wt,.183,-.007], [.397,.144*wt,.163,-.009],
  [.427,.107*wt,.122,-.009], [.441,.056*wt,.073,-.015], [.446,.002,.003,-.014]
 ]
 function face(x,y){
  const [,r,d,z]=profile(shape,y),u=abs(x)/r,w=max(0,1-pow(min(u,1),2.42))**.45
  const ridge=nose*falloff(x,.025+(fine?0:.006))*(.67*falloff(y-.162,.026)+.56*falloff(y-.19,.063))
  const nostril=.018*falloff(abs(x)-.025,.014)*falloff(y-.157,.012)
  const socket=.017*falloff(abs(x)-.079,.054)*falloff(y-eyeLine,.025)
  const cheek=(fine?.011:.015)*falloff(abs(x)-.098,.041)*falloff(y-.18,.031)
  const lip=.008*falloff(y-.104,.017)*falloff(x,.063)
  const bridge=.009*falloff(y-.263,.021)*falloff(abs(x)-.064,.06)
  return z+d*w+(ridge+nostril-socket+cheek+lip+bridge)*min(1,w*3)+.021*(chin-1)-.004*falloff(y-.135,.009)*falloff(x,.009)
 }
 return {shape,face}
}

function eyes(m,a,face,s){
 const youthful=a.fine,stern=a.brow<-.16
 const w=youthful?.055:stern?.054:.052,center=a.job==='smith'?.085:.077
 const tilt=a.smile?.002:a.elf?.009:youthful?.006:stern?.009:.004
 const radius=youthful?.0235:.019
 const height=youthful?.026:stern?.019:a.smile?.023:.021
 const brows=a.civil||a.foe?hue(a.hair,'22131e',a.age>.7?.42:.57):shade(a.hair,.61)
 const extent=t=>max(0,1-t*t)
 const upper=t=>eyeLine+tilt*t+height*extent(t)**.72-.002
 const lower=t=>eyeLine+tilt*t-(youthful?.016:.013)*extent(t)**.84-.002
 const at=t=>s*(center+t*w)
 const front=(x,y)=>face(x,y)+.0065+.006*max(0,1-((abs(x)-center)/w)**2)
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
  m.tube(line(upper,-1,11,.214,youthful?.0066:.005,.0008),lid,ink,6,.82)
  m.tube(line(lower,-.94,9,.24,.0031,0),hue(a.skin,lid,.68),ink,5,.79)
  if(youthful&&!a.low){
   const x=at(.97)
   m.relief([[x,upper(.97)-.002,front(x,upper(.97))+.001],
             [at(1.32),upper(.76)+.012,front(at(1.32),upper(.76))+.002],
             [at(.49),upper(.49)+.004,front(at(.49),upper(.49))+.003]],.003,lid,ink)
  }
 })
 // Sculpted brows taper into the temples, with a warmer crease underneath.
 const brow=t=>eyeLine+(youthful?.047:.043)+.006*cos((t-.36)*PI*.89)-a.brow*t*.064-(t>.56?.012*(t-.56):0)
 m.part(18,()=>{
  const arc=[-1.08,-.9,-.36,.3,.77,1.22].map((t,i)=>{
   let x=at(t),y=brow(t)
   return [x,y,face(x,y)+.008,([.2,.89,1,.86,.54,.055][i])*(youthful?.009:.015),.006]
  })
  lock(m,arc,brows,[0,0,1],hair,a.low)
 })
 if(a.low)return
 function wrinkle(t,f){let x=at(t),y=f(t);return [x,y,face(x,y)+.0023]}
 const fold=Array.from({length:9},(_,i)=>[...wrinkle(i*.228-.89,t=>upper(t)+.011+.006*extent(t)),max(.08,sin(i*PI/8))])
 band(m,fold,.00195,hue(a.skin,lid,.49),ink,4)
 if(a.age){
  for(let n=0;n<2;n++)band(m,Array.from({length:8},(_,i)=>[...wrinkle(i*.22-.63,t=>lower(t)-.012-.007*n+.004*t),max(.04,sin(i*PI/7))]),.0024,hue(a.skin,lid,.35*a.age),ink,4)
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
 const blush=hue(a.skin,'a02d2e',a.fine?.61:.32)
 const mouth=hue(a.skin,'3d1521',.81)
 const width=a.smile?.061:a.fine?.051:.057
 const crease=t=>.102+(.0015+.012*a.smile+.035*(a.brow+.1))*t*t-.0021*cos(t*PI)+(a.freckles||a.scar?.005:.001)*t
 if(!a.low){
  for(let s of [-1,1]){
   const tip=Array.from({length:6},(_,i)=>{
    let x=s*(.013+i*.0046),y=.15+.002*cos((i-3)*.84)
    return [x,y,face(x,y)+.0029,.003*max(.1,sin(i/5*PI))]
   })
   m.tube(tip,hue(a.skin,lid,.6),ink,5)
  }
  for(const s of [-1,1]){
   surface(m,14,2,(u,v)=>{
    let t=u*2-1,x=t*width,y=crease(t)+s*v*(1-t*t)*(s>0?.008-.0025*cos(t*8):.011)
    return [x,y,face(x,y)+.0038+.0016*sin(v*PI)]
   },(u,v)=>shade(blush,(s===1?.79:1.04)+.06*v),skin)
  }
 }
 band(m,Array.from({length:15},(_,j)=>{
  let t=j/7-1,x=width*t,y=crease(t)
  return [x,y,face(x,y)+.0051,.54+.46*(1-abs(t))]
 }),.0031,mouth,ink,5)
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

function ear(m,a,s){
 const base=a.skin
 const points=a.elf?
  [[.152,.129,.001],[.192,.15,.02],[.243,.211,-.025],[.344,.319,-.13],[.23,.264,-.037],[.18,.255,.014],[.153,.219,.026]]:
  [[.145,.128,.004],[.188,.141,.02],[.208,.194,.013],[.212,.234,-.007],[.197,.253,-.009],[.176,.252,.007],[.151,.217,.024]]
 const rim=points.map(([x,y,z])=>[s*x,y,z])
 m.relief(rim,.036,base,skin)
 if(a.low)return
 const hollow=rim.map(([x,y,z])=>[mix(x,s*.177,.32),mix(y,.184,.37),mix(z,.021,.34)+.009])
 m.relief(hollow,.003,hue(base,'7c2824',.47),skin)
 band(m,rim.slice(1).map(([x,y,z],i)=>[x,y,z+.005,[.82,1,.12,.87,1,.9][i]]),.009,shade(base,1.08),skin)
 if(a.fine||s<0&&a.job!=='keeper'){
  m.loop(s*.185,.132,.011,.018,.0047,'e9ac45',metal,9,1.35)
  stud(m,s*.186,.151,.02,.0084)
 }
}

export function complexion(a,x,y,f){
 const front=clamp(f*1.7,0,1)
 const cheek=falloff(y-.176,.028)*falloff(abs(x)-.105,.056)*front
 const ao=.2*falloff(y-.241,.028)*falloff(abs(x)-.078,.057)+.08*falloff(y-.14,.008)*falloff(x,.042)
 const intensity=.79+.214*front-ao+.05*falloff(y-.209,.102)-.2*smooth(.28,.398,y)
 const shadow=falloff(y-.151,.013)*falloff(x,.037)*.21
 const side=falloff(y-.185,.046)*falloff(abs(x)-.025,.009)*.066
 return shade(hue(a.skin,'bd4545',cheek*.29),intensity+.112*falloff(y-.173,.018)*falloff(x,.017)-shadow-side)
}
export function visage(m,a){
 const {face}=contour(a)
 details(m,a,face)
 for(let s of [-1,1]){ear(m,a,s);eyes(m,a,face,s)}
}
