// A continuous skin from the tip of the tail to the nose and the ground.
// Every species has paired dorsal and ventral contours, locations for the
// limb sockets and a different pastern, skull, jaw and shoulder profile.
import {PI,TAU,T,X,Y,Z,S,chain} from '../../render/math.mjs'
import {hue,hair,shade,lock,stone,cream,leather,ink,stud,patch,band,metal,gold,fabric} from '../people/sculpt.mjs'
import {jewel,crest} from '../people/insignia.mjs'
import {arc,steps,mix,sat,fall,socket,Creature,trunk,gaze,tuft} from './sculpt.mjs'
const {cos,sin,abs,max,min}=Math

const wolf={
 root:.788, head:[.978,.789], neck:[.947,.428],
 eye:[.198,.998,.941,.058,.921],ear:[.156,1.128,.738],
 legs:[[.162,.794,.357,.306,.269,.384],[.161,.788,-.46,.354,-.576,-.409]],
 pad:.084,
 tail:[
  ['tip',.011,.32,-1.546,.31,-1.53,16],['tip',.051,.34,-1.438,.211,-1.465,16],
  ['tail',.104,.391,-1.287,.139,-1.351,mix(15,16,.784)],['tail',.136,.498,-1.144,.171,-1.237,mix(15,16,.212)],
  ['tail',.151,.648,-1.042,.307,-1.154,15],['tail',.142,.846,-.925,.509,-1.061,mix(15,14,.725)],
  ['tail',.098,.922,-.816,.686,-.852,14],['tail',.086,.961,-.729,.748,-.721,mix(14,0,.487)]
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
 eye:[.225,.912,.911,.056,.816],ear:[.197,1.043,.697],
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
 eye:[.202,1.141,.879,.051,.837],ear:[.142,1.25,.693],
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
 copperhorn:['b45636','5f2633','ffbc54','ff9847','3b222f']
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
 [[.04,.045,-.03,.095,.07],[.083,.113,-.035,.119,.074],[.129,.185,-.049,.101,.05],[.158,.246,-.064,.071,.036],[.183,.305,-.091,.011,.009]]:
 cfg===boar?[[.052,.046,-.032,.121,.066],[.104,.121,-.061,.144,.069],[.163,.172,-.074,.12,.064],[.221,.196,-.008,.071,.037],[.256,.161,.064,.019,.011]]:
 [[.04,.043,.012,.082,.054],[.11,.074,.042,.083,.061],[.172,.076,.067,.067,.049],[.219,.047,.127,.013,.012]]
 for(const [k,[dx,dy,dz,w,h]] of shape.entries()){
  const ring=arc(10,t=>{
   const l=sin(t)*w,fold=.043*max(0,cos(t))**4*fall(k-2,1.318)
   return c.vertex([side*(x+dx)+l*cos(axis),y+dy-l*sin(axis)*side,z+dz+cos(t)*h-fold],mix(1,b,min(1,.27+k*.425)),.973+cos(t)*.066-6*fold)
  })
  c.join(prev,ring,j=>k&&k<4&&(j<2||j>=8)?'ear':k>2?'cuff':'cheek')
  prev=ring
 }
 c.face(prev,'cuff')
}


function horns(m,kind,p,young){
 const fiery=kind==='copperhorn'
 const noble=kind==='flue'
 const coat=fiery?'ae502d':noble?'c48237':young?'9e5936':'8f5a46'
 const burnt=fiery?'662336':'523239',tip=fiery?'ffad39':'f6c889'
 for(const s of sides){
  // The root sits behind the temple. The taper curls outwards around
  // the cheek before turning inward again near the jaw.
  const path=t=>{
   const angle=-.68+5.23*t
   const r=(.337-.092*t)*(young?.84:noble?1.13:1)
   return [s*(.164+.233*sin(t*2.88)+.104*t),1.142+r*cos(angle),.664-r*sin(angle),.018+.12*(1-t**1.83)]
  }
  m.tube(steps(34,path),coat,leather,15)
  for(let i=0;i<20;i++){
   const k=i/20,h=.037-.022*k,c=i===5||i===13?gold:fiery&&i%2===1?tip:shade(coat,.984+.271*k)
   m.tube([path(k),path(k+h*.358),path(k+h)].map(([x,y,z,w],j)=>[x,y,z,w*(j===1?1.135:1.027)]),c,i===5||i===13?metal:leather,12)
   if(i%3===0)m.tube([path(k+h),path(k+.048)].map(([x,y,z,w])=>[x,y,z,w*1.013]),burnt,leather,12)
  }
  m.tube([path(.887),path(.94),path(1)].map(([x,y,z,w],i)=>[x,y,z,i===2?.003:w*1.121]),tip,metal,12)
 }
}
function expression(a,cfg,p,young){
 const [x,y,z,r,axis]=cfg.eye,[coat,mantle,pale,iris,feet]=p
 const canine=cfg===wolf,sow=cfg===boar
 const kind=a.kind,giant=['alpha','thorn','surf','orchard','flue'].includes(kind)
 a.attach(1,m=>{
  for(const s of sides){
   // A cheek patch gives the painted eye an inset. Its upper lid
   // breaks into the brow just beyond the outside corner.
   m.at(chain(T(x*s,y,z),Y(axis*s),X(-.277),S(s,1,1)),()=>{
    const radius=r*(young?1.243:1)
    const shadow=shade(feet,.73)
    const eyeColor=young?'ffcd8e':iris
    const base=22
    patch(m,steps(base,t=>{
     const angle=t*TAU
     const u=sin(angle),v=cos(angle)
     return [radius*u*1.331,radius*(.141*u+v*(young?1.031:.872)),-.009]
    }),shadow,hair,.008)
    gaze(m,radius,eyeColor,young||cfg===ram)
    const lift=young?.097:.076
    lock(m,[[-.067,.023,-.01,.003],[.006,lift-.031,.018,.033],[.078,lift,-.011,.029],[.127,lift-.026,-.058,.001]],
     young?pale:canine?mantle:cfg===ram?pale:shade(coat,.681),[0,0,1],hair)
    if(canine)tuft(m,[[-.068,-.022,-.009,.002],[.01,-.052,.01,.011],[.096,-.046,-.036,.003]],pale)
   })
   if(canine){
    const tones=[mantle,coat,pale]
    for(let i=0;i<3;i++){
     const v=i*.084
     tuft(m,[[s*.184,1.045-v,.899,.018],[s*(.253-i*.01),1.017-v,.776,.064],
      [s*(.316-i*.018),1.035-v*1.28,.678,.047],[s*(.351-i*.027),1.098-v*1.62,.548,.003]],tones[i],[s*.86,.062,.61])
    }
    const lip=[[s*.124,.759,1.005,.071],[s*.116,.768,1.056],[s*.099,.77,1.154],[s*.092,.796,1.215],[s*.065,.802,1.258],[0,.802,1.272]]
    band(m,lip,.011,'251522',ink)
    if(!young){
     const x=.097
     m.tube([[s*x,.789,1.168,.021],[s*(x+.004),.746,1.171,.018],[s*(x-.008),.703,1.133,.002]],cream,leather)
     band(m,[[s*.116,.832,1.167],[s*.108,.815,1.209],[s*.103,.822,1.234]],.006,pale,fabric)
    }
    m.at(chain(T(s*.054,.883,1.277),Y(s*.643),Z(-s*.291)),()=>{
     m.loft([[-.019,.008,.004],[0,.019,.016],[.012,.011,.009]],8,'1a1220',ink)
    })
   }else if(sow){
    const x=s*.112
    m.at(chain(T(x,.622,1.378),Y(.129*s),Z(-s*.21)),()=>{
     m.loft([[-.061,.012,.008],[-.039,.044,.016],[.021,.049,.013],[.057,.029,.009],[.066,.007,.004]],10,'482332',ink)
     band(m,[[-.048,.021,-.003],[0,.082,-.008],[.052,.03,-.007]],.008,'ffba91',fabric)
    })
    band(m,[[s*.184,.542,.979,.14],[s*.154,.517,1.066],[s*.136,.543,1.152],[s*.101,.522,1.233],[s*.118,.507,1.289]],.012,'3b1b2b',ink)
    if(!young){
     const color=kind==='slag'?'ca663a':kind==='orchard'?'f6ba62':cream
     const bend=giant?.078:0
     const path=[[s*.154,.543,1.069,.071],[s*.236,.553,1.143,.085],[s*.305,.661,1.161,.072],
      [s*(.327+bend),.798,1.123,.059],[s*(.306+bend),.919+bend,1.046,.043],[s*(.254+bend),.972+bend,1.001,.005]]
     lock(m,path.map(([x,y,z,r])=>[x,y,z,r,r*.936]),color,[s,0,.62],leather)
     if(giant)m.tube([[s*.287,.602,1.146,.089],[s*.312,.683,1.157,.081]],gold,metal,12)
    }
   }else{
    band(m,[[s*.111,.899,1.069],[s*.107,.864,1.118],[s*.061,.857,1.141],[0,.841,1.138]],.009,'221823',ink)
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
  }else if(canine){
   // Triangular blaze at the brow between the two painted eye masks.
   patch(m,[[-.059,1.143,.923],[0,1.221,.869],[.058,1.142,.928],[0,1.054,.994]],young?pale:shade(pale,.921),hair,.009)
  }
 })
}
function mane(a,cfg,p,young){
 const [base,dark,bib]=p
 const canine=cfg===wolf,sow=cfg===boar
 const wild=a.kind==='thorn'||a.kind==='dire'||a.kind==='alpha'||a.kind==='slag'
 if(cfg===ram){
  // Swept scallops of wool wrap the shoulder and run down the flank.
  a.attach(0,m=>{
   for(let j=0;j<10;j++)for(const s of sides){
    const z=.382-.108*j
    const high=1.274+.127*fall(z-.334,.176)
    const width=.276+.044*cos(z*12)
    for(let i=0;i<3;i++){
     const q=i*.419,r=width*(.462+.297*i)
     const top=high-.116*i-.031*sin(j*4.7)
     const c=j%3===0?base:shade(bib,.83+.17*cos(j*2.2+i*.451))
     lock(m,[[s*r*.612,top-.074,z,.076,.044],[s*r,top+.036,z+.041,.1,.049],
      [s*(r+.071),top-.052,z+.011,.115,.096],[s*(r+.061),top-.18,z-.05,.082,.062],
      [s*(r+.056),top-.324-.059*cos(j*2),z-.11,.004,.002]],c,[s,.49,0],hair)
    }
   }
  })
 }else{
  a.attach(0,m=>{
   for(let j=0;j<(sow?9:5);j++){
    const z=.498-j*.113
    const y=(sow?1.181:1.041)+.127*fall(z-.324,.198)-.095*fall(z+.49,.214)
    const h=(.137+.037*sin(j*1.123))*(young?.35:wild?1.66:1)
    for(let s=-1;s<=1;s++){
     const x=s*(sow?.114:.096)
     lock(m,[[x*.663,y-.076,z+.06,.063],[x,y+.034,z-.028,.089],
      [x*1.33,y+h*.732,z-.112,.063],[x*1.424,y+h,z-.211,.003]],s?shade(dark,1.2):dark,[s*.622,.88,.18],hair)
    }
   }
  })
  for(const s of sides)a.attach(17,m=>{
   for(let i=0;i<5;i++){
    const dz=i*.063
    const x=s*(canine?.26:.343)
    const y=1.119-.099*i
    const z=.473+dz
    tuft(m,[[x*.721,y+.078,z,.073],[x,y,z-.063,.115],[x*1.184,y-.073,z-.165,.081],
     [x*1.244,y-(i<2?.114:.244),z-.273,.004]],i<2?dark:i<4?base:bib,[s,.129,.361])
   }
  })
 }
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
 if(salt||iron||royal)for(const s of sides)a.attach(0,m=>{
  const plates=cfg===boar?4:2
  for(let i=0;i<plates;i++){
   const k=i/(plates-1)
   const z=.331-.231*i,c=salt?i%2?'397880':'5fabad':iron?i%2?'664151':'4b3142':i%2?'99551a':'8c422b'
   m.at(chain(T(s*(cfg===boar?.389:.316),cfg.root+.219-.12*k,z),Y(s*1.528),Z(-s*.013),X(-.291)),()=>{
    const shape=[[-.169,.106],[0,.3],[.177,.154],[.141,-.103],[.071,-.178],[0,-.238],[-.11,-.149]]
    for(const [k,d,h] of [[1,.074,iron?'b8652e':salt?cream:gold],[.82,.094,c]])m.relief(shape.map(([x,y])=>[x*k,y*k,d]),.037,h,metal)
    if(i===0&&royal)crest(m,{c:3,palette:[coat,mane,gold,core]},0,.033,.116,.147)
    else jewel(m,.008,-.018,.116,.041,core,1.43)
   })
  }
 })
 if(key==='alpha')a.attach(1,m=>{
  const points=[[-.211,1.084,.859],[0,1.221,.688],[.211,1.084,.859],[.084,.924,1.014],[0,.829,1.189],[-.083,.917,1.043]]
  patch(m,points,'a15028',metal,.041)
  band(m,[...points,points[0]],.018,gold)
  m.at(chain(T(0,1.043,.954),X(-.823)),()=>jewel(m,0,0,.018,.088,core,1.326))
 })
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
    if(canine)c=hue(c,mantle,sat(.27+.616*ny)*sat(.61+.572*cos(z*11-y*14+x*7)))
    break
   }
   case 'leg':c=hue(back,mantle,sat(1.418-1.6*y));break
   case 'paw':case 'cuff':c=canine&&y<.192?bib:feet;break
   case 'ear':c=cfg===ram?'a45749':sow?'e88082':'db8873';break
   case 'cheek':{
    const base=cfg===ram?feet:back
    const stripe=fall(x,.051+sat(z-.61)*.046)*sat(ny+.42)
    c=hue(base,bib,sat(.004-1.8*ny)*.934+stripe*.781)
    break
   }
   case 'muzzle':c=hue(bib,cfg===ram?feet:back,sat(.197+.838*ny));break
   case 'snout':c=young?'ffb3af':kind==='alpha'?'bd6b47':'d77963';break
   case 'nose':c='241824';break
   case 'scruff':c=hue(back,bib,sat(-ny*1.3+nz*.683-.11));break
   case 'tip':c=canine?bib:mantle;break
   case 'tail':c=hue(back,mantle,ny*.4+.4);break
  }
  return [shade(c,light+.076+fur),group==='paw'&&!canine?leather:hair]
 })
}
