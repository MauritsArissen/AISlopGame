// The shoulder harness stays on the rib cage while the belt pouch rides
// on the pelvis. A second fit leaves room for a cloak over mail or a robe.
import {Mesh} from '../../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI} from '../../render/math.mjs'
import {shade,band,patch,lock,stud,fabric,metal,leather,cream,gold,boot,belt} from './sculpt.mjs'
import {clasp,pocket} from './insignia.mjs'
import {quiver} from './cloak.mjs'

const brass='e6a848',wax='af6132',flax='e6b975',russet='8c4026'

function handle(m,path,width=.031,front=[0,0,1]){
 const line=path.map(([x,y,z])=>[x,y,z,width,width*.36])
 lock(m,line,'50291f',front,leather)
 lock(m,line.map(([x,y,z,w,h])=>[x,y,z,w*.8,h*1.17]),'af6135',front,leather)
}

function buckle(m,armored){
 const d=armored?.209:.182
 m.part(0,()=>{
  m.at(chain(T(.153,-.086,d),Y(.45),X(-.074),Z(-.118)),()=>{
   for(const s of [-1,1]){
    handle(m,[[s*.069,.013,-.04],[s*.071,.12,-.064],[s*.061,.134,-.126],[s*.062,.008,-.099]],.023)
   }
   m.loft([[-.101,.092,.049],[-.079,.115,.063],[-.039,.119,.067],[.067,.111,.063],[.089,.091,.045]],12,russet,leather,{power:.58})
   const flap=[[-.109,.079,.047],[-.116,.047,.061],[-.095,-.006,.074],[0,-.021,.078],[.096,-.009,.073],[.114,.033,.065],[.107,.079,.048]]
   patch(m,flap,'61311e',leather,.019)
   patch(m,flap.map(([x,y,z])=>[x*.948,y+.007,z+.005]),wax,leather,.015)
   for(const s of [-1,1]){
    band(m,[[s*.099,.066,.059],[s*.081,.007,.08],[s*.049,-.003,.083]],.0033,flax,leather,5)
    stud(m,s*.087,.041,.074,.006,brass)
   }
   handle(m,[[0,.087,.033],[0,.079,.068],[0,.002,.083],[0,-.089,.074]],.024)
   clasp(m,0,.001,.097,.083,.061,brass,boot)
   stud(m,.001,-.059,.082,.006,brass)
  })
 })
}

// A curved yoke settles against the shoulders instead of hovering behind
// a character in a thin shirt. Lower straps disappear under the arms.
function straps(m,armored,depth){
 for(const s of [-1,1]){
  const front=armored?.034:0
  handle(m,[
   [s*.13,.346,depth+.029],[s*.139,.428,-.193],[s*.144,.504,-.085],[s*.146,.52,.014],
   [s*.14,.491,.115],[s*.135,.442,.15+front],[s*.152,.37,.169+front],
   [s*.173,.292,.143+front],[s*.204,.201,.081+front],[s*.213,.12,-.037],
   [s*.174,.084,depth+.07],[s*.128,.085,depth]
  ],.031,[0,0,-1])
  m.at(chain(T(s*.16,.324,.173+front),Y(s*.491),Z(s*.17)),()=>clasp(m,0,0,0,.079,.052,brass,belt))
  stud(m,s*.135,.438,.164+front,.009)
 }
}
function canvas(m,armored){
 const d=armored?-.403:-.271
 straps(m,armored,d)
 m.at(chain(T(0,.204,d),Y(PI),X(-.077)),()=>{
  m.loft([[-.148,.13,.07],[-.119,.174,.094],[.087,.171,.09],[.133,.148,.073]],14,'96552e',leather,{power:.463})
  patch(m,[[-.17,.109,.081],[-.171,-.009,.11],[-.13,-.032,.121],[.134,-.032,.121],[.17,-.007,.11],[.163,.111,.079]],'ba6d31',leather,.028)
  band(m,[[-.153,.038,.113],[-.152,.001,.114],[-.121,-.016,.119],[.131,-.016,.119],[.151,.005,.111],[.152,.044,.111]],.005,flax,leather,5)
  handle(m,[[0,.124,.068],[0,.098,.098],[0,.003,.121],[0,-.123,.111]])
  clasp(m,0,-.009,.131,.079,.074,brass,boot)
  for(const s of [-1,1])stud(m,s*.131,.058,.103,.012)
 })
}
function pack(m,armored){
 const d=armored?-.446:-.296
 straps(m,armored,d)
 m.at(chain(T(0,.202,d),Y(PI),X(-.061)),()=>{
  pocket(m,.415,.43,'894129',gold)
  m.loft([[-.154,.17,.121],[-.132,.182,.123],[.073,.17,.122],[.159,.162,.116]],14,'663224',leather,{power:.529})
  for(const s of [-1,1]){
   m.at(chain(T(s*.196,-.072,.048),Y(s*.875)),()=>pocket(m,.134,.189,wax,brass))
   handle(m,[[s*.105,-.143,.107],[s*.104,-.003,.13],[s*.113,.129,.114],[s*.117,.204,.123],[s*.109,.28,.036],[s*.111,.233,-.06],[s*.112,.104,-.096]],.02)
   clasp(m,s*.102,.032,.136,.047,.045,brass,belt)
   stud(m,s*.107,-.072,.139,.009,brass)
  }
  m.at(chain(T(0,.216,.019),Z(PI*.5)),()=>{
   m.loft([[-.239,.057],[-.231,.082],[-.132,.081],[.102,.074],[.225,.083],[.242,.064]],16,'d4995b',fabric)
   for(const s of [-1,1]){
    const path=Array.from({length:26},(_,j)=>{
     const r=.009+j*.00237,t=j*TAU/13
     return [Math.sin(t)*r,s*.243,Math.cos(t)*r]
    })
    band(m,path,.008,flax,fabric,5)
    m.loft([[s*.096,.082],[s*.126,.084]],14,boot,leather)
    m.loft([[s*.101,.085],[s*.119,.086]],14,wax,leather)
   }
  })
 })
}

export function luggage(type,armored){
 const m=new Mesh()
 if(type==='buckle')buckle(m,armored)
 else if(type==='satchel')m.part(1,()=>canvas(m,armored))
 else if(type==='pack')m.part(1,()=>pack(m,armored))
 else throw Error('Missing bag model '+type)
 return m
}

export function arrows(bag,armored){
 const m=new Mesh()
 const over=bag==='pack'||bag==='satchel'
 const d=(armored?-.406:-.232)-(over?.134:0)
 m.part(1,()=>{
  if(over){
   for(const h of [.082,.263])handle(m,[[.115,h,d+.071],[.274,h,d+.024],[.27,h,d-.113],[.115,h,d-.071]],.027)
  }else{
   handle(m,[[.069,.328,d],[.144,.465,-.145],[.149,.509,.031],[.105,.438,.173],[-.064,.304,.197],[-.191,.175,.094],[-.198,.085,-.052],[-.137,.034,d]],.035,[0,0,-1])
  }
  const pos=over?[.221,.161,d]:[0,.184,d]
  m.at(chain(T(...pos),Z(over?-.295:-.615),X(-.137),S(.936)),()=>quiver(m))
 })
 return m
}

// Pack straps and the archer's quiver can take a weapon directly. Other
// travelers wear the leather cross-belt under these two brass keeper loops.
export function carrier(armored){
 const m=new Mesh()
 if(armored!==undefined)m.part(1,()=>{
  const front=armored?.041:0,back=armored?-.414:-.211
  handle(m,[
   [.174,.091,back+.023],[.207,.128,-.137],[.214,.196,.081],
   [.168,.266,.149+front],[.024,.353,.19+front],[-.116,.444,.157+front],
   [-.147,.505,.084],[-.142,.497,-.097],[-.148,.428,-.193],
   [-.118,.365,back],[.014,.303,back],[.174,.091,back+.023]
  ],.037,[0,0,-1])
  m.at(chain(T(.093,.317,.198+front),Y(.337),Z(.931)),()=>clasp(m,0,0,0,.083,.061,brass,belt))
  for(let j=0;j<3;j++)stud(m,-.019-j*.031,.385+j*.019,.203+front-.008*j,.007)
 })
 m.part(20,()=>{
  for(const s of [-1,1]){
   const h=s*.103
   handle(m,[[0,h,-.127],[-.044,h,-.082],[-.053,h,.012],[0,h,.055],[.056,h,.015],[.055,h,-.038],[.021,h,-.131]],.033,[0,1,0])
   m.loft([[h-.008,.061],[h+.008,.061]],12,brass,metal)
   stud(m,0,h,.07,.009)
  }
 })
 return m
}
