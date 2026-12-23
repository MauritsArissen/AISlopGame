// The shoulder harness stays on the rib cage while the belt pouch rides
// on the pelvis. Each fit moves it out by the thickness of what is worn:
// a shirt, a coat or plate under a cape.
import {Mesh} from '../../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI} from '../../render/math.mjs'
import {shade,band,patch,lock,stud,fabric,metal,leather,cream,gold,boot,belt} from './sculpt.mjs'
import {clasp,pocket} from './insignia.mjs'
import {quiver} from './cloak.mjs'

// Keep in step with Look::fit in the client.
export const fits={light:[0,0],coat:[.042,.048],cloak:[.044,.087]}

const brass='e6a848',wax='af6132',flax='e6b975',russet='8c4026'

function handle(m,path,width=.031,front=[0,0,1]){
 const line=path.map(([x,y,z])=>[x,y,z,width,width*.36])
 lock(m,line,'50291f',front,leather)
 lock(m,line.map(([x,y,z,w,h])=>[x,y,z,w*.8,h*1.17]),'af6135',front,leather)
}

function buckle(m,fit){
 const d=.182+fits[fit][0]*.64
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
function straps(m,fit,depth){
 const [front,back]=fits[fit]
 for(const s of [-1,1]){
  handle(m,[
   [s*.13,.346,depth+.029],[s*.139,.428,-.193-back*.5],[s*.144,.504,-.085],[s*.146,.52,.014],
   [s*.14,.491,.115],[s*.135,.442,.15+front],[s*.152,.37,.169+front],
   [s*.173,.292,.143+front],[s*.204,.201,.081+front],[s*.213,.12,-.037],
   [s*.174,.084,depth+.07],[s*.128,.085,depth]
  ],.031,[0,0,-1])
  m.at(chain(T(s*.16,.324,.173+front),Y(s*.491),Z(s*.17)),()=>clasp(m,0,0,0,.079,.052,brass,belt))
  stud(m,s*.135,.438,.164+front,.009)
 }
}
function canvas(m,fit){
 const d=-.271-fits[fit][1]
 straps(m,fit,d)
 m.at(chain(T(0,.204,d),Y(PI),X(-.077)),()=>{
  m.loft([[-.148,.13,.07],[-.119,.174,.094],[.087,.171,.09],[.133,.148,.073]],14,'96552e',leather,{power:.463})
  patch(m,[[-.17,.109,.081],[-.171,-.009,.11],[-.13,-.032,.121],[.134,-.032,.121],[.17,-.007,.11],[.163,.111,.079]],'ba6d31',leather,.028)
  band(m,[[-.153,.038,.113],[-.152,.001,.114],[-.121,-.016,.119],[.131,-.016,.119],[.151,.005,.111],[.152,.044,.111]],.005,flax,leather,5)
  handle(m,[[0,.124,.068],[0,.098,.098],[0,.003,.121],[0,-.123,.111]])
  clasp(m,0,-.009,.131,.079,.074,brass,boot)
  for(const s of [-1,1])stud(m,s*.131,.058,.103,.012)
 })
}
function pack(m,fit){
 const d=-.296-fits[fit][1]
 straps(m,fit,d)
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

function overland(m,type,fit){
 const d=-.286-fits[fit][1]
 straps(m,fit,d)
 m.at(chain(T(0,.202,d),Y(PI),X(-.082)),()=>{
  if(type==='postbag'){
   m.loft([[-.146,.149,.063],[-.13,.185,.092],[.076,.201,.081],[.141,.163,.068]],16,'742222',leather,{power:.449})
   const flap=[[-.188,.113,.067],[-.191,.046,.09],[-.052,-.057,.128],[.119,-.039,.111],[.184,.015,.083],[.176,.128,.077]]
   patch(m,flap,'a5382d',leather,.022)
   band(m,flap.slice(1).map(([x,y,z])=>[.97*x,y+.009,z+.004]),.004,flax,leather)
   handle(m,[[-.19,-.085,.087],[-.117,.009,.121],[.134,.148,.073],[.159,.134,-.072]],.036)
   m.at(chain(T(-.094,.018,.132),Z(.503)),()=>clasp(m,0,0,0,.113,.078,brass,belt))
   for(const s of [-1,1])patch(m,[[.068,.022,.124],[.059+s*.044,-.124,.131],[.075+s*.034,-.107,.127],[.086+s*.027,-.121,.122]],flax,fabric,.009)
   stud(m,.073,-.018,.126,.041,'c41e1d')
   stud(m,.073,-.018,.147,.025,'f1442e')
  }else if(type==='rollpack'){
   m.loft([[-.174,.143,.082],[-.153,.179,.104],[.054,.182,.098],[.105,.161,.082]],14,'eac995',fabric,{power:.511})
   patch(m,[[-.173,.095,.082],[-.174,-.013,.111],[-.123,-.034,.118],[.161,-.029,.11],[.176,.098,.077]],cream,fabric,.026)
   m.at(chain(T(0,.164,.013),Z(PI*.5)),()=>{
    m.loft([[-.238,.066],[-.227,.091],[-.094,.083],[.094,.079],[.209,.09],[.236,.071]],16,'839854',fabric)
    for(const s of [-1,1])band(m,Array.from({length:34},(_,i)=>[Math.cos(i*.47)*i*.002,s*.237,Math.sin(i*.47)*i*.002]),.007,'c3c175',fabric)
   })
   for(const s of [-1,1]){
    handle(m,[[s*.108,-.163,.101],[s*.109,-.041,.124],[s*.104,.175,.108],[s*.109,.23,.076],[s*.108,.252,.007],[s*.106,.199,-.069],[s*.108,-.013,-.089]],.026)
    clasp(m,s*.108,-.061,.132,.069,.061,gold,boot)
   }
  }else if(type==='creel'){
   const at=(i,t,r=1)=>{const a=i*TAU/18;return [Math.sin(a)*(.133+t*.054)*r,t*.324-.155,Math.cos(a)*(.098+t*.034)*r]}
   m.loft([[-.16,.124,.091],[.144,.176,.124]],18,'82421d',leather)
   for(let j=0;j<18;j++)band(m,[at(j,0),at(j,1)],.014,'bd762e',leather)
   for(let i=0;i<11;i++)band(m,Array.from({length:37},(_,j)=>at(j*.5,i/10,1+.083*Math.cos((i+j*.5)*PI))),.015,i%3?flax:wax,leather)
   m.loft([[.146,.198,.139],[.165,.192,.133],[.19,.137,.107],[.204,.12,.09]],16,'cf9142',leather)
   handle(m,Array.from({length:11},(_,i)=>[.137*Math.cos(i*PI/10),.178+.095*Math.sin(i*PI/10),.033]),.021)
   for(const s of [-1,1]){
    const c='3375bb'
    patch(m,[[.084,.111,.14],[.082+.058*s,.155,.137],[.082+.089*s,.124,.118],[.084+.071*s,.079,.13]],c,fabric,.024)
    band(m,[[.081,.118,.15],[.079+.033*s,.042,.152],[.103+.028*s,-.053,.14]],.017,c,fabric)
   }
   stud(m,.082,.118,.152,.025,'60a3e6')
  }else if(type==='brocade'||type==='leafbag'){
   const leaf=type==='leafbag',c=leaf?'638732':'187994',l=leaf?'a3b344':'54bcbc'
   m.loft([[-.177,.066,.059],[-.144,.158,.099],[-.052,.191,.132],[.039,.157,.119],[.143,.068,.054],[.176,.076,.064],[.222,.132,.079]],22,c,fabric,{warp:([x,y,z],a)=>[x,y+.015*Math.sin(a*4),z+.009*Math.sin(5*a)],shade:(_,j,i)=>shade(c,1+Math.cos(i*.995)*.154)})
   for(let i=0;i<2;i++)m.at(chain(T(0,.146+.018*i,0),X(PI*.5)),()=>m.loop(0,0,0,.083,.012,gold,leather,18,.84))
   for(let s of [-1,1]){
    band(m,[[s*.042,.173,.066],[s*.108,.178,.068],[s*.151,.105,.099],[s*.161,.042,.124]],.01,brass,leather)
    stud(m,s*.161,.036,.126,.019,gold)
    for(let i=0;i<3;i++){
     if(leaf)band(m,[[0,.079-i*.06,.146],[s*.066,.097-i*.06,.129],[s*(.116+i*.008),.094-i*.06,.106]],.007,l,fabric)
     else band(m,Array.from({length:17},(_,j)=>[s*(.075-(.057-.002*j)*Math.cos(j*.409)),.081-.084*i+Math.sin(j*.409)*(.057-.003*j),.126-.012*Math.sin(j*.409)]),.006,l,fabric)
    }
   }
   if(leaf){
    band(m,[[0,.144,.069],[0,.068,.132],[0,-.071,.147],[0,-.157,.102]],.01,l,fabric)
    for(let s of [-1,1])patch(m,[[0,.144,.065],[s*.113,.175,.053],[s*.144,.256,.024],[s*.043,.229,.052]],l,fabric,.02)
   }else stud(m,0,.083,.137,.028,gold)
  }else if(type==='vaultcase'){
   const shell='525566'
   m.loft([[-.165,.162,.09],[-.142,.192,.113],[.051,.193,.111],[.076,.19,.107],[.134,.179,.085],[.178,.167,.031]],20,shell,metal,{power:.336})
   for(const h of [-.141,.067])m.loft([[h-.019,.198,.119],[h+.011,.199,.12]],16,'9798a9',metal,{power:.31})
   for(const s of [-1,1]){
    band(m,[[s*.141,-.161,.111],[s*.141,.061,.116],[s*.139,.157,.077],[s*.138,.179,.018],[s*.138,.159,-.071],[s*.141,.052,-.11]],.021,'bcc2c9',metal,7)
    for(let j=0;j<4;j++)stud(m,s*.138,-.114+j*.071,.136,.011,cream)
   }
   patch(m,[[-.052,.094,.133],[-.055,-.017,.13],[0,-.064,.133],[.055,-.017,.132],[.052,.092,.131]],'bfc1c9',metal,.026)
   stud(m,0,.04,.143,.026,'181923')
   patch(m,[[0,.051,.157],[-.016,-.024,.157],[.016,-.024,.157]],'181923',metal,.008)
   band(m,[[-.063,.168,0],[-.052,.225,0],[.055,.225,0],[.065,.169,0]],.018,'b9beca',metal)
  }else throw Error('Missing bag model '+type)
 })
}

export function luggage(type,fit){
 const m=new Mesh()
 if(type==='buckle')buckle(m,fit)
 else if(type==='satchel')m.part(1,()=>canvas(m,fit))
 else if(type==='pack')m.part(1,()=>pack(m,fit))
 else m.part(1,()=>overland(m,type,fit))
 return m
}

export function arrows(bag,fit){
 const m=new Mesh()
 const over=bag==='pack'||bag==='satchel'
 const [front,back]=fits[fit],d=-.232-back-(over?.134:0)
 m.part(1,()=>{
  if(over){
   for(const h of [.082,.263])handle(m,[[.115,h,d+.071],[.274,h,d+.024],[.27,h,d-.113],[.115,h,d-.071]],.027)
  }else{
   handle(m,[[.069,.328,d],[.144,.465,-.145],[.149,.509,.031],[.105,.438,.173+front],[-.064,.304,.197+front],[-.191,.175,.094+front*.6],[-.198,.085,-.052],[-.137,.034,d]],.035,[0,0,-1])
  }
  const pos=over?[.221,.161,d]:[0,.184,d]
  m.at(chain(T(...pos),Z(over?-.295:-.615),X(-.137),S(.936)),()=>quiver(m))
 })
 return m
}

// Pack straps and the archer's quiver can take a weapon directly. Other
// travelers wear the leather cross-belt under these two brass keeper loops.
export function carrier(fit){
 const m=new Mesh()
 if(fit)m.part(1,()=>{
  const front=fits[fit][0],back=-.211-fits[fit][1]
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
