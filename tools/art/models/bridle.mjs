import {T,X,Y,S,chain,TAU,PI,point} from '../render/math.mjs'
import {projector,drape,pin} from '../render/drape.mjs'
import {sculptFrame} from './destrier.mjs'
import {lock,band,stud,shade,hue,gold,metal,leather,fabric,hair,ink} from './people/sculpt.mjs'
import {crest,jewel} from './people/insignia.mjs'
import {gaze,fall,sat} from './wild/sculpt.mjs'
import {parade} from './liveries.mjs'
const {cos,sin,abs}=Math
const sides=[-1,1]
const socket='2a1624',saddle='773d26',strap='442728'

// The muzzle strap and cheekpieces hug the actual skull in the cooked
// body. Carry its jaw weights through the leather and the piping.
export function bridle(m,sculpture,style,loose=false){
 const {mane,clasp,royal,gem,coat,light}=style
 const ray=projector(sculpture,g=>['face','muzzle','nose','poll','throat','tip','ear'].includes(g))
 const cast=(p,d)=>ray(point(sculptFrame,p),point(sculptFrame,d,0))
 const arch=(t,z,y)=>cast([0,y,z],[sin(t),cos(t),0])
 const nose=(u,v)=>{
  const t=u*TAU
  return arch(t,.399+.054*(v-.5)+.011*cos(t),-.062)
 }
 const brow=(u,v)=>{
  const t=(2*u-1)*1.357
  return arch(t,.046+.173*cos(t)+.034*(v-.5),-.016)
 }
 const tack=(pin,base,deep,closed,flip=-1)=>{
  drape(m,closed?40:32,10,(u,v)=>[pin(u,v),.009+.009*(1-(2*v-1)**2)],
   (u,v)=>shade(hue(base,deep,sat((abs(v-.5)-.28)*5)),.914+.134*sin(v*PI)),leather,{closed,flip})
  for(const k of [.126,.874]){
   drape(m,closed?38:29,3,(u,v)=>[pin(u,k+(v-.5)*.084),.0157+.002*sin(v*PI)],
    (u,v)=>shade(clasp,.47+.284*sin(v*PI)),metal,{closed,flip})
  }
 }
 if(!loose){
  tack(nose,'88422c','492128',true)
  tack(brow,clasp,strap,false)
 }
 for(const s of sides){
  const cheek=(u,v)=>{
   const y=.141-.393*u+.129*u*u+.035*(v-.5)*u
   const z=-.038+.211*u+.243*u*u-.044*(v-.5)*(1-u)
   return cast([0,y,z],[s,0,0])
  }
  if(!loose)tack(cheek,saddle,strap,false,-s)
  if(!loose)for(const u of [.408,.547,.719,.821]){
   pin(m,cheek(u,.5),hit=>stud(m,...hit.offset(.019),.012,clasp))
  }
  const pad=(u,v)=>{
   const t=TAU*u
   const size=.033*(1+.147*sin(t))
   const x=.062+v*size*cos(t)
   const y=-.028+.057*v*sin(t)+.009*v*cos(t)
   return cast([s*x,y,.513],[s*.463,.086,1])
  }
  drape(m,24,12,(u,v)=>[pad(u,v),.0037+.012*fall(v-.759,.143)],
    (u,v)=>shade(hue('1b1221',style.point,sat((v-.56)*5)),.92+.19*sin(u*TAU)+.37*fall(v-.742,.161)),
    leather,{closed:true,flip:-s})
 }
 m.part(1,()=>{
  for(const [i,s] of sides.entries()){
   const right=style.id==='nightbloom'?gem:style.id==='palfrey'?'549068':'b97732'
   m.at(chain(T(s*.164,.059,.203),Y(s*1.049),X(-.319),S(s,1,1)),()=>{
    m.part(28+i,()=>m.at(S(1,.861,1),()=>gaze(m,.061,right,true,s)))
    lock(m,[[-.064,.038,-.012,.003],[.002,.055,-.001,.014],[.078,.066,-.017,.02],[.126,.04,-.033,.001]],hue(coat,mane,.47),[0,.62,1])
    lock(m,[[-.054,-.031,-.018,.001],[0,-.051,-.002,.009],[.092,-.041,-.028,.002]],hue(light,coat,.28),[0,.28,1])
   })
   band(m,[[s*.122,-.106,.478,.29],[s*.141,-.114,.522],[s*.127,-.119,.57],
    [s*.089,-.113,.609],[0,-.106,.621]],.006,socket,ink)
   if(loose){
    if(style.id==='rosesteed')rosette(m,s)
    continue
   }
   // Keep the bit at the exact position used in the rider's hand solver.
   band(m,[[s*.128,-.122,.371],[s*.157,-.127,.426]],.019,saddle,leather)
   band(m,[[s*.138,.194,.051],[s*.193,.131,.074],[s*.226,.036,.078]],.027,royal,fabric)
   m.at(chain(T(s*.226,.041,.087),Y(s*1.384)),()=>crest(m,style,0,0,.011,.061))
   m.at(chain(T(s*.157,-.127,.426),Y(s*PI*.5)),()=>m.loop(0,0,0,.047,.009,clasp,metal,17))
  }
  for(const [x,w,b,d] of [[-.102,.041,.112,.186],[-.046,.072,.089,.242],[.017,.055,.139,.174],[.062,.046,.138,.169]]){
   const spine=[[x*.411,.174,-.137,w*.812],[x*.69,.252,-.019,w],
    [x,.24,.093,w*.974],[x+.017,.198,.192,w*.74],[x+.028,b,d,.002]]
   lock(m,spine,shade(mane,.913+.138*cos(x*74)),[0,1,.76],hair)
   lock(m,spine.map(([u,v,q,r])=>[u-.009,v+.019,q+.009,r*.162]),hue(style.tip,mane,.521),[0,1,.67],hair,true)
  }
  if(loose)return
  jewel(m,0,.183,.222,.051,gem,1.31,gold)
  parade(m,style)
 })
}

// Hester sewed the red dot on two long folds of ribbon. Edwin's little
// carved pointer fits over its brass centre. Sol fastens it to the forelock.
function rosette(m,s){
 m.at(chain(T(s*.213,.067,.027),Y(s*1.392),X(-.193),S(s,1,1)),()=>{
  band(m,[[.007,.014,-.018],[.012,.077,-.012],[-.009,.143,-.019],[-.036,.188,-.088]],.015,'943545',fabric)
  for(const k of sides){
   const spine=[[0,0,.008,.027],[.033*k,-.078,.029,.031],[.043*k,-.118,.01,.024],
    [.053*k,-.163+.021*k,-.007,.017],[.078*k,-.176+.024*k,-.009,.001]]
   lock(m,spine,'b42e39',[.28*k,.11,1],fabric)
  }
  for(const [z,r,a,b] of [[.009,.089,'fff5ca','df9b53'],[.02,.068,'ee353a','99223b']]){
   const edge=Array.from({length:36},(_,i)=>{
    const t=i*TAU/36,w=r*(1+.049*cos(12*t))
    return [w*cos(t),w*sin(t)]
   })
   m.at(T(0,0,z),()=>m.relief(edge,.014,a,fabric))
   band(m,edge.map(([x,y])=>[x,y,z+.004]).concat([[r*1.049,0,z+.004]]),.004,b,fabric,5)
  }
  m.at(T(.009,-.002,.036),()=>m.relief([[-.046,-.024],[-.006,.002],[-.02,.017],[.043,.028],[.008,-.023],[.004,-.007],[-.038,-.038]],.012,'ffd67e',leather))
 })
}
