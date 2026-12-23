// Drakes. A cat's shoulders, a swan's neck and one skin of wing on each side
// that folds at the wrist. The oldest of them carries a cathedral's worth of
// burnt organ pipes in its breath.
import {fourfoot,mandible,tuft,mix,sat,fall,sides,hue,shade,band,lock,ink,cream,leather,surface,girth,ease,T,X,Y,Z,S,chain,TAU,PI} from './fourfoot.mjs'
import {skinRange} from '../../render/cage.mjs'
import {I} from '../../render/math.mjs'
import {jewel} from '../people/insignia.mjs'
import {metal,gold,stone,spline} from '../people/sculpt.mjs'
const {cos,sin,abs,max,min}=Math
const looks={
 // Scale, back, belly, iris, wing, horn, breath
 slatewing:['5f7c94','2c3b55','d9c6a4','ffc83a','c9764a','e3d3ac','ffb04a'],
 frostwing:['b4d3e6','5c7fb0','f4f3ea','4fe8ff','8fa6e0','6f8fb8','8ff0ff'],
 emberwing:['b5432f','5a1f2a','f3c67a','ffe04a','e88a3a','3a2a30','ffa03a'],
 valdrenoth:['3f3a48','1a1822','a5522f','ffb52e','8a2a2a','c9b48a','ff8a2a']
}
const plan={
 root:.9,head:[1.79,.87],neck:[1.12,.42],scruff:10,muscle:.14,joints:[[21,0,1.46,.67]],
 eye:[.128,1.965,1.13,.036,.92,.2],jaw:[1.69,.99],
 legs:[[.205,.84,.27,.42,.2,.29],[.215,.86,-.6,.42,-.76,-.62]],
 limb:{thigh:[.125,.16],shin:.068,top:[.62,.66],tilt:[.15,.1,.05,.016]},
 foot:{kind:'paw',pad:.085,length:.17,wide:.108,toes:4,claw:.085},
 tail:[
  ['tip',.012,.3,-2.86,.275,-2.86,16],['tail',.026,.3,-2.68,.245,-2.68,16],['tail',.038,.3,-2.45,.22,-2.45,16],['tail',.052,.33,-2.2,.22,-2.18,mix(15,16,.6)],['tail',.068,.4,-1.94,.255,-1.9,15],
  ['tail',.086,.52,-1.68,.33,-1.62,15],['tail',.108,.68,-1.44,.43,-1.36,mix(14,15,.5)],['tail',.134,.85,-1.22,.53,-1.14,14],['tail',.162,.99,-1.02,.62,-.96,mix(14,0,.45)]
 ],
 torso:[
  [.19,1.07,-.9,.655,-.86],[.236,1.13,-.8,.6,-.78],[.27,1.17,-.68,.565,-.68],[.288,1.19,-.54,.57,-.54],[.283,1.187,-.4,.595,-.4],[.278,1.183,-.25,.595,-.24],[.288,1.2,-.1,.56,-.09],
  [.312,1.24,.05,.52,.06],[.328,1.285,.17,.5,.19],[.318,1.318,.27,.518,.33],[.28,1.345,.35,.58,.45,mix(0,17,.15)],[.235,1.378,.415,.68,.54,mix(0,17,.5)],
  [.192,1.435,.468,.8,.618,17],[.163,1.52,.52,.935,.68,mix(17,21,.3)],[.146,1.635,.57,1.075,.728,mix(17,21,.8)],[.136,1.76,.622,1.215,.768,21],[.129,1.885,.682,1.35,.81,mix(21,1,.08)],[.124,1.985,.758,1.475,.86,mix(21,1,.35)]
 ],
 face:[
  ['scruff',.128,2.055,.838,1.565,.915,mix(21,1,.7)],['cheek',.148,2.103,.915,1.625,.98,1],['cheek',.165,2.118,1.0,1.66,1.05,1],['cheek',.162,2.082,1.09,1.676,1.13,1],
  ['cheek',.138,1.99,1.185,1.68,1.21,1],['muzzle',.112,1.9,1.285,1.68,1.3,1],['muzzle',.1,1.858,1.39,1.68,1.4,1],['muzzle',.096,1.845,1.49,1.682,1.495,1],['nose',.08,1.82,1.56,1.695,1.555,1],['nose',.05,1.79,1.592,1.715,1.585,1]
 ],
 blend:[.2,.05,9],bald:true
}
// Wing bones, in the open position the skin is sewn in.
const wing={shoulder:[.2,1.24,.2],elbow:[.6,1.5,-.02],wrist:[1.02,1.66,.36],
 tips:[[2.32,1.92,.02],[2.2,1.5,-.62],[1.72,1.22,-1.06],[1.08,1.05,-1.12]],root:[.2,1.08,-.62]}
function pinions(a,s,[,back,,,skin,horn],old){
 const i=s<0?0:1,at=([x,y,z])=>[s*x,y,z],{shoulder,elbow,wrist,tips,root}=wing
 a.joint(22+i,...at(shoulder));a.joint(24+i,...at(wrist))
 const m=a.m,start=m.v.length
 const lerp=(p,q,k)=>p.map((v,n)=>v+(q[n]-v)*k)
 const bow=(p,q,k,h)=>{const r=lerp(p,q,k);return [r[0],r[1]+h*sin(k*PI),r[2]]}
 // Upper arm, forearm and four long fingers.
 const arm=hue(back,skin,.12)
 m.tube(spline([[...at(shoulder),.085],[...at(lerp(shoulder,elbow,.45)),.082],[...at(elbow),.058],[...at(lerp(elbow,wrist,.4)),.062],[...at(wrist),.05]],3),arm,leather,10)
 m.tube([[...at(wrist),.03],[s*(wrist[0]+.02),wrist[1]+.1,wrist[2]+.08,.024],[s*(wrist[0]-.01),wrist[1]+.2,wrist[2]+.09,.002]],horn,leather,8)
 for(const [k,tip] of tips.entries()){
  const h=[.1,.12,.12,.08][k]
  m.tube([0,.12,.3,.52,.76,1].map((u,n)=>[...at(bow(wrist,tip,u,h)),[.046,.036,.03,.025,.016,.004][n]*(1-.08*k)]),arm,leather,7)
 }
 // The skin: scalloped between the fingers, hollow in the middle of each
 // panel, with veins that run out from the wrist.
 const spans=[...tips.map((t,k)=>[wrist,t,[.1,.12,.12,.08][k]]),[lerp(elbow,shoulder,.5),root,0]]
 for(let p=0;p<spans.length-1;p++){
  const [a0,a1,ha]=spans[p],[b0,b1,hb]=spans[p+1],last=p===spans.length-2
  const form=(u,v)=>{
   const long=1-(last?.2:.17)*sin(u*PI)**.8-(old&&fall(u-.36,.09)*.3*(p%2)||0)
   const q=v*long,x=bow(a0,a1,q,ha),y=bow(b0,b1,q,hb),r=lerp(x,y,u)
   // Between the last finger and the body the upper edge follows the arm.
   if(last&&v<1){const e=lerp(wrist,elbow,min(1,u*1.7)),f=u<.59?e:lerp(elbow,lerp(elbow,shoulder,.5),(u-.59)/.41);for(let n=0;n<3;n++)r[n]+=(f[n]-lerp(a0,b0,u)[n])*(1-v)**2}
   r[1]-=.1*sin(u*PI)*sin(min(1,v*1.1)*PI*.72)
   return at(r)
  }
  const color=(u,v)=>{
   const vein=fall((u*5+.35*sin(v*7+p*2))%1-.5,.11)*sat(v*3)*.35
   return shade(hue(hue(skin,back,.55*(1-v)**1.6+.25*fall(u-.5,.62)*0),back,vein),.86+.2*v+.05*sin(v*23+u*9))
  }
  for(const flip of [1,-1])surface(m,12,12,form,(u,v)=>shade(color(u,v),flip>0?1:.86),leather,{flip:flip*s})
 }
 skinRange(m,start,I(),([x])=>{
  const k=ease((abs(x)-(wrist[0]-.2))*2.7),r=ease((.36-abs(x))*7)*.75
  return k>0?mix(22+i,24+i,k):mix(22+i,0,r)
 })
}
export function drake(kind){
 const p=looks[kind],[scale,back,belly,iris,skin,horn,breath]=p,elder=kind==='valdrenoth',ice=kind==='frostwing',hot=kind==='emberwing'||elder
 const cfg={...plan,iris,toe:hue(scale,back,.4),foot:{...plan.foot,horn:hue(horn,'2a2024',.35),claw:elder?.12:.085},levels:2,
  brow:m=>lock(m,[[-.08,.012,-.02,.014],[-.01,.042,.012,.026],[.08,.052,-.03,.024],[.17,.07,-.12,.003]],back,[0,.7,1],leather),
  sculpt(v){
   const [x,y,z]=v.pos,w=v.weights,head=(w[1]||0)
   // Overlapping scales, drawn along the length of the animal.
   const rows=z*21+y*(z>.42?17:3),side=Math.atan2(x,y-.85)*7,lift=max(0,cos(rows))*max(0,cos(side+(Math.floor(rows/PI/2)%2)*PI*.5))
   if(head<.6&&y>.24){v.pos[0]+=Math.sign(x)*.007*lift*sat(abs(x)*12);v.light*=.92+.16*lift}
   if(head>.7){
    const brow=Math.hypot(abs(x)-.12,(z-1.1)*.7)
    v.pos[1]+=.035*fall(brow,.06)*sat((y-1.92)*9)
    v.pos[1]+=.022*fall(abs(x)-.045,.028)*fall(z-1.53,.045)*sat((y-1.76)*14)
    v.pos[0]*=1+.1*fall(z-1.04,.09)*fall(y-1.76,.08)
    v.light*=1-.25*fall(brow-.07,.025)*sat((y-1.9)*9)
   }
  },
  paint(g,{x,y,z,nx,ny,nz}){
   const neck=sat((z-.4)*5)*sat(1.75-y),front=sat(-ny*1.5-.2+neck*(nz*1.5-.2)),plates=.8+.24*sat(cos(z*37*(1-neck)+y*41*neck)*2.4+.7)
   const c=hue(scale,back,sat(ny*.9+.05-.55*sat(neck*nz))),bars=sat((cos(z*8.5+y*4*neck)-.35)*2.4)*sat(ny+.35)
   if(g==='paw'||g==='cuff'||g==='leg')return [hue(hue(scale,back,sat(1.15-1.4*y)),belly,.25*sat(-ny)),leather]
   if(g==='cheek'||g==='muzzle'||g==='nose'){
    const roof=sat(-ny*3-1.9)*sat((z-1.02)*14)
    return [hue(hue(hue(scale,back,sat(ny*1.1-.25+.4*fall(abs(x),.03))),belly,.5*fall(y-1.7,.03)*sat(1-ny)),'7a2f3c',roof),leather]
   }
   if(elder){
    // Embers breathe between the plates.
    const crack=sat((cos(x*23+sin(y*17)*2.2)*cos(y*15+z*19)-.7)*8)*sat(1-front)
    if(crack>.55)return [breath,-2,.7]
   }
   return [hue(hue(c,back,.5*bars),belly,front),leather,front>.5?plates:1]
  },
  dress(a){
   for(const s of sides)pinions(a,s,p,elder)
   const big=elder?1.35:1
   a.attach(1,m=>{
    for(const s of sides){
     // The great horns sweep back, then lift at the tips.
     const h=ice?[[.075,2.06,.95,.05],[.12,2.14,.84,.046],[.17,2.2,.69,.037],[.21,2.27,.53,.026],[.21,2.4,.4,.003]]:[[.075,2.06,.95,.052],[.13,2.13,.83,.049],[.2,2.15,.68,.041],[.27,2.13,.53,.03],[.3,2.19,.38,.018],[.28,2.3,.29,.002]]
     m.tube(spline(h.map(([x,y,z,r])=>[s*(.07+(x-.07)*big),2.05+(y-2.05)*big,.96+(z-.96)*big,r*(elder?1.15:1)]),2),horn,leather,10)
     for(let i=0;i<4;i++){const [x,y,z,r]=h[1].map((v,n)=>v+(h[2][n]-v)*(i*.33-.2));m.tube([[s*(.07+(x-.07)*big),2.05+(y-2.05)*big,.97+(z-.96)*big,r],[s*(.07+(x-.07)*big),2.05+(y-2.05)*big,.955+(z-.96)*big,r*1.18],[s*(.07+(x-.07)*big),2.05+(y-2.05)*big,.94+(z-.96)*big,r]],hue(horn,'4a3326',.4),leather,9)}
     for(const [i,[x,y,z,l]] of [[.15,1.86,.99,.17],[.145,1.78,1.0,.14],[.13,1.71,1.0,.11],[.13,1.99,.93,.2]].entries())m.tube([[s*x,y,z,.026],[s*(x+l*.55),y+.01*i,z-l*.7,.018],[s*(x+l*.75),y+.03,z-l*1.5,.001]],i%2?horn:hue(horn,back,.35),leather,7)
     const n=a.top(s*.04,1.5,1.72);m.tube([[s*.034,n-.004,1.492,.011],[s*.04,n+.002,1.505,.0125],[s*.046,n-.008,1.52,.005]],'1c1218',ink,7)
     if(elder)m.tube([[s*.05,1.9,1.42,.018],[s*.06,1.98,1.4,.012],[s*.062,2.05,1.37,.001]],horn,leather,6)
    }
    // Throat fire shows whenever the mouth opens.
    m.tube([[0,1.66,1.02,.052],[0,1.665,1.1,.045],[0,1.672,1.17,.012]],breath,-2,9)
   })
   const top=[],low=[];for(let i=0;i<9;i++){const z=1.18+i*.045,x=.118-.04*sat((z-1.15)*3.6)-.03*sat((z-1.5)*16);top.push([x,1.692,z,-(i===7?.09:i%3===1?.058:.036),i===7?.0165:.011]);low.push([x-.018,1.668,z-.018,i===7?.08:.032,i===7?.015:.01])}
   mandible(a,{rows:[[.98,.148,1.655,1.54],[1.08,.142,1.666,1.545],[1.2,.11,1.672,1.572],[1.33,.09,1.674,1.592],[1.44,.082,1.674,1.602],[1.52,.066,1.676,1.615],[1.555,.034,1.678,1.64]],skin:(x,y)=>hue(scale,belly,sat((1.655-y)*18)),mat:leather,teeth:low,upper:top,fang:'f4ead0',tongue:hot?'e8622e':'b04a66'})
   a.attach(20,m=>{for(let i=0;i<3;i++)m.tube([[0,1.6-.01*i,1.48-.1*i,.018],[0,1.54-.012*i,1.47-.11*i,.012],[0,1.48+.012*i,1.42-.12*i,.001]],i%2?hue(horn,back,.35):horn,leather,6)})
   // One row of plates from the crown to the end of the tail.
   const spine=(m,x,y,z,h,lean,c)=>{for(const f of [1,-1])surface(m,1,7,(u,v)=>{const w=(1-v)**.75*h*.42+.001;return [x+f*.018*(1-v)*(1-abs(u*2-1)),y+h*v*.96-.02,z+(u-.5)*2*w-lean*v*v]},(u,v)=>hue(c,horn,sat(v*1.2-.2)),leather,{flip:f});m.tube([[x,y-.02,z,.022],[x,y+h*.5,z-lean*.25,.013],[x,y+h*.98,z-lean,.001]],hue(c,horn,.35),leather,6)}
   const crest=hue(skin,back,.35),tall=elder?1.45:1
   a.attach(1,m=>{for(const [y,z,h] of [[2.095,.99,.1],[2.09,.9,.15]])spine(m,0,y,z,h*tall,h*.8,crest)})
   a.attach(21,m=>{for(const [y,z,h] of [[2.0,.765,.17],[1.89,.69,.18],[1.765,.628,.18],[1.64,.575,.18]])m.at(chain(T(0,y,z),X(-.95)),()=>spine(m,0,0,0,h*tall,h*.5,crest))})
   a.attach(17,m=>{for(const [y,z,h] of [[1.525,.525,.18],[1.44,.472,.18]])m.at(chain(T(0,y,z),X(-.75)),()=>spine(m,0,0,0,h*tall,h*.6,crest))})
   a.attach(0,m=>{for(let j=0;j<10;j++){const z=.36-j*.125,y=a.top(0,z,.9);spine(m,0,y,z,(.17+.05*sin(j*.7+1))*tall,.12,crest)}})
   for(const [j,z,,h] of [[14,-1.0,.985,.17],[14,-1.14,.905,.16],[14,-1.28,.81,.15],[15,-1.44,.68,.145],[15,-1.6,.57,.135],[15,-1.77,.475,.125],[15,-1.94,.4,.115],[16,-2.12,.35,.105],[16,-2.3,.315,.095],[16,-2.47,.3,.085]])a.attach(j,m=>m.at(chain(T(0,a.top(0,z),z),X(z>-1.8?.42:.12)),()=>spine(m,0,0,0,h*tall,h*.6,crest)))
   a.attach(16,m=>{
    // The tail ends in a blade of horn and skin.
    const blade=[[0,.29,-2.66],[-.13,.3,-2.86],[-.2,.31,-3.02],[-.09,.3,-3.04],[0,.29,-3.24],[.09,.3,-3.04],[.2,.31,-3.02],[.13,.3,-2.86]]
    for(const f of [1,-1])for(let i=0;i<8;i++){const b=blade[i],c=blade[(i+1)%8];m.face([0,.29+f*.028,-2.92],f>0?b:c,f>0?c:b,null,shade(i%2?skin:hue(skin,back,.35),1),leather,1,1)}
    m.tube([[0,.29,-2.6,.03],[0,.3,-2.9,.026],[0,.29,-3.24,.002]],horn,leather,7)
   })
   if(elder)a.attach(0,m=>{
    // Organ pipes, fused to the shoulders in the fire that took the choir.
    for(let i=0;i<9;i++){const s=i%2?1:-1,k=i>>1,x=s*(.16+.045*k),h=.46+.12*((i*5)%4)/4-.05*k,y=1.18-.03*k,z=.1-.085*k
     m.tube([[x,y,z,.03],[x+s*.05,y+h*.5,z-.06,.032],[x+s*.09,y+h,z-.15,.034],[x+s*.092,y+h+.012,z-.153,.041],[x+s*.094,y+h+.03,z-.158,.04]],i%3?'a97a3e':'7d6a58',metal,9);m.tube([[x+s*.0925,y+h+.022,z-.156,.031],[x+s*.0945,y+h+.035,z-.16,.029]],breath,-2,8)
     m.tube([[x+s*.02,y+h*.2,z+.005,.036],[x+s*.025,y+h*.25,z,.036]],gold,metal,8)}
   })
   if(ice)a.attach(0,m=>{for(let i=0;i<10;i++){const s=i%2?1:-1,k=i>>1,z=.28-.13*k;m.tube([[s*.21,1.12,z,.05],[s*.31,1.26,z-.05,.034],[s*.38,1.42+.04*(k%2),z-.12,.001]],i%3?'dff6ff':'9adcf6',stone,5)}})
  }
 }
 return fourfoot(kind,cfg)
}
