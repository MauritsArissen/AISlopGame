// The animals nobody fights. Farm stock, house pets and the shy ones at the
// edge of the wood. All share the four-legged skeleton of the wild beasts,
// so the same gait walks a pig and a buck.
import {fourfoot,mandible,tuft,muzzle,mix,sat,fall,sides,coatline,hue,shade,band,lock,surface,ink,leather,hair,TAU} from './fourfoot.mjs'
import {metal,gold,stud} from '../people/sculpt.mjs'
const {cos,sin,abs,max,min,floor,hypot}=Math

const looks={
 // Coat, back or markings, pale underside, iris, hoof or claw
 sheep:['efe5d0','c2b091','f7efdf','7a5a2c','3a2d2c'],
 blackface:['ddd0b8','a89677','3b3036','a8742e','2a2226'],
 goat:['efe3cc','8a5233','fbf4e4','d9a13a','3d2f2b'],
 pig:['e9ab98','c97f70','f6cdbb','5b4636','6d4a44'],
 spotpig:['e2a48f','3d3134','f0c3ae','5b4636','4b3836'],
 hound:['b06a34','5d3220','fbf0dc','6b4020','2f2524'],
 collie:['2f2a30','17141b','fbf5ea','7a4d22','241f22'],
 tabby:['a48c6e','4d3b31','efe0c6','9fcf5a','d8c9b0'],
 ginger:['e08b3c','a84f1f','fff0d6','6fc38a','ead9bd'],
 hare:['b58b5e','6d4c36','f3e4ca','5a3520','4a3a34'],
 fallow:['b9743f','7d4526','f8ead1','3b2419','2c2222'],
 buck:['a2622f','613520','f0dcbb','3b2419','2c2222']
}
// A row of the trunk names the half width, the back line and the belly line.
const plans={}
plans.sheep={
 root:.74,head:[1.06,.66],neck:[.92,.48],scruff:11,jaw:[.955,.77],
 look:[1.115,.862,1.2,.031,.98,.1],
 ear:{at:[.125,1.165,.735],axis:1.25,shape:[[.02,0,-.005,.04,.024],[.065,-.012,-.012,.05,.024],[.12,-.035,-.02,.043,.018],[.165,-.06,-.025,.02,.01],[.18,-.068,-.026,.004,.003]]},
 legs:[[.17,.64,.31,.32,.3,.31],[.18,.68,-.44,.38,-.54,-.46]],limb:{thigh:[.105,.125],shin:.043,top:[.54,.56],tilt:[.12,.08,.04,.01]},
 foot:{kind:'hoof',pad:.07,length:.074,wide:.054},
 tail:[['tip',.03,.62,-.76,.57,-.77,16],['tip',.066,.72,-.77,.6,-.74,16],['tail',.075,.86,-.75,.68,-.7,mix(14,15,.5)],['tail',.085,.98,-.7,.72,-.66,mix(14,0,.5)]],
 torso:[
  [.15,1.03,-.66,.66,-.62],[.27,1.1,-.59,.5,-.58],[.335,1.13,-.49,.43,-.5],[.365,1.135,-.38,.4,-.39],[.38,1.13,-.26,.385,-.26],[.387,1.125,-.13,.375,-.13],[.388,1.125,0,.37,0],
  [.378,1.13,.12,.375,.12],[.356,1.14,.23,.39,.25],[.322,1.15,.33,.425,.37],[.282,1.16,.41,.49,.48],[.244,1.175,.475,.59,.57],[.212,1.2,.53,.695,.64],[.186,1.225,.585,.79,.695]
 ],
 face:[
  ['scruff',.16,1.245,.635,.85,.74,mix(17,1,.35)],['cheek',.146,1.255,.69,.885,.785,mix(17,1,.7)],['cheek',.142,1.255,.75,.905,.835,1],['cheek',.132,1.225,.815,.91,.885,1],
  ['cheek',.114,1.165,.88,.905,.94,1],['muzzle',.094,1.1,.945,.9,.985,1],['muzzle',.083,1.045,.995,.895,1.02,1],['nose',.077,1.005,1.035,.897,1.04,1],['nose',.056,.98,1.055,.915,1.05,1]
 ],
 chin:[[.77,.1,.945,.875],[.86,.085,.94,.868],[.94,.07,.932,.866],[1.0,.06,.925,.87],[1.03,.032,.922,.885]],nose:[.947,1.043,.05,.034],blend:[.2,.045,1.14]
}
plans.goat={
 ...plans.sheep,root:.82,head:[1.23,.63],neck:[1.02,.42],jaw:[1.13,.75],look:[1.305,.84,1.2,.031,.98,.1],
 ear:{at:[.12,1.35,.71],axis:1.2,shape:[[.02,0,-.005,.04,.024],[.07,-.02,-.004,.052,.024],[.13,-.06,.004,.046,.018],[.18,-.11,.012,.022,.01],[.195,-.13,.014,.004,.003]]},
 legs:[[.15,.74,.3,.4,.29,.3],[.155,.78,-.44,.45,-.55,-.46]],limb:{thigh:[.095,.12],shin:.041,top:[.62,.65],tilt:[.12,.08,.04,.01]},
 tail:[['tip',.012,1.36,-.72,1.34,-.71,16],['tip',.05,1.32,-.74,1.25,-.67,16],['tail',.052,1.22,-.73,1.14,-.65,mix(14,15,.5)],['tail',.07,1.13,-.69,.93,-.63,mix(14,0,.4)]],
 torso:[
  [.12,1.09,-.63,.74,-.6],[.21,1.14,-.56,.61,-.56],[.26,1.155,-.47,.55,-.47],[.285,1.15,-.37,.52,-.37],[.3,1.135,-.25,.495,-.25],[.31,1.125,-.12,.475,-.12],[.31,1.125,.01,.47,.01],
  [.295,1.135,.12,.475,.12],[.268,1.15,.22,.49,.24],[.235,1.165,.31,.54,.35],[.2,1.19,.38,.64,.45],[.168,1.235,.44,.77,.54],[.145,1.3,.495,.9,.61],[.133,1.37,.55,1.0,.67]
 ],
 face:[
  ['scruff',.13,1.425,.605,1.065,.715,mix(17,1,.35)],['cheek',.134,1.455,.66,1.1,.76,mix(17,1,.7)],['cheek',.136,1.455,.72,1.115,.81,1],['cheek',.126,1.42,.785,1.115,.865,1],
  ['cheek',.107,1.35,.85,1.105,.92,1],['muzzle',.086,1.275,.915,1.095,.965,1],['muzzle',.077,1.215,.965,1.085,1.0,1],['nose',.073,1.175,1.005,1.085,1.02,1],['nose',.053,1.15,1.025,1.1,1.03,1]
 ],
 chin:[[.75,.096,1.152,1.082],[.84,.082,1.142,1.07],[.92,.068,1.128,1.062],[.98,.056,1.115,1.062],[1.01,.03,1.112,1.078]],nose:[1.133,1.018,.046,.032],blend:[.18,.045,1.3]
}
plans.pig={
 root:.62,head:[.72,.68],neck:[.68,.5],scruff:11,jaw:[.56,.86],look:[.755,.87,1.24,.033,.95,.06],
 ear:{at:[.145,.86,.735],axis:.35,shape:[[.012,.02,0,.082,.032],[.034,.085,.02,.1,.028],[.05,.145,.07,.088,.026],[.058,.17,.135,.052,.02],[.058,.162,.178,.006,.006]]},
 legs:[[.2,.5,.42,.25,.41,.42],[.205,.54,-.5,.3,-.6,-.52]],limb:{thigh:[.135,.155],shin:.06,top:[.43,.46],tilt:[.12,.08,.04,.01]},
 foot:{kind:'hoof',pad:.06,length:.08,wide:.06},
 tail:[['tail',.02,.83,-.75,.79,-.74,14],['tail',.034,.85,-.72,.76,-.7,14],['tail',.07,.87,-.69,.66,-.67,mix(14,0,.4)]],
 torso:[
  [.16,.89,-.66,.52,-.64],[.275,.95,-.6,.39,-.59],[.34,.985,-.5,.31,-.5],[.37,.995,-.39,.27,-.39],[.388,1.0,-.26,.245,-.26],[.398,1.0,-.12,.23,-.12],[.4,.995,.02,.228,.02],
  [.39,.99,.15,.238,.16],[.372,.985,.27,.262,.29],[.348,.98,.37,.3,.41],[.322,.975,.455,.35,.51],[.3,.97,.525,.4,.59],[.28,.963,.585,.437,.655],[.262,.95,.635,.462,.705]
 ],
 face:[
  ['scruff',.25,.94,.685,.478,.755,mix(17,1,.35)],['cheek',.243,.93,.735,.49,.805,mix(17,1,.7)],['cheek',.23,.905,.795,.495,.865,1],['cheek',.203,.86,.855,.5,.92,1],
  ['cheek',.166,.79,.915,.505,.97,1],['muzzle',.13,.725,.975,.508,1.015,1],['muzzle',.112,.69,1.035,.51,1.065,1],['nose',.107,.672,1.095,.508,1.108,1],['nose',.102,.662,1.128,.512,1.135,1]
 ],
 chin:[[.86,.13,.54,.47],[.95,.106,.542,.462],[1.03,.088,.543,.468],[1.08,.072,.545,.482],[1.105,.036,.546,.505]],blend:[.2,.04,.86]
}
plans.dog={
 root:.72,head:[1.02,.55],neck:[.86,.4],scruff:11,jaw:[.985,.72],look:[1.07,.765,1.22,.036,.72,.06],
 ear:{at:[.142,1.19,.625],axis:.25,shape:[[.02,.012,0,.03,.058],[.052,.0,.008,.026,.08],[.074,-.075,.022,.024,.088],[.08,-.17,.036,.02,.072],[.076,-.225,.044,.014,.032],[.074,-.24,.046,.004,.005]]},
 legs:[[.122,.72,.26,.36,.232,.27],[.128,.72,-.42,.36,-.55,-.42]],limb:{thigh:[.092,.125],shin:.047,top:[.47,.5],tilt:[.12,.08,.04,.01]},
 foot:{kind:'paw',pad:.06,length:.092,wide:.066,toes:4,claw:.02},
 tail:[['tip',.012,1.25,-.85,1.24,-.82,16],['tip',.04,1.2,-.9,1.165,-.83,16],['tip',.05,1.1,-.9,1.06,-.81,16],['tail',.052,1.0,-.85,.95,-.76,mix(15,16,.5)],['tail',.052,.93,-.78,.86,-.71,15],['tail',.056,.89,-.71,.79,-.66,mix(14,15,.5)],['tail',.07,.875,-.66,.68,-.62,14]],
 torso:[
  [.1,.87,-.62,.6,-.58],[.165,.925,-.55,.52,-.54],[.2,.95,-.46,.5,-.46],[.205,.955,-.37,.505,-.36],[.195,.95,-.26,.505,-.25],[.19,.945,-.14,.48,-.13],[.2,.95,-.02,.435,-.01],
  [.217,.96,.09,.395,.1],[.228,.975,.19,.37,.21],[.225,.985,.28,.375,.32],[.205,.99,.355,.43,.42],[.18,1.005,.42,.54,.5],[.162,1.045,.47,.66,.56],[.154,1.105,.51,.77,.6]
 ],
 face:[
  ['scruff',.158,1.175,.545,.85,.64,mix(17,1,.35)],['cheek',.172,1.23,.59,.895,.685,mix(17,1,.7)],['cheek',.182,1.258,.65,.915,.74,1],['cheek',.177,1.245,.715,.932,.795,1],
  ['cheek',.148,1.185,.775,.942,.85,1],['muzzle',.107,1.105,.83,.948,.905,1],['muzzle',.09,1.07,.905,.95,.965,1],['nose',.083,1.053,.98,.953,1.025,1],['nose',.062,1.035,1.022,.968,1.045,1]
 ],
 chin:[[.72,.118,.967,.895],[.81,.098,.964,.888],[.9,.08,.962,.89],[.97,.066,.962,.902],[1.01,.034,.962,.925]],nose:[1.012,1.035,.046,.036],blend:[.17,.04,1.16]
}
plans.cat={
 root:.74,head:[1.0,.52],neck:[.86,.38],scruff:11,jaw:[.945,.69],look:[1.045,.738,.98,.046,.52,.06],
 ear:{at:[.115,1.17,.585],axis:.45,shape:[[.016,.012,0,.07,.042],[.034,.07,-.01,.074,.038],[.05,.14,-.014,.05,.028],[.058,.195,-.014,.02,.012],[.06,.21,-.014,.004,.004]]},
 legs:[[.105,.72,.25,.36,.225,.26],[.112,.74,-.42,.36,-.54,-.42]],limb:{thigh:[.085,.115],shin:.043,top:[.48,.5],tilt:[.1,.07,.035,.01]},
 foot:{kind:'paw',pad:.055,length:.078,wide:.057,toes:4,claw:0},
 tail:[['tip',.012,1.5,-.7,1.49,-.68,16],['tip',.036,1.45,-.79,1.42,-.73,16],['tail',.04,1.33,-.84,1.31,-.76,16],['tail',.041,1.19,-.84,1.16,-.76,mix(15,16,.5)],['tail',.043,1.05,-.79,1.0,-.72,15],['tail',.047,.955,-.72,.88,-.66,mix(14,15,.5)],['tail',.06,.9,-.645,.74,-.61,14]],
 torso:[
  [.085,.885,-.6,.66,-.57],[.145,.93,-.53,.57,-.52],[.176,.955,-.44,.53,-.44],[.182,.96,-.34,.515,-.33],[.177,.95,-.23,.505,-.22],[.173,.94,-.11,.49,-.1],[.176,.94,.01,.475,.02],
  [.183,.95,.11,.46,.12],[.187,.965,.2,.46,.22],[.182,.975,.275,.475,.31],[.166,.985,.34,.52,.4],[.152,1.005,.395,.6,.46],[.146,1.045,.44,.69,.51],[.15,1.095,.475,.77,.55]
 ],
 face:[
  ['scruff',.17,1.15,.505,.825,.585,mix(17,1,.35)],['cheek',.196,1.2,.55,.86,.63,mix(17,1,.7)],['cheek',.212,1.225,.61,.88,.69,1],['cheek',.206,1.212,.675,.892,.75,1],
  ['cheek',.176,1.155,.735,.903,.805,1],['muzzle',.128,1.075,.785,.912,.845,1],['muzzle',.104,1.035,.822,.92,.873,1],['nose',.082,1.01,.85,.93,.89,1],['nose',.05,.99,.866,.945,.895,1]
 ],
 chin:[[.69,.12,.935,.872],[.76,.1,.936,.868],[.81,.078,.938,.874],[.845,.056,.94,.888],[.865,.028,.942,.908]],nose:[.985,.885,.024,.017],blend:[.15,.04,1.15]
}
plans.hare={
 root:.52,head:[.8,.5],neck:[.62,.33],scruff:11,jaw:[.735,.66],look:[.875,.675,1.2,.037,1.0,.05],
 ear:{at:[.068,.985,.555],axis:.4,shape:[[.008,.02,0,.042,.03],[.016,.12,-.03,.056,.03],[.03,.26,-.09,.06,.027],[.042,.4,-.16,.044,.02],[.046,.475,-.2,.02,.01],[.046,.492,-.208,.004,.004]]},
 legs:[[.095,.46,.25,.23,.235,.27],[.185,.48,-.24,.24,-.42,-.27]],limb:{thigh:[.1,.13],shin:.037,top:[.36,.42],tilt:[.1,.07,.035,.01]},
 foot:{kind:'paw',pad:.05,length:.115,wide:.056,toes:3,claw:0},
 tail:[['tip',.03,.66,-.68,.6,-.69,14],['tip',.075,.7,-.66,.54,-.65,14],['tail',.09,.72,-.6,.46,-.58,mix(14,0,.4)]],
 torso:[
  [.13,.74,-.54,.34,-.52],[.215,.83,-.48,.23,-.48],[.258,.89,-.4,.175,-.41],[.274,.92,-.3,.155,-.3],[.275,.92,-.19,.15,-.18],[.263,.9,-.08,.152,-.06],[.245,.865,.03,.16,.05],
  [.226,.832,.125,.175,.15],[.206,.808,.205,.2,.245],[.186,.797,.275,.25,.33],[.166,.802,.335,.33,.4],[.152,.83,.38,.43,.45],[.148,.875,.42,.52,.49],[.153,.928,.455,.59,.525]
 ],
 face:[
  ['scruff',.162,.978,.49,.64,.56,mix(17,1,.35)],['cheek',.172,1.01,.535,.67,.6,mix(17,1,.7)],['cheek',.174,1.022,.59,.685,.65,1],['cheek',.162,1.0,.65,.695,.7,1],
  ['cheek',.139,.948,.705,.7,.745,1],['muzzle',.112,.888,.75,.705,.78,1],['muzzle',.094,.848,.783,.711,.805,1],['nose',.072,.818,.808,.722,.82,1],['nose',.042,.795,.822,.742,.824,1]
 ],
 chin:[[.66,.08,.73,.678],[.72,.068,.731,.674],[.76,.054,.732,.68],[.785,.038,.733,.692],[.8,.018,.734,.708]],nose:[.79,.823,.02,.014],blend:[.17,.03,.98]
}
plans.deer={
 root:.96,head:[1.5,.62],neck:[1.18,.42],scruff:11,jaw:[1.385,.77],look:[1.585,.83,1.2,.036,1.0,.08],
 ear:{at:[.105,1.645,.665],axis:.95,shape:[[.02,.02,-.005,.046,.03],[.062,.062,-.02,.064,.032],[.115,.115,-.038,.054,.024],[.158,.155,-.05,.024,.012],[.172,.168,-.054,.004,.004]]},
 legs:[[.125,.92,.27,.49,.265,.28],[.132,.96,-.47,.55,-.6,-.49]],limb:{thigh:[.093,.13],shin:.036,top:[.75,.79],tilt:[.12,.08,.04,.01]},
 foot:{kind:'hoof',pad:.07,length:.068,wide:.044},
 tail:[['tip',.012,1.03,-.79,1.0,-.79,16],['tip',.05,1.12,-.8,1.03,-.755,16],['tail',.056,1.2,-.77,1.06,-.71,mix(14,15,.5)],['tail',.07,1.24,-.73,.99,-.68,mix(14,0,.4)]],
 torso:[
  [.115,1.25,-.68,.88,-.65],[.195,1.29,-.61,.74,-.6],[.236,1.3,-.51,.68,-.51],[.247,1.293,-.4,.655,-.4],[.243,1.275,-.28,.635,-.27],[.24,1.26,-.15,.605,-.14],[.243,1.255,-.02,.575,-.01],
  [.245,1.262,.1,.558,.11],[.237,1.277,.205,.562,.23],[.213,1.29,.295,.605,.34],[.183,1.32,.37,.71,.44],[.151,1.385,.43,.855,.52],[.127,1.47,.485,1.0,.58],[.118,1.56,.535,1.13,.63]
 ],
 face:[
  ['scruff',.12,1.645,.58,1.24,.675,mix(17,1,.35)],['cheek',.13,1.705,.63,1.31,.72,mix(17,1,.7)],['cheek',.136,1.725,.69,1.345,.775,1],['cheek',.129,1.705,.755,1.36,.835,1],
  ['cheek',.107,1.64,.825,1.365,.895,1],['muzzle',.082,1.565,.9,1.365,.955,1],['muzzle',.071,1.515,.96,1.365,1.005,1],['nose',.066,1.478,1.01,1.37,1.035,1],['nose',.047,1.45,1.035,1.385,1.045,1]
 ],
 chin:[[.77,.08,1.402,1.352],[.85,.066,1.398,1.348],[.92,.052,1.393,1.35],[.975,.042,1.39,1.355],[.995,.02,1.388,1.366]],nose:[1.43,1.044,.038,.028],blend:[.17,.045,1.62]
}
const shapes={sheep:'sheep',blackface:'sheep',goat:'goat',pig:'pig',spotpig:'pig',hound:'dog',collie:'dog',tabby:'cat',ginger:'cat',hare:'hare',fallow:'deer',buck:'deer'}

// Cells of a fleece. Each curl is a small dome between darker creases.
const roll=(a,b,c)=>{const v=sin(a*127.1+b*311.7+c*74.7)*43758.5453;return v-floor(v)}
function curls(x,y,z,size){
 const p=[x/size,y/size,z/size],q=p.map(floor);let near=9,next=9
 for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(let k=-1;k<2;k++){
  const a=q[0]+i,b=q[1]+j,c=q[2]+k
  const d=hypot(a+roll(a,b,c)-p[0],b+roll(b,c,a)-p[1],c+roll(c,a,b)-p[2])
  if(d<near){next=near;near=d}else if(d<next)next=d
 }
 return sat((next-near)*1.5)**.55
}
// Where the wool stops: at the knees, on the face and behind the ears.
const fleece=(x,y,z)=>max(sat((y-.36)*9)*sat((.73-z+(1.12-y)*.25)*13),sat((y-1.175)*26)*sat((.83-z)*16))

// Two round nostrils on the flat disc at the end of a pig.
function snout(m,y,z,w,h,c){
 const form=(u,v)=>{const a=u*TAU,k=1+.05*cos(2*a);return [w*k*v*sin(a),y+h*k*v*cos(a),z+.018*(1-v**5)+.006*cos(a)*v]}
 surface(m,28,9,form,(u,v)=>shade(c,.9+.16*v),leather,{closed:true})
 band(m,Array.from({length:29},(_,i)=>{const [a,b,d]=form(i/28,.9);return [a,b,d+.006]}),.009,shade(c,1.1),leather,6)
 for(const s of sides)surface(m,14,4,(u,v)=>{const a=u*TAU;return [s*(w*.36+w*.19*v*sin(a)),y+h*.02+h*.34*v*cos(a),z+.021+.003*v]},(u,v)=>hue('2b151b',c,.35*v*v),ink,{closed:true,flip:s})
}
// Antlers and horns grow from a burr and lose width towards every point.
function branch(m,path,c,tip){
 m.tube(path,c,leather,9)
 const [a,b]=[path.at(-2),path.at(-1)]
 m.tube([a.map((v,i)=>i<3?v*.55+b[i]*.45:v*.62),b.map((v,i)=>i<3?v:v*1.05)],tip,leather,7)
}
export function farmyard(kind,far=false){
 const [coat,mark,pale,iris,claw]=looks[kind],type=shapes[kind],plan=plans[type],wool=type==='sheep',black=kind==='blackface'
 const face=black?pale:kind==='sheep'?'e6cfae':coat
 const [ey,ez,turn,er,axis,pitch]=plan.look
 // Patches with an uneven border, never the same on both flanks.
 const patch=(x,y,z,s=.7)=>sat((sin(z*5.7+x*3.4+s)*cos(y*5.3-z*2.7+x*6.2)+.13*sin(z*19+y*13)-.1)*8)
 const stripes=(x,y,z)=>sat((cos(z*33+sin(y*15+x*5)*1.3)-.35)*3)*sat((y-.45)*5)
 const cfg={...plan,iris,soft:true,levels:far?1:2,toe:type==='cat'?hue(coat,pale,.45):type==='hare'?pale:hue(coat,pale,kind==='hound'?.8:.7),
  foot:{...plan.foot,horn:claw},
  eye:a=>{const [x,y,z]=a.skin([0,ey,ez],turn);return [x-.35*er,y,z,er,axis,pitch]},
  sculpt:wool?v=>{
   const [x,y,z]=v.pos,k=fleece(x,y,z);if(k<=0)return
   const bump=(curls(x,y,z,.105)*.044+(z>.6?.02:0))*k,r=hypot(x,y-.75)||1
   v.pos=[x+x/r*bump,y+(y-.75)/r*bump,z+(z<-.55?-bump*.7:0)]
  }:undefined,
  paint(g,{x,y,z,nx,ny,nz}){
   if(wool){
    const k=fleece(x,y,z)
    if(g==='paw')return [claw,leather]
    if(g==='ear')return hue(face,'d98f7c',.4)
    const deep=curls(x,y,z,.105),skin=g==='muzzle'||g==='nose'?hue(face,black?'1f1a1e':'d9a184',.35):face
    const grime=sat((.62-y)*2.2)*.35
    return hue(skin,hue(hue(mark,coat,.25+.75*deep),'8d7355',grime),sat(k*1.6))
   }
   let c=coatline(coat,mark,ny)
   const roof=sat(-ny*1.6-.3)
   switch(kind){
    case 'goat':c=hue(coat,mark,max(patch(x,y,z,2.1),g==='cheek'?sat((abs(x)-.055)*22)*.9:0));break
    case 'pig':c=hue(coat,mark,.3*sat(-ny)+.16*sat(sin(z*7+y*4)));break
    case 'spotpig':c=hue(coat,mark,z>.1&&z<.42?.95*sat((y-.3)*9):patch(x,y,z,4.3)*sat(.6-z));break
    // A saddle on a tricolour hound; a collie wears its white like a shirt.
    case 'hound':c=hue(hue(coat,mark,sat((y-.74+.06*sin(z*13))*8)*sat((.34-z)*7)),pale,sat(roof*1.4+sat((z-.3)*5)*sat((.8-y)*5)));break
    case 'collie':c=hue(coat,pale,sat(roof*1.2+fall(z-.42-.12*(y-.7),.11)*1.35));break
    case 'tabby':case 'ginger':c=hue(hue(coat,pale,roof*.9),mark,stripes(x,y,z)*.8*(1-roof));break
    case 'hare':c=hue(hue(coat,mark,.35*sat(sin(z*41+y*27)*sin(x*37-y*31))),pale,sat(roof*1.4));break
    case 'fallow':c=hue(hue(c,pale,sat(roof*1.5)),pale,.9*sat((cos(z*27+1)*cos(y*31+z*6)-.72)*7)*sat((y-.98)*9)*sat((.2-z)*7));break
    case 'buck':c=hue(hue(c,pale,roof),mark,sat((z-.36)*5)*sat((1.5-y)*3)*.75)
   }
   switch(g){
    case 'paw':return type==='deer'||type==='goat'||type==='pig'?[claw,leather]:kind==='hare'?hue(coat,pale,.5):type==='cat'?hue(coat,pale,.6):pale
    case 'cuff':return type==='pig'?hue(coat,mark,kind==='pig'?.35:.1):type==='deer'?hue(coat,mark,.35):type==='goat'?mark:hue(coat,pale,.75)
    case 'leg':return type==='dog'?hue(c,pale,sat((.62-y)*4)):type==='goat'?hue(c,mark,sat((.5-y)*4)):type==='deer'?hue(c,mark,sat((.6-y)*2)*.4):type==='cat'?hue(c,mark,.5*sat((cos(y*41)-.4)*3)):c
    case 'ear':return hue(pale,'dc8f7d',type==='pig'?.55:.42)
    case 'rim':return type==='pig'?hue(coat,mark,.4):hue(coat,mark,.45)
    case 'tuft':return kind==='hare'?'2c2224':type==='pig'?hue(coat,mark,.45):hue(coat,mark,.7)
    case 'tip':return kind==='tabby'?mark:type==='deer'?hue(coat,pale,sat(ny<.2?.9:.15)):kind==='goat'?mark:pale
    case 'tail':return type==='cat'?hue(c,mark,sat((cos(y*32+z*11)-.35)*3)*.8):type==='deer'?hue(c,pale,.8*sat(-ny)):c
    case 'cheek':{
     const eye=fall(hypot(y-ey,z-ez)-er*1.6,er*.7)
     if(type==='cat'){
      const line=sat((cos(x*66)-.1)*3)*sat((y-1.1)*14),bar=sat((abs(x)-.13)*20)*(fall(y-1.0-.35*(z-.7),.011)+fall(y-.95-.3*(z-.7),.011))
      return hue(hue(hue(coat,pale,sat((1.0-y)*7)+.6*eye),mark,sat(line*.75+bar*.8)),pale,sat(roof))
     }
     if(type==='deer')return hue(hue(c,pale,sat(roof+.75*eye+sat((1.47-y)*7)*.7)),mark,.5*sat((y-1.66)*14))
     if(type==='hare')return hue(c,pale,sat(.85*eye+sat((.78-y)*9)))
     if(kind==='hound'||kind==='collie'){const blaze=sat(1.5-abs(x)*(kind==='collie'?34:42))*sat((z-.6)*9);return hue(kind==='collie'?coat:hue(coat,mark,.25*sat((y-1.1)*8)),pale,sat(blaze+roof+sat((1.0-y)*7)))}
     return c
    }
    case 'muzzle':case 'nose':
     if(type==='dog')return hue(pale,coat,.12*sat(ny)+.25*sat((abs(x)-.07)*12)*(kind==='hound'?1:0))
     if(type==='cat')return hue(pale,coat,sat((y-.975)*14)*.85)
     if(type==='deer')return hue(hue(coat,mark,.4*sat(ny+.2)),pale,sat(.9*sat(-ny*2)+fall(z-1.0,.03)*sat((1.46-y)*20)))
     if(type==='pig')return hue(kind==='spotpig'?coat:c,mark,kind==='pig'?.18:0)
     if(type==='hare')return hue(coat,pale,sat((.8-y)*12))
     return hue(c,pale,.6)
   }
   return c
  },
  dress(a){
   const [ny,nz,nw,nh]=plan.nose||[]
   a.attach(1,m=>{
    if(type==='pig')snout(m,.588,1.122,.106,.082,hue(coat,mark,.35))
    else muzzle(m,ny,nz,nw,nh,{sheep:hue(face,'8a5a4c',black?.1:.5),goat:'6a4238',dog:'211b20',cat:'d98078',hare:'c98474',deer:'2a2024'}[type],type!=='dog'&&type!=='deer')
    if(type==='cat'||type==='hare'){
     const [py,pz]=type==='cat'?[.948,.862]:[.756,.795],w=type==='cat'?1:.72
     for(const s of sides){
      m.tube([[s*.012,py+.004,pz+.022,.018*w],[s*.036*w,py,pz+.018,.027*w],[s*.07*w,py-.006,pz-.012,.02*w],[s*.09*w,py-.01,pz-.045,.005]],pale,hair,9,.85)
      for(let i=0;i<4;i++)band(m,[[s*.05*w,py-.002-i*.006,pz+.022],[s*(.13+i*.006)*w,py+.02-i*.016,pz+.012],[s*(.21+i*.008)*w,py+.012-i*.034,pz-.03,.2]],.0018,'fffaf0',hair,4)
     }
    }
    if(kind==='goat'){
     for(const s of sides)branch(m,[[s*.05,1.43,.7,.034],[s*.066,1.52,.665,.031],[s*.085,1.61,.6,.025],[s*.105,1.67,.51,.017],[s*.12,1.685,.43,.004]],'7c6a58','3b302c')
     for(let i=0;i<7;i++){const x=(i-3)*.014;tuft(m,[[x,1.075,.94-abs(x),.022],[x*1.3,1.0,.955-abs(x),.028],[x*1.1,.91+.012*(i%3),.945,.018],[x*.8,.85+.02*(i%3),.925,.002]],i%2?pale:hue(pale,mark,.2),[0,0,1])}
     for(let i=0;i<7;i++){const x=(i%3-1)*.034;tuft(m,[[x,1.44,.69+.012*(i%3),.026],[x*1.3,1.45,.75,.034],[x*1.3,1.4,.81+.008*i,.025],[x*1.1,1.34-.012*(i%4),.845,.002]],hue(mark,coat,.15*(i%3)),[0,.5,.8])}
    }
    if(kind==='buck')for(const s of sides){
     const c='8a6a4a',t='efe0c2'
     m.tube([[s*.052,1.69,.69,.04],[s*.058,1.715,.685,.044],[s*.062,1.73,.68,.034]],hue(c,'4a3527',.4),leather,10)
     branch(m,[[s*.058,1.71,.685,.032],[s*.13,1.83,.63,.029],[s*.25,1.97,.55,.026],[s*.34,2.13,.52,.022],[s*.36,2.29,.55,.016],[s*.33,2.41,.6,.003]],c,t)
     branch(m,[[s*.075,1.75,.665,.024],[s*.1,1.79,.77,.021],[s*.115,1.87,.87,.014],[s*.112,1.95,.91,.003]],c,t)
     branch(m,[[s*.21,1.93,.575,.023],[s*.25,1.99,.68,.019],[s*.27,2.09,.76,.012],[s*.265,2.17,.785,.003]],c,t)
     branch(m,[[s*.32,2.09,.525,.02],[s*.41,2.18,.5,.016],[s*.48,2.3,.5,.01],[s*.5,2.38,.51,.003]],c,t)
     branch(m,[[s*.355,2.24,.54,.016],[s*.31,2.33,.49,.012],[s*.285,2.43,.47,.003]],c,t)
    }
   })
   if(plan.chin)mandible(a,{rows:plan.chin,skin:wool?face:type==='goat'||type==='cat'||type==='dog'||type==='hare'?pale:type==='deer'?hue(pale,coat,.45):coat,tongue:'d96a72',teeth:type==='dog'?[[.045,.962,.965,.026,.009]]:[],upper:type==='dog'?[[.055,.985,.985,-.034,.01]]:type==='cat'?[[.028,.94,.868,-.022,.006]]:[]})
   if(type==='pig')a.attach(14,m=>{
    // One and a half turns of tail.
    m.tube(Array.from({length:22},(_,i)=>{const k=i/21,t=k*TAU*1.55;return [.052*sin(t)*sat(k*4),.815+.05*(1-cos(t))*sat(k*3)-.02*k,-.735-.115*k,.021*(1-.72*k)]}),kind==='pig'?coat:hue(coat,mark,.2),leather,8)
   })
   if(type==='dog'){
    const at=(t,g=0)=>{const z=.545-.05*cos(t),p=a.skin([0,.96,z],t);return [p[0]+sin(t)*(.012+g),p[1]+cos(t)*(.012+g),z]}
    if(kind==='collie')a.attach(17,m=>{
     // A shirt front that hides the collar and hangs over the chest.
     for(let j=0;j<6;j++)for(let i=0;i<19;i++){const t=(i-9+(j%2)*.5)*.21,z=.56-j*.04,p=a.skin([0,.86,z],Math.PI-t),n=[sin(Math.PI-t),cos(Math.PI-t)];tuft(m,[[p[0]-n[0]*.02,p[1]-n[1]*.02,z,.026],[p[0]+n[0]*.02,p[1]+n[1]*.02-.05,z+.01,.03],[p[0]+n[0]*.03,p[1]+n[1]*.02-.12,z-.01,.021],[p[0]+n[0]*.015,p[1]+n[1]*.01-.19-.012*(i%3),z-.03,.002]],hue(pale,'cfc3b4',.25*((i*7+j*3)%4)),[n[0],n[1],.4])}
    })
    else a.attach(17,m=>{
     band(m,Array.from({length:33},(_,i)=>at(i/32*TAU)),.017,'8c2f2a',leather)
     for(let i=0;i<8;i++){const [x,y,z]=at((i+.5)/8*TAU,.012);stud(m,x,y,z,.009,gold)}
     const [,y,z]=at(Math.PI,.016);m.tube([[0,y+.012,z+.01,.006],[0,y-.012,z+.014,.026],[0,y-.034,z+.012,.026],[0,y-.05,z+.01,.006]],gold,metal,12)
    })
    // Feathering down the tail.
    a.attach(16,m=>{for(let i=0;i<(kind==='collie'?13:5);i++){const k=i/12,s=i%2?1:-1;tuft(m,[[s*.02,1.02+.2*k,-.87,.03],[s*.036,1.0+.2*k,-.93,.04],[s*.03,.96+.21*k,-1.0-.02*k,.028],[s*.016,.94+.22*k,-1.05,.002]],k>.55?pale:hue(coat,mark,.2),[0,0,-1])}})
   }
   if(type==='cat')a.attach(1,m=>{for(const s of sides)for(let i=0;i<3;i++)tuft(m,[[s*.165,.99-i*.035,.69-i*.012,.022],[s*.21,.965-i*.04,.65,.036],[s*(.236-i*.006),.93-i*.045,.6,.024],[s*(.246-i*.01),.895-i*.045,.555,.002]],i%2?hue(pale,coat,.5):hue(coat,mark,.25),[s,0,.3])})
   if(kind==='ginger')a.attach(17,m=>{
    const at=t=>{const z=.495-.04*cos(t),p=a.skin([0,.94,z],t);return [p[0]+sin(t)*.01,p[1]+cos(t)*.01,z]}
    band(m,Array.from({length:29},(_,i)=>at(i/28*TAU)),.011,'3a6f8f',leather);const [,y,z]=at(Math.PI);m.tube([[0,y+.006,z+.012,.004],[0,y-.01,z+.018,.017],[0,y-.024,z+.018,.018],[0,y-.036,z+.016,.004]],gold,metal,10)
   })
   if(kind==='hare')a.attach(14,m=>{for(let i=0;i<11;i++){const t=i*2.4,r=.02+.018*(i%3);tuft(m,[[sin(t)*r,.62+cos(t)*r,-.66,.03],[sin(t)*r*2,.63+cos(t)*r*2,-.7,.036],[sin(t)*r*2.6,.65+cos(t)*r*2.6,-.735,.002]],i%4?'fffaf0':hue(pale,mark,.3),[0,0,-1])}})
   if(kind==='buck')a.attach(17,m=>{
    // The autumn mane hangs from the throat.
    for(let j=0;j<7;j++)for(let i=0;i<17;i++){const t=(i-8+(j%2)*.5)*.19,z=.63-j*.04,p=a.skin([0,1.18-j*.02,z],Math.PI-t),n=[sin(Math.PI-t),cos(Math.PI-t)];tuft(m,[[p[0]-n[0]*.02,p[1]-n[1]*.02,z,.024],[p[0]+n[0]*.02,p[1]+n[1]*.02-.05,z+.015,.028],[p[0]+n[0]*.03,p[1]+n[1]*.03-.13,z,.02],[p[0]+n[0]*.015,p[1]+n[1]*.02-.2-.014*(i%3),z-.02,.002]],hue(mark,coat,.12*(i%4)),[n[0],n[1],.4])}
   })
  }
 }
 return fourfoot(kind,cfg)
}
