// The restless dead. Every bone is turned to its own profile and hangs on
// the joint that moved it in life. What is left of the uniform follows.
import {TAU,PI,T,X,Y,Z,S,chain} from '../../render/math.mjs'
import {surface,spline,hue,shade,lock,band,stud,hair,leather,ink,cream,metal,fabric,gold} from '../people/sculpt.mjs'
import {arc,mix,sat,fall,steps,Creature,trunk,tuft} from './sculpt.mjs'
import {mandible,sides} from './fourfoot.mjs'
import {dome,hanging,strap,wraps} from './brute.mjs'
import {jewel} from '../people/insignia.mjs'
const {cos,sin,abs,max,min}=Math
const looks={
 // Bone, stain, light in the skull, cloth, trim, steel, leather
 squire:['e2d3ae','8a6a45','8ff0c8','7a2f35','c9a052','8f979c','4a3026'],
 oarsman:['c9d2b4','4f7568','7affd6','2f4f6a','8fb8b0','7a8a7c','3c3a34'],
 halfgone:['eadfc2','8a6a5a','ff8a5a','4a3a86','e0b455','a9b4c4','43292e']
}
const spreadArm=.42,U=.31,L=.31,hipY=.98
const shoulder=s=>[s*.225,1.47,-.01]
const armAt=s=>chain(T(...shoulder(s)),Z(s*spreadArm))
const armPoint=(s,d)=>{const [x,y,z]=shoulder(s);return [x+s*sin(spreadArm)*d,y-cos(spreadArm)*d,z]}
// A long bone: a waist in the shaft and two knuckles at each end.
function bone(m,a,b,r,c,stain,{knob=1.75,flat=.92}={}){
 const at=k=>a.map((p,i)=>p+(b[i]-p)*k)
 m.tube([[...at(-.035),r*knob*.5],[...at(.02),r*knob],[...at(.09),r*1.25],[...at(.3),r*.86],[...at(.62),r*.8],[...at(.88),r*1.15],[...at(.97),r*knob*.95],[...at(1.03),r*knob*.45]],c,leather,9,flat)
 for(const k of [.02,.96]){const [x,y,z]=at(k);for(const s of sides)m.tube([[x+s*r*1.1,y+r*.9,z,r*.4],[x+s*r*1.25,y,z+r*.2,r*.95],[x+s*r*1.1,y-r*.9,z,r*.4]],hue(c,stain,.12),leather,7)}
}
function sword(m,steel,trim,wrap,fine){
 m.tube([[0,0,-.13,.018],[0,0,-.1,.026],[0,0,-.075,.014],[0,0,.06,.0145]],wrap,leather,8)
 m.tube([[0,0,-.12,.03],[0,0,-.15,.022]],trim,metal,8)
 m.tube([[0,-.13,.055,.012],[0,-.06,.07,.019],[0,0,.072,.024],[0,.06,.07,.019],[0,.13,.055,.012]],trim,metal,7)
 const notch=k=>(fine?.0:.012)*max(0,sin(k*37)*sin(k*13+1))
 for(const f of [1,-1])surface(m,4,22,(u,v)=>{
  const w=(.04-.012*v)*(v>.86?Math.sqrt(max(0,(1-v)/.14)):1)+.001,k=u*2-1
  return [f*.011*(1-k*k)*(1-v*.5)*(abs(k)<.3?.62:1),k*(w-(abs(k)>.9?notch(v):0)),.08+.82*v]
 },(u,v)=>hue(hue(steel,'f4f6f4',.35*(1-abs(u*2-1))),'7a4a2c',fine?.05:.45*sat(sin(v*31+u*7)*cos(v*11)*1.6-.3)),metal,{flip:f})
}
function shield(m,cloth,trim,steel,kind){
 const h=.36,w=.27,form=(u,v)=>{
  const k=u*2-1,y=1-2*v,side=v<.45?1:Math.sqrt(max(0,1-((v-.45)/.56)**2))
  return [k*w*side,y*h*(1-.06*k*k*(v<.5?1:0)),.07*(1-k*k*side*side)*(1-.4*v)]
 }
 surface(m,14,16,form,(u,v)=>{
  const k=u*2-1,quarter=(k>0)===(v<.42),worn=sat(sin(u*41+v*7)*cos(v*37-u*9)*2-1)
  return shade(hue(hue(quarter?cloth:'d8c79c',steel,.7*worn),'3a2620',.25*sat(v*1.6-.8)),.92+.08*sin(v*51))
 },leather,{flip:-1})
 surface(m,10,12,(u,v)=>{const p=form(u,v);return [p[0],p[1],p[2]-.02]},'5a3b28',leather)
 const rim=steps(41,t=>{const q=t*4;return q<1?form(q,0):q<2?form(1,q-1):q<3?form(3-q,1):form(0,4-q)})
 band(m,rim,.017,trim,metal);for(let i=1;i<20;i++){const [x,y,z]=rim[i*2];stud(m,x*.93,y*.95,z+.006,.012,steel)}
 surface(m,14,5,(u,v)=>{const t=u*TAU,k=v*PI*.5;return [.07*sin(t)*sin(k),.05+.07*cos(t)*sin(k),.06+.055*cos(k)]},steel,metal,{closed:true,flip:-1})
 if(kind==='halfgone')jewel(m,0,.05,.115,.03,'ff5a4a')
}
function oar(m,wood,stain){
 m.tube([[0,0,-.5,.02],[0,0,-.1,.022],[0,0,.5,.02],[0,0,.72,.026]],wood,leather,8)
 for(const f of [1,-1])surface(m,8,10,(u,v)=>{const k=u*2-1,w=.03+.075*sin(min(1,v*1.25)*PI*.5)*(v>.93?.88:1);return [f*.016*(1-k*k*.7),k*w+(v>.86&&k>.2?-.03:0),.68+.48*v]},(u,v)=>hue(wood,stain,sat(.2+.5*v+.3*sin(u*23+v*9))),leather,{flip:f})
 for(let i=0;i<5;i++){const t=i*1.9;m.tube([[.016*(i%2?1:-1),.05*sin(t),.78+.07*i,.02],[.034*(i%2?1:-1),.052*sin(t),.78+.07*i,.011]],'dfd6c0',leather,7)}
}
export function restless(kind){
 const [ivory,stain,glow,cloth,trim,steel,hide]=looks[kind],sea=kind==='oarsman',lord=kind==='halfgone'
 const a=new Creature(kind),old=k=>hue(ivory,stain,k)
 // The skull is one carved shell with the sockets cut into it.
 const rows=trunk(a.c,[
  ['skull',.052,1.73,-.055,1.715,.03,1],['skull',.082,1.765,-.098,1.735,.07,1],['skull',.105,1.82,-.125,1.75,.115,1],['skull',.118,1.885,-.128,1.775,.142,1],
  ['skull',.122,1.955,-.105,1.81,.155,1],['skull',.12,2.005,-.055,1.86,.162,1],['skull',.108,2.03,.005,1.915,.158,1],['skull',.078,2.03,.06,1.965,.138,1]
 ],16)
 for(const [id,p] of Object.entries({0:[0,hipY,0],2:[0,1.12,-.05],17:[0,1.58,-.03],1:[0,1.7,-.01],20:[0,1.775,.01],15:[0,.98,.08],16:[0,.98,-.08],18:[0,1.9,0],19:[0,1.9,0],21:[lord||kind==='squire'?0:0,.2,0],22:[0,.7,-.1],23:[0,.5,-.1]}))a.joint(+id,...p)
 const hip=s=>[s*.115,.93,0],knee=s=>[s*.135,.52,.035],ankle=s=>[s*.14,.09,-.02]
 for(const [i,s] of sides.entries()){
  a.joint(3+3*i,...armPoint(s,0));a.joint(4+3*i,...armPoint(s,U));a.joint(5+3*i,...armPoint(s,U+L))
  a.joint(9+3*i,...hip(s));a.joint(10+3*i,...knee(s));a.joint(11+3*i,...ankle(s))
 }
 a.attach(1,m=>{
  for(const s of sides){
   m.tube([[s*.047,1.888,.118,.03],[s*.048,1.89,.142,.026]],'150c12',ink,12)
   m.tube([[s*.047,1.888,.128,.006],[s*.047,1.888,.146,.0145],[s*.047,1.888,.154,.004]],glow,-2,8)
   // Cheekbones spring from the jaw to the brow.
   m.tube([[s*.1,1.855,.02,.013],[s*.115,1.848,.07,.016],[s*.094,1.845,.122,.017],[s*.056,1.832,.148,.013]],old(.1),leather,7)
   lock(m,[[s*.012,1.93,.16,.01],[s*.05,1.934,.163,.017],[s*.096,1.918,.13,.013],[s*.112,1.89,.095,.004]],old(.05),[0,0,1],leather)
  }
  m.tube([[0,1.872,.156,.008],[0,1.852,.166,.017],[0,1.835,.162,.01]],'1b1016',ink,7,.6)
  for(let i=0;i<8;i++){const x=(i-3.5)*.0165;if(i===5&&!lord)continue;m.tube([[x,1.806,.15-x*x*4,.0085],[x,1.782,.153-x*x*4,.0078],[x,1.768,.151-x*x*4,.005]],old(.12),leather,5)}
 })
 mandible(a,{rows:[[0,.1,1.79,1.752],[.06,.09,1.772,1.725],[.105,.07,1.765,1.71],[.14,.045,1.762,1.708],[.155,.02,1.76,1.72]],skin:old(.1),mat:leather,gum:old(.4),tongue:null,teeth:steps(4,k=>[.008+.017*k*3,1.765,.15-.022*k*k*1.6,.026,.0075]),fang:old(.15)})
 a.attach(17,m=>{for(let i=0;i<4;i++){const y=1.57+i*.038;m.tube([[0,y-.016,-.035+.006*i,.024],[0,y,-.035+.006*i,.031],[0,y+.016,-.035+.006*i,.024]],old(.15),leather,8);m.tube([[0,y,-.055,.014],[0,y-.012,-.1,.004]],old(.25),leather,5)}})
 a.attach(2,m=>{
  // Spine, twelve pairs of ribs and a breastbone.
  for(let i=0;i<9;i++){const y=1.1+i*.052,z=-.075-.03*sin(i*.38);m.tube([[0,y-.02,z,.026],[0,y,z,.036],[0,y+.02,z,.026]],old(.15+.04*(i%2)),leather,8);m.tube([[0,y,z-.02,.015],[0,y-.022,z-.075,.004]],old(.3),leather,5)}
  for(let i=0;i<7;i++)for(const s of sides){
   if(i===4&&s>0||i===6&&s<0&&!lord)continue
   const y=1.5-i*.054,w=.105+.052*sin(.5+i*.36),d=.115+.025*sin(i*.45),end=i<5?.012:.06
   m.tube([[s*.03,y+.01,-.1,.0135],[s*w*.72,y+.018,-.118,.0145],[s*w*1.06,y-.004,-.04,.0145],[s*w*1.04,y-.034,.045,.0135],[s*w*.68,y-.054,d,.0125],[s*end*2,y-.056,d+.018,.0115]],old(.08+.05*((i*3)%4)),leather,7,1.35)
  }
  lock(m,[[0,1.49,.105,.034,.012],[0,1.42,.128,.024,.012],[0,1.32,.142,.022,.012],[0,1.23,.145,.012,.008]],old(.05),[0,0,1],leather)
  for(const s of sides){m.tube([[s*.025,1.5,.105,.015],[s*.1,1.525,.085,.0135],[s*.19,1.515,.02,.017],[s*.222,1.5,-.005,.02]],old(.08),leather,7);lock(m,[[s*.13,1.5,-.125,.05,.012],[s*.14,1.42,-.145,.075,.014],[s*.115,1.32,-.142,.045,.012],[s*.1,1.26,-.13,.006,.004]],old(.12),[0,0,-1],leather)}
 })
 a.attach(0,m=>{
  for(let i=0;i<2;i++){const y=1.0+i*.05;m.tube([[0,y-.02,-.07,.028],[0,y,-.07,.038],[0,y+.02,-.07,.028]],old(.2),leather,8)}
  // The basin of the hips, open at the front.
  for(const s of sides){
   surface(m,12,7,(u,v)=>{const t=.25+u*2.3,r=.135+.045*v;return [s*sin(t)*r*1.02,.9+.13*v+.03*sin(u*PI)*v,-cos(t)*r*.82-.005]},(u,v)=>shade(old(.12),.8+.3*v),leather,{flip:s})
   surface(m,12,7,(u,v)=>{const t=.25+u*2.3,r=.125+.04*v;return [s*sin(t)*r,.9+.13*v+.03*sin(u*PI)*v,-cos(t)*r*.8-.005]},old(.45),leather,{flip:-s})
   m.tube(steps(12,k=>{const t=.25+k*2.3;return [s*sin(t)*.184,1.03+.03*sin(k*PI),-cos(t)*.148-.005,.016]}),old(.05),leather,7)
   m.tube([[s*.012,.89,.115,.017],[s*.06,.905,.11,.017],[s*.115,.93,.06,.024]],old(.1),leather,7)
  }
 })
 for(const [i,s] of sides.entries()){
  const rot=armAt(s)
  a.attach(3+3*i,m=>m.at(rot,()=>bone(m,[0,.0,0],[0,-U,0],.0205,old(.06),stain)))
  a.attach(4+3*i,m=>m.at(rot,()=>{bone(m,[s*.014,-U,.008],[s*.012,-U-L,.02],.013,old(.08),stain);bone(m,[-s*.014,-U-.01,-.012],[-s*.012,-U-L,-.016],.012,old(.14),stain)}))
  a.attach(5+3*i,m=>m.at(rot,()=>{
   const y=-U-L
   for(let j=0;j<3;j++)m.tube([[0,y-.004,(j-1)*.017,.011],[0,y-.026,(j-1)*.018,.0125],[0,y-.04,(j-1)*.019,.009]],old(.2),leather,6)
   for(let j=0;j<4;j++){const z=(j-1.5)*.021,p=[[s*.004,y-.045,z*.9],[s*.014,y-.105,z*1.15],[s*.002,y-.145,z*1.15],[-s*.034,y-.158,z*1.1],[-s*.058,y-.132,z*1.05]];for(let k=0;k<4;k++)bone(m,p[k],p[k+1],.0062-.0006*k,old(.05+.05*k),stain,{knob:1.6})}
   const t=[[0,y-.03,.026],[-s*.018,y-.07,.05],[-s*.044,y-.098,.046],[-s*.06,y-.118,.03]];for(let k=0;k<3;k++)bone(m,t[k],t[k+1],.0068,old(.08),stain,{knob:1.6})
  }))
  a.attach(9+3*i,m=>{bone(m,hip(s),knee(s),.027,old(.05),stain);m.tube([[s*.115,.93,0,.03],[s*.08,.945,0,.034],[s*.065,.95,0,.02]],old(.12),leather,9)})
  a.attach(10+3*i,m=>{const k=knee(s),e=ankle(s);bone(m,k,[e[0],e[1]+.02,e[2]],.022,old(.08),stain);bone(m,[k[0]+s*.028,k[1]-.03,k[2]-.02],[e[0]+s*.022,e[1]+.02,e[2]-.01],.0105,old(.18),stain);m.tube([[k[0],k[1]-.03,k[2]+.03,.012],[k[0],k[1]+.005,k[2]+.042,.025],[k[0],k[1]+.035,k[2]+.028,.011]],old(.02),leather,8,.7)})
  a.attach(11+3*i,m=>{
   const [x,,z]=ankle(s)
   if(sea){m.tube([[x,.075,z-.07,.02],[x,.035,z-.085,.03],[x,.01,z-.07,.014]],old(.15),leather,8)
    for(let j=0;j<4;j++){const o=(j-1.5)*.024;bone(m,[x+o*.6,.075,z],[x+o*1.5,.03,z+.1],.0095,old(.08),stain);bone(m,[x+o*1.5,.03,z+.1],[x+o*1.9,.012,z+.17-.012*j*s],.008,old(.14),stain)}}
   else{
    // Boots outlast their owners. One toe is through already.
    m.loft([[.0,.045,.08,x,z+.05],[.012,.066,.125,x,z+.052],[.045,.066,.12,x,z+.045],[.085,.056,.082,x,z+.01],[.13,.05,.056,x,z-.01],[.22,.056,.06,x,z-.008],[.3,.068,.074,x,z],[.31,.064,.07,x,z]],16,hide,leather,{shade:(c,j,n)=>shade(c,.86+.05*(j%3)+.05*sin(n*3))})
    m.tube(steps(17,t=>[x+.069*sin(t*TAU),.29+.006*sin(t*31),z+.075*cos(t*TAU),.011]),hue(hide,'c9a27a',.4),leather,6)
    band(m,[[x-.06,.12,z+.02],[x,.115,z+.062],[x+.06,.12,z+.02]],.012,hue(hide,'1a1014',.4),leather);stud(m,x+s*.03,.118,z+.058,.012,trim)
   }
  })
 }
 // The remains of a uniform -------------------------------------------------
 const cage=[[.12,.95,-.13,.95,.13],[.165,1.02,-.15,1.02,.15],[.16,1.12,-.155,1.1,.155],[.175,1.24,-.165,1.22,.17],[.185,1.38,-.17,1.35,.175],[.19,1.5,-.15,1.46,.15],[.15,1.58,-.1,1.54,.1]]
 const wear={torso:cage}
 a.attach(0,m=>{strap(m,wear,1,.028,hide,{grow:.014});m.at(T(0,1.02,.175),()=>{band(m,[[-.035,-.03,0],[.035,-.03,0],[.035,.03,0],[-.035,.03,0],[-.035,-.03,0]],.009,trim,metal)})
  if(!sea){m.tube([[.15,1.0,.06,.022],[.2,.85,-.02,.024],[.25,.62,-.1,.022],[.265,.5,-.13,.006]],hide,leather,8,.6);m.tube([[.262,.53,-.125,.024],[.27,.48,-.14,.012]],trim,metal,7,.6)}
 })
 a.attach(15,m=>hanging(m,u=>[(u-.5)*.3,1.01,.165-.25*(u-.5)**2],.47,cloth,{seed:1.4,torn:.16,trim:lord?trim:null,out:.022,cols:22}))
 a.attach(16,m=>hanging(m,u=>[(u-.5)*.32,1.01,-.165+.25*(u-.5)**2],.5,cloth,{seed:2.7,torn:.18,out:.022,cols:22}))
 a.attach(2,m=>{
  // A tabard torn open on one side, so the ribs still show.
  for(const flip of [1,-1])surface(m,24,14,(u,v)=>{
   const t=-1.25+1.9*u,y=1.5-.46*v+.03*sin(u*19)*v*v,k=(y-.95)/.63
   const w=.2-.03*fall(k,.5),hem=v*(1-.2*sat(u*3-2)),yy=1.5-.46*hem+.022*sin(u*23)*v
   return [w*sin(t),yy,.183*cos(t)+.012*sin(u*17+v*3)]
  },(u,v)=>shade(hue(cloth,'1d1518',.35*sat(v*1.5-.8)),(.9+.12*sin(u*17+v*3))*(.95+.05*sin(v*60))),fabric,{flip})
  m.tube(steps(17,t=>{const k=-1.25+1.9*t;return [.203*sin(k),1.5,.186*cos(k),.014]}),trim,lord?metal:fabric,6)
  strap(m,wear,5.35,.03,hide,{grow:.012,turns:[-.4,3.6]})
 })
 const fine=lord?trim:hue(steel,'6b4630',.5)
 a.attach(3,m=>m.at(armAt(-1),()=>m.at(chain(T(-.02,.02,0),Z(.5)),()=>{dome(m,[.115,.1,.12],sea?'6f7f72':steel,{trim:fine,ridges:lord?5:0,rivets:8});if(lord)for(let j=0;j<3;j++)m.tube([[-.02-j*.02,.08,(j-1)*.04,.022],[-.05-j*.03,.15,(j-1)*.06,.014],[-.1-j*.03,.2,(j-1)*.07,.002]],trim,metal,6)})))
 if(lord)a.attach(6,m=>m.at(armAt(1),()=>m.at(chain(T(.02,.02,0),Z(-.5)),()=>dome(m,[.115,.1,.12],steel,{trim:fine,ridges:5,rivets:8}))))
 for(const [i,s] of sides.entries())a.attach(4+3*i,m=>m.at(armAt(s),()=>{if(sea&&s>0)wraps(m,-U-.08,-U-L+.03,.036,.032,'c9bfa0',5);else m.loft([[-U-L+.02,.036,.04],[-U-L+.03,.046,.05],[-U-.1,.054,.058],[-U-.085,.044,.048]],14,sea?hide:steel,sea?leather:metal,{cap:false})}))
 a.attach(1,m=>{
  if(sea){
   // A tarred kerchief, and what the harbour grew on it.
   surface(m,22,7,(u,v)=>{const t=u*TAU,k=v*1.5;return [.132*sin(t)*sin(k),1.935+.108*cos(k)-.012*cos(t)*sin(k),.015+.156*cos(t)*sin(k)]},(u,v)=>shade(cloth,.85+.25*(1-v)+.06*sin(u*31)),fabric,{closed:true})
   m.tube(steps(25,t=>[.134*sin(t*TAU),1.945-.012*cos(t*TAU),.015+.158*cos(t*TAU),.014]),hue(cloth,'c9bfa0',.4),fabric,6)
   for(let i=0;i<3;i++)lock(m,[[-.1,1.94,-.1,.03],[-.12-i*.02,1.87,-.15,.034],[-.13-i*.03,1.78-i*.02,-.15,.002]],cloth,[0,0,-1],fabric)
   for(let i=0;i<7;i++){const t=i*2.3,x=.11*sin(t),z=.02+.13*cos(t);m.tube([[x,1.99,z,.022],[x*1.12,2.015,z*1.12,.013]],i%2?'e6dcc6':'c98f8a',leather,7)}
  }else{
   // An open-faced pot helm. Sir Reginald's still has its feather.
   surface(m,26,9,(u,v)=>{const t=u*TAU,k=v*1.62;return [.139*sin(t)*sin(k),1.94+.125*cos(k)+.02*fall(sin(t),.12)*sin(k)*max(0,-cos(t)+.2),.013+.162*cos(t)*sin(k)]},(u,v)=>hue(hue(steel,'f0f3f2',.3*(1-v)),'7a4a2c',lord?0:.5*sat(sin(u*37)*cos(v*17+u*9)*2-.7)),metal,{closed:true})
   m.tube(steps(29,t=>[.143*sin(t*TAU),1.937,.013+.166*cos(t*TAU),.0125]),fine,metal,6)
   lock(m,[[0,1.95,.176,.018,.007],[0,1.9,.188,.015,.008],[0,1.86,.188,.012,.006]],steel,[0,0,1],metal)
   m.tube([[0,2.055,-.12,.014],[0,2.072,.013,.016],[0,2.045,.135,.014]],fine,metal,6)
   if(lord)for(let i=0;i<7;i++){const k=i/6;tuft(m,[[0,2.06,.06-.06*k,.018],[(i%2?.02:-.02),2.2-.03*k,-.02-.12*k,.045],[(i%2?.03:-.03),2.25-.12*k,-.16-.16*k,.038],[0,2.17-.2*k,-.28-.14*k,.002]],hue('d9483f','6d1f3a',.18*i),[1,.2,0])}
  }
 })
 a.attach(17,m=>{if(!sea)for(let r=0;r<3;r++)m.tube(steps(25,t=>[(.1+.04*r)*sin(t*TAU),1.66-.045*r,-.01+(.105+.03*r)*cos(t*TAU),.019]),hue(steel,'2a2a34',.35),metal,5)
  else for(let i=0;i<5;i++){const t=i*1.3;lock(m,[[.08*sin(t),1.62,.09*cos(t),.02,.006],[.15*sin(t),1.52,.15*cos(t),.026,.006],[.17*sin(t),1.38-.04*(i%2),.17*cos(t),.02,.005],[.16*sin(t),1.25-.05*(i%3),.17*cos(t),.002,.001]],i%2?'4f7a4a':'3a5f4a',[sin(t),0,cos(t)],leather)}})
 a.attach(5,m=>m.at(chain(armAt(-1),T(.034,-U-L-.118,.006)),()=>sea?oar(m,'8a7458','3f5f50'):sword(m,steel,fine,hide,lord)))
 if(!sea)a.attach(7,m=>m.at(chain(armAt(1),T(.07,-U-L*.62,0),Y(PI*.5),Z(.0)),()=>shield(m,cloth,trim,steel,kind)))
 return a.finish((g,{pos:[x,y,z],normal:[nx,ny,nz],light})=>{
  const crack=sat((cos(x*61+sin(y*47)*2)*cos(z*53+y*31)-.74)*6)
  return [shade(hue(old(.05+.1*sat(-ny)),stain,.55*crack+.25*fall(y-1.79,.04)),light*.7+.32+.07*nz),leather]
 },2,v=>{
  const [x,y,z]=v.pos
  const socket=fall(abs(x)-.047,.026)*fall(y-1.888,.026)*sat((z-.05)*14)
  v.pos[2]-=.06*socket;v.light*=1-.6*socket
  v.pos[0]*=1-.1*fall(y-1.845,.03)*sat((z-.02)*9);v.pos[2]+=.012*fall(y-1.925,.018)*sat((z-.05)*9)
 })
}
