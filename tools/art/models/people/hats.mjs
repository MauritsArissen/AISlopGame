// Hats sit on the skull and press the hair flat beneath them. Which one a
// resident owns follows from the trade and the person.
import {PI,TAU,T,X,Y,Z,S,chain,add,times,norm,sub,cross} from '../../render/math.mjs'
import {mix,smooth} from '../../../../shared/world.mjs'
import {surface,fabric,metal,ink,shade,hue,lock,band,stud,cream,gold,ring,patch,leather,stoneCut} from './sculpt.mjs'
import {skull,toward} from './hair.mjs'
import {plume} from './insignia.mjs'

const {cos,sin,abs,max,min,pow}=Math
const straw='d8b163',felt='6b4a33'
const racks={
 vendor:a=>a.fine?['kerchief','flower','bonnet','flower'][a.id%4]:['','flatcap','',''][a.id%4],
 miller:a=>a.fine?['kerchief','cook'][a.id%2]:'cook',
 ferry:a=>a.fine?['wide','bandana'][a.id%2]:['bandana','knit','wide'][a.id%3],
 smith:a=>['goggles','bandana','goggles'][a.id%3],
 scholar:a=>a.fine?['beret','','quill'][a.id%3]:['beret','','cap'][a.id%3],
 herbalist:a=>a.fine?['sprig','straw'][a.id%2]:['straw',''][a.id%2]
}
export const hatOf=a=>a.civil&&!a.hood&&!a.turban&&!a.crown&&!a.set&&!(a.antlers&&a.job!=='herbalist')?a.hat??racks[a.job]?.(a)??'':''
// Hats that hide the hair on the crown.
export const pressed=a=>['kerchief','bonnet','flatcap','cook','wide','bandana','knit','beret','cap','straw'].includes(hatOf(a))

// Cloth stretched over the head from the hairline to the nape.
function wrapped(m,a,{color,trim,front=.82,side=1.0,back=1.48,lift=.017,dots}){
 const on=skull(a),edge=yaw=>{const q=abs(yaw>PI?yaw-TAU:yaw);return mix(mix(front,side,smooth(.5,1.35,q)),back,smooth(1.7,2.8,q))}
 const at=(u,v)=>{
  const yaw=u*TAU,k=edge(yaw)*v,crease=.0045*cos(11*yaw+3*v)*smooth(.45,1,v)+.005*cos(5*yaw)*smooth(.3,.8,v)
  return on(toward(yaw,k),max(0,k-1),lift+crease+.004*sin(PI*v)).p
 }
 surface(m,44,14,at,(u,v)=>shade(dots&&(Math.round(u*22)%2===0)&&(Math.round(v*9)%3===1)&&v>.2?dots:color,1.02-.1*smooth(.6,1,v)+.09*cos(11*u*TAU+3*v)*smooth(.45,1,v)),fabric,{closed:true})
 band(m,Array.from({length:41},(_,i)=>at(i/40,.995)),.0085,trim,fabric,6)
 band(m,Array.from({length:41},(_,i)=>at(i/40,.93)),.004,shade(trim,1.1),fabric,5)
 // Knot and tails at the nape.
 const {p}=on(toward(PI,back),back-1,lift+.012)
 for(const s of [-1,1]){
  lock(m,[[p[0],p[1]+.004,p[2],.012,.012],[p[0]+s*.022,p[1]+.01,p[2]-.014,.022,.015],[p[0]+s*.036,p[1]-.004,p[2]-.012,.006,.006]],color,[0,0,-1],fabric)
  lock(m,[[p[0],p[1],p[2]-.006,.012,.008],[p[0]+s*.03,p[1]-.05,p[2]-.03,.026,.006],[p[0]+s*.05,p[1]-.12,p[2]-.02,.03,.005],[p[0]+s*.054,p[1]-.155,p[2]-.012,.012,.003]],shade(color,.94+.05*s),[s*.2,0,-1],fabric)
 }
}
function crown(m,rows,color,{mat=fabric,lean=0,tilt=0,sides=30,warp,fold=0}={}){
 m.loft(rows,sides,color,mat,{cap:false,shade:(c,j,i)=>shade(c,.93+.09*cos(i/sides*TAU*3)+.025*j-(j===0?.12:0)+fold*cos(i/sides*TAU*9)),
  warp:([x,y,z],t,j)=>{const p=[x+lean*(y-.33),y+tilt*x,z];return warp?warp(p,t,j):p}})
}
// A brim with a rolled edge. `curl` lifts both sides, `dip` lowers the front.
function brim(m,color,{y=.332,inner=[.187,.206],outer=.35,curl=.05,dip=.03,sag=.02,trim,mat=fabric,tilt=0,weave,wave=0}){
 const at=(u,v)=>{
  const t=u*TAU,r=mix(0,outer-inner[0],v),x=sin(t)*(inner[0]+r),z=cos(t)*(inner[1]+r*.98)-.004
  return [x,y+tilt*x-sag*v*v+curl*v*v*sin(t)**2-dip*v*v*max(0,cos(t))+wave*v*v*cos(5*t+1),z]
 }
 const n=48,tone=(u,v)=>shade(color,weave?.9+.16*(Math.round(v*9)%2)+.06*cos(u*TAU*24):1.03-.1*v)
 surface(m,n,8,at,tone,mat,{closed:true,flip:-1})
 surface(m,n,8,(u,v)=>{const p=at(u,v);return [p[0],p[1]-.008,p[2]]},(u,v)=>shade(color,.55),mat,{closed:true})
 band(m,Array.from({length:n+1},(_,i)=>{const p=at(i/n,1);return [p[0],p[1]-.004,p[2]]}),.0078,trim||shade(color,.8),mat,6)
}
function hatband(m,y0,y1,r0,r1,color,tilt=0){
 ring(m,[[y0,r0[0]+.003,r0[1]+.003,0,-.004],[(y0+y1)/2,(r0[0]+r1[0])/2+.007,(r0[1]+r1[1])/2+.007,0,-.004],[y1,r1[0]+.004,r1[1]+.004,0,-.004]],color,fabric,{sides:30,warp:([x,y,z])=>[x,y+tilt*x,z]})
}
function flower(m,x,y,z,color,size,turn){
 m.at(chain(T(x,y,z),Y(turn),X(-.2)),()=>{
  for(let k=0;k<2;k++)for(let j=0;j<6;j++)m.at(Z(j*TAU/6+k*.5),()=>lock(m,[[0,.004,k*.008,.005,.003],[0,size*.55*(1-.25*k),.007+k*.01,size*.34,.004],[0,size*(1-.25*k),.002+k*.012,.003,.001]],shade(color,1-.08*k+.05*cos(j*3)),[0,0,1],fabric))
  stud(m,0,0,.018,size*.24,'f0b13d')
  for(const s of [-1,1])lock(m,[[0,0,-.003,.004,.003],[s*size*.8,-size*.6,-.004,size*.3,.003],[s*size*1.4,-size*.9,-.01,.002,.001]],'5b8a45',[0,0,1],fabric)
 })
}
const designs={
 kerchief(m,a,[cloth,deep,trim,,,accent]){wrapped(m,a,{color:a.id%2?accent:cloth,trim,dots:a.id%3?cream:undefined})},
 bandana(m,a,[cloth,deep,trim,,,accent]){wrapped(m,a,{color:accent,trim:shade(accent,.7),front:.77,side:.98,back:1.3,dots:a.id%2?cream:undefined})},
 flower(m,a,[cloth,,,,,accent]){const {p}=skull(a)(toward(-1.02,.84),0,.03);flower(m,...p,a.id%2?accent:'f3e2b4',.036,-1.05)},
 sprig(m,a,[,,trim,,,accent]){
  const on=skull(a)
  band(m,Array.from({length:37},(_,i)=>on(toward(i/36*TAU,.69+.05*cos(i/36*TAU)),0,.026).p),.006,'6f5a35',fabric,6)
  for(let i=0;i<22;i++){
   const yaw=i/22*TAU,{p,n}=on(toward(yaw,.69+.05*cos(yaw)),0,.026),s=i%2?1:-1,along=norm(cross([0,1,0],n))
   const tip=add(p,add(times(along,.034),add(times(n,.016),[0,s*.018,0])))
   lock(m,[[...p,.004,.003],[...p.map((v,k)=>mix(v,tip[k],.55)),.0135,.004],[...tip,.001,.001]],i%3?'6d9a4c':'93b65c',n,fabric)
   if(i%4===1)flower(m,...add(p,times(n,.012)),i%8===1?accent:'f1e4c0',.02,Math.atan2(n[0],n[2]))
  }
 },
 bonnet(m,a,[cloth,,trim,,,accent]){
  crown(m,[[.318,.188,.207,0,-.004],[.36,.19,.209,0,-.012],[.41,.18,.2,0,-.022],[.452,.145,.162,0,-.026],[.474,.08,.09,0,-.028],[.479,.003,.003,0,-.028]],straw,{tilt:.05})
  brim(m,straw,{outer:.345,curl:-.035,dip:-.035,sag:.012,weave:true,trim:'b98d45',tilt:.05,y:.322})
  hatband(m,.33,.368,[.189,.208],[.189,.209],accent,.05)
  flower(m,.13,.36,.165,'f5ead0',.03,.7);flower(m,.165,.352,.125,cloth,.024,1)
 },
 straw(m,a,[cloth,,,,,accent]){
  crown(m,[[.322,.188,.207,0,-.004],[.36,.187,.205,0,-.004],[.42,.168,.186,0,-.004],[.476,.118,.132,0,-.002],[.506,.05,.055],[.512,.002,.002]],straw,{tilt:-.07})
  brim(m,straw,{outer:.39,curl:.02,dip:.035,sag:.035,weave:true,trim:'b98d45',tilt:-.07,wave:.006,y:.326})
  hatband(m,.335,.366,[.189,.207],[.188,.206],accent,-.07)
 },
 wide(m,a,[cloth,deep,trim,,,accent]){
  const c=a.id%2?deep:felt
  crown(m,[[.322,.188,.207,0,-.004],[.36,.186,.204,0,-.004],[.43,.164,.183,0,-.004],[.476,.138,.155,0,-.004],[.488,.09,.11,0,-.004],[.47,.03,.055,0,-.004],[.466,.002,.002,0,-.004]],c,{tilt:.08,warp:([x,y,z],t,j)=>[x,y-(j>3?.02*cos(t)**2:0),z]})
  brim(m,c,{outer:.36,curl:.085,dip:.03,sag:.02,trim:shade(trim,.8),tilt:.08,y:.326})
  hatband(m,.334,.37,[.189,.208],[.187,.205],accent,.08)
  // A long quill leans back from the band.
  m.at(chain(T(-.185,.35,-.01),Z(.62),X(-.95),S(.3)),()=>plume(m,a.id%3?cream:accent,trim))
  stud(m,-.19,.352,.03,.013,trim)
 },
 knit(m,a,[cloth,deep,trim,,,accent]){
  crown(m,[[.33,.187,.206,0,-.006],[.38,.192,.212,0,-.012],[.43,.172,.19,0,-.022],[.475,.12,.132,0,-.04],[.497,.055,.06,0,-.055],[.499,.002,.002,0,-.055]],accent,{fold:.05,sides:36})
  ring(m,[[.305,.19,.209,0,-.004],[.312,.204,.222,0,-.004],[.345,.206,.225,0,-.005],[.356,.194,.213,0,-.006]],shade(accent,.82),fabric,{sides:36,warp:([x,y,z],t)=>[x*(1+.012*cos(18*t)),y,z*(1+.012*cos(18*t))]})
  stud(m,0,.508,-.056,.026,cream)
 },
 flatcap(m,a,[cloth,deep]){
  const c=deep
  crown(m,[[.328,.188,.207,0,-.004],[.345,.2,.219,0,-.002],[.385,.224,.24,0,.006],[.432,.198,.216,0,-.004],[.466,.12,.136,0,-.018],[.473,.003,.003,0,-.02]],c,{tilt:.03,sides:32})
  surface(m,18,5,(u,v)=>{const t=(u*2-1)*1.12,r=.055*v*cos(t*.9);return [sin(t)*(.19+r),.336-.022*v-.016*sin(t)**2*0,cos(t)*(.207+r)+.004+.02*v]},(u,v)=>shade(c,.86),fabric,{flip:-1})
  stud(m,0,.47,-.02,.012,shade(c,.7))
 },
 cook(m,a,[cloth]){
  crown(m,[[.322,.186,.205,0,-.004],[.366,.19,.209,0,-.004],[.376,.215,.23,.004,-.002],[.42,.262,.268,.018,.004],[.47,.25,.252,.03,-.004],[.51,.17,.175,.036,-.012],[.521,.06,.06,.036,-.014],[.521,.002,.002,.036,-.014]],'f1e6cc',{sides:40,warp:([x,y,z],t,j)=>[x*(1+(j>1?.035*cos(8*t+j):0)),y+(j>2?.012*cos(5*t+1):0)-(j>2?.08*x:0),z*(1+(j>1?.035*cos(8*t+j):0))]})
  hatband(m,.325,.364,[.187,.206],[.19,.209],cloth)
 },
 beret(m,a,[cloth,deep,trim]){
  crown(m,[[.334,.187,.206,0,-.004],[.35,.196,.214,.0,-.004],[.378,.238,.246,.012,-.004],[.418,.25,.246,.03,-.012],[.456,.206,.198,.044,-.018],[.478,.11,.105,.05,-.02],[.482,.003,.003,.05,-.02]],cloth,{sides:36,tilt:-.16,warp:([x,y,z],t,j)=>[x,y+(j>1&&j<5?.007*cos(6*t+1):0),z]})
  ring(m,[[.322,.189,.208,0,-.004],[.33,.194,.213,0,-.004],[.346,.194,.213,0,-.004]],trim,fabric,{sides:32,warp:([x,y,z])=>[x,y-.16*x*.5,z]})
  m.tube([[.05,.472,-.02,.007],[.056,.492,-.022,.006],[.062,.505,-.028,.004]],shade(cloth,.8),fabric,6)
  m.at(chain(T(-.198,.36,.03),Z(.5),X(-.55),S(.2)),()=>plume(m,cream,trim))
  stud(m,-.2,.36,.055,.014,trim)
 },
 cap(m,a,[cloth,deep,trim]){
  crown(m,[[.332,.187,.206,0,-.004],[.38,.188,.206,0,-.006],[.43,.166,.183,0,-.01],[.462,.115,.128,0,-.014],[.474,.003,.003,0,-.015]],deep,{sides:30})
  ring(m,[[.322,.19,.209,0,-.004],[.332,.195,.214,0,-.004],[.352,.193,.212,0,-.005]],trim,fabric,{sides:30})
  stud(m,0,.48,-.015,.014,trim)
 },
 quill(m,a,[,,,,,accent]){const {p}=skull(a)(toward(1.35,.98),0,.03);m.at(chain(T(p[0],p[1]-.03,p[2]),X(-.95),Z(-.2),S(.2)),()=>plume(m,cream,accent))},
 goggles(m,a,[,,trim]){
  const on=skull(a),line=k=>Array.from({length:33},(_,i)=>on(toward(i/32*TAU,mix(.7,.86,.5-.5*cos(i/32*TAU))+k),0,.024).p)
  const a1=line(-.045),a2=line(.045)
  surface(m,32,3,(u,v)=>{const i=min(32,Math.round(u*32));return a1[i].map((q,k)=>mix(q,a2[i][k],v)+0)},'4c2f22',leather,{flip:1})
  for(const s of [-1,1]){
   const {p,n}=on(toward(s*.36,.68),0,.034)
   m.at(chain(T(...p),Y(Math.atan2(n[0],n[2])),X(-Math.asin(n[1])*.92)),()=>{
    m.loft([[-.004,.047],[.012,.05],[.02,.044]],18,'8f5f38',metal,{cap:false,warp:([x,y,z])=>[x,-z,y]})
    ring(m,[[.012,.052],[.02,.053],[.024,.046],[.018,.04]],trim,metal,{sides:18,warp:([x,y,z])=>[x,-z,y]})
    surface(m,14,3,(u,v)=>{const t=u*TAU;return [cos(t)*.041*v,sin(t)*.041*v,.02-.012*v*v]},(u,v)=>shade('4b8196',.8+.5*max(0,cos(u*TAU-2.2))*v),ink,{closed:true})
    band(m,[[-.024,.01,.021],[-.014,.022,.02],[.0,.026,.019]],.0035,'cfeaf0',ink,4)
   })
  }
 }
}
export function folkHat(m,a){designs[hatOf(a)]?.(m,a,a.palette)}
