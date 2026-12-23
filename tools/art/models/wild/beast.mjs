import {PI,TAU,T,Y,Z,S,chain} from '../../render/math.mjs'
import {hue,hair,shade,stone,cream,leather,ink,stud,patch,band,metal,gold,fabric} from '../people/sculpt.mjs'
import {jewel} from '../people/insignia.mjs'
import {arc,mix,sat,fall,socket,Creature,trunk,tuft,muzzle} from './sculpt.mjs'
const {cos,sin,abs,max,min}=Math

// Deep chest and long metacarpals on the harts. Mustelids have a flexible
// lower back, broad paws and a powerful taper from haunch to tail tip.
const coats={
 boreal:['6378a6','243155','fff3cf','18203f','49c9da'],
 highking:['1e354e','112037','b0eefd','202145','69d6fc'],
 ermine:['c6d9e3','535b84','fffce7','352039','3a7289'],
 brash:['72879c','313754','f0ead4','192436','70c2cb'],
 lanternhart:['d5a258','66293a','ffec94','48202c','bd443c'],
 rootsong:['293e3f','352341','93e9bd','2c2031','258975'],
 whisk:['c98142','281e39','fff6cd','231525','2e523d'],
 doe:['bd6735','622c2d','fff0c3','491e24','543447'],
 stag:['9b3527','48212b','ffd892','311c27','55303a'],
 roe:['5a2730','301829','dcb174','230e1d','c86639'],
 hart:['65583b','303842','e1cc7d','25202d','486443'],
 thornstag:['8a5f38','3a3324','f0dfb2','2b2318','6f8f45'],
 memoria:['c7dcc3','6d8392','ffffd8','3e4667','568352'],
 vixen:['e56323','80261e','fff4cb','392431','a53522'],
 marten:['905237','432331','f6b854','312131','67312a'],
 silverfox:['7f98c4','342e56','edeafa','2a2342','6d5f86'],
 mayor:['c74827','702430','fff0c8','322442','a92134'],
 fisher:['865435','49303b','e9b175','462439','69392d'],
 lutra:['695875','302744','ffd9ab','251b34','835d75']
}
const woodland={
 tail:[
  ['flag',.014,1.015,-.708,.989,-.692,14],['flag',.068,1.186,-.756,1.082,-.666,14],
  ['tail',.072,1.285,-.669,1.125,-.61,mix(14,0,.387)]
 ],
 trunk:[
  [.111,1.296,-.583,1.046,-.583],[.18,1.334,-.541,.896,-.53],
  [.216,1.361,-.458,.84,-.441],[.239,1.358,-.362,.835,-.363],
  [.228,1.32,-.258,.877,-.256],[.192,1.292,-.161,.853,-.156],
  [.194,1.303,-.059,.784,-.056],[.224,1.331,.058,.761,.067],
  [.236,1.375,.144,.749,.169],[.252,1.412,.191,.729,.263],
  [.232,1.449,.246,.764,.367],[.196,1.489,.298,.842,.474],
  [.169,1.556,.355,.98,.557],[.153,1.64,.404,1.171,.601]
 ],
 face:[
  ['ruff',.131,1.707,.453,1.326,.663,mix(17,1,.195)],
  ['cheek',.143,1.764,.519,1.455,.683,mix(17,1,.577)],
  ['cheek',.177,1.804,.618,1.48,.727,1],
  ['cheek',.183,1.817,.704,1.443,.786,1],
  ['cheek',.17,1.763,.779,1.416,.852,1],
  ['muzzle',.115,1.672,.861,1.379,.915,1],
  ['muzzle',.108,1.577,.956,1.357,.981,1],
  ['nose',.089,1.531,1.014,1.385,1.029,1],
  ['nose',.052,1.48,1.065,1.405,1.043,1]
 ],
 root:1.021,neck:[1.197,.377],head:[1.59,.685],eyes:[.161,1.619,.806,.041,1.017,.371],
 ears:[.125,1.741,.665],hoof:.083,
 legs:[[.128,1.011,.303,.554,.207,.31],[.129,1.004,-.404,.519,-.521,-.371]]
}
const brush={
 tail:[
  ['flag',.018,.963,-1.513,.916,-1.501,16],['flag',.109,.919,-1.424,.754,-1.527,16],
  ['flag',.143,.881,-1.311,.521,-1.468,16],['tail',.18,.797,-1.194,.407,-1.338,mix(16,15,.392)],
  ['tail',.192,.746,-1.059,.318,-1.136,15],['tail',.14,.706,-.888,.352,-.867,mix(15,14,.536)],
  ['tail',.085,.702,-.714,.446,-.698,14],['tail',.073,.711,-.622,.535,-.593,mix(14,0,.347)]
 ],
 trunk:[
  [.092,.729,-.529,.468,-.524],[.154,.773,-.48,.348,-.479],[.178,.795,-.399,.324,-.392],
  [.189,.774,-.317,.315,-.316],[.174,.763,-.232,.373,-.217],
  [.149,.766,-.151,.378,-.144],[.148,.758,-.049,.334,-.045],[.181,.774,.057,.283,.052],
  [.192,.788,.123,.253,.118],[.203,.8,.177,.244,.208],[.194,.838,.214,.245,.313],
  [.171,.869,.259,.303,.392],[.171,.91,.321,.394,.477],[.163,.95,.368,.461,.545]
 ],
 face:[
  ['ruff',.193,.991,.41,.569,.591,mix(17,1,.281)],['cheek',.216,1.023,.472,.603,.627,mix(17,1,.655)],
  ['cheek',.248,1.053,.526,.626,.679,1],['cheek',.239,1.052,.622,.597,.734,1],
  ['cheek',.213,1.02,.704,.602,.788,1],['muzzle',.151,.88,.782,.6,.837,1],
  ['muzzle',.118,.773,.878,.596,.894,1],['nose',.087,.736,.954,.632,.94,1],['nose',.045,.702,1.001,.658,.987,1]
 ],
 root:.523,neck:[.635,.366],head:[.793,.571],eyes:[.171,.828,.774,.046,.654,.382],
 ears:[.145,.98,.573],hoof:.062,
 legs:[[.119,.53,.261,.182,.19,.28],[.117,.547,-.35,.191,-.451,-.328]]
}
const river={
 tail:[
  ['tail',.021,.096,-1.394,.071,-1.409,16],['tail',.058,.151,-1.279,.044,-1.272,16],['tail',.078,.201,-1.023,.037,-1.01,15],
  ['tail',.095,.31,-.841,.057,-.809,mix(15,14,.392)],['tail',.108,.462,-.718,.141,-.658,14],['tail',.12,.543,-.621,.226,-.584,mix(14,0,.361)]
 ],
 trunk:[
  [.14,.571,-.559,.223,-.537],[.199,.616,-.486,.204,-.479],[.207,.647,-.386,.191,-.387],
  [.198,.659,-.311,.177,-.301],[.193,.643,-.223,.166,-.205],
  [.181,.601,-.132,.136,-.129],[.19,.596,-.044,.112,-.028],[.202,.596,.046,.128,.059],
  [.22,.613,.129,.125,.141],[.219,.655,.171,.143,.221],[.21,.703,.216,.16,.318],
  [.208,.746,.271,.216,.389],[.186,.773,.329,.301,.479],[.169,.807,.396,.418,.552]
 ],
 face:[
  ['ruff',.177,.842,.433,.505,.612,mix(17,1,.247)],['cheek',.221,.88,.478,.551,.644,mix(17,1,.551)],
  ['cheek',.253,.927,.536,.527,.686,1],['cheek',.278,.927,.632,.501,.753,1],
  ['cheek',.245,.892,.72,.493,.811,1],['muzzle',.195,.799,.821,.491,.858,1],
  ['muzzle',.154,.73,.886,.518,.914,1],['nose',.109,.697,.932,.574,.944,1],['nose',.06,.676,.973,.62,.977,1]
 ],
 root:.358,neck:[.491,.371],head:[.699,.608],eyes:[.183,.748,.83,.051,.785,.422],
 ears:[.21,.796,.58],hoof:.049,
 legs:[[.147,.355,.244,.139,.166,.266],[.143,.381,-.381,.15,-.476,-.38]]
}

function leg(a,cfg,rows,i){
 const c=a.c,side=i%2?1:-1,rear=i>=2,hoof=cfg===woodland,otter=cfg===river
 const [width,hip,base,knee,hock,ankle]=cfg.legs[+rear],bone=2+3*i,x=side*width
 const start=cfg.tail.length+(rear?1:8)
 let prev=socket(c,rows,start,start+3,side>0?1:12,3,rows[start+3][side>0?2:14],-1)
 const pad=cfg.hoof
 a.joint(bone,x,hip,base)
 a.joint(bone+1,x,knee,hock)
 a.joint(bone+2,x,pad,ankle)
 const shin=hoof?.043:otter?.047:.036
 const length=otter?.173:hoof?.098:.114
 const stride=(k)=>k<1?base+(hock-base)*k:hock+(ankle-hock)*(k-1)
 const top=hoof?(rear?.88:.823):otter?(rear?.302:.275):rear?.372:.334
 const profile=[
 // height, lateral and fore-aft radii, z, position on skeleton
 [top,.093,rear?.138:.11,base,-.479],
 [knee+(top-knee)*.692,.082,rear?.102:.096,base+(rear?.022:-.011),-.787],
 [knee+(top-knee)*.466,.073,rear?.097:.084,stride(.323)+(rear?.019:-.009),.095],
 [knee+(top-knee)*.179,shin*1.25,shin*1.546,stride(.782),.311],
 [knee,shin*1.18,shin*1.42,hock,.588],
 [knee+(pad-knee)*.133,shin*.957,shin*1.12,stride(1.11),.871],
 [knee+(pad-knee)*.482,shin*.786,shin*.862,stride(1.464),1.],
 [pad*1.385,shin*.902,shin*.931,ankle-.017,1.235],
 [pad,shin*1.176,.059,ankle,1.579],
 [pad*.819,.064,length*.832,ankle+length*.412,1.862],
 [.025,.069,length,ankle+length*.581,2.],
 [.004,.062,length*.991,ankle+length*.622,2.],
 [.002,.041,length*.652,ankle+length*.561,2.]
 ]
 for(const [k,[y,w,d,z,q]] of profile.entries()){
  const ring=arc(12,t=>{
   const l=sin(t),u=cos(t),outer=side*l
   const weights=q<0?mix(0,bone,-q):q<1?mix(bone,bone+1,q):mix(bone+1,bone+2,q-1)
   const toe=hoof&&k>8?.041*max(0,u)**10:0
   const fur=k<4?.009*sin(k*2)*outer:0
   const tilt=k<4?((hoof?[.122,.046,.023,.003]:[.119,.077,.046,.013])[k])*outer:0
   const xx=x+w*l+side*(k<4?max(0,.026-k*.009):0)
   return c.vertex([xx,y+tilt+(rear?.006:-.006)*u*fall(q-.27,.34),z+(d+fur)*u-toe],weights,.817+.108*outer+.064*u)
  })
  c.join(prev,ring,k>=9?'paw':k>=6?'stocking':'leg')
  prev=ring
 }
 c.face(prev,'paw')
 if(!hoof)a.attach(bone+2,m=>{
  for(let j=0;j<3;j++){
   const h=x+(j-1)*.041,v=ankle+length*(j===1?1.54:1.393)
   m.tube([[h,pad*.63,v-.05,.026],[h,pad*.53,v-.012,.028],[h,pad*.281,v+.035,.012]],a.kind==='mayor'?cream:coats[a.kind][3],hair,7,.841)
  }
 })
}
function ear(a,cfg,rows,side){
 const c=a.c,start=cfg.tail.length+cfg.trunk.length+1,first=side>0?5:9
 let prev=socket(c,rows,start,start+2,first,2,rows[start+2][first+1],1)
 const b=side>0?18:19,[x,y,z]=cfg.ears
 a.joint(b,side*x,y,z)
 const short=a.kind==='whisk'||a.kind==='ermine'||a.kind==='marten'||cfg===river
 const shape=cfg===woodland?
 [[.045,.036,-.006,.082,.043],[.137,.072,-.035,.112,.053],[.229,.115,-.059,.078,.034],[.284,.146,-.071,.009,.006]]:
 short?[[.044,.034,-.014,.081,.052],[.086,.092,-.002,.071,.047],[.116,.107,.005,.041,.023],[.118,.121,.005,.006,.003]]:
 [[.041,.044,-.029,.104,.073],[.094,.135,-.023,.119,.076],[.134,.256,.003,.073,.04],[.151,.322,.026,.008,.006]]
 for(const [k,[dx,dy,dz,w,h]] of shape.entries()){
  const axis=cfg===woodland?.973:short?.66:.302
  const ring=arc(10,t=>{
   const l=sin(t)*w
   return c.vertex([side*(x+dx)+l*cos(axis),y+dy-l*sin(axis)*side,z+dz+cos(t)*h],mix(1,b,min(1,.32+k*.441)),.964+cos(t)*.066)
  })
  c.join(prev,ring,j=>k&&k<3&&(j<2||j>=8)?'ear':k>1?'stocking':'cheek')
  prev=ring
 }
 c.face(prev,'stocking')
}
function face(a,cfg){
 const [p,d,w,dark]=coats[a.kind]
 const deer=cfg===woodland,otter=cfg===river
 const look=a.kind==='highking'?'93faff':a.kind==='rootsong'?'8ef9ba':a.kind==='memoria'?'5eeabc':a.kind==='silverfox'||a.kind==='lutra'?'7ce1ee':'f4b35e'
 a.eyes(cfg.eyes,look,otter||deer,m=>{
  tuft(m,[[-.044,.034,-.025,.003],[.003,.059,-.004,.016],[.071,.054,-.029,.001]],deer?w:d)
 })
 a.attach(1,m=>{
  for(const s of [-1,1]){
   const [u,v,q]=deer?[.101,1.394,1.015]:otter?[.147,.596,.899]:[.102,.635,.907]
   band(m,[[s*u,v,q-.058],[s*u*.98,v-.011,q-.008],[s*u*.664,v,q+.035],[0,v+.009,q+.033]],.005,'361a29',ink)
   if(!deer){
    for(let i=0;i<3;i++){
     if(otter){
      const offset=i*.024
      band(m,[[s*.113,.618+offset,.907],[s*.219,.641+offset,.957],[s*(.312+offset),.614+2*offset,.955,.166]],.0033,'eadfb7',hair,5)
     }else{
      const k=.054*i
      tuft(m,[[s*.177,.866-k,.687-k,.031],[s*.233,.804-k,.611-k,.049],[s*(.321-i*.017),.799-k*1.4,.459-k,.004]],i<1?p:w,[s*.76,0,.49])
     }
    }
   }
  }
  if(deer)muzzle(m,1.474,1.049,.091,.057,'643133',true)
  else if(otter)muzzle(m,.706,.956,.077,.053,dark)
  else muzzle(m,.694,.988,.063,.041,dark)
 })
}

function rack(a){
 if(a.kind==='doe')return
 const moss=['hart','memoria','rootsong','thornstag'].includes(a.kind),lord=['highking','roe','rootsong','memoria'].includes(a.kind)
 const bone=lord?'ecc879':moss?'755344':'d99555'
 a.attach(1,m=>{
  for(const s of [-1,1])m.at(chain(T(.082*s,1.751,.726),Y(s*.157),S(s,lord?1.06:.86,lord?1:.875)),()=>{
   const antler=(path,c)=>m.tube(path,c,hair,8)
   antler([[0,-.041,-.028,.051],[.032,.106,.025,.048],[.113,.193,.038,.043],[.192,.229,.02,.039],[.286,.319,-.013,.028],[.317,.458,-.06,.023],[.263,.611,-.099,.003]],bone)
   antler([[.046,.118,.028,.034],[.029,.184,.131,.021],[.055,.282,.187,.003]],cream)
   antler([[.19,.233,.014,.028],[.192,.358,.01,.024],[.119,.498,.009,.002]],cream)
   if(lord){
    antler([[.211,.246,0,.03],[.35,.258,.099,.022],[.43,.321,.093,.003]],bone)
    antler([[.304,.429,-.045,.025],[.417,.491,-.024,.016],[.461,.57,.036,.002]],cream)
    antler([[.31,.478,-.047,.018],[.313,.568,.065,.016],[.277,.63,.123,.002]],cream)
    band(m,[[.114,.186,.038],[.166,.149,.063],[.26,.129,.054],[.398,.302,.084]],.005,gold)
    jewel(m,.255,.111,.063,.029,moss?'45e0ab':'ef3e35',1.567)
   }
   if(a.kind==='thornstag')for(const [k,[x,y,z]] of [[.113,.2,.04],[.19,.36,.01],[.3,.44,-.05],[.27,.6,-.1],[.05,.27,.18]].entries())m.at(chain(T(x,y,z+.02),Y(k)),()=>{
    // Apple blossom. It opens wherever the stag has been standing.
    for(let j=0;j<5;j++){const q=j*TAU/5+k;patch(m,[[.008*cos(q),.008*sin(q),.01],[.05*cos(q-.4),.05*sin(q-.4),.022],[.066*cos(q),.066*sin(q),.012],[.05*cos(q+.4),.05*sin(q+.4),.022]],j%2?'ffe9ee':'ffc9d6',hair,.006)}
    stud(m,0,0,.022,.014,'f4c14a')
   })
   if(moss)for(let k=0;k<5;k++)m.at(chain(T(.157+k*.043,.213+k*.039,-.026),Z(k*.993)),()=>{
    patch(m,[[0,0,.015],[-.033,.061,.027],[.012,.118,.038],[.046,.053,.013]],k%2?'77a247':'a8c750',hair,.011)
   })
  })
 })
}
function trophies(a,cfg){
 if(cfg===woodland){
  rack(a)
  if(a.kind==='doe'||a.kind==='stag')return
  const w=a.kind==='roe'||a.kind==='lanternhart',c=w?'981d39':'345e51'
  a.attach(17,m=>{
   for(const s of [-1,1]){
    band(m,[[.128*s,1.452,.49],[.147*s,1.324,.586],[.114*s,1.203,.609],[.061*s,1.127,.615],[0,1.084,.616]],.024,c,fabric)
    for(let i=0;i<3;i++){
     const x=.074+i*.039,y=1.162+i*.057,z=.576-i*.039
     tuft(m,[[s*x,y+.053,z,.033],[s*(x+.033),y,z+.005,.046],[s*(x+.044),y-.168,z+.027,.002]],i%2?(w?'d24739':'689049'):c)
    }
   }
   jewel(m,0,1.054,.62,.053,w?'f6a442':'54dfae',1.51)
  })
 }else if(a.kind==='mayor'){
  a.attach(17,m=>{
   // The gilded chain of office was stolen along with the ballot box.
   for(const s of [-1,1]){
    const path=[[s*.173,.827,.34],[s*.221,.755,.423],[s*.205,.681,.479],[s*.164,.554,.501],[s*.081,.459,.55],[0,.404,.551]]
    band(m,path,.04,'8c2033',fabric)
    for(const [x,y,z] of path)stud(m,x,y,z+.031,.028,gold)
   }
   jewel(m,0,.358,.557,.071,'4a99ae',.959,gold)
  })
  a.attach(1,m=>m.at(chain(T(0,1.014,.591),Z(.149)),()=>{
   m.loft([[0,.133],[.041,.149],[.083,.143]],13,gold,metal)
   for(let j=0;j<7;j++)m.at(Y(j*TAU/7),()=>{
    patch(m,[[-.067,.06,.122],[0,j%2?.13:.185,.151],[.062,.062,.123]],gold,metal,.018)
    jewel(m,0,.067,.145,.024,'d33549')
   })
  }))
 }else if(a.kind==='lutra'){
  a.attach(17,m=>{
   for(let i=0;i<13;i++){
    const t=i/12*PI
    stud(m,.187*cos(t),.67-.274*sin(t),.428+.127*sin(t),.029,i%2?cream:'ffc6bf')
   }
   for(let j=0;j<7;j++)m.at(chain(T(0,.274,.556),Z((j-3)*.361)),()=>patch(m,[[0,0,.011],[-.031,.109,.024],[.006,.146,.039],[.029,.131,.027]],j%2?'ffa991':'f47785',stone))
   stud(m,0,.285,.579,.035,cream)
  })
 }
}
export function beast(kind){
 const cfg=['doe','thornstag','stag','roe','hart','memoria','lanternhart','rootsong','boreal','highking'].includes(kind)?woodland:['fisher','brash','lutra'].includes(kind)?river:brush
 const a=new Creature(kind),b=cfg.tail.length,u=b+cfg.trunk.length+1
 const holes=[]
 for(const k of [1,8])for(const i of [1,12])holes.push([b+k,b+k+3,i,3])
 for(const i of [5,9])holes.push([u,u+2,i,2])
 const skin=cfg.trunk.map(([w,y,z,f,h],j)=>{
  const wt=j>=11?mix(0,17,[.201,.624,.923][j-11]):0
  return [j>10?'ruff':'flank',w,y,z,f,h,wt]
 })
 const rows=trunk(a.c,[...cfg.tail,...skin,...cfg.face],16,holes,([x,y,z],i,t)=>{
  const tail=i<b?((b-i)/b):0
  const muscle=fall(z-.28,.19)+fall(z+.346,.142)
  if(i>=b&&i<=b+11)x*=1+.105*muscle*fall(cos(t),.65)
  if(cfg===river)y+=.087*fall(z,.78)
  return [x+tail*(cfg===woodland?.018:.088),y,z]
 })
 a.joint(0,0,cfg.root,0);a.joint(1,0,...cfg.head)
 for(const i of [0,1,2,3])leg(a,cfg,rows,i)
 for(let i=0;i<3;i++){
  const [,w,y,z,f,h]=cfg.tail[max(0,b-1-2*i)]
  a.joint(14+i,0,(y+f)*.5,z)
 }
 a.joint(17,0,...cfg.neck)
 for(const s of [-1,1])ear(a,cfg,rows,s)
 face(a,cfg)
 trophies(a,cfg)
 const [p,d,w,dark,tint]=coats[kind],deer=cfg===woodland,otter=cfg===river
 const variation=['marten','silverfox','whisk','ermine'].includes(kind)
 a.soften()
 return a.finish((g,{pos:[x,y,z],normal:[nx,ny,nz],light})=>{
  const fur=.055*cos(41*y+12*x-13*z)+.039*sin(48*x+22*z+17*y)
  const belly=sat(-ny*1.6-.39)
  let c=hue(p,d,sat(ny*.592-.23))
  switch(g){
   case 'flank':{
    c=hue(c,w,belly*.88)
    if(deer||kind==='silverfox'){
     const speckle=Math.cos(y*54)*Math.sin(z*33+8*y)+Math.cos(x*21+y*25)*.41
     c=hue(c,w,sat((speckle-.65)*4)*sat((abs(nx)-.5)*3))
    }
    break
   }
   case 'leg':c=hue(p,d,sat(1.33-1.6*y));break
   case 'paw':case 'stocking':c=kind==='mayor'||kind==='memoria'?cream:dark;break
   case 'ear':c=otter?d:deer?'c47a61':'e39a80';break
   case 'cheek':c=hue(p,w,sat(.15-2.8*ny)*.942);break
   case 'muzzle':c=hue(w,p,sat(.187+.891*ny));break
   case 'nose':c=deer?hue(w,p,sat(.23+ny*.726)):w;break
   case 'ruff':c=hue(p,w,sat(-ny*1.273+nz*.883-.1));break
   case 'flag':c=variation?dark:w;break
   case 'tail':c=hue(p,tint,ny*.4+.4);break
  }
  return [shade(c,light+.076+fur),g==='paw'&&deer?leather:hair]
 })
}
