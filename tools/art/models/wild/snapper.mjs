// Crocodiles. Low, armoured and mostly jaw. The scutes run in rows from the
// nape and join into a single keel halfway down the tail.
import {fourfoot,mandible,mix,sat,fall,sides,hue,shade,band,lock,ink,cream,leather,surface,girth,T,X,Y,Z,chain,TAU,PI} from './fourfoot.mjs'
import {jewel} from '../people/insignia.mjs'
import {metal,gold,stud,stone} from '../people/sculpt.mjs'
import {hoop} from './brute.mjs'
const {cos,sin,abs,max}=Math
const looks={
 // Hide, back, belly, iris, scutes
 snapper:['6d7a45','37452f','dccb8f','ffd23a','4b5a35'],
 basker:['c4925a','7c4c33','f3dfb0','6fe8c8','96603c'],
 grin:['5d6b6a','27333c','d8d2b4','ff8a3a','34444a']
}
const plan={
 root:.33,head:[.4,.78],neck:[.36,.55],scruff:11,splay:[.13,.12],muscle:.05,
 eye:a=>[.128,a.top(.118,1.0,.3)-.026,1.0,.036,.95,.3],jaw:[.27,.86],
 legs:[[.265,.33,.4,.2,.34,.42],[.265,.33,-.55,.21,-.66,-.56]],
 limb:{thigh:[.09,.115],shin:.052,top:[.25,.26],tilt:[.05,.035,.02,.01]},
 foot:{kind:'paw',pad:.045,length:.13,wide:.085,toes:4,claw:.045},
 tail:[
  ['tip',.008,.14,-2.5,.1,-2.5,16],['tip',.022,.2,-2.35,.05,-2.35,16],['tail',.04,.27,-2.13,.035,-2.13,16],['tail',.06,.34,-1.88,.03,-1.88,mix(15,16,.55)],
  ['tail',.085,.4,-1.62,.035,-1.62,15],['tail',.115,.44,-1.38,.045,-1.38,mix(14,15,.6)],['tail',.148,.465,-1.17,.06,-1.17,14],['tail',.18,.475,-1.0,.085,-.99,mix(14,0,.45)]
 ],
 torso:[
  [.2,.478,-.87,.105,-.86],[.24,.485,-.76,.1,-.76],[.275,.495,-.64,.095,-.64],[.295,.505,-.5,.095,-.5],[.305,.51,-.35,.095,-.35],[.32,.515,-.19,.09,-.19],[.33,.52,-.03,.088,-.03],
  [.328,.52,.13,.09,.13],[.31,.515,.27,.1,.27],[.288,.505,.4,.115,.4],[.262,.495,.51,.135,.51],[.24,.488,.6,.155,.6],[.226,.485,.68,.175,.68],[.222,.488,.75,.195,.75]
 ],
 face:[
  ['scruff',.232,.498,.82,.222,.82,mix(17,1,.35)],['cheek',.246,.515,.89,.248,.89,mix(17,1,.75)],['cheek',.24,.525,.97,.266,.97,1],['cheek',.212,.5,1.05,.274,1.05,1],
  ['cheek',.176,.44,1.14,.278,1.14,1],['muzzle',.15,.395,1.26,.28,1.26,1],['muzzle',.137,.375,1.4,.28,1.4,1],['muzzle',.136,.37,1.54,.28,1.54,1],['nose',.132,.385,1.65,.282,1.65,1],['nose',.1,.365,1.715,.292,1.71,1]
 ],
 blend:[.16,.02,9],bald:true
}
export function snapper(kind){
 const [hide,back,belly,iris,plate]=looks[kind],old=kind==='grin'
 const cfg={...plan,iris,toe:hue(hide,back,.35),foot:{...plan.foot,horn:'2f2a26'},levels:2,
  brow:m=>lock(m,[[-.06,.014,-.03,.012],[0,.028,-.004,.022],[.06,.02,-.04,.01]],back,[0,.6,1],leather),
  sculpt(v){
   const [x,y,z]=v.pos,w=v.weights,top=sat((y-.36)*9)
   // Cobbled hide, with raised rows over the back.
   const cobble=max(0,cos(x*44))*max(0,cos(z*34+x*9))
   if(z<.95){v.pos[1]+=.012*cobble*top;v.light*=.9+.2*cobble}
   const turret=Math.hypot(abs(x)-.125,z-.98)
   v.pos[1]+=.055*fall(turret,.055)*sat((y-.42)*9)
   v.pos[1]+=.028*fall(abs(x)-.045,.034)*fall(z-1.655,.05)*sat((y-.33)*20)
   if(z>1.1&&(w[1]||0)>.8){const bulge=.5+.5*cos(z*24);v.pos[0]*=1+.085*bulge*fall(y-.3,.035)}
  },
  paint(g,{x,y,z,nx,ny,nz}){
   const under=sat(-ny*1.6-.15),plates=.88+.12*sat(cos(z*41)*3+.6)
   const blot=sat((cos(z*9+sin(x*11)*1.4)*cos(x*8+z*5)-.12)*3)
   const c=hue(hue(hue(hide,back,sat(ny*.95-.12)),back,.45*blot*sat(1-under)),belly,under)
   switch(g){
    case 'paw':case 'cuff':case 'leg':return [hue(hue(hide,back,.4),belly,.3*under),leather]
    case 'cheek':case 'muzzle':case 'nose':{
     const roof=sat(-ny*3-1.9)*sat((z-.93)*14)
     return [hue(hue(c,belly,.55*fall(y-.295,.026)*sat(1.2-abs(ny))),'8a3b46',roof),leather]
    }
   }
   return [c,leather,under>.5?plates:1]
  },
  dress(a){
   const scute=(m,x,y,z,w,h,lean=0)=>{
    // A keeled plate: broad at the base, pinched along the middle.
    m.at(chain(T(x,y,z),Z(-x*1.1),X(-.16)),()=>{
     surface(m,10,6,(u,v)=>{const t=u*TAU,r=1-v,k=Math.abs(sin(t));return [w*sin(t)*r*(.55+.45*k),h*Math.pow(v,.8)-.012,w*1.12*cos(t)*r-lean*v]},(u,v)=>hue(plate,hue(hide,cream,.35),sat(v*1.3-.3)),leather,{closed:true})
    })
   }
   a.attach(0,m=>{for(let j=0;j<13;j++){const z=.5-j*.108;for(const x of [-.19,-.07,.07,.19]){const zz=z+(abs(x)>.1?.05:0);scute(m,x,a.top(x,zz)-.004,zz,.052,.06-.012*(abs(x)>.1),.03)}}})
   a.attach(17,m=>{for(const [x,z,w] of [[-.085,.62,.055],[.085,.62,.055],[-.04,.71,.045],[.04,.71,.045],[-.13,.7,.04],[.13,.7,.04]])scute(m,x,a.top(x,z)-.004,z,w,.06,.03)})
   const tail=[[-1.02,14],[-1.13,14],[-1.24,14],[-1.35,14],[-1.47,15],[-1.59,15],[-1.71,15],[-1.83,15],[-1.95,16],[-2.07,16],[-2.18,16],[-2.29,16]]
   for(const [i,[z,j]] of tail.entries())a.attach(j,m=>{
    const w=.05-.0025*i
    if(i<6)for(const s of sides)scute(m,s*(.085-.011*i),a.top(s*(.085-.011*i),z,.02)-.004,z,w,.075,.05);else scute(m,0,a.top(0,z,.02)-.004,z,w*.75,.12-.012*(i-6),.06)
   })
   // Mismatched teeth lock outside the lips.
   const uppers=[],lowers=[]
   for(let i=0;i<13;i++){const z=1.06+i*.05,x=.186-.075*sat((z-1.02)*5)+.012*cos(z*24)-.03*sat((z-1.62)*12);uppers.push([x-.012,.29,z,-(i%4===1?.072:.042),.0125]);if(i<12)lowers.push([x-.03,.262,z+.025,i%4===3?.062:.038,.0115])}
   mandible(a,{rows:[[.86,.232,.258,.13],[.96,.225,.266,.125],[1.08,.178,.272,.15],[1.22,.144,.274,.178],[1.4,.126,.274,.19],[1.56,.124,.274,.196],[1.65,.108,.276,.206],[1.69,.06,.278,.23]],
    skin:(x,y)=>hue(hide,belly,sat((.25-y)*14)),mat:leather,gum:'94414b',tongue:'c9707a',teeth:lowers,upper:uppers,fang:'f2e6c0'})
   a.attach(1,m=>{for(const s of sides){const y=a.top(s*.045,1.64,.3);m.tube([[s*.04,y-.006,1.632,.012],[s*.045,y+.001,1.645,.014],[s*.05,y-.008,1.662,.006]],'16181c',ink,8)}})
   if(old){
    a.attach(1,m=>{
     // One gold tooth, one pirate's hoop and a bitten-off harpoon.
     m.tube([[.112,.29,1.33,.016],[.112,.25,1.33,.015],[.11,.205,1.33,.002]],gold,metal,7)
     m.loop(-.03,a.top(-.03,1.65,.3),1.65,.034,.008,gold,metal,12)
    })
    a.attach(0,m=>{m.tube([[.13,.45,-.12,.016],[.2,.72,-.2,.015],[.235,.86,-.235,.017]],'7a5a40',leather,7);m.tube([[.235,.85,-.232,.022],[.24,.88,-.238,.012]],'8f8a80',metal,7)
     for(let i=0;i<4;i++)m.tube([[.2,.72,-.2,.007],[.21+.03*sin(i),.64-.02*i,-.24-.03*i,.006],[.26+.03*sin(i*2),.55,-.27-.05*i,.004]],'c9b48a',leather,5)})
   }
   if(kind==='basker')a.attach(0,m=>{
    // Desert growth: a sail of stiff spines to shed the heat.
    for(let i=0;i<9;i++){const z=.34-i*.11,h=.16+.17*sin((i+.7)/9.4*PI);const y=a.top(0,z);m.tube([[0,y-.01,z,.022],[0,y+h*.6,z-.03,.014],[0,y+h,z-.08,.002]],i%2?cream:'e08a4a',leather,6)}
   })
  }
 }
 return fourfoot(kind,cfg)
}
