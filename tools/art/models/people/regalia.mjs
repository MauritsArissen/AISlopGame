// The wardrobe of the player. Every shirt, breastplate, boot and glove is cut
// on the body that wears it with the tools of the atelier. The pieces belong to
// one slot each and leave room for each other: a shirt lies within two
// centimetres of the skin, trousers slip into boots, gloves close over cuffs and
// armour covers them all. The designs follow the painted icons of the items.
import {T,X,Y,Z,S,chain,PI,TAU} from '../../render/math.mjs'
import {encode} from '../../render/cage.mjs'
import {stride} from '../../render/mesh.mjs'
import {cut,bordered,arm,strap,pin,falls,roll,cape,garment,trunk,ease,lerp} from './atelier.mjs'
import {hue,shade,band,stud,patch,stoneCut,lock,skin,fabric,metal,leather,stone,cream,gold,surface} from './sculpt.mjs'
import {clasp,pocket,crest,plume} from './insignia.mjs'
import {figure} from './body.mjs'
import {moon as crescent} from './helms.mjs'
import {boots,shirt,collar,belt,ribbon,button,brooch,capelet,
 sleeves,outer,vee,scoop,above,under,dyed,folds,mixHex,arms,torso,trunkneck,bell} from './dress.mjs'

const {sin,cos,abs,min,max,atan2,exp}=Math
const hide='6d3f25',dark='3f2720',linen='e6d8b8',steel='989fa8'
// Coats with sleeves of their own replace the sleeves of the shirt beneath.
export const sleeved=['robe','silkenchest','nightchest']
const legs=(c,n)=>c==='pants'||n==='tunic'||n==='knee'||c==='feet'&&!['upper','welt','sole'].includes(n)
const shaft=garment('feet:knee','feet:wrap','feet:edge','feet:wrap2','feet:collar','feet:seam')
const lower=garment('hands:elbow','hands:arm','hands:wrist')

// Skin and hose beneath the clothes of one slot.
function under_(m,a,parts,{hose='6e5238',top=linen,low=.4,glove,bare=false,foot=hide}={}){
 figure(a).draw(m,(group,{pos:[x,y,z],normal,light})=>{
  const [part,name]=group.split(':')
  if(part==='pants')return [shade(hose,light),fabric]
  if(part==='feet'){
   if(['upper','welt','sole'].includes(name))return [shade(name==='sole'?'2a1c1a':foot,light),leather]
   if(!bare)return [shade(hose,light*(.97+.06*sin(y*90))),fabric]
  }
  if(part==='hands'&&glove&&!['arm','elbow','wrist'].includes(name)&&(name!=='finger'||glove[1]))return [shade(name==='finger'?glove[1]:glove[0],light),glove[2]||leather]
  if(part==='chest'&&name==='tunic'&&y<low)return [shade(top,light),fabric]
  const lum=light*(name==='neck'?.93:1)
  return [shade(hue(a.skin,'b53d2c',.1*bell(y-.15,.08)),lum*(.971+.04*normal[2])),skin]
 },g=>parts.some(p=>g.startsWith(p+':')))
}
// A solid piece that shares its movement between a few joints.
function rigid(m,weights,mat,draw){
 const start=m.v.length
 m.at(mat,draw)
 const [ids,w]=encode(weights)
 for(let i=start;i<m.v.length;i+=stride){m.v[i+12]=ids;m.v[i+13]=w}
}
const along=a=>{const to=[arm(a,0),arm(a,1)];return q=>to[q[0]>0?1:0](q)}
const legx=a=>.117*a.width
// The angle around one leg, zero in front.
const around=a=>([x,y,z])=>atan2(abs(x)-legx(a)-.095*max(0,-.052-y),z)
const twice=f=>{for(const s of [-1,1])f(s)}
const zone=s=>s<0?'legL':'legR',sleeve=s=>s<0?'armL':'armR'

// --- shoulders -------------------------------------------------------------
// A dome over the ball of the shoulder. Local Y points up and outwards, local
// X towards the outside. It rides half on the ribs and half on the arm.
function pauldron(m,a,{size=.125,high=.085,tilt=.7,drop=.045,color,trim,mat=metal,trimMat=mat,edge=.0115,ridge=.014,share=.5,lift=.03,out=.014,rise=.012,sides=[-1,1],tone,draw,rows=9}){
 for(const s of sides){
  const i=(s+1)/2,x=(a.fine?.238:.256)*s*a.width,k=(a.fine?.94:1)
  rigid(m,{1:1-share,[3+3*i]:share},chain(T(x+s*out,.419+lift,-.004),Z(-s*tilt),S(k)),()=>{
   const at=(u,v,h=0)=>{
    const t=u*TAU,o=sin(t)*s,c=cos(t),q=v*PI/2,r=(size+h)*sin(q)**.9
    const wide=1+.2*max(0,o)*v,y=(high+h)*cos(q)**.8-drop*max(0,o)**2*v**2-.02*c*c*v*v+rise*max(0,-o)*v
    return [s*o*r*wide,y+ridge*exp(-((c*r/.03)**2))*(1-.6*v),c*r*1.12]
   }
   surface(m,30,rows,(u,v)=>at(u,max(.02,v)),(u,v,p)=>shade(tone?tone(u,v):color,1.08-.2*v+.05*cos(u*TAU)),mat,{closed:true,flip:s})
   surface(m,30,2,(u,v)=>at(u,1-.35*v,-.009),()=>shade(color,.42),mat,{closed:true,flip:-1})
   if(trim)band(m,Array.from({length:31},(_,j)=>at(j/30,1)),edge,trim,trimMat,7)
   draw?.(at,s,m)
  })
 }
}
// Plates down the upper arm, each tucked under the one above.
function lames(m,a,{n=2,from=.345,step=.062,color,trim,lift=.024,mat=metal,edge=.012}){
 const v=along(a)
 for(let k=n-1;k>=0;k--){
  const top=from-k*step,f=q=>v(q)[1]-(top-step-.014)
  bordered(m,a,{on:arms,keep:[q=>top-v(q)[1]],edge:f,width:edge,trim,mat,lift:q=>lift-.004*k+.012*ease((top-v(q)[1])/step),color:shade(color,1-.07*k),lip:.018,raise:.004})
 }
}

// --- chest armour ----------------------------------------------------------
function cuirass(m,a,{color,trim,low=.475,hem=.085,lift=.026,wide=.13,hole=.372,ridge=.012,peak=.2,plack=true}){
 const chest=a.fine?.004:.009
 const form=([x,y,z])=>{
  const f=ease((z+.01)/.06)
  return lift+f*(ridge*exp(-((x/.024)**2))*ease((y-.08)/.1)+chest*bell(y-.36,.075)*bell(abs(x)-.1,.07))
 }
 const steel=([x,y,z],p)=>shade(color,(.72+.3*p.light)*(1+.13*ease((y-.3)/.14)-.12*bell(y-.29,.03)*ease(z/.05)+.06*sign(x)*ease(z/.05)))
 bordered(m,a,{on:torso,keep:[sleeves(a,hole),above(hem)],edge:scoop(low,wide),width:.019,trim,lift:form,color:steel,mat:metal,lip:.024,raise:.005})
 // An edge around both armholes.
 const hold=sleeves(a,hole)
 cut(m,a,{on:torso,keep:[hold,q=>.016-hold(q),above(hem+.05),scoop(low,wide)],lift:q=>form(q)+.005,color:trim,mat:metal,lip:.014})
 if(!plack)return
 // The lower plate rises to a point over the breastbone.
 const v=([x,y,z])=>{const f=ease((z+.02)/.07);return (lerp(.2,.17+peak-1.05*abs(x),f)-y)/lerp(1,1.45,f)}
 bordered(m,a,{on:trunk,keep:[above(hem)],edge:v,width:.014,trim,lift:q=>form(q)+.009,color:(q,p)=>shade(steel(q,p),.93),mat:metal,lip:.02,raise:.004})
}
const sign=x=>x<0?-1:1
function gorget(m,a,{color,trim,high=.572,lift=.017,mat=metal}){
 bordered(m,a,{on:trunkneck,keep:[above(.487)],edge:under(high),width:.013,trim,lift:([x,y])=>lift+.012*ease((y-.51)/.06)+.01*ease((.515-y)/.03),color,mat,lip:.018})
}
// Narrow plates around the waist that open over the hips.
function fauld(m,a,{color,trim,n=2,top=.115,step=.05,lift=.03}){
 for(let k=n-1;k>=0;k--){
  const y0=top-k*step
  bordered(m,a,{on:garment('chest:tunic','pants:seat'),keep:[under(y0)],edge:above(y0-step-.012),width:.011,trim,lift:([x,y])=>lift+.004*k+.012*ease((y0-y)/step),color:shade(color,.98-.06*k),mat:metal,lip:.018,raise:.004})
 }
}
// A plate that hangs over the thigh. `t` is its direction, zero in front.
function tassets(m,a,{t=1.05,arc=.55,top=.045,length=.2,color,trim,lift=.045,flare=.16,point_=.05,n=1,mat=metal,sides=[-1,1]}){
 for(const s of sides)for(let k=n-1;k>=0;k--){
  const mid=s*t,from=mid-arc*(1-.07*k),to=mid+arc*(1-.07*k)
  falls(m,a,{top:top-k*.085,length:length/(n>1?1.35:1),lift:lift-.004*k+k*.085*flare,flare,fold:0,open:[from,to],color:shade(color,1-.05*k),trim,hem:.017,mat,cut:u=>point_*((u-mid)/arc)**2-point_*.6,cols:34,side:.014,seed:1})
 }
}
// A tabard in front. Its cloth moves with both thighs.
function tabard(m,a,{color,trim,length=.46,arc=.42,lift=.05,top=.06,point_=.05,seed=1,back,fold=.012}){
 falls(m,a,{top,length,lift,flare:.05,fold,open:[-arc,arc],color,trim,hem:.022,seed,cut:t=>point_*(t/arc)**2-point_,cols:44})
 if(back)falls(m,a,{top,length:length*.9,lift,flare:.05,fold,open:[PI-arc*.9,PI+arc*.9],color:shade(color,.9),trim,hem:.022,seed:seed+2,cols:44})
}
// The square of a sailor's collar, or any flap that lies on the shoulders.
const leafAt=(m,l,w,c,{curl=.016,rows=6}={})=>{
 surface(m,6,rows,(u,v)=>{
  const k=u*2-1,x=k*w*.5*sin(PI*min(1,.2+v*.8))**.75*(1-v*.18)
  return [x,-v*l,curl*sin(PI*v*.9)+.008*(1-abs(k))-.004]
 },(u,v)=>shade(c,(abs(u-.5)<.09?1.24:.9+.18*v)+(u>.5?.07:-.04)),fabric,{flip:-1})
}
function foliage(m,a,{y,n,l,w,color,lift=.03,from=0,to=TAU,zone='trunk',seed=0}){
 for(let i=0;i<n;i++){
  const t=lerp(from,to,(i+.5*(seed%2))/n),h=typeof y==='function'?y(t):y
  pin(m,a,[sin(t)*.26,h,cos(t)*.2],()=>m.at(chain(Z(.1*sin(i*3.7+seed)),X(-.12)),()=>leafAt(m,l*(1+.08*sin(i*5.1+seed)),w,shade(color,1+.1*sin(i*2.3+seed*1.7)))),{lift,zone})
 }
}
// Laces that cross over an open front.
function lacing(m,a,{n=2,y=.37,step=.055,w=.036,color,lift=.016,width=.013}){
 for(let i=0;i<n;i++)twice(s=>strap(m,a,[[-s*w,y-i*step-step*.42,.2],[0,y-i*step,.22],[s*w,y-i*step+step*.42,.2]],{width,lift:lift+(s>0?.004:0),thick:.0045,color,steps:3}))
}
const placket=(m,a,color,{low=.33,w=.03,lift=.002}={})=>cut(m,a,{on:torso,keep:[q=>q[2],([x,y])=>w*ease((y-low)/.06)-abs(x),under(.43)],lift:lift+.004,color,lip:0})

// --- shirts ------------------------------------------------------------------
// `body` is worn on the ribs when nothing covers it, `arms` always shows.
const waistbelt=(m,a,o={})=>belt(m,a,{color:'6d3e20',trim:'e0ae55',h:.07,y:.064,lift:.027,...o})
// A tunic keeps flaring below its belt.
const skirted=(m,a,color,{length=.24,trim,fold=.03,flare=.17,lift=.017,hem=.02,open,cut:edge,seed}={})=>falls(m,a,{top:.075,length,lift,flare,fold,color,trim,hem,open,cut:edge,seed:seed??a.id+1})
function shortSleeve(m,a,{color,end=.215,puff=.016,cuff,band_=.022,lift=.008}){
 const v=along(a),out=outer(a),paint=folds(color,a,a.id)
 const full=q=>lift+out(q)*puff*(a.fine?.8:1)*(.45+.55*ease((.4-v(q)[1])/.12))
 const f=q=>v(q)[1]-end
 cut(m,a,{on:(c,n)=>c==='shirt'||arms(c,n)||c==='chest'&&n==='tunic',keep:[f,q=>out(q)-.02],lift:full,color:paint,lip:.014})
 if(cuff)for(const [k,c] of (typeof cuff[0]==='number'||typeof cuff==='string'?[cuff]:cuff).entries())cut(m,a,{on:arms,keep:[q=>band_/2-abs(f(q)-.012-k*band_*1.25)],lift:q=>full(q)+.006,color:c,lip:.014})
}
function yoke(m,a,{color,neck,hem=-.02,lift=.007,trim,edge=.016,seed=a.id,gather=1,mat=fabric}){
 const hold=sleeves(a,.33),paint=dyed(color,{seed,gather})
 const base={on:torso,keep:[hold,above(hem)],lift,color:paint,mat,lip:.011}
 if(trim)bordered(m,a,{...base,edge:neck,width:edge,trim,raise:.0035})
 else cut(m,a,{...base,keep:[neck,...base.keep]})
}
const shirts={
 base:{
  body(m,a){
   under_(m,a,['chest'],{top:'cfc2a4',low:.38})
   yoke(m,a,{color:'cfc2a4',neck:scoop(.415,.125),trim:'b9a684',edge:.012})
   waistbelt(m,a,{color:'a98a5e',buckle:false,h:.022,lift:.024});waistbelt(m,a,{color:'8f7049',buckle:false,h:.016,y:.085,lift:.022})
   skirted(m,a,'cfc2a4',{length:.13,fold:.016,lift:.012})
  },
  arms(m,a){under_(m,a,['shirt'])}
 },
 homespun:{
  body(m,a,[cloth]){
   const trim=mixHex(cloth,'f0dcae',.55)
   under_(m,a,['chest'],{top:cloth,low:.36})
   yoke(m,a,{color:cloth,neck:q=>min(vee(.325,3.6)(q),scoop(.455,.11)(q)),trim,edge:.014})
   lacing(m,a,{n:2,y:.405,step:.05,w:.04,color:'f2e3bd',lift:.014})
   skirted(m,a,cloth,{length:.25,trim,hem:.022})
   waistbelt(m,a)
  },
  arms(m,a,[cloth]){
   under_(m,a,['shirt'])
   shortSleeve(m,a,{color:cloth,end:.165,puff:.009,cuff:mixHex(cloth,'f0dcae',.4),band_:.026})
  }
 },
 linen:{
  body(m,a,[cloth]){
   const white='eadfc6',tie='2a2430'
   under_(m,a,['chest'],{top:white,low:.44})
   yoke(m,a,{color:white,neck:vee(.47,1.3)})
   strap(m,a,[[0,.46,.2],[0,.32,.21],[0,.2,.2],[0,.1,.2]],{width:.03,lift:.0085,thick:.003,color:shade(white,.93)})
   collar(m,a,{color:white,high:.578,low:.51,open:.022,flare:.01})
   twice(s=>pin(m,a,[s*.05,.487,.17],()=>patch(m,[[-s*.042,.038,-.004],[s*.05,.034,-.012],[s*.036,-.034,.008],[-s*.02,-.052,.014]],white,fabric,.009),{lift:.02}))
   strap(m,a,[[0,.485,.2],[0,.43,.21],[0,.33,.22],[0,.22,.21],[0,.15,.2]],{width:t=>.026+.032*ease((t-.1)/.6),lift:.018,thick:.007,color:tie,taper:t=>1-.95*ease((t-.86)/.14)})
   pin(m,a,[0,.482,.18],()=>lock(m,[[0,.016,0,.015,.012],[0,-.002,.004,.019,.014],[0,-.02,.002,.011,.009]],tie,[0,0,1],fabric),{lift:.026})
   twice(s=>strap(m,a,[[s*.1,.09,.18],[s*.105,.3,.2],[s*.115,.47,.13],[s*.122,.52,.02],[s*.1,.42,-.16],[s*.05,.22,-.18],[s*.045,.09,-.16]],{width:.026,lift:.0135,thick:.005,color:'70411f',edge:'4d2b18',mat:leather}))
   waistbelt(m,a)
  },
  arms(m,a){
   under_(m,a,['shirt'])
   shirtArms(m,a,'eadfc6',{end:.075,puff:.014,rolled:true})
  }
 },
 tide:{
  body(m,a){
   const c='16748a',y='f0b848',deep='125a70'
   under_(m,a,['chest'],{top:c,low:.4})
   placket(m,a,'eadfc6',{low:.33,w:.055})
   yoke(m,a,{color:c,neck:vee(.335,1.5)})
   skirted(m,a,c,{length:.2,trim:y,hem:.028,fold:.018})
   sailor(m,a,y,c,deep)
   waistbelt(m,a,{color:'7a4a2a'})
  },
  arms(m,a){
   under_(m,a,['shirt'])
   shortSleeve(m,a,{color:'16748a',end:.135,puff:.01,cuff:['f0b848','16748a','f0b848'],band_:.018})
  }
 },
 valeshirt:{
  body(m,a){
   const c='ead9b6',blue='2c5fa6'
   under_(m,a,['chest'],{top:c,low:.4})
   placket(m,a,'8a6a4a',{low:.2,w:.012})
   yoke(m,a,{color:c,neck:vee(.4,1.3)})
   lacing(m,a,{n:3,y:.31,step:.062,w:.04,color:'b5482c'})
   roll(m,a,{y:.527,wide:.136,deep:.124,size:.031,color:blue,slope:.06,seed:2})
   pin(m,a,[0,.45,.18],()=>{
    lock(m,[[-.03,.01,.006,.016,.014],[0,0,.02,.028,.024],[.03,-.004,.006,.016,.014]],blue,[0,0,1],fabric)
    twice(s=>lock(m,[[s*.008,-.01,.014,.016,.008],[s*.034,-.06,.012,.036,.009],[s*.052,-.112,.004,.026,.007],[s*.058,-.142,0,.003,.003]],shade(blue,.92+.08*s),[0,0,1],fabric))
   },{lift:.026})
   skirted(m,a,c,{length:.15,fold:.02,lift:.014})
   waistbelt(m,a)
  },
  arms(m,a){under_(m,a,['shirt']);shirtArms(m,a,'ead9b6',{end:.08,puff:.016,rolled:true})}
 },
 briarshirt:{
  body(m,a,[cloth,deep]){
   const c='86a63c',d='557a2c'
   under_(m,a,['chest'],{top:c,low:.4})
   const square=([x,y,z])=>{const f=ease((z+.03)/.07);return min(lerp(.53,.435,f)-y+(abs(x)>.105?.4*(abs(x)-.105):0))}
   yoke(m,a,{color:c,neck:square,trim:d,edge:.02})
   cut(m,a,{on:trunk,keep:[above(.045),under(.2)],lift:.0125,color:(q,p)=>shade(c,(.9+.12*p.light)*(1+.12*cos(26*atan2(q[0],q[2])))),lip:.01})
   lacing(m,a,{n:3,y:.18,step:.045,w:.026,color:'e8dfa6',lift:.017,width:.009})
   skirted(m,a,c,{length:.21,trim:d,fold:.034,flare:.22,hem:.018})
   waistbelt(m,a,{color:'7a5130',h:.034})
  },
  arms(m,a){under_(m,a,['shirt']);shirtArms(m,a,'86a63c',{end:-.12,puff:.032,balloon:true,cuff:'5f8a2c'})}
 },
 rosenshirt:{
  body(m,a){
   const c='a3252f',g='e3a640',w='efe3cd'
   under_(m,a,['chest'],{top:c,low:.42})
   yoke(m,a,{color:c,neck:scoop(.468,.12),trim:g,edge:.02})
   const front=([x])=>.052-abs(x)
   bordered(m,a,{on:trunk,keep:[above(.03),q=>q[2],scoop(.455,.12)],edge:front,width:.007,trim:g,lift:.0125,color:w,lip:.008})
   for(const [from,to] of [[-1.35,1.35],[PI-1.45,PI+1.45]])skirted(m,a,c,{length:.3,trim:g,open:[from,to],fold:.018,hem:.022})
   falls(m,a,{top:.075,length:.285,lift:.024,flare:.17,fold:.012,open:[-.24,.24],color:w,trim:g,hem:.022,seed:a.id+1})
   waistbelt(m,a,{color:'6a3b22',trim:g})
  },
  arms(m,a){
   under_(m,a,['shirt'])
   const hold=q=>along(a)(q)[1]-.3
   shortSleeve(m,a,{color:'a3252f',end:.285,puff:.012,cuff:'e3a640',band_:.02})
  }
 },
 silkenshirt:{
  body(m,a){
   const c='d99e2b',d='a96f1c'
   under_(m,a,['chest'],{top:'f0e2c0',low:.43})
   yoke(m,a,{color:c,neck:vee(.31,1.25),gather:.6})
   // The left side is folded over the right one.
   for(const s of [1,-1])strap(m,a,[[s*.045,.525,-.11],[s*.1,.527,.0],[s*.1,.46,.14],[s*.035,.35,.2],[-s*.05,.23,.2],[-s*.13,.12,.16]],{width:.052,lift:s>0?.013:.019,thick:.007,color:shade(c,s>0?.95:1.06),edge:d})
   skirted(m,a,c,{length:.27,trim:d,fold:.03,flare:.15})
   belt(m,a,{color:'c2701f',sash:true,trim:d,h:.075,lift:.024,y:.075})
  },
  arms(m,a){under_(m,a,['shirt']);wideSleeve(m,a,{color:'d99e2b',trim:'a96f1c',end:.03,bell_:.07})}
 },
 nightshirt:{
  body(m,a){
   const c='7f4a9c',ink_='2b2133'
   under_(m,a,['chest'],{top:c,low:.6})
   yoke(m,a,{color:c,neck:under(.55)})
   collar(m,a,{color:c,high:.59,low:.5,open:0,flare:.004,lift:.012,trim:shade(c,.72)})
   roll(m,a,{y:.545,wide:.118,deep:.108,size:.013,color:ink_,slope:.03})
   pin(m,a,[0,.5,.17],()=>{
    twice(s=>lock(m,[[0,0,.012,.008,.008],[s*.034,.022,.012,.024,.01],[s*.07,.006,.004,.022,.008],[s*.03,-.01,.01,.012,.007],[0,0,.012,.008,.008]],ink_,[0,0,1],fabric))
    twice(s=>lock(m,[[s*.006,-.008,.014,.012,.006],[s*.022,-.07,.014,.02,.006],[s*.03,-.15,.006,.024,.005],[s*.034,-.17,.004,.004,.003]],shade(ink_,1.15),[0,0,1],fabric))
    stud(m,0,0,.026,.014,ink_)
   },{lift:.024})
   for(let i=0;i<4;i++)button(m,a,0,.27-.05*i,{color:ink_,r:.009,lift:.01})
   skirted(m,a,c,{length:.17,fold:.026,flare:.2,trim:shade(c,.72)})
   belt(m,a,{color:'3a2846',trim:'d9cbe6',h:.05,lift:.022,y:.07})
  },
  arms(m,a){under_(m,a,['shirt']);shirtArms(m,a,'7f4a9c',{end:-.155,puff:.055,mutton:true,cuff:'5d3475'})}
 },
 cindershirt:{
  body(m,a){
   const c='4a4350',o='e0672a'
   under_(m,a,['chest'],{top:c,low:.6})
   placket(m,a,'2a2430',{low:.12,w:.02})
   quilt(m,a,{color:c,keep:[sleeves(a,.33),above(-.02),q=>q[2]>0?max(abs(q[0])-.016,q[1]-.6):.2,under(.545)],on:torso})
   collar(m,a,{color:shade(c,.85),high:.585,low:.5,open:.03,flare:.016,lift:.013,trim:shade(c,1.35)})
   lacing(m,a,{n:3,y:.42,step:.09,w:.046,color:o,lift:.02,width:.015})
   skirted(m,a,c,{length:.21,trim:shade(c,.7),fold:.012,open:[.12,TAU-.12]})
   waistbelt(m,a,{color:'2f2830',trim:o})
  },
  arms(m,a){
   under_(m,a,['shirt'])
   const c='4a4350',v=along(a),out=outer(a)
   quilt(m,a,{color:c,on:(c_,n)=>arms(c_,n)||c_==='chest'&&n==='tunic',keep:[q=>v(q)[1]+.15,q=>out(q)-.02],lift:q=>.01+.012*out(q)*(1-.5*ease((.1-v(q)[1])/.2)),arm:v})
   cut(m,a,{on:lower,keep:[q=>v(q)[1]+.158,q=>-.09-v(q)[1]],lift:.022,color:shade(c,1.25),lip:.018})
  }
 }
}
// Long sleeves for a shirt that is cut separately from its body.
function shirtArms(m,a,color,{end,puff,rolled,balloon,mutton,cuff}){
 const v=along(a),out=outer(a),k=a.fine?.85:1,paint=folds(color,a,a.id)
 const full=q=>{
  const y=v(q)[1],o=out(q)
  if(mutton)return .008+o*k*(puff*bell(y-.27,.095)+.004)
  if(balloon)return .008+o*k*(.012+puff*(bell(y-.27,.07)*.55+bell(y+.02,.1)*.95))*ease((y-end+.012)/.06)
  return .008+o*k*puff*(.35+.65*ease((y-end)/.07)*(1-.4*bell(y-.115,.05)))
 }
 const rough=balloon||mutton?(q,p)=>{const u=v(q);return shade(paint(q,p),1+.12*cos(9*atan2(u[0],u[2]))*(mutton?bell(u[1]-.3,.1):1))}:paint
 cut(m,a,{on:(c,n)=>arms(c,n)||c==='chest'&&n==='tunic',keep:[q=>v(q)[1]-end,q=>out(q)-.02],lift:full,color:rough,lip:.01})
 const hem=cuff||shade(color,.9)
 if(rolled)for(const j of [0,1])cut(m,a,{on:arms,keep:[q=>.017-abs(v(q)[1]-end-.012-j*.022)],lift:q=>k*puff*.42+.019-j*.004,color:shade(hem,1-.06*j),lip:.015})
 else cut(m,a,{on:arms,keep:[q=>.022-abs(v(q)[1]-end-.012)],lift:.0135,color:hem,lip:.011})
}
function wideSleeve(m,a,{color,trim,end,bell_=.06,lift=.012,mat=fabric,edge=.026}){
 const v=along(a),out=outer(a),paint=folds(color,a,a.id)
 // The lower side of the opening hangs deepest.
 const f=q=>{const u=v(q);return u[1]-end+.045*ease(.5+.5*cos(atan2(u[0],u[2])+PI*.5*sign(q[0])))}
 const full=q=>lift+out(q)*(.006+bell_*ease((.2-v(q)[1])/(.2-end))**1.2)
 bordered(m,a,{on:(c,n)=>arms(c,n)||c==='chest'&&n==='tunic',keep:[q=>out(q)-.02],edge:f,width:edge,trim,lift:full,color:paint,mat,lip:.055})
}
function quilt(m,a,{color,on,keep,lift=.012,arm:v}){
 const cell=q=>{
  const [x,y]=v?[atan2(v(q)[0],v(q)[2])*.095,v(q)[1]]:[atan2(q[0],q[2])*.21,q[1]]
  return abs(sin((x+y)*42))*abs(sin((x-y)*42))
 }
 const h=typeof lift==='function'?lift:()=>lift
 cut(m,a,{on,keep,lift:q=>h(q)+.0075*cell(q)**.5,color:(q,p)=>shade(color,(.72+.28*p.light)*(.74+.42*cell(q)**.45)),lip:.013})
}
function sailor(m,a,y,c,deep){
 // A square flap on the back, two long points in front.
 const shape=([x,yy,z])=>{
  const back=min(yy-.345,.185-abs(x)),v=vee(.335,1.5)([x,yy,z]),front=min(.078-v,yy-.36)
  const t=ease((z+.02)/.05)
  return lerp(back,front,t)
 }
 const keep=[q=>vee(.335,1.5)(q),sleeves(a,.355)]
 bordered(m,a,{on:torso,keep,edge:shape,width:.017,trim:y,lift:.0165,color:c,lip:.014})
 cut(m,a,{on:torso,keep:[...keep,q=>shape(q)-.027,q=>.012-shape(q)+.027],lift:.019,color:y,lip:.004})
 pin(m,a,[0,.33,.2],()=>{
  stud(m,0,.004,.02,.026,shade(y,1.05))
  twice(s=>lock(m,[[s*.006,-.004,.012,.014,.01],[s*.03,-.052,.014,.034,.01],[s*.044,-.108,.006,.026,.008],[s*.05,-.15,0,.003,.003]],shade(y,.96+.06*s),[0,0,1],fabric))
 },{lift:.022})
}

// --- breastplates, jerkins and coats -------------------------------------------
const chests={
 mail(m,a,[cloth,deep,trim,light,steel,accent]){
  const s_='98a0a8',e='e4e2da'
  under_(m,a,['chest'],{top:deep,low:.6})
  cape(m,a,{color:cloth,trim:mixHex(trim,gold,.4),lining:shade(cloth,.6),length:1.2,wide:.32,seed:2,over:.05,fold:.026,back:.03})
  tabard(m,a,{color:cloth,trim:mixHex(trim,gold,.4),length:.46,arc:.36,lift:.034})
  skirted(m,a,'5b6670',{length:.2,lift:.02,fold:.006,flare:.1})
  tassets(m,a,{t:1.12,arc:.62,n:2,length:.25,color:s_,trim:e,lift:.038})
  cuirass(m,a,{color:s_,trim:e})
  gorget(m,a,{color:shade(s_,.9),trim:e})
  fauld(m,a,{color:s_,trim:e,n:1,top:.1,step:.055,lift:.034})
  belt(m,a,{color:'5c3621',trim:gold,h:.045,lift:.049,y:.058})
  lames(m,a,{n:2,color:s_,trim:e})
  pauldron(m,a,{color:s_,trim:e,size:.13,high:.088,draw:(at,s)=>{
   band(m,Array.from({length:21},(_,j)=>at(j/20,.62,.004)),.0065,e)
   for(let j=0;j<5;j++){const p=at((s>0?.06:.56)+j*.095,.81,.004);stud(m,...p,.0085,gold)}
  }})
 },
 rosenchest(m,a,[cloth,deep,trim,light,steel,accent]){
  const s_='aeb4c4',e='e8e6e2',g='e0a743'
  under_(m,a,['chest'],{top:deep,low:.6})
  cape(m,a,{color:cloth,trim:g,lining:deep,length:.82,wide:.31,seed:4,over:.045,back:.03})
  skirted(m,a,shade(cloth,.86),{length:.3,trim:g,lift:.02,fold:.022,flare:.12})
  tassets(m,a,{t:1.02,arc:.58,length:.2,color:s_,trim:e,lift:.04,point_:.06})
  cuirass(m,a,{color:s_,trim:e,plack:false})
  // Red silk is let into the plate, with a rose sewn on it.
  const shield=([x,y,z])=>min(.1+.02*ease((y-.2)/.2)-abs(x),y-.145-.62*abs(x),.452-y+.5*max(0,abs(x)-.07))
  bordered(m,a,{on:torso,keep:[q=>q[2]-.02],edge:shield,width:.013,trim:g,trimMat:metal,lift:([x])=>.034+.01*exp(-((x/.03)**2)),color:(q,p)=>shade(cloth,.85+.22*p.light),lip:.014})
  pin(m,a,[0,.345,.22],()=>rose(m,.05,'f3a7a4',g),{lift:.047})
  gorget(m,a,{color:shade(s_,.92),trim:e})
  fauld(m,a,{color:s_,trim:e,n:1,top:.105,step:.052,lift:.033})
  belt(m,a,{color:'6a3b22',trim:g,h:.04,lift:.049,y:.055})
  lames(m,a,{n:2,color:s_,trim:e})
  pauldron(m,a,{color:s_,trim:e,size:.142,high:.096,ridge:.018,drop:.055,draw:(at,s)=>{
   for(const v of [.42,.7])band(m,Array.from({length:19},(_,j)=>at((s>0?.02:.52)+j/18*.46,v,.004)),.0055,e)
   const p=at(s>0?.25:.75,.5,.006);m.at(chain(T(...p),Z(-s*.5),Y(s*PI/2),X(-.4)),()=>rose(m,.03,'c23540',g))
  }})
 },
 cinderchest(m,a,[cloth,deep,trim,light,steel,accent]){
  const s_='575160',e='8c8494',o='ee6d24'
  under_(m,a,['chest'],{top:'2c2632',low:.6})
  cape(m,a,{color:'7c2a1c',trim:o,lining:'3a1a18',length:.98,wide:.31,seed:5,over:.05,notch:-.1,back:.03})
  skirted(m,a,'332c38',{length:.24,trim:shade(o,.8),lift:.02,fold:.016,flare:.12})
  tassets(m,a,{t:.0,arc:.34,length:.27,color:s_,trim:o,lift:.043,point_:-.07,sides:[1]})
  tassets(m,a,{t:1.12,arc:.52,n:2,length:.25,color:s_,trim:o,lift:.04})
  cuirass(m,a,{color:s_,trim:e,ridge:.018,peak:.17})
  gorget(m,a,{color:shade(s_,.85),trim:o,high:.578})
  fauld(m,a,{color:s_,trim:e,n:2,top:.13,step:.045,lift:.032})
  pin(m,a,[0,.375,.22],()=>{
   patch(m,[[0,-.07,0],[.04,-.005,0],[.05,.05,-.006],[0,.028,.004],[-.05,.05,-.006],[-.04,-.005,0]],o,metal,.012)
   stoneCut(m,0,-.004,.014,.02,light,1.5)
  },{lift:.045})
  belt(m,a,{color:'2b2229',trim:o,h:.042,lift:.05,y:.052})
  lames(m,a,{n:2,color:s_,trim:o})
  pauldron(m,a,{color:s_,trim:o,size:.128,high:.084,draw:(at,s)=>{
   // Two wings of hammered copper sweep up and back, like flames.
   const wing=(r,h,turn_,c,z)=>m.at(chain(T(s*.012,.034,z),Y(s*turn_)),()=>{
    const pts=[[-.02,-.01],[.05,-.03],[.115,-.012],[.15,.035],[.205,.05],[.185,.09],[.225,.14],[.175,.145],[.18,.215],[.12,.18],[.09,.25],[.05,.17],[.0,.13]]
    patch(m,pts.map(([x,y])=>[s*(x*r-.03),y*h,.012-.35*(x*r)**2]),c,metal,.017)
    for(const [x,y] of [[.205,.05],[.225,.14],[.18,.215],[.09,.25]])band(m,[[s*(-.01*r-.02),.02*h,.02],[s*(x*.55*r-.03),y*.6*h,.022-.1*(x*r)**2],[s*(x*.94*r-.03),y*.95*h,.014-.35*(x*r)**2,.35]],.0052,shade(light,1.02))
   })
   wing(1.3,1.22,.35,o,-.035);wing(.98,.9,.1,shade(o,.72),.03)
  }})
 },
 valechest(m,a){
  const c='8a5530',e='5d3620'
  under_(m,a,['chest'],{top:'ead9b6',low:.4})
  // The front of a plain shirt shows in the neck.
  cut(m,a,{on:trunk,keep:[vee(.44,1.25),above(.1),([x])=>.15-abs(x)],lift:.006,color:dyed('ead9b6'),lip:.008})
  const v=vee(.27,1.25),hide_=(q,p)=>shade(c,(.72+.3*p.light)*(1+.07*sin(q[1]*30+4*q[0])))
  bordered(m,a,{on:torso,keep:[sleeves(a,.345),above(.045)],edge:q=>min(v(q),q[2]>0?abs(q[0])-.004:.2),width:.016,trim:e,trimMat:leather,lift:.019,color:hide_,mat:leather,lip:.018})
  const hold=sleeves(a,.345)
  cut(m,a,{on:torso,keep:[hold,q=>.014-hold(q),v,above(.045)],lift:.0225,color:e,mat:leather,lip:.012})
  falls(m,a,{top:.075,length:.25,lift:.021,flare:.16,fold:.012,open:[.1,TAU-.1],color:c,trim:e,mat:leather,hem:.018,seed:a.id,cut:t=>.05*bell(((t+PI)%TAU)-PI,.5)})
  for(let i=0;i<3;i++)strap(m,a,[[-.035,.13+.045*i,.2],[.035,.136+.045*i,.2]],{width:.014,lift:.023,thick:.004,color:e,mat:leather})
  belt(m,a,{color:'5b3420',trim:'d9c08a',h:.052,lift:.034,y:.058})
  baldric(m,a,{color:'6d4024',edge:'4a2917',trim:'dcd0b0'})
  shoulderCaps(m,a,{color:c,trim:e})
 },
 briarchest(m,a){
  const c='648a34',d='38602c',l='94b04a'
  under_(m,a,['chest'],{top:d,low:.6})
  yoke(m,a,{color:d,neck:scoop(.46,.12),lift:.018,trim:'7a5130',edge:.016})
  skirted(m,a,'35582a',{length:.2,fold:.014,lift:.02,flare:.14})
  foliage(m,a,{y:-.045,n:17,l:.18,w:.125,color:d,lift:.045,zone:'skirt',seed:3})
  foliage(m,a,{y:.045,n:17,l:.18,w:.125,color:mixHex(c,d,.6),lift:.035,seed:2})
  foliage(m,a,{y:.145,n:16,l:.18,w:.13,color:mixHex(c,d,.4),lift:.031,seed:1})
  foliage(m,a,{y:.25,n:16,l:.18,w:.135,color:mixHex(c,d,.2),lift:.031,seed:4})
  foliage(m,a,{y:.35,n:15,l:.175,w:.135,color:c,lift:.033,seed:5})
  foliage(m,a,{y:t=>.445+.035*abs(sin(t)),n:15,l:.16,w:.13,color:mixHex(c,l,.6),lift:.03,seed:6})
  belt(m,a,{color:'6d4526',trim:'d6b85c',h:.045,lift:.052,y:.06})
  roll(m,a,{y:.532,wide:.134,deep:.12,size:.022,color:'7a5130',seed:3})
  brooch(m,a,.475,'e6c94f','a37a35',.026)
  // Three broad leaves over each shoulder.
  for(const s of [-1,1]){
   const i=(s+1)/2,x=(a.fine?.238:.256)*s*a.width
   rigid(m,{1:.5,[3+3*i]:.5},chain(T(x-s*.045,.47,0),Z(-s*.5)),()=>{
    for(const [k,[turn_,l_,w,tone_,h]] of [[-.95,.19,.13,.74,-.012],[.95,.19,.13,.74,-.012],[-.42,.23,.14,.9,.0],[.42,.23,.14,.9,.0],[0,.26,.155,1.12,.016]].entries()){
     m.at(chain(Y(s*PI/2+turn_),T(0,h,.03),X(-1.32)),()=>leafAt(m,l_,w,shade(mixHex(l,c,.3),tone_),{curl:.05,rows:8}))
    }
   })
  }
 },
 robe(m,a,[cloth,deep,trim,light,,accent]){
  const c='5b3a86',e='c9b48a',d='33215a'
  under_(m,a,['chest','shirt'],{top:c,low:.42})
  shirt(m,a,{color:'cdbfe0',neck:vee(.45,1.2),under:true})
  robes(m,a,{color:c,trim:e,length:.945,low:.33,bell_:.075,end:-.1})
  falls(m,a,{top:.085,length:.85,lift:.03,flare:.105,fold:.01,open:[-.3,.3],color:d,trim:e,hem:.034,seed:1,cut:t=>.1*(t/.3)**2-.04})
  pin(m,a,[0,-.4,.3],()=>crest(m,{...a,c:1,palette:[c,d,e,light]},0,0,0,.056),{lift:.06,zone:'skirt'})
  // A wide folded collar like a small hood that is thrown back.
  capelet(m,a,{color:shade(c,.88),trim:e,reach:.27,lift:.025,open:.05})
  roll(m,a,{y:.53,wide:.15,deep:.14,size:.037,color:shade(c,.95),slope:.07,seed:3})
  brooch(m,a,.43,light,e,.028)
  belt(m,a,{color:'c8a25a',trim:'f0d592',h:.055,lift:.034,y:.065})
  twice(s=>ribbon(m,a,s*.05,.045,.44,.044,.04,'c8a25a','f0d592',.5))
 },
 silkenchest(m,a){
  const c='16807e',g='e8b84a',o='e2662c'
  under_(m,a,['chest','shirt'],{top:'f3e6c8',low:.43})
  yoke(m,a,{color:'d8c49a',neck:vee(.4,1.25),lift:.009,gather:.7})
  for(const s of [1,-1])strap(m,a,[[s*.07,.525,-.06],[s*.095,.5,.09],[s*.06,.4,.18],[0,.3,.2],[-s*.06,.2,.18]],{width:.036,lift:s>0?.011:.015,thick:.006,color:shade('e2cfa6',s>0?.92:1.04),edge:'b8965c'})
  robes(m,a,{color:c,trim:g,length:.86,low:.24,bell_:.07,end:-.07,split:true,edge:.03,hem:.055})
  collar(m,a,{color:g,high:.572,low:.505,open:.05,flare:.014,lift:.027})
  belt(m,a,{color:o,sash:true,trim:g,h:.078,lift:.034,y:.075})
  pin(m,a,[0,.075,.2],()=>{m.loop(0,0,0,.034,.008,g,metal,16);stoneCut(m,0,0,.006,.022,'18cfc0',1.1)},{lift:.046})
  pauldron(m,a,{color:c,trim:g,mat:fabric,trimMat:metal,size:.108,high:.052,ridge:0,share:.55,edge:.0095,lift:.024,tone:(u,v)=>v>.74?g:c})
 },
 nightchest(m,a){
  const c='4b3560',l='b391d2',g='f0d9a0'
  under_(m,a,['chest','shirt'],{top:'2b2133',low:.6})
  yoke(m,a,{color:'2e2338',neck:under(.55),lift:.012})
  collar(m,a,{color:'2e2338',high:.585,low:.5,open:0,flare:.004,lift:.015})
  for(let i=0;i<6;i++)button(m,a,0,.42-.055*i,{color:'c9a6e6',r:.0095,lift:.015})
  robes(m,a,{color:c,trim:l,length:.98,low:.05,open:.075,bell_:.06,end:-.11,split:.42,edge:.022,lining:'6d4a8c'})
  belt(m,a,{color:'2b2133',trim:g,h:.045,lift:.033,y:.062})
  // The mantle carries its own small night sky.
  capelet(m,a,{color:shade(c,1.12),trim:l,reach:.31,lift:.03,open:.012,edge:.02})
  roll(m,a,{y:.545,wide:.152,deep:.14,size:.034,color:shade(c,1.25),slope:.075,seed:1,flat:1.35})
  for(const [x,y,z,r] of [[.13,.4,.17,.016],[-.16,.37,.15,.02],[.2,.44,.06,.013],[-.22,.46,.02,.014],[.1,.36,-.17,.02],[-.07,.4,-.18,.016],[-.15,.44,-.13,.013],[.0,.3,-.18,.014]])pin(m,a,[x,y,z],()=>star(m,r,g,4),{lift:.052,zone:'cape'})
  pin(m,a,[0,.455,.18],()=>{star(m,.058,g,8);stoneCut(m,0,0,.014,.016,'fff3c8',1.1)},{lift:.056})
 }
}
function star(m,r,color,n=5){
 for(let i=0;i<n;i++)m.at(Z(TAU*i/n),()=>patch(m,[[-r*.2,r*.16,0],[0,r*(n>5&&i%2?.62:1),0],[r*.2,r*.16,0],[0,0,r*.24]],color,metal,r*.16))
}
function rose(m,r,color,g){
 for(const s of [-1,1])lock(m,[[s*r*.3,-r*.9,-.002,r*.05,.002],[s*r*.95,-r*1.25,.002,r*.34,.004],[s*r*1.5,-r*1.05,-.002,.001,.001]],g,[0,0,1],metal)
 band(m,[[0,-r*.6,0],[0,-r*2.1,0]],r*.1,g)
 for(let k=0;k<2;k++)for(let i=0;i<5;i++)m.at(Z(i*TAU/5+k*.62),()=>lock(m,[[0,r*.05,k*.004,r*.2,.004],[0,r*(.62-.22*k),.006+k*.006,r*(.5-.14*k),.008],[0,r*(1.02-.36*k),.002+k*.007,r*.2,.003]],shade(color,1-.13*k+.04*cos(i*2)),[0,0,1],fabric))
 stud(m,0,0,.02,r*.22,shade(color,.7))
}
function baldric(m,a,{color,edge,trim}){
 strap(m,a,[[.115,.52,.0],[.1,.46,.14],[.03,.33,.2],[-.06,.21,.2],[-.15,.1,.15],[-.205,.06,.02],[-.15,.12,-.14],[-.02,.28,-.18],[.08,.44,-.15],[.115,.52,.0]],{width:.055,lift:.036,thick:.008,color,edge,mat:leather})
 pin(m,a,[.028,.33,.2],()=>m.at(Z(-.82),()=>{clasp(m,0,0,0,.094,.082,trim,edge);band(m,[[-.012,0,.012],[.046,0,.008]],.006,trim)}),{lift:.05})
 for(const [x,y] of [[-.066,.2],[-.105,.152],[-.142,.107]])pin(m,a,[x,y,.19],()=>stud(m,0,0,0,.0115,trim),{lift:.046})
}
function shoulderCaps(m,a,{color,trim}){
 pauldron(m,a,{color,trim,mat:leather,size:.108,high:.055,ridge:0,share:.55,lift:.022,edge:.009,draw:(at,s)=>{
  for(let j=0;j<4;j++)stud(m,...at((s>0?.1:.6)+j*.1,.8,.003),.0075,'d9c08a')
 }})
}
// A robe or a long coat with wide sleeves.
function robes(m,a,{color,trim,length,low,open=.008,bell_=.06,end=-.1,split,edge=.02,lining,hem=.036}){
 const v=vee(low,1.3),front=q=>min(v(q),split&&q[2]>0?abs(q[0])-open:.2),hold=sleeves(a,.3)
 const paint=dyed(color,{seed:a.id,gather:.8})
 bordered(m,a,{on:torso,keep:[hold,above(.05)],edge:front,width:edge,trim,lift:.018,color:paint,lip:.018})
 wideSleeve(m,a,{color,trim,end,bell_,lift:.018,edge:hem*.95})
 if(lining)wideSleeve(m,a,{color:lining,trim:lining,end:end+.02,bell_:bell_*.86,lift:.014,edge:.02})
 const s=split===true?.13:split
 falls(m,a,{top:.085,length,lift:s?.03:.02,flare:s?.15:.11,fold:.045,open:s?[s,TAU-s]:undefined,color,trim,hem,seed:a.id,cut:s?t=>-.03*cos(t):undefined})
}

// --- trousers ----------------------------------------------------------------
// Everything below the knee lies close enough to slip into a boot.
function hosen(m,a,{color,end=-.8,loose=.014,knee=.004,taper=.007,mat=fabric,lift,seed=0,crease=1,tone}){
 const round_=around(a)
 const form=lift||(([x,y,z])=>{
  const w=ease((y+.62)/.16)
  return taper+w*(loose-taper+.004)+.006*bell(y+.16,.08)+knee*bell(y+.5,.05)+w*.003*sin(3*round_([x,y,z])+y*24+seed)
 })
 cut(m,a,{on:legs,keep:[above(end),under(.05)],lift:form,mat,color:tone||((q,p)=>{
  const y=q[1],t=round_(q)
  return shade(color,(.66+.34*p.light)*(1+crease*(.075*sin(y*52+3*sin(2*t))*(bell(y+.5,.09)+.8*bell(y+.13,.07))+.05*cos(3*t+seed))))
 }),lip:.01})
}
const seat=garment('pants:seat','chest:tunic')
function band_(m,a,{y,h,lift,color,mat=fabric,lip=.012}){
 cut(m,a,{on:legs,keep:[q=>h/2-abs(q[1]-y)],lift,color,mat,lip})
}
// A cap of cloth, leather or steel over the knee.
function knees(m,a,{color,trim,mat=metal,size=1,lift=.02,y=-.482,point_=1}){
 twice(s=>pin(m,a,[s*(legx(a)+.0425),y,.16],()=>{
  // A keeled plate: pointed above, waisted at the joint, with side wings.
  const at=(u,v)=>{
   const t=u*TAU,x=sin(t),k=cos(t),r=v**.85,wide=.056+.012*exp(-((k/.35)**2))
   return [x*wide*size*r,(k>0?k*(.06+.03*point_*k**3):k*(.052+.012*k*k))*size*r,.036*size*(1-v*v)-.012*x*x*r*r+.013*exp(-((x*r/.16)**2))*(1-.6*v)]
  }
  surface(m,24,6,(u,v)=>at(u,max(.03,v)),(u,v)=>shade(color,(1.04-.16*v)*(sin(u*TAU)>0?.9:1.1)),mat,{closed:true})
  for(const h of [-.052,.052])band(m,Array.from({length:9},(_,j)=>{const x=(j/4-1)*.052*size;return [x,h*size-.018*size*(1-(x/(.052*size))**2)*Math.sign(-h),.018-.3*abs(x)]}),.0055,shade(color,1.15),mat,6)
  if(trim)band(m,Array.from({length:21},(_,j)=>at(j/20,1)),.0068,trim,mat)
 },{lift,zone:zone(s)}))
}
const pants={
 base(m,a){
  under_(m,a,['pants'],{hose:'b5a584'})
  hosen(m,a,{color:'bcab88',end:-.56,loose:.02,seed:1})
  band_(m,a,{y:-.553,h:.02,lift:.017,color:'a08e6c'})
 },
 trousers(m,a){
  const c='73502f'
  under_(m,a,['pants'],{hose:shade(c,.8)})
  hosen(m,a,{color:c,end:-.81,loose:.021,knee:.007,taper:.0085})
  // One patch and a visible side seam.
  twice(s=>strap(m,a,[[s*.24,-.03,.0],[s*.25,-.2,.01],[s*.24,-.36,.0],[s*.235,-.52,.0]],{width:.009,lift:.021,thick:.0025,color:shade(c,.72),zone:zone(s)}))
  pin(m,a,[.145,-.33,.2],()=>patch(m,[[-.04,-.046],[.04,-.05],[.044,.04],[-.036,.046]].map(([x,y])=>[x,y,0]),shade(c,1.3),fabric,.005),{lift:.024,zone:'legR'})
 },
 breeches(m,a){
  const c='7a4b2a',l='a06a3c'
  under_(m,a,['pants'],{hose:shade(c,.8)})
  hosen(m,a,{color:c,end:-.62,lift:q=>.012+.02*bell(q[1]+.56,.06)+.01*ease((q[1]+.5)/.1)*ease((-.05-q[1])/.1)+.003*sin(3*around(a)(q)+q[1]*24)})
  band_(m,a,{y:-.622,h:.03,lift:.015,color:shade(c,.72),mat:leather})
  knees(m,a,{color:l,mat:leather,size:1.18,lift:.017,y:-.47,trim:shade(l,.7)})
  twice(s=>pin(m,a,[s*.27,-.24,.03],()=>pocket(m,.135,.15,l,'d2a04c'),{lift:.03,zone:zone(s)}))
 },
 chausses(m,a){
  const c='8e939c'
  under_(m,a,['pants'],{hose:'4a4e57'})
  scales(m,a,{color:c,rows:9,from:-.03,to:-.6})
  cut(m,a,{on:seat,keep:[under(.06),above(-.05)],lift:.017,color:'d9a03c',mat:leather,lip:.014})
 },
 valepants(m,a){
  const c='b98a4e'
  under_(m,a,['pants'],{hose:shade(c,.7)})
  hosen(m,a,{color:c,end:-.55,lift:q=>.014+.02*ease((-.08-q[1])/.2)+.004*sin(3*around(a)(q)+q[1]*20),seed:2})
  band_(m,a,{y:-.54,h:.062,lift:q=>.036+.012*cos((q[1]+.54)*48),color:shade(c,1.16),lip:.026})
  strap(m,a,[[-.05,.03,.2],[-.07,-.05,.22],[-.055,-.12,.24]],{width:.016,lift:.032,color:'d8b579',zone:'skirt'})
 },
 briarpants(m,a){
  const c='3c6a44'
  under_(m,a,['pants'],{hose:c})
  hosen(m,a,{color:c,end:-.81,loose:.0095,knee:.002,taper:.007})
  knees(m,a,{color:'b98350',trim:'8a5b34',mat:leather,size:1.12,lift:.011,point_:0})
  twice(s=>strap(m,a,[[s*.235,.0,.02],[s*.245,-.2,.02],[s*.235,-.4,.02],[s*.225,-.54,.0]],{width:.02,lift:.012,thick:.003,color:shade(c,.7),zone:zone(s)}))
 },
 rosenpants(m,a){
  const c='962231',s_='aeb4c4',e='e8e6e2'
  under_(m,a,['pants'],{hose:shade(c,.7)})
  hosen(m,a,{color:c,end:-.585,lift:q=>.012+.034*bell(q[1]+.44,.13)*(1+.16*cos(7*around(a)(q)))+.004,seed:3,tone:slashed(a,c,'d9a43f')})
  band_(m,a,{y:-.585,h:.026,lift:.017,color:'d9a43f'})
  twice(s=>{for(const k of [1,0])tassetOn(m,a,s,{y:-.02-.095*k,l:.15,w:.13-.008*k,color:shade(s_,1-.06*k),trim:e,lift:.046-.006*k})})
 },
 silkenpants(m,a){
  const c='1f9d94',g='e6b040'
  under_(m,a,['pants'],{hose:shade(c,.7)})
  hosen(m,a,{color:c,end:-.64,lift:q=>.012+.066*bell(q[1]+.42,.2)*(1+.1*cos(7*around(a)(q)+1))*ease((q[1]+.645)/.05),tone:slashed(a,c,shade(c,.72),9)})
  band_(m,a,{y:-.64,h:.032,lift:.016,color:g})
  cut(m,a,{on:seat,keep:[under(.05),above(-.045)],lift:q=>.02+.004*cos(q[1]*150),color:(q,p)=>shade(g,1+.12*cos(q[1]*150)),lip:.016})
  ribbon(m,a,.19,-.0,.27,.07,.035,g,shade(g,.75),1)
 },
 nightpants(m,a){
  const c='9a72bd',l='c6a3e0',k='2c2433'
  under_(m,a,['pants'],{hose:k})
  hosen(m,a,{color:k,end:-.81,loose:.009,knee:.001})
  // Petals of cloth that open over the legs.
  falls(m,a,{top:.05,length:.66,lift:.01,flare:.07,fold:.03,open:[.62,TAU-.62],color:shade(c,.78),trim:l,hem:.02,seed:a.id+4,cut:t=>.3*exp(-(((t-.62)/.55)**2))+.3*exp(-(((TAU-t-.62)/.55)**2))})
  falls(m,a,{top:.05,length:.42,lift:.019,flare:.085,fold:.03,open:[.2,TAU-.2],color:c,trim:l,hem:.018,seed:a.id+2,cut:t=>.2*exp(-(((t-.2)/.5)**2))+.2*exp(-(((TAU-t-.2)/.5)**2))-.05*abs(sin(1.5*t))})
 },
 cinderpants(m,a){
  const s_='4b4553',o='e8692a'
  under_(m,a,['pants'],{hose:'2a2430'})
  hosen(m,a,{color:'2f2935',end:-.81,loose:.009})
  const t=around(a)
  // The plate on each thigh ends in a point above the knee.
  const thigh=q=>min(q[1]+.4+.09*abs(t(q))-.035,1.95-abs(t(q)))
  bordered(m,a,{on:legs,keep:[under(-.085)],edge:thigh,width:.016,trim:o,lift:q=>.022+.01*exp(-((t(q)/.35)**2)),color:(q,p)=>shade(s_,.8+.25*p.light),mat:metal,lip:.02,raise:.005})
  bordered(m,a,{on:garment('pants:seat','chest:tunic'),keep:[under(.055)],edge:([x,y,z])=>y+.075-.2*max(0,.12-abs(x)),width:.014,trim:o,lift:.024,color:s_,mat:metal,lip:.02,raise:.004})
  knees(m,a,{color:s_,trim:o,size:1.2,lift:.022})
 }
}
const slashed=(a,c,slit,n=7)=>(q,p)=>{
 const t=around(a)(q),k=cos(n*t)
 return shade(k<-.72&&q[1]<-.17&&q[1]>-.55?slit:c,(.68+.32*p.light)*(1+.13*k))
}
// Overlapping rows of steel scales around both legs.
function scales(m,a,{color,rows,from,to}){
 const t=around(a),step=(from-to)/rows
 for(let k=rows-1;k>=0;k--){
  const top=from-k*step,n=13
  cut(m,a,{on:legs,keep:[q=>top+.012-q[1],q=>q[1]-(top-step-.026)-.024*(1-abs(cos((t(q)*n+k*PI)/2)))],lift:q=>.0105+.017*ease((top+.012-q[1])/(step+.03)),
   color:(q,p)=>shade(color,(.8+.22*p.light)*(1.12-.34*(1-abs(cos((t(q)*n+k*PI)/2)))-.12*ease((q[1]-top+.02)/.03))),mat:metal,lip:.007})
 }
}
function tassetOn(m,a,s,{y,l,w,color,trim,lift}){
 pin(m,a,[s*.27,y,.045],()=>{
  const at=(u,v)=>{const x=(u*2-1);return [x*w*(.78+.22*v),-v*l-.022*(1-x*x)*v,.012*v-.05*x*x+.008*exp(-((x/.16)**2))]}
  surface(m,12,6,at,(u,v)=>shade(color,1.08-.14*v+.05*(u>.5)),metal,{flip:-1})
  surface(m,12,2,(u,v)=>{const p=at(u,1-.5*v);return [p[0],p[1],p[2]-.008]},()=>shade(color,.45),metal)
  band(m,[...Array.from({length:7},(_,j)=>at(0,j/6)),...Array.from({length:11},(_,j)=>at((j+1)/12,1)),...Array.from({length:7},(_,j)=>at(1,1-j/6))],.0062,trim)
  band(m,Array.from({length:13},(_,j)=>at(j/12,0)),.0062,trim)
 },{lift,zone:zone(s)})
}

// --- boots -------------------------------------------------------------------
// The strap or lace that crosses the instep.
const instep=(a,s,y=-.915)=>[s*(legx(a)+.086),y,.1]
function feather(m,a,s,color,{size=.12,y=-.7,rows=5}={}){
 pin(m,a,[s*.34,y,-.03],()=>m.at(Y(s*.9),()=>{
  for(let j=0;j<rows;j++){
   const k=j/(rows-1),l=size*(1.25-.5*k)
   m.at(chain(T(0,-.03*j+.03,.006+.004*j),Z(s*(-.35-.32*j)),S(l*.62,l,l*.6)),()=>plume(m,shade(color,1-.05*j),cream,true))
  }
  stud(m,0,-.02,.03,.016,gold)
 }),{lift:.018,zone:zone(s)})
}
function soles(m,a,{color,welt}){
 cut(m,a,{on:garment('feet:welt','feet:sole'),keep:[above(-1.02)],lift:.0125,color:welt||shade(color,.6),mat:leather,lip:.01})
}
const wrapsAt=(m,a,list,{width=.026,color,lift=.016,mat=leather})=>{for(const [y,tilt] of list)cut(m,a,{on:(c,n)=>shaft(c,n)||n==='upper',keep:[q=>width/2-abs(q[1]-y-tilt*sin(around(a)(q)))],lift,color,mat,lip:.009})}
const feet={
 base(m,a){
  under_(m,a,['feet'],{bare:true,foot:'c2b08c'})
  wrapsAt(m,a,[[-.8,.02],[-.835,-.02],[-.87,.022]],{color:'cbbb98',lift:.009,mat:fabric,width:.032})
  soles(m,a,{color:'8d7350',welt:'8d7350'})
 },
 shoes(m,a){
  const c='7e4726'
  under_(m,a,['feet'],{hose:'a5936f',foot:c})
  cut(m,a,{on:(q,n)=>['upper','seam','collar'].includes(n),keep:[q=>-.86-q[1]],lift:q=>.0085+.006*bell(q[1]+.87,.02),color:(q,p)=>shade(c,(.75+.28*p.light)*(1+.14*ease((q[2]-.13)/.05))),mat:leather,lip:.013})
  soles(m,a,{color:c,welt:'a06a3c'})
  twice(s=>{for(let i=0;i<3;i++){
   const y=-.905-.017*i,z=.09+.034*i,x=s*(legx(a)+.088)
   strap(m,a,[[x-.034,y-.008,z],[x,y+.012,z+.012],[x+.034,y-.008,z]],{width:.009,lift:.014,thick:.004,color:'efe0bb',zone:zone(s),steps:3})
  }
  pin(m,a,instep(a,s,-.888),()=>twice(k=>lock(m,[[0,0,.006,.004,.004],[k*.022,.012,.008,.007,.004],[k*.036,-.006,.002,.003,.003]],'efe0bb',[0,0,1],fabric)),{lift:.018,zone:zone(s)})})
 },
 boots(m,a){
  const c='7a4a2a'
  under_(m,a,['feet'],{foot:c,hose:'5a3520'})
  boots(m,a,{color:c,top:-.54,cuff:'94603a',trim:'e0b054'})
  wrapsAt(m,a,[[-.735,.02],[-.775,-.018],[-.81,.02]],{color:'5a3520',lift:.018,width:.022})
 },
 wing(m,a){
  const c='9a6a34'
  under_(m,a,['feet'],{foot:c,hose:'6a4524'})
  boots(m,a,{color:c,top:-.6,cuff:'b98a4c',trim:'f0c868'})
  wrapsAt(m,a,[[-.86,.0]],{color:'f0c868',lift:.02,width:.018,mat:metal})
  twice(s=>feather(m,a,s,'f4ecdc',{y:-.77}))
 },
 valefeet(m,a){
  const c='7d4c2b'
  under_(m,a,['feet'],{foot:c,hose:'5a3520'})
  boots(m,a,{color:c,top:-.55,trim:'dcd0b0'})
  // A deep cuff, folded down and cut higher in front.
  const t=around(a)
  cut(m,a,{on:shaft,keep:[under(-.535),q=>q[1]+.655-.02*cos(t(q))],lift:q=>.02+.026*ease((q[1]+.67)/.11),color:(q,p)=>shade('b37b4b',.8+.26*p.light),mat:leather,lip:.028})
 },
 briarfeet(m,a){
  const c='5a8a3a',w='d1ab74'
  under_(m,a,['feet'],{foot:c,hose:shade(c,.7)})
  const t=around(a)
  cut(m,a,{on:(q,n)=>shaft(q,n)||n==='upper',keep:[q=>-.665+.03*abs(sin(1.5*t(q)))-q[1]],lift:q=>.0105+.014*ease((q[1]+.74)/.07),color:(q,p)=>shade(c,(.75+.28*p.light)*(1+.05*sin(q[1]*60))),lip:.016})
  soles(m,a,{color:c,welt:'7a5130'})
  wrapsAt(m,a,[[-.77,.045],[-.77,-.045],[-.85,.03]],{color:w,lift:.0185,width:.021})
  // The toe curls up into a bud.
  twice(s=>rigid(m,{[11+(s+1)/2*3]:1},T(s*(legx(a)+.09),-.955,.216),()=>lock(m,[[0,-.012,-.03,.05,.03],[0,.0,.03,.034,.026],[0,.03,.066,.022,.02],[0,.066,.07,.015,.015],[0,.082,.046,.012,.012],[0,.07,.032,.004,.004]],shade(c,1.08),[0,0,1],fabric)))
 },
 rosenfeet(m,a){
  const s_='a7aec0',e='e8e6e2',g='e0a743'
  under_(m,a,['feet'],{foot:s_,hose:'5b606e'})
  greaves(m,a,{color:s_,trim:e,accent:g})
 },
 silkenfeet(m,a){
  const c='8a5230'
  under_(m,a,['feet'],{bare:true,foot:'d9b27e'})
  soles(m,a,{color:'c79a62',welt:'c79a62'})
  wrapsAt(m,a,[[-.6,0],[-.66,.045],[-.66,-.045],[-.755,.045],[-.755,-.045],[-.84,0]],{color:c,lift:.0095,width:.021})
  const on=garment('feet:upper')
  for(const z of [.045,.105,.165])cut(m,a,{on,keep:[q=>.0155-abs(q[2]-z)],lift:.0105,color:c,mat:leather,lip:.009})
 },
 nightfeet(m,a){
  const c='6b4289'
  under_(m,a,['feet'],{foot:c,hose:shade(c,.6)})
  boots(m,a,{color:c,top:-.56,slim:true})
  cut(m,a,{on:shaft,keep:[under(-.55),above(-.6)],lift:.02,color:shade(c,1.3),mat:leather,lip:.02})
  wrapsAt(m,a,[[-.775,0]],{color:shade(c,.62),lift:.021,width:.036})
  twice(s=>pin(m,a,[s*(legx(a)+.09),-.775,.16],()=>crescent(m,.04,'f3ead0'),{lift:.026,zone:zone(s)}))
 },
 cinderfeet(m,a){
  const s_='3f3a47',o='e8692a'
  under_(m,a,['feet'],{foot:s_,hose:'2a2430'})
  boots(m,a,{color:s_,top:-.545})
  soles(m,a,{color:o,welt:o})
  const t=around(a)
  cut(m,a,{on:shaft,keep:[q=>.017-abs(q[1]+.565-.03*cos(t(q)))],lift:.024,color:o,mat:metal,lip:.014})
  wrapsAt(m,a,[[-.8,.0]],{color:o,lift:.021,width:.028,mat:metal})
  twice(s=>feather(m,a,s,'e9a93c',{y:-.7,size:.15}))
 }
}

// Steel from the knee to the toes.
function greaves(m,a,{color,trim,accent}){
 const t=around(a),paint=(q,p)=>shade(color,(.76+.26*p.light)*(1+.1*exp(-((t(q)/.3)**2))))
 cut(m,a,{on:(c,n)=>shaft(c,n),keep:[under(-.57)],lift:.0095,color:shade(color,.5),mat:metal,lip:.01})
 const shin=q=>min(-.505-q[1],q[1]+.84,2.2-abs(t(q)))
 bordered(m,a,{on:(c,n)=>shaft(c,n)||n==='knee',edge:shin,width:.013,trim,lift:q=>.02+.012*exp(-((t(q)/.28)**2)),color:paint,mat:metal,lip:.02,raise:.004})
 knees(m,a,{color,trim,size:1.35,lift:.03,y:-.5,point_:1.6})
 if(accent)cut(m,a,{on:shaft,keep:[q=>.015-abs(q[1]+.69-.05*abs(t(q))*.5),q=>2.1-abs(t(q))],lift:q=>.026+.012*exp(-((t(q)/.28)**2)),color:accent,mat:metal,lip:.012})
 // Overlapping plates over the foot.
 for(let k=3;k>=0;k--){
  const z=-.02+.056*k
  bordered(m,a,{on:(c,n)=>n==='upper'||n==='seam'||n==='collar',keep:[q=>q[2]-z+.02,under(-.855)],edge:q=>z+.064-q[2],width:.009,trim:shade(trim,.95),lift:q=>.011+.008*ease((q[2]-z)/.07)+.003*(3-k),color:paint,mat:metal,lip:.012,raise:.003})
 }
 soles(m,a,{color,welt:shade(color,.6)})
}

// --- gloves ------------------------------------------------------------------
// The outside of the wrist, where buckles and stones sit.
const wristAt=(a,s,y,out=.09)=>{
 const x=(a.fine?.238:.256)*s*a.width,c=cos(s*.666),d=sin(s*.666),px=x+s*out-x,py=y-.419
 return [x+px*c-py*d,.419+px*d+py*c,.0]
}
function gauntlet(m,a,{color,trim,mat=leather,from=-.19,to=.0,flare=.04,edge=.017,lift=.012,roll_}){
 const v=along(a)
 bordered(m,a,{on:lower,keep:[q=>v(q)[1]-from],edge:q=>to-v(q)[1]-.02*max(0,sin(atan2(v(q)[0],v(q)[2])*sign(q[0]))),width:edge,trim,lift:q=>lift+flare*ease((v(q)[1]-from-.03)/(to-from-.02))**1.4,color:(q,p)=>shade(color,.78+.26*p.light),mat,lip:.034})
 if(roll_)cut(m,a,{on:lower,keep:[q=>.019-abs(v(q)[1]-to)],lift:q=>lift+flare+.004+.006*cos((v(q)[1]-to)*80),color:roll_,lip:.028})
}
const cuffBand=(m,a,{y,h=.022,lift,color,mat=leather,zig=0})=>{
 const v=along(a)
 cut(m,a,{on:lower,keep:[q=>h/2-abs(v(q)[1]-y-zig*(abs(((atan2(v(q)[0],v(q)[2])*3/PI)%1+1)%1-.5)-.25))],lift,color,mat,lip:.012})
}
// Small plates over the knuckles and the back of the hand.
function knuckles(m,a,{color,trim}){
 twice(s=>{
  const p=wristAt(a,s,-.235,.05)
  pin(m,a,p,()=>{
   const at=(u,v)=>{const x=u*2-1;return [x*.05*(.9+.15*v),.036-v*.074,.014-.026*x*x+.006*sin(PI*v)]}
   surface(m,9,4,at,(u,v)=>shade(color,1.08-.12*v),metal,{flip:-1})
   band(m,Array.from({length:9},(_,j)=>at(j/8,1)),.0052,trim)
   for(let i=0;i<4;i++)stud(m,-.036+.024*i,-.046,.012,.0125,trim)
  },{lift:.008,zone:sleeve(s)})
 })
}
const hands={
 base(m,a){under_(m,a,['hands'])},
 grips(m,a){
  const c='84502c'
  under_(m,a,['hands'],{glove:[c,shade(c,.92)]})
  gauntlet(m,a,{color:c,trim:shade(c,.68),to:-.03,flare:.026})
  cuffBand(m,a,{y:-.125,h:.026,lift:.02,color:'55301b'})
  twice(s=>pin(m,a,wristAt(a,s,-.125),()=>clasp(m,0,0,0,.05,.046,'e0b054',dark),{lift:.024,zone:sleeve(s)}))
 },
 fists(m,a){
  const c='98a0a8',e='e4e2da'
  under_(m,a,['hands'],{glove:[shade(c,.8),shade(c,.95),metal]})
  gauntlet(m,a,{color:shade(c,.9),trim:e,mat:metal,to:-.06,flare:.02,from:-.2})
  gauntlet(m,a,{color:c,trim:e,mat:metal,from:-.13,to:.045,flare:.024,lift:.022})
  knuckles(m,a,{color:c,trim:e})
 },
 valehands(m,a){
  const c='75432a'
  under_(m,a,['hands'],{glove:[c,null]})
  gauntlet(m,a,{color:c,trim:shade(c,.65),to:-.075,flare:.012,edge:.022})
  // The fingers come out of short leather tubes.
  cuffBand(m,a,{y:-.13,h:.034,lift:.018,color:'55301b'})
  twice(s=>pin(m,a,wristAt(a,s,-.215,.06),()=>clasp(m,0,0,0,.062,.054,'dcd0b0',dark),{lift:.014,zone:sleeve(s)}))
 },
 briarhands(m,a){
  const c='7fa63c',d='4c7a30'
  under_(m,a,['hands'])
  const v=along(a)
  gauntlet(m,a,{color:d,trim:'7a5130',from:-.175,to:.045,flare:.012,mat:fabric})
  twice(s=>{for(const [k,y] of [-.055,-.0,.05].entries())for(const t of [-1.15,-.4,.4,1.15]){
   const i=(s+1)/2,x=(a.fine?.238:.256)*s*a.width,o=s*cos(t)*.1,z=sin(t)*.1,c1=cos(s*.666),d1=sin(s*.666)
   pin(m,a,[x+o*c1-(y-.419)*d1,.419+o*d1+(y-.419)*c1,z],()=>m.at(Z(s*.6),()=>leafAt(m,.095,.066,shade(k===2?c:mixHex(c,d,.4),.92+.12*cos(t*3+k)))),{lift:.028+.004*k,zone:sleeve(s)})
  }})
 },
 rosenhands(m,a){
  const s_='aeb4c4',e='e8e6e2',c='962231'
  under_(m,a,['hands'],{glove:[shade(s_,.8),shade(s_,.95),metal]})
  gauntlet(m,a,{color:s_,trim:e,mat:metal,from:-.2,to:.02,flare:.02,lift:.014,roll_:c})
  cuffBand(m,a,{y:-.1,h:.014,lift:.026,color:'e0a743',mat:metal})
  knuckles(m,a,{color:s_,trim:e})
 },
 silkenhands(m,a){
  const g='e3a83c'
  under_(m,a,['hands'])
  gauntlet(m,a,{color:g,trim:'f6d27c',mat:metal,from:-.165,to:.0,flare:.008,lift:.014,edge:.014})
  cuffBand(m,a,{y:-.155,h:.02,lift:.019,color:'f6d27c',mat:metal})
  cuffBand(m,a,{y:-.12,h:.007,lift:.018,color:'a96f1c',mat:metal,zig:.03})
  cuffBand(m,a,{y:-.045,h:.007,lift:.021,color:'a96f1c',mat:metal,zig:.03})
  twice(s=>pin(m,a,wristAt(a,s,-.08),()=>{m.loop(0,0,0,.024,.006,'f6d27c',metal,14,1.3);stoneCut(m,0,0,.004,.02,'1c86b8',1.4)},{lift:.02,zone:sleeve(s)}))
 },
 nighthands(m,a){
  const c='6e3f92',l='e6d8f5'
  under_(m,a,['hands'],{glove:[c,shade(c,1.05),fabric]})
  gauntlet(m,a,{color:c,trim:shade(c,.7),mat:fabric,from:-.2,to:.07,flare:.014})
  twice(s=>pin(m,a,wristAt(a,s,-.1),()=>{
   band(m,[[-.02,-.03,0],[-.02,.012,.002],[.0,.03,.002],[.022,.014,0],[.004,-.0,.004],[.02,-.022,0],[.0,-.036,.002]],.0055,l)
   stud(m,-.002,.012,.004,.006,l)
  },{lift:.02,zone:sleeve(s)}))
 },
 cinderhands(m,a){
  const s_='47414f',o='e8692a'
  under_(m,a,['hands'],{glove:[s_,shade(s_,.9)]})
  gauntlet(m,a,{color:s_,trim:shade(s_,1.4),mat:metal,from:-.2,to:.05,flare:.022,lift:.015})
  cuffBand(m,a,{y:-.115,h:.018,lift:.027,color:o,mat:metal,zig:.05})
  cuffBand(m,a,{y:-.03,h:.018,lift:.034,color:o,mat:metal,zig:.05})
  knuckles(m,a,{color:s_,trim:o})
  // Horn claws over the finger tips, bent with the last joints.
  twice(s=>{
   const i=(s+1)/2,x=(a.fine?.238:.256)*s*a.width
   for(let f=0;f<4;f++)rigid(m,{[26+i]:1},chain(T(x,.419,0),Z(s*.666),T(s*.03,-.419-.275-[.077,.084,.076,.062][f]+.012,.059-f*.037)),()=>lock(m,[[0,.024,0,.015,.014],[0,-.004,0,.0135,.013],[-s*.008,-.034,0,.008,.008],[-s*.024,-.058,0,.001,.001]],'eadfc4',[0,0,1],stone))
  })
 }
}

// The watch wears the colours of its town over mail and plate.
export function guard(m,a){
 const [cloth,deep,trim,light,,accent]=a.palette,e='dfe2e0',s_=mixHex(a.palette[4],steel,.55),kind=a.id%3
 under_(m,a,['chest','shirt','hands','pants','feet'],{top:deep,low:.6,hose:shade(deep,.8),foot:s_,glove:[shade(s_,.8),shade(s_,.95),metal]})
 cape(m,a,{color:accent,trim,lining:shade(accent,.6),length:kind===1?.86:1.16,wide:.32,seed:a.id,over:.05,back:.03})
 hosen(m,a,{color:deep,end:-.81,loose:.012})
 if(kind===1)boots(m,a,{color:'5a3521',top:-.54,cuff:'7e5435',trim})
 else greaves(m,a,{color:s_,trim:e,accent:trim})
 shirtArms(m,a,mixHex(deep,'6d727c',.45),{end:-.15,puff:.012})
 lames(m,a,{n:2,color:s_,trim:e})
 gauntlet(m,a,{color:s_,trim:e,mat:metal,from:-.2,to:.03,flare:.036,lift:.018});knuckles(m,a,{color:s_,trim:e})
 if(kind===2){
  // A long surcoat over chain.
  skirted(m,a,'6c727c',{length:.42,lift:.014,fold:.01,flare:.08})
  yoke(m,a,{color:cloth,neck:scoop(.468,.12),trim,edge:.018,lift:.022})
  falls(m,a,{top:.075,length:.5,lift:.028,flare:.1,fold:.026,open:[.14,TAU-.14],color:cloth,trim,hem:.03,seed:a.id})
  pin(m,a,[0,.33,.2],()=>crest(m,{...a,c:0},0,0,0,.075),{lift:.03})
 }else{
  tabard(m,a,{color:cloth,trim,length:.5,arc:.4,lift:.034})
  skirted(m,a,'5b6670',{length:.2,lift:.018,fold:.006,flare:.1})
  tassets(m,a,{t:1.12,arc:.6,n:2,length:.25,color:s_,trim:e,lift:.038})
  cuirass(m,a,{color:s_,trim:kind?trim:e})
  fauld(m,a,{color:s_,trim:e,n:1,top:.1,step:.055,lift:.034})
  pin(m,a,[0,.35,.22],()=>crest(m,{...a,c:0},0,0,0,.06),{lift:.046})
 }
 gorget(m,a,{color:shade(s_,.9),trim:kind?trim:e})
 belt(m,a,{color:'5c3621',trim,h:.045,lift:.049,y:.058})
 pauldron(m,a,{color:s_,trim:kind?trim:e,size:.132,high:.088,draw:(at,s)=>{
  band(m,Array.from({length:21},(_,j)=>at(j/20,.62,.004)),.0065,kind?trim:e)
  const p=at(s>0?.25:.75,.42,.004);m.at(chain(T(...p),Z(-s*.55),Y(s*PI/2)),()=>crest(m,{...a,c:0,palette:[cloth,deep,trim,light]},0,0,0,.034))
 }})
}
const slots={
 pants:(m,a)=>(pants[a.gear.pants]||pants.base)(m,a,a.palette),
 feet:(m,a)=>(feet[a.gear.feet]||feet.base)(m,a,a.palette),
 hands:(m,a)=>(hands[a.gear.hands]||hands.base)(m,a,a.palette),
 shirt:(m,a)=>(shirts[a.gear.shirt]||shirts.base).arms(m,a,a.palette),
 chest:(m,a)=>a.gear.chest?chests[a.gear.chest](m,a,a.palette):(shirts[a.gear.shirt]||shirts.base).body(m,a,a.palette)
}
export const wears=slot=>Object.hasOwn(slots,slot)
export const attire=(m,a,slot)=>slots[slot](m,a)
