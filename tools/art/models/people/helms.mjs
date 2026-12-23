// What an adventurer wears on the head, after the painted item icons. Every
// shell grows from the crown of the skull to an edge drawn around the face,
// so a helmet stays one piece of steel and a hood one piece of cloth.
import {PI,TAU,T,X,Y,Z,S,chain,add,times,norm,sub} from '../../render/math.mjs'
import {mix,smooth} from '../../../../shared/world.mjs'
import {surface,spline,fabric,metal,leather,ink,shade,hue,lock,band,stud,cream,gold,ring,patch,stoneCut} from './sculpt.mjs'
import {skull,toward} from './hair.mjs'
import {plume} from './insignia.mjs'

const {cos,sin,abs,max,min,pow,exp}=Math
const bell=(x,w)=>exp(-((x/w)**2))
const pick=(n,f)=>Array.from({length:n},(_,i)=>f(n===1?.5:i/(n-1),i))

// `edge` gives the height of the rim for each direction, 0 at the nose. Above
// `y` the shell is a dome, below it a wall that follows `wall(height)`.
function dome({w,d,h,y:level,z:back=0,edge,wall=()=>1,push=()=>0,from=-PI,to=PI}){
 return (u,v)=>{
  const yaw=mix(from,to,u),rim=edge(yaw),quarter=h*1.3
  let angle=PI/2,drop=0
  if(rim>=level)angle=v*Math.acos(min(1,(rim-level)/h))
  else{
   const s=v*(quarter+level-rim)
   if(s<quarter)angle=s/quarter*PI/2;else drop=s-quarter
  }
  const y=level+h*cos(angle)-drop,r=sin(angle)*(drop?wall(y):1),out=push(yaw,y,sin(angle))
  return [sin(yaw)*(w*r+out),y,cos(yaw)*(d*r+out)+back*sin(angle)]
 }
}
const rimOf=(at,n=48,v=1,a=0,b=1)=>pick(n+1,u=>at(mix(a,b,u),v))
function shell(m,at,color,mat,{cols=48,rows=14,lining,closed=true}={}){
 surface(m,cols,rows,at,color,mat,{closed})
 if(lining)surface(m,cols,rows,(u,v)=>{const p=at(u,v);return [p[0]*.965,p[1]-.007,p[2]*.965]},lining,mat,{closed,flip:-1})
}

// A bycocket: soft crown, brim turned up behind and drawn to a point ahead.
function bycocket(m,a){
 const c='a8432c',dark='7c2c20'
 const fold=.03
 m.at(chain(T(0,.006,-.004),Z(-.09)),()=>{
  const rows=[[.322,.188,.208],[.345,.2,.222,0,-.004],[.385,.214,.236,.008,-.012],[.43,.2,.222,.018,-.024],[.468,.15,.17,.026,-.034],[.49,.08,.095,.03,-.04],[.495,.002,.002,.03,-.042]]
  m.loft(spline(rows.map(r=>[r[0],r[1],r[2],r[3]||0,r[4]||0]),2),36,c,fabric,{cap:false,shade:(q,j,i)=>shade(q,.9+.014*j+.06*cos(i/36*TAU*3+1)),
   warp:([x,y,z],t,j)=>[x,y-fold*bell(x-.03,.05)*smooth(5,11,j)+.004*cos(6*t+j)*smooth(2,6,j),z]})
  // The brim hugs the crown at the back and reaches out over the brow.
  const at=(u,v)=>{
   const t=u*TAU,front=pow(max(0,cos(t)),1.7),side=abs(sin(t)),r=mix(.012,.036+.012*side+.1*front,v)
   const up=(.012+.075*(1-front)*(.75+.25*side))*pow(v,1.15)-.03*front*v
   return [sin(t)*(.19+r),.326+up,cos(t)*(.21+r)-.003]
  }
  surface(m,56,7,at,(u,v)=>shade(c,.82+.34*v),fabric,{closed:true,flip:-1})
  surface(m,56,7,(u,v)=>{const p=at(u,v),t=u*TAU;return [p[0]+sin(t)*.007,p[1]-.007,p[2]+cos(t)*.007]},(u,v)=>shade(c,1.02-.16*v),fabric,{closed:true})
  band(m,rimOf(at,56).map(([x,y,z],i)=>[x+sin(i/56*TAU)*.0035,y-.002,z+cos(i/56*TAU)*.0035]),.0085,shade(c,1.12),fabric,6)
  // One long goose feather, curved back over the crown.
  quill(m,[[.196,.35,.075],[.225,.45,.035],[.235,.56,-.04],[.205,.655,-.145]],.05,'f6ecd6','d8c8a6')
  stud(m,.206,.356,.09,.02,gold)
 })
}
// Vanes on both sides of a shaft that follows any curve.
function quill(m,path,w,color,spine,out=[1,.1,.35]){
 const p=spline(path,5),n=p.length-1,front=norm(out)
 for(const s of [-1,1])surface(m,3,n,(u,v,i,j)=>{
  const at=p[j],along=norm(sub(p[min(n,j+1)],p[max(0,j-1)]))
  const x=norm([along[1]*front[2]-along[2]*front[1],along[2]*front[0]-along[0]*front[2],along[0]*front[1]-along[1]*front[0]])
  const k=j/n,wide=w*pow(sin(PI*pow(min(1,.06+k*.96),.75)),.7)*(1-.16*(j%3===0)*(k>.2)*u)
  return add(at,add(times(x,s*wide*u),add(times(along,-u*wide*.55),times(front,.01*(1-u*u)))))
 },(u,v)=>shade(color,(s>0?1.02:.88)-.12*u*(1-v)+.05*cos(v*40)*u),fabric,{flip:s})
 band(m,p.map(([x,y,z],j)=>[x+front[0]*.011,y+front[1]*.011,z+front[2]*.011,1-.75*j/n]),.0052,spine,fabric,5)
}

// A hood falls from a soft peak, frames the face and closes at the throat.
function cowl(m,a,{color,hem,peak=.03,tip}){
 const rise=tip?.012:peak
 const at=(u,v)=>{
  // Around the opening first, then back over the head.
  const q=u*TAU,up=cos(q),x=sin(q)
  const open=mix(.99,.86,smooth(-.2,1,up))+.1*bell(up,.5)
  const angle=mix(open-.1,PI,pow(v,.9)),s=sin(angle),c=cos(angle)
  const wide=.236+.012*bell(up+.25,.5),high=up>0?.268+rise*pow(up,5)*(.45+.55*smooth(-.2,.6,-c)):.285
  const crease=.006*cos(q*7+angle*3)*smooth(.1,.6,v)*(1-smooth(.75,1,v))
  const y=.235+up*s*(high+crease),z=(c>0?.315*c:.262*c)-.012-.02*max(0,-up)*s
  // Below the jaw the cloth gathers against the neck.
  const neck=smooth(.1,-.02,y)
  return [x*s*(wide+crease)*(1-.24*neck),y,z*(1-.12*neck)+.028*neck*(c>0?1:0)]
 }
 const tone=(u,v)=>{const q=u*TAU;return shade(color,.93-.13*bell(v-.12,.07)+.1*cos(q*7+v*6)*smooth(.05,.5,v)+.12*pow(max(0,cos(q)),3))}
 surface(m,52,20,at,tone,fabric,{closed:true})
 surface(m,52,12,(u,v)=>{const p=at(u,v*.8);return [p[0]*.962,.235+(p[1]-.235)*.962,p[2]-.006]},shade(color,.34),fabric,{closed:true,flip:-1})
 band(m,rimOf(at,52,0),.0115,hem,fabric,8)
 band(m,rimOf(at,52,.085),.004,shade(hem,1.12),fabric,5)
 if(tip){
  // The liripipe: the crown runs out into a long curling tail.
  const path=[[0,.40,-.03,.15,.1],[.004,.44,-.15,.128,.1],[.014,.455,-.265,.092,.08],[.034,.425,-.365,.062,.056],[.062,.345,-.43,.043,.04],[.09,.25,-.445,.031,.029],[.108,.17,-.418,.022,.021],[.108,.118,-.37,.013,.013],[.1,.103,-.336,.003,.003]]
  lock(m,path,shade(color,1.04),[0,1,.2],fabric)
 }
 // Seam from the brow to the nape.
 band(m,pick(15,k=>{const p=at(0,.03+.6*k);return [p[0],p[1]+.002,p[2]]}),.0036,shade(color,.7),fabric,5)
}
function throat(m,color){
 for(const s of [-1,1]){
  lock(m,[[s*.012,-.036,.168,.018,.012],[s*.075,-.03,.178,.034,.014],[s*.13,-.05,.158,.03,.01],[s*.165,-.085,.12,.006,.004]],shade(color,1.02+.05*s),[s*.2,.5,1],fabric)
  lock(m,[[s*.008,-.04,.176,.014,.01],[s*.03,-.086,.192,.026,.009],[s*.052,-.145,.192,.02,.006],[s*.058,-.165,.186,.004,.003]],shade(color,.92+.05*s),[0,.3,1],fabric)
 }
 stud(m,0,-.036,.186,.021,shade(color,.72))
}

const steelTone=(c,yaw,y)=>shade(c,.86+.13*smooth(.1,.5,y)+.13*bell(yaw,.18)-.09*bell(abs(yaw)-.55,.2))
function bowl({edge,flare=0,w=.213,d=.234,h=.21,ridge=.012,pinch=.06}){
 return dome({w,d,h,y:.31,edge,wall:y=>1-pinch*smooth(.26,.06,y)+flare*smooth(.12,.02,y),
  push:(yaw,y,s)=>ridge*(bell(yaw,.1)+bell(abs(yaw)-PI,.1))*smooth(.0,.35,s)*smooth(.2,.3,y)})
}
// A closed sallet. The eyes stay in a long slit under a pointed brow.
function sallet(m,a){
 const c='9ba2ab',rim='dcdcd6',dark='191a22'
 const edge=yaw=>{const q=abs(yaw);return mix(mix(.288-.012*bell(q,.2),.045,smooth(1.02,1.3,q)),.0,smooth(1.7,2.7,q))}
 const at=bowl({edge,flare:.16})
 shell(m,at,(u,v,p)=>steelTone(c,(u-.5)*TAU,p[1]),metal,{lining:shade(c,.3),rows:18})
 band(m,rimOf(at,60),.0085,rim,metal,6)
 // Comb over the crown.
 band(m,[...pick(9,k=>{const p=at(.5,.94-k*.94);return [p[0],p[1]+.003,p[2]+.002]}),...pick(8,k=>{const p=at(0,.06+k*.62);return [p[0],p[1]+.003,p[2]-.002]})],.0095,rim,metal,6)
 // Brow plate over the slit.
 const brow=(u,v)=>{const q=mix(-1.3,1.3,u),r=.012+.012*sin(PI*v)+.016*bell(q,.24);return [sin(q)*(.215+r),mix(.352,.282-.02*bell(q,.3),v)+.022*bell(q,.3)*(1-v),cos(q)*(.236+r)]}
 surface(m,30,5,brow,(u,v)=>shade(c,.98+.16*bell(u-.5,.07)),metal)
 band(m,rimOf(brow,30),.0065,rim,metal,6)
 // The visor comes to a prow with breathing slots on both cheeks.
 const beak=(q,y)=>{
  const k=max(0,1-abs(q)/1.28),lift=.012+(.066*pow(k,1.25))*(.45+.55*sin(PI*smooth(-.06,.3,y))),narrow=1-.13*smooth(.09,-.02,y)
  return [sin(q)*(.213*narrow+lift),y,cos(q)*(.234*narrow+lift)]
 }
 const visor=(u,v)=>{const q=mix(-1.3,1.3,u),k=abs(q)/1.3;return beak(q,mix(.214+.012*bell(q,.25)+.03*smooth(.7,1,k),-.012+.075*smooth(.55,1,k),v))}
 surface(m,40,12,visor,(u,v)=>shade(c,.96+.17*bell(u-.5,.05)-.12*bell(abs(u-.5)-.12,.08)),metal)
 band(m,rimOf(visor,40,0),.0085,rim,metal,6);band(m,rimOf(visor,40,1),.0085,rim,metal,6)
 for(const s of [-1,1]){
  for(let j=0;j<4;j++){
   const q=s*(.2+.19*j),top=.166-.004*j,low=.062+.012*j
   surface(m,2,5,(u,v)=>{const p=beak(q+(u-.5)*.075*s,mix(top,low,v));return [p[0]*1.012,p[1],p[2]*1.012]},dark,ink,{flip:s})
   for(const e of [-1,1])band(m,pick(5,k=>{const p=beak(q+e*.046,mix(top+.004,low-.004,k));return [p[0]*1.01,p[1],p[2]*1.01]}),.003,shade(c,1.12),metal,5)
  }
  // Pivot.
  m.at(chain(T(s*.226,.244,.03),Y(s*PI/2)),()=>{
   ring(m,[[0,.036,.036],[.012,.036,.036],[.02,.026,.026],[.024,.003,.003]],rim,metal,{sides:16,warp:([x,y,z])=>[x,-z,y]})
  })
 }
 // Horsehair, tied tall and thrown back.
 const red='c23527'
 m.tube([[0,.515,-.03,.028],[0,.552,-.036,.024],[0,.566,-.038,.03]],gold,metal,10)
 for(let i=0;i<9;i++){
  const k=(i-4)/4,l=1-.1*abs(k)
  lock(m,[[k*.012,.55,-.036,.014,.02],[k*.036,.64+.02*l,-.03,.026,.05],[k*.05,.695*l+.01*abs(k),-.125,.03,.058],[k*.056,.655,-.262,.03,.056],[k*.05,.52,-.362,.028,.048],[k*.042,.36-.02*sin(i*2),-.398,.022,.034],[k*.03,.215+.03*sin(i*3.1),-.37,.002,.003]],shade(red,.84+.09*(i%3)+.05*sin(i*2.3)),[1,0,0],fabric)
 }
}

// The open war helm of the Vigil: nasal, cheek plates and a pair of wings.
function winged(m,a){
 const c='8f9cad',rim='efe3c4'
 const edge=yaw=>{const q=abs(yaw);return mix(mix(mix(.19,.297,smooth(.1,.17,q)),.02,smooth(.84,.98,q)),-.004,smooth(1.7,2.7,q))}
 const at=bowl({edge,flare:.13,ridge:.02,h:.226})
 shell(m,at,(u,v,p)=>steelTone(c,(u-.5)*TAU,p[1]),metal,{cols:72,rows:18,lining:shade(c,.3)})
 // Cheek plates close in towards the chin.
 for(const s of [-1,1]){
  const cheek=(u,v)=>{
   const y=mix(.262,-.012,v),inner=mix(.8,.33,smooth(.215,.05,y)),q=s*mix(inner,1.24,u),k=1-.14*smooth(.12,-.02,y),r=.01+.018*bell(u-.2,.4)
   return [sin(q)*(.213*k+r),y-.018*(1-u)*v,cos(q)*(.234*k+r)]
  }
  surface(m,12,12,cheek,(u,v)=>shade(c,1.04-.16*u+.05*v),metal,{flip:s})
  band(m,pick(13,k=>cheek(0,k)),.0088,rim,metal,6);band(m,pick(8,k=>cheek(k,1)),.0078,rim,metal,6)
 }
 // Trim over the eyes and down the nasal.
 band(m,rimOf(at,72,1,.5-.15,.5+.15).map(([x,y,z])=>[x*1.01,y,z+.004]),.0088,rim,metal,6)
 band(m,rimOf(at,48,1,.72,1).map(p=>p),.0078,rim,metal,6);band(m,rimOf(at,48,1,0,.28),.0078,rim,metal,6)
 band(m,[...pick(12,k=>{const p=at(.5,1-k*.95);return [p[0],p[1]+.002,p[2]+.004]}),...pick(8,k=>{const p=at(0,.06+k*.7);return [p[0],p[1]+.002,p[2]-.004]})].map(([x,y,z],i)=>[x,y,z,i<12?.75+.06*i:1.2]),.013,rim,metal,7)
 for(const s of [-1,1]){
  // Long feathers rise from a boss above the ear.
  for(const [row,n,len,w,tone,off] of [[0,6,.44,.042,.93,0],[1,5,.3,.036,1.02,.014],[2,4,.18,.032,1.1,.026]])for(let j=0;j<n;j++){
   const k=j/(n-1),l=len*(1-.52*k),lean=mix(.3,1.42,k),x0=s*(.224+off*.6),y0=.33-.055*k-.012*row,z0=.03-.075*k
   const tip=[x0+s*(.2+.5*k)*l*1.1,y0+cos(lean)*l,z0-sin(lean)*l*.6-.03]
   lock(m,[[x0,y0,z0,.018,.01],[mix(x0,tip[0],.3)+s*.022,mix(y0,tip[1],.34)+.012,mix(z0,tip[2],.26),w,.011],[mix(x0,tip[0],.72)+s*.012,mix(y0,tip[1],.76)+.012,mix(z0,tip[2],.66),w*.86,.008],[...tip,.004,.003]],shade('f1ead8',tone*(1-.07*(j%2))),[s*.75,-.1,.72],fabric)
  }
  m.at(chain(T(s*.236,.296,.018),Y(s*PI/2)),()=>{
   ring(m,[[0,.045,.045],[.016,.045,.045],[.026,.032,.032],[.032,.003,.003]],gold,metal,{sides:18,warp:([x,y,z])=>[x,-z,y]})
   stoneCut(m,0,0,.036,.017,'4ca0dc',1.1)
  })
 }
}

// Long lengths of linen wound over a cap, crossing above the brow.
export function turban(m,a){
 const c='efe4cd'
 const cap=dome({w:.205,d:.222,h:.225,y:.315,edge:()=>.305})
 surface(m,40,10,cap,(u,v)=>shade(c,.86+.05*cos(u*TAU*5)),fabric,{closed:true})
 const wind=(y,tilt,r,high,thick,tone,sag=0)=>{
  // An oval fold of cloth with soft creases along its length.
  const n=64,k=13,centre=u=>{const t=u*TAU;return [sin(t)*(.208+r),y+tilt*sin(t)-sag*max(0,-cos(t))+.012*max(0,cos(t))**3,cos(t)*(.226+r)-.006]}
  surface(m,n,k,(u,v)=>{
   const [x,h,z]=centre(u),t=u*TAU,q=v*TAU,f=1+.1*cos(3*q+t*2)+.05*cos(5*q-t*3)
   const o=cos(q)*thick*f,p=sin(q)*high*f
   return [x+sin(t)*o,h+p-o*.25,z+cos(t)*o]
  },(u,v)=>shade(c,tone+.09*cos(v*TAU*3+u*TAU*2)-.12*bell(v-.75,.16)),fabric,{closed:true,flip:-1})
 }
 wind(.352,.052,.006,.046,.034,.92,.01);wind(.372,-.064,.026,.05,.038,1)
 wind(.412,.062,.03,.05,.04,.95);wind(.44,-.056,.012,.048,.04,1.02);wind(.482,.042,-.03,.044,.042,.97);wind(.51,-.024,-.09,.038,.046,1.02)
 // Its loose end falls behind the shoulder.
 lock(m,[[-.13,.36,-.17,.04,.02],[-.15,.26,-.225,.05,.012],[-.158,.1,-.235,.056,.01],[-.15,-.06,-.225,.062,.009],[-.142,-.17,-.232,.058,.007],[-.14,-.182,-.232,.054,.005]],shade(c,.97),[-.45,0,-1],fabric)
 m.at(chain(T(0,.418,.303),X(-.12)),()=>{
  const oval=(r,z)=>pick(25,k=>[sin(k*TAU)*r*.78,cos(k*TAU)*r,z])
  patch(m,oval(.056,0).slice(0,-1).reverse(),gold,metal,.02);band(m,oval(.055,.012),.0085,shade(gold,1.12),metal,6)
  surface(m,20,6,(u,v)=>{const t=u*TAU,r=.043*sin(v*PI/2);return [sin(t)*r*.78,cos(t)*r,.012+.018*cos(v*PI/2)]},(u,v)=>shade('1fa39a',.75+.55*max(0,cos(u*TAU+.7))*v),metal,{closed:true})
 })
}

// A waning moon with a rounded face.
export function moon(m,r,color){
 surface(m,22,6,(u,v)=>{
  const t=mix(-2.3,2.3,u),q=v*2-1,k=mix(.72,1,.5+.5*q),shift=mix(.33,.0,.5+.5*q)
  return [r*(shift-k*cos(t)),r*sin(t)*mix(.9,1,.5+.5*q),r*.2*(1-q*q)*sin(PI*min(1,.02+u*.98))]
 },(u,v)=>shade(color,.86+.2*v),metal,{flip:-1})
}

// A felt cone that has been slept on, sat on and never quite forgiven.
function witch(m,a){
 const c='74408f',deep='33203f'
 const at=(u,v)=>{
  const t=u*TAU,r=mix(0,.245,v)
  return [sin(t)*(.194+r),.334-.05*v*v+.05*v*v*cos(2*t+.5)*-1+.016*v*v*cos(5*t+1)+.03*sin(PI*v)*.4,cos(t)*(.213+r*.94)-.006]
 }
 surface(m,60,9,at,(u,v)=>shade(c,.96+.08*cos(5*u*TAU+1)*v+.1*smooth(.7,1,v)),fabric,{closed:true,flip:-1})
 surface(m,60,9,(u,v)=>{const p=at(u,v);return [p[0],p[1]-.01,p[2]]},(u,v)=>shade(c,.5+.12*v),fabric,{closed:true})
 band(m,rimOf(at,60).map(([x,y,z])=>[x,y-.005,z]),.0095,shade(c,1.16),fabric,7)
 // The crown bends in two places before it curls over.
 const rows=spline([[.318,.196,.215,0,-.006],[.39,.192,.208,.002,-.01],[.47,.16,.172,.012,-.02],[.555,.124,.134,.02,-.042],[.64,.098,.104,.012,-.078],[.715,.078,.082,.02,-.13],[.775,.058,.06,.05,-.185]],3)
 m.loft(rows,34,c,fabric,{cap:false,shade:(q,j,i)=>shade(q,.92+.006*j+.07*cos(i/34*TAU*4+j*.5)*smooth(3,9,j)),warp:([x,y,z],t,j)=>[x*(1+.03*cos(3*t+j*.8)*smooth(4,8,j)),y+.011*sin(t*2+j*1.1)*smooth(4,9,j)-.012*cos(t)*smooth(6,12,j),z]})
 lock(m,[[.044,.755,-.172,.062,.06],[.066,.8,-.215,.05,.05],[.1,.815,-.268,.038,.038],[.135,.785,-.31,.028,.028],[.152,.725,-.322,.02,.02],[.148,.678,-.306,.012,.012],[.138,.664,-.288,.003,.003]],shade(c,1.04),[0,1,-.3],fabric)
 ring(m,spline([[.332,.2,.219,0,-.006],[.342,.205,.224,0,-.006],[.392,.2,.216,.002,-.01],[.4,.193,.209,.002,-.01]],2),deep,fabric,{sides:40})
 m.at(chain(T(.03,.402,.216),X(-.17),Z(.35),S(1.05)),()=>{
  moon(m,.066,'f1e7cf')
 })
}

// Black antlers on a forged band. The hair stays free beneath it.
function furnace(m,a){
 const c='4b4552',hot='f08a26',on=skull(a)
 const line=(yaw,k,lift)=>on(toward(yaw,k),0,lift).p
 const drop=yaw=>.735+.1*smooth(.4,1.6,abs(yaw))-.03*smooth(2,PI,abs(yaw))
 const at=(u,v)=>{const yaw=mix(-PI,PI,u),k=drop(yaw),up=.1+.1*bell(yaw,.34)+.03*bell(abs(yaw)-.62,.12)+.03*bell(abs(yaw)-1.2,.12);return line(yaw,k+.035-up*v,.034+.012*sin(PI*v))}
 surface(m,72,6,at,(u,v)=>shade(c,.82+.4*sin(PI*v)),metal,{closed:true,flip:-1})
 for(const v of [0,1])band(m,rimOf(at,72,v),.007,shade(c,1.35),metal,6)
 for(const s of [-1,1]){
  const p=line(s*1.02,.7,.032),q=(x,y,z,r)=>[p[0]+s*x,p[1]+y,p[2]+z,r]
  const limb=(path,tone=1)=>m.tube(spline(path,4),shade(c,tone),metal,10)
  limb([q(-.03,-.02,.02,.034),q(.04,.03,.0,.036),q(.115,.08,-.035,.032),q(.17,.165,-.075,.028),q(.185,.275,-.105,.024),q(.155,.375,-.12,.017),q(.105,.45,-.12,.002)])
  limb([q(.165,.15,-.07,.024),q(.235,.185,-.05,.019),q(.285,.255,-.045,.013),q(.29,.325,-.06,.002)],1.12)
  limb([q(.1,.07,-.03,.024),q(.105,.14,.01,.018),q(.08,.215,.025,.012),q(.05,.265,.02,.002)],1.12)
  limb([q(.182,.27,-.1,.018),q(.24,.33,-.115,.013),q(.262,.395,-.13,.002)],1.06)
  for(let j=0;j<3;j++){const e=line(s*(.34+.2*j),.62-.01*j,.034);m.tube([[...e,.013],[e[0]+s*.012,e[1]+.045-.008*j,e[2]+.002,.008],[e[0]+s*.02,e[1]+.085-.014*j,e[2]-.006,.001]],shade(c,1.15),metal,7)}
 }
 const f=line(0,.69,.05)
 m.at(chain(T(f[0],f[1]+.012,f[2]),X(-.32)),()=>{
  patch(m,[[0,-.075,0],[.047,.006,.004],[0,.1,0],[-.047,.006,.004]],shade(hot,.8),metal,.016)
  stoneCut(m,0,.008,.012,.036,'ffb43c',1.95)
 })
}

const worn={
 hood:(m,a)=>{cowl(m,a,{color:'7a4a30',hem:'94603f',peak:.034});throat(m,'7a4a30')},
 briarhead:(m,a)=>cowl(m,a,{color:'44803a',hem:'6aa04a',tip:true}),
 valehead:bycocket,rosenhead:sallet,silkenhead:turban,nighthead:witch,cinderhead:furnace,visor:winged
}
export const helmet=(m,a)=>{const draw=worn[a.gear.head];draw?.(m,a);return !!draw}
