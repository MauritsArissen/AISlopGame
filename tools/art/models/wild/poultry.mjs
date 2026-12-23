// Yard birds and pond ducks. One sculpted skin runs from the tail to the
// tip of the beak. The feathers lie over it in rows, as shingles do.
import {PI,TAU} from '../../render/math.mjs'
import {hue,hair,shade,surface,spline,lock,leather,band} from '../people/sculpt.mjs'
import {arc,mix,sat,fall,socket,Creature,trunk,tuft} from './sculpt.mjs'
const {cos,sin,abs,max,min}=Math
const sides=[-1,1]
const looks={
 // Body, wing, neck, tail, belly, beak, legs
 hen:['a9592b','7d3d20','c78a42','4c2b22','d68a4a','e8b64c','e3a93a'],
 rooster:['962f1e','5d2118','d08a2e','14382f','3a1f22','edc050','e8b23c'],
 chick:['dfae3a','c8922c','e6bb4a','c8922c','ecd07c','d98a34','dd8a34'],
 mallard:['a99c8c','8d8071','1f6a48','2a2628','d9d0c0','e6b93a','ee8a2c'],
 duck:['ded8c8','c9bfab','e6e1d4','d3cab6','e8e4d8','e39530','e08028']
}
const fowl=[
 // Group, half width, back, z, belly, z, joint
 ['tail',.03,1.02,-.56,.95,-.53,14],['tail',.115,1.0,-.49,.78,-.48,14],['rump',.2,.93,-.38,.58,-.4,mix(14,0,.5)],
 ['rump',.272,.88,-.26,.44,-.29,0],['belly',.325,.86,-.12,.35,-.15,0],['belly',.345,.86,.02,.31,0,0],['belly',.335,.88,.13,.33,.16,0],
 ['breast',.297,.915,.21,.41,.31,0],['breast',.245,.965,.265,.54,.41,mix(0,17,.25)],['neck',.19,1.04,.285,.71,.44,mix(0,17,.7)],
 ['neck',.152,1.13,.285,.87,.43,17],['neck',.13,1.23,.29,1.01,.42,mix(17,1,.35)],['hood',.12,1.32,.31,1.12,.435,mix(17,1,.8)],
 ['hood',.117,1.375,.36,1.17,.465,1],['cheek',.104,1.37,.43,1.195,.515,1],['cheek',.075,1.325,.49,1.21,.545,1],
 ['beak',.048,1.29,.53,1.222,.565,1],['beak',.03,1.268,.59,1.226,.605,1],['beak',.007,1.238,.645,1.224,.64,1]
]
const swim=[
 ['tail',.03,.79,-.76,.74,-.74,14],['tail',.13,.76,-.66,.62,-.66,14],['rump',.22,.75,-.53,.46,-.55,mix(14,0,.5)],
 ['rump',.295,.76,-.38,.34,-.42,0],['belly',.345,.78,-.21,.265,-.24,0],['belly',.365,.79,-.03,.235,-.04,0],['belly',.36,.79,.13,.24,.15,0],
 ['breast',.325,.785,.27,.285,.33,0],['breast',.262,.79,.36,.38,.47,mix(0,17,.25)],['neck',.186,.84,.41,.55,.55,mix(0,17,.7)],
 ['neck',.142,.93,.42,.71,.555,17],['neck',.125,1.02,.42,.83,.55,mix(17,1,.35)],['hood',.13,1.115,.43,.915,.565,mix(17,1,.8)],
 ['hood',.134,1.17,.49,.96,.6,1],['cheek',.12,1.165,.57,.985,.645,1],['cheek',.092,1.11,.635,.995,.68,1],
 ['beak',.072,1.063,.69,1.0,.71,1],['beak',.082,1.04,.79,1.0,.79,1],['beak',.05,1.022,.86,.998,.855,1]
]
// A chick is a ball of down with a second, smaller ball on top.
const down=[
 ['tail',.02,.62,-.39,.58,-.38,14],['tail',.1,.69,-.36,.5,-.35,14],['rump',.19,.77,-.29,.4,-.3,mix(14,0,.5)],
 ['rump',.255,.83,-.2,.34,-.22,0],['belly',.3,.865,-.1,.3,-.11,0],['belly',.318,.885,0,.285,.01,0],['belly',.312,.9,.09,.295,.12,0],
 ['breast',.288,.92,.15,.345,.215,0],['breast',.25,.945,.185,.435,.285,mix(0,17,.25)],['neck',.212,.97,.195,.545,.325,mix(0,17,.7)],
 ['neck',.188,1.0,.19,.645,.34,17],['neck',.186,1.055,.175,.715,.35,mix(17,1,.35)],['hood',.2,1.145,.17,.77,.375,mix(17,1,.8)],
 ['hood',.213,1.205,.24,.805,.415,1],['cheek',.2,1.2,.335,.84,.445,1],['cheek',.155,1.13,.415,.875,.468,1],['cheek',.07,1.045,.468,.915,.482,1],
 ['beak',.05,1.018,.49,.93,.497,1],['beak',.032,.987,.53,.935,.532,1],['beak',.008,.955,.575,.94,.572,1]
]
function leg(a,rows,s,webbed,c,high,z){
 const x=s*.125,j=s<0?2:5,knee=webbed?.17:.29
 a.joint(j,x,high,z);a.joint(j+1,x,knee,z-.075);a.joint(j+2,x,.045,z)
 let rim=socket(a.c,rows,4,6,s>0?1:12,3,rows[6][s>0?2:14],-1)
 const path=webbed
  ?[[.27,.09,-.02,.11,-.5],[.22,.055,-.05,.062,.4],[.17,.03,-.072,.034,1],[.1,.026,-.04,.028,1.5],[.05,.03,.0,.034,2],[.03,.036,.012,.04,2],[.012,.03,.012,.034,2]]
  :[[.43,.098,-.015,.125,-.5],[.37,.076,-.04,.092,.3],[.31,.044,-.068,.05,.8],[.27,.027,-.074,.03,1.1],[.16,.023,-.042,.025,1.5],[.06,.028,-.002,.03,2],[.03,.034,.004,.036,2],[.012,.03,.004,.032,2]]
 for(const [k,[y,w,dz,d,q]] of path.entries()){
  const ring=arc(rim.length,t=>a.c.vertex([x+sin(t)*w,y,z+dz+cos(t)*d],q<0?mix(0,j,-q):q<1?mix(j,j+1,q):mix(j+1,j+2,q-1),.9+.08*cos(t)))
  a.c.join(rim,ring,k<(webbed?2:3)?'thigh':'shank');rim=ring
 }
 a.c.face(rim,'shank')
 a.attach(j+2,m=>{
  const foot=webbed?.0:.004
  for(const [turn,length,back] of [[-.42,.15],[0,.18],[.42,.15],[PI-s*.3,.085,1]]){
   if(webbed&&back)continue
   const u=sin(turn),v=cos(turn),p=(k,y,r)=>[x+u*length*k,y,z+foot+v*length*k,r]
   m.tube([p(0,.032,.02),p(.3,.036,.02),p(.62,.026,.019),p(.86,.022,.016),p(1,.012,.007)],c,leather,8)
   m.tube([p(.93,.02,.011),p(1.1,.016,.008),p(1.24,.004,.001)],'3a2c28',leather,6)
  }
  if(webbed)surface(m,12,5,(u,v)=>{const t=(u-.5)*.84,r=v*(.17-.035*sin(u*TAU)**2*1.2-.012);return [x+sin(t)*r,.017+.012*(1-v)+.006*cos(u*TAU*1.5),z+foot+cos(t)*r]},shade(c,.92),leather)
 })
}
export function poultry(kind,far=false){
 const [coat,wing,neck,tail,belly,beak,shank]=looks[kind],a=new Creature(kind)
 const water=['mallard','duck'].includes(kind),young=kind==='chick',cock=kind==='rooster'
 const lines=water?swim:young?down:fowl
 a.joint(0,0,water?.5:.58,0);a.joint(1,0,water?1.0:young?1.02:1.2,water?.49:young?.3:.37)
 a.joint(17,0,water?.68:young?.76:.82,water?.4:young?.24:.3);a.joint(14,0,water?.68:.82,water?-.52:-.36)
 const rows=trunk(a.c,lines,16,[[4,6,1,3],[4,6,12,3]])
 for(const s of sides)leg(a,rows,s,water,shank,water?.33:.5,water?-.02:.0)
 for(const s of sides)a.joint(s<0?22:23,s*(water?.3:.27),water?.68:.76,water?.2:.17)
 a.survey(far?1:2)
 // Eyes sit on the side of the skull, as they do on every prey animal.
 const [ey,ez]=water?[1.09,.6]:young?[1.06,.365]:[1.305,.455],r=young?.04:.028
 const e=a.skin([0,ey,ez],1.35);a.eyes([e[0]-.3*r,e[1],e[2],r,1.12,.06],{hen:'d9822a',rooster:'e0742a',chick:'33211c',mallard:'4a2f22',duck:'34506e'}[kind],true)
 const on=(y,z,t,g=0)=>{const p=a.skin([0,y,z],t);return [p[0]+sin(t)*g,p[1]+cos(t)*g,z]}
 // The folded wing: three rows of coverts over the flight feathers. Each
 // feather is laid by its angle round the body, so the wing hugs the back.
 if(!young)for(const s of sides)a.attach(s<0?22:23,m=>{
  const core=water?.53:.6,front=water?.27:.2,long=water?.92:.66,end=water?-.55:-.38
  const lay=(z,turn,out)=>{const p=a.skin([0,core,max(z,end)],s*turn),tuck=min(0,z-end)*.35;return [p[0]+s*(sin(turn)*out+tuck*.4),p[1]+cos(turn)*out-tuck*(water?.2:.5),z]}
  for(let tier=0;tier<4;tier++){
   const n=[8,8,7,6][tier]
   for(let i=0;i<n;i++){
    const f=i/(n-1),start=[.4,.25,.12,.0][tier]+.1*sin(f*PI*.8)*.5,z=front-start*long*.8
    const l=long*[.66,.36,.26,.2][tier]*(1-.22*f),turn=(water?.4:.34)+(water?1.08:1.24)*f-.04*tier,out=.012+.009*tier,w=(water?.052:.046)*(1-.08*tier)
    const c=tier===0?hue(wing,tail,.55):tier===1?(kind==='mallard'?(f>.25&&f<.9?'35589f':'d9d2c4'):hue(wing,coat,.2*(i%3))):hue(wing,coat,.3+.14*((i+tier)%3))
    const lean=water?-.05:-.12
    lock(m,[[...lay(z+.02,turn,-.012),w*.5],[...lay(z-l*.3,turn+lean*.3,out+.008),w],[...lay(z-l*.68,turn+lean*.7,out+.006),w*.94],[...lay(z-l*.93,turn+lean,out),w*.52],[...lay(z-l,turn+lean,out-.004),.002]],c,[s*sin(turn),cos(turn),0],hair)
   }
  }
 })
 a.attach(14,m=>{
  if(young)return
  if(water){
   for(let i=-3;i<=3;i++){const x=i*.05;lock(m,[[x*.7,.7,-.55,.03],[x,.735,-.68,.05],[x*1.3,.765-.012*abs(i),-.82,.046],[x*1.5,.79-.02*abs(i),-.93+.02*abs(i),.002]],i%2?tail:hue(tail,coat,.4),[0,1,0],hair)}
   if(kind==='mallard')for(const s of [-1,0,1])m.tube([[s*.02,.76,-.62,.012],[s*.026,.83,-.71,.014],[s*.03,.89,-.7,.011],[s*.028,.89,-.645,.002]],'17261f',hair,7)
   return
  }
  // The tail stands like a hand of cards; a cock adds a fountain of sickles.
  for(let i=0;i<9;i++){
   const s=i%2?1:-1,k=(i+1)>>1,x=s*k*.026,h=cock?.3:.27
   lock(m,[[x,.86,-.38,.032],[x*1.5,.99,-.47,.056],[x*2.1,1.0+h*.6-.03*k,-.55-.012*k,.056],[x*2.5,1.0+h-.045*k,-.6-.014*k,.03],[x*2.5,1.04+h-.05*k,-.62-.014*k,.002]],hue(tail,wing,.12*k),[s*.9,.1,.35],hair)
  }
  if(cock)for(let i=0;i<13;i++){
   const s=i%2?1:-1,k=i>>1,x=s*(.018+.016*k),h=.46-.055*k,b=.3+.03*k
   lock(m,spline([[x,.92,-.36,.028],[x*1.5,1.12+h*.35,-.46,.042],[x*2.1,1.1+h,-.62-.4*b,.045],[x*2.6,1.02+h*.8,-.76-b*.7,.037],[x*3,.88+h*.35,-.85-b,.022],[x*3.1,.78+h*.1,-.86-b*1.05,.002]],3),hue(i%3?tail:'1d5a48','2f8a70',.14*(i%4)),[s*.9,.4,-.1],hair)
  }
 })
 // Hackles: a cape of narrow feathers from the head to the shoulders.
 const cape=(rows,count,l,w,c)=>a.attach(17,m=>{
  for(let j=0;j<rows;j++)for(let i=0;i<count;i++){
   const t=(i+(j%2)*.5)/count*TAU,q=j/(rows-1||1),y=1.2-.24*q,z=.36-.02*q,wide=.115+.09*q
   const x=sin(t)*wide,d=cos(t)*wide*1.05
   const g=.028+l*.16
   lock(m,[[x*.86,y+.02,z+d*.86,w*.6],[x*1.12,y-.07*l*3,z+d*1.12-.004,w],[x*(1.2+g),y-l*.66,z+d*(1.2+g)-.01,w*.86],[x*(1.24+g*2),y-l*(1+.1*sin(i*3)),z+d*(1.24+g*2)-.012,.002]],c(j,i),[sin(t),.1,cos(t)],hair)
  }
 })
 if(cock)cape(4,15,.26,.03,(j,i)=>hue(neck,'c4551f',.16*((i+j)%4)+.1*j))
 if(kind==='hen')cape(3,13,.17,.032,(j,i)=>hue(neck,coat,.16*((i+j)%4)+.12*j))
 // A cock's saddle spills over the root of the tail.
 if(cock)a.attach(0,m=>{for(let i=0;i<18;i++){const s=i%2?1:-1,k=(i>>1)/8,[x,y,z]=on(.6,-.14-.12*(1-k),s*(.1+.62*k),-.01);lock(m,[[x,y,z,.026],[x+s*.03,y+.012,z-.1,.034],[x+s*(.05+.02*k),y-.05,z-.23,.026],[x+s*(.05+.03*k),y-.15-.02*(i%3),z-.31,.002]],hue(neck,coat,.2+.15*(i%4)),[s*k,1-k,.0],hair)}})
 a.attach(1,m=>{
  if(!water&&!young){
   const big=cock?1.5:.82,red='c4262c'
   // Comb: a blade with five points. Wattles: two hanging drops.
   m.loft([[0,.016,.12*big],[.025*big,.018,.13*big],[.05*big,.014,.12*big],[.062*big,.008,.1*big]].map(([y,w,d])=>[1.345+y,w,d,0,.4]),14,red,leather)
   for(let i=0;i<5;i++){const z=.4+(i-2)*.05*big,h=(.075-.011*abs(i-1.6))*big;m.tube([[0,1.385,z,.021*big],[0,1.385+h*.62,z-.012*big-.006*i,.015*big],[0,1.385+h,z-.028*big-.008*i,.002]],hue(red,'e8504a',.12*i),leather,8)}
   for(const s of sides){m.tube([[s*.022,1.215,.545,.012],[s*.03,1.18,.553,.022*big],[s*.032,1.18-.05*big,.55,.028*big],[s*.03,1.18-.085*big,.54,.017*big],[s*.029,1.18-.098*big,.535,.003]],red,leather,9);const p=on(1.25,.42,s*1.55,.004);m.tube([[p[0]-s*.012,p[1]+.012,p[2],.012],[p[0]+s*.004,p[1]-.006,p[2],.017],[p[0],p[1]-.03,p[2],.009]],cock?'f7eee0':'d9584a',leather,8)}
  }
  // A dark seam between the halves of the beak and one nostril a side.
  if(water){for(const s of sides){band(m,[[s*.076,1.015,.68],[s*.08,1.01,.76],[s*.074,1.008,.83],[0,1.006,.872]],.005,'6b3a1c',leather);m.tube([[s*.03,1.056,.72,.007],[s*.034,1.047,.75,.007]],'4a2a18',leather,6)}
   m.tube([[0,1.03,.835,.02],[0,1.022,.862,.018],[0,1.004,.868,.004]],kind==='mallard'?'3a2c1c':'d97f26',leather,8)}
  else{const [y,z]=young?[.965,.485]:[1.236,.55];for(const s of sides)band(m,[[s*(young?.045:.043),y,z],[s*.028,y-.002,z+.045],[s*.006,y-.008,z+.085,.3]],.0035,'7a4a22',leather)}
  if(kind==='chick')for(let i=0;i<5;i++)tuft(m,[[(i-2)*.018,1.185,.27,.02],[(i-2)*.03,1.235,.26,.022],[(i-2)*.044,1.275-.01*abs(i-2),.22,.001]],neck,[0,.4,1])
 })
 if(young)for(const s of sides)a.attach(s<0?22:23,m=>{for(let i=0;i<5;i++){const [x,y,z]=on(.6,.1-.02*i,s*(1.2+.12*i),-.01);tuft(m,[[x,y,z,.03],[x+s*.03,y-.02,z-.08,.045],[x+s*.024,y-.03,z-.18,.028],[x+s*.012,y-.03,z-.25,.002]],hue(wing,coat,.2*(i%3)),[s,0,0])}})
 a.soft=(x,y)=>.13*sat((y-.1)*6)
 return a.finish((g,{pos:[x,y,z],normal:[nx,ny,nz],light})=>{
  if(g==='shank')return [shade(shank,light*.9+.12+.05*sin(y*150)),leather]
  if(g==='beak')return [shade(kind==='mallard'?hue(beak,'8d9a3a',.3):beak,light+.1),leather]
  const barb=.045*cos(y*61+cos(z*31-x*37)*1.6)+.03*sin(z*71+x*23)
  let c=hue(coat,belly,sat(-ny*1.4-.05))
  if(g==='tail')c=young?coat:hue(tail,coat,.25)
  if(g==='neck'||g==='hood'||g==='cheek'){
   c=neck
   if(kind==='mallard'){const ring=fall(y-.86+.06*(z-.48),.022);c=y<.835+.05*(.5-z)?'7a4a35':hue(hue(neck,'2f4f9a',.35*sat(nz)),'fbf8f0',sat(ring*1.4))}
   if((g==='cheek'||g==='hood')&&!water&&!young)c=hue(neck,cock?'cf2f30':'cf5a48',sat((z-.42)*14)*sat((1.36-y)*12))
  }
  if(g==='breast')c=kind==='mallard'?hue('7a4a35',coat,sat((.3-z)*7)):cock?hue(belly,neck,.35*sat((y-.62)*4)):hue(c,neck,sat((y-.7)*4)*.6)
  if(kind==='mallard'&&(g==='belly'||g==='rump'))c=hue(c,'574a40',.35*sat(sin(z*90+y*60)))
  if(g==='thigh')c=hue(coat,belly,.6)
  return [shade(c,light+.06+barb),hair]
 },far?1:2)
}
