// The yard of the lych gate. Two founders carved out of the cliff keep their
// lanterns over the door, and everybody who could not be buried any closer
// lies along the way. What the masons left standing, two hundred winters
// have leaned on since.
import {T,X,Y,Z,S,chain,TAU,PI,norm,add,sub,times} from '../../render/math.mjs'
import {dye} from '../../render/mesh.mjs'
import {noise,cloud,egg,cone,rope,sections,rough,set,brick} from '../../render/clay.mjs'
import {hewn,stone,masonry,chance,mix,sides,iron,gilt,moss,sheet,wheel,planked} from './kit.mjs'
import {boulder,creeper} from './ruins.mjs'
import {threshold,candle} from '../vault.mjs'
import {cast,stamp,curtain,puddle,links,sagging,banner,rubble,urn} from '../crypt.mjs'
import {brushed,hue,shade,ramp,husk} from '../../models/wild/wardens/kit.mjs'
const {sin,cos,abs,min,max,round,floor,hypot,sqrt,atan2,asin}=Math
const sat=x=>max(0,min(1,x))
const rock='8b8898',trim='a9a6b6',deep='5f5c6b',ghost='5fa8ff',pale='bfe0ff',dead='57504a'

// Stone that has stood outside. Rain has blackened it under every ledge and
// moss has taken whatever faces the sky.
const weathered=(base='5d5b69',green=.5)=>p=>{
 const [x,y,z]=p.pos,[,ny]=p.normal
 if(p.tone==='shut')return [dye('24222d',.8+.4*noise(x*20,y*20,z*20)),husk]
 let c=brushed(p,base,'1f1d28','8d8b99',{wear:.6,deep:1.15,grain:.30,size:3.4,top:.2})
 c=hue(c,shade('2c2a35',1),.62*ramp(.50,.72,noise(x*7+3,y*.9,z*7))*(1-sat(ny*2)))
 c=hue(c,shade('566640',.6+.5*p.open),green*ramp(.50,.70,cloud(x*2.1+3,y*1.1,z*2.1)*.6+.42*sat(ny)+.10*sat(.5-y)))
 return [c,husk]
}
// The marks of a broad chisel: flat faces that meet in dull edges. Every cell
// of a loose lattice keeps the plane it was struck with.
const struck=(size,deep)=>(x,y,z)=>{
 const a=floor(x/size),b=floor(y/size),c=floor(z/size)
 let best=9,cut=0
 for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++)for(let k=c-1;k<=c+1;k++){
  const r=q=>chance(i+31*k,j+17*q,q),u=x/size-i-r(1),v=y/size-j-r(2),w=z/size-k-r(3),d=u*u+v*v+w*w
  if(d<best){best=d;cut=(r(4)-.5)*u+(r(5)-.5)*v+(r(6)-.5)*w+(r(7)-.5)*.35}
 }
 return cut*deep*2.4
}
const broad=struck(.24,.0095),fine=struck(.15,.006)
// A pointed arch of half width w above the height h. t runs from the left
// foot (-1) over the crown (0) to the right one (1).
const crownAt=1.23096
const bow=(w,h)=>t=>{const s=t<0?-1:1,a=(1-abs(t))*crownAt;return {x:s*w*(1.5*cos(a)-.5),y:h+1.5*w*sin(a),lean:-s*(PI/2-a)}}
const under=(w,h,x)=>abs(x)>=w?-1:h+1.5*w*sqrt(max(0,1-((abs(x)/w+.5)/1.5)**2))
// A slab with a worn edge, painted like the rock it came from.
function tablet(m,line,depth,c,{edge=.03,sunk=0,tex=10,seed=0}={}){
 const n=line.length,[cx,cy]=line.reduce(([a,b],p)=>[a+p[0]/n,b+p[1]/n],[0,0]),z=line[0][2]||0
 const uv=(x,y)=>[x*.55+seed*.37,y*.55+seed*.61]
 const inset=k=>line.map(([x,y])=>{const l=hypot(x-cx,y-cy)||1,q=max(0,1-k/l);return [cx+(x-cx)*q,cy+(y-cy)*q]})
 const rim=line.map(([x,y])=>[x,y]),face=inset(edge+sunk)
 const band=(p,za,q,zb,tone)=>{for(let i=0;i<n;i++){
  const k=(i+1)%n,a=[...p[i],za],b=[...p[k],za],d=[...q[k],zb],e=[...q[i],zb],nn=norm([b[1]-a[1]+(za-zb)*0,-(b[0]-a[0]),za>zb?.0:abs(zb-za)<.06?hypot(b[0]-a[0],b[1]-a[1])*.8:0]),up=nn[1]>.3?1.12:nn[1]<-.3?.6:.86,col=dye(c,tone*up*(.93+.14*chance(i,seed)))
  const ids=[a,b,d,e].map((v,j)=>m.vertex(v,nn,[uv(v[0]+v[2],v[1])[0],uv(0,v[1]+v[2]*.5)[1]],col,tex));m.tri(ids[0],ids[1],ids[2]);m.tri(ids[0],ids[2],ids[3])
 }}
 band(rim,z-depth,rim,z-edge,.92);band(rim,z-edge,face,z,1.18)
 for(const [side,p,zz,tone] of [[1,face,z,1],[-1,rim,z-depth,.8]]){
  const mid=m.vertex([cx,cy,zz],[0,0,side],uv(cx,cy),dye(c,tone),tex),ids=p.map(([x,y])=>m.vertex([x,y,zz],[0,0,side],uv(x*side,y),dye(c,tone*(y<cy?.84:1.05)),tex))
  for(let i=0;i<n;i++){const k=(i+1)%n;side>0?m.tri(ids[i],ids[k],mid):m.tri(ids[k],ids[i],mid)}
 }
}
// One of the rings that lead the eye in: jambs, capitals and voussoirs.
function ring(m,w,h,z,thick,proud,c,{seed=0,n=8,lost=[]}={}){
 // The mortar behind the stones, all the way round and all the way through.
 const line=r=>{const at=bow(r,h),q=[[r,-.1]];for(let i=0;i<=20;i++){const {x,y}=at(1-i/10);q.push([x,y])}return [...q,[-r,-.1]]}
 const near=line(w+.045),wide=line(w+thick-.04),front=z+proud-.05
 for(let i=0;i<near.length-1;i++){
  const [a,b]=[near[i],near[i+1]],[d,e]=[wide[i],wide[i+1]],tone=dye(c,.40)
  m.face([...a,front],[...d,front],[...e,front],[...b,front],tone,-17)
  // The underside shows how the blocks were laid.
  const cut=proud>1?2:1;for(let j=0;j<cut;j++){const u=mix(z,front,j/cut)+.012,v=mix(z,front,(j+1)/cut)-.012;m.face([...a,u],[...a,v],[...b,v],[...b,u],dye(c,(.74+.26*chance(i,j,seed))*(j||cut<2?1:.8)),4,.34,.3)}
  m.face([...d,front],[...d,z],[...e,z],[...e,front],dye(c,.42),-17)
 }
 for(const s of sides){
  for(let i=0,k=round(h/.52);i<k;i++)stone(m,s>0?w:-w-thick,s>0?w+thick:-w,i*h/k+.01,(i+1)*h/k-.01,z,proud,dye(c,.82+.24*chance(i,s,seed)),i+seed,4,true)
  // A slender shaft in front of every jamb, with a leaf capital.
  m.loft([[-.05,.21],[.16,.21],[.22,.15],[.3,.17],[.36,.115],[h-.42,.105],[h-.36,.15],[h-.3,.12],[h-.06,.23],[h+.02,.25],[h+.08,.24]].map(([y,r])=>[y,r,r,s*(w+thick*.5),z+proud+.06]),10,dye(c,1.12),4,{shade:(q,j)=>dye(q,[.7,.8,.9,1.05,.95,.86,1.0,1.1,.95,1.2,1.15][j]*(.94+.12*chance(j,s,seed)))})
 }
 const at=bow(w,h),l=1.5*w*crownAt/n,k=1+.42*thick/(1.5*w)
 for(let i=0;i<n*2;i++){
  if(lost.includes(i))continue
  const t=(i+.5)/n-1,{x,y,lean}=at(t)
  m.at(chain(T(x,y,0),Z(lean)),()=>stone(m,-l*k/2,l*k/2,0,thick*(1+.05*chance(i,seed)),z,proud*(1+.05*chance(i,seed,2)),dye(c,.84+.26*chance(i,seed,3)),i+seed,4,true))
 }
}
// Coursed stone that leaves room for whatever `open` cuts out of it.
function face(m,y0,y1,z,c,outer,open,{high=.56,seed=0}={}){
 const rows=max(1,round((y1-y0)/high)),h=(y1-y0)/rows
 for(let j=0;j<rows;j++){
  const y=y0+j*h,out=min(outer(y),outer(y+h*.8)),inn=max(0,open(y+h*.5))
  if(out-inn<.12)continue
  for(const s of inn?sides:[1])masonry(m,s>0?(inn||-out):-out,s>0?out:-inn,y,y+h+.01,z,.17,dye(c,.93+.14*chance(j,seed)),{high:h,wide:1.05,seed:seed+j+s})
 }
}
// The dead out here have had weather. They keep fewer edges than those below.
function skull(m){
 stamp(m,'gate/skull',q=>cast(q,c=>{
  const o={k:.02}
  c.add(egg(0,.112,-.012,.078,.080,.098),o);c.add(egg(0,.062,.052,.050,.046,.046),o);c.add(egg(0,.024,.050,.044,.024,.042),{k:.008})
  for(const s of sides)c.carve(egg(s*.033,.095,.096,.019,.018,.032),{tone:'shut',k:.004})
  c.carve(cone([0,.064,.100],[0,.050,.108],.008,.013),{tone:'shut',k:.004})
 },.0245,p=>[p.tone==='shut'?dye('3a2f2c',1):dye('b3a384',.62+.3*sat(p.normal[1]+.4)+.3*noise(p.pos[0]*22,p.pos[1]*18,p.pos[2]*22)),-20]))
}
function bones(m,r,n,seed=0){
 for(let i=0;i<n;i++){
  const a=chance(i,seed)*TAU,q=r*sqrt(chance(i,seed,1)),y=.025+.05*(1-q/r)*(i%3),l=.15+.09*chance(i,seed,2),t=chance(i,seed,3)*PI
  const at=k=>[q*sin(a)+k*l*cos(t),y+.02*k,q*cos(a)+k*l*sin(t)]
  m.tube([[...at(-1),.012],[...at(-.86),.026],[...at(-.55),.014],[...at(.55),.014],[...at(.86),.026],[...at(1),.012]],dye('a99a7c',.7+.45*chance(i,seed,4)),-20,5)
 }
 m.at(chain(T(.1*r,.02,.2*r),Y(seed),Z(.3*(chance(seed)-.5))),()=>skull(m))
}
// Kneeling over the way in, and worn down to the gesture.
function mourner(m){
 stamp(m,'gate/mourner',q=>cast(q,c=>{
  const o={k:.05},fold=(x,y,z)=>(.034*sat(1.1-y)+.006)*(cos(atan2(x,z+.1)*8+1.8*noise(x*2,y*2,z*2)+y)-.25)
  c.add(rough(sections([[0,.50,.62,.62],[.12,.48,.58,.60],[.30,.43,.44,.50],[.55,.37,.30,.38],[.80,.36,.26,.28],[1.0,.35,.27,.22],[1.12,.24,.24,.16],[1.2,.12,.18,.08]]),fold,.05),o)
  for(const s of sides)c.add(rope([[s*.33,.98,.06,.115],[s*.38,.66,.24,.11],[s*.10,.80,.46,.085]],.04),o)
  c.add(egg(0,1.16,.21,.20,.225,.235),{k:.06});c.add(cone([0,1.28,.12],[0,1.37,-.02],.12,.03),{k:.08});c.carve(egg(0,1.06,.42,.115,.155,.115),{tone:'shut',k:.03})
 },.055,weathered('62606d',.45)))
}
// Somebody's head in a hood, half as large again as life, with shut eyes.
function hood(m){
 stamp(m,'gate/hood',q=>cast(q,c=>{
  const o={k:.05}
  c.add(rough(egg(0,.30,0,.27,.36,.26),(x,y,z)=>.014*cos(y*24+x*6),.03),o);c.add(cone([0,.52,-.02],[0,.70,-.12],.15,.04),{k:.09})
  c.add(rough(sections([[-.16,.34,.20,.16],[.0,.30,.20,.16],[.16,.20,.18,.16]]),(x,y,z)=>.016*cos(atan2(x,z)*11+y*5),.03),{k:.06})
  c.carve(egg(0,.27,.27,.175,.245,.15),{tone:'shut',k:.02});c.add(egg(0,.28,.125,.130,.190,.135),{k:.01});c.add(cone([0,.34,.235],[0,.235,.275],.022,.036),{k:.016});c.add(cone([-.09,.345,.215],[.09,.345,.215],.026,.026),{k:.02})
  for(const s of sides)c.carve(egg(s*.058,.300,.262,.034,.022,.034),{tone:'shut',k:.01})
 },.084,weathered('6d6b79',.3)))
}
// A bell of the first casting, torn from the lip upwards. The tear is as wide
// as a hand, a man or a door, depending on `gap`.
function torn(m,k,{gap=.16,c='7f6a3c',seed=0,glow=false}={}){
 const profile=[[0,1.36],[.05,1.47],[.13,1.45],[.27,1.27],[.52,1.08],[.95,.92],[1.4,.83],[1.72,.72],[1.93,.5],[2.02,.2],[2.03,.02]],n=25
 const wide=y=>gap*max(0,1-(y/1.62)**1.5)*(1+.35*sin(y*11+seed)),from=j=>[wide(profile[j][0])+.0,TAU-wide(profile[j][0])*(1+.25*sin(profile[j][0]*7+seed))]
 m.at(S(k),()=>{
  const green=(a,y)=>sat(noise(a*2.2+seed,y*2.6,seed)*2.2-.95+.25*(y<.3?1:0))
  for(const inner of [0,1]){
   const rows=inner?profile.slice(0,10):profile,grid=rows.map(([y,r],j)=>Array.from({length:n+1},(_,i)=>{
    const [a0,a1]=from(j),a=mix(a0,a1,i/n),q=inner?r*(j<3?.93:.9)-.02:r,h=inner?y*(.97)+(j===0?.02:0):y
    const slope=j===0?-.3:j>8?.9:.24,nrm=norm([sin(a)*(inner?-1:1),inner?-.2:slope,cos(a)*(inner?-1:1)])
    const g=green(a*1.0,y),tone=(j===1?1.25:j>7?.82:1)*(.8+.3*chance(i,j,seed)),mix3=dye(c,tone).map((v,q)=>mix(v,dye('4f8478',tone)[q],g))
    return m.vertex([q*sin(a),h,q*cos(a)],nrm,[a,y],inner?dye('2c2420',1.0-.25*y):mix3,12)
   }))
   for(let j=0;j<rows.length-1;j++)for(let i=0;i<n;i++){const a=grid[j][i],b=grid[j][i+1],d=grid[j+1][i],e=grid[j+1][i+1];if(inner){m.tri(a,e,b);m.tri(a,d,e)}else{m.tri(a,b,e);m.tri(a,e,d)}}
  }
  // The broken edge shows how thick they poured it.
  for(const side of [0,1])for(let j=0;j<7;j++){
   const p=q=>{const [y,r]=profile[q],a=from(q)[side];return [[r*sin(a),y,r*cos(a)],[(r*(q<3?.93:.9)-.02)*sin(a),y*.97,(r*(q<3?.93:.9)-.02)*cos(a)]]}
   const [a,b]=p(j),[d,e]=p(j+1);side?m.face(b,a,d,e,dye('b99a58',.8+.3*chance(j,seed)),12):m.face(a,b,e,d,dye('b99a58',.8+.3*chance(j,seed)),12)
  }
  for(const [y,r,w] of [[.36,1.2,.05],[1.5,.82,.04]]){const j=wide(y)+.03;m.tube(Array.from({length:25},(_,i)=>{const a=mix(j,TAU-j,i/24);return [r*sin(a),y,r*cos(a),w]}),'8f783f',12,6)}
  for(let i=1;i<9;i++)m.at(Y(i*TAU/9),()=>m.loft([[.68,.02],[.8,.12],[1.02,.13],[1.2,.03]].map(([y,r])=>[y,r,r*.4,0,1.05-.26*(y-.5)]),7,i%3?'95804a':'4f8478',12))
  for(const s of sides)m.at(chain(T(s*.13,2.16,0),Y(s*.5)),()=>m.loop(0,0,0,.2,.07,'6f5a32',12,12))
  if(glow)m.loft([[.3,.3],[.7,.5],[1.3,.3]].map(([y,r])=>[y,r]),9,'16305e',-2,{cap:false})
 })
}
// The flame has no heat in it. It leans towards the door.
function wisp(m,x,y,z,h,r){
 const path=[[0,.12],[.05,.50],[.12,.84],[.2,1],[.29,1],[.38,.92],[.47,.78],[.56,.62],[.65,.48],[.74,.33],[.83,.21],[.92,.10],[1,.01]]
 m.tube(path.map(([t,q],i)=>[x+r*.30*sin(i*.75),y+h*t,z-r*.5*t*t,r*q]),'2f6fd0',-26,10)
 m.tube(path.map(([t,q],i)=>[x+r*.2*sin(i*.75),y+h*(.08+.6*t),z-r*.3*t*t,r*.5*q]),'3f86ff',-2,7)
}
// An iron lantern as tall as a child, for a hand of stone.
function lantern(m,x,y,z,k=1,{turn=0,reach=11,gain=1}={}){
 m.light(x,y-.1*k,z,reach,gain,ghost,.03)
 m.at(chain(T(x,y,z),Y(turn),S(k)),()=>{
  m.loft([[-.86,.02],[-.78,.13],[-.70,.10],[-.62,.44],[-.54,.47],[-.50,.40]],6,dye(iron,.8),13,{smooth:false})
  m.loft([[.42,.44],[.48,.52],[.55,.46],[.82,.24],[.86,.28],[.92,.12],[1.02,.10],[1.05,.02]],6,dye(iron,.82),13,{smooth:false})
  for(let i=0;i<6;i++)m.at(Y(i*TAU/6),()=>{m.tube([[0,-.54,.42,.030],[0,-.1,.45,.026],[0,.44,.43,.030]],dye(iron,.9),13,5);m.at(Y(PI/6),()=>{for(const q of [-.2,.16])m.tube([[-.21,q,.385,.013],[.21,q,.385,.013]],iron,13,4)})})
  for(let i=0;i<3;i++)candle(m,.17*sin(i*2.1),-.52,.17*cos(i*2.1),.2+.07*i,.06,{lit:false,c:'bfb7a4'})
  wisp(m,0,-.36,0,.78,.21)
  m.loop(0,1.16,0,.13,.03,iron,13,12)
 })
}
// A crow that has seen the end of better doors than this one.
function crow(m,x,y,z,turn,look=0){
 m.at(chain(T(x,y,z),Y(turn)),()=>{
  stamp(m,'gate/crow/'+(look>0?1:0),q=>cast(q,c=>{
   const o={k:.03},t=look>0?.6:-.2
   c.add(rope([[0,.17,-.10,.052],[0,.20,.0,.088],[0,.25,.09,.072]],.03),o);c.add(egg(.03*t,.345,.135,.055,.052,.062),o);c.add(rope([[0,.25,.09,.06],[.02*t,.31,.12,.045]],.02),o)
   c.add(cone([.05*t,.340,.185],[.12*t,.322,.265],.022,.004),{k:.01});c.add(set(T(0,.13,-.22),brick(.035,.012,.13,.008)),{k:.03})
   for(const s of sides){c.add(egg(s*.066,.205,-.03,.030,.075,.150),{k:.02});c.add(cone([s*.035,.13,.03],[s*.04,.0,.04],.012,.009),{k:.01})}
  },.031,p=>[dye('262a3a',.7+.5*sat(p.normal[1])+.25*noise(p.pos[0]*30,p.pos[1]*20,p.pos[2]*30)),-16]))
 })
}
// Candles that somebody still lights. Nobody has ever seen who.
function vigil(m,x,z,r,n,seed=0,{y=0,lit=true}={}){
 puddle(m,x,z,r*1.25,seed,{squash:.8,y:y+.01,c:'b7ab92'})
 for(let i=0;i<n;i++){const a=i*2.4+seed,q=r*sqrt((i+.3)/n);candle(m,x+q*sin(a),y+.01,z+q*cos(a)*.8,.12+.34*chance(i,seed)*(1-.5*q/r),.045+.03*chance(i,seed,1),{lit:lit&&chance(i,seed,2)>.2,c:'d9cdb0',lean:chance(i,seed,3)-.5,plain:i>2})}
 if(lit)m.light(x,y+.55,z,3.6,.42,'ffb066',.07)
}

// The door itself. Three rings of stone lead in to it. The seventh hood, the
// one over the crown, was never carved.
function lychgate(m){
 const orders=[[1.98,2.45,-3.62,.56,.62],[2.54,2.9,-3.62,.56,1.2],[3.1,3.35,-3.62,.6,1.8]]
 m.at(T(0,0,-3.52),()=>threshold(m,'2c4f8c','0d1734','4f8fd8'))
 // Between the light and the first ring.
 face(m,0,5.4,-3.66,dye(rock,.8),y=>1.98+.3,y=>y<3.95?2.0*sqrt(max(0,1-max(0,(y-2.2)/1.95)**1.7)):0,{seed:3,high:.5})
 for(const [i,[w,h,z,thick,proud]] of orders.entries())ring(m,w,h,z,thick,proud,dye(i%2?trim:rock,1-.04*i),{seed:i*7,n:7+i,lost:i===2?[4]:[]})
 // The wall is part of the cliff, and the gable stands on the last ring.
 const [w2,h2,,t2]=orders[2],hole=y=>{const a=y<h2?w2+t2-.12:y<h2+1.5*w2+.62?sqrt(max(0,1.5**2-((y-h2)/(w2+t2*.6))**2))*(w2+t2*.6)-.5*(w2+t2*.6):0;return a}
 const peak=14.1,foot=7.3,slope=y=>4.55*(peak-y)/(peak-foot)
 const eye=y=>y<9.15?0:y<11?1.18:max(0,1.18*sqrt(max(0,1-((y-11)/1.35)**2)))
 for(const s of sides)masonry(m,s>0?4.3:-8.1,s>0?8.1:-4.3,-.4,7.3,-3.75,.18,rock,{high:.56,wide:1.12,seed:s+2})
 face(m,3.6,foot,-3.7,rock,()=>4.4,hole,{seed:9})
 face(m,foot,peak-.5,-2.75,dye(rock,1.04),slope,y=>max(hole(y),eye(y)),{seed:12})
 // Piers carry the gable forward. Each ends in a broken pinnacle.
 for(const s of sides)m.at(T(s*4.28,0,-3.0),()=>{
  for(let i=0;i<4;i++)if(i!==2)m.at(Y(i*PI/2),()=>{masonry(m,-.55,.55,-.4,7.1,.5,.13,dye(rock,1.02),{high:.6,wide:.8,seed:i+s*4})})
  for(const [y,g] of [[2.6,.16],[7.1,.3],[7.34,.5]])m.timber(0,y+.11,0,1.2+g,.24,1.2+g,trim,4,.1)
  const h=s>0?2.5:1.25;for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>masonry(m,-.4,.4,7.55,7.55+h,.3,.12,dye(rock,.95),{high:.42,wide:.6,seed:i+20}))
  if(s>0)m.loft([[10.05,.62],[10.2,.66],[10.35,.44],[11.6,.12],[11.75,.2],[11.95,.02]],8,trim,4,{phase:PI/8,smooth:false});else for(let i=0;i<4;i++)m.at(chain(T(.3*cos(i*1.7),8.85+.1*i,.3*sin(i*1.7)),Y(i),Z(.3*(i-1.5))),()=>stone(m,-.28,.28,-.2,.2,-.2,.42,rock,i))
 })
 // The slope of the gable, with a leaf where the mason had time for one.
 for(const s of sides){
  const at=q=>[s*mix(4.75,.12,q),mix(foot+.05,peak+.12,q),-2.75]
  for(let i=0;i<9;i++){if(s<0&&i===6)continue;const [a,b]=[at(i/9+.004),at((i+1)/9-.004)];hewn(m,[a,b],.44,1.15+.1*chance(i,s),dye(trim,.88+.24*chance(i,s,2)),{tex:4,facing:[0,0,1],ends:true,seed:i})}
  for(let i=0;i<8;i++){if(chance(i,s,9)<.28)continue;const p=at((i+.5)/9);m.at(chain(T(...p),Z(-s*.95)),()=>m.loft([[.12,.1],[.24,.2],[.36,.12],[.46,.22],[.58,.05]].map(([y,r])=>[y,r,r*.8]),5,dye(trim,.95),4))}
 }
 m.loft([[peak-.05,.42],[peak+.2,.46],[peak+.32,.2],[peak+.75,.14],[peak+.9,.3],[peak+1.05,.12],[peak+1.3,.03]],8,trim,4,{phase:PI/8,smooth:false})
 // The first bell never hung here. It only looks down at the door.
 m.face([-1.5,8.9,-3.3],[1.5,8.9,-3.3],[1.5,12.6,-3.3],[-1.5,12.6,-3.3],'171624',-17)
 for(let i=0;i<12;i++){const t=(i+.5)/6-1,a=(1-abs(t))*PI/2,x=(t<0?-1:1)*1.18*cos(a),y=11+1.35*sin(a);m.at(chain(T(x,y,0),Z(-(t<0?-1:1)*(PI/2-a))),()=>stone(m,-.2,.2,0,.36,-2.72,.38,dye(trim,.85+.25*chance(i,3)),i,4,true))}
 for(const s of sides)for(let i=0;i<4;i++)stone(m,s>0?1.16:-1.52,s>0?1.52:-1.16,9.15+i*.46,9.6+i*.46,-2.72,.36,dye(trim,.8+.3*chance(i,s)),i+s,4,true)
 hewn(m,[[-1.6,9.05,-2.5],[1.6,9.05,-2.5]],.62,.22,trim,{tex:4,facing:[0,1,0]})
 hewn(m,[[-1.35,11.75,-2.85],[1.35,11.75,-2.85]],.26,.3,'4a3a34');m.at(chain(T(0,9.62,-2.82),Z(.05)),()=>torn(m,.72,{gap:.2,seed:2,c:'94793f'}))
 m.light(0,9.5,-1.9,6.5,.5,ghost,.05)
 // Six hoods watch the arch, and one bare stone.
 const rim=bow(w2+t2+.42,h2)
 for(const [i,t] of [-.86,-.56,-.27,.27,.56,.86].entries()){const {x,y}=rim(t);m.at(chain(T(x,y-.35,-1.72),X(.16),S(1.18+.05*chance(i))),()=>hood(m));m.at(T(x,y-.62,-1.86),()=>m.loft([[0,.06],[.12,.30],[.24,.38],[.30,.36]].map(([y,r])=>[y,r,r*.8]),8,trim,4,{phase:PI/8,smooth:false}))}
 m.at(T(0,rim(0).y-.62,-1.86),()=>{m.loft([[0,.06],[.12,.32],[.24,.42],[.30,.40]].map(([y,r])=>[y,r,r*.8]),8,trim,4,{phase:PI/8,smooth:false});candle(m,.03,.30,.06,.24,.09,{c:'d9cdb0'});candle(m,-.15,.30,.0,.13,.07,{lit:false,c:'d9cdb0'});curtain(m,-.3,.3,.28,.34,{long:.5,seed:4,c:'cdbf9f'})})
 // Chains from the piers to the gable, one of them down at last.
 links(m,sagging([-4.3,7.0,-2.2],[-1.3,9.0,-2.25],.55,9),.17,7);links(m,sagging([4.3,7.0,-2.2],[1.3,9.0,-2.25],.42,9),.17,7)
 links(m,[[4.75,6.6,-2.15],[4.8,5.4,-2.0],[4.72,4.3,-2.02]],.17,7)
 for(const s of sides)m.at(T(s*7.35,6.9,-3.42),()=>banner(m,1.25,s>0?3.6:4.6,'2b3760',s+4,{gold:'8f8a78'}))
 // Where the house ends the hill begins.
 for(const [i,[x,y,z,w,h,d]] of [[-8.6,-.6,-5.6,3.6,8.8,4.6],[8.7,-.6,-5.9,3.6,9.6,4.8],[-6.4,5.6,-6.6,5.8,5.4,4.8],[6.5,5.6,-6.8,5.8,6.4,4.8],[-9.0,-.7,-2.7,2.2,2.3,2.2],[9.0,-.7,-3.0,2.4,2.4,2.4]].entries())boulder(m,x,y,z,w,h,d,'8f8898',{seed:i+1,lean:(x>0?-1:1)*.05,spire:.2,mossy:.4})
 // A sill worn hollow by everyone who went in.
 for(const [z,w,d] of [[-2.55,1.7,.62],[-1.55,2.3,.72]])for(let i=0;i<4;i++){const k=w*2/4,x=-w+k*(i+.5);m.at(chain(T(x,0,z+.05*chance(i,z)),Y((chance(i,z,1)-.5)*.05),X(-PI/2)),()=>stone(m,-k/2+.015,k/2-.015,-d/2,d/2,-.05,.10,dye(trim,.74+.16*chance(i,z,2)),i+z,4,true))}
 for(const s of sides){vigil(m,s*2.75,-1.0,.46,7,s+3);skullpile(m,s*3.9,-1.05,s)}
 creeper(m,-8,-4.8,7.4,-3.5,dead,{seed:3,n:8,drop:3.4});creeper(m,4.9,8,7.4,-3.5,dead,{seed:5,n:7,drop:2.6});creeper(m,-3.6,-1.2,y=>8.9,-2.4,dead,{seed:8,n:4,drop:1.5})
 crow(m,-4.28,8.95,-2.7,.9,1)
 // The ledger: six names, a rule and an empty line.
 m.at(chain(T(-3.5,0,3.1),Y(.0)),()=>{
  m.loft([[-.2,.72,.44],[.14,.70,.42],[.22,.60,.34]],8,dye(rock,.9),4,{power:.4,phase:0,smooth:false})
  m.at(chain(T(0,.2,-.02),X(-.10),Z(.03)),()=>{
   const w=.52,top=1.42,edge=[[-w,0],[w,0],[w,top*.78],...Array.from({length:7},(_,j)=>[w*cos(PI*(j+1)/8),top*.78+.30*sin(PI*(j+1)/8)]),[-w,top*.78]]
   tablet(m,edge.map(([a,b])=>[a,b,.12]),.24,dye(trim,1.4),{edge:.04,seed:2});tablet(m,edge.map(([a,b])=>[a*.84,.09+b*.86,.135]),.03,dye(rock,.72),{edge:.012,seed:4})
   for(let i=0;i<6;i++)hewn(m,[[-.30+.03*(i%2),1.18-i*.13,.14],[.30-.09*chance(i,4),1.18-i*.13,.14]],.045,.02,'a9bfe0',{tex:-1,ends:false})
   hewn(m,[[-.34,.34,.14],[.34,.34,.14]],.02,.02,'a9bfe0',{tex:-1,ends:false})
  })
  candle(m,-.42,.2,.26,.2,.055,{c:'d9cdb0'});candle(m,.46,.2,.24,.12,.06,{c:'d9cdb0'});m.light(0,.9,.8,2.8,.34,'ffb066',.06)
 })
}
function skullpile(m,x,z,s){for(const [i,[a,y,b,k]] of [[0,0,0,1.7]].entries())m.at(chain(T(x+a,y,z+b),Y(s*.3+(chance(i,s)-.5)*1.4),S(k)),()=>skull(m))}

// A founder, four times the size he was. He stood here before the door did.
function giant(m,f){
 stamp(m,'gate/giant/'+f,q=>{
  // Folds cut like the flutes of a column: round outside, sharp inside.
  const flute=(a,n,deep)=>deep*(1.55*abs(sin(a*n*.5))-1)
  cast(q,c=>{
   const o={k:.03},robe=(x,y,z)=>flute(atan2(x,z)+.10*sin(y*2+f),15,.036*sat(1.55-y)+.004)+broad(x,y,z)
   c.add(rough(sections([[-.06,.57,.52,.47],[.05,.57,.52,.47],[.30,.485,.44,.40],[.70,.395,.355,.33],[1.05,.350,.30,.29],[1.36,.405,.285,.285],[1.56,.375,.25,.26],[1.72,.22,.18,.19],[1.84,.12,.12,.13]],2.3),robe,.06),o)
   // The band of the company, with the bell they were all so proud of.
   c.add(rough(sections([[.03,.150,.06,.045,0,.470],[.30,.145,.06,.045,0,.405],[.70,.135,.06,.045,0,.335],[1.10,.125,.06,.045,0,.290]],7),fine,.03),{k:.006})
   c.add(sections([[.235,.090,.03,.052,0,.430],[.255,.088,.03,.052,0,.428],[.30,.058,.03,.052,0,.415],[.38,.048,.03,.050,0,.400],[.42,.022,.03,.046,0,.392]]),{k:.004})
   // The mantle, with a hem as heavy as a gravestone.
   c.add(rough(sections([[1.045,.485,.325,.345],[1.055,.492,.330,.350],[1.13,.482,.322,.342],[1.38,.438,.295,.322],[1.60,.355,.245,.275],[1.76,.19,.18,.20],[1.81,.12,.13,.14]],2.2),(x,y,z)=>flute(atan2(x,z),11,.020*sat(1.72-y))+broad(x+3,y,z),.05),{k:.004})
   for(const s of sides){
    c.add(rough(rope([[s*.38,1.44,.03,.120],[s*.455,1.20,.17,.118],[s*.17,1.19,.46,.100]],.02),(x,y,z)=>.7*broad(x,y+2,z),.04),{k:.012})
    // Sleeves wide enough to hide a ledger in. They hang as straight as they
    // were drawn.
    c.add(rough(sections([[.655,.070,.150,.140],[.675,.082,.165,.155],[.92,.086,.165,.155],[1.14,.098,.160,.150],[1.25,.080,.11,.11]].map(([y,a,b,d])=>[y,a,b,d,s*(.350+.05*(1.2-y)),.265]),4),(x,y,z)=>.017*(1.55*abs(sin(z*21))-1)*sat((1.22-y)*3)+.5*fine(x,y,z),.04),{k:.008})
    c.carve(sections([[.60,.040,.11,.10],[.70,.046,.12,.11],[.78,.02,.06,.05]].map(([y,a,b,d])=>[y,a,b,d,s*.374,.265]),3),{tone:'shut',k:.004})
    c.carve(egg(s*.250,1.075,.405,.050,.095,.070),{tone:'shut',k:.012})
    c.add(egg(s*.075,1.20,.535,.085,.062,.080),{k:.014})
    for(let i=0;i<3;i++)c.add(cone([s*(.115-.038*i),1.225-.012*i,.585],[s*(.05-.032*i),1.155-.012*i,.622],.024,.019),{k:.006})
   }
   // The hood hangs forward over whoever stands below it.
   c.add(rough(egg(0,1.93,.10,.225,.255,.255),(x,y,z)=>flute(y*5+x,4,.010)+fine(x,y,z),.04),{k:.03})
   c.add(cone([0,2.06,.0],[0,2.16,-.20],.135,.030),{k:.06});c.add(rope([[-.19,1.74,.16,.055],[0,1.665,.27,.055],[.19,1.74,.16,.055]],.02),{k:.02})
   c.add(rope([[-.185,1.80,.25,.036],[-.175,1.93,.300,.040],[-.10,2.06,.335,.042],[0,2.125,.345,.044],[.10,2.06,.335,.042],[.175,1.93,.300,.040],[.185,1.80,.25,.036]],.02),{k:.014})
   c.carve(egg(0,1.885,.37,.150,.200,.155),{tone:'shut',k:.012})
   if(f){
    // This one had his face knocked off. What is under it was carved as well.
    c.add(egg(0,1.905,.215,.112,.118,.110),{k:.008});c.add(egg(0,1.83,.255,.076,.066,.074),{k:.015});c.add(egg(0,1.765,.255,.062,.032,.060),{k:.006})
    for(const s of sides)c.carve(egg(s*.045,1.880,.320,.032,.032,.050),{tone:'shut',k:.006})
    c.carve(cone([0,1.840,.328],[0,1.815,.334],.010,.018),{tone:'shut',k:.004});c.carve(set(T(0,1.792,.31),brick(.050,.007,.04)),{tone:'shut',k:.003})
    // A shoulder went with it.
    c.carve(rough(egg(.47,1.55,-.06,.17,.15,.20),(x,y,z)=>-3*broad(x,y,z),.06),{k:.004})
   }else{
    c.add(egg(0,1.88,.215,.118,.155,.120),{k:.01});c.add(cone([0,1.915,.325],[0,1.835,.365],.022,.036),{k:.014});c.add(egg(0,1.965,.295,.10,.045,.045),{k:.02})
    for(const s of sides){c.carve(egg(s*.050,1.900,.335,.033,.023,.036),{tone:'shut',k:.008});c.add(egg(s*.066,1.845,.305,.034,.026,.026),{k:.02})}
    c.add(rough(sections([[1.36,.030,.03,.045,0,.40],[1.42,.062,.04,.055,0,.385],[1.62,.090,.05,.055,0,.335],[1.80,.085,.05,.05,0,.30]],3),(x,y,z)=>.012*(1.55*abs(sin(x*52))-1),.02),{k:.012})
   }
   // Frost found a way in from the shoulder to the hip.
   c.carve(rope(f?[[-.24,1.42,.29,.012],[-.18,1.12,.335,.015],[-.23,.84,.30,.012],[-.17,.55,.36,.014]]:[[.27,1.02,.29,.010],[.20,.80,.32,.016],[.27,.52,.36,.013],[.19,.22,.43,.016]],.004),{tone:'shut',k:.004})
  },.0365,weathered(f?'d9d5e4':'e6e2ee',.40))
  // The same painted rock as the cliff they were cut from.
  for(let i=0;i<q.v.length;i+=14){const a=atan2(q.v[i],q.v[i+2]);q.v[i+6]=a*.62;q.v[i+7]=q.v[i+1]*.78+.3*q.v[i];q.v[i+11]=10;for(let j=8;j<11;j++)q.v[i+j]*=1.18}
 })
}
function colossus(m,f){
 // Both stand on the same block, cut from the same bed as the door.
 for(const [k,y0,y1] of [[.16,-.4,.34],[0,.34,.8]])for(let i=0;i<4;i++)m.at(chain(T(0,0,-.2),Y(i*PI/2)),()=>masonry(m,-1.75-k,1.75+k,y0,y1,1.62+k,.15,dye(rock,.92),{high:.4,wide:.95,seed:i+3}))
 sheet(m,[[-1.8,.8,-2],[1.8,.8,-2],[1.8,.8,1.6],[-1.8,.8,1.6]],[0,1,0],dye(rock,1.05),4)
 m.at(chain(T(0,.86,-.3),S(3.12)),()=>giant(m,f))
 // A light in the eyes. It may well be the lantern.
 m.at(chain(T(0,.86,-.3),S(3.12)),()=>{for(const s of sides)m.loft([[-.010,.002],[0,.011],[.010,.002]].map(([y,r])=>[(f?1.880:1.900)+y,r*1.1,r*.6,s*(f?.045:.050),f?.300:.318]),6,'2a62b8',-2)})
 const hang=[0,3.02,1.62]
 links(m,[[0,4.62,1.62],hang],.13,8);lantern(m,0,2.0+.0,1.62,.92,{turn:.2})
 for(const s of sides)links(m,sagging([s*.25,4.72,1.55],[s*1.25,4.1,.75],.38,7),.085,7)
 vigil(m,-1.2,1.35,.34,7,f+1,{y:.8});vigil(m,1.25,1.2,.28,5,f+5,{y:.8});curtain(m,-1.6,-.8,.8,1.80,{long:.5,seed:f+2,c:'cdbf9f'});curtain(m,.95,1.55,.8,1.80,{long:.36,seed:f+6,c:'cdbf9f'})
 rubble(m,1.9,.9,.5,5,f+2,rock);m.at(T(-1.95,0,1.5),()=>bones(m,.4,7,f+3))
 creeper(m,-1.7,1.7,.86,1.62,dead,{seed:f+4,n:4,drop:.8})
 if(f)crow(m,-.98,5.55,-.35,.5,1)
}

// Cast first, rung once. It still lies where it rolled to.
function firstbell(m){
 m.at(chain(T(0,-.62,.1),Y(.5),X(1.02),Z(.22)),()=>torn(m,1.52,{gap:.30,seed:5,c:'78683f'}))
 const n=26,rows=[[2.35,-.05],[2.1,.10],[1.75,.26],[1.45,.18],[1.2,.05]],ids=rows.map(([r,y],j)=>Array.from({length:n+1},(_,i)=>{const a=i%n*TAU/n,q=r*(1+.08*sin(a*3+1)+.05*sin(a*7));return m.vertex([q*sin(a),y*(1+.5*sin(a*4+j)),q*cos(a)],norm([sin(a)*.4,1,cos(a)*.4]),[q*sin(a)*.3,q*cos(a)*.3],dye(j<2?'5f5a4c':'50463e',.8+.35*chance(i%n,j)),j<2?3:1)}))
 for(let j=0;j<rows.length-1;j++)for(let i=0;i<n;i++){m.tri(ids[j][i],ids[j][i+1],ids[j+1][i+1]);m.tri(ids[j][i],ids[j+1][i+1],ids[j+1][i])}
 vigil(m,.7,1.95,.42,8,4);vigil(m,-1.0,1.75,.3,6,7);m.at(T(1.7,0,1.3),()=>bones(m,.5,9,3))
 for(let i=0;i<4;i++)boulder(m,2.05*sin(i*1.7+2),-.15,2.05*cos(i*1.7+2),.8,.6,.7,'8f8898',{seed:i+2,mossy:.4})
 links(m,[[-.9,.35,2.0],[-1.5,.08,2.3],[-2.2,.05,2.0],[-2.5,.05,1.3]],.13,8)
 crow(m,-.25,2.28,-.95,2.6)
}

// It died the year the gate was shut and has been too stubborn to fall. The
// families hung a bell in it for everybody who was not found.
function deadoak(m){
 const bark='5c5f6c'
 let n=0
 const limb=(p,way,l,r,deep,seed)=>{
  const path=[],k=deep>2?7:5;let q=p,d=way
  for(let i=0;i<=k;i++){
   path.push([...q,r*(1-.62*i/k)*(1+.13*sin(i*2.3+seed))])
   d=norm([d[0]+.30*(chance(i,seed,1)-.5),d[1]+.26*(chance(i,seed,2)-.42)-(deep<2?.06:0),d[2]+.30*(chance(i,seed,3)-.5)]);q=add(q,times(d,l/k))
  }
  m.tube(path,dye(bark,.8+.28*chance(seed,deep)),7,deep>2?11:deep>1?7:4)
  if(!deep)return
  const many=deep>2?6:3
  for(let i=0;i<many;i++){
   const at=path[min(k,max(2,round(k*(.42+.58*(i+.6)/many))))],a=seed*1.3+i*2.4,out=norm([sin(a)*1.05,.42+.5*chance(i,seed,5),cos(a)*1.05])
   limb(at.slice(0,3),norm(add(times(d,.45),out)),l*(.50+.18*chance(i,seed,6)),at[3]*.72,deep-1,seed*3.1+i*1.7)
   if(deep===2&&chance(i,seed,8)>.55){tips.push(path[k].slice(0,3))}
  }
 }
 const tips=[]
 m.at(Z(.05),()=>limb([0,-.3,0],[.06,1,.02],5.4,.66,3,1.7))
 for(let i=0;i<8;i++){const a=i*TAU/8+.3*chance(i),l=1.5+1.1*chance(i,2);m.tube([[.25*sin(a),1.0,.25*cos(a),.30],[.66*sin(a),.34,.66*cos(a),.24],[1.25*sin(a+.2),.05,1.25*cos(a+.2),.15],[l*sin(a+.35),-.14,l*cos(a+.35),.03]],dye(bark,.85+.2*chance(i,4)),7,7)}
 // A hollow the size of a face, with a candle in it.
 m.at(T(.03,1.55,.52),()=>{m.loft([[-.34,.02],[-.2,.16],[0,.2],[.2,.15],[.32,.02]].map(([y,r])=>[y,r,r*.34]),10,'17131a',-17);candle(m,0,-.2,.05,.16,.05,{c:'d9cdb0'});m.light(0,.1,.6,2.6,.3,'ffb066',.08)})
 for(const [i,p] of tips.slice(0,9).entries()){
  const l=.5+1.1*chance(i,7),[x,y,z]=p;m.tube([[x,y,z,.012],[x+.03,y-l*.5,z,.012],[x,y-l,z,.012]],'8d8069',-1,4)
  if(i%3===2)m.at(T(x,y-l-.02,z),()=>{for(let j=0;j<3;j++)m.face([-.05+.02*j,0,.01*j],[.05+.02*j,0,.01*j],[.07-.03*j,-.55-.2*j,.05],[-.04-.03*j,-.5-.2*j,.05],['8f8a78','2f3c66','6d5a5a'][j],15,.2,1,null,.5)})
  else m.at(chain(T(x,y-l-.29,z),Z(.2*(chance(i,9)-.5))),()=>m.loft([[0,.13],[.02,.145],[.06,.12],[.15,.085],[.23,.07],[.28,.03],[.30,.01]],10,i%3?'8f783f':'5c8478',12))
 }
 for(const [i,p] of tips.slice(9,12).entries())crow(m,p[0],p[1]-.02,p[2],i*2.1,i%2)
 for(let i=0;i<7;i++){const a=i*2.4,q=1.6+1.6*chance(i,3);m.tube([[q*sin(a),.03,q*cos(a),.03],[q*sin(a)+.5*cos(a*2),.05,q*cos(a)+.5*sin(a*2),.02],[q*sin(a)+.95*cos(a*2+.3),.02,q*cos(a)+.95*sin(a*2+.3),.004]],dye(bark,.8),7,4)}
}

// Somebody put the light back in these. They lean the way the hill does.
function lychlamp(m){
 m.at(chain(X(.035),Z(-.055)),()=>{
  for(const [y0,y1,r,k] of [[-.3,.3,.42,.1],[.3,2.05,.25,.09]])for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>masonry(m,-r,r,y0,y1,r-.06,k,dye(rock,.95),{high:.36,wide:.6,seed:i+y1}))
  m.timber(0,.36,0,.88,.13,.88,trim,4,.12);m.timber(0,2.12,0,.72,.16,.72,trim,4,.12);m.timber(0,2.28,0,.9,.16,.9,dye(trim,.92),4,.14)
  for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{m.tube([[0,2.34,.36,.045],[0,2.9,.42,.035],[0,3.42,.30,.04]],dye(iron,.85),13,6);m.loop(0,1.45,.30,.13,.02,'6f6b7c',-17,10)})
  m.loft([[3.36,.42],[3.44,.50],[3.52,.44],[3.86,.10],[3.92,.14],[4.12,.01]],8,dye(iron,.8),13,{phase:PI/8,smooth:false})
  m.loft([[2.36,.10],[2.42,.30],[2.52,.33],[2.56,.27]],10,dye(iron,.9),13);wisp(m,0,2.5,0,.8,.19);m.light(0,2.8,0,8.5,.72,ghost,.05)
 })
 vigil(m,.52,.42,.2,5,2);m.at(T(-.55,0,.4),()=>bones(m,.22,4,2));curtain(m,-.24,.2,2.36,.46,{long:.5,seed:3,c:'cdbf9f'})
}

// Where the way leaves the road. The word in the iron has rusted out.
function lycharch(m){
 for(const s of sides){
  m.at(chain(T(s*3.3,0,0),Z(-s*.03)),()=>{
   for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{masonry(m,-.56,.56,-.4,.5,.46,.12,dye(rock,.9),{high:.42,wide:.7,seed:i});masonry(m,-.44,.44,.5,3.5,.34,.12,rock,{high:.46,wide:.64,seed:i+s*3})})
   m.timber(0,.56,0,1.2,.14,1.2,trim,4,.1);m.timber(0,3.56,0,1.14,.18,1.14,trim,4,.1);m.timber(0,3.74,0,.92,.2,.92,dye(trim,.9),4,.1)
   if(s>0)m.at(chain(T(0,3.82,-.05),S(.92)),()=>mourner(m));else{m.loft([[3.84,.34],[3.98,.36],[4.1,.18],[4.4,.3],[4.66,.26],[4.8,.1]],9,dye(rock,1.05),4);crow(m,.05,4.8,0,1.1,1)}
   m.at(T(-s*.0,1.9,.47),()=>{m.at(T(0,0,-.02),()=>tablet(m,[[-.2,-.26],[.2,-.26],[.25,.14],[.14,.30],[0,.36],[-.14,.30],[-.25,.14]].map(([a,b])=>[a,b,.07]),.1,dye(trim,1.3),{edge:.03,seed:s+4}));m.at(chain(T(0,-.16,.05),S(1.5)),()=>skull(m))})
  })
  hewn(m,[[s*3.86,-.2,0],[s*3.86,1.7,0]],.12,.12,iron,{tex:13,ends:false})
 }
 const span=t=>{const {x,y}=bow(2.95,3.1)(t);return [x,3.1+(y-3.1)*.42,0]}
 for(const [k,w] of [[0,.055],[.42,.04]])m.tube(Array.from({length:23},(_,i)=>{const [x,y]=span(i/11-1);return [x*(1-k*.06),y+k,0,w]}),dye(iron,.85),13,6)
 for(let i=0;i<15;i++){const t=(i+.5)/7.5-1;if([4,11].includes(i))continue;const [x,y]=span(t);m.tube([[x,y,0,.02],[x*.99,y+.42,0,.02],[x*.985,y+.62,0,.026],[x*.98,y+.86,0,.003]],iron,13,5)}
 for(const s of sides)m.tube(Array.from({length:15},(_,i)=>{const a=i*.52,r=.42*(1-i/17);return [s*(2.05-r*cos(a)),3.62+r*sin(a),0,.026]}),iron,13,5)
 links(m,[[0,4.32,0],[0,3.98,0]],.06,7);lantern(m,.0,3.40,0,.5,{reach:7.5,gain:.7})
 creeper(m,-3,-1.2,y=>3.9,.02,dead,{seed:4,n:4,drop:1.0})
 for(const s of sides)vigil(m,s*2.55,.62,.22,5,s+6)
}
function railing(m){
 for(const s of sides)m.at(chain(T(s*2.42,0,0),Z(-s*.04)),()=>{for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>masonry(m,-.2,.2,-.4,1.5,.13,.08,rock,{high:.36,wide:.5,seed:i+s}));m.timber(0,1.56,0,.56,.13,.56,trim,4,.14);m.loft([[1.62,.2],[1.74,.22],[1.98,.02]],4,trim,4,{phase:PI/4,smooth:false})})
 for(const y of [.35,1.18])m.tube([[-2.2,y,0,.028],[-.6,y-.04,.03,.028],[.9,y-.02,.05,.028],[2.2,y,0,.028]],dye(iron,.8),13,6)
 for(let i=0;i<13;i++){
  if([4,9].includes(i))continue
  const x=-2.0+i*.334,b=i===5?.34:i===8?-.2:.03*sin(i*3)
  m.tube([[x,-.1,0,.022],[x,.8,.02,.022],[x+b*.6,1.36,.04+abs(b)*.7,.022],[x+b,1.5,.05+abs(b),.040],[x+b*1.3,1.72,.05+abs(b)*1.2,.002]],dye(iron,.8+.3*chance(i)),13,5)
 }
 creeper(m,-1.9,1.8,1.2,.06,dead,{seed:7,n:5,drop:.8});m.at(T(.5,0,.25),()=>bones(m,.25,4,1))
}

const mound=(m,x,z,seed)=>{const n=16,from=m.v.length;m.loft([[-.08,.50,.96],[.05,.46,.90],[.15,.33,.70],[.19,.12,.4]].map(([y,a,b])=>[y,a,b,x,z+.95]),n,'50473f',1,{shade:(c,j,i)=>dye(c,(.8+.12*j)*(.85+.3*chance(i,j,seed))),warp:([a,y,b],t,j)=>[a+.05*sin(t*3+seed),y*(1+.4*sin(t*4+seed)),b+.06*cos(t*2+seed)]});for(let i=from;i<m.v.length;i+=14){m.v[i+6]=m.v[i]*.7;m.v[i+7]=m.v[i+2]*.7}}
function slabstone(m,x,z,k,seed){
 m.at(chain(T(x,0,z),Y((chance(seed)-.5)*.34),X((chance(seed,2)-.6)*.30),Z((chance(seed,3)-.5)*.34)),()=>{
  const c=dye('7d7a8a',.9+.24*chance(seed,4)),w=.42,h=1.2
  const line=k===0?[[-w,-.3],[w,-.3],[w,h*.66],...Array.from({length:7},(_,j)=>[w*cos(PI*(j+1)/8),h*.66+w*sin(PI*(j+1)/8)]),[-w,h*.66]]:k===1?[[-w,-.3],[w,-.3],[w,h*.72],[w*.62,h*.82],[w*.5,h*1.0],[0,h*1.12],[-w*.5,h*1.0],[-w*.62,h*.82],[-w,h*.72]]:[[-w,-.3],[w,-.3],[w*1.02,h*.34],[w*.55,h*.44],[w*.2,h*.36],[-w*.3,h*.62],[-w*.98,h*.55]]
  tablet(m,line.map(([a,b])=>[a,b,.08]),.20,dye(c,1.75),{edge:.035,seed});if(k<2){tablet(m,line.map(([a,b])=>[a*.80,.1+b*.84,.094]),.03,dye(c,1.25),{edge:.012,seed:seed+1});m.at(chain(T(0,h*.66,.08),S(1.15)),()=>skull(m));for(let i=0;i<3;i++)hewn(m,[[-.2,.52-.12*i,.10],[.22-.09*i,.52-.12*i,.10]],.035,.02,dye(c,.45),{tex:-1,ends:false})}
 })
 mound(m,x,z,seed)
}
function headstones(m){
 for(const [i,[x,z,k]] of [[-1.7,-.6,0],[-.1,-.8,1],[1.6,-.5,2]].entries())slabstone(m,x,z,k,i+3)
 vigil(m,-1.35,.12,.17,4,1);candle(m,.35,.02,-.2,.16,.05,{c:'d9cdb0'});candle(m,.47,.02,-.1,.09,.05,{lit:false,c:'d9cdb0'})
 rubble(m,1.7,.1,.4,6,4,'7d7a8a');m.at(T(1.0,0,1.1),()=>bones(m,.3,5,6));crow(m,-.1,.98+.18,-.78,.7,1)
 m.tube([[2.1,-.1,.6,.05],[2.12,.3,.55,.045],[2.05,.42,.42,.03]],'cbbd9b',-20,6);for(let j=0;j<4;j++)m.tube([[2.05+.03*(j-1.5),.40,.44,.018],[2.03+.07*(j-1.5),.54,.38+.02*(j%2),.015],[2.03+.09*(j-1.5),.60,.28,.004]],'cbbd9b',-20,5)
}
function crosses(m){
 for(const [i,[x,z]] of [[-1.2,-.6],[1.1,-.8]].entries()){
  m.at(chain(T(x,0,z),Y((i-.5)*.24),X(-.05-.09*i),Z(i?.14:-.06)),()=>{
   const c=dye('86838f',1-.08*i);m.loft([[-.2,.50,.34],[.16,.46,.30],[.24,.34,.22]],8,dye(c,.85),4,{power:.4,smooth:false})
   hewn(m,[[0,.2,0],[0,2.0-.1*i,0]],.24,.2,dye(c,1.3),{tex:10,taper:.82});hewn(m,[[-.52,1.42,0],[i?.24:.52,1.42,0]],.22,.18,dye(c,1.3),{tex:10})
   m.tube(Array.from({length:i?15:21},(_,j)=>{const a=(i?.9:0)+j*TAU/20;return [.34*cos(a),1.42+.34*sin(a),0,.055]}),c,-17,6);m.loft([[-.06,.09],[0,.12],[.06,.09]].map(([y,r])=>[1.42+y,r,r,0,.10]),8,dye(c,1.2),-17)
   links(m,[[-.18,1.7,.12],[.0,1.2,.17],[.16,.8,.14]],.05,7)
  });mound(m,x,z,i+8)
 }
 urn(m,-.1,0,-.3,1.2,1);vigil(m,1.6,.0,.2,4,8);m.at(T(-1.75,0,.2),()=>bones(m,.25,4,9))
}
// Two for today. The third is for whoever asks too many questions.
function hearse(m){
 const plank='6a5548',low='4d3d38'
 m.at(T(0,0,-.3),()=>{
  for(const s of sides)hewn(m,[[s*.62,.72,-1.6],[s*.62,.74,1.5],[s*.42,.66,2.6]],.12,.14,low)
  for(let i=0;i<7;i++)hewn(m,[[-.78,.83,-1.45+i*.46],[.78,.83,-1.45+i*.46]],.42,.06,dye(plank,.8+.3*chance(i)),{facing:[0,1,0]})
  hewn(m,[[-.95,.62,-.25],[.95,.62,-.25]],.12,.12,iron,{tex:13});for(const s of sides)m.at(chain(T(s*.92,.62,-.25),Y(PI/2),Z(.3)),()=>wheel(m,.66,{spokes:8,c:plank,rim:low,thick:.1}))
  hewn(m,[[-.42,.66,2.6],[.42,.66,2.6]],.09,.09,low);hewn(m,[[.5,.7,2.2],[.56,-.02,2.3]],.08,.08,low)
  for(const [i,[x,y,z,a]] of [[-.36,.88,-.1,.03],[.38,.88,-.2,-.06],[.02,1.30,-.12,.12]].entries())m.at(chain(T(x,y,z),Y(a)),()=>{
   const c=dye(['7a5f4a','6d584c','845f42'][i],1),line=[[-.17,-1.0],[.17,-1.0],[.30,.42],[.15,.95],[-.15,.95],[-.30,.42]]
   for(const [h0,h1,k,t] of [[0,.30,1,.86],[.30,.37,1.10,1.06]])for(let j=0;j<6;j++){const [a,b]=line[j],[d,e]=line[(j+1)%6];m.face([a*k,h0,-b*k],[a*k,h1,-b*k],[d*k,h1,-e*k],[d*k,h0,-e*k],dye(c,t*(.8+.3*chance(j,i))),6,.6,.2)}
   const top=line.map(([a,b])=>m.vertex([a*1.1,.37,-b*1.1],[0,1,0],[a,b],dye(c,1.1),6));for(let j=2;j<6;j++)m.tri(top[0],top[j-1],top[j])
   hewn(m,[[0,.385,.8],[0,.385,-.6]],.05,.02,'3b3034',{facing:[0,1,0]});hewn(m,[[-.16,.385,-.22],[.16,.385,-.22]],.05,.02,'3b3034',{facing:[0,1,0]})
  })
  for(const z of [-.8,.55])m.tube([[-.74,.86,z,.022],[-.62,1.28,z,.022],[-.2,1.70,z,.022],[.3,1.69,z,.022],[.70,1.24,z,.022],[.76,.86,z,.022]],'a08c68',-14,5)
  m.at(chain(T(-.98,.0,.95),Z(-.16),X(-.06)),()=>{m.tube([[0,.35,0,.028],[0,1.62,0,.026]],plank,6,6);m.loft([[.0,.10,.012],[.12,.15,.02],[.36,.15,.03],[.42,.05,.03]],8,'7a7884',13);hewn(m,[[-.12,1.63,0],[.12,1.63,0]],.045,.045,plank)})
  hewn(m,[[-.62,.8,-1.55],[-.62,2.1,-1.6]],.07,.07,low);hewn(m,[[-.62,2.08,-1.6],[-.62,2.12,-2.0]],.06,.06,low);links(m,[[-.62,2.06,-1.96],[-.62,1.92,-1.96]],.035,7)
  m.at(T(-.62,1.66,-1.96),()=>{m.light(0,0,-.1,5.5,.72,'ffae5c',.04);m.loft([[-.22,.08],[-.18,.13],[.16,.14],[.2,.19],[.32,.05],[.36,.05]],6,iron,13,{smooth:false});m.loft([[-.14,.142],[.12,.150]],6,'e08a34',-2,{smooth:false})})
 })
}
export const tolling={lychgate,colossus:m=>colossus(m,0),faceless:m=>colossus(m,1),firstbell,deadoak,lychlamp,lycharch,railing,headstones,crosses,hearse}
