// Cairns that got up. A dark core holds the light, and rough-hewn blocks
// ride on it the way stones ride on a frozen field.
import {brute,armFrame,hoop,mix,sat,fall,steps,sides,TAU,PI,T,X,Y,Z,S,chain,surface,hue,shade,lock,band,leather,metal,gold,tuft} from './brute.mjs'
import {stone} from '../people/sculpt.mjs'
import {jewel} from '../people/insignia.mjs'
import {rng} from '../../../../shared/world.mjs'
const {cos,sin,abs,max,min,hypot,acos,PI:pi}=Math
const looks={
 // Rock, sunlit rock, core, glow, growth
 cairn:['7d8590','b9bfc0','2a3340','6fe3ff','6f9a4a'],
 clinker:['5a4448','94665a','2b1518','ff8a2c',null],
 colossus:['c79a64','f0d59c','5a3a34','5ff0d8',null]
}
// Cut a block with random planes. Every plane keeps its own flat normal,
// and the edges between them are rubbed pale.
const cuts=new Map()
function planes(seed){
 if(cuts.has(seed))return cuts.get(seed)
 const r=rng(9173+seed*611),list=[]
 for(const [x,y,z] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]])list.push([x+(r()-.5)*.34,y+(r()-.5)*.34,z+(r()-.5)*.34,.74+r()*.1])
 for(let i=0;i<11;i++){const u=r()*2-1,t=r()*TAU,q=Math.sqrt(1-u*u);list.push([q*cos(t),u,q*sin(t),.8+r()*.13])}
 const out=list.map(([x,y,z,d])=>{const l=hypot(x,y,z);return [x/l,y/l,z/l,d,.9+r()*.2]})
 cuts.set(seed,out)
 return out
}
export function boulder(m,[x,y,z],[w,h,d],seed,color,edge,{turn=0,tilt=0,glow,moss}={}){
 const list=planes(seed),probe=(u,v)=>{
  const t=u*TAU,k=v*pi,dir=[sin(k)*sin(t),cos(k),sin(k)*cos(t)]
  let best=9,next=9,face=list[0]
  for(const p of list){
   const c=dir[0]*p[0]+dir[1]*p[1]+dir[2]*p[2]
   if(c<.05)continue
   const r=p[3]/c
   if(r<best){next=best;best=r;face=p}else if(r<next)next=r
  }
  const r=min(best,1.02)
  return {p:[dir[0]*r*w,dir[1]*r*h,dir[2]*r*d],face,rim:sat(1-(next-best)*26),dir}
 }
 m.at(chain(T(x,y,z),Y(turn),Z(tilt)),()=>surface(m,26,15,(u,v)=>probe(u,v).p,(u,v)=>{
  const {face,rim,dir}=probe(u,v),grain=.05*sin(dir[0]*23+dir[1]*17)*cos(dir[2]*21+dir[1]*9)
  let c=hue(color,edge,sat(.12+.62*rim+.28*max(0,face[1])))
  if(moss&&face[1]>.45)c=hue(c,moss,sat((face[1]-.45)*2.6)*(.65+.35*sin(dir[0]*19+dir[2]*13)))
  return shade(c,(face[4]+grain)*(.8+.28*sat(.6+.5*dir[1])))
 },stone,{closed:true,normal:(u,v)=>{const {face,dir,rim}=probe(u,v),k=.12+.3*rim,n=[0,1,2].map(i=>(face[i]*(1-k)+dir[i]*k)/[w,h,d][i]),l=hypot(...n)||1;return n.map(q=>q/l)}}))
 if(glow){
  // A vein of light splits the block.
  const r=rng(seed*37+5),t0=r()*TAU
  m.at(chain(T(x,y,z),Y(turn),Z(tilt)),()=>{
   const path=steps(7,k=>{const {p}=probe((t0+k*1.3+.2*sin(k*9+seed))/TAU%1,.26+.5*k);return [...p.map(q=>q*1.012),.011*(1-abs(k*2-1)**3)*(w+h)*2.4]})
   m.tube(path,glow,-2,5,.4)
  })
 }
}
const plan={
 root:.78,chest:[1.1,-.03],neck:[1.52,.04],crown:[1.6,.1],style:1,heavy:1,
 torso:[
  [.12,.6,-.1,.58,.09,0],[.21,.68,-.17,.66,.16,0],[.24,.79,-.18,.77,.18,0],[.235,.92,-.18,.89,.19,mix(0,2,.4)],
  [.3,1.05,-.22,1.02,.24,2],[.4,1.18,-.26,1.14,.29,2],[.44,1.31,-.28,1.27,.3,2],[.42,1.43,-.27,1.39,.29,2],[.28,1.51,-.2,1.47,.25,mix(2,17,.4)]
 ],
 head:[['core',.16,1.57,-.1,1.51,.21,mix(17,1,.6)],['core',.14,1.66,-.05,1.55,.22,1],['core',.13,1.75,0,1.62,.23,1],['core',.08,1.78,.08,1.69,.22,1]],
 arm:{rows:[5,8],shoulder:[.42,1.34,0],spread:.42,upper:.42,lower:.46,bulk:[.14,.1,.09,.13,.11],hand:{size:.2,fingers:0,closed:1}},
 leg:{rows:[0,2],hip:[.2,.74,0],knee:[.25,.43,.05],ankle:[.26,.12,-.02],bulk:[.14,.1,.1,.11,.1],foot:{length:.3,wide:.14,toes:0,pad:.12,heel:.4}},
 blend:[.1,.08,1.5]
}
export function stoneborn(kind){
 const [rock,edge,core,glow,moss]=looks[kind],great=kind==='colossus',hot=kind==='clinker'
 const cfg={...plan,levels:2,
  arm:{...plan.arm,hand:{...plan.arm.hand,skin:core}},leg:{...plan.leg,foot:{...plan.leg.foot,skin:core}},
  paint(g,{x,y,z,nz}){
   // Seams of light wander round the core and brighten at the heart.
   const seam=1-Math.abs(sin(x*11+2.4*sin(y*8+z*4))+.5*sin(y*14-z*9+x*4))*1.5,heart=.5+.5*Math.exp(-((y-1.2)**2)*5),t=sat(seam)**1.6*heart
   return [hue(shade(core,.42+.2*Math.max(0,nz)),glow,t),-2,1]
  },
  dress(a){
   const block=(joint,at,size,seed,o={})=>a.attach(joint,m=>boulder(m,at,size,seed,rock,edge,{moss,...o}))
   // Pelvis and belly.
   block(0,[0,.77,0],[.29,.17,.23],1);for(const s of sides)block(0,[s*.2,.7,.04],[.15,.15,.19],2+s,{tilt:s*.3})
   block(0,[.02,.94,.03],[.215,.12,.2],4,{turn:.5})
   // The chest is one great keystone with slabs leaning on it.
   block(2,[0,1.24,.05],[.4,.25,.29],5,{glow});block(2,[0,1.4,-.12],[.37,.2,.23],6)
   for(const s of sides){block(2,[s*.27,1.36,.1],[.21,.19,.23],8+s,{tilt:-s*.35});block(2,[s*.2,1.12,-.13],[.2,.21,.19],12+s,{tilt:s*.2})}
   block(17,[0,1.52,.0],[.21,.11,.19],15)
   a.attach(2,m=>{
    // The heart: a rune cut to the depth of the light.
    const [x,y,z]=[0,1.27,.36]
    if(great){for(let i=0;i<8;i++)m.at(chain(T(x,y,z-.005),Z(i*pi/4)),()=>band(m,[[0,.07,0],[0,i%2?.12:.16,-.02]],.012,glow,-2));m.loop(x,y,z,.062,.012,glow,-2,18);m.loop(x,y,z-.006,.125,.014,gold,metal,22)}
    else{band(m,[[-.07,1.33,.34],[0,1.24,.372],[.07,1.33,.34]],.013,glow,-2);band(m,[[0,1.36,.35],[0,1.18,.365]],.013,glow,-2);band(m,[[-.05,1.2,.35],[.05,1.2,.35]],.01,glow,-2)}
   })
   // A brow, two lamps and a jaw like a doorstep.
   block(1,[0,1.75,.08],[.2,.115,.185],17);block(1,[0,1.795,.2],[.175,.05,.1],18,{moss:null});block(1,[0,1.6,.14],[.155,.075,.16],19)
   for(const s of sides)block(1,[s*.155,1.68,.1],[.06,.12,.12],20+s,{moss:null})
   a.attach(1,m=>{for(const s of sides)m.tube([[s*.035,1.7,.245,.012],[s*.07,1.703,.25,.024],[s*.11,1.708,.225,.01]],glow,-2,7);band(m,[[-.08,1.655,.24],[-.03,1.648,.265],[.03,1.65,.265],[.08,1.655,.24]],.008,glow,-2)})
   for(const [i,s] of sides.entries()){
    const {upper:U,lower:L}=cfg.arm,on=(joint,at,size,seed,o={})=>a.attach(joint,m=>m.at(armFrame(cfg,s),()=>boulder(m,at,size,seed,rock,edge,{moss,...o})))
    // One shoulder is always the older stone.
    const bulk=s<0?1.14:.96
    on(3+3*i,[s*.05,.05,0],[.23*bulk,.2*bulk,.23*bulk],24+i,{tilt:s*.2,glow:s<0?glow:undefined});on(3+3*i,[0,-U*.62,0],[.125,.17,.135],26+i,{moss:null})
    on(4+3*i,[0,-U-.03,.0],[.105,.1,.115],28+i,{moss:null});on(4+3*i,[s*.015,-U-L*.52,.01],[.178,.225,.19],30+i,{glow,tilt:s*.06});on(4+3*i,[-s*.01,-U-L*.86,.0],[.15,.1,.165],32+i,{moss:null})
    // Fists are four knuckles and a thumb of stone.
    on(5+3*i,[0,-U-L-.09,0],[.135,.115,.17],34+i,{moss:null})
    for(let j=0;j<4;j++)on(5+3*i,[-s*.03,-U-L-.185,(j-1.5)*.085],[.085,.075,.046],36+j,{moss:null,tilt:s*.15})
    on(5+3*i,[-s*.09,-U-L-.09,.13],[.055,.085,.055],41,{moss:null,tilt:-s*.4})
    const k=9+3*i,{hip,knee,ankle}=cfg.leg
    block(k,[s*(hip[0]+.02),hip[1]-.13,.02],[.155,.175,.165],42+i,{moss:null});block(k+1,[s*knee[0],knee[1],knee[2]+.05],[.115,.1,.1],44+i);block(k+1,[s*(knee[0]+.005),knee[1]-.17,.02],[.145,.155,.16],46+i,{moss:null,glow:s>0?glow:undefined})
    block(k+2,[s*ankle[0],.075,.03],[.165,.085,.21],48+i,{moss:null});for(let j=0;j<3;j++)block(k+2,[s*ankle[0]+(j-1)*.1,.045,.2-.03*abs(j-1)],[.056,.05,.075],50+j,{moss:null})
   }
   if(hot)a.attach(2,m=>{
    // Two flues draw the fire up through the shoulders.
    for(const s of sides){m.tube([[s*.17,1.42,-.24,.075],[s*.2,1.62,-.3,.07],[s*.21,1.78,-.32,.078],[s*.21,1.8,-.32,.09],[s*.21,1.83,-.32,.088]],'8a4a34',leather,10);m.tube([[s*.21,1.82,-.32,.066],[s*.21,1.835,-.32,.064]],'ffb84a',-2,10);for(let j=0;j<2;j++)m.tube(steps(13,t=>[s*(.18+.02*j)+.076*cos(t*TAU),1.5+.14*j,-.265-.03*j+.076*sin(t*TAU),.012]),'c9863e',metal,5)}
   })
   if(great){
    a.attach(1,m=>{
     // The headdress of a king whose name went first.
     for(let i=-3;i<=3;i++)m.at(chain(T(i*.05,1.8,.08-.02*abs(i)),Z(-i*.2)),()=>{m.loft([[0,.03,.035],[.12-.015*abs(i),.034,.04],[.17-.02*abs(i),.02,.024],[.2-.02*abs(i),.004,.004]],7,i%2?'2f8f9a':edge,i%2?stone:stone,{smooth:false})})
     m.at(T(0,1.83,.27),()=>{jewel(m,0,0,0,.05,glow,1.3)})
     for(const s of sides)lock(m,[[s*.17,1.76,.06,.05,.03],[s*.22,1.62,.06,.06,.03],[s*.23,1.46,.12,.05,.025],[s*.22,1.4,.15,.04,.02]],'2f8f9a',[0,0,1],stone)
    })
    a.attach(2,m=>{for(let j=0;j<2;j++)m.tube(steps(23,t=>{const k=-1.35+2.7*t;return [.3*sin(k)*(1+.1*j),1.44-.11*cos(k)-.06*j,.13+.24*cos(k)+.03*j,.026]}),j?'2f8f9a':gold,metal,7,1.4)})
   }
   if(moss)a.attach(2,m=>{
    // Something planted itself in the crook of the shoulder.
    m.tube([[-.24,1.54,-.1,.03],[-.27,1.68,-.13,.022],[-.24,1.8,-.12,.015],[-.27,1.9,-.15,.003]],'6a4a34',leather,7)
    for(let i=0;i<16;i++){const t=i*2.4,r=.05+.075*((i*7)%5)/5,y=1.78+.018*(i%8);tuft(m,[[-.25+r*.4*cos(t),y-.01,-.13+r*.4*sin(t),.014],[-.25+r*1.1*cos(t),y+.02,-.13+r*1.1*sin(t),.042],[-.25+r*1.9*cos(t),y-.012,-.13+r*1.9*sin(t),.002]],i%3?'7da548':'a9c65a',[0,1,0])}
   })
  }
 }
 return brute(kind,cfg)
}
