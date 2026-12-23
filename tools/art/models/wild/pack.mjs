// A continuous skin from the tip of the tail to the nose and the ground.
// Every species has paired dorsal and ventral contours, locations for the
// limb sockets and a different pastern, skull, jaw and shoulder profile.
import {PI,TAU,T,X,Y,S,chain} from '../../render/math.mjs'
import {surface,profile,hue,hair,shade,lock,stone,cream,leather,ink,stud,band,metal,gold,fabric} from '../people/sculpt.mjs'
import {jewel,crest} from '../people/insignia.mjs'
import {arc,steps,mix,sat,fall,socket,Creature,trunk,tuft,muzzle} from './sculpt.mjs'
const {cos,sin,abs,max,min}=Math

const wolf={
 root:.788, head:[.978,.789], neck:[.947,.428],
 eye:[.201,1.008,.946,.059,.756,.412],ear:[.156,1.128,.738],
 legs:[[.162,.794,.357,.306,.269,.384],[.161,.788,-.46,.354,-.576,-.409]],
 pad:.084,
 tail:[
  ['tip',.011,.32,-1.546,.31,-1.53,16],['tip',.051,.34,-1.438,.211,-1.465,16],
  ['tip',.143,.424,-1.287,.095,-1.351,mix(15,16,.784)],['tail',.183,.57,-1.144,.124,-1.237,mix(15,16,.212)],
  ['tail',.202,.696,-1.042,.262,-1.154,15],['tail',.163,.873,-.925,.475,-1.061,mix(15,14,.725)],
  ['tail',.129,.944,-.816,.642,-.852,14],['tail',.086,.961,-.729,.748,-.721,mix(14,0,.487)]
 ],
 torso:[
  [.107,.985,-.663,.624,-.656],[.185,1.036,-.601,.53,-.589],[.23,1.058,-.52,.503,-.524],
  [.247,1.076,-.429,.516,-.429],[.219,1.071,-.296,.594,-.294],[.198,1.039,-.188,.578,-.164],
  [.201,1.045,-.061,.506,-.059],[.23,1.101,.049,.426,.053],[.267,1.154,.159,.371,.162],
  [.283,1.21,.261,.346,.28],[.29,1.23,.349,.365,.424],[.276,1.236,.418,.46,.553],
  [.247,1.222,.49,.543,.634],[.244,1.21,.541,.603,.691]
 ],
 face:[
  ['scruff',.219,1.198,.596,.696,.763,mix(17,1,.308)],['cheek',.227,1.222,.658,.75,.826,mix(17,1,.754)],
  ['cheek',.26,1.262,.748,.738,.88,1],['cheek',.247,1.243,.828,.706,.947,1],
  ['cheek',.211,1.151,.911,.69,1.018,1],['muzzle',.166,1.017,.98,.703,1.088,1],
  ['muzzle',.126,.965,1.083,.72,1.155,1],['muzzle',.124,.935,1.187,.738,1.214,1],
  ['nose',.107,.927,1.245,.804,1.263,1],['nose',.084,.897,1.302,.827,1.303,1]
 ]
}
const boar={
 root:.726,head:[.813,.749],neck:[.855,.433],
 eye:[.226,.919,.91,.057,1.012,.539],ear:[.197,1.043,.697],
 legs:[[.19,.704,.328,.219,.263,.364],[.189,.699,-.448,.232,-.517,-.404]],
 pad:.093,
 tail:[
  ['tip',.009,1.033,-1.097,1.017,-1.101,16],['tip',.037,1.038,-1.026,.96,-1.031,16],
  ['tail',.034,1.049,-.972,.952,-.967,mix(15,16,.386)],['tail',.03,1.08,-.916,.99,-.924,15],
  ['tail',.027,1.055,-.855,.974,-.851,mix(15,14,.648)],['tail',.03,1.017,-.812,.953,-.813,14],
  ['tail',.048,1.004,-.755,.858,-.747,mix(14,0,.553)]
 ],
 torso:[
  [.143,1.031,-.724,.548,-.702],[.243,1.089,-.639,.443,-.62],[.311,1.116,-.518,.381,-.518],
  [.349,1.118,-.411,.35,-.405],[.372,1.115,-.295,.321,-.276],[.368,1.134,-.177,.30,-.154],
  [.362,1.173,-.052,.286,-.042],[.371,1.216,.056,.285,.063],[.39,1.271,.16,.265,.166],
  [.398,1.306,.249,.253,.276],[.402,1.309,.342,.257,.391],[.374,1.278,.439,.323,.504],
  [.345,1.242,.496,.363,.603],[.318,1.204,.549,.385,.658]
 ],
 face:[
  ['scruff',.294,1.189,.603,.427,.741,mix(17,1,.368)],['cheek',.288,1.166,.656,.468,.804,mix(17,1,.704)],
  ['cheek',.284,1.147,.715,.469,.91,1],['cheek',.26,1.098,.828,.469,1.005,1],
  ['cheek',.252,1.012,.936,.449,1.097,1],['muzzle',.201,.895,1.016,.428,1.141,1],
  ['muzzle',.161,.821,1.124,.477,1.236,1],['muzzle',.171,.799,1.231,.485,1.308,1],
  ['snout',.222,.779,1.276,.472,1.352,1],['snout',.224,.758,1.353,.488,1.379,1],
  ['snout',.17,.732,1.38,.521,1.39,1]
 ]
}
const ram={
 root:.842,head:[1.11,.703],neck:[.927,.458],
 eye:[.201,1.141,.884,.052,.979,.379],ear:[.142,1.25,.693],
 legs:[[.154,.764,.351,.317,.26,.333],[.167,.801,-.417,.316,-.537,-.401]],
 pad:.091,
 tail:[
  ['tip',.023,.668,-.904,.617,-.917,16],['tail',.086,.859,-.876,.634,-.9,mix(15,16,.511)],
  ['tail',.089,1.022,-.801,.76,-.85,mix(14,15,.686)],['tail',.069,1.099,-.746,.86,-.725,14]
 ],
 torso:[
  [.118,1.136,-.706,.635,-.685],[.212,1.182,-.628,.529,-.605],[.279,1.215,-.512,.467,-.512],
  [.32,1.23,-.411,.436,-.411],[.331,1.218,-.285,.424,-.278],[.31,1.202,-.176,.409,-.171],
  [.293,1.196,-.039,.411,-.035],[.321,1.194,.062,.409,.072],[.339,1.253,.164,.403,.153],
  [.356,1.323,.26,.372,.267],[.343,1.376,.367,.413,.363],[.311,1.406,.412,.52,.49],
  [.284,1.413,.462,.621,.558],[.261,1.401,.507,.668,.629]
 ],
 face:[
  ['scruff',.223,1.371,.556,.747,.703,mix(17,1,.253)],['cheek',.223,1.369,.617,.829,.764,mix(17,1,.656)],
  ['cheek',.239,1.362,.701,.865,.829,1],['cheek',.234,1.338,.781,.828,.896,1],
  ['cheek',.213,1.29,.862,.812,.973,1],['muzzle',.153,1.19,.944,.797,1.033,1],
  ['muzzle',.13,1.101,1.018,.785,1.087,1],['muzzle',.118,1.025,1.086,.788,1.126,1],
  ['nose',.077,.943,1.139,.823,1.151,1]
 ]
}


const pelts={
 // Ground, mantle, undercoat, iris, extremities.
 wolf:['aa5936','532d28','efc49a','ffb12b','41212d'],
 dire:['546082','291b38','bac2d6','ff703d','251932'],
 honey:['e18b2d','77382c','ffe698','b2e688','66352c'],
 fenwolf:['ab3e36','44202b','f29765','ffc94d','32212a'],
 rime:['b1cfe5','465281','edfaff','13dfee','24415d'],
 dune:['d59248','693326','ffdfae','42cdda','483335'],
 dusk:['63407c','2e1938','cf9ddd','8ffcdf','282345'],
 thorn:['6b3b84','281745','cb8cf3','ffcd55','301841'],
 huntwolf:['5c7d3c','26391f','dce6a8','e8ff5a','22301b'],
 spirit:['40a99f','163e50','b6f9d8','85fff0','204057'],
 boar:['934a2b','401a25','f4b574','ffad28','3a1c27'],
 alpha:['753e4d','351931','df8536','ff821b','291422'],
 tusker:['b55d36','623034','f5bc71','a7bd49','5e2a2a'],
 orchard:['913e35','44242a','ffb334','b9d65b','532939'],
 slag:['55435b','241929','e9613c','ff8625','32181a'],
 tide:['42848c','1e3c56','8ad7cb','f6ed56','26415b'],
 surf:['28718b','1f2c51','59dfda','ffed9a','191d3b'],
 ram:['bad2da','69728e','e6f4f3','70daef','524650'],
 flue:['dba160','854832','ffe4b2','fbdf4e','5a3430'],
 copperhorn:['b45636','5f2633','ffbc54','ff9847','3b222f'],
 tollhound:['6f6070','2b2633','cdb08c','ffbb4d','2a2230']
}
const nursery={
 wolf:['8a8aa0','46415a','f7e6cc','82c3da','40364c'],
 boar:['e49388','974949','ffdbc1','f2ac55','84444d'],
 ram:['e4c498','ae7152','fff0c7','89c8d4','6d463c']
}
export const packKinds=Object.keys(pelts)
const sides=[-1,1]
const family=k=>['ram','flue','copperhorn'].includes(k)?ram:
 ['boar','tusker','alpha','orchard','tide','surf','slag'].includes(k)?boar:wolf

function limb(a,cfg,rows,i,p){
 const s=i%2?1:-1,rear=i>=2,hoof=cfg!==wolf,bristle=cfg===boar
 const [width,hip,base,knee,hock,ankle]=cfg.legs[+rear],bone=2+3*i,x=s*width
 const start=cfg.tail.length+(rear?1:8)
 let prev=socket(a.c,rows,start,start+3,s>0?1:12,3,rows[start+3][s>0?2:14],-1)
 const rim=prev.map(j=>a.c.v[j].pos)
 const pad=cfg.pad
 a.joint(bone,x,hip,base)
 a.joint(bone+1,x,knee,hock)
 a.joint(bone+2,x,pad,ankle)
 const shin=bristle?.064:hoof?.055:.052
 const length=bristle?.12:hoof?.116:.131
 const stride=(k)=>k<1?base+(hock-base)*k:hock+(ankle-hock)*(k-1)
 const top=bristle?(rear?.428:.399):hoof?(rear?.487:.479):rear?.552:.463
 const radius=bristle?.124:hoof?.112:.105
 const profile=[
 // Height, lateral and fore-aft radii, z, position on skeleton
 [top,radius,rear?.137:.126,base,-.489],
 [knee+(top-knee)*.622,radius*.939,rear?.119:.11,base+(rear?.015:-.007),-.803],
 [knee+(top-knee)*.431,radius*.832,rear?.111:.104,stride(.37)+(rear?.024:-.009),.107],
 [knee+(top-knee)*.149,shin*1.41,shin*1.771,stride(.808),.323],
 [knee,shin*1.233,shin*1.556,hock,.602],
 [knee+(pad-knee)*.181,shin*1.019,shin*1.18,stride(1.09),.806],
 [knee+(pad-knee)*.511,shin*.893,shin*.962,stride(1.398),1.],
 [pad*1.318,shin*1.124,shin*1.231,ankle-.029,1.237],
 [pad,shin*1.387,.082,ankle,1.603],
 [pad*.8,.086,length*.813,ankle+length*.414,1.879],
 [.032,.087,length,ankle+length*.491,2.],
 [.006,.084,length*.994,ankle+length*.57,2.],
 [.002,.041,length*.652,ankle+length*.537,2.]
 ]
 for(const [k,[y,w,d,z,q]] of profile.entries()){
  const ring=arc(12,(t,j)=>{
   const l=sin(t),u=cos(t),outer=s*l
   const weights=q<0?mix(0,bone,-q):q<1?mix(bone,bone+1,q):mix(bone+1,bone+2,q-1)
   const toe=hoof&&k>8?.059*max(0,u)**10:0
   const fur=k<4?.009*sin(k*2)*outer:0
   const tilt=k<4?(bristle?[.183,.121,.078,.031]:[.121,.082,.041,.013])[k]*outer:0
   const xx=x+w*l+s*(k<4?max(0,.039-k*.012):0)
   const ringZ=z+(d+fur)*u-toe
   const targetY=y+tilt+(rear?.006:-.006)*u*fall(q-.27,.34)
   const blend=k<3?[.575,.317,.135][k]:0
   const [rx,ry,rz]=rim[j]
   return a.c.vertex([xx+blend*(rx-xx),k<4?max(knee+.011*(4-k),min(ry-.014*(k+1),targetY+blend*(ry-targetY))):targetY,ringZ+blend*(rz-ringZ)],weights,.841+.15*outer+.044*u)
  })
  a.c.join(prev,ring,k>=9?'paw':k>=6?'cuff':'leg')
  prev=ring
 }
 a.c.face(prev,'paw')
 if(!hoof)a.attach(bone+2,m=>{
  for(let j=0;j<3;j++){
   const h=x+(j-1)*.056,v=ankle+length*(j===1?1.39:1.248)
   m.tube([[h,pad*.53,v-.058,.041],[h,pad*.54,v-.012,.039],[h,pad*.368,v+.027,.02]],p[2],hair,9,.814)
   m.tube([[h,.032,v,.016],[h,.024,v+.024,.017],[h,.007,v+.041,.004]],p[4],leather,7)
  }
 })
}
function ear(a,cfg,rows,side){
 const c=a.c,start=cfg.tail.length+cfg.torso.length+1,first=side>0?5:9
 let prev=socket(c,rows,start,start+2,first,2,rows[start+2][first+1],1)
 const b=side>0?18:19,[x,y,z]=cfg.ear
 a.joint(b,side*x,y,z)
 const axis=cfg===ram?1.169:cfg===boar?.79:.262
 const shape=cfg===wolf?
 [[.043,.044,-.035,.102,.069],[.069,.124,-.064,.136,.083],[.092,.218,-.081,.099,.057],[.107,.285,-.062,.056,.031],[.109,.356,-.039,.007,.006]]:
 cfg===boar?[[.052,.046,-.032,.121,.066],[.104,.121,-.061,.144,.069],[.163,.172,-.074,.12,.064],[.221,.196,-.008,.071,.037],[.256,.161,.064,.019,.011]]:
 [[.04,.043,.012,.082,.054],[.11,.074,.042,.083,.061],[.172,.076,.067,.067,.049],[.219,.047,.127,.013,.012]]
 for(const [k,[dx,dy,dz,w,h]] of shape.entries()){
  const ring=arc(10,t=>{
   const l=sin(t)*w,fold=.043*max(0,cos(t))**4*fall(k-2,1.318)
   return c.vertex([side*(x+dx)+l*cos(axis),y+dy-l*sin(axis)*side,z+dz+cos(t)*h-fold],mix(1,b,min(1,.27+k*.425)),.973+cos(t)*.066-6*fold)
  })
  c.join(prev,ring,j=>k&&k<4&&(j===0||j===9)?'ear':k>3?'tuft':k?'rim':'cheek')
  prev=ring
 }
 c.face(prev,'tuft')
}


function horns(m,kind,p,young){
 const fiery=kind==='copperhorn'
 const noble=kind==='flue'
 const coat=fiery?'ae502d':noble?'c48237':young?'9e5936':'8f5a46'
 const burnt=fiery?'662336':'523239',tip=fiery?'ffad39':'f6c889'
 for(const s of sides){
  // Concentric growth rings get finer towards the point. Sweep one surface
  // so even at an oblique angle the ridges and inlaid bands stay together.
  const groove=t=>t*12+3*t*t
  const gilt=t=>max(fall(t-.238,.015),fall(t-.641,.015))
  surface(m,14,132,(u,t)=>{
   const bury=fall(t,.076)
   const angle=-.68+5.23*t+.298*bury
   const r=(.337-.092*t)*(young?.84:noble?1.13:1)
   const theta=u*TAU
   const bead=.051*sin(TAU*groove(t))+.073*gilt(t)
   const w=(.002+.136*(1-t**1.79))*(1+bead+.048*cos(3*theta))
   const arc=r-.177*bury+w*sin(theta)
   return [s*(.164-.071*bury+.233*sin(t*2.88)+.104*t+w*cos(theta)),1.142+arc*cos(angle),.664-arc*sin(angle)]
  },(u,t)=>{
   const line=.5+.5*sin(TAU*groove(t))
   const inner=hue(burnt,coat,.62+.38*line)
   const outer=hue(inner,tip,sat((t-.623)*2.9)+.133*line)
   const goldBand=hue(burnt,gold,.57+.4*cos(u*TAU))
   return shade(hue(outer,goldBand,sat(gilt(t)*2.1)),.926+.093*cos(u*TAU)+.086*line)
  },leather,{closed:true,flip:-s})
 }
}
function expression(a,cfg,p,young){
 const [coat,mantle,pale,iris,feet]=p
 const canine=cfg===wolf,sow=cfg===boar
 const kind=a.kind,giant=['alpha','thorn','surf','orchard','flue'].includes(kind)
 const socket=cfg.eye.slice()
 if(young)socket[3]*=1.148
 a.eyes(socket,young?'fbc870':iris,young||cfg===ram,(m,s)=>{
  const lift=young?.097:.074
  const brow=young||cfg===ram?pale:hue(mantle,coat,.357)
  lock(m,[[-.073,.03,-.034,.006],[.004,lift-.019,.004,.021],[.068,lift,-.019,.032],[.141,lift-.007,-.091,.002]],brow,[0,.4,1],hair)
  if(canine){
   tuft(m,[[-.054,-.032,-.023,.003],[.009,-.058,-.003,.014],[.099,-.064,-.048,.002]],pale)
   tuft(m,[[.031,.063,-.021,.009],[.074,.095,-.027,.023],[.166,.154,-.118,.001]],hue(coat,pale,.473))
  }
 })
 a.attach(1,m=>{
  if(canine)muzzle(m,.876,1.296,.108,.069,'392835')
  if(cfg===ram)muzzle(m,.914,1.138,.079,.049,'784547',true)
  for(const s of sides){
   if(canine){
    const tones=[hue(coat,mantle,.596),hue(coat,mantle,.224),hue(coat,pale,.639)]
    for(let i=0;i<3;i++){
     const v=i*.071
     tuft(m,[[s*.131,1.074-v,.923,.017],[s*(.217-i*.013),1.002-v,.807,.063],
      [s*(.278-i*.018),1.011-v*1.42,.709,.043],[s*(.352-i*.021),1.128-v*2.078,.577-.038*i,.003]],tones[i],[s*.86,.062,.61])
    }
    const lip=[[s*.124,.759,1.005,.071],[s*.116,.768,1.056],[s*.099,.77,1.154],[s*.092,.796,1.215],[s*.065,.802,1.258],[0,.802,1.272]]
    band(m,lip,.011,'251522',ink)
    if(!young){
     const x=.097
     m.tube([[s*x,.789,1.168,.021],[s*(x+.004),.746,1.171,.018],[s*(x-.008),.703,1.133,.002]],cream,leather)
     band(m,[[s*.116,.832,1.167],[s*.108,.815,1.209],[s*.103,.822,1.234]],.006,pale,fabric)
    }
    band(m,[[s*.064,.798,1.26],[s*.022,.805,1.299,.94],[0,.832,1.302,.48]],.007,'372330',ink)
   }else if(sow){
    const rim=young?'ffb3af':kind==='alpha'?'bd6b47':'d77963'
    surface(m,25,11,(u,t)=>{
     const x=.088+.056*t*cos(u*TAU)*(1+.228*sin(u*TAU))
     const y=.63+.078*t*sin(u*TAU)-.36*(x-.088)
     return [s*x,y,1.386-.13*(y-.63)-.065*(x-.088)+.013*fall(t-.699,.174)-.017*fall(t-1,.136)]
    },(u,t)=>shade(hue('492134',rim,sat((t-.496)*4.37)),.776+.316*t+.169*sin(TAU*u)),leather,{closed:true,flip:-s})
    band(m,[[s*.184,.542,.979,.14],[s*.154,.517,1.066],[s*.136,.543,1.152],[s*.101,.522,1.233],[s*.118,.507,1.289]],.012,'3b1b2b',ink)
    if(!young){
     const color=kind==='slag'?'ca663a':kind==='orchard'?'f6ba62':cream
     const bend=giant?.078:0
     const path=[[s*.154,.543,1.069,.071],[s*.239,.553,1.143,.079],[s*.332,.638,1.157,.068],
      [s*(.387+bend),.786,1.097,.052],[s*(.402+bend),.901+bend,1.057,.033],[s*(.372+bend),.987+bend,.997,.002]]
     lock(m,path.map(([x,y,z,r])=>[x,y,z,r,r*.936]),color,[s,0,.62],leather)
     if(giant)m.tube([[s*.299,.596,1.15,.079],[s*.333,.638,1.157,.074],[s*.345,.663,1.149,.068]],gold,metal,12)
    }
   }else{
    band(m,[[s*.113,.878,1.081,.29],[s*.103,.848,1.092],[s*.061,.839,1.142],[s*.012,.848,1.151],[0,.885,1.151,.62]],.007,'411f29',ink)
    for(let i=0;i<3;i++){
     const x=s*(.033+i*.029)
     const w=young?.073:.109
     lock(m,[[x,.876,1.024,.033],[x,.793,1.029,.041],[x,.74-i*.018,1.018,.036],[x,.716-i*.021-w,1.091-.029*i,.002]],i===2?coat:pale)
    }
   }
  }
  if(cfg===ram){
   horns(m,kind,p,young)
   for(let j=-2;j<=2;j++){
    const x=j*.052,h=1.38-.043*abs(j)
    lock(m,[[x,1.306,.577,.051],[x,h,.661,.062],[x*1.19,h+.034,.754,.082],[x*1.44,h-.021,.874,.061],[x*1.117,h-.135,.927,.001]],j%2?coat:pale,[0,.792,.653],hair)
   }
   m.at(chain(T(0,1.241,.934),X(-.529)),()=>jewel(m,0,0,0,.056,iris))
  }
 })
}
// Shape the fleece on the same skin that runs through the shoulders and
// legs. Project the pattern around the ribcage so it turns over the back.
// A staggered grid lets each curl nest below two larger waves of wool.
function fleece(v){
 const [x,y,z]=v.pos
 const mid=.813+.133*fall(z-.437,.263)
 const t=Math.atan2(abs(x),y-mid)
 const amount=sat((.594-z)*8)*sat((z+.737)*7)*sat((y-.614)*6.32)
 if(!amount)return
 const side=x>0?1:-1
 const u=t*1.713+.137*cos(z*12.7)
 const w=z*4.74+.127*sin(7*t+side)
 let wave=-1
 for(let i=Math.floor(u);i<=Math.ceil(u);i++){
  const q=w+.5*(i%2)
  const j=Math.round(q)
  const r=q-j+.083*sin(3.21*i+j*14.618)
  const h=u-i+.062*cos(8.13*j-i*1.224)-.061*sin(TAU*r)
  const a=Math.atan2(h,r)
  const radius=Math.sqrt(h*h+r*r)
  const fold=cos(a+9*radius)*sat(radius*7)
  const wool=1.09-1.771*radius+.157*fold+.074*sin(i*8.15-j*.944)
  wave=max(wave,wool)
 }
 const depth=amount*(.064+.062*wave)
 v.pos=[x+side*sin(t)*depth,y+cos(t)*depth,z+depth*(.171*sin(z*5)+.376*(sat((z-.338)*5)-sat((-z-.438)*4)))]
 v.light*=1+amount*(.167*wave-.084)
}

function fleeceTrim(a,p){
 const [base,dark,bib]=p
 for(const s of sides)a.attach(0,m=>{
  // A soft scalloped edge at the shoulder, in front of the foreleg.
  for(const [x,y,z,w,curl] of [[.186,1.235,.443,.113,.083],[.278,1.125,.392,.082,.046],[.294,1.041,.349,.096,.107],[.288,.957,.364,.088,.085],[.204,.871,.411,.106,.064]]){
   const spine=[[x*s,y,z-.048,.074,.044],[(x+.039)*s,y+.024,z+.074,w,.064],[(x+.055)*s,y-.045,z+.134,.873*w,.08],[(x+.043)*s,y-.159,z+curl+.028,.59*w,.062],[(x+.062)*s,y-.174,z+.038,.094*w,.009]]
   lock(m,spine,hue(base,bib,.34+.21*sin(y*13)),[s,.179,.571],hair)
  }
 })
}

function mane(a,cfg,p,young){
 if(cfg===ram){fleeceTrim(a,p);return}
 const [base,dark,bib]=p,canine=cfg===wolf
 const wild=['thorn','dire','alpha','slag'].includes(a.kind)
 const fierce=young?.527:wild?1.32:1
 // Vary the rake and depth with distance from the withers. Tuck the
 // roots below the skin, where the mantle is already pigmenting the fur.
 a.attach(0,m=>{
  const n=canine?9:17
  for(let j=0;j<n;j++){
   const k=j/(n-1),z=.53-k*(canine?.57:1.074)
   const crown=fall(z-.31,.25)
   const y=(canine?1.028:1.086)+.194*crown
   const high=(canine?.107:.194)*fierce*(1-.634*k)*(.926+.191*sin(6.43*j)+.113*cos(j*2.813))
   const length=(canine?.264:.122)*(1.12-.33*k)
   const width=(canine?.116:.086)*(1.1-.63*k)
   for(const s of [0,-1,1]){
    const x=(s+.22*sin(j*4.17))*width*.883
    const l=length*(1+.221*cos(j*1.47+s*5))
    const b=y-.067*abs(s)
    const h=high*(s?.571+.196*sin(3.73*j+s*8.54):1)
    const c=hue(dark,base,(canine?.44:.167)+.159*cos(j*6.912+s*2.311)+.176*abs(s))
    lock(m,[[.72*x,b-.107,z+.069,width*.591],[x,b-.044,z+.018,width,.057],
      [1.223*x,b+.021,z-l*.18,width*.81,.046],
      [1.42*x,b+h*.68,z-l*.55,width*.47,.029],
      [1.53*x,b+h,z-l,.002,.001]],c,[s*.77,.77,.15],hair)
   }
  }
 })
 // Short layers follow the change in direction at the base of the ear,
 // then get longer on the chest and turn under the jaw.
 for(const s of sides)a.attach(17,m=>{
  const levels=canine?[
   [.167,1.182,.68,.193,.174,.071,.091,.767],
   [.237,1.126,.616,.271,.098,.067,.088,.616],
   [.259,1.046,.587,.304,.007,.08,.056,.442],
   [.254,.939,.612,.244,-.137,.103,.085,.193],
   [.266,.922,.594,.342,-.214,.061,.092,.073],
   [.241,.849,.639,.198,-.166,.088,.043,-.354],
   [.187,.763,.676,.158,-.216,.072,.062,-.611],
   [.152,.707,.653,.103,-.241,.092,.017,-.763]
  ]:[
   [.294,1.055,.622,.239,-.171,.094,.084,.35],
   [.314,.987,.591,.309,-.202,.078,.115,.39],
   [.317,.916,.632,.274,-.182,.056,.101,.18],
   [.301,.824,.66,.247,-.178,.074,.094,-.107],
   [.29,.762,.666,.203,-.187,.054,.071,.062]
  ]
  for(const [x,y,z,l,h,w,b,k] of levels){
   const tint=k>=0?hue(base,dark,k):hue(base,bib,-k)
   const lockSize=w*(young?.71:1)
   lock(m,[[s*x*.65,y-.036,z,.051,.041],[s*x*.957,y,z-l*.201,lockSize,.053],
    [s*(x+.747*b),y+h*.294-.041,z-l*.47,lockSize*.918,.051],
    [s*(x+.913*b),y+h*.737-.026,z-l*.801,lockSize*.586,.032],
    [s*(x+b),y+h,z-l,.002,.001]],tint,[s,.33,.38],hair)
  }
 })
}

function scutes(a,cfg,p){
 const [coat,mane,pale,core]=p
 const salt=a.kind==='tide'||a.kind==='surf',iron=a.kind==='alpha'||a.kind==='slag'
 const edge=salt?'ffeecc':iron?'cb7a3f':gold
 const canine=cfg===wolf
 const cols=canine?2:4
 // Follow the same dorsal profile as the skin. A wide leather band
 // carries the scales over the spine with the front scale overlapping
 // the next. The trailing corners flick out just above the upper leg.
 const point=(s,z,k,d)=>{
  const [,r,h,lo]=profile(cfg.torso.map(([w,y,z,f])=>[z,w,y,f]),z)
  const half=(h-lo)*.5
  const shoulder=fall(z-.331,.171)+fall(z+.426,.169)
  const side=r*(1+.124*shoulder*fall(cos(k),.66))
  return [s*sin(k)*(side+d),lo+half+(half+d)*cos(k),z]
 }
 a.attach(0,m=>{
  for(const z of canine?[.188]:[.246,-.344]){
   surface(m,6,36,(u,v)=>point(1,z+(u-.5)*.167,v*TAU,.032),(u,v)=>abs(u-.5)>.391?edge:'62322b',leather)
  }
  for(const s of sides)for(let i=0;i<cols;i++){
   const z=.31-.23*i,brass=cols-i
   const c=salt?i%2?'27696d':'2299b0':iron?i%2?'483044':'5b3e50':i%2?'8b3823':'9b542b'
   const scale=(u,v)=>{
    const l=2*u-1
    const raised=.041+.018*brass+.009*cos(v*PI*3)
    const length=(canine?1.38:1.482)-.237*l*l+.049*l
    const angle=.309+.151*l*l+v*length
    const arc=.175-.053*(v**6)-.062*(1-v)**6
    const depth=raised+.037*(1-l*l)+.025*fall(l,.148)+.039*v**7
    return point(s,z-l*arc-.089*v+.024*cos(v*TAU),angle,depth)
   }
   surface(m,12,16,scale,(u,v)=>{
    const wave=abs((v-.068)*5.66-Math.round((v-.068)*5.66))
    const b=sat(.067+.34*fall(u-.5,.093)+.2*fall(v-.44,.213)+.17*sat((.1-wave)*12))
    return hue(c,edge,b)
   },metal,{flip:-s})
   const limit=steps(13,t=>scale(t,0)).concat(steps(16,t=>scale(1,(1+15*t)/16)),steps(12,t=>scale(1-(1+11*t)/12,1)),steps(16,t=>scale(0,1-(1+15*t)/16)))
   band(m,limit,.013,edge,metal,6)
   band(m,steps(13,t=>scale(.102+.796*t,.924)),.007,edge,metal,5)
   for(const [u,v] of [[.147,.118],[.83,.106],[.18,.843],[.821,.828]]){
    const [x,y,z]=scale(u,v)
    stud(m,x,y,z,.022,edge)
   }
   const [x,y,q]=scale(.5,.568)
   m.at(chain(T(x,y,q),Y(s*1.553),X(-.379)),()=>{
    if(!i&&!iron)crest(m,{c:3,palette:[coat,mane,edge,core]},0,0,.006,.094)
    else jewel(m,0,0,.007,i?.026:.048,core,1.473)
   })
  }
 })
}
function mask(a,core){
 // The chanfron cups the brow then narrows between the eyes and breaks
 // over the bridge of the nose. A rolled border makes the edge readable.
 a.attach(1,m=>{
  const profileAt=t=>profile([
   [0,.638,1.197,.141,.26],[.18,.788,1.156,.223,.275],[.36,.897,1.099,.19,.261],
   [.539,.969,1.035,.119,.232],[.773,1.085,.918,.091,.19],[1,1.211,.841,.048,.161]
  ],t)
  const point=(u,t)=>{
   const k=u*2-1
   const v=t-.116*(t**5)*abs(k)+.067*((1-t)**4)*abs(k)
   const [,z,y,w,width]=profileAt(v)
   const x=w*k
   const dip=.273*(1-Math.sqrt(max(0,1-x*x/(width*width))))
   return [x,y-dip+.039*fall(k,.22),z+.025*(1-abs(k))]
  }
  surface(m,16,24,point,(u,t)=>{
   const k=abs(2*u-1)
   return hue('713837','cb7634',sat(.183+.571*fall(k,.212)+.213*cos(k*TAU*1.1)))
  },metal,{flip:-1})
  for(const u of [0,1]){
   band(m,steps(28,t=>point(u,t)),.012,gold)
   for(const t of [.18,.309,.543,.793]){
    const [x,y,z]=point(.088+.824*u,t)
    stud(m,x,y,z,.016,'ffdc8c')
   }
   const s=2*u-1
   lock(m,[point(.2+u*.6,.24).concat(.037,.042),[s*.157,1.171,.839,.049,.034],
    [s*.188,1.236,.731,.029,.021],[s*.165,1.309,.671,.003,.001]],gold,[0,.86,.55],metal)
  }
  for(const t of [0,.397,1])band(m,steps(17,u=>point(u,t)),.011,gold)
  const p=point(.5,.327)
  m.at(chain(T(...p),X(-.896)),()=>jewel(m,0,0,.009,.061,core,1.287))
 })
}

// The company's hounds wear their bells inside out: the dog is the clapper.
function tolling(a){
 const brass='b9803c',old='5f9b88',shell=(m,r)=>{
  m.loft([[0,r],[r*.08,r*1.02],[r*.35,r*.82],[r*.9,r*.66],[r*1.3,r*.52],[r*1.5,r*.12]],14,brass,metal,{shade:(c,j,i)=>shade(hue(c,old,.45*sat(sin(i*2.3+j*1.7)*1.3)),.86+.05*j)})
  m.loft([[r*.02,r*.94],[r*.6,r*.5],[r*.9,.004]],12,'2a1d1c',ink);m.tube([[0,r*.6,0,r*.06],[0,0,0,r*.07],[0,-r*.12,0,r*.2],[0,-r*.28,0,r*.05]],'4c4a56',metal,8);m.loop(0,r*1.6,0,r*.18,r*.06,brass,metal,10)
 }
 a.attach(17,m=>{
  const at=(t,j)=>[sin(t)*.318,.826-.38*cos(t)+.027*j,.415+.213*cos(t)+.061*j]
  for(const j of [0,1,-1])band(m,steps(33,t=>at(t*TAU,j)),j?.014:.07,j?brass:'4a3026',j?metal:leather)
  for(let j=0;j<12;j++){const [x,y,z]=at(j*TAU/12+.26,0);m.at(chain(T(x,y,z),Y(j*TAU/12+.26)),()=>m.tube([[0,0,.05,.03],[0,0,.1,.022],[0,0,.17,.002]],'8b8797',metal,6))}
  m.at(T(0,.255,.66),()=>shell(m,.13))
 })
 a.attach(1,m=>{
  // A muzzle of cast bronze, with a hole worn through by the breath.
  for(const s of sides)lock(m,[[s*.03,1.2,.79,.05,.02],[s*.085,1.11,.94,.052,.022],[s*.1,.985,1.06,.05,.02],[s*.085,.94,1.2,.035,.014]],hue(brass,old,s>0?.15:.35),[s*.8,.5,.3],metal)
  lock(m,[[0,1.24,.76,.055,.024],[0,1.13,.93,.05,.024],[0,1.0,1.08,.045,.022],[0,.955,1.21,.03,.014]],brass,[0,1,.3],metal);for(let i=0;i<3;i++)stud(m,0,1.19-.09*i,.86+.09*i,.018,'ffe2a0')
 })
 a.attach(0,m=>{
  for(let i=0;i<4;i++){const z=.3-i*.19,y=1.22-i*.03;m.at(chain(T(0,y-.02,z),X(-.12)),()=>{band(m,steps(15,t=>[.27*sin(-1.15+2.3*t),-.13+.16*cos(-1.15+2.3*t),0]),.024,'4a3026',leather);m.at(T(0,.03,0),()=>m.loft([[0,.085],[.02,.088],[.06,.07],[.12,.05],[.15,.01]],12,i%2?hue(brass,old,.4):brass,metal))})}
 })
}
function regalia(a,cfg,p){
 const key=a.kind
 const [coat,mane,pale,core]=p
 const salt=key==='tide'||key==='surf'
 const royal=key==='surf'||key==='thorn'||key==='orchard'
 const iron=key==='alpha'||key==='slag'
 if(royal||iron||salt||key==='fenwolf'||key==='spirit'||key==='flue'){
  const c=iron?'8e4626':salt?'cee4e5':key==='thorn'?'63519d':'a7602f'
  const k=cfg===wolf?.312:.413
  a.attach(17,m=>{
   const at=(t,j)=>[sin(t)*k,cfg.root+.034-(k+.062)*cos(t)+.027*j,.415+.213*cos(t)+.061*j]
   for(const j of [0,1,-1])band(m,steps(33,t=>at(t*TAU,j)),j?.012:.067,j?gold:c,j?metal:leather)
   for(let j=0;j<14;j++){
    const [x,y,z]=at(j*TAU/14,0)
    m.at(chain(T(x,y,z),Y(j*TAU/14),X(.431)),()=>jewel(m,0,0,.057,.036,j%2?cream:core))
   }
  })
 }
 if(key==='tollhound')tolling(a)
 // The hunt wears what the wood gave it: a ruff of leaves and a horn mask.
 if(key==='huntwolf'){
  const leaf=(m,x,y,z,s,i)=>lock(m,[[x*.6,y-.02,z+.04,.02],[x*.95,y+.05,z-.03,.05],[x*1.25,y+.06,z-.14,.036],[x*1.4,y+.0,z-.24,.002]],['4a7430','7da23c','c6b545'][i%3],[s*.5,1,0],hair)
  a.attach(17,m=>{for(const s of [-1,1])for(let r=0;r<3;r++)for(let i=0;i<4;i++)leaf(m,s*(.07+i*.07),1.2-i*.085-r*.012,.46-r*.12,s,i+r)})
  a.attach(0,m=>{for(let i=0;i<8;i++)leaf(m,(i%2?1:-1)*.07,1.17-i*.01,.22-i*.09,i%2?1:-1,i)})
 }
 if(salt||iron||royal)scutes(a,cfg,p)
 if(key==='alpha')mask(a,core)
 if(key==='thorn'||key==='rime'||key==='orchard'||key==='spirit'){
  a.attach(1,m=>{
   const low=key==='spirit'||key==='rime',apple=key==='orchard'
   const antler=apple?'784329':low?'98d2f3':'bd895b',tip=low?'e1fcff':'edb56e'
   for(const s of sides)m.at(chain(T(0,apple?1.062:1.161,.637),S(low?.733:1)),()=>{
    m.tube([[.089*s,-.012,.075,.09],[s*.213,.211,-.096,.074],[s*.32,.321,-.162,.062],[s*.479,.388,-.246,.039],[s*.619,.595,-.289,.025],[s*.674,.738,-.267,.002]],antler,metal,8)
    for(let i=0;i<3;i++){
     const x=.207+i*.138,y=.221+.071*i,z=-.101-.061*i
     m.tube([[s*x,y,z,.048],[s*(x+.024),y+.134,z-.034,.041],[s*(x-.033),y+.235,z-.016,.028],[s*(x-.041),y+.296,z+.027,.004]],i%2?tip:antler,metal,7)
     if(!low)jewel(m,s*x,y+.246,z-.012,.047,core,1.458)
    }
   })
   if(apple)for(let i=-1;i<=1;i++)tuft(m,[[i*.069,1.152,.716,.054],[i*.117,1.291,.758,.068],[i*.166,1.339,.824,.002]],i?'b6cb4a':'e84f18')
  })
 }
 if(salt||key==='dusk'||key==='thorn'){
  a.attach(0,m=>{
   for(let i=0;i<7;i++){
    const z=.431-i*.133,y=(cfg===boar?1.31:1.212)-i*.019,h=.17+.17*sin(i*1.36)
    m.at(chain(T(0,y,z),Y(-PI/2)),()=>{
     m.relief([[-.118,.014],[.059,h+.256],[.116,h+.089],[.136,.055],[.081,-.018]],.019,i%2?pale:coat,hair)
     if(i%2===0)m.tube([[-.116,.016,.009,.025],[.057,h+.253,.009,.006]],core,stone,6)
    })
   }
  })
  if(key==='surf')a.attach(1,m=>{
   for(let s of sides)for(let i=0;i<4;i++)lock(m,[[s*.089,1.069,.799,.059],[s*(.214+i*.061),1.141+i*.058,.658,.061],[s*(.298+i*.058),1.236+i*.092,.611,.002]],i%2?cream:'fd785e')
  })
 }
 if(key==='flue')a.attach(0,m=>{
  // A dented copper kettle with a whistle and two hooked handles.
  m.at(chain(T(0,1.372,-.189),X(-.133)),()=>{
   m.loft([[-.181,.097],[-.087,.207],[.054,.256],[.132,.21],[.153,.146]],17,'c5794b',metal)
   m.loft([[.149,.136],[.164,.176],[.183,.143],[.204,.034]],16,'df9b4a',metal)
   band(m,steps(18,t=>[.185*cos(PI*t),.133+.24*sin(PI*t),0]),.022,'633445')
   m.tube([[.121,0,.056,.091],[.258,.027,.077,.064],[.366,.197,.088,.045]],gold,metal)
   jewel(m,0,.05,.255,.079,core)
  })
 })
 if(key==='honey'||key==='tusker')a.attach(0,m=>{
  for(const s of sides)for(let i=0;i<4;i++){
   const x=s*(cfg===wolf?.324:.434)
   const y=cfg.root+.24
   lock(m,[[x*.813,y+.114,.252-.166*i,.056],[x,y,.279-.166*i,.047],[x*.951,y-.159,.277-.166*i,.009]],'edb43d',[s,0,0],metal)
  }
 })
}


export function pack(kind,young=false){
 const cfg=family(kind),p=(young?nursery:pelts)[kind],a=new Creature(kind)
 const b=cfg.tail.length,u=b+cfg.torso.length+1,holes=[]
 for(const k of [1,8])for(const i of [1,12])holes.push([b+k,b+k+3,i,3])
 for(const i of [5,9])holes.push([u,u+2,i,2])
 const skin=cfg.torso.map(([w,y,z,f,h],j)=>{
  const wt=j>=11?mix(0,17,[.201,.624,.923][j-11]):0
  return [j>10?'scruff':'flank',w,y,z,f,h,wt]
 })
 const jaw=cfg===wolf?[.827,.929,.831]:cfg===boar?[.586,.944,.527]:null
 const skull=cfg.face.map(([name,w,y,z,lo,f,wt])=>{
  const hinge=jaw&&wt===1?t=>mix(1,20,sat((f-jaw[1])*6.6)*sat((jaw[2]-lo-(y-lo)*(1-cos(t))*.5)*16)):wt
  return [name,w,y,z,lo,f,hinge]
 })
 const rows=trunk(a.c,[...cfg.tail,...skin,...skull],16,holes,([x,y,z],i,t)=>{
  const tail=i<b?((b-i)/b):0
  const muscle=fall(z-.331,.171)+fall(z+.426,.169)
  if(i>=b&&i<=b+11)x*=1+.124*muscle*fall(cos(t),.66)
  if(tail)x+=tail*(cfg===boar?.178*sin(.17-7.1*tail):cfg===ram?-.061:.165)
  return [x,y,z]
 })
 a.joint(0,0,cfg.root,0);a.joint(1,0,...cfg.head)
 for(const i of [0,1,2,3])limb(a,cfg,rows,i,p)
 for(let i=0;i<3;i++){
  const index=max(0,b-1-2*i),[,w,y,z,f,h]=cfg.tail[index]
  a.joint(14+i,a.c.v[rows[index][0]].pos[0],(y+f)*.5,z)
 }
 a.joint(17,0,...cfg.neck)
 if(jaw)a.joint(20,0,jaw[0],jaw[1])
 for(const s of sides)ear(a,cfg,rows,s)
 expression(a,cfg,p,young)
 mane(a,cfg,p,young)
 if(!young)regalia(a,cfg,p)
 const [back,mantle,bib,iris,feet]=p
 const canine=cfg===wolf,sow=cfg===boar
 a.soften()
 return a.finish((group,{pos:[x,y,z],normal:[nx,ny,nz],light})=>{
  const fur=.044*cos(41*y+12*x-13*z)+.039*sin(48*x+22*z+17*y)
  const belly=sat(-ny*1.6-.39)
  let c=hue(back,mantle,sat(ny*.592-.23))
  switch(group){
   case 'flank':{
    c=hue(c,bib,belly*.88)
    if(sow&&young)c=hue(c,bib,fall(y+.046*cos(6*z)-.944,.038)*sat(abs(nx)*3))
    const stripe=cos(z*11-y*14+abs(x)*7)
    if(canine)c=hue(c,mantle,sat(.27+.716*ny)*sat(.63+.559*stripe))
    if(sow)c=hue(c,mantle,sat(ny*1.508-.44)*sat(.88+.231*stripe))
    break
   }
   case 'leg':c=hue(back,mantle,sat(1.418-1.6*y));break
   case 'paw':case 'cuff':c=canine&&y<.192?bib:feet;break
   case 'ear':c=cfg===ram?'aa634e':sow?'c15a53':hue(mantle,bib,.414);break
   case 'rim':c=hue(back,mantle,.541);break
   case 'tuft':c=mantle;break
   case 'cheek':{
    const base=cfg===ram?feet:back
    const stripe=fall(x,.051+sat(z-.61)*.046)*sat(ny+.42)
    const mask=fall(y-1.171+.126*cos(17*x),.167)
    const cap=canine?hue(base,mantle,sat(.984*mask+sat((y-1.123)*6)-.141)):base
    c=hue(cap,bib,sat(sat(.004-1.8*ny)*.934+stripe*(canine?.267:.513)))
    break
   }
   case 'muzzle':c=hue(bib,cfg===ram?feet:back,sat(.197+.838*ny));break
   case 'snout':c=young?'ffb3af':kind==='alpha'?'bd6b47':'d77963';break
   case 'nose':c=hue(bib,cfg===ram?feet:back,sat(.197+.838*ny));break
   case 'scruff':{
    const top=hue(back,mantle,sat(ny+.161)*.842)
    c=hue(top,bib,sat(-ny*1.3+nz*.683-.11))
    break
   }
   case 'tip':c=canine?hue(bib,back,sat((z+1.273)*9)):mantle;break
   case 'tail':c=hue(back,mantle,ny*.4+.4);break
  }
  return [shade(c,light+.076+fur),group==='paw'&&!canine?leather:hair]
 },cfg===ram?2:1,cfg===ram?fleece:undefined)
}
