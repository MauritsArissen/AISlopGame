// House kit. A camera can lift the roof and the near wall without
// replacing the room, rotating the player or entering another instance.
import {roofPlan,domeProfile,roofPitch} from '../../../shared/world/roofs.mjs'
import {schoolRoof} from './bellhaven/rooftops.mjs'
import {livery,paintWindow,frontage} from './bellhaven/frontages.mjs'
import {rear} from './bellhaven/backdrops.mjs'
import {tradeFloor} from './bellhaven/inlays.mjs'
import {rug} from './rugs.mjs'
import {Mesh,dye} from '../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI} from '../render/math.mjs'
import {flag,bell,lamp,spire} from './structures.mjs'
import {slab,rose,casement,arcade,span,sides,oak,walnut,heart,honey,gilt,iron,steel,chalk,linen} from './joinery.mjs'
const {abs,min,max,cos,sin,ceil,round}=Math

// Form, plaster / stone, structural timber, local cloth, pane, roof tint.
// Related ports carry a common livery in different cuts.
const towns={
 sleet:['snow','90b9cc','2e3b52','29516a','f59e57','b1deeb'],
 firn:['snow','d4d7e5','532e30','8a3841','ffd78c','d7e8ef'],
 haven:['gable','ffedc8','764735','28487f','ffad31','f7e9ef'],
 cross:['straw','f7d484','82512b','ac451c','ffb732','e4ad55'],
 marsh:['steep','e4b390','402636','9a2330','fc952a','d28469'],
 frost:['snow','cedeeb','394961','2e5a84','ffeab0','9fc2ef'],
 kiln:['terrace','dc9a75','583038','bf4820','ffa538','df7761'],
 lantern:['harbour','fbf0d7','226077','218677','f5bc54','60b9ad'],
 tide:['straw','c7e4dc','694134','195876','ffe0a6','bda073'],
 veil:['bower','d6bcc5','623346','68477f','ed92fd','684a99'],
 crown:['fort','babac3','584451','9f333a','e6fbff','8dbada'],
 penny:['straw','f9e4ad','944725','b7332a','fcd880','eba34a'],
 rookery:['harbour','c7d8d0','384153','207687','ffc883','5788b0'],
 kettle:['snow','c8c0b9','604243','3a699d','ffc440','cfdee4'],
 moss:['bower','dcb479','643a2c','872642','adf0cc','bf5366'],
 rose:['fort','e6d2b7','503340','a51936','ffbf61','a0475d'],
 arbor:['bower','b9bb78','5c352b','236054','bfe56d','449878'],
 silk:['dome','f2d1a1','9f5134','087c7c','ffd865','278588'],
 fox:['bower','f1c384','693825','7e3425','ffa34a','cd5425'],
 lion:['dome','d89961','773242','245f8e','ffb14f','4454a3'],
 chord:['fort','e5cdab','432738','652448','ffb259','7e344c'],
 wren:['bower','b5c890','3e3236','286154','aef5ac','247267'],
 brass:['dome','f2c184','6c3630','a83824','ffb541','b25626'],
 reed:['harbour','f3cf96','855338','1f6789','ffd572','75ac9b']
}
export function localStyle(id){
 const [style,plaster,post,cloth,light,tile]=towns[id]
 return {style,plaster,post,cloth,light,tile,pitch:roofPitch[id]}
}

export function floor(room){
 const m=new Mesh()
 const {w,d,door,town,kind}=room
 const {style,post,cloth}=livery(room,localStyle(town))
 const hall=kind==='hall'
 const mason=hall||style==='dome'||style==='fort'||kind==='forge'||style==='terrace'
 const c=mason?(style==='dome'?'dbb78c':'9e8d85'):'b07248'
 const n=ceil(d/(mason?1.13:.397))
 // Splitting the stain at the grain, never a crack into the ground plane.
 for(let i=0;i<n;i++){
  const z1=(i/n-.5)*d,z2=z1+d/n
  const p=sin(i*6.912+2)
  const pieces=mason?Math.ceil(w/1.53):3
  const u=j=>j===pieces?w*.5:j===0?-w*.5:w*((j+.37*p)/pieces-.5)
  for(let j=0;j<pieces;j++){
   const a=u(j),b=u(j+1)
   const tint=dye(c,.92+.09*sin(i*8+j*4))
   m.face([a,.018,z2],[b,.018,z2],[b,.018,z1],[a,.018,z1],tint,mason?4:6,(b-a)*.44,(z2-z1)*.52)
  }
 }
 const runner=hall?2.16:min(w*.193,1.31),length=d*.364
 m.at(T(0,.018,0),()=>{
  if(!room.plot||!tradeFloor(m,room,{cloth,post}))rug(m,runner,length,cloth,post,town==='rose'?5:8)
 })
 // Low stone worn into the threshold. No step to catch the camera or feet.
 m.timber(0,-.116,d*.5-.146,door+.34,.307,.786,mason?chalk:post,mason?4:6,.22)
 return m
}

function hangingSign(m,x,h,style,cloth,use){
 const rim=style==='dome'?gilt:walnut
 m.tube([[x,h-.589,0,.057],[x,h-.273,.161,.053],[x,h-.061,.453,.039],[x,h,.921,.044]],iron,13,6)
 m.tube([[x,h,-.088,.076],[x,h,.633,.06],[x,h,1.066,.052],[x,h+.08,1.143,.031]],rim,6,6)
 for(const z of [.347,.823])m.tube([[x,h,z,.019],[x,h-.276,z,.021]],iron,13,5)
 // Enamelled guild sign, readable looking along the street.
 for(const s of sides)m.at(chain(T(x+s*.033,h-.553,.585),Y(s*PI*.5)),()=>{
  m.relief([[0,-.454],[.431,-.187],[.449,.191],[.234,.317],[-.231,.317],[-.443,.192],[-.432,-.188]],.066,rim,6)
  m.relief([[0,-.386,.025],[.367,-.151,.025],[.381,.152,.025],[.195,.272,.025],[-.183,.272,.025],[-.38,.162,.025],[-.362,-.141,.025]],.026,cloth,15)
  const symbol={
   tavern:[[-.116,-.186],[.137,-.186],[.171,.116],[.094,.13],[.046,.172],[-.014,.146],[-.071,.201],[-.177,.113]],
   foundry:[[-.122,-.167],[.139,-.159],[.049,-.067],[.052,0],[.153,.024],[.219,.129],[-.224,.134],[-.183,.015],[-.048,-.017],[-.051,-.079]],
   kitchen:[[-.166,-.012],[-.109,-.15],[.105,-.15],[.194,.01],[.225,.059],[-.225,.065]],
   tailor:[[-.141,-.196],[.129,-.141],[.081,.132],[.146,.218],[-.142,.177],[-.091,.119],[-.092,-.088]],
   woodshop:[[-.204,-.096],[.126,-.094],[.213,.014],[.124,.122],[-.209,.103]],
   lapidary:[[-.199,.035],[0,-.191],[.212,.049],[.113,.159],[-.11,.162]],
   apothecary:[[-.16,-.116],[0,-.208],[.153,-.119],[.051,.059],[.079,.176],[-.061,.188],[-.046,.056]],
   library:[[-.183,-.18],[.011,-.115],[.183,-.177],[.197,.146],[.011,.204],[-.196,.139]]
  }[use]
  if(symbol)m.relief(symbol.map(([x,y])=>[x,y,.055]),.025,honey,12)
  else rose(m,0,0,.036,.232,honey,cloth)
  if(use==='tavern')m.loop(.141,-.011,.049,.093,.027,honey,12,8)
 })
}

export function wall(room,front,back=false){
 const {w,d,town,kind,use,ceiling:h,door}=room
 const {style,plaster,post,cloth,light}=livery(room,localStyle(town))
 const hall=kind==='hall',arbor=style==='bower',fort=style==='fort',dome=style==='dome'
 const stone=fort||dome||style==='terrace',material=stone?4:5
 const depth=hall?.58:.34,r=front?door/2:0
 const lintel=hall?3.72:2.41,rise=hall?2.689:.864,point=dome?.71:fort?.481:0
 const m=new Mesh()
 span(m,w,h,r,lintel,rise,depth,plaster,material,point)
 const first=r+.1,last=w*.5,thickness=hall?.49:.221
 for(const s of sides){
  const u=s*(last+first)*.5
  const width=last-first
  for(const [y,b,j,color] of [[.217,.537,.083,'aaa19a'],[.519,.144,.115,stone?chalk:post],[h-.145,.29,.087,stone?chalk:post]]){
   m.timber(u,y,-depth/2,width+.041,b,depth+j*2,color,stone||y<.4?4:6)
  }
  if(arbor){
   const p=s*(last-.167)
   m.tube([[p,-.162,0,.321],[p-s*.16,.773,.124,.227],[p-s*.08,h*.61,.138,.187],[p,h-.51,.196,.231],[p+s*.156,h+.071,.326,.208]],post,6,8)
   m.tube([[p-s*.029,h*.559,.154,.181],[p-s*.202,h-.81,.207,.138],[p-s*.583,h-.487,.25,.127],[p-s*1.155,h-.189,.211,.061]],oak,6,7)
  }else if(stone){
   const u=s*(last-.247)
   m.loft([[-.1,.327,.137,u],[.447,.323,.199,u],[1.091,.207,.139,u],[h-.633,.207,.147,u],[h-.449,.334,.217,u],[h,.396,.242,u]],8,dye(plaster,.864),4,{power:.29,smooth:false,v:h*.506})
   for(const y of [.373,h-.41])m.timber(u,y,.1,.713,.129,.277,dome?gilt:chalk,dome?12:4)
  }else{
   const u=s*(last-.163)
   m.timber(u,h/2,.016,.249,h+.115,.228,post)
   m.beam([u,h-1.42,.016],[u-s*.837,h-.162,.105],.162,.166,post)
   m.beam([u,.559,.034],[u-s*.763,1.011,.046],.136,.174,post)
  }
  m.timber(s*(last-.226),h/2,-depth,.211,h,.181,stone?'bda58e':post,stone?4:6)
 }
 if(front){
  arcade(m,r,lintel,rise,.111,depth+.19,thickness,stone?chalk:post,stone?4:6,13,point)
  for(const s of sides){
   const u=s*(r+thickness*.5)
   m.timber(u,lintel*.5,-depth*.5,thickness,lintel,depth+.241,stone?chalk:post,stone?4:6,.23)
   for(const y of [.219,lintel-.021])m.timber(u,y,-depth*.5,thickness+.103,.176,depth+.323,stone?chalk:oak,stone?4:6)
   // Hinges and folded leaves sit entirely behind the public jamb.
   m.timber(u,lintel*.514,-depth-.148,.136,lintel*.97,.17,walnut,6)
   for(const y of [.516,lintel-.483])m.timber(u,y,-depth-.182,.161,.132,.188,iron,13)
   if(hall||kind==='inn')lamp(m,u,lintel-.34,.356,hall?1.29:.81)
  }
  if(room.plot)frontage(m,room,{style,plaster,post,cloth,light})
  else if(use!=='home'&&!hall)hangingSign(m,r+.38,h-.351,style,cloth,use)
  if(hall){
   rose(m,0,h-.406,.196,.501,honey,cloth,town==='rose'?5:8)
   for(const s of sides)flag(m,s*(r+1.236),h-.683,.217,1.591,h*.651,cloth)
  }
 }
 if(back&&room.plot&&rear(m,room,depth,{style,post,cloth,light}))return m
 const extra=hall&&front?1.89:0
 const open=front?w/2-r-extra:w
 const n=front?max(1,round(open/3.677)):max(1,round(w/3.616))
 const xs=front?sides.flatMap(s=>Array.from({length:n},(_,i)=>s*(r+extra+open*(i+.5)/n))):
  Array.from({length:n},(_,i)=>w*((i+.5)/n-.5))
 const ow=min(hall?.931:.575,(open/n-.851)*.39)
 for(const x of xs){
  if(ow<.278)continue
  const low=hall?2.153:1.168,b=hall?2.551:1.033+(room.plot?max(0,h-4.1)*.719:0)
  casement(m,x,low,.022,ow,b,style,light)
  if(room.plot)paintWindow(m,x,low,ow,b,room,{style,plaster,post,cloth,light},front)
  m.at(chain(T(x,low,-depth-.01),Y(PI)),()=>casement(m,0,0,0,ow,b,style,light,true))
 }
 return m
}


// Hammered ribs run over eight courses of turquoise or lapis tile. The
// lantern at the crown doubles as an astronomical instrument in Sunsilk.
export function dome(m,r,h,tile,large=false){
 const profile=domeProfile
 m.loft(profile.map(([y,w])=>[y*h,w*r]),20,tile,9,{u:r*2.9,v:h*.61,shade:(c,j)=>dye(c,j<2?.65:1+j*.031)})
 for(let j=0;j<10;j++)m.at(Y(j*TAU/10),()=>{
  m.tube(profile.map(([y,w])=>[0,h*y,r*w+.028,.056*r**.356*(1-.519*y)]),gilt,12,6)
  if(large){
   m.at(chain(T(0,.176*h,r*1.022),X(-.32)),()=>rose(m,0,0,0,r*.071,honey,tile,6))
  }
 })
 for(const [a,b] of [[.014,1],[.091,1.017],[.877,.145]])m.loft([[a*h,b*r],[a*h+.064,b*r+.057],[a*h+.115,b*r+.04]],20,gilt,12)
 m.loft([[h-.47,.128],[h,.157],[h+.346,.062],[h+.596,.191],[h+.726,.151],[h+1,.022]],10,gilt,12)
 if(large){
  for(const s of sides)m.at(chain(T(0,h+1.314,0),Y(.44*s),Z(-.377*s)),()=>m.loop(0,0,0,.833,.061,gilt,12,21,.681))
  rose(m,0,h+1.314,0,.409,'ffc04d','f8edd3',8)
 }
}
function terrace(m,room,y,w,d,p){
 const {tile,post,cloth,style,plaster}=p,hall=room.kind==='hall',desert=style==='dome'
 const h=hall?1.193:.695,over=desert?.493:.327
 for(const [r,a,y0,c] of [[-.096,.12,0,post],[.164,.211,.098,plaster],[over,.145,.284,honey]]){
  m.timber(0,y+y0,0,w+r*2,a,d+r*2,c,c===honey?12:4)
 }
 for(let side=0;side<4;side++)m.at(Y(side*PI/2),()=>{
  const length=side%2?d:w,z=(side%2?w:d)*.5
  const n=round(length/1.398),a=length/n
  m.timber(0,y+.444,z,length,.402,.316,plaster,4)
  for(let i=0;i<n;i++){
   const u=-length*.5+(i+.463)*a,ww=a*.423
   const c=i%2?plaster:dye(plaster,.924)
   m.at(T(u,y+.568,z),()=>{
    const cap=desert?[[0,ww,.174],[.263*h,ww,.177],[.322*h,ww*.683,.138],[.52*h,ww*.68,.141],[.813*h,ww*.074,.085]]:
     [[0,ww,.216],[.57*h,ww*.877,.183],[.696*h,ww*.988,.214],[.799*h,ww*.958,.22]]
    m.loft(cap,8,c,4,{power:.29,smooth:false})
    if(desert&&i%2===0)m.relief([[-.144,.16,.199],[0,.041,.199],[.144,.171,.199],[0,.335,.199]],.053,tile,15)
   })
  }
  if(hall)for(const s of sides)flag(m,s*length*.364,y+.32,z+.481,1.359,3.8,cloth)
 })
 if(desert){
  const r=min(w,d)*(hall?.414:.391)
  m.at(T(0,y+.289,0),()=>dome(m,r,r*(hall?1.52:1.168),tile,hall))
  if(hall)for(const a of sides)for(const b of sides)m.at(T(a*(w*.5-.767),y,b*(d*.5-.767)),()=>{
   m.loft([[.07,.862],[1.034,.674],[4.317,.49],[4.644,.829],[4.994,.786]],10,plaster,4,{u:2,v:2})
   for(const z of [.567,3.735,4.963])m.loft([[z,.747],[z+.062,.843],[z+.139,.833]],10,gilt,12)
   m.at(T(0,5.02,0),()=>dome(m,1.09,2.073,tile))
  })
 }else{
  m.at(T(-w*.283,y,-.086*d),()=>{
   const r=.914
   m.loft([[0,r],[.64,.687],[1.843,.529],[2.074,.678],[2.212,.757],[2.296,.545],[2.222,.419]],10,post,4,{u:2,v:2})
   m.loft([[2.236,.391],[2.301,.461]],10,'fb8425',-2)
   for(const h of [.838,1.687])m.loft([[h,.647],[h+.163,.704]],10,iron,13)
  })
 }
}

function bower(m,w,d,y,p){
 const {plaster,post,tile,light}=p
 const r=w*.613,l=d*.635,h=min(8,r*p.pitch)
 // A drape of giant leaves, each curved over its own radial spine.
 m.loft([[y-.174,r*.89,l*.869],[y+.242,r,l],[y+.483*h,r*.592,l*.552],[y+h,r*.14,l*.122,.661]],18,dye(tile,.847),15,{power:.633,u:6,v:3})
 for(let tier=0;tier<2;tier++){
  const n=tier?10:14
  for(let j=0;j<n;j++){
   const a=TAU*(j+.37*tier)/n
   function point(t,u){
    const lobe=sin(PI*t)**.681,offset=u*(.11+.42*lobe)*TAU/n
    const radius=(.183+(tier?.659:.889)*(t**1.26))*(1-u*u*.039)
    return [sin(a+offset)*radius*r+(1-t)*.791,
      y+.133+h*(1-t*(tier?.683:1)+.09*(1-u*u)*lobe)-.479*cos(7*a)*t*t,
      cos(a+offset)*radius*l]
   }
   for(let i=0;i<6;i++)for(let k=-2;k<2;k++){
    const u=k*.5,v=(k+1)*.5,t=i/6,b=(i+1)/6
    m.face(point(b,u),point(b,v),point(t,v),point(t,u),dye(tile,.87+.087*cos(j*5)+tier*.218-k*.054),15,.32,.52)
   }
   m.tube(Array.from({length:7},(_,i)=>[...point(i/6,0),.071*(1-i*.136)]),dye(tile,1.57),15,4)
   if(!tier&&j%3===0){
    const [x,b,z]=point(.957,0)
    m.tube([[x,b+.119,z,.061],[x,b-.376,z,.026]],post,6,6)
    lamp(m,x,b-.63,z,.671)
   }
  }
 }
 m.tube([[.652,y+h-.638,0,.452],[.746,y+h+.318,0,.296],[.69,y+h+.794,.074,.178],[.238,y+h+1.067,.21,.103],[-.124,y+h+.915,.274,.021]],post,6,8)
 m.at(T(0,y-.354,d*.452),()=>{
  m.loft([[-.019,1.294,.746],[.739,1.208,.717],[1.316,.896,.69],[1.826,.122,.336]],10,plaster,6,{power:.691})
  casement(m,0,.38,.726,.463,.531,'bower',light)
  for(const s of sides)m.tube([[s*1.409,.11,.803,.096],[s*1.139,.981,.92,.123],[s*.749,1.629,.826,.136],[0,2.212,.674,.056]],oak,6,6)
 })
}

function roof(m,room,y,w,d,p){
 const {style,post,tile,plaster,cloth,light}=p
 const hall=room.kind==='hall',snow=style==='snow',fort=style==='fort'
 const straw=style==='straw',sail=style==='harbour'
 const {a,b,rise,curve}=roofPlan(room)
 const mat=straw?15:fort?9:room.roof
 const c=snow?'eff4ff':straw?'a46839':post
 for(const s of sides){
  for(let i=0;i<9;i++){
   const t=i/9,k=(i+1)/9
   for(let j=-4;j<4;j++){
    const v=j/4,u=(j+1)/4
    const verts=[curve(s,k,v),curve(s,k,u),curve(s,t,u),curve(s,t,v)]
    const ids=verts.map(([x,h,z])=>m.vertex([x,h,z],[s*.687,.72,-z*.036],[(z+b)*.405,abs(x)*.536],tile,mat))
    m.tri(ids[0],ids[1],ids[2]);m.tri(ids[2],ids[3],ids[0])
   }
  }
  for(const k of sides){
   const ps=Array.from({length:10},(_,i)=>[...curve(s,i/9,k),.194])
   m.tube(ps,post,6,7)
   m.tube(ps.map(([x,y,z])=>[x,y+.018,z+k*.151,.057]),fort?gilt:honey,fort?12:6,6)
  }
  m.tube(Array.from({length:9},(_,i)=>[...curve(s,1,(i-4)/4),.183]),post,6,7)
  for(let k=0;k<=(snow?2:0);k++)m.tube(Array.from({length:13},(_,i)=>{
   const [x,y,z]=curve(s,1-k*.061,(i-6)/6)
   return [x,y+.118,z,snow?.227+.085*cos(i*4.426):.128]
  }),c,snow?5:6,7)
  if(straw)for(let j=-16;j<=16;j++){
   const [x,y,z]=curve(s,1,j/16)
   m.tube([[x-s*.316,y+.333,z,.177],[x,y+.061,z,.231],[x+s*.131,y-.136-.11*cos(j*4),z,.161]],dye(tile,.93+.113*cos(j*3.13)),15,5)
  }
  // Loft the gable up to the exact tile contour instead of intersecting
  // a triangular face with a sagging ridge.
  m.at(chain(T(0,0,s*d/2),Y(s>0?0:PI)),()=>{
   const peak=t=>curve(1,t*w*.5/a,d*.5/b)[1]
   for(const k of sides)for(let i=0;i<8;i++){
    const p=i/8,q=(i+1)/8
    m.face([k*w*.5*p,y-.12,0],[k*w*.5*q,y-.12,0],[k*w*.5*q,peak(q),0],[k*w*.5*p,peak(p),0],plaster,fort?4:5,w*.027,rise*.219,[0,0,1])
   }
   m.timber(0,y+.078,.039,w+.074,.271,.214,post)
   for(const k of sides){
    const x=k*w*.218
    m.timber(x,(peak(.436)+y)*.5,.034,.202,peak(.436)-y,.144,post)
    m.beam([k*w*.414,y+.045,.069],[x,peak(.436)-.12,.063],.184,.175,post)
   }
   if(sail){
    m.loop(0,y+rise*.372,.164,rise*.207,.151,gilt,12,16)
    rose(m,0,y+rise*.372,.177,rise*.19,cloth,gilt,8)
   }else{
    if(room.plot!=='cup')casement(m,0,y+.383,.079,min(.578,w*.069),min(.889,rise*.233),style,light)
    if(fort&&s>0)for(const k of sides)flag(m,k*w*.354,y+.069,.193,1.03,hall?4.219:1.409,cloth)
   }
  })
 }
 m.tube(Array.from({length:13},(_,i)=>[...curve(1,0,(i-6)/6),.228]),fort?gilt:c,fort?12:6,10)
 if(fort)for(const k of sides)m.at(T(0,y+rise,k*b),()=>{
  m.loft([[-.103,.144],[.197,.157],[.378,.083],[.586,.194],[.829,.054],[1.124,.011]],8,gilt,12)
 })
 if(sail)for(const s of sides)for(const j of sides){
  const [x,h,z]=curve(s,1,j)
  m.tube([[x,h,z,.221],[x+s*.219,h+.193,z+j*.229,.163],[x+s*.302,h+.519,z+j*.391,.118],[x+s*.228,h+.761,z+j*.374,.027]],honey,6,8)
 }
 if(hall){
  m.at(T(0,y+rise-2.484,-d*.145),()=>{
   m.loft([[0,3.013],[4.253,2.888],[4.913,3.176]],12,plaster,4,{u:5,v:2})
   for(let j=0;j<6;j++)m.at(Y(j*PI/3),()=>{
    casement(m,0,2.389,2.956,.364,1.212,'fort',light)
   })
   spire(m,4.866,3.724,7.823,9)
   flag(m,.857,13.045,0,1.889,2.016,cloth)
  })
 }else if(room.kind==='inn'||room.kind==='forge'||room.use==='kitchen'){
  m.at(T(-w*.196,y,-d*.26),()=>{
   const h=rise*.863+1.006
   m.loft([[-.22,.677,.54],[h-.807,.541,.494],[h-.58,.561,.519],[h-.453,.416,.39],[h-.152,.419,.406],[h-.096,.607,.541],[h,.582,.555]],8,'ad7563',4,{u:1.48,v:2.318,power:.239})
   m.loft([[h,.365,.327],[h+.057,.353,.317]],8,iron,13,{power:.19})
  })
 }
}

export function upper(room){
 const m=new Mesh(),p=livery(room,localStyle(room.town))
 const {style,post,plaster,light}=p
 const inn=room.kind==='inn'
 const depth=inn?2.54:0
 const w=room.w+(inn?.46:0),d=room.d+(inn?.46:0)
 const base=room.ceiling,y=base+depth
 m.timber(0,base+.048,0,w+.037,.139,d+.023,post)

 if(inn){
  m.timber(0,base+depth/2,0,w,depth,d,plaster,style==='dome'||style==='fort'?4:5)
  m.timber(0,base+.046,0,w+.217,.239,d+.217,post)
  for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{
   const a=(i%2?d:w)/2,b=(i%2?w:d)/2
   for(const s of sides){
    m.timber(s*(a-.081),base+depth/2,b,.238,depth,.157,post)
    m.beam([s*(a-.173),base-.629,b-.449],[s*(a-.166),base,b+.161],.153,.219,post)
    casement(m,s*a*.564,base+.546,b+.012,.476,.832,style,light)
   }
   if(i===0){
    casement(m,0,base+.246,b+.012,.639,1.155,style,light)
    m.timber(0,base+.096,b+.477,a*.816,.147,1.058,post)
    m.tube([[-a*.399,base+.964,b+.988,.066],[a*.399,base+.964,b+.988,.066]],oak,6,6)
    for(let j=-7;j<=7;j++)m.tube([[a*.057*j,base+.158,b+.949,.06],[a*.057*j,base+.481,b+1.014,.045],[a*.057*j,base+.973,b+.992,.041]],post,6,6)
   }
  })
 }
 if(schoolRoof(m,room,p))return m
 if(style==='dome'||style==='terrace')terrace(m,room,y,w,d,p)
 else if(style==='bower')bower(m,w,d,y,p)
 else roof(m,room,y,w,d,p)
 return m
}

// Interior ceiling lining. The exterior roof may have to lift when the
// camera crosses a wall, but the underside remains visible from the room.
export function soffit(room){
 const m=new Mesh()
 const {town,w,d,ceiling:h,kind}=room
 const {style,post,plaster,cloth}=livery(room,localStyle(town))
 const hall=kind==='hall',arbor=style==='bower',fort=style==='fort',dome=style==='dome'
 const stone=fort||dome,beam=stone?dye(plaster,.81):post
 const r=hall?.61:.339,a=w/2-r,b=d/2-r
 const ceiling=dome?cloth:stone?dye(plaster,.713):dye(kind==='inn'?oak:honey,.792)
 const n=round(d/(hall?4.1:2.534))
 m.face([-a-.21,h,b+.21],[a+.21,h,b+.21],[a+.21,h,-b-.21],[-a-.21,h,-b-.21],ceiling,stone?4:6,w*.472,d*.428,[0,-1,0])
 for(let i=0;i<n;i++){
  const z=(i+.5-n/2)*2*b/n
  m.timber(0,h-.097,z,a*2+.024,.191,hall?.349:.158,beam,stone?4:6)
  for(const s of sides){
   const x=a*s
   if(stone){
    const c=hall?2.16:.98
    m.at(chain(T(x,h,z),S(s*c,c,.873)),()=>{
     m.tube([[-.001,-1,0,.083],[-.045,-.66,0,.076],[-.229,-.362,0,.079],
      [-.563,-.171,0,.071],[-1.037,-.039,0,.113]],dye(plaster,.9),4,7)
     m.relief([[0,-.719,.075],[0,-.037,.075],[-.787,-.047,.075],[-.286,-.238,.075],[-.061,-.492,.075]],.156,cloth,15)
     rose(m,-.144,-.149,.081,.132,gilt,cloth)
     m.at(Y(PI),()=>rose(m,.144,-.149,.081,.132,gilt,cloth))
    })
   }else if(arbor){
    m.tube([[x,h-.891,z,.157],[x-s*.123,h-.587,z,.119],[x-s*.578,h-.223,z,.082],[x-s*1.41,h-.04,z,.037]],oak,6,6)
    for(let j=0;j<5;j++)m.card(x-s*(.21+j*.187),h-.405+.066*j,z+.067,.617,.43,j*.246,.307,-.491*s,16,cloth,.12)
   }else{
    m.beam([x,h-.859,z],[x-s*.936,h-.053,z],.143,.136,post)
    m.beam([x,h-.699,z],[x-s*.04,h-.119,z],.185,.161,oak)
    m.tube([[x-s*.219,h-.613,z-.103,.036],[x-s*.219,h-.613,z+.111,.036]],iron,13,6)
   }
  }
  if(hall){
   const sun=room.use==='observatory',drop=sun?1.451:1.817
   const c=sun?gilt:iron
   m.light(0,h-drop-.45,z,8.68,1.44,sun?'7da6ff':'ffb960',.025)
   m.tube([[0,h-.154,z,.069],[0,h-drop,z,.041]],c,12,8)
   m.at(chain(T(0,h-drop,z),X(PI/2)),()=>{
    for(const rad of [1.01,1.214])m.loop(0,0,0,rad,.056,c,12,22)
   })
   for(let j=0;j<8;j++)m.at(chain(T(0,h-drop,z),Y(PI*.25*j)),()=>{
    m.tube([[0,.062,.032,.029],[0,-.11,.533,.048],[0,0,1.303,.035]],gilt,12,6)
    lamp(m,0,-.344,1.267,.832,false)
   })
  }else if(i===n-1||!i){
   const x=a*(i===0?-.653:.653)
   m.tube([[x,h-.106,z,.033],[x,h-.352,z,.029]],iron,13,5)
   lamp(m,x,h-.623,z,.676)
  }
 }
 for(const s of sides){
  m.timber(s*a*.68,h-.058,0,.114,.127,d-.407,stone?gilt:oak,stone?12:6)
  m.timber(s*(a-.087),h-.109,0,.184,.176,d-r*2,beam,stone?4:6)
 }
 return m
}
