// Old trees that lost patience. Bark splits along the limbs, roots clutch
// the ground like toes and the face is only ever a hollow with a light in it.
import {brute,armFrame,hoop,mix,sat,fall,steps,tuft,sides,TAU,PI,T,X,Y,Z,S,chain,surface,hue,shade,lock,band,leather,ink,hair,gold,metal} from './brute.mjs'
import {jewel} from '../people/insignia.mjs'
const {cos,sin,abs,max,min,hypot}=Math
const looks={
 // Bark, ridge, hollow, light, leaves
 rootkin:['6d4a35','a5774c','241715','ffd35a',['4f7a35','7ea33f','b5bf4c']],
 frostbark:['6a6a78','c3ccd6','1c2436','7fe8ff',['9fc6dc','d9eef6','6f9cc4']],
 grandfather:['4e3a33','8a6a4c','190f14','8dff9a',['c4532c','e88a34','f2c04c']]
}
const plan={
 root:.86,chest:[1.14,-.02],neck:[1.6,.02],crown:[1.72,.05],style:1,heavy:.8,
 torso:[
  [.13,.68,-.12,.66,.1,0],[.23,.76,-.2,.74,.18,0],[.27,.87,-.23,.86,.22,0],[.25,.99,-.21,.98,.22,mix(0,2,.35)],
  [.265,1.12,-.23,1.11,.23,mix(0,2,.8)],[.32,1.25,-.26,1.24,.26,2],[.37,1.38,-.28,1.36,.27,2],[.36,1.51,-.27,1.48,.27,2],[.28,1.62,-.23,1.58,.25,mix(2,17,.4)]
 ],
 head:[['bark',.225,1.72,-.2,1.67,.25,mix(17,1,.5)],['bark',.22,1.83,-.18,1.77,.255,1],['bark',.225,1.94,-.17,1.87,.25,1],['bark',.21,2.04,-.15,1.98,.23,1],['bark',.16,2.12,-.11,2.08,.17,1]],
 arm:{rows:[5,8],shoulder:[.35,1.4,-.01],spread:.5,upper:.46,lower:.48,bulk:[.13,.09,.075,.098,.07],hand:{size:.23,fingers:4,claw:.09,closed:0}},
 leg:{rows:[0,2],hip:[.17,.8,0],knee:[.215,.45,.08],ankle:[.22,.13,-.03],bulk:[.135,.1,.09,.1,.09],foot:{length:.3,wide:.13,toes:0,pad:.13,heel:.4}},
 blend:[.12,.1,1.62]
}
export function rootkin(kind){
 const [bark,ridge,hollow,light,leaves]=looks[kind],elder=kind==='grandfather',frost=kind==='frostbark'
 const wood=(k)=>hue(bark,ridge,k)
 const cfg={...plan,levels:2,
  arm:{...plan.arm,hand:{...plan.arm.hand,skin:wood(.25),nail:wood(.05)}},leg:{...plan.leg,foot:{...plan.leg.foot,skin:bark}},
  sculpt(v){
   const [x,y,z]=v.pos,w=v.weights,t=Math.atan2(x,z)
   // Long ridges follow the grain. They fork, twist and catch the light.
   const limb=[3,4,6,7,9,10,12,13].reduce((n,j)=>n+(w[j]||0),0)
   const phase=limb>.5?t*3+y*9+x*11+z*8:t*11+sin(y*5.5)*1.7+y*2.4
   const wave=1-abs(sin(phase+.6*sin(y*13+x*7))),deep=wave**2.2
   const n=v.pos.map((p,i)=>i===1?0:p-(limb>.5?p*.9:0)),l=hypot(...n)||1,amp=(limb>.5?.011:.021)
   v.pos=v.pos.map((p,i)=>p+n[i]/l*amp*(wave*1.6-.7))
   v.light*=.74+.42*wave
   v.ridge=deep
   if((w[1]||0)+(w[17]||0)>.4&&z>.05){
    // Eyes and mouth are knots that opened.
    const eye=fall(abs(x)-.092+.1*(y-1.88),.042)*fall(y-1.875+.3*(abs(x)-.09),.034),lip=fall(y-1.72-.05*cos(x*22)-.12*abs(x),.03)*sat((.16-abs(x))*14)
    v.pos[2]-=.075*max(eye,lip);v.light*=1-.8*max(eye,lip)
    v.pos[2]+=.055*fall(y-1.95+.25*abs(x),.03)*sat((.2-abs(x))*9)+.07*fall(x,.034)*fall(y-1.815,.06)
   }
  },
  paint(g,{x,y,z,nx,ny,nz}){
   const mossy=frost?sat(ny*2-.5):sat((ny*.7-.5*nz+.15*sin(y*9+x*13)-.12)*2.4)
   const c=hue(wood(.35+.3*sin(y*23+x*31)*cos(z*27)),bark,.3)
   if(g==='bark'&&z>.02){
    const eye=fall(abs(x)-.092+.1*(y-1.88),.034)*fall(y-1.875+.3*(abs(x)-.09),.028)
    if(eye>.55)return [light,-2,.8+.4*eye]
    const lip=fall(y-1.72-.05*cos(x*22)-.12*abs(x),.024)*sat((.16-abs(x))*14)
    if(lip>.45)return [hollow,leather]
   }
   return [hue(c,frost?'eef7fb':leaves[0],mossy*(frost?.85:.6)),leather]
  },
  dress(a){
   const leaf=(m,p,out,size,i)=>{
    const [x,y,z]=p,[u,v,w]=out,c=leaves[i%3],l=size
    lock(m,[[x,y,z,l*.12,l*.05],[x+u*l*.5,y+v*l*.5+l*.1,z+w*l*.5,l*.42,l*.07],[x+u*l*.95,y+v*l*.95+l*.02,z+w*l*.95,l*.3,l*.05],[x+u*l*1.35,y+v*l*1.35-l*.12,z+w*l*1.35,.002,.001]],shade(c,.88+.24*((i*7)%5)/5),[0,1,.2],hair,true)
   }
   const spray=(m,[x,y,z],r,n,seed)=>{for(let i=0;i<n;i++){const t=i*2.39996+seed,u=1-2*(i+.5)/n,q=Math.sqrt(1-u*u),d=[q*cos(t),u*.8+.25,q*sin(t)];leaf(m,[x+d[0]*r*.55,y+d[1]*r*.5,z+d[2]*r*.55],d,r*.62,i+seed)}}
   a.attach(1,m=>{
    // A crown of real branches: each one leaves the trunk, turns and forks.
    const boughs=[[-.12,2.05,-.02,-1.05,1.1],[.13,2.05,-.03,1.0,1.18],[-.05,2.1,-.08,-.35,1.4],[.06,2.1,-.06,.5,1.36],[0,2.06,-.12,-.05,1.05]]
    for(const [i,[x,y,z,lean,h]] of boughs.entries()){
     const s=lean,b=elder?1.22:1,p=[[x,y-.08,z,.062],[x+s*.12*b,y+.13*h*b,z-.03,.048],[x+s*.3*b,y+.25*h*b,z-.06+.06*sin(i*2),.034],[x+s*.36*b,y+.42*h*b,z-.1+.09*sin(i*3),.022],[x+s*.47*b,y+.54*h*b,z-.1,.004]]
     m.tube(p,wood(.2),leather,8);const [fx,fy,fz]=p[2];const tip=[fx+s*.2,fy+.05,fz+.15*(i%2?1:-1)]
     m.tube([[fx,fy,fz,.028],[(fx+tip[0])/2,fy+.06,(fz+tip[2])/2,.019],[...tip,.003]],wood(.3),leather,6)
     if(!frost){spray(m,p[3].slice(0,3),.19*b,elder?15:13,i*5);spray(m,tip,.15*b,10,i*7+2);spray(m,p[1].slice(0,3),.1*b,6,i*3+1)}
     else for(let k=0;k<7;k++){const [ix,iy,iz]=k<4?p[3]:tip,t=k*1.7;m.tube([[ix+.05*cos(t),iy+.03*k%.09,iz+.05*sin(t),.017],[ix+.08*cos(t),iy-.09-.02*(k%3),iz+.08*sin(t),.002]],k%2?'e6fbff':'a6e2f6',leather,5)}
    }
    if(frost)for(const s of sides)spray(m,[s*.2,2.12,-.02],.14,9,s+3)
    // A beard of moss or icicles.
    for(let i=0;i<9;i++){const x=(i-4)*.04,l=.15+.13*fall(x,.09)+.03*(i%2);frost?m.tube([[x,1.68,.24,.018],[x,1.68-l*.6,.27,.012],[x,1.68-l,.265,.001]],i%2?'e6fbff':'b4e6f6',leather,5):tuft(m,[[x,1.69,.235,.022],[x*1.1,1.62,.285,.035],[x*1.15,1.69-l*.8,.285,.026],[x*1.1,1.69-l*1.35,.25,.002]],i%3?leaves[0]:elder?'a7b26a':'8fa84e')}
    lock(m,[[0,1.9,.24,.026],[-.01,1.84,.31,.034],[.012,1.78,.34,.04],[0,1.745,.29,.018]],wood(.5),[0,0,1],leather)
   })
   a.attach(2,m=>{
    for(const s of sides){spray(m,[s*.34,1.53,-.03],elder?.23:.18,elder?22:16,s*3+7);if(elder)for(let i=0;i<3;i++)m.tube([[s*(.3+i*.03),1.5,-.12+i*.1,.04],[s*(.42+i*.04),1.64+i*.02,-.17+i*.13,.028],[s*(.5+i*.05),1.8+i*.03,-.2+i*.15,.003]],wood(.25),leather,7)}
    // Shelf fungus climbs the ribs.
    for(let i=0;i<5;i++){const [x,y,z]=hoop(cfg,4.2+i*.55,.01)(.9+.14*i);m.at(chain(T(x,y,z),Y(.9+.14*i)),()=>surface(m,12,5,(u,v)=>{const t=(u-.5)*PI,r=(.085-.008*i)*v;return [r*sin(t)*1.2,.012*(1-v*v)-.012*v,r*cos(t)]},(u,v)=>hue(frost?'dfeaf0':'e8c48a',frost?'8fb4d6':'b35c3a',sat((.85-v)*2)),leather));m.at(chain(T(x,y-.004,z),Y(.9+.14*i)),()=>surface(m,12,5,(u,v)=>{const t=(u-.5)*PI,r=(.085-.008*i)*v;return [r*sin(t)*1.2,-.026*(1-v*v)-.012*v,r*cos(t)]},'f3e6cc',leather,{flip:-1}))}
    if(elder){const [x,y,z]=hoop(cfg,5.6,-.01)(0);surface(m,20,6,(u,v)=>{const t=u*TAU;return [x+.1*v*sin(t),y+.13*v*cos(t),z+.02+.03*v*v]},hollow,leather,{closed:true});m.tube(steps(23,t=>[x+.1*sin(t*TAU),y+.13*cos(t*TAU),z+.035,.026+.006*sin(t*29)]),wood(.55),leather,7);m.tube([[x,y-.05,z+.03,.02],[x,y,z+.045,.05],[x,y+.05,z+.03,.02]],light,-2,9)}
   })
   for(const [i,s] of sides.entries()){
    const {upper:U,lower:L}=cfg.arm
    a.attach(4+3*i,m=>m.at(armFrame(cfg,s),()=>{
     for(let j=0;j<4;j++){const y=-U-L*(.05+.2*j),t=j*2.1+1;m.tube([[.07*sin(t),y,.07*cos(t),.022],[.14*sin(t),y+.09,.14*cos(t),.014],[.2*sin(t),y+.13,.17*cos(t),.002]],wood(.3),leather,6);if(j%2&&!frost)spray(m,[.18*sin(t),y+.12,.16*cos(t)],.075,6,j)}
     m.tube(steps(31,t=>[(.115-.03*t)*sin(t*13),-U+.02-L*.9*t,(.12-.03*t)*cos(t*13),.014]),frost?'8fb4d6':'5d7d35',leather,5)
    }))
    a.attach(11+3*i,m=>{
     const [x,,z]=cfg.leg.ankle
     for(let j=0;j<6;j++){const t=-1.15+j*.62+(j>3?.5:0),r=.13+.035*(j%2),l=.3+.08*((j*3)%4)/4;m.tube([[s*x+.05*sin(t),.13,z+.05*cos(t),.05],[s*x+r*sin(t),.075,z+r*cos(t)+.03,.043],[s*x+l*.8*sin(t+.12),.035,z+l*.8*cos(t+.12)+.04,.028],[s*x+l*1.15*sin(t-.08),.01,z+l*1.15*cos(t-.08)+.05,.004]],wood(.2+.1*(j%3)),leather,8,.8)}
    })
   }
  }
 }
 return brute(kind,cfg)
}
