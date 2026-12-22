// Colour and silhouette follow the inventory paintings. A stand reads as
// a species from the road, and reveals cut grain or petals at arm's length.
import {Mesh,dye} from '../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI} from '../render/math.mjs'
import {arc,steps} from '../models/wild/sculpt.mjs'
import {shade,band,patch,hue,hair,cream,leather,stone,metal,stud,gold,surface,lock,spline} from '../models/people/sculpt.mjs'
import {jewel} from '../models/people/insignia.mjs'
const {abs,sin,cos,min,max}=Math
function leaf(m,shape,color,spine='b8e563'){
 const [start,mid,end,w]=shape
 const path=spline([[...start,0],[...mid,w],[...end,.002]],3)
 const p=(j,u)=>{
  const [x,y,z,r]=path[j];return [x+r*u,y-r*.41*abs(u),z-.028*abs(u)]
 }
 surface(m,2,6,(u,v,i,j)=>p(j,2*u-1),(u,v)=>shade(color,.688+.517*v+.131*u),hair)
 if(spine)band(m,path.map(([x,y,z],i)=>[x,y+.004,z,.712-i*.079]),.009,spine,hair,4)
}
function sprout(m,x,y,z,c,size){
 m.at(chain(T(x,y,z),Y(3.564*x+z),S(size)),()=>{
  for(let i=0;i<5;i++)m.at(Y(i*2.39),()=>leaf(m,[[0,0,0],[0,.158,.146],[.061,.117+sin(i)*.07,.253],.073],c,null))
 })
}
const woods={
 oaklog:['764226','e2a858','71ac31'],birch:['e6d4ad','f0c283','bac640'],cedar:['842e24','ed6e43','275d51'],
 nightwood:['30314d','7773ab','426891'],palm:['a57130','f8ca69','7dc037'],heartwood:['62385b','c16ab2','69e3bf']
}
function timber(m,key){
 const [bark,grain,bud]=woods[key],palm=key==='palm'
 const plane=(x,y,z)=>[x,y+.062*x-.056*z,z]
 const at=(t,j,r)=>[r*sin(t)*(.977+.105*sin(5*t+j*.147)),r*cos(t)*(1+.084*cos(4*t))]
 m.loft([[-.249,.514],[.031,.454],[.28,.319],[.523,.291],[.592,.283]],18,bark,6,{warp:([x,y,z],t,j)=>{
  const [a,b]=at(t,j,Math.hypot(x,z));return plane(a,y+(j===4?.032*cos(t*4):0),b)
 },shade:(_,j,i)=>shade(bark,.834+.137*cos(i*3)+j*.061)})
 m.loft([[.554,.258],[.601,.267],[.612,.243]],16,grain,hair,{warp:([x,y,z])=>plane(x,y,z)})
 for(let k=1;k<=4;k++){
  const path=steps(24,u=>{
   const t=u*TAU,r=(.049*k+.009*sin(t*3))
   return plane(sin(t)*r,.613,cos(t)*r)
  })
  band(m,path,k===4?.009:.005,shade(grain,.608),hair,4)
 }
 for(let i=0;i<9;i++)m.at(Y(i*2.394),()=>{
  const length=.53+.181*cos(i*3.1)
  m.tube([[0,.27,.249,.096],[.067,.153,.326,.091],[.061,.048,length,.062],[0,-.063,length+.186,.019]],bark,6,6,.698)
  if(key==='birch')band(m,[[0,.186,.376],[.096,.197,.328],[.128,.201,.311]],.026,'44343a',hair,6)
  if(palm||key==='birch')for(let j=0;j<2;j++)band(m,[[-.062,.293+j*.154,.31],[0,.309+j*.15,.329],[.064,.313+j*.13,.305]],.009,palm?grain:'3e2a32',hair)
 })
 // A broken branch growing on one side leaves a clean chopping face.
 m.tube([[-.18,.212,0,.104],[-.317,.486,.074,.079],[-.392,.681,.094,.045],[-.331,.914,.094,.024]],bark,6,8)
 m.at(chain(T(-.337,.806,.096),S(palm?1.27:.917)),()=>{
  for(let i=0;i<(palm?7:4);i++)m.at(Y(2.42*i),()=>{
   const reach=.387+cos(i)*.062
   leaf(m,[[0,0,0],[0,.183,reach*.521],[.012,palm?-.051:.208+i*.039,reach],palm?.064:.089],bud)
  })
 })
 if(key==='heartwood'||key==='nightwood')for(let i=0;i<3;i++)m.at(Y(i*2.16),()=>{
  band(m,[[-.01,.619,.13],[0,.581,.279],[.02,.443,.285],[.047,.368,.321],[.043,.303,.314]],.018,bud,stone)
  jewel(m,.037,.293,.337,.036,bud,1.56)
 })
 const color=key==='heartwood'?'477488':'649337'
 sprout(m,.384,.016,-.284,color,1.15)
 sprout(m,-.194,.036,.367,color,.85)
}
const minerals={
 ore:['9e5e3a','f39046'],iron:['3f4858','9eabc0'],silver:['98aebd','e1ffff'],
 gold:['a85924','ffd15b'],quartz:['a94962','ff9597'],turquoise:['148c85','47f5ce'],sapphire:['332674','7f83ff']
}
function deposit(m,key){
 const [d,b]=minerals[key],deep=key==='turquoise'||key==='gold'
 const matrix=deep?'b38560':key==='sapphire'?'444469':'635e6d'
 m.loft([[-.336,.812,.638],[.126,.598,.548],[.433,.419,.371,.097,.022],[.587,.213,.197,.14]],10,matrix,10,{smooth:false,
  warp:([x,y,z],t,i)=>[x+.042*sin(3*t*i),y+.066*cos(5*t+i*.53),z+.066*cos(4*t-i)],
  shade:(c,j,i)=>shade(c,.761+.132*sin(i*3.449)+.114*j)})
 for(let i=0;i<7;i++)m.at(chain(Y(i*2.39),T(0,.224,.28+i*.019),X(.582+.421*cos(i*2))),()=>{
  const r=.092+.064*(1+sin(7*i)),h=.48+.31*cos(i*1.95)
  m.loft([[-.151,r*.63],[.05,r],[h*.613,r*.94,.176,.022],[h*.877,r*.61,.091,-.036],[h,r*.051,r*.098]],key==='quartz'?5:7,d,stone,{
   smooth:false,shade:(c,j,k)=>hue(c,b,min(1,.181*j+.296*(.5+.5*cos(k*8.14))))})
  if(i<3)band(m,[[0,.074,r],[.026,.196,r+.054],[.023,h*.753,.144],[-.026,h*.885,.062]],.013,b,stone,5)
 })
 for(let i=0;i<4;i++)m.at(Y(i*TAU/4),()=>{
  const path=[[-.01,.579,.154],[.034,.492,.306],[-.029,.469,.36],[.074,.243,.53],[.02,.193,.573],[-.04,.008,.619]]
  band(m,path,.032,d,stone,6)
  band(m,path.map(([x,y,z])=>[x,y+.021,z+.016]),.018,b,stone,5)
 })
}
function cap(m){
 m.loft([[-.104,.097],[.116,.081,.086,.038],[.211,.062,.054,.041],[.328,.071]],9,'becaf3',hair)
 m.loft([[.249,.079],[.271,.21],[.288,.237],[.333,.223],[.414,.134],[.456,.053],[.458,.006]],14,'4c62cd',hair,{
  warp:([x,y,z],t)=>[x,y+.025*cos(t*3),z],shade:(_,j,i)=>j<3?'89f5fc':shade('4c61d4',.913+.063*j+.061*sin(i*3))})
 for(let i=0;i<8;i++)m.at(Y(i*2.394),()=>stud(m,0,.391+.017*sin(i*2),.163,i%2?.02:.037,'91d1fc'))
}
const blooms={
 bud:['edaa3c','fff082'],lily:['bc58d1','edb0ff'],boll:['decaaa','fff5e3'],rose:['b32036','ff5846'],
 thistle:['7131b2','e28afe'],sunpetal:['e68232','ffda39'],curlfern:['5a9037','a9d54a'],glowcap:['388283','a3fff2']
}
function flowers(m,key){
 const [dark,light]=blooms[key],rose=key==='rose',thorn=key==='thistle',sun=key==='sunpetal'||key==='bud'
 const green=key==='glowcap'?'277977':thorn?'538235':'548e28'
 for(let i=0;i<11;i++)m.at(Y(i*2.393),()=>{
  let h=.148+.294*(.5+.5*cos(i*1.782)),l=.491+.134*sin(i*3.7)
  leaf(m,[[0,.012,0],[.043,h,l*.537],[.019,h*(thorn?1.243:.72),l],thorn?.063:.124],green)
 })
 for(let i=0;i<(rose||sun?3:4);i++)m.at(chain(Y(i*2.394),T(0,0,i===0?0:.261),S(i?1-.127*i:1)),()=>{
  if(key==='glowcap'){
   m.at(chain(Z(i*.103),S(i?1.329:1.689)),()=>cap(m));return
  }
  const h=key==='boll'?.648:.776
  band(m,[[0,-.043,0],[.032,.22,.038],[.041,.409,.097],[0,h,.14]],.028,'3d6c1f',hair)
  for(const s of [-1,1])leaf(m,[[.032,.347,.072],[s*.124,.555,.108],[s*.179,.601,.164],.082],green)
  m.at(T(0,h,.14),()=>{
   if(key==='curlfern'){
    band(m,steps(23,t=>{
     const a=t*TAU*1.437,r=.238-.197*t
     return [r*cos(a)-.232,r*sin(a),.02*t,1-.491*t]
    }),.039,light,hair,7)
    for(let i=0;i<5;i++)for(let s of [-1,1]){
     const y=-.067-i*.082
     leaf(m,[[0,y,0],[s*.071,y+.063,0],[s*.178,y+.084,.161],.062],i%2?dark:green,null)
    }
   }else if(key==='boll')for(let j=0;j<5;j++)m.at(Y(j*2.39),()=>{
    m.loft([[-.112,.044,.056,0,.04],[-.036,.14,.133,0,.061],[.091,.119,.099,0,.064],[.136+.041*cos(3*j),.058,.047,0,.051]],7,j%2?light:dark,hair,{smooth:false})
   })
   else{
    const n=thorn?15:rose?11:sun?10:6
    for(let j=0;j<n;j++)m.at(Y(j*2.398),()=>{
     const r=rose?.16-j*.009:thorn?.091:.213
     const h=rose?.071+j*.009:thorn?.224+.078*cos(j*4):sun?.07:.213
     const w=rose?.113:thorn?.031:sun?.068:.089
     const c=j%3?light:dark
     surface(m,4,5,(u,v)=>{
      const s=u*2-1,l=sin(v*PI*.823)
      return [s*w*l,h*v+.037*s*s+r*.108*sin(j)*v,r*v+.061*sin(PI*v)-.031*s*s]
     },(u,v)=>hue(dark,c,.192+.8*v),hair)
    })
    if(sun||key==='lily')for(let j=0;j<6;j++)m.at(Y(j*2.394),()=>band(m,[[0,0,0],[.029,.062,.017],[.038,.106,.019]],.019,gold,hair))
   }
  })
 })
}
const schools={
 fish:['4f8498','cbf4f4'],trout:['bf5646','ffe9c2'],puffer:['d39336','ffdf7b'],catfish:['70403d','e3885a'],
 eel:['126774','26ddcc'],jelly:['8654cc','dbbaff'],craw:['be452a','ff8755']
}
function shoal(m,key){
 const [d,b]=schools[key]
 for(let j=0;j<3;j++){
  const r=.531+.162*j
  for(let i=0;i<4;i++){
   const line=steps(18,t=>{
    const a=TAU*(.25*i+.182*t)+j*1.737
    return [r*cos(a),.017+.017*sin(a*3+1.4*j),r*sin(a),.031+.969*sin(t*PI)]
   })
   band(m,line,.013+j*.003,j===1?'c3fffc':'82e6f4',-2)
  }
  m.at(chain(Y(j*2.39),T(.293+j*.169,-.04,0),Y(.127),S(j===1?.766:1)),()=>{
   if(key==='jelly'){
    m.loft([[-.068,.183],[.023,.197],[.101,.15],[.153,.068],[.167,.013]],12,d,hair,{shade:(_,j,i)=>j<2?b:i%2?d:hue(d,b,.238)})
    for(let i=-1;i<=1;i++)m.tube([[.12*i,-.041,0,.026],[.093*i,.02,.216,.019],[.11*i,.008,.316,.012],[.057*i,.033,.45,.004]],b,hair)
    return
   }
   if(key==='eel'){
    m.tube(steps(13,t=>[.092*sin(8*t),.013+.033*cos(t*13),-.354+.713*t,.009+.067*sin(PI*(.202+t*.78))]),d,hair,8)
    band(m,steps(13,t=>[.092*sin(8*t),.059+.033*cos(t*13),-.351+.691*t,.05+sin(t*PI)]),.024,b,hair)
    return
   }
   const big=key==='puffer'
   const u=big?.172:.091
   m.tube([[0,.001,-.237,.03],[0,0,-.17,u*.87],[0,.015,-.069,u],[0,0,.086,u*.75],[.013,.018,.212,.031],[.043,.006,.285,.027]],d,hair,9,1.08)
   for(const s of [-1,1]){
    stud(m,s*u*.634,.055,-.158,.02,'251e30')
    patch(m,[[.031,.014,.261],[s*.128,.024,.354],[.016,.031,.316]],b,hair,.012)
    patch(m,[[s*u*.62,.046,-.091],[s*(u+.062),.033,.036],[s*u*.79,.008,.062]],b,hair,.019)
    if(key==='catfish')band(m,[[s*.064,.029,-.186],[s*.132,.047,-.236],[s*.273,.009,-.18,.081]],.009,b,hair)
    if(key==='craw')m.tube([[s*.077,.017,-.057,.029],[s*.12,.031,-.154,.019],[s*.167,.061,-.22,.058],[s*.136,.029,-.291,.021]],b,hair,7)
   }
   if(big)for(let k=0;k<8;k++)stud(m,.108*sin(k*2.4),.146-.035*sin(k*.54),.137*cos(k*2.4)-.041,.019,'814627')
   else patch(m,[[0,u,-.069],[.009,u+.087,.067],[0,u*.68,.108]],b,hair,.018)
  })
 }
}
function relic(m,key){
 m.loft([[-.164,.711,.556],[.036,.671,.484],[.213,.479,.274],[.296,.113,.148]],13,'a36e45',10,{smooth:false,
  warp:([x,y,z],t)=>[x+.042*sin(t*3),y+.041*cos(5*t),z+.066*cos(4*t)]})
 for(let i=0;i<9;i++)m.at(chain(Y(2.396*i),T(0,.034,.438+.136*sin(i))),()=>{
  const r=.074+.073*(.5+.5*cos(i*4))
  m.loft([[-.066,r],[.049,r*1.26],[r*.803,r*.768]],6,i%2?'986647':'b4845d',10,{smooth:false})
 })
 if(key==='pottery'){
  m.at(chain(T(.047,.154,.06),Z(-.344)),()=>{
   m.loft([[-.091,.211],[.128,.261],[.257,.202],[.339,.124],[.387,.128],[.421,.163]],16,'bb4f27',stone,{cap:false})
   m.loft([[.421,.163],[.421,.138],[.356,.092],[.244,.173]],16,'6c352c',stone)
   for(const y of [.196,.067])band(m,steps(21,t=>[.253*sin(t*TAU),y+.032*cos(10*t*TAU),.25*cos(t*TAU)]),.019,'f8bc73',hair)
   m.tube([[.131,.407,0,.041],[.266,.397,0,.042],[.294,.325,0,.046],[.196,.257,0,.036]],'bd6433',stone,7)
  })
 }else if(key==='shell'){
  m.at(chain(T(.168,.301,0),Z(PI*.391)),()=>{
   m.loft([[-.369,.074],[-.185,.144],[.112,.234],[.217,.196],[.289,.038]],12,'d9a774',stone)
   band(m,steps(46,t=>{
    const a=t*TAU*4,r=.041+.207*t
    return [cos(a)*r,-.396+.522*t,sin(a)*r,.316+.69*t]
   }),.072,'ffe3b1',hair,7)
  })
 }else if(key==='carapace'||key==='aureus'){
  m.at(chain(T(.014,.319,0),X(.895),Z(.383)),()=>{
   m.at(X(PI*.5),()=>m.loft([[-.045,.262],[-.025,.291],[.029,.29],[.043,.253]],18,'ce8538',metal))
   m.loop(0,0,.048,.253,.023,gold,metal,18)
   if(key==='aureus'){
    for(let i=0;i<8;i++)m.at(Z(i*TAU/8),()=>patch(m,[[-.064,.051,.056],[.012,.219,.061],[.069,.074,.054]],cream,metal,.02))
    jewel(m,0,0,.077,.089,gold,1,'f99c38')
   }else{
    jewel(m,0,0,.089,.111,'25474b',1.47,gold)
    for(const s of [-1,1])for(let j=0;j<3;j++)band(m,[[s*.075,.084-j*.091,.076],[s*.155,.073-j*.08,.077],[s*.193,.121-j*.121,.074]],.017,'63371a',metal)
   }
  })
 }else if(key==='tablet'||key==='fossil'){
  m.at(chain(T(-.043,.353,0),Z(.19),X(.564)),()=>{
   patch(m,[[-.244,-.253,0],[-.267,.128,0],[-.162,.317,0],[.122,.336,0],[.261,.184,0],[.296,-.261,0],[.123,-.341,0]],key==='tablet'?'485d89':'5e4438',stone,.145)
   for(const side of [0,1])m.at(chain(T(0,0,-.145*side),Y(Math.PI*side)),()=>{
    if(key==='tablet')band(m,[[0,-.224,.013],[.126,-.08,.015],[-.081,.146,.019],[.004,.219,.013],[.114,.105,.012],[-.155,-.096,.013]],.021,'89ecfe',stone)
    else{
     band(m,[[0,-.271,.012],[0,.173,.012]],.019,cream,leather)
     for(let i=0;i<5;i++)for(let s of [-1,1]){
      const y=-.176+i*.071
      band(m,[[0,y,.019],[s*.073,y+.039,.022],[s*(.164-.019*i),y+.108,.021,.111]],.023,'ddb387',stone)
     }
    }
   })
  })
 }else throw Error('Missing excavation site '+key)
 sprout(m,.369,.069,.156,'6b943d',.794)
}
export function resource(kind,trade){
 const m=new Mesh()
 const render={Herbalism:flowers,Fishing:shoal,Mining:deposit,Woodcutting:timber,Excavation:relic}[trade]
 if(!render)throw Error('Missing resource model '+kind)
 render(m,kind)
 return m
}
