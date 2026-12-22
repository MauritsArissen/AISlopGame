// Horse control mesh. Coordinates are in saddle-local rest space. The
// shoulder, stifle and hock keep broad muscle insertions under the coat.
// A single surface runs across the chest, poll, muzzle, ears and four feet.
import {TAU,T,X,chain,point,I} from '../render/math.mjs'
import {feather,ease} from '../render/weights.mjs'
import {livery} from './liveries.mjs'
import {Cage,inverseBind,paintWeights as mix} from '../render/cage.mjs'
import {hue,shade,hair,leather,signed} from './people/sculpt.mjs'

const {sin,cos,abs,min,max,exp}=Math
const fall=(x,s)=>exp(-((x/s)**2))
const arc=(n,fn)=>Array.from({length:n},(_,i)=>fn(i*TAU/n,i))
const head=chain(T(0,.761,.808),X(.69))
export const sculptFrame=head
const skull=inverseBind(head)
const sign=i=>i%2?1:-1
function rim(m,rows,a,b,j,count,start,reverse=false){
 const ring=m.rim(rows,a,b,j,count)
 if(reverse)ring.reverse()
 const k=ring.indexOf(start)
 if(k<0)throw Error('Missing socket edge')
 return [...ring.slice(k),...ring.slice(0,k)]
}
function foot(i){
 const h=sign(i)*.164,rear=i>=2
 const z=rear?-.511:.416,j=rear?.098:-.065,k=rear?-.145:.053
 return {h,rear,z,j,k}
}
export function horseBind(){
 const frames=Array.from({length:28},I)
 frames[1]=frames[11]=frames[12]=frames[13]=head
 for(let i=0;i<4;i++){
  const {h,z,j,k}=foot(i)
  frames[2+i*2]=T(h,-.004,z)
  frames[24+i]=T(h,-.306,z+j)
  frames[3+i*2]=T(h,-.58,z+(i<2?.042:-.121))
  frames[16+i]=T(h,-.875,z+j+k)
 }
 // The tail bones share the same rest origin in the croup.
 frames[10]=frames[14]=frames[15]=T(0,.176,-.689)
 return frames.map(inverseBind)
}

function barrel(m){
 const profiles=[
  // longitudinal position, half-width, topline, underside
  [-.903,.084,.162,.026],[-.862,.188,.258,-.139],[-.794,.255,.314,-.212],
  [-.701,.301,.348,-.255],[-.577,.318,.354,-.246],[-.459,.31,.334,-.215],
  [-.343,.292,.302,-.223],[-.272,.281,.303,-.249],[-.151,.287,.311,-.291],
  [-.035,.297,.305,-.319],[.093,.308,.346,-.343],[.164,.313,.375,-.349],
  [.228,.32,.396,-.335],[.313,.329,.411,-.322],[.435,.337,.438,-.291],
  [.545,.319,.446,-.261],[.64,.302,.428,-.23],[.727,.239,.368,-.178],
  [.78,.154,.253,-.091],[.804,.073,.165,-.019]
 ]
 const rows=profiles.map(([z,w,top,bottom],k)=>arc(24,(t,i)=>{
  const l=sin(t),up=-cos(t),y=(top+bottom)*.5+(top-bottom)*.5*up
  const shoulder=fall(z-.457,.172)
  const rump=fall(z+.608,.194)
  const pectoral=.021*fall(up+.51,.27)*shoulder
  const flank=.033*rump*fall(up+.06,.57)
  const rib=.023*fall(z-.054,.22)*fall(up+.18,.39)
  const x=l*(w+pectoral+flank+rib)
  const leg=k<=6?6:2
  const flex=.32*(shoulder+rump)*max(0,min(1,.29-up))*abs(l)
  const wt=mix(0,leg+(l>0?2:0),flex)
  const light=.94+.15*up+.093*flank*30+.077*pectoral*41-.137*fall(z+.259,.114)*abs(l)
  return m.vertex([x,y,z],wt,light)
 }))
 m.face(rows[0],'rump')
 for(let j=1;j<rows.length;j++)m.join(rows[j-1],rows[j],'flank',i=>{
  const limb=(j>2&&j<=6||j>12&&j<=16)&&(i>=1&&i<6||i>=18&&i<23)
  return limb||j>11&&j<=18&&i>=7&&i<17
 })
 m.face(rows.at(-1),'breast')
 return rows
}

function leg(m,rows,i){
 const {h,rear,z,j,k}=foot(i),side=sign(i),b=2+i*2
 const a=rear?2:12
 let prev=rim(m,rows,a,a+4,side>0?1:18,5,rows[a+4][side>0?3:21],true)
 // Under the elbow the extensor fans into a narrow knee. Behind, the
 // stifle sweeps forward, then the tendon runs back to the point of hock.
 const profile=[
  // y, width, depth, center, outward, ridge tilt, lower contribution, shade
  [-.166,.139,rear?.203:.17,rear?-.032:-.002,.028,.14,-.295,1],
  [-.221,.118,rear?.174:.137,rear?.006:-.021,.031,.067,-.585,1.05],
  [-.265,.107,rear?.156:.121,rear?.048:-.045,.022,.031,0.27,.97],
  [-.305,.098,rear?.127:.109,rear?.085:-.062,.008,.021,0.73,.92],
  [-.353,.08,rear?.101:.093,rear?.061:-.031,.002,0,1,.86],
  [-.378,.078,.093,rear?.025:-.007,.0,0,1.018,.88],
  [-.404,.075,.088,rear?-.019:.018,0,0,1.068,.78],
  [-.442,.064,.071,rear?-.089:.045,0,0,1.259,.96],
  [-.492,.074,.086,rear?-.121:.044,.002,0,1.581,.93],
  [-.527,.065,.076,rear?-.112:.026,0,0,1.918,.84],
  [-.569,.051,.056,rear?-.091:.004,0,0,2,.96],
  [-.624,.05,.058,rear?-.069:-.01,0,0,2.035,1.04],
  [-.65,.061,.071,j+k-.012,0,0,2.129,.94],
  [-.679,.066,.079,j+k-.018,0,0,2.301,.93],
  [-.704,.061,.068,j+k-.008,0,0,2.544,1.06],
  [-.72,.071,.084,j+k+.009,0,0,2.854,.81],
  [-.732,.08,.102,j+k+.024,0,0,3,.97],
  [-.774,.093,.132,j+k+.04,0,0,3,1.02],
  [-.787,.094,.134,j+k+.041,0,0,3,.7],
  [-.802,.093,.133,j+k+.042,0,0,3,.87]
 ]
 for(const [k,[y,w,d,dz,dx,tilt,flex,ambient]] of profile.entries()){
  const ring=arc(14,t=>{
   const l=sin(t),front=cos(t),outer=side*l
   const muscle=k<5?1+.065*outer*sin(k*.84):1
   const x=h+side*dx+w*signed(l,k>=16?.76:.95)*muscle
   const fetlock=k===13?.031*max(0,-front)**2:0
   const y1=y+tilt*outer+(rear?-.028:.024)*front*fall(y+.242,.092)-fetlock
   const tendon=k>6&&k<13?.008*max(0,-front)**5:0
   const extension=.071*max(0,min(1,(-y1-.129)/.251))+.09*max(0,min(1,(-y1-.38)/.334))
   const point=[x,y1-extension,z+dz+d*front-tendon]
   const wt=flex<0?mix(0,b,max(.085,min(1,-flex+.071*outer)))
    :flex<1?{0:k===2?.145:.02,[b]:(k===2?.855:.98)-flex,[24+i]:flex}
    :flex<2?mix(24+i,b+1,flex-1):mix(b+1,16+i,flex-2)
   const light=ambient+.12*outer+.054*front+.046*cos(3*t)*fall(y+.52,.16)
   return m.vertex(point,wt,light)
  })
  m.join(prev,ring,k>=19?'shoe':k>=16?'hoof':'leg'+i)
  prev=ring
 }
 m.face(prev,'shoe')
}

function ear(m,rows,i){
 const s=sign(i),start=i?8:14
 let prev=rim(m,rows,2,5,start,2,rows[5][start+1])
 for(const [x,y,z,w,d] of [[.124,.238,-.049,.039,.043],[.121,.282,-.045,.047,.041],[.134,.334,-.057,.042,.034],[.139,.383,-.077,.026,.019],[.143,.413,-.092,.007,.004]]){
  const ring=arc(10,t=>{
   const bowl=.022*max(0,cos(t))**4*fall(y-.284,.089)
   return m.vertex(point(head,[x*s+sin(t)*w,y,z+cos(t)*d-bowl]),mix(1,12+i,min(1,(y-.201)*11)),1-bowl*12)
  })
  m.join(prev,ring,k=>(k<2||k>7)&&y>.23?'ear':'tip')
  prev=ring
 }
 m.face(prev,'tip')
}
function face(m){
 const profiles=[
  [-.233,.053,.088,.035],[-.203,.107,.144,.012],[-.145,.162,.188,.009],
  [-.092,.198,.211,.008],[-.033,.209,.238,.006],[.029,.219,.246,.001],
  [.103,.218,.232,-.008],[.172,.198,.212,-.018],[.226,.17,.184,-.031],
  [.298,.139,.161,-.041],[.382,.126,.143,-.049],[.45,.126,.134,-.052],
  [.488,.139,.131,-.057],[.532,.148,.135,-.058],[.575,.134,.116,-.061],
  [.606,.107,.099,-.064],[.625,.063,.062,-.061]
 ]
 const rows=profiles.map(([z,w,d,y],h)=>arc(24,t=>{
  const l=sin(t),up=-cos(t),mouth=fall(z-.56,.1)
  const nose=mouth*fall(up-.31,.28)*.016
  const orbital=fall(z-.199,.071)*fall(up-.343,.227)
  const cheek=fall(up+.43,.39)*fall(z-.059,.114)
  const jaw=.025*cheek
  const p=[l*(w+jaw+nose-.017*orbital),y+up*d-.013*cheek,z]
  const lower=max(0,min(1,(-up-.15)*2.5))*max(0,min(1,(z-.021)*4.2))
  const wt=z>.07?mix(1,11,lower):mix(0,1,.94+.051*up)
  return m.vertex(point(head,p),wt,.91+.09*up-.34*orbital+.186*cheek+.1*fall(up-.71,.212))
 }))
 m.face(rows[0],'poll')
 for(let j=1;j<rows.length;j++)m.join(rows[j-1],rows[j],j<=10?'face':j<=12?'nose':'muzzle',
  k=>j>1&&j<=7&&(k<5||k>=19)||j>2&&j<=5&&(k>=8&&k<10||k>=14&&k<16))
 for(let i=0;i<2;i++)ear(m,rows,i)
 m.face(rows.at(-1),'muzzle')
 return rows
}
function arch(m,b,f){
 let prev=rim(m,b,11,18,7,10,b[18][12])
 // The throatlatch sweeps back below the jaw. Carry the mane up the
 // opposite side of the arch with one uninterrupted dorsal ridge.
 const rows=[
  [.23,.281,.278,.519,.024,.016],[.297,.254,.258,.534,-.025,.07],
  [.348,.231,.244,.559,-.064,.136],[.425,.209,.22,.571,-.11,.253],
  [.494,.185,.197,.589,-.14,.381],[.547,.174,.179,.606,-.155,.572],
  [.604,.164,.165,.633,-.165,.774]
 ]
 for(const [y,w,d,z,tilt,share] of rows){
  const ring=arc(24,t=>{
   const side=sin(t),front=cos(t),crest=max(0,-front)**5
   const ligament=.028*fall(front+.112,.44)*fall(y-.437,.232)
   return m.vertex([(w+ligament)*side,y+tilt*front,z+d*front-.039*crest],mix(0,1,share),.966+ligament*3-.19*crest-.083*max(0,front))
  })
  m.join(prev,ring,'neck')
  prev=ring
 }
 const throat=rim(m,f,1,7,19,10,f[7][0],true)
 m.join(prev,throat,'throat')
}
export function sculptHorse(){
 const m=new Cage(),bar=barrel(m)
 for(let i=0;i<4;i++)leg(m,bar,i)
 const skull=face(m)
 arch(m,bar,skull)
 // The feathering over the fetlock must flex with the hoof. Keep the
 // iron shoe rigid and leave the poll to the separately painted bridle.
 return feather(m.finish(),(_,y)=>.423*ease((y+.94)*3.7)*ease((.438-y)*2.8),.423,-.456)
}

const plain=livery()
export function paintHorse(group,{pos:[x,y,z],normal:[nx,ny,nz],light},a=plain){
 let color=a.coat,mat=hair
 const night=a.id==='nightbloom'
 const dapple=.028*cos(27*x+13*y-11*z)+.028*sin(19*y+3*z+3*sin(6*x-z*4))
 light+=dapple
 switch(group){
  case 'muzzle':case 'nose':case 'face':case 'poll':case 'neck':case 'throat':{
   const [u,v,q]=point(skull,[x,y,z])
   const bridge=.032+.009*cos(q*19.7)+.028*fall(q-.166,.058)+.026*fall(q-.529,.059)
   const spot=.008*sin(19*q)+.008*cos(q*42)
   const blaze=ease((v+.039)*13)*ease((bridge-abs(u-spot)+.011)*71)*ease((q-.061)*12)
   const patch=fall(v-.06,.074)*fall(q-.216,.137)
   const cheek=fall(q-.059,.114)*fall(v+.106,.089)
   const coat=hue(a.coat,a.light,.307*cheek+.41*max(0,ny))
   const muzzle=hue(a.point,'291425',.21+.171*ease((q-.564)*52))
   color=hue(hue(coat,muzzle,ease((q-.336)*4.84)),a.pale,blaze)
   light+=.142*cheek-.149*patch+.039*sin(q*51+cos(y*8))-.164*fall(z-.704,.151)*fall(y-.482,.174)
   break
  }
  case 'ear':color=hue(a.light,'c35466',.5);break
  case 'tip':color=a.point;break
  case 'hoof':color=night?'68488d':'352635';mat=leather;break
  case 'shoe':color=night?'b39aca':'54424a';mat=leather;break
  default:
   if(group.startsWith('leg')){
    const i=+group.at(-1),seam=-.574+.031*sin(i*7)+.043*sin(25*z+37*x)+.011*cos(51*x)
    const soot=max(0,min(1,(-.29-y)*6))
    const sock=max(0,min(1,(seam-y)*95+.5))
    color=hue(hue(a.coat,a.point,soot),a.pale,sock)
   }else{
    color=hue(a.coat,a.light,.68*max(0,ny+.41*abs(nx)))
    if(night||a.id==='rosesteed'){
     const mottling=cos(28*z+5*sin(6*x+8*y))+cos(39*y+2*sin(31*z))-.8*sin(27*x-7*y+4*z)
     const spots=min(1,max(0,(mottling-(night?2.45:1.75))*(night?4:1.14)))
     color=hue(color,night?a.gem:a.pale,spots*(night?.95:.61))
    }
    light*=.93+.092*ny
   }
 }
 return [shade(color,light),mat,[x*1.9+z,y+z*.28]]
}
