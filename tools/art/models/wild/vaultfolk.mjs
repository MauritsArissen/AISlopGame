import {tallow} from './wardens/tallow.mjs'
import {sexton} from './wardens/sexton.mjs'
import {unrung} from './wardens/unrung.mjs'
// The buried company of Tollgrave. Two hundred years ago they were a guild
// with a chandler, a sexton and a choir. Wax, bronze and wet earth have kept
// what the names on the wall could not.
import {brute,arm,armFrame,armLength,gripFrame,hoop,strap,hanging,dome,mandible,mix,sat,fall,steps,sides,TAU,PI,T,X,Y,Z,S,chain,surface,hue,shade,lock,band,stud,hair,leather,ink,metal,fabric,gold} from './brute.mjs'
import {Creature,trunk} from './sculpt.mjs'
import {spline} from '../people/sculpt.mjs'
import {muzzle} from './sculpt.mjs'
const {cos,sin,abs,max,min,sqrt,floor,hypot}=Math
const wax='ecd2a4',glow='ffb648',bronze='b9803c',verdigris='5f9b88',iron='4c4a56',light='7fd0ff'
const wild=(a,b=0,c=0)=>{const q=sin(a*127.1+b*311.7+c*74.7+1.3)*43758.5453;return q-floor(q)}
const ramp=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)}

// Wax and light ----------------------------------------------------------
export function taper(m,x,y,z,h,r,{lit=true,c=wax,lean=[0,0],size=1}={}){
 const at=k=>[x+lean[0]*k*h,y+h*k,z+lean[1]*k*h]
 m.tube([[...at(-.08),r*1.5],[...at(.02),r*1.25],[...at(.12),r*1.02],[...at(.55),r],[...at(.93),r*.98],[...at(1),r*.78]],shade(c,1.2),leather,10)
 // One side always runs over.
 const t=x*31+z*17,[u,v]=[sin(t),cos(t)]
 for(const [k,l] of [[0,.62],[1.9,.38]]){const a=sin(t+k),b=cos(t+k);m.tube([[...at(.97).map((q,i)=>q+[a,0,b][i]*r*.7),r*.3],[...at(1-l*.5).map((q,i)=>q+[a,0,b][i]*r*1.02),r*.26],[...at(1-l).map((q,i)=>q+[a,0,b][i]*r*1.04),r*.38],[...at(.94-l).map((q,i)=>q+[a,0,b][i]*r*1.02),r*.05]],shade(c,1.26),leather,6)}
 const [a,b,d]=at(1)
 m.tube([[a,b-.01,d,.006],[a+u*.004,b+r*.7,d+v*.004,.005]],'2b2022',ink,4)
 if(lit)blaze(m,a,b+r*.5,d,r*1.5*size)
}
export function blaze(m,x,y,z,r,[a,b]=['ff9a35','ffe49a']){
 m.tube([[x,y,z,r*.2],[x,y+r*.6,z,r*.72],[x+r*.05,y+r*1.3,z,r*.62],[x-r*.04,y+r*2.2,z,r*.3],[x,y+r*3.1,z,.002]],a,-2,8)
 m.tube([[x,y+r*.2,z+r*.05,r*.16],[x,y+r*.7,z+r*.36,r*.42],[x,y+r*1.3,z+r*.3,r*.3],[x,y+r*1.9,z+r*.12,.002]],b,-2,7)
}
// A coat of wax poured from above. Its edge hangs in drips of every length,
// and each drip carries a bead.
function pour(m,at,{from=0,to,drips=14,long=.2,seed=0,c=wax,grow=.03,cols=56,rows=11,turns=[0,TAU],mat=leather}){
 const list=Array.from({length:drips},(_,i)=>[(i+.5+.5*(wild(i,seed)-.5))/drips,.3+.7*wild(i,seed,2),.5+.5*wild(i,seed,3)])
 const reach=u=>{let l=0,b=0;for(const [k,h,w] of list){const d=min(abs(u-k),1-abs(u-k))*drips,g=Math.exp(-((d/(.3+.12*w))**2))*h;if(g>l){l=g;b=g/h}}return [l,b]}
 const form=(u,v)=>{const [l,b]=reach(u),t=turns[0]+(turns[1]-turns[0])*u,k=from+(to-from)*v+long*l*v*v
  return at(t,k,grow*(.7+.5*sin(v*PI))+.5*grow*b*sat((v-.72)*4)*sin(sat((v-.72)*3.57)*PI))}
 surface(m,cols,rows,form,(u,v)=>{const [l]=reach(u);return shade(hue(c,'c98f55',.34*sat(v*1.3-.55)*(1-.5*l)),.86+.2*sin(v*PI)+.12*l+.03*sin(u*90))},mat,{closed:turns[1]-turns[0]>6.2,flip:-1})
}

// Bodies in a frock ---------------------------------------------------------
// One skin from the hem over the shoulders to the crown. The knees push it
// as they walk, so nobody needs trousers down here.
const sway=q=>t=>{const r=ramp(-.45,.45,sin(t)),k=q*.86;return q<.62?{0:1-k,9:k*(1-r),12:k*r}:{0:1-k,9:k*.4*(1-r),12:k*.4*r,...(r>.5?{13:k*.6*r}:{10:k*.6*(1-r)})}}
function frocked(kind,cfg){
 const a=new Creature(kind),{rows:[r0,r1],cols=[2,4]}=cfg.arm,n=cfg.torso.length
 const holes=[cols[0],16-cols[0]-cols[1]].map(c=>[r0,r1,c,cols[1]])
 const rows=trunk(a.c,[...cfg.torso.map(([w,by,bz,fy,fz,bone,group='frock'])=>[group,w,by,bz,fy,fz,bone]),...cfg.head],16,holes,cfg.shape)
 a.joint(0,0,cfg.root,0);a.joint(2,0,...cfg.chest);a.joint(17,0,...cfg.neck);a.joint(1,0,...cfg.crown);a.joint(20,0,...cfg.crown)
 a.joint(15,0,cfg.root,.1);a.joint(16,0,cfg.root,-.1);a.joint(18,0,...cfg.crown);a.joint(19,0,...cfg.crown)
 a.joint(21,cfg.style||0,cfg.heavy||0,0);a.joint(22,0,cfg.root*.7,-.2);a.joint(23,0,cfg.root*.45,-.25)
 const {hip,knee,ankle,boot='3a2a28',size=1}=cfg.leg
 for(const [i,s] of sides.entries()){
  arm(a,cfg,rows,i)
  const j=9+3*i,at=([x,y,z])=>[s*x,y,z]
  a.joint(j,...at(hip));a.joint(j+1,...at(knee));a.joint(j+2,...at(ankle))
  a.attach(j+1,m=>m.tube([[s*knee[0],knee[1],knee[2],.075*size],[s*ankle[0],ankle[1]+.03,ankle[2],.055*size]],shade(boot,.7),fabric,9))
  if(cfg.foot){a.attach(j+2,m=>cfg.foot(m,s,at(ankle)));continue}
  a.attach(j+2,m=>{const [x,y,z]=at(ankle),k=size;m.loft([[.002,.06,.135,z+.055],[.022,.072,.15,z+.055],[.06,.07,.142,z+.045],[.1,.058,.09,z+.012],[y+.06,.056,.062,z],[y+.13,.064,.07,z],[y+.14,.05,.055,z]].map(([h,w,d,q])=>[h,w*k,d*k,x,q]),14,boot,leather);band(m,steps(13,t=>[x+.071*k*sin(t*TAU),.034,z+.055+.148*k*cos(t*TAU)]),.011*k,shade(boot,.62),leather,6)})
 }
 a.survey(cfg.levels||1,cfg.sculpt);cfg.dress(a,cfg)
 const [reach,low,high]=cfg.blend||[.08,.1,cfg.neck[0]];a.soft=(x,y)=>reach*ramp(low,low+.2,y)*(1-ramp(high,high+.17,y))
 return a.finish((g,v)=>{
  const {pos:[x,y,z],normal:[nx,ny,nz],light:l}=v,p=cfg.paint(g,{x,y,z,nx,ny,nz}),[c,mat=fabric,lum=1]=Array.isArray(p)&&(typeof p[0]==='string'||Array.isArray(p[0]))?p:[p]
  return [shade(c,mat===-2?lum:(l*.6+.42+.09*nz+.1*ny)*lum),mat]
 },cfg.levels||1,cfg.sculpt)
}
// Folds that deepen towards the hem.
const folds=(x,y,z,n=9,seed=0)=>{const t=Math.atan2(x,z);return sin(t*n+seed+1.3*sin(y*3+t*2))*.6+.4*sin(t*(n*2-1)+seed*2)}
const pleat=(depth,top,n=9,seed=0)=>v=>{const [x,y,z]=v.pos,k=sat((top-y)/top)
 if(v.weights[1]||v.weights[17]||v.weights[2]>.5||abs(x)>.55&&y>top)return
 const f=folds(x,y,z,n,seed),r=hypot(x,z)||1;v.pos[0]+=x/r*depth*k*f;v.pos[2]+=z/r*depth*k*f;v.light*=1+.26*k*f}
const friar={
 root:.93,chest:[1.18,-.02],neck:[1.53,.02],crown:[1.62,.02],style:0,heavy:.25,levels:2,
 torso:[
  [.345,.05,-.33,.05,.34,sway(1)],[.34,.2,-.31,.2,.325,sway(.92)],[.305,.42,-.265,.42,.28,sway(.7)],[.262,.66,-.222,.66,.232,sway(.4)],
  [.228,.85,-.192,.85,.198,sway(.12)],[.202,.99,-.165,.99,.17,mix(0,2,.25)],[.214,1.12,-.17,1.11,.182,mix(0,2,.8)],[.242,1.25,-.183,1.23,.198,2],
  [.256,1.37,-.178,1.34,.194,2],[.228,1.465,-.15,1.43,.178,2],[.166,1.535,-.115,1.5,.152,mix(2,17,.6)]
 ],
 arm:{rows:[6,9],shoulder:[.232,1.37,-.01],spread:.4,upper:.31,lower:.29,bulk:[.098,.082,.082,.1,.108],hand:{size:.112,fingers:4}},
 leg:{hip:[.11,.86,0],knee:[.125,.49,.03],ankle:[.135,.1,-.02]},blend:[.1,.1,1.5]
}
const cowl=[
 ['hood',.158,1.6,-.15,1.535,.135,mix(17,1,.6)],['hood',.172,1.71,-.19,1.59,.165,1],['hood',.176,1.82,-.195,1.655,.19,1],
 ['hood',.162,1.92,-.155,1.74,.205,1],['hood',.128,1.985,-.075,1.845,.205,1],['hood',.08,1.995,.02,1.93,.18,1],['hood',.03,1.985,.09,1.965,.145,1]
]
// The dark inside a hood. Whatever looks out of it brings its own light.
const hollow=(y,w,h,depth,front=.02)=>v=>{const [x,b,z]=v.pos,q=fall(x,w)*fall(b-y,h)*sat((z-front)*9);v.pos[2]-=depth*q;v.light*=1-.9*sat(q*1.6)}
const within=(v,y,w,h)=>fall(v.x,w*.86)*fall(v.y-y,h*.9)
function eyes(m,x,y,z,r,c,tilt=.3){for(const s of sides)m.tube([[s*(x-r*1.3),y-tilt*r,z,r*.25],[s*x,y,z+r*.4,r],[s*(x+r*1.4),y+tilt*r*1.4,z-r*.4,r*.2]],c,-2,8,.8)}
function cord(m,cfg,k,c,{r=.017,grow=.02,knots=3,drop=.42,at=.35}={}){
 const line=hoop(cfg,k,grow);for(const q of [0,1])m.tube(steps(29,t=>{const p=line(t*TAU);p[1]+=q*r*1.7+.006*sin(t*40);return [...p,r]}),c,fabric,6)
 const [x,y,z]=line(at);for(const [e,l] of [[0,drop],[.035,drop*.8]]){m.tube([[x+e,y,z+.01,r],[x+e+.01,y-l*.4,z+.035,r*.9],[x+e+.004,y-l,z+.05,r*.9]],c,fabric,6);for(let i=0;i<knots;i++)m.tube([[x+e+.006,y-l*(.5+.22*i)-.022,z+.045,r*.8],[x+e+.006,y-l*(.5+.22*i),z+.047,r*1.9],[x+e+.006,y-l*(.5+.22*i)+.022,z+.045,r*.8]],c,fabric,7)}
}
// Things to hold ------------------------------------------------------------
function stick(m,r=1){
 // An altar candlestick, swung by the wrong end.
 m.tube([[0,0,-.44,.012],[0,0,-.42,.075],[0,0,-.36,.085],[0,0,-.33,.03],[0,0,-.2,.021],[0,0,.1,.021],[0,0,.14,.042],[0,0,.18,.021],[0,0,.46,.02],[0,0,.5,.05],[0,0,.55,.024]].map(([x,y,z,q])=>[x,y,z,q*r]),bronze,metal,10)
 m.tube([[0,0,.55,.02],[0,0,.58,.13],[0,0,.62,.14],[0,0,.63,.06]].map(([x,y,z,q])=>[x,y,z,q*r]),hue(bronze,verdigris,.35),metal,14)
 for(let i=0;i<3;i++){const t=i*TAU/3;m.tube([[.04*cos(t),.04*sin(t),.56,.016],[.17*cos(t),.17*sin(t),.6,.016],[.2*cos(t),.2*sin(t),.74,.012],[.19*cos(t),.19*sin(t),.8,.002]],iron,metal,6)}
 m.tube([[0,0,.6,.062],[0,0,.7,.052],[0,0,.86,.05],[0,0,.93,.034]],wax,leather,10);for(let i=0;i<5;i++){const t=i*1.3;m.tube([[.045*cos(t),.045*sin(t),.9,.016],[.056*cos(t),.056*sin(t),.76,.014],[.058*cos(t),.058*sin(t)-.05,.68,.018],[.05*cos(t),.05*sin(t)-.09,.66,.003]],wax,leather,6)}
 m.tube([[0,0,.92,.02],[0,.012,.99,.045],[0,.05,1.05,.03],[0,.12,1.1,.002]],'ffb03e',-2,8)
}
function bell(m,r,{c=bronze,crack=false,clapper=true,mouth=1}={}){
 m.loft([[0,r*1.02*mouth],[r*.06,r],[r*.3,r*.82],[r*.8,r*.66],[r*1.25,r*.56],[r*1.45,r*.38],[r*1.5,r*.1]],16,c,metal,{shade:(q,j,i)=>shade(crack&&i%16===3&&j<4?'2a2024':hue(q,verdigris,.5*sat(wild(i,j)*1.6-.7)),.84+.06*j)})
 m.loft([[r*.02,r*.94],[r*.5,r*.6],[r*.9,r*.2]].map(([y,q])=>[y,q]),14,'2a1d1c',ink,{cap:true})
 for(const y of [.14,.98])m.loft([[r*(y-.035),r*(y<.5?.96:.64)],[r*y,r*(y<.5?1:.68)],[r*(y+.035),r*(y<.5?.92:.63)]],16,hue(c,'ffe2a0',.3),metal,{cap:false})
 m.at(T(0,r*1.62,0),()=>m.loop(0,0,0,r*.17,r*.05,c,metal,12))
 if(clapper)m.tube([[0,r*.7,0,r*.05],[0,r*.05,0,r*.06],[0,-r*.08,0,r*.17],[0,-r*.22,0,r*.06]],iron,metal,8)
}
function crook(m){
 m.tube([[0,0,-.62,.012],[0,0,-.58,.022],[0,0,.1,.02],[0,0,.72,.018]],'d8d2c4',leather,8)
 m.tube(spline([[0,0,.7,.019],[0,.04,.84,.018],[0,.16,.94,.017],[0,.3,.92,.016],[0,.36,.8,.015],[0,.3,.7,.013],[0,.22,.72,.012]],3),hue(gold,'fff0c8',.2),metal,8)
 for(const z of [.12,.5,.7])m.tube([[0,0,z-.02,.022],[0,0,z,.034],[0,0,z+.02,.022]],gold,metal,9)
 m.at(chain(T(0,.02,.8),X(PI/2)),()=>m.tube([[0,0,0,.004],[0,0,-.06,.004]],iron,metal,5));m.at(chain(T(0,.13,.73),X(PI*.5+.2),S(1)),()=>bell(m,.058))
 m.tube([[0,.205,.76,.012],[0,.2,.76,.05],[0,.21,.76,.012]],light,-2,8)
}
function spade(m,k=1){
 m.tube([[0,0,-.86,.026],[0,0,-.3,.024],[0,0,.4,.026],[0,0,.82,.032]].map(([x,y,z,r])=>[x,y,z*k,r*k]),'7a5638',leather,9)
 m.tube([[0,-.15,-.9,.022],[0,-.06,-.9,.026],[0,.06,-.9,.026],[0,.15,-.9,.022]].map(([x,y,z,r])=>[x,y*k,z*k,r*k]),'7a5638',leather,8);for(const s of sides)m.tube([[0,s*.12,-.9,.018],[0,0,-.74,.024]].map(([x,y,z,r])=>[x,y*k,z*k,r*k]),'7a5638',leather,7)
 for(let i=0;i<4;i++)m.tube(steps(11,t=>[.034*k*cos(t*TAU),.034*k*sin(t*TAU),(-.2+i*.06+.006*sin(t*9))*k,.011*k]),'3b3028',leather,5)
 m.tube([[0,0,.66,.042],[0,0,.74,.05],[0,0,.92,.036]].map(([x,y,z,r])=>[x,y,z*k,r*k]),iron,metal,9)
 // Two hundred years of whetstone. The edge is the only clean thing he owns.
 for(const f of [1,-1])surface(m,12,14,(u,v)=>{const q=u*2-1,w=(.155+.012*sin(v*PI))*(v>.7?sqrt(max(0,1-((v-.7)/.3)**2.2)):1)+.001;return [f*(.013*(1-abs(q)**3)*(1-.6*v)+.004*(1-v))+.05*q*q*(1-v*.6),q*w*k,(.84+.52*v)*k]},(u,v)=>hue(hue('6f6b72','5a3a28',.6*sat(sin(u*23+v*9)*cos(v*17-u*5)*2-.3)*sat(1.3-v*1.5)),'eef3f4',.8*sat((v-.8)*6)),metal,{flip:f})
 m.tube([[.02,-.15*k,.85*k,.014*k],[.0,0,.835*k,.018*k],[.02,.15*k,.85*k,.014*k]],iron,metal,7)
}
function mourner(kind){
 const cloth='544261',deep='2b2236',cfg={...friar,head:cowl,sculpt:v=>{pleat(.034,.98)(v);hollow(1.735,.078,.1,.15)(v)},
  arm:{...friar.arm,hand:{...friar.arm.hand,skin:'c9b08a',nail:'8a6a4a'}},
  paint(g,q){const {x,y,z,ny,nz}=q
   if(g==='hood')return hue(hue(cloth,deep,.3+.3*sat(-nz)),'0d0a14',nz>-.4&&z>-.02?sat(within(q,1.735,.09,.115)*1.7-.25):0)
   if(g==='hand')return ['c9b08a',leather]
   if(g==='arm'||g==='forearm')return hue(cloth,deep,.25+.25*sat(-ny))
   return hue(hue(cloth,deep,.5*sat(1.1-y*.9)),'8a6b4a',.5*sat((.17-y)*7))
  },
  dress(a){
   a.attach(1,m=>{eyes(m,.042,1.742,.085,.0145,glow);pour(m,(t,k,g)=>{const r=sin(k);return [(.165+g)*sin(t)*r,1.86+(.135+g)*cos(k),-.0+(.185+g)*cos(t)*r+.02]},{to:1.25,long:.75,drips:11,seed:2})
    taper(m,-.01,1.99,.0,.17,.034);taper(m,.075,1.965,-.045,.09,.026);taper(m,-.085,1.95,-.05,.115,.024)
    // A hem on the hood, so it looks sewn.
    band(m,steps(27,t=>{const k=-2.5+5*t;return [.098*sin(k),1.735+.135*cos(k),.187+.02*cos(k)-.03*(cos(k)<-.4?1:0)]}),.0115,shade(cloth,1.25),fabric)})
   a.attach(2,m=>{pour(m,(t,k,g)=>hoop(cfg,9.7-k*3.1,.026+g)(t),{to:.62,long:.62,drips:15,seed:5,grow:.02});for(const [x,z,h,r] of [[-.17,.02,.15,.032],[-.215,-.05,.09,.026],[.185,-.03,.12,.03]])taper(m,x,1.475,z,h,r,{lean:[x*.5,0]})})
   a.attach(0,m=>cord(m,cfg,5,'c9a864'))
   for(const [i,s] of sides.entries())a.attach(4+3*i,m=>m.at(armFrame(cfg,s),()=>{const y=-armLength(cfg)+.035;m.tube(steps(21,t=>[.112*sin(t*TAU),y+.012*sin(t*TAU*3),.118*cos(t*TAU),.013]),shade(cloth,1.3),fabric,6);for(let j=0;j<4;j++){const t=j*1.7+s;m.tube([[.11*sin(t),y,.115*cos(t),.018],[.115*sin(t),y-.05,.12*cos(t),.014],[.112*sin(t),y-.08-.04*wild(j,s+2),.118*cos(t),.018],[.11*sin(t),y-.1-.04*wild(j,s+2),.115*cos(t),.002]],wax,leather,6)}}))
   a.attach(5,m=>m.at(gripFrame(cfg,-1),()=>stick(m)))
  }}
 return frocked(kind,cfg)
}
function acolyte(kind){
 const cloth='cfc9bd',blue='51709f',cfg={...friar,style:0,heavy:.1,
  torso:friar.torso.map(([w,by,bz,fy,fz,b],i)=>[w*(i<4?1.06:.9),by*1.02,bz*(i<4?1.1:.95),fy*1.02,fz*(i<4?1:.93),b]),
  head:[['neck',.075,1.6,-.07,1.565,.075,mix(17,1,.4)],['face',.09,1.66,-.1,1.605,.1,1],['face',.112,1.74,-.125,1.64,.118,1],['face',.12,1.83,-.12,1.7,.128,1],['face',.108,1.9,-.075,1.78,.13,1],['face',.07,1.925,0,1.86,.112,1],['face',.025,1.925,.05,1.905,.085,1]],
  arm:{...friar.arm,bulk:[.09,.076,.084,.12,.15],hand:{size:.1,fingers:4,skin:'dfe6ee',nail:'8fa6c0'}},
  sculpt:v=>{pleat(.03,1.0,11,2)(v);const [x,y,z]=v.pos;if(v.weights[1]>.8&&z>.04){v.pos[2]+=.022*fall(x,.016)*fall(y-1.735,.03)-.02*fall(abs(x)-.042,.022)*fall(y-1.775,.02);v.light*=1-.35*fall(abs(x)-.042,.026)*fall(y-1.775,.024)}},
  paint(g,{x,y,z,ny,nz}){
   if(g==='face'){const wrap=.5+.5*sin((y+.35*x)*96);return hue(hue('e9e6da','a9a897',.55*sat(wrap*2-1)),'31415f',.8*fall(y-1.775,.018)*sat(nz*2))}
   if(g==='neck')return 'b8b8ae'
   if(g==='hand')return ['dfe6ee',leather]
   const c=hue(cloth,blue,.18+.3*sat(.8-y));return g==='arm'||g==='forearm'?hue(c,'8b90a0',.2*sat(-ny)):hue(c,blue,y<.24?.75:0)
  },
  dress(a){
   // A ring of seven bells, all without a tongue.
   a.attach(1,m=>{m.at(T(0,1.79,-.15),()=>{m.loop(0,0,0,.3,.0125,gold,metal,40);m.loop(0,0,-.004,.265,.006,gold,metal,36);for(let i=0;i<7;i++){const t=-1.75+i*3.5/6,x=.3*sin(t),y=.3*cos(t);m.at(chain(T(x,y-.075,.012),S(.9)),()=>bell(m,.036,{clapper:false}));m.tube([[.265*sin(t),.265*cos(t),0,.006],[.33*sin(t),.33*cos(t),0,.009],[.352*sin(t),.352*cos(t),0,.002]],gold,metal,5)}for(const s of sides)m.tube([[s*.1,-.06,.08,.009],[s*.2,-.12,.03,.009],[s*.262,-.14,0,.009]],gold,metal,6)})
    // The tape over the mouth says SSH in stitches.
    lock(m,[[-.075,1.668,.1,.024,.006],[0,1.67,.132,.028,.007],[.075,1.668,.1,.024,.006]],'6f8fc4',[0,0,1],fabric);for(let i=0;i<5;i++)band(m,[[-.04+i*.02,1.655,.128-abs(i-2)*.003],[-.036+i*.02,1.687,.129-abs(i-2)*.003]],.0035,'22304a',fabric,5)
    m.tube([[-.075,1.776,.103,.004],[-.045,1.778,.121,.01],[0,1.776,.125,.0065],[.045,1.778,.121,.01],[.075,1.776,.103,.004]],light,-2,7,.6)})
   a.attach(2,m=>{
    // A cape in two layers with a silver key at the throat.
    for(const [k,l,c] of [[0,.42,cloth],[1,.29,blue]])surface(m,44,9,(u,v)=>hoop(cfg,9.9-(l*7)*v,.03+.022*v+.012*k+.012*sin(u*TAU*8+k)*v)(u*TAU),(u,v)=>shade(v>.88?gold:c,.8+.24*(1-v)+.08*sin(u*TAU*8+k)),fabric,{closed:true,flip:-1})
    m.tube([[-.07,1.5,.165,.008],[0,1.43,.215,.008],[.07,1.5,.165,.008]],gold,metal,6);m.at(T(0,1.38,.225),()=>{m.loop(0,.03,0,.024,.007,'d5dbe6',metal,12);m.tube([[0,.006,0,.007],[0,-.075,0,.007]],'d5dbe6',metal,6);for(const y of [-.05,-.07])m.tube([[0,y,0,.006],[.024,y,0,.006]],'d5dbe6',metal,5)})})
   a.attach(0,m=>cord(m,cfg,5,'6f8fc4',{r:.014,drop:.5}))
   a.attach(15,m=>hanging(m,u=>[(u-.5)*.17,.98,.182],.72,blue,{trim:gold,seed:2,torn:.02,out:.02,folds:1,taper:-.3}))
   for(const [i,s] of sides.entries())a.attach(4+3*i,m=>m.at(armFrame(cfg,s),()=>{const y=-armLength(cfg)+.035;m.tube(steps(25,t=>[.154*sin(t*TAU),y+.01*sin(t*TAU*3),.162*cos(t*TAU),.014]),gold,metal,6)}))
   a.attach(5,m=>m.at(gripFrame(cfg,-1),()=>crook(m)))
  }}
 return frocked(kind,cfg)
}
function verger(kind){
 // Cast in one pour and hollow. The heat never quite left.
 const c='a8713a',deep='5a3426',heat='ff8a35',cfg={
  root:.84,chest:[1.16,-.02],neck:[1.58,.02],crown:[1.66,.02],style:0,heavy:.8,levels:2,
  torso:[[.14,.66,-.12,.64,.11,0],[.235,.74,-.18,.72,.17,0],[.25,.86,-.185,.84,.18,0],[.232,.98,-.17,.96,.178,mix(0,2,.4)],[.275,1.1,-.2,1.08,.225,2],[.345,1.23,-.235,1.2,.27,2],[.385,1.36,-.245,1.32,.28,2],[.362,1.48,-.225,1.43,.258,2],[.25,1.56,-.165,1.51,.21,mix(2,17,.5)]],
  head:[['neck',.115,1.6,-.1,1.565,.125,mix(17,1,.5)],['helm',.15,1.64,-.14,1.6,.15,1],['helm',.158,1.75,-.15,1.68,.165,1],['helm',.145,1.87,-.13,1.8,.155,1],['helm',.105,1.95,-.08,1.89,.115,1],['helm',.05,1.98,-.02,1.955,.05,1]],
  arm:{rows:[5,8],shoulder:[.37,1.37,-.01],spread:.42,upper:.37,lower:.35,bulk:[.135,.102,.088,.12,.092],hand:{size:.17,fingers:4,skin:c,nail:deep}},
  leg:{rows:[0,2],hip:[.17,.78,0],knee:[.205,.45,.04],ankle:[.21,.12,-.02],bulk:[.14,.1,.092,.105,.085],foot:{length:.33,wide:.125,toes:0,pad:.13,heel:.35}},blend:[.1,.1,1.52],
  paint(g,{x,y,z,nz,ny}){
   const seam=sat(1-abs(sin(x*13+2.1*sin(y*9+z*5))+.4*sin(y*17-z*8))*2.6)*(g==='body'?1:.5)
   if(g==='body'||g==='arm'||g==='leg'||g==='neck'){const q=sat(seam*1.4-.35);if(q>.55)return [hue(heat,'ffd27a',q-.5),-2,.95]}
   return [hue(hue(c,deep,.35+.3*sat(-ny)-.2*nz),verdigris,.55*sat(sin(x*21+y*13)*cos(y*17-z*19)*1.8-.6)),metal]
  },
  dress(a){
   a.attach(2,m=>{
    // A breastplate shaped like the half of a bell, with the founders' band.
    surface(m,38,12,(u,v)=>{const t=-1.75+3.5*u;const p=hoop(cfg,7.9-4.3*v,.045+.035*v**3)(t);return p},(u,v)=>shade(hue(hue(c,'ffd99a',.25*fall(u-.42,.12)),verdigris,.4*sat(sin(u*40)*cos(v*21)*2-1)),.86+.18*sin(v*PI)),metal,{flip:-1})
    for(const [k,w] of [[7.4,.012],[5.2,.016],[4.75,.012],[3.7,.02]])band(m,steps(31,t=>hoop(cfg,k,.06+.03*sat((5.5-k)*.5))(-1.7+3.4*t)),w,hue(c,'ffe2a0',.35),metal)
    for(let i=0;i<9;i++){const p=hoop(cfg,4.97,.085)(-1.2+i*.3);m.tube([[p[0],p[1]-.016,p[2],.004],[p[0],p[1],p[2]+.006,.012],[p[0],p[1]+.016,p[2],.004]],heat,-2,6)}
    m.at(T(0,1.33,.335),()=>{m.at(T(0,-.07,0),()=>bell(m,.075,{clapper:true}))})
    surface(m,26,9,(u,v)=>hoop(cfg,7.8-3.7*v,.035)(PI-1.5+3*u),(u,v)=>shade(hue(c,deep,.3),.8+.2*sin(v*PI)),metal,{flip:-1})})
   a.attach(1,m=>{
    // The helm is a bell too. Light leaks out where the sound should.
    m.loft([[1.58,.205],[1.6,.215],[1.64,.2],[1.72,.18],[1.86,.17],[1.96,.135],[2.02,.07],[2.03,.02]].map(([y,r])=>[y,r,r*1.04,0,.01]),24,c,metal,{shade:(q,j,i)=>shade(hue(q,verdigris,.45*sat(wild(i,j,4)*1.7-.8)),.86+.04*j)})
    for(const y of [1.63,1.9])m.tube(steps(33,t=>{const r=y<1.7?.207:.163;return [r*sin(t*TAU),y,.01+r*1.04*cos(t*TAU),.012]}),hue(c,'ffe2a0',.35),metal,7)
    eyes(m,.062,1.785,.182,.02,'ffc45a',.25);for(let i=-3;i<=3;i++)m.tube([[i*.026,1.655,.205-.012*abs(i),.007],[i*.026,1.735,.192-.012*abs(i),.007]],heat,-2,6)
    m.at(T(0,2.08,.01),()=>m.loop(0,.02,0,.05,.018,c,metal,14));for(let i=0;i<3;i++)lock(m,[[0,2.08,-.02-i*.02,.03],[0,2.2-.03*i,-.12-i*.06,.05],[0,2.1-.06*i,-.27-i*.05,.04],[0,1.93-.08*i,-.33-i*.03,.003]],i%2?'c9a864':'8a2f35',[1,0,0],hair)})
   a.attach(15,m=>{hanging(m,u=>[(u-.5)*.3,.9,.235-.1*(u-.5)**2],.52,'7e2b38',{trim:gold,seed:1.4,torn:.05,folds:2})});a.attach(16,m=>hanging(m,u=>[(u-.5)*.36,.92,-.225+.1*(u-.5)**2],.56,'7e2b38',{trim:gold,seed:2.2,torn:.09,folds:2}))
   a.attach(0,m=>{strap(m,cfg,2.2,.045,'5b3226',{grow:.05});m.at(T(0,.885,.265),()=>{m.loop(0,0,0,.05,.014,gold,metal,16);m.at(T(0,-.03,0),()=>bell(m,.036,{clapper:false}))});for(const s of sides)surface(m,14,7,(u,v)=>{const t=s*(.75+1.5*u);return [sin(t)*(.27+.07*v),.9-.3*v,cos(t)*(.2+.06*v)]},(u,v)=>shade(v>.85?hue(c,'ffe2a0',.3):hue(c,deep,.2),.9+.12*sin(u*PI)),metal,{flip:-s})})
   for(const [i,s] of sides.entries()){
    a.attach(3+3*i,m=>m.at(armFrame(cfg,s),()=>m.at(chain(T(s*.05,-.1,0),Z(-s*.35),S(1,.86,1)),()=>bell(m,.215,{clapper:false}))))
    a.attach(4+3*i,m=>m.at(armFrame(cfg,s),()=>{const y=-armLength(cfg);m.loft([[y+.02,.112,.122],[y+.05,.12,.13],[y+.2,.142,.15],[y+.29,.158,.166],[y+.3,.13,.14]],16,c,metal,{shade:(q,j,n)=>shade(hue(q,verdigris,.4*sat(wild(n,j,s+3)*1.8-1)),.9+.05*j)});for(const q of [.05,.28])m.tube(steps(21,t=>[(q<.1?.124:.16)*sin(t*TAU),y+q,(q<.1?.134:.168)*cos(t*TAU),.011]),hue(c,'ffe2a0',.35),metal,6)}))
    const {knee,ankle}=cfg.leg;a.attach(10+3*i,m=>{const [x,y,z]=[s*knee[0],knee[1],knee[2]];m.loft([[ankle[1]+.03,.115,.125,s*ankle[0],ankle[2]],[ankle[1]+.12,.118,.125,s*ankle[0],ankle[2]+.01],[y-.12,.138,.145,x,z],[y-.04,.12,.128,x,z+.01]],16,c,metal);m.at(chain(T(x,y,z+.03),X(PI/2-.15)),()=>dome(m,[.105,.1,.12],c,{trim:hue(c,'ffe2a0',.3)}))})
    a.attach(11+3*i,m=>{const x=s*ankle[0];m.loft([[.005,.14,.2,x,.05],[.05,.146,.21,x,.05],[.1,.13,.17,x,.02],[.15,.12,.13,x,-.02],[.16,.09,.1,x,-.02]],16,hue(c,deep,.25),metal)})
   }
   a.attach(5,m=>m.at(gripFrame(cfg,-1),()=>{m.tube([[0,0,-.55,.02],[0,0,-.5,.04],[0,0,-.44,.024],[0,0,.7,.026]],'5b3226',leather,9);for(const z of [-.2,.2,.55])m.tube([[0,0,z-.02,.028],[0,0,z,.04],[0,0,z+.02,.028]],gold,metal,9);m.at(chain(T(0,0,1.12),X(-PI/2)),()=>bell(m,.2,{clapper:true}));for(let i=0;i<5;i++){const t=i*TAU/5;m.tube([[.17*cos(t),.17*sin(t),.98,.03],[.25*cos(t),.25*sin(t),1.0,.02],[.31*cos(t),.31*sin(t),1.02,.002]],iron,metal,6)}}))
  }}
 return brute(kind,cfg)
}
function bearer(kind){
 // Six carried each coffin. He kept going after the other five let go.
 const coat='34333f',skin='9fa596',cfg={...friar,style:1,heavy:.9,root:.95,chest:[1.26,-.04],neck:[1.78,.08],crown:[1.86,.12],
  torso:[[.45,.1,-.4,.1,.4,sway(.9)],[.445,.26,-.385,.26,.39,sway(.82)],[.42,.5,-.35,.5,.37,sway(.62)],[.395,.74,-.31,.74,.345,sway(.35)],[.38,.93,-.285,.92,.33,sway(.1)],[.375,1.08,-.27,1.05,.32,mix(0,2,.35)],[.4,1.25,-.3,1.21,.315,mix(0,2,.85)],[.455,1.42,-.34,1.37,.315,2],[.49,1.58,-.355,1.52,.31,2],[.43,1.71,-.3,1.64,.3,2],[.28,1.79,-.19,1.72,.27,mix(2,17,.6)]],
  head:[['neck',.165,1.83,-.08,1.745,.26,mix(17,1,.4)],['face',.155,1.89,-.05,1.77,.3,1],['face',.158,1.98,-.02,1.82,.325,1],['face',.15,2.05,.03,1.9,.33,1],['face',.12,2.09,.1,1.98,.315,1],['face',.05,2.1,.17,2.05,.27,1]],
  arm:{rows:[6,9],shoulder:[.45,1.56,-.02],spread:.4,upper:.42,lower:.42,bulk:[.165,.135,.12,.148,.135],hand:{size:.225,fingers:4,skin,nail:'5c5a4a'}},
  leg:{hip:[.17,.9,0],knee:[.19,.5,.04],ankle:[.2,.12,-.02],boot:'2a2528',size:1.6},
  sculpt:v=>{pleat(.03,1,8,1)(v);const [x,y,z]=v.pos;if(v.weights[1]>.7&&z>.15){v.pos[2]+=.05*fall(x,.034)*fall(y-1.915,.05)+.026*fall(y-1.975,.02)*sat(1.4-abs(x)*9)-.036*fall(abs(x)-.062,.032)*fall(y-1.94,.022)+.03*fall(y-1.805,.03)*fall(x,.07);v.light*=1-.5*fall(abs(x)-.062,.036)*fall(y-1.94,.026)-.35*fall(y-1.85,.008)*fall(x,.06)}},
  paint(g,{x,y,z,ny,nz}){
   if(g==='face'||g==='neck')return [hue(skin,'5d6a5c',.4*sat(-ny)+.35*sat(z<.1?1:0)),hair]
   if(g==='hand')return [hue('4a3f3a','2a2326',.3),leather]
   if(g==='arm'||g==='forearm')return hue(coat,'1d1c26',.3*sat(-ny))
   return hue(hue(coat,'1d1c26',.4*sat(.9-y)),'6d5a44',.65*sat((.26-y)*5))
  },
  dress(a){
   a.attach(1,m=>{
    eyes(m,.06,1.942,.3,.0165,'cfe88a',-.25)
    // A stovepipe hat with a mourning band. It has been sat on.
    m.loft([[2.03,.3,.3],[2.045,.31,.31],[2.06,.2,.2],[2.2,.188,.188],[2.36,.2,.196],[2.42,.212,.208],[2.44,.18,.18]].map(([y,w,d],i)=>[y,w,d,-.012*i,.12-.014*max(0,i-2)]),24,'23222b',leather,{shade:(c,j,i)=>shade(c,.95+.12*sin(i*1.7+j))});m.tube(steps(29,t=>[.2*sin(t*TAU)-.02,2.1+.01*sin(t*9),.11+.2*cos(t*TAU),.026]),'6d2a3a',fabric,6,.6)
    m.tube([[-.15,2.1,.27,.03],[-.2,2.05,.31,.04],[-.22,1.92,.28,.03],[-.24,1.78,.25,.003]],'6d2a3a',fabric,6,.5)
    for(let i=0;i<9;i++){const t=-1.25+i*.3125;lock(m,[[.13*sin(t),1.84,.2+.12*cos(t),.045],[.17*sin(t),1.76,.24+.13*cos(t),.05],[.16*sin(t),1.62-.05*cos(t*2),.28+.12*cos(t),.004]],shade('b9bdae',.8+.3*wild(i,3)),[sin(t),0,cos(t)],hair)}})
   a.attach(2,m=>{
    // Broad lapels, a scarf and the straps he has worn into his shoulders.
    for(const s of sides){lock(m,[[s*.1,1.68,.32,.05,.014],[s*.17,1.52,.36,.1,.016],[s*.12,1.32,.36,.075,.014],[s*.03,1.17,.35,.01,.01]],hue(coat,'8a889a',.22),[0,0,1],fabric);m.tube(spline([[s*.2,1.735,-.26,.045],[s*.25,1.8,-.08,.05],[s*.25,1.74,.14,.05],[s*.235,1.56,.33,.048],[s*.27,1.36,.33,.045],[s*.36,1.2,.12,.042],[s*.34,1.14,-.16,.04]],2),'5b3a28',leather,7,.45);m.at(T(s*.235,1.56,.37),()=>{m.loop(0,0,0,.05,.012,'8f8b80',metal,14)})}
    for(let i=0;i<4;i++)stud(m,.012,1.34-.1*i,.345,.019,'c9a24c')
    // The coffin. It is not empty: something inside keeps knocking.
    m.at(chain(T(.02,1.42,-.56),Z(.1),X(-.06)),()=>{
     const shape=[[-.24,-.95],[.24,-.95],[.42,.45],[.26,.95],[-.26,.95],[-.42,.45]],wood='6b4630'
     for(const [z0,z1,k,c] of [[-.2,.2,1,wood],[-.27,-.2,1.07,hue(wood,'a9744a',.3)],[.2,.245,1.05,shade(wood,.8)]]){const f=shape.map(([x,y])=>[x*k,y*k]);for(const [z,n] of [[z1,1],[z0,-1]]){const c0=[0,0,z];for(let i=0;i<6;i++){const p=[...f[i],z],q=[...f[(i+1)%6],z];m.face(c0,...(n>0?[p,q]:[q,p]),null,shade(c,.92+.1*(i%2)),leather,1,1,[0,0,n])}}for(let i=0;i<6;i++){const p=f[i],q=f[(i+1)%6],l=hypot(q[0]-p[0],q[1]-p[1]);m.face([...p,z0],[...q,z0],[...q,z1],[...p,z1],shade(c,.8+.14*(i%3)),leather,1,1,[(q[1]-p[1])/l,-(q[0]-p[0])/l,0])}}
     m.at(T(0,0,-.275),()=>{for(const [x,y,w,h] of [[0,.2,.07,1.3],[0,.42,.5,.07]]){const q=[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([a,b])=>[x+a,y+b-.1]);m.face([...q[1],0],[...q[0],0],[...q[3],0],[...q[2],0],'c9a24c',metal,1,1,[0,0,-1])}for(const [x,y] of [[-.2,-.8],[.2,-.8],[-.38,.42],[.38,.42],[-.22,.85],[.22,.85]])stud(m,x,y,-.004,.03,'c9a24c')})
     for(const y of [-.45,.35])for(const s of sides)m.at(chain(T(s*(y<0?.35:.45),y,0),Y(s*PI/2)),()=>m.loop(0,-.04,.01,.07,.014,'8f8b80',metal,12))
     for(const y of [-.3,.3])m.tube([[-.4,y,.27,.02],[0,y,.29,.02],[.4,y,.27,.02],[.46,y,0,.02],[.4,y,-.29,.02],[0,y,-.31,.02],[-.4,y,-.29,.02],[-.46,y,0,.02],[-.4,y,.27,.02]],iron,metal,6)
     m.tube([[-.18,.78,-.27,.03],[-.2,.95,-.2,.035],[-.18,1.08,-.1,.03],[-.14,1.1,-.04,.028]],skin,hair,8);for(let i=0;i<3;i++)m.tube([[-.16+i*.03,1.1,-.05,.014],[-.15+i*.034,1.13,.03,.013],[-.145+i*.034,1.07,.07,.008]],skin,hair,6)
    })})
   for(const [i,s] of sides.entries())a.attach(4+3*i,m=>m.at(armFrame(cfg,s),()=>{const y=-armLength(cfg);m.loft([[y+.03,.142,.15],[y+.05,.15,.158],[y+.15,.158,.166],[y+.16,.13,.14]],18,hue(coat,'8a889a',.2),fabric);for(let j=0;j<3;j++)stud(m,s*(.13-.03*j),y+.1,.13+.012*j,.015,'c9a24c')}))
   a.attach(0,m=>{strap(m,cfg,4.6,.045,'2a2022',{grow:.02});m.at(T(0,1.0,.37),()=>band(m,[[-.05,-.045,0],[.05,-.045,0],[.05,.045,0],[-.05,.045,0],[-.05,-.045,0]],.012,'8f8b80',metal))})
  }}
 return frocked(kind,cfg)
}
function digger(kind){
 // Grimble's apprentices. They would dig for nothing, and they do.
 const fur='4a3f4c',light_='7b6a72',pink='d98f86',cfg={
  root:.42,chest:[.62,-.03],neck:[.86,.06],crown:[.92,.2],jaw:[.92,.3],style:2,heavy:.15,levels:2,bald:false,
  torso:[[.1,.3,-.1,.28,.06,0,'seat'],[.2,.34,-.2,.32,.16,0,'seat'],[.262,.44,-.25,.42,.25,0,'seat'],[.278,.56,-.255,.54,.275,mix(0,2,.4)],[.268,.68,-.25,.65,.26,mix(0,2,.8)],[.245,.79,-.235,.74,.235,2],[.21,.88,-.2,.81,.23,2],[.17,.94,-.14,.85,.235,mix(2,17,.6)]],
  head:[['nape',.158,1.0,-.06,.87,.26,mix(17,1,.5)],['skull',.16,1.065,.02,.885,.31,1],['skull',.15,1.08,.11,.9,.36,1],['skull',.122,1.05,.2,.915,.41,1],['snout',.084,1.005,.3,.928,.47,1],['snout',.056,.982,.4,.935,.525,1],['nose',.045,.978,.46,.936,.552,1],['nose',.022,.966,.495,.945,.552,1]],
  arm:{rows:[4,7],shoulder:[.225,.77,.02],spread:.55,upper:.19,lower:.18,bulk:[.088,.074,.07,.076,.066],hand:{size:.19,fingers:5,claw:.085,closed:0,skin:pink,nail:'efe2c4'}},
  leg:{rows:[0,2],hip:[.12,.38,0],knee:[.15,.22,.06],ankle:[.155,.075,-.02],bulk:[.105,.076,.062,.058,.046],foot:{length:.24,wide:.075,toes:4,pad:.07,claw:.035,skin:pink,nail:'efe2c4',heel:.15}},blend:[.08,.06,.85],
  paint(g,{x,y,z,ny,nz}){
   if(g==='nose'||g==='hand'||g==='foot')return pink
   if(g==='seat'||g==='leg')return ['5a6a4a',fabric,.85+.12*sin(y*60+x*23)]
   if(g==='snout')return hue(light_,pink,sat((z-.42)*7))
   const c=hue(fur,light_,.55*sat(-ny*1.1+nz*.4));return g==='skull'?hue(c,light_,.4*sat(nz)):c
  },
  dress(a){
   a.attach(1,m=>{
    muzzle(m,.965,.552,.042,.026,'c8706c');for(let i=0;i<11;i++){const t=i*TAU/11;m.tube([[.022*cos(t),.957+.018*sin(t),.55,.012],[.056*cos(t),.957+.046*sin(t),.563,.0095],[.078*cos(t),.957+.064*sin(t),.556,.003]],hue(pink,'ffc6b8',.3),hair,6)}
    // Round smoked glasses. Even a candle is too bright for him.
    for(const s of sides){m.at(chain(T(s*.066,1.02,.36),Y(s*.36),X(-.25)),()=>{m.loop(0,0,.012,.045,.009,'a9854a',metal,16);});m.at(chain(T(s*.066,1.02,.358),Y(s*.36),X(PI/2-.25)),()=>m.loft([[.004,.042],[.016,.034],[.022,.004]],14,'27384a',metal));m.tube([[s*.1,1.025,.34,.006],[s*.15,1.02,.2,.006],[s*.15,1.0,.12,.006]],'a9854a',metal,5)}m.tube([[-.03,1.03,.375,.006],[0,1.042,.385,.007],[.03,1.03,.375,.006]],'a9854a',metal,5)
    for(const s of sides)for(let i=0;i<3;i++)band(m,[[s*.05,.965-i*.008,.46],[s*(.13+i*.01),.985-i*.03,.46],[s*(.2+i*.008),.97-i*.05,.42,.25]],.0022,'f4e6d0',hair,4)
    // A felt cap and the only light he will accept.
    m.loft([[1.03,.168,.17],[1.05,.176,.178],[1.07,.15,.15],[1.15,.128,.13],[1.19,.07,.07],[1.2,.01,.01]].map(([y,w,d])=>[y,w,d,0,.1-.02*(y-1.03)*8]),20,'6b3a35',fabric);m.tube(steps(25,t=>[.152*sin(t*TAU),1.078,.095+.152*cos(t*TAU),.012]),'c9a864',fabric,6);taper(m,.02,1.185,.1,.12,.03);for(let i=0;i<5;i++){const t=i*1.25;m.tube([[.03+.03*sin(t),1.2,.1+.03*cos(t),.02],[.1*sin(t),1.16,.09+.1*cos(t),.018],[.13*sin(t),1.11-.03*(i%2),.09+.13*cos(t),.003]],wax,leather,6)}
   })
   a.attach(17,m=>{m.tube(steps(25,t=>[.19*sin(t*TAU),.88+.02*cos(t*TAU),.05+.2*cos(t*TAU),.036]),'b8452f',fabric,7);lock(m,[[.02,.87,.25,.05,.02],[.05,.8,.29,.07,.012],[.07,.7,.29,.05,.008],[.06,.64,.29,.004,.004]],'b8452f',[0,0,1],fabric);lock(m,[[-.01,.87,.25,.04,.02],[-.05,.8,.29,.06,.012],[-.08,.72,.28,.004,.006]],'9c3a28',[0,0,1],fabric)})
   a.attach(2,m=>{surface(m,32,8,(u,v)=>hoop(cfg,6.4-3*v,.02+.008*sin(v*PI))(.42+(TAU-.84)*u),(u,v)=>shade(hue('5a6a4a','3a4234',.4*fall((u*5)%1-.5,.44)),.8+.25*sin(v*PI)),fabric,{flip:-1})
    for(const s of sides)band(m,steps(9,t=>hoop(cfg,6.4-3*t,.03)(s*.42)),.011,'3a4234',fabric);for(let i=0;i<3;i++)stud(m,.0+.1,.74-.09*i,.262+.014*i,.016,'c9a24c')
    // His own little spade, tucked in at the back.
    m.at(chain(T(-.02,.68,-.3),Z(.7),X(-PI/2)),()=>spade(m,.46))})
   a.attach(0,m=>{strap(m,cfg,2.75,.026,'4a3026',{grow:.02});m.tube([[.2,.52,.17,.03],[.22,.44,.19,.062],[.215,.36,.18,.05],[.21,.33,.17,.01]],'8a5a38',leather,9)})
   mandible(a,{rows:[[.3,.09,.93,.875],[.38,.062,.935,.895],[.45,.036,.938,.91],[.49,.018,.94,.92]],skin:light_,teeth:[[.012,.945,.47,.03,.009]]})
  }}
 return brute(kind,cfg)
}
function wick(kind){
 // A stub that was thrown out before it was done. It holds a grudge.
 const cfg={
  root:.38,chest:[.66,0],neck:[.92,0],crown:[1.0,0],style:2,heavy:0,levels:2,
  torso:[[.1,.26,-.09,.25,.09,0],[.165,.31,-.155,.3,.155,0],[.172,.42,-.16,.41,.16,0],[.158,.56,-.148,.55,.15,mix(0,2,.5)],[.152,.68,-.142,.67,.143,2],[.153,.8,-.142,.79,.143,2],[.15,.92,-.14,.91,.142,mix(2,17,.5)]],
  head:[['face',.152,1.02,-.142,1.0,.144,mix(17,1,.5)],['face',.156,1.15,-.145,1.13,.146,1],['face',.15,1.27,-.138,1.25,.14,1],['lip',.16,1.33,-.15,1.31,.152,1],['pool',.115,1.325,-.105,1.315,.108,1],['pool',.05,1.3,-.045,1.3,.046,1]],
  arm:{rows:[4,6],cols:[3,2],shoulder:[.145,.76,0],spread:.62,upper:.2,lower:.22,bulk:[.05,.042,.038,.044,.036],hand:{size:.13,fingers:3,claw:.05,closed:0,skin:shade(wax,.86),nail:'3a2a26'}},
  leg:{rows:[0,2],cols:[3,2],hip:[.085,.33,0],knee:[.105,.19,.03],ankle:[.11,.06,-.01],bulk:[.06,.05,.044,.046,.05],foot:{length:.2,wide:.07,toes:3,pad:.06,skin:shade(wax,.86),nail:'c98f55',heel:.2}},blend:[.06,.05,.88],
  sculpt(v){const [x,y,z]=v.pos,t=Math.atan2(x,z)
   if(abs(x)<.18){const q=.012*sin(t*7+2*sin(y*4))*sat((1.28-y)*3);v.pos[0]+=q*sin(t);v.pos[2]+=q*cos(t);v.light*=1+4*q}
   if(z>.04&&y>.9){const eye=fall(abs(x)-.058,.034)*fall(y-1.14-.12*(abs(x)-.058),.036),mouth=fall(x,.088)*fall(y-1.01+.9*x*x*4,.026);v.pos[2]-=.075*eye+.07*mouth;v.light*=1-.75*sat(eye+mouth);v.pos[2]+=.02*fall(abs(x)-.058,.05)*fall(y-1.195,.016)}},
  paint(g,{x,y,z,ny}){
   if(g==='pool')return ['ffc869',-2,1]
   const eye=fall(abs(x)-.058,.03)*fall(y-1.14-.12*(abs(x)-.058),.032),mouth=fall(x,.078)*fall(y-1.01+3.6*x*x,.02),q=(g==='face'&&z>.02)?sat((eye+mouth)*1.6-.3):0
   if(q>.72)return [hue('ff7a22','ffd877',q*q),-2,1]
   return [hue(hue(hue(wax,'f8b765',.5*sat((y-.95)*2)),'b0743f',.5*sat((.6-y)*1.3)),'4a2018',q),leather,1+.12*sat((y-1)*3)]
  },
  dress(a){
   a.attach(1,m=>{pour(m,(t,k,g)=>[(.152+g)*sin(t),1.34-k,(.142+g)*cos(t)],{to:.045,long:.13,drips:9,seed:8,grow:.022,cols:44});m.tube([[0,1.28,0,.018],[.005,1.38,0,.014],[.02,1.42,0,.01]],'2b2022',ink,6);blaze(m,.008,1.36,.005,.115)})
   a.attach(0,m=>{pour(m,(t,k,g)=>[(.166+g)*sin(t),.5-k,(.158+g)*cos(t)],{to:.04,long:.16,drips:10,seed:3,grow:.02,cols:40})
    // What is left of the brass cup he stood in.
    m.loft([[.24,.12],[.26,.19],[.31,.2],[.32,.17]],18,hue(bronze,verdigris,.3),metal,{cap:false})})
  }}
 return brute(kind,cfg)
}
function votive(kind){
 // Somebody carved a sleeper into it. Seven of these keep Old Tallow whole.
 const a=new Creature(kind),glass='7a2f3a'
 const rows=[[.42,.02,.42,0,'foot'],[.4,.09,.4,0,'foot'],[.3,.16,.3,0,'wax'],[.265,.4,.265,mix(0,2,.3),'wax'],[.255,.7,.255,2,'wax'],[.262,1,.262,mix(2,17,.5),'wax'],[.25,1.28,.25,mix(17,1,.6),'wax'],[.252,1.5,.252,1,'wax'],[.268,1.6,.268,1,'wax'],[.2,1.59,.2,1,'pool'],[.08,1.53,.08,1,'pool']]
 trunk(a.c,rows.map(([w,y,d,b,g])=>[g,w,y,-d,y,d,b]),16)
 for(const [id,p] of Object.entries({0:[0,.1,0],2:[0,.5,0],17:[0,1,0],1:[0,1.2,0],20:[0,1.2,0],15:[0,.1,.1],16:[0,.1,-.1],18:[0,1.2,0],19:[0,1.2,0],21:[1,1,0],22:[0,.1,-.1],23:[0,.1,-.1]}))a.joint(+id,...p)
 for(let i=0;i<2;i++){const s=i*2-1;for(let j=0;j<3;j++){a.joint(3+3*i+j,s*.2,1-.2*j,0);a.joint(9+3*i+j,s*.1,.3-.12*j,0)}}
 const sculpt=v=>{const [x,y,z]=v.pos,t=Math.atan2(x,z),q=.014*sin(t*9+2*sin(y*3))*sat((1.5-y)*3)*sat((y-.1)*6);v.pos[0]+=q*sin(t);v.pos[2]+=q*cos(t);v.light*=1+5*q
  if(z<.08||y<.3)return
  // A face with closed eyes, and two hands folded below it.
  const face=1.35*fall(x,.13)*fall(y-1.2,.19),nose=fall(x,.022)*sat((1.27-y)*14)*sat((y-1.13)*14),lid=fall(abs(x)-.062,.036)*fall(y-1.245,.024),lip=fall(x,.05)*fall(y-1.075,.014),brow=fall(abs(x)-.06,.06)*fall(y-1.3,.018)
  v.pos[2]+=.055*face+.07*nose+.03*brow+.03*lip-.042*fall(abs(x)-.062,.05)*fall(y-1.245,.045)+.03*lid;v.light*=1-.5*fall(abs(x)-.062,.045)*fall(y-1.222,.014)-.55*fall(y-1.092,.009)*fall(x,.05)-.4*fall(y-1.0,.04)*fall(x,.1)+.16*nose
  const hand=fall(abs(x)-.03-.22*sat(.78-y),.045)*sat((y-.55)*9)*sat((.9-y)*9);v.pos[2]+=.09*hand*(1+.2*sin(y*90));v.light*=1-.5*fall(x,.014)*hand+.1*hand}
 a.survey(2,sculpt)
 a.attach(1,m=>{pour(m,(t,k,g)=>[(.262+g)*sin(t),1.615-k,(.262+g)*cos(t)],{to:.06,long:.62,drips:12,seed:6,grow:.028,cols:60,turns:[.75,TAU-.75]});pour(m,(t,k,g)=>[(.262+g)*sin(t),1.615-k,(.262+g)*cos(t)],{to:.05,long:.12,drips:5,seed:3,grow:.024,cols:20,turns:[-.8,.8]})
  for(const s of sides){band(m,[[s*.026,1.238,.3],[s*.045,1.226,.309],[s*.066,1.223,.306],[s*.09,1.232,.288]],.0075,'8a5534',leather,6);for(let i=0;i<3;i++)band(m,[[s*(.045+i*.018),1.226,.309-.006*i],[s*(.05+i*.022),1.208,.308-.007*i]],.0045,'8a5534',leather,4);band(m,[[s*.03,1.318,.298],[s*.065,1.33,.292],[s*.1,1.316,.272]],.008,'c08a55',leather,6)}
  band(m,[[-.036,1.09,.311],[-.012,1.083,.321],[.012,1.083,.321],[.036,1.09,.311]],.008,'8a5534',leather,6);m.tube([[0,1.5,0,.03],[.01,1.66,0,.024],[.03,1.72,0,.014]],'2b2022',ink,7);blaze(m,.012,1.62,.005,.17)})
 a.attach(0,m=>{pour(m,(t,k,g)=>[(.3+.12*k*3+g)*sin(t),.34-k,(.3+.12*k*3+g)*cos(t)],{to:.12,long:.2,drips:15,seed:9,grow:.03})
  // An iron ring with chains keeps it where it was lit.
  m.tube(steps(33,t=>[.43*sin(t*TAU),.05,.43*cos(t*TAU),.035]),iron,metal,8);for(let i=0;i<4;i++){const t=i*PI/2+.5;m.at(chain(T(.47*sin(t),.05,.47*cos(t)),Y(t)),()=>m.loop(0,0,0,.055,.014,iron,metal,10))}
  for(let i=0;i<6;i++){const t=i*1.1+.4;taper(m,.38*sin(t),.06,.38*cos(t),.14+.24*wild(i,2),.036,{lit:i%2===0,c:i%3===1?'c96f62':wax})}})
 a.soft=null
 return a.finish((g,{pos:[x,y,z],normal:[nx,ny,nz],light:l})=>{
  if(g==='pool')return ['ffc869',-2]
  const heat=sat((y-.9)*1.3);return [shade(hue(hue(wax,'ffb661',.45*heat),'a9713e',.45*sat(.5-y)),(l*.62+.42+.08*nz+.1*ny)*(1+.14*heat)),leather]
 },2,sculpt)
}

// The three wardens are sculpted in clay, each in a file of their own.
const people={mourner,acolyte,verger,bearer,digger,wick,votive,tallow,sexton,unrung}
export const vaultKinds=Object.keys(people)
export const vaultfolk=kind=>people[kind](kind)
