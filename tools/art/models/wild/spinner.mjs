// Orb weavers and their relations. The hind body swings from a thin waist
// and every leg ends in a point.
import {TAU,PI,T,X,Y,Z,S,chain} from '../../render/math.mjs'
import {surface,spline,hue,shade,lock,band,hair,leather,ink,cream,metal,gold,stone} from '../people/sculpt.mjs'
import {jewel} from '../people/insignia.mjs'
import {arc,mix,sat,fall,steps,Creature,trunk,tuft} from './sculpt.mjs'
const {cos,sin,abs,max,min}=Math
const looks={
 // Shell, legs, bands, marking, eyes
 spinner:['4a3a4a','33262f','b9854a','e8b75a','ff5a3a'],
 hoarspinner:['a9c6dc','4a6488','eaf6fb','7fe0ff','2fe6ff'],
 goldspinner:['e0a43a','4a2a22','ffd97a','8a2f2a','7affc0'],
 thimble:['5b2f56','2a1a2e','d98fb5','f2d9a0','9dff7a']
}
// Hip, knee and point of each leg on one side, front to back.
const legs=[
 [[.13,.5,.36],[.42,.93,.66],[.6,.02,1.02]],[[.165,.49,.26],[.6,.95,.36],[.99,.02,.48]],
 [[.165,.49,.14],[.6,.94,-.08],[1.0,.02,-.26]],[[.13,.5,.04],[.46,.97,-.42],[.72,.02,-.95]]
]
export function spinner(kind){
 const [shell,limb,ring,mark,look]=looks[kind],queen=kind==='thimble',ice=kind==='hoarspinner'
 const a=new Creature(kind)
 a.joint(0,0,.5,.12);a.joint(1,0,.5,.3);a.joint(18,0,.52,-.05);a.joint(19,-.055,.47,.55);a.joint(20,.055,.47,.55)
 const big=queen?1.12:1
 trunk(a.c,[
  ['tip',.03,.5,-1.12,.44,-1.1,18],['back',.12,.6,-1.08,.38,-1.03,18],['back',.25,.78,-.99,.31,-.92,18],['back',.345,.94,-.84,.27,-.77,18],
  ['back',.385,1.0,-.64,.27,-.6,18],['back',.36,.96,-.44,.3,-.42,18],['back',.27,.84,-.27,.36,-.27,18],['back',.15,.67,-.15,.42,-.15,mix(18,0,.25)],
  ['waist',.062,.555,-.075,.46,-.075,mix(18,0,.6)],['chest',.1,.58,-.02,.42,-.02,0],['chest',.19,.64,.06,.39,.06,0],['chest',.225,.67,.17,.385,.17,0],
  ['chest',.215,.66,.29,.39,.29,mix(0,1,.4)],['head',.175,.645,.39,.41,.39,mix(0,1,.8)],['head',.14,.625,.47,.43,.47,1],['head',.095,.585,.525,.45,.52,1]
 ].map(([g,w,y,z,lo,f,b])=>g==='back'||g==='tip'?[g,w*big,.5+(y-.5)*big,z*big,.5+(lo-.5)*big,f*big,b]:[g,w,y,z,lo,f,b]),18)
 for(let i=0;i<2;i++){
  const s=i*2-1
  for(const [n,[hip,knee,toe]] of legs.entries()){
   const j=2+2*(n+4*i),at=([x,y,z])=>[s*x,y,z],h=at(hip),k=at(knee),t=at(toe),r=n===0?.047:.042
   a.joint(j,...h);a.joint(j+1,...k);a.joint(21+n+4*i,...t)
   const along=(p,q,u,lift=0)=>[p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u+lift,p[2]+(q[2]-p[2])*u]
   a.attach(j,m=>{
    // Coxa, a swollen femur and a small patella at the bend.
    m.tube([[h[0]*.7,h[1]-.02,h[2],.05],[...along(h,k,.04),.054],[...along(h,k,.13,.02),.034]],hue(limb,shell,.3),leather,9)
    m.tube(spline([[...along(h,k,.1,.01),r*.6],[...along(h,k,.28,.06),r*1.28],[...along(h,k,.55,.075),r*1.2],[...along(h,k,.82,.04),r*.86],[...along(h,k,.97),r*.82]],2),limb,leather,9)
    for(const u of [.42,.78])m.tube([[...along(h,k,u-.04,.066),r*1.25],[...along(h,k,u,.07-.02*u),r*1.3],[...along(h,k,u+.04,.066-.03*u),r*1.2]],ring,leather,9)
    for(let q=0;q<9;q++){const u=.2+q*.085,[x,y,z]=along(h,k,u,.06),w=q%2?1:-1;m.tube([[x,y+r,z+w*r*.4,.006],[x+s*.015,y+r+.06,z+w*.045,.001]],ice?'e6fbff':hue(limb,ring,.5),hair,4)}
   })
   a.attach(j+1,m=>{
    m.tube(spline([[k[0],k[1]+.012,k[2],r*.72],[...along(k,t,.05,.02),r*1.12],[...along(k,t,.22,.02),r*.86],[...along(k,t,.5,.01),r*.74],[...along(k,t,.6),r*.5],[...along(k,t,.85),r*.4],[...t,.004]],2),limb,leather,8)
    for(const u of [.3,.62])m.tube([[...along(k,t,u-.035,.014),r*(1-u*.62)],[...along(k,t,u,.012),r*(1.1-u*.62)],[...along(k,t,u+.035,.01),r*(.96-u*.62)]],ring,leather,8)
    if(queen||kind==='goldspinner'){const [x,y,z]=along(k,t,.02);m.tube([[x,y,z,.04],[x+s*.03,y+.1,z,.022],[x+s*.05,y+.17,z,.001]],mark,leather,6)}
    for(let q=0;q<7;q++){const u=.12+q*.1,[x,y,z]=along(k,t,u);m.tube([[x+s*r*.5,y,z,.005],[x+s*(r+.05),y+.03,z+(q%2?.03:-.03),.001]],ice?'e6fbff':hue(limb,ring,.5),hair,4)}
   })
  }
  // Fangs fold under the face. Palps taste the way ahead.
  a.attach(19+i,m=>{
   m.tube([[s*.05,.5,.49,.045],[s*.055,.47,.555,.05],[s*.056,.415,.58,.038]],hue(shell,limb,.4),leather,9)
   m.tube([[s*.055,.42,.58,.026],[s*.05,.36,.585,.02],[s*.03,.295,.555,.0015]],ice?'7fd8f0':'1c1218',metal,8)
  })
  a.attach(1,m=>{
   m.tube(spline([[s*.11,.46,.45,.026],[s*.17,.5,.58,.022],[s*.17,.42,.7,.02],[s*.14,.3,.76,.024],[s*.13,.23,.77,.004]],2),limb,leather,7)
   // Four pairs of eyes, the great ones in the middle.
   for(const [x,y,z,r] of [[.036,.56,.532,.032],[.095,.575,.49,.021],[.055,.615,.485,.017],[.115,.62,.435,.014]]){m.tube([[s*x,y,z-r*.6,r*.75],[s*x,y,z,r],[s*x*1.02,y+r*.08,z+r*.62,r*.62],[s*x*1.02,y+r*.1,z+r*.86,.001]],look,-2,9);m.tube([[s*(x+r*.3),y+r*.45,z+r*.55,r*.2],[s*(x+r*.3),y+r*.5,z+r*.7,.001]],'ffffff',-2,5)}
  })
 }
 a.attach(18,m=>{
  const b=big
  for(let i=0;i<34;i++){
   const t=i*2.39996,u=.12+.78*((i*.618)%1),z=-.95*u-.12,r=.36*sin(u*PI)**.6
   if(cos(t)<-.25)continue
   const x=r*sin(t)*b,y=.62+(r*cos(t)*.95)*b,zz=z*b
   tuft(m,[[x*.96,y-.01,zz,.012],[x*1.06,y+.035*cos(t)+.01,zz-.04,.013],[x*1.13,y+.075*cos(t)+.012,zz-.1,.001]],ice?(i%2?'f2fbff':'b9dcee'):hue(shell,ring,.25+.3*(i%3)),[sin(t),cos(t),0])
  }
  for(const s of sides_)m.tube([[s*.03,.48,-1.08*b,.03],[s*.045,.47,-1.16*b,.02],[s*.04,.475,-1.22*b,.003]],ring,leather,7)
  if(queen){
   // Pins, a lost thimble and a year's worth of thread.
   for(let i=0;i<7;i++){const t=(i-3)*.42,z=-.5-.12*cos(i*2);m.tube([[.36*sin(t),.62+.42*cos(t),z,.008],[.5*sin(t),.64+.62*cos(t),z-.1,.006]],'dfe5ea',metal,5);m.tube([[.5*sin(t),.62+.62*cos(t),z-.1,.001],[.505*sin(t),.645+.625*cos(t),z-.102,.026],[.51*sin(t),.665+.64*cos(t),z-.105,.001]],['e8443f','4bd6c2','ffd25a'][i%3],-17,8)}
   m.at(chain(T(0,1.06,-.7),X(-.3)),()=>{m.loft([[-.04,.115,.115],[.02,.108,.108],[.12,.09,.09],[.17,.07,.07],[.185,.03,.03]],18,'e0b455',metal);m.tube(steps(23,t=>[.116*sin(t*TAU),-.03,.116*cos(t*TAU),.014]),gold,metal,6);for(let r=0;r<3;r++)for(let j=0;j<12;j++){const t=j/12*TAU+r*.26;m.tube([[(.107-.008*r)*sin(t),.03+.036*r,(.107-.008*r)*cos(t),.008],[(.112-.008*r)*sin(t),.032+.036*r,(.112-.008*r)*cos(t),.003]],'9a6a2c',metal,5)}})
  }
  if(ice)for(let i=0;i<7;i++){const t=(i-3)*.33,z=-.42-.08*(i%3);m.tube([[.34*sin(t),.6+.38*cos(t),z,.045],[.42*sin(t),.62+.56*cos(t),z-.07,.03],[.47*sin(t),.63+.68*cos(t),z-.12,.001]],i%2?'e6fbff':'a6e2f6',stone,5)}
 })
 return a.finish((g,{pos:[x,y,z],normal:[nx,ny,nz],light})=>{
  const b=.05*sin(40*z+13*x)
  let c=shell
  if(g==='back'||g==='tip'){
   // A pale cross runs down the back between dark chevrons.
   const zz=z/big,chev=sat((cos(zz*23+abs(x)*19)-.25)*3)*sat(ny*2-.3),line=fall(x,.045)*sat(ny*3-1.2)
   c=hue(hue(hue(shell,limb,sat(-ny*1.2)),ring,.55*chev),mark,sat(line+fall(abs(x)-.13,.035)*fall(zz+.55,.045)*sat(ny*2)))
  }else if(g==='chest'||g==='head')c=hue(hue(shell,limb,.45),ring,.5*fall(abs(x)-.1,.03)*sat(ny*2-.5))
  else c=limb
  return [shade(c,light+.08+b),leather]
 },2)
}
const sides_=[-1,1]
