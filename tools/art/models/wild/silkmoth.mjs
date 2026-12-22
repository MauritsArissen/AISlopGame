import {PI,TAU,T,X,S,chain} from '../../render/math.mjs'
import {hue,hair,shade,lock,cream,leather,stud,band,metal,gold,fabric} from '../people/sculpt.mjs'
import {projector,drape} from '../../render/drape.mjs'
import {jewel} from '../people/insignia.mjs'
import {arc,steps,mix,sat,fall,socket,Creature,trunk,tuft} from './sculpt.mjs'
const {cos,sin,abs,min,max,sqrt}=Math

// Six legs and four wings leave the thorax in paired sockets. Both faces
// of the curved membrane are part of the skin. Colour and veins stay on
// the wing as the outer joints lag behind each change of direction.
const palette={
 moth:['251843','433786','40b1a2','b1ffbb','f8cd51'],
 couture:['341839','672783','de567c','ffb070','70eadf'],
 lanternfly:['39152b','9e2838','f7761e','ffdc42','fff298']
}
const shape=[
 ['wick',.024,1.027,-.683,1.008,-.664,21],
 ['wick',.071,1.128,-.63,1.021,-.602,21],
 ['abdomen',.091,1.204,-.53,1.049,-.494,mix(20,21,.368)],
 ['abdomen',.131,1.282,-.441,1.08,-.408,20],
 ['abdomen',.146,1.361,-.341,1.118,-.315,mix(0,20,.62)],
 ['abdomen',.159,1.417,-.253,1.141,-.239,mix(0,20,.151)],
 ['thorax',.183,1.472,-.181,1.148,-.178,0],
 ['thorax',.194,1.522,-.126,1.134,-.127,0],
 ['thorax',.198,1.54,-.076,1.124,-.079,0],
 ['thorax',.205,1.556,-.016,1.115,-.024,0],
 ['thorax',.208,1.552,.041,1.111,.036,0],
 ['thorax',.204,1.538,.101,1.115,.102,0],
 ['thorax',.191,1.51,.153,1.134,.157,0],
 ['neck',.162,1.504,.186,1.161,.178,mix(0,1,.46)],
 ['head',.177,1.533,.242,1.183,.214,mix(0,1,.849)],
 ['head',.214,1.56,.311,1.196,.29,1],
 ['head',.211,1.54,.397,1.217,.381,1],
 ['head',.167,1.497,.463,1.244,.449,1],
 ['head',.097,1.41,.517,1.263,.489,1],
 ['head',.032,1.332,.534,1.294,.529,1]
]
function leg(a,rows,s,i){
 const j=14+2*i+(s+1)/2,c=a.c,q=5+i*3,z=(shape[q+1][3]+shape[q][3])*.5
 const x=.119,y=1.216,sweep=i-1
 a.joint(j,x*s,y,z)
 let rim=socket(c,rows,q,q+1,s>0?1:16,3,rows[q+1][s>0?2:18],-1)
 const limb=[
  [.138,1.121,.006,.022,.34],[.172,1.083,.041,.026,.79],
  [.211,1.049,.089,.023,1],[.242,1.017,.1,.027,1],
  [.234,.982,.121,.023,1],[.198,.944,.164,.017,1],[.166,.93,.201,.005,1]
 ]
 for(const [k,[u,h,d,r,w]] of limb.entries()){
  const ring=arc(8,t=>c.vertex([s*u+r*sin(t),h+.013*i+sin(t)*s*r*(k<4?.384:-.9),
   z+d*sweep+r*cos(t)],mix(0,j,w),.817+.162*sin(t)*s))
  c.join(rim,ring,k===3?'knee':k>3?'foot':'leg')
  rim=ring
 }
 c.face(rim,'foot')
}
function contour(k,lower,kind){
 const tongue=kind==='couture'?1.17:kind==='lanternfly'?.76:1
 const horn=kind==='lanternfly'?1.18:kind==='couture'?.924:1
 const span=(lower?.829:1.168)*horn
 const x=.236+span*k
 const feather=sin(PI*k)**.71
 const fringe=.029*sin(k*PI*7.2+.63)+.037*sin(PI*k*12.7)
 let high,low
 if(lower){
  high=1.333-.055*k-.036*(1-feather)
  low=1.218-.627*feather-.341*fall(.758-k,.109)*tongue-.072*k+fringe*feather
 }else{
  high=1.507+.734*feather+.304*k-.065*sin(k*TAU)-.014*cos(21*k)
  low=1.377+.082*k+.223*k**3+fringe*feather
 }
 const taper=.244+.756*sat((1-k)*16)
 const center=(high+low)*.5
 return [x,center,.5*(high-low)*taper,span]
}
function wing(a,rows,s,lower){
 const c=a.c,j=(lower?4:2)+(s+1)/2,q=lower?5:9,col=s>0?5:12
 const root=lower?-.141:.077
 const anchor=lower?1.347:1.411
 a.joint(j,.173*s,anchor,root)
 a.joint(j+8,s*(lower?.584:.721),anchor,root)
 let rim=socket(c,rows,q,q+3,col,3,rows[q+3][s>0?6:14],s)
 for(let row=0;row<=24;row++){
  const k=.029+.971*row/24
  const [x,y,h,span]=contour(k,lower,a.kind)
  const weight=row<3?mix(0,j,[.351,.756,.918][row]):mix(j,j+8,sat((x-abs(a.joints[j+8][0]))*3.724+.511))
  const ring=arc(row<2?16:32,t=>{
   const l=-sin(t),width=cos(t)
   const flare=(lower?1:-1)*.056*l*k
   const z=root-.158*k*k+.026*sin(7*k) +(.027*l+flare)*sat(16*(1-k))
   const d=(.019+.019*fall(k,.169))*(1-.273*k)
   return c.vertex([s*x,y+l*h+(lower?.073*fall(k,.184):0),z+d*width],weight,.958+.09*abs(width))
  })
  c.join(rim,ring,lower?'hind':'fore');rim=ring
 }
 c.face(rim,lower?'hind':'fore')
}
function scales(kind,lower,pos){
 const [x,y]=pos,[rim,base,field,light,iris]=palette[kind]
 const span=contour(.5,lower,kind)[3]
 const k=sat((x-.236)/span),[u,cy,h]=contour(min(k,.978),lower,kind)
 const v=.5+.5*(y-cy)/max(h,.012),l=lower?1-v:v
 const fringe=sin(13*PI*k+.981)+.7*cos(2.3*PI*l)
 // A bar of colour, a crescent, rows of pearls and fine interrupted
 // quills. Paint both sides by their rest coordinates, including folds.
 const pigment=sat(1.295-.777*k-.77*abs(l-.661)+.143*fringe)
 const current=lower?l*.593+k*.779:l*.622+k*.892
 const vein=13.14*Math.atan2(l+.082+.18*(k-.5)**2,k+.051)+.44*sin(k*8+.5)
 const sine=abs(sin(vein))
 const braid=abs(sin(11.451*current+.31*fringe))
 const pearl=fall(current-1.189,.048)*fall(sine,.543)
 let c=hue(base,field,pigment)
 c=hue(c,rim,.52*fall(sine,.339))
 c=hue(c,light,sat(.137*braid+1.48*pearl))
 const trim=min(min(l,1-l)*2*h,(1-k)*span)
 c=hue(c,rim,sat((.054-trim)*34))
 const m=k-(lower?.617:.691),n=(y-(lower?.894:1.939))/span
 const d=sqrt((m-.147*n)**2+(.936*n)**2)
 const size=lower?.179:.138
 if(d<size*1.229){
  const ring=d/size
  let color=hue(iris,rim,sat((ring-.656)*6.13))
  color=hue(rim,color,.132)
  c=hue(c,color,sat((1.158-ring)*6.53))
 }
 return c
}

// Silk scales form a pearl, a crescent and a spindle-shaped glint. Sample
// the two surfaces independently so a bent wing is painted on both sides.
function eyespots(kind,{sculpture,mesh}){
 const [rim,base,field,light,iris]=palette[kind]
 for(const lower of [false,true])for(const s of [-1,1]){
  const span=contour(.5,lower,kind)[3]
  const x=s*(.236+(lower?.617:.691)*span),y=lower?.894:1.939
  const size=lower?.113:.125
  const ray=projector(sculpture,(g,f)=>{
   if(g!==(lower?'hind':'fore'))return false
   const [u,v]=sculpture.v[f[0]].pos
   return abs(u-x)<.226&&abs(v-y)<.226
  })
  for(const d of [-1,1]){
   const at=(u,v)=>{
    const a=TAU*u,t=v*(1+.064*cos(a*3-.61))
    const dx=size*(cos(a)*t+.132*sin(a)*t)
    const dy=size*1.117*sin(a)*t
    return [ray([x+s*dx,y+dy,d],[0,0,-d]),.004+.005*(1-v)]
   }
   drape(mesh,24,12,at,(u,v)=>{
    const a=u*TAU,b=.573+.419*sin(a-.765)
    const edge=hue(base,iris,sat(1.335*b+.197))
    const field=hue(rim,edge,sat((v-.483+.064*sin(a))/.116))
    const dash=abs(v*cos(a))*4.416+abs(v*sin(a))*2.399
    return hue(hue(field,rim,sat((v-.794)*6.511)),cream,sat((1.173-dash)*4.237))
   },fabric,{closed:true,flip:-s*d})
  }
 }
}

function plume(a,s,base,tint){
 const j=s>0?7:6
 a.joint(j,.093*s,1.503,.316)
 a.attach(j,m=>m.at(chain(T(.092*s,1.493,.317),S(s,1,1)),()=>{
  const arc=t=>[.351*t*t,.407*sin(t*1.912),.126*sin(2.94*t)]
  band(m,steps(19,t=>[...arc(t),1-.76*t]),.018,gold,hair)
  for(let i=1;i<12;i++){
   const k=i/12,[x,y,z]=arc(k)
   const size=.098*sin(k*PI)
   for(const d of [-1,1]){
    const [u,v,w]=arc(k+.041)
    tuft(m,[[x,y,z,.004],[u-.488*size*d,v+.518*size*d,w,.018],
     [u+.019-.623*size*d,v+size*d,w,.001]],i>9?tint:base)
   }
  }
  const [x,y,z]=arc(1)
  stud(m,x,y,z,.021,tint)
 }))
}

function finery(a){
 const [rim,base,field,light,iris]=palette[a.kind]
 const royal=a.kind==='couture'
 for(let i=0;i<18;i++){
  const t=TAU*i/18,s=sin(t),c=cos(t),high=.259+.046*cos(t*5)
  a.attach(0,m=>{
   lock(m,[[.089*s,1.317+.114*c,.169,.05],[.181*s,1.334+.194*c,.176,.061],
    [.226*s,1.323+.238*c,.135,.064],[s*high,1.344+high*c,.026,.004]],
    hue(royal?light:cream,field,.39+.36*cos(t*5)),[s,c,.567],hair)
  })
 }
 a.attach(1,m=>{
  const curl=t=>[.032*sin(t*PI),1.312-.124*t-.061*sin(2.41*PI*t),.497+.121*(1-cos(t*2.7*PI))]
  band(m,steps(29,t=>[...curl(t),1-.746*t]),.022,'c88951',leather)
  jewel(m,0,1.49,.466,.033,iris,1.421)
  if(royal){
   for(const s of [-1,1])for(let i=0;i<3;i++){
    const x=s*(.084+i*.046)
    lock(m,[[x*.633,1.47,.412,.009],[x,1.542,.372,.057],[x*1.13,1.581,.331,.064],
     [x*1.314,1.709-i*.06,.272,.009]],i===1?light:gold,[s,.641,.79],metal)
   }
   m.at(chain(T(0,1.576,.377),X(-.377)),()=>jewel(m,0,0,.01,.062,iris,1.382))
  }
 })
}
export function silkmoth(kind){
 const a=new Creature(kind),[rim,base,field,light,iris]=palette[kind]
 a.joint(0,0,1.33,0);a.joint(1,0,1.361,.297)
 a.joint(20,0,1.245,-.314);a.joint(21,0,1.145,-.504)
 const holes=[5,9].flatMap(q=>[5,12].map(i=>[q,q+3,i,3]))
 for(const q of [5,8,11])for(const i of [1,16])holes.push([q,q+1,i,3])
 const rows=trunk(a.c,shape,20,holes)
 for(const s of [-1,1]){
  wing(a,rows,s,false);wing(a,rows,s,true)
  for(let i=0;i<3;i++)leg(a,rows,s,i)
  plume(a,s,field,light)
 }
 a.eyes([.162,1.401,.463,.077,.742,.211],iris,true,m=>{
  tuft(m,[[-.064,.047,-.019,.003],[.017,.087,-.007,.022],[.093,.103,-.081,.002]],field)
 })
 finery(a)
 const result=a.finish((group,{pos:[x,y,z],normal:[nx,ny,nz],light:l})=>{
  if(group==='fore'||group==='hind')return [shade(scales(kind,group==='hind',[abs(x),y]),l+.07),fabric]
  if(group==='wick')return [iris,metal]
  if(group==='abdomen'){
   const wave=.5+.5*cos(z*67+ny*1.761)
   return [shade(hue(base,light,wave**2*.713),l+.054),hair]
  }
  if(group==='knee'||group==='foot')return [shade(gold,l),leather]
  const fuzz=cos(57*y+13*x+22*z)
  return [shade(hue(rim,base,sat(.351+.309*ny-.43*nz)),l+.195+.073*fuzz),hair]
 })
 eyespots(kind,result)
 return result
}
