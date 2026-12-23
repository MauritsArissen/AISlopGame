// Mudgills. A gurnard that learned to stand: the head is a third of the
// whole animal and most of that is mouth.
import {brute,armFrame,gripFrame,brush,hoop,strap,hanging,wraps,mix,sat,fall,steps,tuft,mandible,sides,TAU,PI,T,X,Y,Z,S,chain,surface,hue,shade,lock,band,stud,hair,leather,ink,cream,metal,fabric,gold} from './brute.mjs'
import {jewel} from '../people/insignia.mjs'
const {cos,sin,abs,max,min}=Math
const looks={
 // Back, belly, fins, iris, spots, cloth, trim, lure
 gill:['5f7f5c','e6c98c','d9743a','ffd23f','31484a','7a5a3a','b9a27a',null],
 deepgill:['2f4f7d','b8a9cf','c0509a','8dfff0','1b2547','3b2f5c','8fd8d0','9dfff2'],
 brinejaw:['8a3f45','f0c896','f0a83c','a6ff6a','40202c','2f5a62','e8b750','b6ff7a']
}
const plan={
 root:.6,chest:[.82,-.04],neck:[1.08,0],crown:[1.14,.12],jaw:[1.1,.2],style:3,heavy:.6,
 eye:[.206,1.335,.36,.062,1.06,.12],
 torso:[
  [.1,.46,-.11,.44,.05,0,'seat'],[.2,.53,-.2,.51,.14,0,'seat'],[.25,.63,-.23,.6,.215,0],
  [.268,.74,-.24,.7,.245,mix(0,2,.4)],[.268,.85,-.255,.8,.245,mix(0,2,.8)],[.268,.95,-.26,.89,.245,2],
  [.27,1.05,-.245,.97,.26,2],[.272,1.14,-.205,1.03,.285,mix(2,17,.4)]
 ],
 head:[
  ['nape',.28,1.235,-.135,1.06,.325,mix(17,1,.35)],['nape',.295,1.325,-.03,1.075,.38,mix(17,1,.75)],
  ['skull',.302,1.392,.08,1.088,.44,1],['skull',.293,1.408,.19,1.1,.5,1],['skull',.268,1.372,.3,1.11,.555,1],
  ['snout',.24,1.298,.4,1.12,.6,1],['snout',.198,1.222,.5,1.13,.632,1],['snout',.12,1.17,.58,1.14,.65,1]
 ],
 arm:{rows:[3,6],shoulder:[.245,.96,.01],spread:.52,upper:.27,lower:.28,bulk:[.085,.058,.05,.066,.044],hand:{size:.15,fingers:3,claw:.03}},
 leg:{rows:[0,2],hip:[.125,.55,0],knee:[.185,.31,.1],ankle:[.19,.085,-.05],bulk:[.105,.07,.064,.058,.042],
  foot:{length:.33,wide:.11,toes:3,pad:.08,claw:.024,heel:.1}},
 blend:[.11,.09,1.06]
}
// Rays with a skin stretched between them. Each ray is a root and a tip.
export function fin(m,rays,skin,edge,{dip=.16,mat=leather,spine=.008,ribs}={}){
 const n=rays.length-1,at=(u,v)=>{
  const k=min(n-1e-6,u*n),i=Math.floor(k),q=k-i,[a,b]=rays[i],[c,d]=rays[i+1],len=v*(1-dip*sin(q*PI))
  return a.map((p,j)=>{const lo=p+(c[j]-p)*q,hi=b[j]+(d[j]-b[j])*q;return lo+(hi-lo)*len})
 }
 for(const flip of [1,-1])surface(m,n*4,6,at,(u,v)=>{
  const q=(u*n)%1
  return shade(hue(skin,edge,sat(v*1.5-.55)),.84+.2*abs(q-.5)*2+.1*v)
 },mat,{flip})
 if(spine)for(const [a,b] of rays){
  const mid=a.map((p,j)=>(p+b[j])/2)
  m.tube([[...a,spine*1.5],[...mid,spine],[...b,spine*.3]],ribs||hue(skin,edge,.75),mat,5)
 }
}
function spear(m,king,trim){
 m.tube([[0,0,-.62,.012],[0,.004,-.3,.016],[.004,0,0,.017],[0,-.003,.4,.016],[0,0,.72,.014]],'7a5a40',leather,7)
 for(let i=0;i<6;i++)m.tube(steps(9,t=>[.022*cos(t*TAU),.022*sin(t*TAU),.63+i*.018,.008]),'c9b48a',fabric,5)
 if(king){
  // A ship's anchor straightened into a fork.
  for(const x of [-1,0,1])m.tube([[0,0,.68,.02],[0,x*.09,.74,.022],[0,x*.12,.86,.02],[0,x*.11,.99+.07*(x===0),.003]],trim,metal,7)
  for(const x of [-1,0,1])for(const f of [-1,1])m.tube([[0,x*.115,.93,.012],[0,x*.115+f*.035,.88,.002]],trim,metal,5)
  jewel(m,0,0,.74,.04,'5ff0d0')
 }else{
  // A swordfish bill, barbed with shell.
  m.tube([[0,0,.68,.026],[0,0,.78,.028],[0,.004,.92,.017],[0,.006,1.08,.002]],'e9dcc2',leather,7,.55)
  for(let i=0;i<3;i++)for(const f of [-1,1])m.tube([[0,f*.015,.76+i*.06,.011],[0,f*(.06-.01*i),.72+i*.06,.002]],'e9dcc2',leather,5,.6)
 }
}
export function gillfolk(kind){
 const [back,belly,finny,iris,spot,cloth,trim,lure]=looks[kind],king=kind==='brinejaw',deep=kind==='deepgill'
 const cfg={...plan,iris,levels:2,
  arm:{...plan.arm,hand:{...plan.arm.hand,skin:hue(back,belly,.35),nail:'2c3436'}},
  leg:{...plan.leg,foot:{...plan.leg.foot,skin:hue(back,belly,.3),nail:'2c3436'}},
  sculpt(v){
   const [x,y,z]=v.pos,h=(v.weights[1]||0)
   if(h>.5){
    // The eye sits in a raised turret. A ridge runs to the lip.
    const d=Math.hypot(abs(x)-.225,y-1.335,z-.33)
    v.pos[0]+=Math.sign(x)*.035*fall(d,.1);v.pos[1]+=.025*fall(d,.12)
    v.pos[1]+=.03*fall(x,.05)*sat((z-.05)*5)*sat((.5-z)*6)
    v.light*=1-.22*fall(d-.1,.03)
   }
   // Three gill slits behind the cheek.
   for(let i=0;i<3;i++){const e=fall(z-.02-i*.052+.25*(y-1.1),.011)*fall(y-1.12,.085)*sat((abs(x)-.18)*12);v.pos[0]-=Math.sign(x)*.018*e;v.light*=1-.5*e}
  },
  paint(g,{x,y,z,nx,ny,nz}){
   const under=sat(nz*1.1-ny*.5-.2),blot=sat((cos(y*27+z*9)*cos(z*31+x*24-y*6)-.34)*5)
   const skin=hue(hue(back,belly,under*.95),spot,blot*.75*sat(1-under*1.5))
   switch(g){
    case 'seat':return [cloth,fabric,.75]
    case 'body':case 'nape':return [skin,leather,1+.05*sin(y*74)*sat(-nz)]
    case 'skull':case 'snout':{
     const roof=sat(-ny*3-1.8)*sat((z-.2)*9)
     return [hue(hue(hue(back,belly,sat(-ny*1.5+.1-sat((y-1.2)*5))),spot,blot*.7*sat(ny+.4)),'7a2f3c',roof),leather]
    }
    case 'arm':case 'forearm':return [hue(hue(back,belly,.25+.3*nz),spot,.6*blot),leather]
    case 'leg':return [hue(cloth,spot,.3),fabric,.85+.1*sin(y*60)]
    case 'shin':return [hue(hue(back,belly,.2),spot,.5*blot),leather]
    default:return [hue(back,belly,.35),leather]
   }
  },
  dress(a){
   mandible(a,{rows:[[.17,.262,1.1,.965],[.32,.262,1.106,.955],[.45,.238,1.114,.975],[.55,.192,1.12,1.005],[.61,.125,1.124,1.04],[.64,.05,1.126,1.08]],skin:hue(belly,back,.12),mat:leather,gum:'8a3342',tongue:'d26a72',fang:'f4ecd2',
    teeth:[...steps(8,k=>[.03+.2*k,1.116,.62-.3*k*k,.07-.025*((k*7)%2),.0105]),],
    upper:steps(7,k=>[.05+.18*k,1.128,.625-.27*k*k,-.05+.012*((k*6)%2),.0105])})
   a.attach(1,m=>{
    // Dorsal sail over the brow and a fan behind each cheek.
    const n=king?9:7
    fin(m,steps(n,k=>[[0,1.36+.05*sin(k*PI)-.12*k*k,.24-.4*k],[0,1.5+(king?.24:.15)*sin(.5+k*2.3)-.14*k,.18-.56*k]]),finny,hue(finny,spot,.55))
    for(const s of sides)fin(m,steps(6,k=>{const t=1.25-k*2.4;return [[s*(.285-.01*k),1.2+.07*sin(t),.05-.04*k],[s*(.4+.17*cos(t)),1.21+(king?.3:.24)*sin(t),-.1-.09*k]]}),finny,hue(finny,spot,.55),{dip:.22})
    for(const s of sides){
     // Barbels taste the mud.
     m.tube([[s*.1,1.13,.64,.016],[s*.13,1.05,.7,.012],[s*.15,.94,.7,.009],[s*.14,.86,.74,.002]],hue(belly,finny,.4),leather,6)
     m.tube([[s*.05,1.175,.63,.012],[s*.052,1.18,.642,.004]],'1c1a26',ink,6)
    }
    if(lure){
     m.tube([[0,1.4,.2,.022],[0,1.56,.3,.015],[0,1.64,.48,.011],[0,1.58,.64,.009],[0,1.53,.68,.011]],hue(back,finny,.3),leather,7)
     m.tube([[0,1.545,.67,.012],[0,1.51,.69,.042],[0,1.465,.69,.044],[0,1.43,.685,.004]],lure,-2,10)
    }
    if(king){
     // Coral and coins hammered into a crown.
     m.tube(steps(29,t=>[.2*sin(t*TAU),1.425-.03*cos(t*TAU),.13+.15*cos(t*TAU),.022]),gold,metal,7)
     for(let i=0;i<9;i++){const t=i/9*TAU,x=.2*sin(t),z=.13+.15*cos(t),y=1.43-.03*cos(t);m.tube([[x,y,z,.022],[x*1.15,y+.09,z*1.1-.01,.017],[x*1.3+.02*sin(i*5),y+.17+.04*(i%2),z*1.15-.02,.004]],i%2?'f07a5a':'f6c9a0',leather,6);if(i%3===0)jewel(m,x*1.08,y,z+.02,.03,'5ff0d0')}
    }
   })
   a.attach(2,m=>{
    fin(m,steps(7,k=>[[0,1.1-.42*k,-.22-.05*sin(k*PI)],[0,1.2-.5*k+.02*sin(k*9),-.42-.09*sin(k*PI)]]),finny,hue(finny,spot,.55))
    // A net worn as a sash, floats and all.
    const path=steps(17,t=>hoop(cfg,2.6+3.4*t,.03)(1-2*t))
    for(const d of [-.03,0,.03])m.tube(path.map(([x,y,z])=>[x+d*.6,y+d,z+.004,.009]),trim,fabric,5)
    for(let i=1;i<8;i++){const [x,y,z]=path[i*2];stud(m,x,y,z+.02,i%3?.022:.034,i%3?cream:'d9604a')}
    if(deep||king)jewel(m,...path[8].map((v,i)=>i===2?v+.05:v),.06,lure,1.3,trim)
   })
   a.attach(0,m=>strap(m,cfg,2.2,.03,'5a3b2c',{grow:.02}))
   a.attach(15,m=>{
    hanging(m,u=>[(u-.5)*.3,.6-.012*cos((u-.5)*5),.225-.3*(u-.5)**2],.27,cloth,{seed:1.9,torn:.08,trim:king?gold:null,out:.02})
    // Kelp caught in the belt.
    for(let i=0;i<4;i++){const x=(i-1.5)*.1;lock(m,[[x,.6,.24,.014,.005],[x+.012,.49,.262,.024,.006],[x-.01,.37+.03*(i%2),.255,.02,.005],[x+.012,.27+.04*(i%2),.262,.002,.001]],i%2?'4f7a4a':'6d8f45',[0,0,1],leather)}
   })
   brush(a,[[0,.6,-.21,.07],[0,.45,-.36,.058],[0,.33,-.5,.042],[0,.27,-.64,.028],[0,.27,-.76,.012]],back,leather)
   a.attach(23,m=>fin(m,steps(6,k=>[[0,.275,-.66-.02*k],[0,.52-.5*k,-.93-.07*sin(k*PI)]]),finny,hue(finny,spot,.55)))
   for(const [i,s] of sides.entries()){
    a.attach(4+3*i,m=>m.at(armFrame(cfg,s),()=>{
     const {upper:U,lower:L}=cfg.arm
     fin(m,steps(5,k=>[[s*.05,-(U+L*(.15+.6*k)),-.02],[s*(.17-.03*k),-(U+L*(-.12+.7*k)),-.07]]),finny,hue(finny,spot,.55),{spine:.006})
     if(king)m.loft([[-(U+L*.95),.06,.062],[-(U+L*.9),.07,.072],[-(U+L*.7),.076,.078],[-(U+L*.66),.066,.068]],14,gold,metal,{cap:false})
    }))
    a.attach(5+3*i,m=>m.at(armFrame(cfg,s),()=>{const y=-(cfg.arm.upper+cfg.arm.lower)-.1;fin(m,[[[s*.02,y,.06],[s*.01,y-.09,.09]],[[s*.02,y,0],[s*.015,y-.11,0]],[[s*.02,y,-.06],[s*.01,y-.09,-.09]]],finny,finny,{spine:0})}))
    a.attach(10+3*i,m=>{const [x,y,z]=plan.leg.knee;fin(m,steps(4,k=>[[s*(x-.01),y-.02-.13*k,z-.06-.08*k],[s*(x+.03),y+.05-.16*k,z-.2-.07*k]]),finny,hue(finny,spot,.55),{spine:.005})})
   }
   a.attach(5,m=>m.at(gripFrame(cfg,-1),()=>spear(m,king||deep,king?gold:trim)))
  }
 }
 return brute(kind,cfg)
}
