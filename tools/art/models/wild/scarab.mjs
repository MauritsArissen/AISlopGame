import {PI,T,X,Y,Z,S,chain} from '../../render/math.mjs'
import {arc,steps,mix,socket,Creature,trunk,gaze} from './sculpt.mjs'
import {hue,shade,surface,leather,band,metal,gold} from '../people/sculpt.mjs'
import {jewel} from '../people/insignia.mjs'
const {cos,sin,abs}=Math
const paint={
 widow:['6a2864','241731','c24975','95ceb3','fdb15f'],
 bronzeax:['a84723','3e2f42','db7438','f8cd5c','a1ffd6'],
 silkback:['448455','24324a','8ebe49','efac65','fdcd53'],
 dung:['b16a22','3b1a3e','f4aa35','f8d458','76feaa'],
 lapis:['205f93','1e1d49','48bfd4','f9be51','e95c97'],
 bailiff:['744392','301c40','9e55c3','ffe370','5dffda']
}
const back=[
 [.047,.673,.602,-.867],[.192,.82,.487,-.809],[.313,.936,.404,-.712],
 [.401,1.016,.364,-.603],[.462,1.097,.337,-.504],[.508,1.136,.318,-.388],
 [.541,1.156,.309,-.29],[.557,1.136,.292,-.186],[.541,1.114,.288,-.075],
 [.506,1.047,.298,.034],[.47,.964,.309,.105],[.443,.932,.322,.162],
 [.426,.934,.328,.277],[.407,.891,.34,.407],[.369,.842,.377,.493],
 [.338,.752,.394,.578],[.31,.731,.369,.639],[.267,.698,.372,.716],
 [.198,.629,.395,.806],[.107,.561,.424,.86],[.046,.513,.461,.89]
]
function claw(a,rows,i){
 const c=a.c,side=i%2?1:-1,row=i>>1,sweep=1-row,b=2+i*3
 const z=.272-.397*row,x=.28*side,y=.456
 const start=11-row*4
 let prev=socket(c,rows,start,start+2,side>0?1:16,3,rows[start+2][side>0?3:17],side)
 const base=.441+.083*(1-sweep*sweep)
 const mid=.764-.03*sweep*sweep
 a.joint(b,x,y,z)
 a.joint(b+1,mid*side,.662,z+sweep*.247)
 a.joint(b+2,.897*side,.135,z+sweep*.312)
 for(const [j,[dx,h,dz,r,s,k,t]] of [
  [base,.419,.03,.095,.104,-.481,.347],
  [base+.073,.467,.086,.084,.093,-.882,-.312],
  [mid-.134,.565,.162,.065,.074,.115,-.542],
  [mid-.059,.655,.215,.054,.072,.382,-.437],
  [mid+.011,.687,.247,.057,.071,.59,.473],
  [mid+.083,.598,.272,.055,.064,.862,1.144],
  [.871,.416,.281,.036,.047,1,1.36],
  [.887,.226,.286,.041,.045,1.11,1.505],
  [.897,.135,.312,.034,.037,1.497,1.489],
  [.912,.091,.374,.043,.088,1.871,1.485],
  [.961,.044,.436,.045,.086,2,1.448],
  [1.01,.014,.489,.013,.024,2,1.412]
 ].entries()){
  const ring=arc(10,theta=>{
   const high=-sin(theta)
   const weights=k<0?mix(0,b,-k):k<1?mix(b,b+1,k):mix(b+1,b+2,k-1)
   return c.vertex([(dx+high*sin(t)*r)*side,h+cos(t)*high*r,z+dz*sweep+cos(theta)*s],weights,1+.12*high)
  })
  c.join(prev,ring,j===4||j===8?'edge':j>8?'talon':'limb')
  prev=ring
 }
 c.face(prev,'talon')
}
function wing(a,s){
 const [p,d,w,c,e]=paint[a.kind],k=s>0?21:20
 a.joint(k,.162*s,.894,.087)
 a.attach(k,m=>{
  const shell=(u,v,h=0)=>{
   const k=u*1.243,width=.274+.782*Math.pow(sin(v*PI),.548)
   return [s*(.014+.572*sin(k)*width),.732+(.22+.279*sin(v*PI))*cos(k)-v*.145+h,.144-v*1.029-.106*cos(k)*v]
  }
  surface(m,10,13,(u,v)=>shell(u,v),(u,v)=>shade(hue(p,w,.159+.183*sin(u*7)+.096*cos(v*5)),1+.093*sin(u*31)),metal)
  for(const u of [0,.121,.386,.664,.979]){
   band(m,steps(14,t=>shell(u,t,.005)),u===0||u>.9?.012:.006,u===0||u>.9?c:d,metal)
  }
  for(const v of [.296,.668]){
   const at=shell(.486,v,.012)
   m.at(chain(T(...at),Z(s*-.601),X(-PI*.5)),()=>jewel(m,0,0,0,.063,e,.941,c))
  }
 })
}
export function scarab(kind){
 const a=new Creature(kind),[p,d,w,c,e]=paint[kind],boss=kind==='bailiff'||kind==='bronzeax'
 const slots=[]
 for(const k of [3,7,11])for(const i of [1,16])slots.push([k,k+2,i,3])
 const profiles=back.map(([w,y,h,z],i)=>[i>=16?'skull':i===11||i===15?'edge':i>10?'shield':'thorax',w,y,z,h,z,i>=15?1:0])
 const rows=trunk(a.c,profiles,20,slots)
 a.joint(0,0,.576,0);a.joint(1,0,.587,.584)
 for(let i=0;i<6;i++)claw(a,rows,i)
 for(const s of [-1,1]){
  wing(a,s)
  a.attach(1,m=>m.at(chain(T(.247*s,.577,.742),Y(.824*s),S(s,1,1)),()=>{
   gaze(m,.074,e,false,s)
   band(m,[[-.119,.037,-.047],[0,.076,.027],[.145,.112,-.039]],.018,c,metal)
  }))
  const b=s>0?22:23
  a.joint(b,s*.177,.424,.763)
  a.attach(b,m=>m.at(chain(T(s*.177,.424,.763),S(s,1,1)),()=>{
   m.tube([[0,.01,-.048,.079],[.064,.001,.083,.086],[.045,.013,.207,.079],[-.057,.04,.293,.051],[-.146,.117,.342,.004]],d,metal,9,.663)
   m.tube([[.017,.09,.018,.024],[.054,.077,.131,.021],[-.003,.095,.239,.014],[-.137,.119,.342,.002]],c,metal)
   for(let j=0;j<2;j++)m.tube([[.047,.034,.151+j*.089,.048],[-.089,.052,.109+j*.091,.002]],c,leather)
  }))
  a.joint(b+2,s*.114,.688,.633)
  a.attach(b+2,m=>{
   band(m,[[s*.116,.691,.636],[s*.17,.802,.719],[s*.348,.921,.746],[s*.417,.973,.681]],.014,d,metal)
   for(let j=0;j<3;j++)m.tube([[s*.36,.939,.719,.023],[s*(.438+j*.048),1.043-j*.036,.636-j*.053,.01]],j%2?c:p,metal)
  })
 }
 a.attach(1,m=>{
  m.tube([[0,.556,.747,.126],[0,.651,.873,.098],[0,.743,.958,.073],[0,.922,.961,.046],[0,1.076,.878,.007]],w,metal,10,.649)
  band(m,[[0,.731,.998],[0,.926,.989],[0,1.076,.878]],.016,c,metal)
  jewel(m,0,.683,.951,.047,e,1.52,c)
  if(boss)for(const s of [-1,1]){
   m.tube([[s*.019,.767,.949,.044],[s*.113,.97,.972,.031],[s*.171,1.172,.776,.001]],gold,metal)
   jewel(m,s*.128,.841,.92,.037,'f05b68')
  }
 })
 if(boss)a.attach(0,m=>{
  // A chitin plate worked like a purse clasp, trailing the missing tolls.
  for(let i=-2;i<=2;i++){
   const k=i*.134
   band(m,[[k,.977,.144],[k,.939,.293],[k*.898,.833,.511]],.018,gold)
   jewel(m,k*.871,.864,.509,.058,i%2?e:c,1,c)
  }
 })
 a.soften()
 return a.finish((g,{pos:[x,y,z],normal:[nx,ny,nz],light})=>{
  const col=g==='edge'||g==='talon'?c:g==='limb'||g==='thorax'?d:ny<0?d:g==='shield'?p:w
  return [shade(col,light+.087+.067*sin(50*z)+.088*abs(nx)),metal]
 })
}
