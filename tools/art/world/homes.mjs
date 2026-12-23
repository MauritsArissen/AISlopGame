// House kit. A camera can lift the roof and the near wall without
// replacing the room, rotating the player or entering another instance.
import {roofPlan,domeProfile,roofPitch} from '../../../shared/world/roofs.mjs'
import {schoolRoof} from './bellhaven/rooftops.mjs'
import {livery,paintWindow,frontage,planterBox} from './bellhaven/frontages.mjs'
import {rear,owned} from './bellhaven/backdrops.mjs'
import {tradeFloor} from './bellhaven/inlays.mjs'
import {rug} from './rugs.mjs'
import {Mesh,dye} from '../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI,rgb} from '../render/math.mjs'
import {hewn,brace,stone,masonry,quoins,drum,shingles,thatch,snow,panel,chimney,verge,rafters,chance,mix,crown} from './masonry.mjs'
import {flag,bell,lamp,spire} from './structures.mjs'
import {slab,rose,casement,arcade,span,sides,oak,walnut,heart,honey,gilt,iron,steel,chalk,linen,ashlar} from './joinery.mjs'
const {abs,min,max,cos,sin,ceil,round,hypot}=Math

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

// Field stone picks up the colour of the plaster above it.
export const fieldstone=(plaster,grey=.6)=>rgb(plaster).map((v,i)=>mix(v*.86,[.66,.63,.62][i],grey))

// Straw greys in the rain. Take the glare out of a fresh dye.
const straws=tile=>rgb(tile).map((v,i)=>mix(v*.62,[.5,.4,.25][i],.45))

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

// Courses of field stone below, a frame of crooked timber or dressed stone
// above. Everything outside stands within a hand's breadth of the wall.
function dress(m,room,p,{front,first,last,h,windows,ow,low,tall}){
 const {style,plaster,post}=p,seed=room.w*3+room.d+(front?7:0)+room.id*0
 const mason=style==='fort'||style==='dome'||style==='terrace',arbor=style==='bower'
 const rock=mason?dye(plaster,.86):fieldstone(plaster),base=mason?1.02:.83
 const ranges=front?[[-last,-first],[first,last]]:[[-last,last]]
 for(const [i,[x0,x1]] of ranges.entries()){
  masonry(m,x0-(x0===-last?.13:0),x1+(x1===last?.13:0),-.34,base,0,.17,rock,{high:mason?.44:.37,wide:mason?.86:.64,seed:seed+i*11})
  if(mason)masonry(m,x0-(x0===-last?.2:0),x1+(x1===last?.2:0),base,base+.2,0,.25,dye(rock,1.16),{high:.2,wide:1.24,seed:seed+4+i,back:false})
  else hewn(m,[[x0-(x0===-last?.12:0),base+.09,.07],[x1+(x1===last?.12:0),base+.09,.07]],.24,.34,post,{seed:i})
 }
 if(mason){
  for(const s of sides)quoins(m,s*last,base+.22,h-.52,0,s,.15,dye(rock,1.1),{seed:seed+s})
  // Single blocks left proud where the face has weathered back.
  for(const [i,[x0,x1]] of ranges.entries())for(let k=0;k<(x1-x0)*1.7;k++){
   const x=mix(x0+.9,x1-1.3,chance(k,seed,i)),y=mix(base+.4,h-1.15,chance(k,seed,i+4)),w=.44+.42*chance(k,seed,8)
   if(windows.some(u=>x+w>u-ow-.62&&x<u+ow+.62&&y>low-.65))continue
   stone(m,x,x+w,y,y+.34,0,.075,dye(plaster,.97),k)
  }
  for(let i=0,n=round(last*2/.92);i<n;i++){
   const x=(i+.5-n/2)*last*2/n
   hewn(m,[[x,h-.63,.03],[x,h-.33,.2]],.3,.24,dye(rock,1.05),{tex:4})
  }
  masonry(m,-last-.18,last+.18,h-.34,h+.02,0,.27,dye(rock,1.14),{high:.36,wide:1.13,seed:seed+9})
  return
 }
 // Broken plaster shows the rubble core behind it.
 for(let k=0;k<(front?2:3);k++){
  const [x0,x1]=ranges[k%ranges.length],x=mix(x0+.6,x1-1.5,chance(k,seed,1)),y=k%2?h-1.36:base+.32
  if(windows.some(u=>x+1.05>u-ow-.34&&x<u+ow+.34&&(k%2?y<low+tall+.7:y+.7>low-.36)))continue
  masonry(m,x,x+.98,y,y+.67,-.012,.055,dye(rock,1.06),{high:.23,wide:.34,seed:k+seed,back:false,keep:.72})
 }
 if(arbor)return
 const y0=base+.16,y1=h-.3
 for(const s of sides)hewn(m,[[s*(last-.13),-.2,.05],[s*(last-.13),h+.1,.05]],.4,.36,post,{seed:s})
 hewn(m,[[-last-.1,h-.16,.07],[last+.1,h-.16,.07]],.33,.35,post)
 // Studs stand between the windows and carry a pair of bowed braces.
 for(const [x0,x1] of ranges){
  const lights=windows.filter(u=>u>x0&&u<x1).sort((a,b)=>a-b)
  const studs=[]
  for(let i=1;i<lights.length;i++)studs.push((lights[i]+lights[i-1])/2)
  for(const u of studs)hewn(m,[[u,y0,.02],[u,y1,.02]],.25,.25,post,{seed:u})
  for(const s of sides){
   const end=s<0?x0:x1,near=lights.length?(s<0?lights[0]:lights.at(-1))-0:(x0+x1)/2
   if(abs(end)<last-.01)continue
   const room_=abs(end-near)-ow-.42
   if(room_<.34)continue
   const u=end-s*.36
   brace(m,[u,y1-min(1.3,room_*1.5),.03],[u-s*min(1.02,room_),y1,.05],.2,.21,post,s*.13)
   brace(m,[u,y0+min(1.02,room_*1.2),.03],[u-s*min(.86,room_*.9),y0,.05],.19,.2,post,-s*.12)
  }
  if(!lights.length&&x1-x0>1.7){
   const c=(x0+x1)/2
   brace(m,[x0+.3,y0,.02],[c,y1,.03],.2,.2,post,.07);brace(m,[x1-.3,y0,.02],[c,y1,.03],.2,.2,post,-.07)
  }
 }
}

export function wall(room,front,back=false){
 const {w,d,town,kind,use,ceiling:h,door}=room
 const p=livery(room,localStyle(town))
 const {style,plaster,post,cloth,light}=p
 const hall=kind==='hall',arbor=style==='bower',fort=style==='fort',dome=style==='dome'
 const stony=fort||dome||style==='terrace',material=stony?4:5
 const depth=hall?.58:.34,r=front?door/2:0
 const lintel=hall?3.72:2.41,rise=hall?2.689:.864,point=dome?.71:fort?.481:0
 const m=new Mesh()
 span(m,w,h,r,lintel,rise,depth,plaster,material,point)
 const first=r+.1,last=w*.5,thickness=hall?.56:.3
 // Windows keep one rhythm for the frame, the glass and the shutters.
 const extra=hall&&front?1.89:0
 const open=front?w/2-r-extra:w
 const n=front?max(1,round(open/3.677)):max(1,round(w/3.616))
 const xs=front?sides.flatMap(s=>Array.from({length:n},(_,i)=>s*(r+extra+open*(i+.5)/n))):
  Array.from({length:n},(_,i)=>w*((i+.5)/n-.5))
 const ow=min(hall?.931:.575,(open/n-.851)*.39)
 const low=hall?2.153:1.168,tall=hall?2.551:1.033+(room.plot?max(0,h-4.1)*.719:0)
 const blind=back&&room.plot&&owned(room)
 dress(m,room,p,{front,first:r+thickness,last,h,windows:blind||ow<.278?[]:xs,ow,low,tall})
 // The room side keeps its boards and corner posts.
 m.timber(0,.217,-depth-.04,front?0:w,front?0:.537,.083,'aaa19a',4)
 for(const s of sides){
  const u=s*(last+first)*.5,width=last-first
  if(front)m.timber(u,.217,-depth-.04,width,.537,.083,'aaa19a',4)
  for(const [y,b,j] of [[.519,.144,.115],[h-.145,.29,.087]])m.timber(u,y,-depth+.02-j/2,width+.041,b,j+.08,stony?chalk:post,stony?4:6)
  if(arbor){
   const q=s*(last-.167)
   m.tube([[q+s*.31,-.36,.26,.2],[q+s*.02,-.02,.12,.38],[q-s*.18,.773,.124,.29],[q-s*.08,h*.61,.138,.24],[q,h-.51,.196,.29],[q+s*.196,h+.071,.326,.27]],post,6,9)
   m.tube([[q-s*.7,-.3,.24,.09],[q-s*.33,-.02,.2,.17],[q-s*.12,.5,.17,.19]],post,6,7)
   m.tube([[q-s*.029,h*.559,.154,.21],[q-s*.202,h-.81,.207,.17],[q-s*.583,h-.487,.25,.15],[q-s*1.155,h-.189,.211,.08]],oak,6,7)
  }
  m.timber(s*(last-.226),h/2,-depth,.211,h,.181,stony?'bda58e':post,stony?4:6)
 }
 if(arbor)hewn(m,[[-last,h-.13,.1],[-last*.34,h-.2,.14],[last*.31,h-.09,.1],[last,h-.15,.13]],.3,.3,post)
 if(front){
  const rock=stony?(dome?'e9cda1':ashlar):fieldstone(plaster,.5)
  arcade(m,r,lintel,rise,.22,depth+.3,thickness+.1,rock,4,13,point)
  for(const s of sides){
   const u=s*(r+thickness*.5)
   const rows=round(lintel/.42)
   for(let i=0;i<rows;i++){
    const w_=(thickness+.06)*(i%2?1.34:1),a=s*r,b=s*(r+w_)
    stone(m,min(a,b),max(a,b),lintel*i/rows+.01,lintel*(i+1)/rows-.01,.02,.2,rock,i*3+s)
   }
   m.timber(u,lintel*.5,-depth*.5+.01,thickness,lintel,depth+.04,dye(rock,.8),4,.12)
   m.timber(u,lintel*.5,-depth-.07,thickness+.05,lintel,.1,stony?chalk:oak,stony?4:6)
   // Hinges and folded leaves sit entirely behind the public jamb.
   m.timber(u,lintel*.514,-depth-.148,.136,lintel*.97,.17,walnut,6)
   for(const y of [.516,lintel-.483])m.timber(u,y,-depth-.182,.161,.132,.188,iron,13)
   if(hall||kind==='inn')lamp(m,u,lintel-.34,.5,hall?1.29:.81)
  }
  if(room.plot)frontage(m,room,p)
  else if(use!=='home'&&!hall)hangingSign(m,r+.52,h-.351,style,cloth,use)
  if(hall){
   rose(m,0,h-.406,.32,.501,honey,cloth,town==='rose'?5:8)
   for(const s of sides)flag(m,s*(r+1.236),h-.683,.32,1.591,h*.651,cloth)
  }
 }
 if(back&&room.plot&&rear(m,room,depth,{style,post,cloth,light}))return m
 for(const x of xs){
  if(ow<.278)continue
  casement(m,x,low,.022,ow,tall,style,light)
  if(room.plot)paintWindow(m,x,low,ow,tall,room,p,front)
  else if(!stony)dressWindow(m,x,low,ow,tall,p,room.id+x)
  m.at(chain(T(x,low,-depth-.01),Y(PI)),()=>casement(m,0,0,0,ow,tall,style,light,true))
 }
 return m
}
// Shutters folded back against the wall, or a box of something green.
function dressWindow(m,x,y,r,b,{cloth,post},seed){
 if(r<.4)return
 if(chance(seed,2)>.34)for(const s of sides)m.at(chain(T(x+s*(r+.36),y+b*.6,.13),Y(-s*.22),Z((chance(seed,s)-.5)*.07)),()=>{
  for(const i of [-1,0,1])hewn(m,[[i*.122,-b*.6,0],[i*.122,b*.6+(i?0:.06),0]],.118,.07,dye(cloth,1.05+.1*i))
  for(const k of sides)hewn(m,[[-.2,b*.4*k,.06],[.2,b*.4*k,.06]],.09,.06,post)
 })
 else planterBox(m,x,y-.17,.3,r*2+.42,chance(seed,5)>.5?'e4516f':'f0a93c')
}


// Hammered ribs run over eight courses of turquoise or lapis tile. The
// lantern at the crown doubles as an astronomical instrument in Sunsilk.
export function dome(m,r,h,tile,large=false){
 const profile=domeProfile
 m.loft(profile.map(([y,w])=>[y*h,w*r]),20,dye(tile,.5),9,{u:r*2.9,v:h*.61})
 shingles(m,crown(profile,r,h),tile,{tex:9,wrap:true,wide:min(.9,r*.42),high:min(.66,r*.27),lift:min(.085,r*.034),from:.24,to:.985,cut:.62,tip:.36,lost:0})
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
  m.timber(0,y+.444,z-.04,length,.402,.236,dye(plaster,.7),4)
  masonry(m,-length*.5-.14,length*.5+.14,y+.24,y+.64,z,.16,plaster,{high:.4,wide:1.1,seed:side,back:false})
  for(let i=0;i<n;i++){
   const u=-length*.5+(i+.463)*a,ww=a*.423
   const c=i%2?plaster:dye(plaster,.9)
   hewn(m,[[u,y-.5,z-.02],[u,y-.13,z+.2]],.3,.26,dye(plaster,.92),{tex:4})
   m.at(T(u,y+.568,z),()=>{
    const cap=desert?[[0,ww,.2],[.263*h,ww,.2],[.322*h,ww*.683,.16],[.52*h,ww*.68,.16],[.813*h,ww*.074,.085]]:
     [[0,ww,.24],[.57*h,ww*.9,.2],[.696*h,ww*1.04,.26],[.82*h,ww*1.02,.27],[.9*h,ww*.8,.18]]
    m.loft(cap,8,c,4,{power:.29,smooth:false,shade:(c,j)=>dye(c,[.78,1,.86,1.16][j]??1)})
    if(desert&&i%2===0)m.relief([[-.144,.16,.225],[0,.041,.225],[.144,.171,.225],[0,.335,.225]],.053,tile,15)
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
 // Living shingles, broad as a door, grown in rings from a twisted crown.
 const reach=t=>.183+.889*t**1.26
 const drape=(t,u)=>{
  const k=reach(t),a=PI*u,sway=.13*cos(7*a)*t*t+.05*cos(3*a+1)*t
  return [sin(a)*k*r+(1-t)*.791,y+.133+h*(1-t)-sway*2,cos(a)*k*l]
 }
 m.loft([[y-.174,r*.89,l*.869],[y+.1,r*.97,l*.97],[y+.483*h,r*.56,l*.53],[y+h,r*.14,l*.122,.661]],18,dye(tile,.42),15,{u:6,v:3})
 shingles(m,drape,tile,{tex:8,wrap:true,wide:1.32,high:1.02,lift:.17,cut:1.25,tip:.4,over:.16,lost:0})
 for(let j=0;j<7;j++){
  const u=(j+.3)/3.5-1,at=t=>drape(t,u+.05*sin(t*5+j))
  m.tube(Array.from({length:8},(_,i)=>{const [x,b,z]=at(i/7);return [x,b+.17,z,.115*(1-i*.09)]}),dye(post,1.1),6,6)
  if(j%2===0){
   const [x,b,z]=at(.985)
   m.tube([[x,b+.119,z,.061],[x,b-.376,z,.026]],post,6,6)
   lamp(m,x,b-.63,z,.671)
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
 const hall=room.kind==='hall',icy=style==='snow',fort=style==='fort'
 const straw=style==='straw',sail=style==='harbour'
 const {a,b,rise,curve}=roofPlan(room)
 const mat=fort?9:room.roof,trim=fort?gilt:honey,big=hall?1.5:1
 for(const s of sides){
  const face=(t,u)=>curve(s,t,u)
  // Sarking boards close the roof from below and between the courses.
  for(let i=0;i<9;i++)for(let j=-3;j<3;j++){
   const verts=[face((i+1)/9,j/3),face((i+1)/9,(j+1)/3),face(i/9,(j+1)/3),face(i/9,j/3)]
   const ids=verts.map(([x,h,z])=>m.vertex([x,h,z],[s*.687,.72,-z*.036],[(z+b)*.405,abs(x)*.536],dye(straw?tile:post,.42),6))
   m.tri(ids[0],ids[1],ids[2]);m.tri(ids[2],ids[3],ids[0])
  }
  if(straw)thatch(m,face,straws(tile),{coats:max(3,round((a+rise)/2.3)),seed:s+room.id})
  else shingles(m,face,tile,{tex:mat,wide:.92*big,high:.7*big,lift:.105*big,from:.012,to:1.004,seed:s+room.id*3})
  if(icy){
   snow(m,face,{to:.36,deep:.23,seed:s+room.id})
   snow(m,face,{from:.83,to:1.01,deep:.25,seed:s*2+room.id,both:true})
   for(let j=0;j<13;j++){
    const u=(j+.5+.6*(chance(j,s,room.id)-.5))/6.5-1,[x,h,z]=face(1,u),l=.24+.62*chance(j,s,2)
    m.tube([[x,h+.03,z,.075],[x,h-l*.5,z,.041],[x,h-l,z,.005]],'c3e4f7',-1,5)
   }
  }
  // Verge boards follow the sag of the tiles and cross above the ridge.
  for(const k of sides){
   const line=Array.from({length:8},(_,i)=>{const [x,h,z]=face(i/7,k);return [x,h-.1,z+k*.05]})
   const [nx,ny]=[line[0][0]-line[1][0],line[0][1]-line[1][1]],q=hypot(nx,ny)
   if(!sail&&!straw)line.unshift([line[0][0]+nx/q*.58,line[0][1]+ny/q*.58,line[0][2]+s*.035])
   verge(m,line,.2*big,.5*big,post,trim,sail?0:1)
  }
  const e=[-1,1].map(k=>{const [x,h,z]=face(.985,k*.95);return [x-s*.05,h-.17,z]})
  hewn(m,e,.21,.17,post)
  rafters(m,[s*(w/2+.02),y+.02,-d*.47],[s*(w/2+.02),y+.02,d*.47],[s*(a-w/2),0,0],dye(post,1.08),{space:1.05*big,size:.18*big})
  // Loft the gable up to the exact tile contour instead of intersecting
  // a triangular face with a sagging ridge.
  m.at(chain(T(0,0,s*d/2),Y(s>0?0:PI)),()=>{
   const peak=t=>curve(1,t*w*.5/a,d*.5/b)[1]
   for(const k of sides)for(let i=0;i<8;i++){
    const p=i/8,q=(i+1)/8,pts=[[k*w*.5*p,y-.12,0],[k*w*.5*q,y-.12,0],[k*w*.5*q,peak(q),0],[k*w*.5*p,peak(p),0]]
    const ids=pts.map(([x,h,z],j)=>m.vertex([x,h,z],[0,0,1],[x*.37,-h*.37],dye(plaster,j<2?.96:.58),fort?4:5))
    if(k>0){m.tri(ids[0],ids[1],ids[2]);m.tri(ids[0],ids[2],ids[3])}else{m.tri(ids[0],ids[2],ids[1]);m.tri(ids[0],ids[3],ids[2])}
   }
   if(fort){
    masonry(m,-w/2-.1,w/2+.1,y-.12,y+.22,0,.24,dye(plaster,1.02),{high:.34,wide:1.08,seed:s})
    for(let k=0;k<w*.8;k++){
     const x=(chance(k,s,room.id)-.5)*w*.76,h=y+.4+chance(k,s,5)*rise*.62
     if(abs(x)<w*.069+.62||h+.4>peak(min(1,(abs(x)+.6)/(w*.5))))continue
     stone(m,x-.3,x+.26,h,h+.33,0,.075,dye(plaster,.93),k)
    }
   }else{
    hewn(m,[[-w/2-.06,y+.03,.07],[w/2+.06,y+.03,.07]],.36,.36,post)
    const t=.46,x=w*.5*t,top=peak(t)
    hewn(m,[[-x-.35,top-.42,.04],[x+.35,top-.42,.04]],.28,.27,post)
    hewn(m,[[0,top-.34,.03],[0,peak(0)-.12,.03]],.27,.25,post)
    for(const k of sides){
     hewn(m,[[k*x*.86,y+.16,.03],[k*x*.86,top-.5,.03]],.25,.24,post)
     brace(m,[k*w*.42,y+.18,.04],[k*x*.94,top-.55,.05],.22,.22,post,k*.12)
     brace(m,[k*x*.62,top-.3,.04],[k*.1,peak(0)-.75,.05],.17,.19,post,k*.1)
    }
    if(!sail&&room.plot!=='cup')masonry(m,w*.12,w*.12+.9,y+.3,y+.74,-.012,.05,fieldstone(plaster),{high:.22,wide:.33,seed:room.id+s,back:false,keep:.7})
   }
   if(sail){
    m.loop(0,y+rise*.372,.164,rise*.207,.151,gilt,12,16)
    rose(m,0,y+rise*.372,.177,rise*.19,cloth,gilt,8)
   }else{
    if(room.plot!=='cup')casement(m,0,y+.42,.03,min(.578,w*.069),min(.889,rise*.233),style,light)
    if(fort&&s>0)for(const k of sides)flag(m,k*w*.354,y+.069,.32,1.03,hall?4.219:1.409,cloth)
   }
  })
 }
 // The ridge: bound straw, or saddle tiles bedded along a heavy beam.
 const top=u=>{const [,h,z]=curve(1,0,u);return [0,h,z]}
 const spine=Array.from({length:9},(_,i)=>top(i/4-1))
 if(straw){
  m.tube(Array.from({length:17},(_,i)=>{const [x,h,z]=top(i/8-1);return [x,h+.1,z*1.03,.36+.045*(i%2)]}),straws(tile),-14,10,1)
  for(let i=0;i<8;i++)for(const s of sides){
   const [,h,z]=top((i+.5)/4-1),l=b/8
   m.tube([[-s*.06,h+.49,z-l*.8,.045],[s*.33,h+.28,z,.045],[s*.52,h-.06,z+l*.8,.045]],dye(post,1.2),6,5)
  }
 }else{
  hewn(m,spine.map(([x,h,z])=>[x,h+.02,z*1.02]),.36*big,.34*big,post,{ends:true})
  const n=round(b*2/.82)
  for(let i=0;i<n;i++){
   const u=(i+.5)/n*2-1,[,h,z]=top(u),lean=(chance(i,room.id)-.5)*.1,l=b/n*1.12
   m.at(chain(T(0,h+.12,z),X(-.09+lean),Z(lean)),()=>{
    const arc=(k,r)=>[r*sin(k),r*cos(k)*.76-.05]
    for(let j=0;j<6;j++){
     const p=(j/3-1)*1.42,q=((j+1)/3-1)*1.42,r=.38*big,tone=.88+.26*chance(i,room.id,3)
     const A=arc(p,r),B=arc(q,r)
     m.face([A[0],A[1],l],[B[0],B[1],l],[B[0],B[1],-l],[A[0],A[1],-l],fort?dye(gilt,tone):dye(tile,tone*1.12),fort?12:mat,.24,.3)
     m.face([A[0]*.72,A[1]*.72,l],[B[0]*.72,B[1]*.72,l],[B[0],B[1],l],[A[0],A[1],l],dye(tile,.55),fort?12:mat,.1,.1)
    }
   })
  }
  if(icy)m.tube(Array.from({length:15},(_,i)=>{const [x,h,z]=top(i/7-1);return [x,h+.33+.05*sin(i*2.3),z,.33+.08*chance(i,room.id)]}),'edf4fd',-17,9,.8)
 }
 if(fort)for(const k of sides)m.at(T(0,curve(1,0,1)[1]+.25,k*b),()=>{
  m.loft([[-.103,.144],[.197,.157],[.378,.083],[.586,.194],[.829,.054],[1.124,.011]],8,gilt,12)
 })
 if(sail)for(const s of sides)for(const j of sides){
  // Ship's timbers sweep up past the corners of the eaves.
  const [x,h,z]=curve(s,1,j)
  hewn(m,[[x-s*.3,h+.12,z],[x+s*.05,h-.02,z+j*.05],[x+s*.32,h+.24,z+j*.2],[x+s*.42,h+.68,z+j*.32],[x+s*.27,h+1.05,z+j*.3]],.27,.3,dye(oak,.9),{taper:.32})
 }
 if(hall){
  m.at(T(0,y+rise-2.484,-d*.145),()=>{
   const r=h=>h<4.253?mix(3.013,2.888,h/4.253):3.1
   m.loft([[0,3.013],[4.253,2.888],[4.913,3.176]],12,dye(plaster,.7),4,{u:5,v:2})
   drum(m,r,.2,1.9,plaster,{high:.56,wide:1.14,proud:.12,seed:3})
   drum(m,r,4.2,4.85,dye(plaster,1.08),{high:.62,wide:1.2,proud:.24,seed:5})
   for(let j=0;j<6;j++)m.at(Y(j*PI/3),()=>{
    casement(m,0,2.389,2.956,.364,1.212,'fort',light)
   })
   spire(m,4.866,3.724,7.823,9)
   flag(m,.857,13.045,0,1.889,2.016,cloth)
  })
 }else{
  // One leaning dormer on each long slope of the larger houses.
  const long=d*.5
  if(!straw&&d>=8&&w>=8&&!room.plot)for(const s of sides){
   const t=.63,v=s*.16*d/b,[x,h]=curve(1,t,v)
   m.at(chain(T(s*x,h,v*b),Y(s*PI/2)),()=>gablet(m,1.5,1.05,x*.78,p,mat))
  }
  if(room.kind==='inn'||room.kind==='forge'||room.use==='kitchen'){
   m.at(T(-w*.196,y,-d*.26),()=>chimney(m,1.1,.96,rise*.863+.72,fieldstone('b5745c',.42),{pots:room.kind==='forge'?1:2,seed:room.id,lean:.012,ground:rise*.32}))
  }else m.at(T(w*.09,y,-d*.3),()=>chimney(m,.86,.8,rise*.94+.48,fieldstone(plaster,.5),{pots:1,seed:room.id,lean:-.014,ground:rise*.55}))
 }
}
// A small gabled window standing on the slope. Local +Z looks downhill.
export function gablet(m,w,h,back,p,mat=8,glazing=true){
 const {tile,post,plaster,light,style}=p,a=w/2
 const skin=(t,u)=>[0,h+.62*w*(1-t*1.22+.22*t*t),-back/2+(back/2+.3)*u]
 for(const s of sides){
  const face=(t,u)=>{const q=skin(t,u);return [s*(a+.24)*t,q[1],q[2]]}
  for(let i=0;i<3;i++)m.face(...[[i/3,-1],[i/3,1],[(i+1)/3,1],[(i+1)/3,-1]].map(([t,u])=>face(t,u)).sort((p,q)=>0),dye(post,.4),6,.5,.5,[s*.6,.8,0])
  shingles(m,face,tile,{tex:mat,wide:.62,high:.42,lift:.07,seed:s,lost:0})
  hewn(m,Array.from({length:4},(_,i)=>{const [x,y,z]=face(i/3*1.03,1);return [x,y-.05,z+.02]}),.24,.13,post)
  m.face([s*a,-1,.02],[s*a,h+.02,.02],[s*a,h+.02,-back],[s*a,-1,-back],dye(plaster,.74),5,.46,back*.3,[s,0,0])
  hewn(m,[[s*(a-.07),-.62,.03],[s*(a-.07),h+.02,.03]],.18,.17,post,{seed:s})
 }
 m.relief([[-a,-.9],[a,-.9],[a,h],[0,h+.6*w],[-a,h]],.05,dye(plaster,.9),5)
 hewn(m,[[-a-.1,h-.02,.05],[a+.1,h-.02,.05]],.17,.19,post)
 hewn(m,[[-a-.13,-.09,.08],[a+.13,-.09,.08]],.17,.3,post)
 m.tube(Array.from({length:4},(_,i)=>{const q=skin(0,i/1.5-1);return [0,q[1]+.05,q[2],.12]}),dye(tile,1.05),mat,7)
 if(glazing)casement(m,0,.04,.03,min(.44,w*.27),h*.56,style,light)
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
  const mason=style==='dome'||style==='fort',stuff=mason?4:5
  m.timber(0,base+.046,0,w+.1,.239,d+.1,post)
  for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{
   const a=(i%2?d:w)/2,b=(i%2?w:d)/2
   panel(m,-a,a,base,base+depth,b,plaster,stuff,{ground:base,sky:base+depth+.1,foot:.8,seed:i})
   hewn(m,[[-a-.14,base+.04,b+.04],[a+.14,base+.04,b+.04]],.36,.34,post)
   hewn(m,[[-a-.1,base+depth-.13,b+.05],[a+.1,base+depth-.13,b+.05]],.28,.3,post)
   // The jetty rides on knees cut from forked oak.
   const n=max(2,round(a*2/1.9))
   for(let j=0;j<=n;j++){
    const u=(j/n*2-1)*(a-.42)
    if(i===0&&abs(u)<room.door/2+.35)continue
    brace(m,[u,base-.72,b-.2],[u,base-.08,b+.1],.2,.22,post,0,{facing:[1,0,0]})
   }
   for(const s of sides){
    hewn(m,[[s*(a-.1),base-.05,b-.08],[s*(a-.1),base+depth+.05,b-.08]],.38,.38,post,{seed:s})
    hewn(m,[[s*a*.3,base+.2,b+.02],[s*a*.3,base+depth-.24,b+.02]],.23,.22,post)
    if(!mason)brace(m,[s*(a-.32),base+1.2,b+.03],[s*(a-.32-min(.9,a*.17)),base+depth-.26,b+.04],.18,.2,post,s*.13)
    casement(m,s*a*.564,base+.546,b+.012,.476,.832,style,light)
   }
   if(i===0){
    casement(m,0,base+.246,b+.012,.639,1.155,style,light)
    for(let j=0;j<5;j++)hewn(m,[[(j-2)*a*.17,base+.1,b-.05],[(j-2)*a*.17,base+.1,b+1.05]],.158*a,.14,dye(post,1.2),{seed:j})
    for(const s of sides)brace(m,[s*a*.36,base-.6,b+.03],[s*a*.36,base+.02,b+.86],.19,.2,post,0,{facing:[1,0,0]})
    hewn(m,[[-a*.45,base+.98,b+.988],[a*.45,base+.98,b+.988]],.13,.17,post)
    for(const s of sides)hewn(m,[[s*a*.42,base+.1,b+.98],[s*a*.42,base+1.14,b+.98]],.17,.17,post)
    for(let j=-6;j<=6;j++)hewn(m,[[a*.061*j,base+.16,b+.98],[a*.061*j,base+.94,b+.98]],.075,.065,dye(post,1.15))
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
