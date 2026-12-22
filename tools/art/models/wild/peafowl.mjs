import {TAU,PI,T,X,S,chain} from '../../render/math.mjs'
import {arc,steps,mix,sat,fall,socket,Creature,trunk,tuft} from './sculpt.mjs'
import {hue,hair,shade,surface,cream,leather,stud,patch,band,metal,gold} from '../people/sculpt.mjs'
import {jewel} from '../people/insignia.mjs'
const {cos,sin,abs}=Math
const paint={
 petrel:['385080','252953','4a88a0','e6ecda','a8eafe','291f47'],
 whiteout:['cfe3e9','323861','8fb9e6','5f71bc','97f7fb','3a4070'],
 sungold:['e79924','582148','b83839','f7a037','fff38a','2e2339'],
 chough:['4d2947','231d32','825273','ce6f41','ffa848','2c1832'],
 vespers:['eee1b8','442341','912847','a01636','ffc25c','453344'],
 plume:['10549f','18316a','18877c','3cbe86','77d8d1','122851'],
 lancer:['4142ac','221950','5d3b88','3e7ebb','56c7e9','281742'],
 pretender:['b52b38','5f182c','992339','e96939','fff0c4','722036'],
 sunbird:['de6c27','671e3d','186678','349da6','fbba52','192c58']
}
const profiles=[
 ['train',.076,1.017,-.641,.86,-.59,3],
 ['train',.164,1.047,-.525,.751,-.476,mix(3,0,.524)],
 ['rump',.217,1.039,-.398,.658,-.382,0],
 ['rump',.261,1.026,-.289,.572,-.294,0],
 ['side',.297,1.019,-.176,.512,-.184,0],
 ['side',.318,1.025,-.097,.494,-.092,0],
 ['side',.326,1.045,.006,.492,.013,0],
 ['side',.309,1.064,.079,.498,.097,0],
 ['side',.265,1.108,.158,.548,.197,mix(0,2,.119)],
 ['bib',.231,1.142,.207,.623,.314,mix(0,2,.249)],
 ['bib',.191,1.182,.23,.747,.409,mix(0,2,.379)],
 ['bib',.141,1.252,.236,.948,.471,mix(0,2,.776)],
 ['neck',.114,1.321,.249,1.173,.462,2],
 ['neck',.094,1.375,.279,1.28,.462,2],
 ['neck',.103,1.487,.312,1.359,.503,mix(2,1,.388)],
 ['crown',.153,1.599,.352,1.415,.542,mix(2,1,.866)],
 ['crown',.162,1.657,.445,1.421,.586,1],
 ['cheek',.153,1.648,.552,1.437,.642,1],
 ['cheek',.106,1.593,.646,1.45,.671,1],
 ['beak',.071,1.551,.703,1.452,.722,1],
 ['beak',.063,1.522,.757,1.465,.777,1],
 ['beak',.024,1.481,.823,1.441,.809,1],
 ['beak',.004,1.436,.834,1.43,.828,1],
]
// The quill, vane and eyespot bend together. Each thread of ticking
// follows the central shaft so the pattern survives a half-open fan.
function train(a,i){
 const [p,d,w,c,e,eye]=paint[a.kind],s=(i-6)/6
 const len=((a.kind==='petrel'?.91:a.kind==='whiteout'?2.17:a.kind==='sungold'?2.05:a.kind==='chough'?1.21:a.kind==='vespers'?1.9:1.68)-.366*s*s)*(a.kind==='lancer'&&i%2?.873:1)
 const span=.162-.039*s*s
 const shape=(k,l,z=0)=>{
  const width=span*(.114+.251*k+.665*fall(k-.846,.126))*sat((1-k)*26)
  return [l*width+s*.096*k*k,len*k,-k*k*.118+.043*sin(k*PI)+z-.046*l*l*k-.005*abs(i-6)]
 }
 a.attach(10+i,m=>{
  m.at(T(0,.884,-.498),()=>{
   surface(m,7,23,(u,v)=>shape(v,2*u-1),(u,v)=>shade(hue(w,c,sat(v*1.29)),.79+.148*abs(u-.5)+.185*Math.cos(v*54+abs(u-.5)*7)),hair)
   const curve=steps(17,(k)=>[...shape(k,0,.008),1-.91*k])
   band(m,curve,.017,i%2?d:gold,hair,6)
   for(let j=0;j<7;j++)for(const side of [-1,1]){
    const v=.209+j*.078
    band(m,[shape(v,0,.006),shape(v+.036,side*.645,.009),[...shape(v+.062,side*.999,.01),.31]],.004,i%2?c:e,hair,4)
   }
   for(const [w0,h,r,col,z] of [[.72,.071,.849,d,.019],[.681,.064,.853,gold,.024],[.523,.057,.857,e,.029],[.366,.042,.847,eye,.034],[.166,.021,.847,p,.039]]){
    surface(m,12,3,(u,v)=>shape(r+h*v*cos(u*TAU),w0*v*sin(u*TAU),z),()=>col,hair)
   }
   if(['pretender','lancer','vespers'].includes(a.kind)){
    tuft(m,[[...shape(.919,0),.035],[...shape(.968,0,.018),.053],[.121*s,len+.133-.044*(i%2),-.146,.001]],i%2?gold:e)
   }
  })
 })
}
function foot(a,rows,side){
 const j=side>0?6:4,c=a.c,x=.132*side
 a.joint(j,x,.699,.048);a.joint(j+1,x,.305,-.071)
 const ankle=side>0?24:23
 a.joint(ankle,x,.078,.037)
 let prev=socket(c,rows,4,7,side>0?1:12,3,rows[7][side>0?2:14],-1)
 const path=[
  [.482,.093,-.036,-.44,.084],[.429,.077,-.012,-.86,.032],[.399,.068,.018,.062,.007],[.357,.034,-.021,.151,0],
  [.301,.033,-.071,.558,0],[.264,.027,-.056,.931,0],[.127,.022,-.006,1.08,0],[.072,.026,.037,1.645,0],[.042,.061,.078,2,0],[.016,.047,.106,2,0]
 ]
 for(const [i,[y,r,z,k,tilt]] of path.entries()){
  const ring=arc(10,t=>c.vertex([x+sin(t)*r,y+sin(t)*tilt*side,z+r*cos(t)*1.32],k<0?mix(0,j,-k):k<=1?mix(j,j+1,k):mix(j+1,ankle,k-1)))
  c.join(prev,ring,i<3?'side':'foot')
  prev=ring
 }
 c.face(prev,'foot')
 a.attach(ankle,m=>{
  for(let k=-1;k<=1;k++)m.tube([[x,.038,.084,.027],[x+k*.059,.042,.173,.016],[x+k*.089,.013,k?.244:.298,.004]],'c38445',leather,7)
  m.tube([[x,.056,.031,.024],[x,.035,-.028,.018],[x,.019,-.106,.004]],gold,leather)
 })
}
function wing(a,side){
 const [p,d,w,c,e]=paint[a.kind],j=side>0?9:8
 a.joint(j,side*.222,.906,.139)
 a.attach(j,m=>m.at(chain(T(side*.23,.906,.129),S(side,1,1)),()=>{
  for(let n=0;n<3;n++)for(let i=0;i<8;i++){
   const k=i/7,base=[.004+n*.043,-.021-.049*n,.06-.171*k]
   const y=.094-.385*k+.029*n,z=-.725+.362*k+n*.193,dx=.119+.034*n-.046*(k-.5)**2
   const color=n===0?(i%2?p:d):n===1?(i%2?w:c):i%2?c:e
   tuft(m,[[...base,.029],[dx*.933,y*.53,z*.343,.091],[dx*.847,y*.789,z*.759,.081],[dx*.513,y,z,.004]],color,[1,0,0])
   if(!n)band(m,[[dx*.933,y*.512,z*.361],[dx*.851,y*.804,z*.751],[dx*.513,y,z,.18]],.005,cream,hair,5)
  }
  if(a.kind==='lancer')for(let j=0;j<3;j++)patch(m,[[.207,-.064-j*.047,-.112],[.156,-.023-j*.041,-.271],[.119,-.011-j*.06,-.416],[.171,-.084-j*.047,-.26]],gold,metal,.013)
 }))
}
export function peafowl(kind){
 const a=new Creature(kind),[p,d,w,c,e]=paint[a.kind]
 a.joint(0,0,.801,0);a.joint(1,0,1.515,.483);a.joint(2,0,.942,.292);a.joint(3,0,.884,-.498)
 const rows=trunk(a.c,profiles,16,[[4,7,1,3],[4,7,12,3]])
 for(let i=0;i<13;i++){
  a.joint(10+i,0,.884,-.498)
  train(a,i)
 }
 for(const s of [-1,1]){
  foot(a,rows,s);wing(a,s)
 }
 a.eyes([.132,1.538,.61,.046,.819,.198],e,true,m=>{
  tuft(m,[[-.053,.037,-.024,.004],[.024,.069,-.01,.018],[.117,.076,-.023,.002]],d)
 })
 a.attach(1,m=>{
  for(let i=-2;i<=2;i++){
   const x=i*.071,y=1.927-.036*abs(i),z=.363+.035*i
   const top=[x,y,z]
   band(m,[[0,1.608,.477],[x*.414,y-.141,z+.029],top],.009,kind==='pretender'?gold:w,hair)
   tuft(m,[[x*.691,y-.086,z,.008],[x,y,z,.051],[x*1.171,y+.051,z,.004]],i%2?c:p)
   stud(m,x,y,z+.016,.026,kind==='pretender'?gold:e)
  }
 })
 if(kind==='pretender'||kind==='vespers')a.attach(2,m=>{
  m.at(chain(T(0,1.21,.354),X(.037)),()=>{
   m.loft([[-.055,.141],[-.043,.161],[.013,.138],[.047,.134]],16,gold,metal)
   jewel(m,0,-.041,.146,.069,'bb1931')
  })
 })
 a.soften()
 return a.finish((g,{pos:[x,y,z],normal:[nx,ny,nz],light})=>{
  const tones={beak:gold,foot:'cc8644',side:w,rump:d,bib:p,crown:p,cheek:p,neck:p,train:c}
  const ripple=cos(y*53+cos(z*24-x*33)*1.54)
  return [shade(tones[g]||d,light+.055+ripple*.071+.131*abs(nx)),g==='beak'?leather:hair]
 })
}
