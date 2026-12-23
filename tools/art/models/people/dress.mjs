// What the people of the towns wear. Each trade has a cut of its own and
// every resident a colour, a trim and a few belongings.
import {T,X,Y,Z,S,chain,PI,TAU,add,times,norm,rgb} from '../../render/math.mjs'
import {encode} from '../../render/cage.mjs'
import {cut,bordered,arm,strap,pin,falls,roll,cape,hang,onto,hung,garment,trunk,ease,lerp} from './atelier.mjs'
import {hue,shade,band,stud,ring,patch,stoneCut,lock,skin,fabric,metal,leather,stone,cream,gold,surface} from './sculpt.mjs'
import {jewel,clasp,pocket,crest} from './insignia.mjs'
import {figure} from './body.mjs'

const {sin,cos,abs,min,max,hypot,atan2,exp}=Math
const bell=(v,w)=>exp(-((v/w)**2))
const linen='e6d8b8',hide='6d3f25',dark='3f2720',straw='d9b061'
const arms=garment('shirt','hands:elbow','hands:arm','hands:wrist')
const torso=(cut,name)=>trunk(cut,name)||cut==='shirt'
const dressed=(cut,name)=>trunk(cut,name)||arms(cut,name)

// Positive on the body side of a line across both arms. `end` is measured
// along the arm: .335 leaves an armhole, .2 a short sleeve, -.17 the wrist.
function sleeves(a,end){
 const to=[arm(a,0),arm(a,1)],x=[0,1].map(i=>{const s=2*i-1;return (a.fine?.238:.256)*s*a.width})
 return q=>{
  const i=q[0]>0?1:0,s=2*i-1,[u,v]=to[i](q)
  return max(v-end,-.118-(u-x[i])*s)
 }
}
// 1 on the arm, 0 on the ribs. The change runs over the ball of the shoulder.
function outer(a){
 const to=[arm(a,0),arm(a,1)],x=[0,1].map(i=>{const s=2*i-1;return (a.fine?.238:.256)*s*a.width})
 return q=>{
  const i=q[0]>0?1:0,s=2*i-1,[u,v]=to[i](q)
  return ease((.4-v)/.07)*ease((.125+(u-x[i])*s)/.05)
 }
}
// Necklines. The back of every collar sits at the nape.
const vee=(low,steep=1.42)=>([x,y,z])=>{
 const f=ease((z+.035)/.075),k=steep*f
 return (lerp(.531,low,f)+k*abs(x)-y)/hypot(1,k)
}
const scoop=(low,wide=.115)=>([x,y,z])=>{
 const f=ease((z+.035)/.075),u=min(1.15,abs(x)/wide),rise=.53-low
 return (lerp(.53,low+rise*u**3,f)-y)/hypot(1,f*3*rise*u*u/wide*.6)
}
const above=(y0,tilt=0)=>([x,y])=>y-y0-tilt*x
const under=(y0,tilt=0)=>([x,y])=>y0+tilt*x-y
const parted=g=>([x,y,z])=>z<0?.2:abs(x)-g(y)
const turn=([x,,z])=>atan2(x,z)

// Hand-dyed cloth: gathered above the belt, darker under the arms and where
// the folds meet, lighter over the shoulders.
const dyed=(c,{gather=1,seed=0}={})=>([x,y,z],p)=>{
 const t=atan2(x,z),pull=gather*bell(y-.125,.07)
 return shade(c,(.79+.21*p.light)*(1+.1*pull*cos(17*t+seed)+.05*cos(5*t+9*y+seed)+.09*ease((y-.34)/.16)-.1*bell(y-.1,.05)*gather))
}
const gathered=(base,seed=0,deep=.0045)=>([x,y,z])=>base+deep*bell(y-.125,.06)*(1+cos(17*atan2(x,z)+seed))
const folds=(c,a,seed=0)=>{
 const to=[arm(a,0),arm(a,1)]
 return ([x,y,z],p)=>{
  const [u,v,w]=to[x>0?1:0]([x,y,z]),t=atan2(u,w)
  return shade(c,(.8+.2*p.light)*(1+.07*sin(v*62+2.2*sin(t+seed))*bell(v-.11,.15)+.06*cos(3*t+seed)))
 }
}

export const kit={}
// Skin, hose and the shapes under everything else.
function body(m,a,{hose='6e5238',shirt=linen,bare=.41,gloves}){
 figure(a).draw(m,(group,{pos:[x,y,z],normal,light})=>{
  const [cut,name]=group.split(':')
  if(cut==='pants'||cut==='feet'&&!['upper','welt','sole'].includes(name))return [shade(hose,light),fabric]
  if(cut==='feet')return [shade(name==='sole'?'2a1c1a':'4a2f24',light),leather]
  if(cut==='hands'&&gloves&&!['arm','elbow','wrist'].includes(name))return [shade(gloves,light*(name==='finger'?.86:1)),leather]
  if(cut==='chest'&&name==='tunic'&&y<bare)return [shade(shirt,light),fabric]
  const lum=light*(name==='neck'?.93:1)
  return [shade(hue(a.skin,'b53d2c',.1*bell(y-.15,.08)),lum*(.971+.04*normal[2])),skin]
 },g=>!g.startsWith('head'))
}
export {body as undress,boots,trousers,shirt,collar,belt,ribbon,button,bracers,gloves,coat,brooch,capelet,neckerchief}
export {sleeves,outer,vee,scoop,above,under,dyed,folds,mixHex,arms,torso,trunkneck,bell}

function boots(m,a,{color=hide,top=-.56,cuff,trim,slim}={}){
 const on=garment('feet'),deep=shade(color,.72)
 const paint=([x,y,z],p)=>shade(color,(.72+.3*p.light)*(1+.12*bell(y+.86,.04)*cos(9*atan2(x,z))+.1*ease((z-.1)/.1)-.12*bell(y+.8,.05)))
 const pull=([,y])=>.007+(slim?0:.006*bell(y+.8,.035)+.007*ease((y+.72)/.16))
 cut(m,a,{on:garment('feet:knee','feet:wrap','feet:edge','feet:wrap2','feet:collar','feet:seam','feet:upper'),keep:[under(top)],lift:pull,color:paint,mat:leather})
 // A welt all around the sole.
 cut(m,a,{on:garment('feet:welt','feet:sole'),keep:[above(-1.018)],lift:.012,color:deep,mat:leather,lip:.01})
 if(cuff)for(const side of [-1,1])cut(m,a,{on:garment('feet:knee','feet:wrap','feet:edge','feet:wrap2'),side,keep:[under(top+.012),([x,y,z])=>y-(top-.1-.02*cos(atan2(x-side*.12,z)*2))],
  lift:([,y])=>.018+.012*ease((top-y)/.09),color:cuff,mat:leather,lip:.02})
 for(const s of [-1,1]){
  // A strap over the instep and a buckle on the outside.
  if(trim)pin(m,a,[s*.29,-.83,.0],()=>clasp(m,0,0,0,.05,.042,trim,dark),{lift:.013,zone:s<0?'legL':'legR'})
  const ring_=Array.from({length:17},(_,i)=>{const t=i/16*TAU,c=s*(.117*a.width+.075);return [c+.09*sin(t),-.83,.0+.1*cos(t)]})
  if(!slim)strap(m,a,ring_,{width:.028,lift:.012,thick:.005,color:deep,mat:leather,zone:s<0?'legL':'legR',steps:1})
 }
}
function trousers(m,a,{color,end=-.545,loose=.013,patchwork}={}){
 const blouse=([x,y])=>loose+.021*bell(y-end-.045,.045)+.006*bell(y+.16,.08)
 cut(m,a,{on:(c,n)=>c==='pants'||n==='tunic'||n==='knee'||c==='feet'&&(n==='wrap'||n==='edge'),keep:[above(end),under(.05)],lift:blouse,
  color:([x,y,z],p)=>shade(color,(.66+.34*p.light)*(1+.08*sin(y*58+3*sin(9*x))*bell(y-end-.05,.09)+.06*cos(4*atan2(abs(x)-.12,z))))})
 if(patchwork)for(const s of [patchwork])pin(m,a,[s*.13,-.36,.2],()=>patch(m,[[-.045,-.05],[.04,-.055],[.05,.045],[-.04,.05]].map(([x,y])=>[x,y,0]),shade(color,1.35),fabric,.006),{lift:.017,zone:s<0?'legL':'legR'})
}
// A blouse with full sleeves drawn in at the cuff.
function shirt(m,a,{color=linen,end=-.155,neck=vee(.43,1.2),puff=.02,lift=.007,cuff,rolled,under:hidden}){
 // Beneath a coat only the front and the cuffs show.
 if(hidden)return cut(m,a,{on:trunk,keep:[neck,above(.0),([x])=>.15-abs(x)],lift:.005,color:dyed(color),lip:0})
 const to=[arm(a,0),arm(a,1)],along=q=>to[q[0]>0?1:0](q)[1],hold=sleeves(a,end),out=outer(a)
 const full=q=>{
  const v=along(q)
  return lift+out(q)*puff*(a.fine?.72:1)*(.35+.65*ease((v-end)/.07)*(1-.45*bell(v-.115,.05)))
 }
 const paint=folds(color,a,a.id)
 cut(m,a,{on:dressed,keep:[neck,hold,above(-.02)],lift:full,color:paint,lip:.01})
 const hem=cuff||shade(color,.86)
 if(rolled)for(const k of [0,1])cut(m,a,{on:arms,keep:[q=>.016-abs(along(q)-end-.012-k*.021)],lift:q=>puff*.42+.017-k*.004,color:([x,y,z],p)=>shade(hem,1-.06*k),lip:.014})
 else cut(m,a,{on:arms,keep:[q=>.021-abs(along(q)-end-.012)],lift:puff*.4+.01,color:hem,lip:.012})
}
// The gathered edge of a shirt standing above a lower neckline.
function collar(m,a,{color=linen,high=.572,low=.5,flare=.014,open=.03,lift=.009,trim}){
 const keep=[above(low),under(high),([x,y,z])=>z<0?.2:abs(x)-open*ease((y-.47)/.06)]
 const rise=([x,y])=>lift+flare*ease((y-.515)/.05)
 const paint=([x,y,z])=>shade(color,1+.05*cos(26*atan2(x,z)))
 if(trim)bordered(m,a,{on:trunkneck,keep,lift:rise,color:paint,edge:under(high),width:.014,trim})
 else cut(m,a,{on:trunkneck,keep,lift:rise,color:paint})
}
const trunkneck=(c,n)=>c==='chest'||c==='shirt'&&n==='yoke'

function belt(m,a,{y=.062,h=.05,color=hide,trim=gold,tilt=-.05,lift=.026,buckle=true,sash}){
 const line=under(y+h/2,tilt),floor_=above(y-h/2,tilt)
 cut(m,a,{on:garment('chest:tunic','pants:seat'),keep:[line,floor_],lift:([x,yy])=>lift+.004*cos((yy-y-tilt*x)/h*PI),mat:sash?fabric:leather,lip:.02,
  color:([x,yy,z],p)=>shade(color,sash?1+.16*cos((yy-y)*190+4*sin(2*atan2(x,z))):1.08-.2*ease((abs(yy-y-tilt*x)-h*.28)/.01)*.8)})
 if(buckle&&!sash)pin(m,a,[0,y,.2],()=>{
  clasp(m,0,0,0,h*1.5,h*1.34,trim,dark)
  band(m,[[-h*.1,0,.012],[h*.75,0,.008]],.006,trim)
 },{lift:lift+.004})
 if(sash){
  // The knot sits on one hip and lets both ends hang.
  const s=a.id%2?1:-1,x=s*.13
  pin(m,a,[x,y-.004,.17],()=>{
   lock(m,[[-.035,.012,0,.02,.016],[0,0,.014,.03,.022],[.036,-.012,0,.019,.015]],color,[0,0,1],fabric)
  },{lift:lift+.008})
  for(const [k,l] of [[0,.3],[1,.22]])ribbon(m,a,x+s*(k*.03-.01),y-.02,l,.052-.008*k,lift+.012-k*.004,shade(color,1-.1*k),trim)
 }
}
// A strip of cloth that hangs free from the waist, with a border at its end.
function ribbon(m,a,x,y,length,width,out,color,trim,sway=.4){
 const s=onto(a,[x,y,.2]),steps=8,rows=[]
 for(let j=0;j<=steps;j++){
  const k=j/steps,w=width*(.55+.45*ease(k*3))*(1+.18*k),yy=s.p[1]-length*k
  const row=[-1,-.5,0,.5,1].map(u=>{
   const p=[s.p[0]+u*w*.5+.006*sin(k*5+u),yy-.014*abs(u)*(k>.9?-1:0),s.p[2]+out+.012*sin(PI*k)+.008*cos(u*3.1+k*3)*k]
   const n=norm([-.35*sin(u*3.1+k*3)*k+.12*u,.05,1])
   const id=m.vertex(p,n,[u*w*3,k*length*3],shade(k>.86?trim||color:color,.92+.12*cos(u*3.1+k*3)-.1*k),fabric)
   weigh(m,id,hung(sway*Math.sign(x)*ease(k*2),yy))
   return id
  })
  if(j)for(let i=1;i<5;i++){m.tri(rows[j-1][i-1],row[i-1],row[i]);m.tri(rows[j-1][i-1],row[i],rows[j-1][i])}
  rows.push(row)
 }
}
function weigh(m,id,w){const [ids,packed]=encode(w);m.v[id*14+12]=ids;m.v[id*14+13]=packed}

function pouches(m,a,sides,{y=0,lift=.03,color=hide,trim=gold,size=1}){
 for(const s of sides)pin(m,a,[s*.21,y,.06],()=>pocket(m,.125*size,.13*size,color,trim),{lift})
}
const button=(m,a,x,y,{color=gold,r=.0115,lift=.016}={})=>pin(m,a,[x,y,.2],()=>{
 m.loft([[-.0001,r],[.006,r*.86],[.0085,r*.3]],9,color,metal,{warp:([u,v,w])=>[u,-w,v]})
},{lift})

function vest(m,a,{color,trim,low=.33,open=0,hem=-.03,lift=.018,mat=fabric,buttons=4,lapel,edge=.016,back}){
 const shape=[sleeves(a,.342),above(hem)]
 const v=vee(low,1.36),front=([x,y,z])=>min(v([x,y,z]),z>0?abs(x)-open:.2)
 const cloth=dyed(color,{gather:.7,seed:a.id})
 bordered(m,a,{on:torso,keep:shape,edge:front,width:edge,trim,raise:.003,lift,color:back?(q,p)=>q[2]<-.03?shade(back,.8+.2*p.light):cloth(q,p):cloth,mat,lip:.014})
 if(!open)strap(m,a,[[0,low-.004,.2],[0,.23,.21],[0,.12,.2],[0,hem+.01,.2]],{width:.017,lift:lift+.0005,thick:.0035,color:trim||shade(color,.7),mat})
 for(let i=0;i<buttons;i++)button(m,a,open?-(open+.02):0,lerp(low-.035,.12,i/max(1,buttons-1)),{color:gold,lift:lift+.005})
 if(lapel)for(const s of [-1,1]){
  const f=q=>min(v(q),lapelWidth(q,low)-v(q),q[0]*s-.002)
  cut(m,a,{on:torso,keep:[f,q=>q[2]+.02],lift:lift+.008,color:lapel,mat,lip:.012})
 }
}
const lapelWidth=([x,y],low)=>.012+.052*ease((y-low)/.09)*(1-.35*ease((y-.47)/.05))

// A laced bodice over a blouse. The lacing crosses a panel of linen.
function bodice(m,a,{color,trim,lace=cream,low=.4,hem=.02,lift=.014,strap_=true}){
 const top=([x,y,z])=>{
  const f=ease((z+.02)/.06)
  return lerp(.47,low+.028*ease((abs(x)-.03)/.07)-(a.id%2?.02*bell(x,.03):0),f)-y
 }
 const point_=([x,y,z])=>y-hem+.055*ease(z/.05)*bell(x,.055)
 const cloth=([x,y,z],p)=>shade(color,(.74+.27*p.light)*(1+.05*cos(26*x)*ease(z/.05)))
 // Shoulder straps join the front and back.
 if(strap_)for(const s of [-1,1])strap(m,a,[[s*.108,low-.01,.18],[s*.122,.475,.13],[s*.128,.52,.02],[s*.122,.47,-.12],[s*.11,.42,-.17]],{width:.046,lift:.013,color,edge:trim,mat:fabric})
 bordered(m,a,{on:torso,keep:[sleeves(a,.4),point_,([x,y,z])=>z>0?abs(x)-.03-.02*ease((y-.1)/.3):.2],edge:top,width:.015,trim,lift,color:cloth,raise:.003})
 for(let i=0;i<5;i++){
  const y=lerp(.1,low-.03,i/4),w=.031+.02*ease((y-.1)/.3)
  strap(m,a,[[-w-.008,y,.2],[0,y+.018,.22],[w+.008,y+.036,.2]],{width:.008,lift:.017,thick:.003,color:lace,steps:3})
  strap(m,a,[[w+.008,y,.2],[0,y+.018,.22],[-w-.008,y+.036,.2]],{width:.008,lift:.0195,thick:.003,color:lace,steps:3})
 }
}
function apron(m,a,{color=linen,trim,bib=true,length=.52,mat=fabric,wide=.95,pockets=true,lift=.03,top=.39,straps=true,seed=2,fold=mat===leather?.012:.022,flare=.06}){
 const tone=([x,y,z],p)=>shade(color,(.82+.2*p.light)*(1+.04*cos(20*x+6*y)))
 if(bib)bordered(m,a,{on:torso,keep:[above(.02),q=>q[2],([x,y])=>.118+.075*ease((.26-y)/.2)-abs(x)],edge:under(top),width:.018,trim:trim||shade(color,.85),lift:lift-.004,color:tone,mat,lip:.014})
 falls(m,a,{top:.085,length,lift:lift+.002,flare,fold,open:[-wide,wide],color,trim:trim||shade(color,.85),hem:.022,mat,seed,cut:t=>.07*(t/wide)**2*(mat===leather?1.2:.7)})
 if(bib&&straps)for(const s of [-1,1])strap(m,a,[[s*.1,top-.015,.2],[s*.125,.47,.13],[s*.13,.52,.01],[s*.1,.44,-.15],[-s*.06,.27,-.18],[-s*.17,.09,-.13]],{width:.03,lift:lift-.004,color:shade(color,.92),mat})
 if(pockets)pin(m,a,[.0,-.09,.25],()=>{
  patch(m,[[-.085,.05],[.085,.05],[.08,-.05],[.05,-.068],[-.05,-.068],[-.08,-.05]].map(([x,y])=>[x,y,0]),shade(color,.93),mat,.01)
  band(m,[[-.086,.05,.003],[0,.046,.006],[.086,.05,.003]],.006,trim||shade(color,.7),mat)
 },{lift:lift+.028,zone:'skirt'})
}
function neckerchief(m,a,color,trim){
 roll(m,a,{y:.53,wide:.128,deep:.118,size:.021,color,slope:.055,fold:.004,seed:a.id})
 pin(m,a,[0,.47,.17],()=>{
  lock(m,[[-.022,.006,.01,.012,.012],[0,0,.02,.021,.018],[.022,-.004,.01,.012,.012]],color,[0,0,1],fabric)
  for(const s of [-1,1])lock(m,[[s*.006,-.006,.014,.013,.006],[s*.022,-.048,.011,.024,.007],[s*.038,-.093,.006,.012,.004]],shade(color,.93+.05*s),[0,0,1],fabric)
 },{lift:.018})
}
// A short cape over both shoulders. It follows the arms like the skin does.
function capelet(m,a,{color,trim,reach=.3,lift=.026,edge,mat=fabric,points=0,open=.02}){
 const far=([x,y,z])=>{
  const t=atan2(x,z),d=hypot(x*.92,(y-.53)*1.04,z*.35)
  return reach+(points?.028*abs(cos(points*t*.5))**.8:0)-d
 }
 const loose=([x,y,z])=>lift+.03*ease(hypot(x,y-.53)/reach)**2+.007*cos(13*atan2(x,z))*ease(hypot(x,y-.53)/reach)
 bordered(m,a,{on:(c,n)=>c==='chest'||c==='shirt',keep:[under(.555),([x,y,z])=>z<0?.2:abs(x)-open-.35*max(0,.44-y)],edge:far,width:edge||.022,trim,lift:loose,mat,lip:.024,
  color:(q,p)=>shade(color,1.02+.12*cos(13*atan2(q[0],q[2]))*ease(hypot(q[0],q[1]-.53)/reach)-.1*ease(hypot(q[0],q[1]-.53)/reach))})
}
function stole(m,a,{color,trim,end=-.42,width=.066,lift=.03,mark}){
 for(const s of [-1,1]){
  strap(m,a,[[0,.5,-.13],[s*.075,.525,-.06],[s*.105,.525,.03],[s*.098,.45,.15],[s*.086,.33,.2],[s*.078,.2,.2],[s*.078,.08,.2]],{width,lift,color,edge:trim,thick:.006})
  ribbon(m,a,s*.082,.09,.09-end,width*1.12,lift+.012,color,trim,.5)
  if(mark)pin(m,a,[s*.09,.36,.2],()=>crest(m,a,0,0,0,.036),{lift:lift+.012})
 }
}
function bracers(m,a,{color=hide,trim}){
 const to=[arm(a,0),arm(a,1)],v=q=>to[q[0]>0?1:0](q)[1]
 const f=q=>min(v(q)+.165,.02-v(q))
 bordered(m,a,{on:garment('hands:arm','hands:elbow','hands:wrist'),edge:f,width:.014,trim:trim||shade(color,.7),lift:.013,color:(q,p)=>shade(color,.8+.25*p.light),mat:leather})
 for(const i of [0,1])for(const k of [0,1]){
  const s=i*2-1
  // Two straps with small buckles on the outside.
  const mid=-.03-k*.075
  cut(m,a,{on:garment('hands:arm','hands:wrist'),side:s,keep:[q=>.009-abs(v(q)-mid)],lift:.018,color:shade(color,.6),mat:leather,lip:.008})
 }
}
function gloves(m,a,color,trim){
 const to=[arm(a,0),arm(a,1)],v=q=>to[q[0]>0?1:0](q)[1]
 bordered(m,a,{on:garment('hands:arm','hands:wrist','hands:elbow'),keep:[q=>v(q)+.2],edge:q=>-.045-v(q),width:.02,trim:trim||shade(color,.7),lift:q=>.012+.03*ease((v(q)+.17)/.12),color,mat:leather,lip:.03})
}
// A coat or robe: one piece from the shoulders to its hem.
function coat(m,a,{color,trim,lining,low=.3,open=.012,length=.62,end=-.15,bellsleeve=.012,lift=.02,flare=.1,mat=fabric,tails=.35,cuffs,lapel,edge=.018,shut,steep=1.35,fold=.04}){
 const to=[arm(a,0),arm(a,1)],along=q=>to[q[0]>0?1:0](q)[1],hold=sleeves(a,end),on=outer(a)
 const v=vee(low,steep),front=q=>min(v(q),q[2]>0&&!shut?abs(q[0])-open:.2)
 const full=q=>{
  const u=along(q),out=on(q)
  return lift*(1-.35*out)+bellsleeve*out*ease((.16-u)/.3)+.004*bell(u-.1,.06)*out+(1-out)*.005*bell(q[1]-.125,.06)*(1+cos(17*turn(q)+a.id))
 }
 const paint=(q,p)=>{return on(q)>.5?folds(color,a,a.id)(q,p):dyed(color,{seed:a.id})(q,p)}
 bordered(m,a,{on:dressed,keep:[hold,above(.045)],edge:front,width:edge,trim,lift:full,color:paint,mat,lip:.016})
 // Turn-back cuffs, or a border around a wide sleeve.
 const wide=cuffs?.075:.022
 bordered(m,a,{on:arms,keep:[hold,q=>end+wide-along(q)],edge:cuffs?q=>end+wide-along(q):hold,width:cuffs?.014:wide*.9,trim,lift:q=>full(q)+.007+(cuffs?.006:0),color:cuffs||trim,mat,lip:cuffs?.02:.05})
 const arc=shut?undefined:[tails,TAU-tails]
 falls(m,a,{top:.085,length,lift:lift+.002,flare,fold,open:arc,color,trim,hem:.032,mat,seed:a.id,cut:shut?undefined:t=>-.02*cos(t)})
 if(lapel)for(const s of [-1,1])cut(m,a,{on:torso,keep:[q=>min(v(q),lapelWidth(q,low)*1.15-v(q),q[0]*s-.002),q=>q[2]+.03],lift:lift+.01,color:lapel,mat,lip:.014})
}
const brooch=(m,a,y,color,trim,r=.028)=>pin(m,a,[0,y,.2],()=>{m.loop(0,0,0,r,r*.24,trim,metal,14);stoneCut(m,0,0,.004,r*.72,color,1)},{lift:.035})

function satchel(m,a,color=hide,trim=gold,s=1){
 strap(m,a,[[-s*.12,.5,-.06],[-s*.125,.515,.03],[-s*.08,.41,.17],[s*.02,.26,.2],[s*.13,.12,.17],[s*.205,.05,.06],[s*.2,.06,-.05],[s*.1,.2,-.16],[-s*.04,.4,-.17],[-s*.12,.5,-.06]],{width:.034,lift:.033,color,edge:shade(color,.7),mat:leather,thick:.006})
 pin(m,a,[s*.225,-.07,.02],()=>pocket(m,.19,.19,color,trim),{lift:.055,zone:'skirt'})
}
function keys(m,a,s=1){
 pin(m,a,[s*.17,.03,.13],()=>{
  m.loop(0,-.03,.008,.024,.004,'9b8b74',metal,12)
  for(let i=0;i<3;i++)m.at(chain(T((i-1)*.012,-.052,.01),Z((i-1)*.32)),()=>{
   band(m,[[0,0,0],[0,-.058,0]],.0042,i%2?'c79a4e':'8d8f96')
   patch(m,[[0,-.05,.002],[.018,-.05,.002],[.018,-.064,.002],[0,-.064,.002]],i%2?'c79a4e':'8d8f96',metal,.005)
  })
 },{lift:.034})
}
function flasks(m,a,s=1){
 for(let i=0;i<3;i++)pin(m,a,[s*(.1+.052*i),-.005,.17-.03*i],()=>{
  const c=['c4483a','5aa36b','6f7fd0'][(i+a.id)%3]
  m.loft([[-.052,.008],[-.047,.017],[-.018,.019],[-.004,.009],[.008,.009]],9,c,stone)
  m.loft([[.006,.0105],[.017,.0095]],8,'8a5a34',leather)
  band(m,[[-.02,.02,0],[0,.035,-.006],[.02,.02,0]],.006,hide,leather)
 },{lift:.038})
}

const tone=(c,k)=>shade(c,k)
// --- the trades -----------------------------------------------------------
const trades={
 vendor(m,a,[cloth,deep,trim,light,,accent]){
  if(a.fine){
   const plain=a.id%3===1
   body(m,a,{hose:'5a4436'})
   boots(m,a,{color:'5b3826',top:-.7,slim:true})
   shirt(m,a,{end:plain?-.13:.095,puff:plain?.015:.02,neck:scoop(.405,.12),cuff:plain?cloth:undefined})
   falls(m,a,{length:.9,lift:.012,flare:.1,fold:.05,color:plain?cloth:deep,trim:plain?trim:tone(trim,.9),hem:.05,seed:a.id})
   bodice(m,a,{color:plain?deep:cloth,trim,low:.385})
   apron(m,a,{bib:false,color:plain?accent:mixHex(accent,linen,.35),length:.62,wide:.86,trim:cream,lift:.021,seed:a.id,fold:.05,flare:.102})
   belt(m,a,{color:plain?accent:cloth,sash:true,trim,h:.044,lift:.027,y:.085})
   if(plain)brooch(m,a,.41,light,trim,.02)
   else neckChain(m,a,light)
  }else{
   body(m,a,{hose:'6a5540'})
   boots(m,a,{color:'59361f',top:-.62,cuff:tone('59361f',1.35)})
   trousers(m,a,{color:mixHex(deep,'6b5a45',.45),end:-.6})
   shirt(m,a,{end:.03,rolled:true,puff:.02,neck:vee(.42,1.15)})
   collar(m,a,{high:.568,open:.045})
   vest(m,a,{color:cloth,trim,low:.35,lapel:a.id%2?tone(cloth,.78):undefined,back:deep})
   apron(m,a,{bib:false,color:mixHex(accent,linen,.5),length:.46,wide:1.02,lift:.027,trim:tone(accent,.8)})
   belt(m,a,{color:hide,trim,lift:.034,h:.042,y:.072})
   keys(m,a,a.id%2?1:-1)
   if(a.id%2)neckerchief(m,a,accent)
  }
 },
 miller(m,a,[cloth,deep,trim,light,,accent]){
  body(m,a,{hose:'6a5540',shirt:cloth})
  if(a.fine){
   boots(m,a,{color:'5b3826',top:-.7,slim:true})
   shirt(m,a,{color:cloth,end:.05,rolled:true,puff:.026,neck:scoop(.44,.1)})
   collar(m,a,{color:linen,high:.545,open:.05,flare:.02})
   falls(m,a,{length:.78,lift:.012,flare:.1,fold:.05,color:cloth,trim:deep,hem:.04,seed:a.id})
   apron(m,a,{color:linen,length:.6,wide:1.05,trim:tone(trim,.95),top:.385,lift:.022,seed:a.id,fold:.05,flare:.102})
  }else{
   boots(m,a,{color:'59361f',top:-.64,cuff:tone('59361f',1.3)})
   trousers(m,a,{color:deep,end:-.62,patchwork:a.id%2?1:-1})
   shirt(m,a,{color:cloth,end:.045,rolled:true,puff:.024,neck:vee(.41,1.1)})
   collar(m,a,{color:cloth,high:.566,open:.05})
   apron(m,a,{color:linen,length:.52,wide:1.02,trim:tone(trim,.95),lift:.026})
  }
  belt(m,a,{color:linen,sash:true,trim:tone(linen,.8),h:.032,lift:.031,y:.082})
  neckerchief(m,a,accent===linen||a.id%3===0?trim:cloth===accent?deep:accent)
 },
 smith(m,a,[cloth,deep,trim,light,steel,accent]){
  const glove='5d3a26'
  body(m,a,{hose:'54463c',gloves:glove,shirt:cloth})
  boots(m,a,{color:'4c3022',top:-.55,cuff:'6d4a30',trim})
  trousers(m,a,{color:deep,end:-.57})
  const bare=a.id%2
  if(a.fine)shirt(m,a,{color:cloth,end:.17,puff:.012,neck:scoop(.43,.11),rolled:true})
  else shirt(m,a,{color:cloth,end:bare?.27:.14,puff:.014,neck:vee(.4,1.1),rolled:true})
  gloves(m,a,glove,trim)
  const skin_='7a4c2e'
  bordered(m,a,{on:torso,keep:[above(.02),q=>q[2]+.01,([x,y])=>.135+.09*ease((.27-y)/.2)-abs(x)],edge:under(.4,0),width:.024,trim:tone(skin_,.7),lift:.022,color:(q,p)=>shade(skin_,.78+.25*p.light),mat:leather,lip:.02})
  falls(m,a,{top:.085,length:.6,lift:.027,flare:.05,fold:.012,open:[-1.12,1.12],color:skin_,trim:tone(skin_,.72),hem:.03,mat:leather,seed:a.id,cut:t=>.1*(t/1.1)**4})
  for(const s of [-1,1]){
   strap(m,a,[[s*.118,.385,.19],[s*.13,.47,.13],[s*.135,.52,.01],[s*.11,.44,-.15],[-s*.05,.27,-.18],[-s*.18,.09,-.12]],{width:.036,lift:.022,color:'56341f',edge:'3e2517',mat:leather})
   pin(m,a,[s*.118,.375,.2],()=>stud(m,0,0,0,.015,trim),{lift:.032})
   for(let j=0;j<3;j++)pin(m,a,[s*(.15+.02*j),.27-.075*j,.17],()=>stud(m,0,0,0,.008,trim),{lift:.026})
  }
  belt(m,a,{color:'4a2c1c',trim,h:.058,lift:.036,y:.07})
  pouches(m,a,[1],{lift:.045,y:.0,trim})
  // Tongs through a loop on the belt.
  pin(m,a,[-.2,.0,.08],()=>{
   for(const s of [-1,1])band(m,[[s*.008,.09,0],[s*.004,0,.004],[-s*.016,-.12,.004],[-s*.02,-.2,0]],.007,'6a6c74')
   stud(m,0,-.02,.01,.012,'9a9ca4')
  },{lift:.045})
  pin(m,a,[0,.25,.2],()=>{
   patch(m,[[-.058,.045],[.058,.045],[.055,-.04],[0,-.056],[-.055,-.04]].map(([x,y])=>[x,y,0]),tone(skin_,.86),leather,.009)
   band(m,[[-.025,.095,.002],[-.02,.02,.008]],.006,steel);band(m,[[.018,.082,.002],[.014,.02,.008]],.008,'8b5a33',leather)
  },{lift:.028})
  if(a.fine||a.id%2)neckerchief(m,a,accent)
  else collar(m,a,{color:cloth,high:.56,open:.05})
 },
 ferry(m,a,[cloth,deep,trim,light,,accent]){
  body(m,a,{hose:'5b4c3e'})
  boots(m,a,{color:'5a3521',top:-.53,cuff:'7e5435',trim})
  trousers(m,a,{color:mixHex(deep,'53493f',.3),end:-.55})
  if(a.id%2){
   // Oilcloth coat over a striped shirt.
   shirt(m,a,{color:linen,neck:vee(.42,1.2),under:true})
   coat(m,a,{color:cloth,trim,low:.2,open:.035,length:.62,cuffs:deep,lapel:deep,tails:.24,flare:.11,lift:.021})
   belt(m,a,{color:hide,trim,lift:.032,h:.046})
  }else{
   shirt(m,a,{color:linen,end:a.fine?-.1:.04,rolled:!a.fine,puff:.024,neck:vee(.41,1.2)})
   vest(m,a,{color:cloth,trim:tone(cloth,.68),low:.3,mat:leather,hem:-.05,buttons:0,lift:.017})
   for(let i=0;i<4;i++)strap(m,a,[[-.045,.12+.045*i,.2],[.045,.127+.045*i,.2]],{width:.016,lift:.02,color:hide,mat:leather,thick:.004})
   falls(m,a,{top:.085,length:.24,lift:.018,flare:.16,fold:.012,open:[.25,TAU-.25],color:cloth,trim:tone(cloth,.68),mat:leather,hem:.02,seed:a.id})
   belt(m,a,{color:hide,trim,lift:.03,h:.056})
   bracers(m,a,{color:hide})
  }
  roll(m,a,{color:accent,size:.036,y:.535,seed:a.id})
  scarfEnds(m,a,accent,trim)
  if(a.id%3)satchel(m,a,hide,trim,a.id%2?1:-1)
  else pouches(m,a,[-1,1],{lift:.036,trim})
  ropeCoil(m,a,a.id%2?-1:1)
 },
 herbalist(m,a,[cloth,deep,trim,light,,accent]){
  body(m,a,{hose:mixHex(deep,'6b5a45',.4)})
  boots(m,a,{color:'5f4128',top:-.6,cuff:mixHex('7c5a36',accent,.3)})
  const long=a.fine?.86:.62
  if(!a.fine)trousers(m,a,{color:deep,end:-.6})
  shirt(m,a,{color:linen,end:-.02,rolled:true,puff:.026,neck:vee(.42,1.2)})
  // A wrapped tunic, longer on one side.
  coat(m,a,{color:cloth,trim,low:.27,length:long,end:.19,bellsleeve:0,shut:true,flare:a.fine?.1:.09,lift:.018,steep:1.5})
  falls(m,a,{top:.085,length:long*.72,lift:.028,flare:.095,fold:.035,open:[-2.5,.35],color:mixHex(deep,cloth,.25),trim,hem:.026,seed:a.id+3,cut:t=>.16*ease((t+2.5)/2.8)-.02})
  bracers(m,a,{color:'74502f',trim:tone(accent,.8)})
  leaves(m,a,accent,trim)
  belt(m,a,{color:'6b4427',trim,lift:.036,h:.044,y:.07})
  flasks(m,a,1)
  satchel(m,a,'7a5432',trim,-1)
 },
 keeper(m,a,[cloth,deep,trim,light,,accent]){
  body(m,a,{hose:deep})
  boots(m,a,{color:'4f3022',top:-.72,slim:true})
  if(a.crown)return royal(m,a,[cloth,deep,trim,light,,accent])
  coat(m,a,{color:cloth,trim,low:.44,length:.955,end:-.165,bellsleeve:.05,shut:true,flare:.085,lift:.016,fold:.055})
  falls(m,a,{top:.085,length:.84,lift:.03,flare:.09,fold:.008,open:[-.36,.36],color:deep,trim,hem:.04,seed:1,cut:t=>.12*(t/.36)**2-.05})
  panel(m,a,deep,trim)
  belt(m,a,{color:accent===linen?trim:mixHex(accent,'7a4a2c',.25),sash:true,trim,lift:.036,h:.06})
  pin(m,a,[0,-.42,.3],()=>crest(m,a,0,0,0,.062),{lift:.055,zone:'skirt'})
  capelet(m,a,{color:accent,trim,reach:.33,lift:.027})
  roll(m,a,{color:a.age>.6?'ddcfae':mixHex(accent,cream,.3),size:.03,y:.538,wide:.136,seed:a.id})
  cape(m,a,{color:deep,trim,length:1.34,wide:.33,seed:a.id,lining:tone(cloth,.7),over:.075})
  brooch(m,a,.455,light,trim,.03)
  handbell(m,a,trim)
 },
 scholar(m,a,[cloth,deep,trim,light,,accent]){
  body(m,a,{hose:deep})
  boots(m,a,{color:'4f3022',top:-.72,slim:true})
  const kind=a.id%3
  if(a.fine){
   shirt(m,a,{color:linen,neck:vee(.43,1.2),under:true})
   coat(m,a,{color:cloth,trim,low:.36,length:.95,end:kind?-.13:.0,bellsleeve:.055,shut:true,flare:.1,lift:.015,fold:.055})
   collar(m,a,{color:linen,high:.575,open:.03,flare:.016,trim})
   if(kind===1)capelet(m,a,{color:deep,trim,reach:.29,lift:.024})
   else stole(m,a,{color:deep,trim,end:-.36,lift:.026,mark:kind===2})
   belt(m,a,{color:accent,sash:kind!==2,trim,lift:.032,h:.05})
  }else{
   shirt(m,a,{color:linen,neck:vee(.45,1.2),under:true})
   falls(m,a,{length:.93,lift:.013,flare:.06,fold:.04,color:deep,trim,hem:.036,seed:a.id+2})
   vest(m,a,{color:deep,trim,low:.4,lift:.013,buttons:5})
   coat(m,a,{color:cloth,trim,low:.12,open:.055,length:.97,end:-.12,bellsleeve:.05,tails:.36,flare:.085,lift:.024,lapel:kind?accent:undefined,fold:.05,steep:1.7})
   collar(m,a,{color:linen,high:.575,open:.035,flare:.012})
   if(kind===0)stole(m,a,{color:accent,trim,end:-.3,lift:.036,mark:true})
   belt(m,a,{color:hide,trim,lift:.036,h:.04})
  }
  scrolls(m,a,a.id%2?1:-1)
  brooch(m,a,a.fine?.395:.43,light,trim,.021)
 },
 courier(m,a,[cloth,deep,trim,light,,accent]){
  body(m,a,{hose:'5b4c3e'})
  boots(m,a,{color:'5a3521',top:-.53,cuff:'7e5435',trim})
  trousers(m,a,{color:'8a7452',end:-.55})
  shirt(m,a,{color:linen,neck:vee(.45,1.2),under:true})
  coat(m,a,{color:cloth,trim,low:.32,open:.004,length:a.fine?.58:.5,cuffs:deep,lapel:deep,tails:.62,flare:.15,lift:.02})
  for(const s of [-1,1])for(let i=0;i<4;i++)button(m,a,s*.055,.28-.052*i,{lift:.026})
  belt(m,a,{color:hide,trim,lift:.032,h:.044})
  roll(m,a,{color:accent,size:.034,y:.535,seed:a.id})
  scarfEnds(m,a,accent,cream)
 }
}
function neckChain(m,a,light){
 const line=Array.from({length:15},(_,i)=>{const u=i/14*2-1;return [u*.088,.505-.115*(1-u*u),.17]})
 strap(m,a,line,{width:.006,lift:.004,thick:.004,color:gold,mat:metal,steps:1})
 pin(m,a,[0,.392,.19],()=>jewel(m,0,0,0,.013,light,1.4,gold),{lift:.012})
}
function scarfEnds(m,a,color,trim){
 const s=a.id%2?1:-1
 for(const [k,l] of [[0,.24],[1,.17]])strap(m,a,[[s*.045,.49,.17],[s*(.07+.03*k),.42,.19],[s*(.085+.045*k),.33,.2],[s*(.08+.06*k),.49-l-.06,.2]],{width:t=>.05+.02*t,lift:.04-.004*k,thick:.008,color:t=>t>.9?trim:shade(color,1.02-.1*k)})
}
function ropeCoil(m,a,s){
 pin(m,a,[s*.2,-.03,.06],()=>{
  for(let i=0;i<4;i++)m.loop(0,-.055,.006+i*.011,.062-.004*(i%2),.0085,i%2?'c79f62':'b98d50',fabric,16,1.25)
  band(m,[[0,.045,.012],[.006,-.0,.04],[0,-.02,.05]],.009,'a57d45',fabric)
 },{lift:.034})
}
function scrolls(m,a,s){
 pin(m,a,[s*.2,.0,.06],()=>{
  for(let i=0;i<3;i++)m.at(chain(T((i-1)*.028,-.01+.018*(i%2),.012*(i%2)),Z(s*(.14+.08*i))),()=>{
   m.loft([[-.1,.016],[-.094,.019],[.08,.019],[.086,.016]],9,i%2?'ecdcb0':'dcc48f',fabric)
   ring(m,[[-.012,.021],[.008,.021]],i%2?'8f2f2c':'2f5a78',fabric)
  })
  band(m,[[-.055,.02,.02],[0,.014,.042],[.055,.02,.02]],.01,hide,leather)
 },{lift:.034})
}
function handbell(m,a,trim){
 pin(m,a,[.17,-.01,.14],()=>{
  m.loft([[-.105,.042],[-.095,.045],[-.07,.032],[-.045,.027],[-.03,.012]],14,'c99a4c',metal)
  ring(m,[[-.108,.046],[-.099,.047]],cream);stud(m,0,-.108,0,.013)
  m.loop(0,-.018,0,.014,.004,trim,metal,10)
  band(m,[[0,-.006,0],[0,.03,-.01]],.007,hide,leather)
 },{lift:.05})
}
function panel(m,a,color,trim){
 bordered(m,a,{on:torso,keep:[above(.05),q=>q[2],under(.47)],edge:([x,y])=>.062+.03*ease((y-.2)/.25)-abs(x),width:.013,trim,lift:.021,color:(q,p)=>shade(color,.85+.2*p.light)})
}
// Leaves of waxed cloth, sewn in rows around the shoulders.
function leaves(m,a,color,trim){
 const rows=[[.235,.105],[.165,.1]],list=[]
 capelet(m,a,{color:tone(color,.62),trim:tone(color,.62),reach:.235,lift:.02,open:.03})
 for(const [k,[r,l]] of rows.entries())for(let i=0;i<(k?15:19);i++){
  const n=k?15:19,t=lerp(.24,TAU-.24,i/(n-1)),wide=abs(sin(t))
  const p=[sin(t)*r*lerp(.75,1.28,wide)*(.5+.5*a.width/.86),.53-r*lerp(.62,.42,wide),cos(t)*lerp(.17,.05,wide)]
  pin(m,a,p,()=>{
   const s=l*(1+.12*sin(i*5.1)),c=mixHex(color,i%3?'3f6b34':trim,i%3===0?.25:.35*((i*7)%5)/5)
   m.at(chain(Z(.12*sin(i*3.7)),X(.16)),()=>surface(m,6,6,(u,v)=>{
    const x=(u*2-1)*s*.44*sin(PI*min(1,.16+v*.84))**.8*(1-v*.25),mid=abs(u*2-1)
    return [x,.03-v*s,.014+.016*sin(PI*v)-.012*mid*mid+(k?.012:0)]
   },(u,v)=>shade(c,(abs(u-.5)<.1?1.22:.92+.14*v)+.08*(u>.5)),fabric,{flip:-1}))
  },{lift:.03,zone:'cape'})
 }
 roll(m,a,{color:tone(color,.8),size:.024,y:.535,wide:.132,seed:a.id})
 brooch(m,a,.47,'d8c26a',trim,.024)
}
function royal(m,a,[cloth,deep,trim,light,,accent]){
 const ermine='f1e8d6'
 shirt(m,a,{color:cloth,end:-.15,puff:.014,neck:scoop(.4,.125),cuff:trim})
 falls(m,a,{length:.99,lift:.015,flare:.17,fold:.06,color:cloth,trim,hem:.055,seed:a.id,cols:72})
 falls(m,a,{length:.95,lift:.027,flare:.165,fold:.055,open:[.5,TAU-.5],color:deep,trim,hem:.06,seed:a.id,cols:72})
 bodice(m,a,{color:deep,trim,lace:light,low:.385})
 belt(m,a,{color:trim,trim,lift:.026,h:.03,buckle:false})
 pin(m,a,[0,.06,.2],()=>jewel(m,0,0,0,.026,light,1.35,trim),{lift:.036})
 cape(m,a,{color:accent,trim:ermine,lining:deep,length:1.36,wide:.37,hem:.07,seed:2,fold:.034,over:.13})
 capelet(m,a,{color:ermine,trim:tone(ermine,.9),reach:.25,lift:.026,open:.07})
 neckChain(m,a,light)
 brooch(m,a,.435,light,trim,.026)
}
function mixHex(a,b,t){
 const x=rgb(a),y=rgb(b)
 return x.map((v,i)=>lerp(v,y[i],t))
}

export function dress(m,a){
 const make=trades[a.job]
 if(!make)return false
 make(m,a,a.palette)
 return true
}
