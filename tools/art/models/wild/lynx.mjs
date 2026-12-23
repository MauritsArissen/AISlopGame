// Cats: a long back slung between two high shoulder blades, a short deep
// skull and a tail that balances every step.
import {fourfoot,mandible,tuft,muzzle,mix,sat,fall,sides,coatline,hue,band,ink,cream,leather,hair,ease,TAU} from './fourfoot.mjs'
import {metal,gold} from '../people/sculpt.mjs'
const {cos,sin,abs}=Math
const coats={
 // Coat, back, chest, iris, markings
 ridge:['c99a62','7c5134','f7e3bd','9fe26a','3b2726'],
 gloam:['3c3550','1c1830','8a7ba6','ffd84a','17132a'],
 sabre:['d8b27a','8f5a35','fff0cf','56d3e8','5c3527'],
 snowlynx:['dfe6ea','93a3b8','ffffff','62d8f2','45506b'],
 jungle:['e08a35','a4471f','ffe9c2','a6ef5c','2a1a20'],
 regent:['f0e2c8','b98d63','fffaf0','ff9f3a','7a4a2f']
}
const plan={
 root:.76,head:[.91,.72],neck:[.8,.46],scruff:11,
 eye:[.137,1.03,.908,.046,.62,.26],
 ear:{at:[.155,1.135,.71],axis:.55,shape:[[.026,.016,-.02,.086,.052],[.05,.06,-.026,.088,.046],[.072,.1,-.024,.062,.034],[.084,.13,-.018,.022,.012],[.087,.138,-.016,.005,.004]]},
 legs:[[.158,.74,.29,.36,.255,.3],[.158,.74,-.47,.35,-.59,-.45]],
 limb:{thigh:[.128,.16],shin:.074,top:[.46,.48],tilt:[.14,.1,.05,.016]},
 foot:{kind:'paw',pad:.085,length:.145,wide:.104,toes:4,claw:.034},
 tail:[
  ['tip',.022,.87,-1.79,.83,-1.8,16],['tip',.046,.83,-1.71,.74,-1.76,16],['tail',.05,.7,-1.63,.6,-1.7,16],
  ['tail',.049,.585,-1.5,.485,-1.53,mix(15,16,.55)],['tail',.05,.56,-1.33,.455,-1.33,15],['tail',.053,.62,-1.14,.505,-1.13,mix(14,15,.6)],
  ['tail',.06,.75,-.97,.62,-.94,14],['tail',.075,.87,-.83,.7,-.79,mix(14,0,.5)]
 ],
 torso:[
  [.115,.915,-.72,.56,-.69],[.195,.965,-.64,.44,-.63],[.243,.992,-.54,.4,-.54],[.25,.998,-.44,.42,-.44],
  [.23,.98,-.32,.48,-.31],[.214,.95,-.19,.48,-.18],[.22,.945,-.06,.445,-.05],[.244,.975,.06,.395,.07],
  [.268,1.035,.17,.355,.17],[.278,1.08,.27,.35,.3],[.262,1.082,.35,.41,.42],[.24,1.062,.42,.505,.5],
  [.225,1.052,.48,.575,.555],[.217,1.066,.54,.625,.6]
 ],
 face:[
  ['scruff',.226,1.108,.6,.668,.65,mix(17,1,.35)],['cheek',.25,1.148,.655,.695,.705,mix(17,1,.7)],
  ['cheek',.268,1.17,.73,.716,.775,1],['cheek',.263,1.156,.81,.735,.84,1],
  ['cheek',.228,1.095,.89,.752,.905,1],['muzzle',.175,1.0,.955,.764,.962,1],
  ['muzzle',.15,.946,1.018,.776,1.02,1],['nose',.121,.92,1.066,.794,1.062,1],['nose',.075,.89,1.09,.824,1.086,1]
 ],
 jaw:[.79,.76],blend:[.2,.04,1.11]
}
// Rosettes, bars and shadows, by the light of the coat they sit on.
const marks={
 ridge:(x,y,z)=>sat((cos(z*31+y*9)*cos(y*37-z*7+x*9)-.42)*5),
 snowlynx:(x,y,z)=>sat((cos(z*31+y*9)*cos(y*37-z*7+x*9)-.42)*5),
 jungle:(x,y,z)=>sat((cos(z*27+sin(y*13+x*4)*1.5)-.55)*4)*sat((y-.46)*6),
 gloam:(x,y,z)=>.5*sat((cos(z*25+y*21)*cos(y*31-z*11)-.3)*4),
 sabre:(x,y,z)=>.6*sat((cos(z*21+sin(y*9)*1.3)-.6)*4)*sat((y-.7)*6),
 regent:(x,y,z)=>.6*sat((cos(z*27+sin(y*13+x*4)*1.5)-.55)*4)*sat((y-.5)*6)
}
export function lynx(kind){
 const [coat,mantle,pale,iris,mark]=coats[kind],fanged=['sabre','regent'].includes(kind)
 const bob=kind==='snowlynx',broad=kind==='regent'
 const cfg={...plan,iris,levels:2,toe:hue(coat,pale,.35),foot:{...plan.foot,horn:'e9dcc4',claw:.04},
  tail:bob?[['tip',.02,1.02,-.93,.97,-.94,16],['tip',.06,1.01,-.89,.86,-.91,16],['tail',.074,.99,-.83,.77,-.83,mix(14,15,.5)],['tail',.082,.95,-.77,.68,-.74,mix(14,0,.4)]]:plan.tail,
  brow:m=>tuft(m,[[-.06,.02,-.02,.004],[0,.045,.006,.016],[.07,.056,-.03,.013],[.1,.06,-.06,.001]],hue(mantle,mark,.4)),
  paint(g,{x,y,z,nx,ny,nz}){
   const c=coatline(coat,mantle,ny),stripe=marks[kind](x,y,z)
   switch(g){
    case 'flank':return hue(hue(c,pale,sat(-ny*1.7-.35)),mark,stripe*.85*sat(ny+1))
    case 'leg':return hue(hue(coat,mantle,sat(.9-1.4*y)*.4),mark,stripe*.7)
    case 'cuff':return hue(coat,pale,.3)
    case 'paw':return hue(coat,pale,.45)
    case 'ear':return hue(pale,'d98f78',.45)
    case 'rim':return hue(mantle,mark,.4)
    case 'tuft':case 'tip':return mark
    case 'tail':return hue(c,mark,sat((cos(z*26+y*17)-.45)*4)*.9)
    case 'scruff':return hue(hue(c,pale,sat(-ny*1.3+nz*.75-.12)),mark,stripe*.6*sat(ny+.5))
    case 'cheek':{
     const roof=sat(-ny*3-1.7)*sat((z-.78)*14)
     // Bars on the crown, a pale ring round a dark eye and a tear line.
     const line=sat((cos(x*58)-.1)*3)*sat((z-.66)*9)*sat((y-1.04)*14)
     const d=Math.hypot(abs(x)-.137,(y-1.028)*1.1),ring=fall(d-.082,.02)*sat((z-.8)*9),lid=sat((.062-d)*60)*sat((z-.8)*9)
     const tear=fall(abs(x)-.092-.35*(y-.95),.011)*sat((1.0-y)*24)*sat((z-.84)*14)
     const bar=(fall(y-.985+.5*(abs(x)-.2),.011)+fall(y-.935+.55*(abs(x)-.2),.011))*sat((abs(x)-.17)*20)
     const chin=sat((.9-y)*9)
     return hue(hue(hue(hue(c,mantle,.3*sat((y-1.05)*7)),pale,sat(chin+ring*.9)),mark,sat(line*.8+lid*.85+tear+bar*.8)),'6a2530',roof)
    }
    case 'muzzle':case 'nose':{
     const bridge=sat((y-.86)*12),tear=fall(abs(x)-.086,.01)*sat((y-.86)*30)
     return hue(hue(hue(hue(pale,coat,.12),hue(coat,mantle,.3),bridge),mark,sat(tear*.8+.5*fall(y-.835,.012)*sat((.2-z+.9)*9))),'6a2530',sat(-ny*3-1.7))
    }
   }
   return c
  },
  dress(a){
   a.attach(1,m=>{
    muzzle(m,.872,1.074,.064,.041,kind==='gloam'?'2a1c2a':'a3524a',true)
    for(const s of sides){
     for(let i=0;i<4;i++)tuft(m,[[s*.185,.98-i*.05,.86-i*.012,.03],[s*.25,.95-i*.055,.78,.056],[s*(.302-i*.008),.905-i*.06,.68,.044],[s*(.33-i*.015),.84-i*.062,.575,.002]],i%2?hue(pale,coat,.4):hue(coat,mark,.25),[s*.9,0,.4])
     // Round whisker pads with a few stiff hairs.
     m.tube([[s*.036,.838,1.042,.038],[s*.076,.834,1.036,.048],[s*.124,.826,.99,.038],[s*.155,.818,.935,.012]],pale,hair,10,.8)
     for(let i=0;i<4;i++)band(m,[[s*.105,.838-i*.014,1.03],[s*(.23+i*.01),.852-i*.03,1.03],[s*(.35+i*.01),.832-i*.055,.98,.25]],.003,'fffaf0',hair,4)
     band(m,[[s*.145,.77,.965],[s*.112,.78,1.036],[s*.05,.798,1.075],[0,.82,1.09]],.006,'2a171d',ink)
    }
   })
   mandible(a,{rows:[[.77,.182,.733,.63],[.86,.162,.746,.642],[.94,.131,.758,.66],[1.01,.102,.77,.682],[1.055,.062,.775,.706]],skin:pale,tongue:'d8606a',
    teeth:[[.062,.768,1.014,.058,.015],[.03,.772,1.042,.02,.01],[.082,.762,.95,.024,.013]],
    upper:fanged?[[.084,.8,1.03,-.3,.032,.02],[.03,.795,1.058,-.02,.01]]:[[.076,.794,1.03,-.078,.019],[.03,.795,1.058,-.02,.01],[.098,.782,.955,-.026,.014]]})
   a.attach(17,m=>{
    const long=broad?1.75:bob?1.35:1
    for(const s of [0,-1,1])for(let i=0;i<(broad?5:3);i++)
     tuft(m,[[s*(.06+i*.022),.74+i*.05,.575-i*.02,.05],[s*(.085+i*.03),.67+i*.05,.6-i*.03,.055],[s*(.085+i*.035),.58+i*.055-.05*(long-1),.585-i*.03,.04],[s*(.07+i*.04),.52+i*.06-.13*(long-1),.55-i*.03,.002]],hue(pale,coat,.18*i),[s*.5,-.2,.9])
    if(broad)for(const s of sides)for(let i=0;i<7;i++){
     // The regent's ruff frames the face like a standing collar.
     const t=-.5+i*.42
     tuft(m,[[s*.16*cos(t),.87+.19*sin(t),.6,.05],[s*.26*cos(t),.89+.27*sin(t),.56,.07],[s*.35*cos(t),.89+.36*sin(t),.47,.05],[s*.41*cos(t),.87+.43*sin(t),.36,.002]],i%2?mantle:hue(coat,mantle,.45),[0,.2,1])
    }
   })
   if(bob)a.attach(1,m=>{for(const s of sides)tuft(m,[[s*.236,1.245,.69,.014],[s*.25,1.33,.68,.018],[s*.258,1.42,.66,.001]],mark)})
   if(kind==='regent')a.attach(1,m=>{
    band(m,[[-.2,1.15,.8],[-.1,1.165,.845],[0,1.13,.885],[.1,1.165,.845],[.2,1.15,.8]],.015,gold,metal)
    m.tube([[0,1.12,.892,.026],[0,1.15,.905,.026],[0,1.21,.895,.002]],'5fe3d2',metal,5)
   })
  }
 }
 if(broad)cfg.blend=[.2,.04,1.25]
 return fourfoot(kind,cfg)
}
