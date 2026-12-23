// Tollgrave, sculpted from the floor plan the realm walks on. Every hall
// belongs to one trade of the buried company: names, wax, bronze, spades,
// ropes and, at the end, a bell that nobody was ever allowed to ring.
import {Mesh,dye} from '../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI,add,sub,times,norm} from '../render/math.mjs'
import {founder,weeper as mourning,stamp,rest,bones,skull,urn,curtain,puddle,waxfall,rack,banner,links,sagging,fungus,rubble} from './crypt.mjs'
import {hewn as cut,stone as dressed,masonry,panel,quoins,chance,mix,quad,flat} from './masonry.mjs'
import {rug} from './rugs.mjs'
import {sides,oak,walnut,iron,gilt,linen} from './joinery.mjs'
import {vault,halls,passages,spaces,edge,levelOf,rise,walls,fittings,openings,gates,exit} from '../../../shared/world/tollgrave.mjs'
const {sin,cos,abs,min,max,round,ceil,floor,hypot,sqrt,acos}=Math
// Down here the blocks come close to the eye, so their paint is fitted.
const stone=(m,x0,x1,y0,y1,z,proud,c,seed=0,tex=4)=>dressed(m,x0,x1,y0,y1,z,proud,c,seed,tex,true)
const hewn=(m,path,w,d,c,o={})=>cut(m,path,w,d,c,o.tex===4?{...o,fit:true}:o)

const wax='e2cb9c',beam='66523f',flame='ffc861',soot='3a3338',moss='6d8a4d',brass='c98a3c',verdigris='5c9c8a'
// Stone, trim, floor and the colour of the light in every room.
const mood={
 porch:{rock:'9a9cb0',trim:'c0c0d0',slab:'85869a',light:'ffbd78'},
 nave:{rock:'9294ac',trim:'b9bace',slab:'7f819a',light:'ffb76c'},
 chandlery:{rock:'b3a08c',trim:'d4c4a8',slab:'978472',light:'ffc47a'},
 foundry:{rock:'857478',trim:'a8948c',slab:'6c6064',light:'ff9448'},
 garth:{rock:'8b9a94',trim:'aebcb0',slab:'76867e',light:'e4d08c'},
 gallery:{rock:'9e958e',trim:'c4b8aa',slab:'827a78',light:'ffbd78'},
 silence:{rock:'a4aec8',trim:'d2d9ea',slab:'8690ac',light:'8fc4ff'}
}
const parent={stair:'nave',descent:'chandlery',flue:'foundry',sluice:'garth',crossing:'gallery',last:'silence'}
const moodOf=s=>mood[s.id]||mood[parent[s.id]]
const slope=s=>s.from?abs(s.h[0]-s.h[1]):0

export function candle(m,x,y,z,h=.4,r=.07,{lit=true,c=wax,lean=0,plain=false}={}){
 // Hundreds of them stand on shelves. Those are four strokes each.
 if(plain){
  m.loft([[y,r*1.4],[y+.05,r],[y+h,r*.8]].map(([a,b])=>[a,b,b,x,z]),5,c,-1)
  if(lit)m.loft([[y+h+.02,.014],[y+h+.08,.034],[y+h+.2,.003]].map(([a,b])=>[a,b,b,x,z]),4,flame,-2,{cap:false})
  return
 }
 m.loft([[y,r*1.5],[y+.02,r*1.15],[y+h*.4,r],[y+h*.92,r*.96],[y+h,r*.7]].map(([a,b],i)=>[a,b,b,x+lean*i*.02,z]),7,c,-1)
 m.loft([[y+h-.02,.011],[y+h+.05,.009]].map(([a,b])=>[a,b,b,x+lean*.08,z]),4,'2b2022',-1)
 if(lit)tongue(m,x+lean*.08,y+h+.02,z,.2,.034,flame,x*7+z*3)
}
// A tongue of fire that sways on its wick. The blue ones of the last hall
// have no heat in them and burn in their own colour.
function tongue(m,x,y,z,h,r,c='ff9b3c',seed=0){
 const k=seed*2.4,path=[[0,.05],[.05,.52],[.13,.86],[.24,1],[.36,.95],[.5,.74],[.64,.49],[.78,.27],[.9,.11],[1,.008]]
 m.tube(path.map(([t,q])=>[x+r*.5*t*t*sin(k),y+h*t,z+r*.5*t*t*cos(k),r*q]),c,parseInt(c.slice(4),16)>200?-2:-26,h>.3?12:7)
}
// Wax that ran over an edge and set there.
export const drips=(m,x0,x1,y,z,{seed=0,long=.7}={})=>curtain(m,x0,x1,y+.02,z,{long,seed})
function heap(m,x,z,r,n,seed,o={}){
 puddle(m,x,z,r*1.35,seed,{squash:.82});m.loft([[0,r*.86],[.05,r*.78],[.1,r*.5]].map(([y,q])=>[y,q,q*.8,x,z]),13,wax,-18,{warp:([a,b,c],t)=>[a+.1*r*sin(t*3+seed),b,c+.1*r*cos(t*2+seed)]})
 for(let i=0;i<n;i++){
  const a=i*2.4+seed,q=r*.74*sqrt((i+.4)/n)
  candle(m,x+q*sin(a),.04,z+q*.8*cos(a),(.62-.42*q/r)*(.55+.6*chance(i,seed)),.05+.035*chance(i,seed,1),{lit:chance(i,seed,4)>.3,plain:i>2,...o})
 }
}
// A pointed arch in relief, seen from the front with its feet at y.
function ogive(m,w,y,h,z,c,{thick=.2,proud=.16,n=7}={}){
 for(const s of sides){
  const path=Array.from({length:n+1},(_,i)=>{const k=i/n;return [s*w/2*cos(k*PI/2)**.72,y+h*sin(k*PI/2),z]})
  for(let i=0;i<n;i++){
   const a=path[i],b=path[i+1],out=norm([-(b[1]-a[1])*s*-1,(b[0]-a[0])*s*-1,0])
   const p=[a,b,add(b,times(out,thick)),add(a,times(out,thick))]
   const tone=dye(c,.9+.2*chance(i,w,s)),f=p.map(v=>[v[0],v[1],z+proud])
   const face=s>0?f:[f[1],f[0],f[3],f[2]]
   m.face(...face,tone,4,.35,.3,[0,0,1])
   for(let j=0;j<4;j++){const k=(j+1)%4,base=face.map(v=>[v[0],v[1],z-.05]);m.face(base[j],base[k],face[k],face[j],dye(tone,[.6,.8,1.22,.8][j]),4,.3,.1)}
  }
 }
}
function pilaster(m,x,h,p,seed,{w=.62,d=.42,foot=0}={}){
 m.at(T(x,0,0),()=>{
  stone(m,-w*.72,w*.72,foot-.2,.34,.02,d+.16,dye(p.trim,.86),seed)
  stone(m,-w*.62,w*.62,.34,.62,.02,d+.07,p.trim,seed+1)
  const n=max(3,round((h-1.5)/.86))
  for(let i=0;i<n;i++)stone(m,-w/2,w/2,mix(.62,h-.62,i/n)+.012,mix(.62,h-.62,(i+1)/n)-.012,.02,d,dye(p.trim,.84+.14*chance(i,seed)),seed+i)
  for(const [i,[k,o]] of [[.58,.05],[.36,.13],[.16,.22]].entries())stone(m,-w/2-o*.7,w/2+o*.7,h-k-.03,h-k+.17,.02,d+o,dye(p.trim,1+.05*i),seed+i+7)
 })
}
// What a trade leaves on its walls, between two pilasters of a bay.
const dress={
 porch(m,w,h,p,i){
  ogive(m,w*.66,2.2,2.6,.06,p.trim)
  for(let j=0;j<4;j++)stone(m,-w*.24,w*.24,1.02+j*.33,1.3+j*.33,.03,.07,dye(p.trim,.76+.1*chance(i,j)),i+j)
 },
 // The Hall of Names. Tablets up to the arches, some with a light.
 nave(m,w,h,p,i){
  ogive(m,w*.76,3.1,2.9,.05,p.trim)
  for(let r=0;r<3;r++)for(let k=0;k<3;k++){
   const x=(k-1)*w*.235,y=.86+r*.98,tone=dye('6b687c',.9+.35*chance(i,r,k))
   if(chance(i*3+r,k)>.12){
    stone(m,x-w*.1,x+w*.1,y,y+.8,.03,.1,tone,i+r*3+k)
    for(let q=0;q<4;q++){const l=w*(.05+.028*chance(i,r*4+q,k));m.timber(x,y+.62-q*.14,.162,l*2,.03,.012,dye(p.trim,.62),-1,0)}
   }else{
    m.face([x-w*.09,y,.05],[x+w*.09,y,.05],[x+w*.09,y+.78,.05],[x-w*.09,y+.78,.05],'1c1a26',-1)
    for(let q=0;q<3;q++)candle(m,x-.12+q*.12,y+.01,.13,.16+.18*chance(i,q),.045,{plain:true})
   }
  }
 },
 // Tongs, ladles and patterns for bells that were never cast.
 foundry(m,w,h,p,i){
  if(i%3===0){
   for(let k=0;k<5;k++){const x=(k-2)*w*.15,l=1.1+.7*chance(i,k);hewn(m,[[x,3.6,.12],[x+.03,3.6-l,.14]],.07,.05,iron,{tex:13});k%2?m.loop(x+.03,3.6-l-.13,.14,.13,.03,iron,13,10):m.loft([[3.6-l-.28,.06],[3.6-l-.2,.17],[3.6-l-.02,.19]].map(([y,r])=>[y,r,r,x+.03,.2]),9,iron,13)}
   hewn(m,[[-w*.4,3.66,.1],[w*.4,3.66,.1]],.16,.14,walnut)
  }else if(i%3===1){
   m.at(T(0,2.6,.1),()=>m.relief([[-.8,-1.1],[.8,-1.1],[.86,-.9],[.62,-.5],[.5,.3],[.36,.72],[0,.86],[-.36,.72],[-.5,.3],[-.62,-.5],[-.86,-.9]].map(([x,y])=>[x,y,.1]),.16,'6d4a3a',6))
   for(const y of [1.76,2.2,2.95])m.timber(0,y,.2,1.36-(y-1.76)*.42,.05,.04,'e8d9b8',-1,0)
  }else for(let k=0;k<4;k++){const x=(k-1.5)*w*.19;m.tube([[x,h*.2,.16,.11],[x,h*.78,.16,.11]],'7a4b38',12,8);for(const y of [.26,.5,.74])m.loft([[h*y-.07,.16],[h*y+.07,.16]].map(([a,b])=>[a,b,b,x,.16]),8,iron,13)}
 },
 // The ground outside grows in.
 garth(m,w,h,p,i){
  ogive(m,w*.74,2.7,2.7,.05,p.trim)
  for(let k=0;k<4;k++){
   const x=(chance(i,k)-.5)*w*.8,y=h*(.55+.4*chance(i,k,2)),l=h*(.35+.35*chance(i,k,3)),path=Array.from({length:6},(_,j)=>[x+.4*sin(j*1.3+k+i)*j/5,y-l*j/5,.12+.05*sin(j+k),.07*(1-j/6)+.012])
   m.tube(path,'544b3c',7,6)
   for(let j=1;j<5;j++)m.loft([[-.05,.02],[.02,.2],[.1,.1]].map(([a,r])=>[path[j][1]+a,r*(.7+.6*chance(j,k)),r*.55,path[j][0],.16]),6,dye(moss,.8+.4*chance(j,k,i)),3)
  }
  if(i%2)for(const s of sides)m.at(chain(T(s*w*.2,.9,.12),Z(s*.16)),()=>{hewn(m,[[0,-.9,0],[0,1.2,0]],.08,.07,oak);m.relief([[-.2,-1.25],[.2,-1.25],[.17,-.72],[-.17,-.72]].map(([x,y])=>[x,y,.05]),.05,iron,13)})
 },
 // Coils, pulleys and the ropes of seven ringers.
 gallery(m,w,h,p,i){
  hewn(m,[[-w*.42,3.9,.14],[w*.42,3.9,.14]],.2,.2,beam)
  for(let k=0;k<3;k++){
   const x=(k-1)*w*.27,r=.34+.08*chance(i,k)
   m.loft([[3.78,.05],[3.84,.05]].map(([y,q])=>[y,q,q,x,.3]),6,iron,13)
   for(let j=0;j<4;j++)m.loop(x+.03*(chance(j,i,k)-.5),3.2+.035*j,.24+.045*j,r,.055,dye('cba46a',.84+.2*chance(i,j,k)),14,14,1.62)
   if(chance(i,k)>.4){m.tube([[x,2.5,.26,.05],[x+.06,1.6,.24,.05],[x-.04,.8,.26,.05]],'cba46a',14,6);m.loft([[.42,.02],[.5,.09],[.85,.1],[1,.03]].map(([y,q])=>[y,q,q,x-.04,.26]),8,['a8322f','2f5d8c','c99a34'][(i+k)%3],10)}
  }
 },
 silence(m,w,h,p,i){
  ogive(m,w*.84,3.9,3.6,.05,p.trim,{thick:.26})
  ogive(m,w*.62,3.6,2.6,.03,dye(p.trim,.9))
  // The inscription they hoped would be enough.
  for(let r=0;r<4;r++)for(let k=0;k<5;k++){
   if(chance(i*5+r,k)<.16)continue
   const x=(k-2)*w*.105,y=1.62+r*.52,ink=dye('3d7fb4',.55+.6*chance(k,r,i)),tilt=.5+.5*chance(i,k,r)
   m.timber(x,y,.075,.03,.3,.016,ink,-2,0)
   for(let q=0;q<2;q++)if(chance(r,k,i*2+q)>.25)m.at(chain(T(x+(q?-.055:.055),y+(q?-.07:.08),.075),Z((q?1:-1)*tilt)),()=>m.timber(0,0,0,.026,.16,.016,ink,-2,0))
  }
 }
}
const passageDress=(m,w,h,p,i)=>{if(i%2)ogive(m,w*.6,1.5,1.5,.04,p.trim,{thick:.14})}

// A niche: `w` wide from the sill up to `spring`, under a pointed head.
const head=(w,spring,rise)=>x=>spring+rise*sin(acos(min(1,(2*abs(x)/w)**(1/.72))))
const nook=(w,sill,spring,rise,d,fill,o={})=>({x:0,w,sill,spring,rise,d,fill,over:rise?head(w,spring,rise):()=>spring,...o})
// Shelves for the dead, one above the other.
const graves=(w,seed,n=3)=>Array.from({length:n},(_,r)=>nook(w,.62+r*1.32,1.40+r*1.32,0,.92,m=>rest(m,w,.92,seed*5+r*3)))
const nooks={
 porch:(i,k,w)=>i===1?[nook(2.1,.42,2.55,1.25,1,m=>{founderAt(m,k);})]:graves(min(w*.7,2.3),i+k*3),
 nave:(i,k,w)=>i%5===2?[nook(2.2,.42,2.7,1.3,1.05,m=>founderAt(m,i+k))]:i%5===0||i%5===4?graves(min(w*.74,2.7),i*3+k):null,
 // Shelves that sag under two hundred years of candles.
 chandlery:(i,k,w)=>[nook(w*.82,.86,4.1,1.2,.62,m=>shelves(m,w*.82,i+k*5))],
 foundry:(i,k)=>i%4===3?[nook(1.5,.62,1.5,.62,.8,m=>coals(m,1.5,.8,i+k))]:null,
 garth:(i,k)=>i%3===1?[nook(1.7,.5,2.1,.95,.8,m=>{rest(m,1.5,.8,i+k*7);candle(m,-.6,0,-.2,.3,.055);candle(m,.62,0,-.24,.2,.05);drips(m,-.8,-.3,.0,.02,{seed:i,long:.5})})]:null,
 gallery:(i,k)=>i%3===2?[nook(1.9,.62,2.6,1.1,.95,m=>mute(m,i+k,.50))]:null,
 silence:(i,k)=>i===1?[nook(1.9,1.0,3.5,1.6,1,m=>mute(m,i+k,.55))]:null
}
const company=['hammer','bell','spade','taper']
// A founder on his block, with a light at his feet.
function founderAt(m,i){
 stone(m,-.74,.74,-.02,.24,-.92,.84,'8e8d9e',i);m.at(chain(T(0,.22,-.52),Y(.12*(i%3-1))),()=>founder(m,company[i%4]))
 for(const [x,h] of [[-.82,.22],[-.68,.14],[.78,.18]])candle(m,x,0,-.12+.1*x*x,h,.05)
 curtain(m,-.95,-.5,.01,.02,{long:.42,seed:i});m.light(-.4,.8,.75,4.8,.44,'ffb469',.07)
}
// One of the peal that was taken down. Nobody has touched its rope since.
function mute(m,i,s){
 hewn(m,[[-1.0,2.42,-.5],[1.0,2.42,-.5]],.2,.2,beam,{facing:[0,1,0]});for(const q of sides)m.loft([[2.2,.05],[2.5,.05]].map(([y,r])=>[y,r,r,q*.13,-.5]),6,iron,13)
 m.at(chain(T(0,2.42-2.28*s,-.5),Y(i*1.3),S(s)),()=>stamp(m,'mute',q=>bellOf(q)))
 m.tube([[.05,2.42-2*s,-.5,.022],[.1,.5,-.44,.022],[.16,.1,-.34,.024],[.42,.02,-.3,.022]],'cba46a',14,6)
}
function shelves(m,w,seed){
 for(const [r,y] of [0,1.12,2.24].entries()){
  const a=w*.5-(r===2?.12:.0),q=y+.02
  if(r)hewn(m,[[-a,q,-.24],[0,q-.05,-.24],[a,q,-.24]],.50,.10,walnut,{facing:[0,1,0]})
  for(let k=0;k<11;k++){const h=.14+.50*chance(seed*7+r,k)**1.4;candle(m,mix(-a+.14,a-.14,(k+.5)/11)+.05*(chance(k,seed)-.5),q+(r?.05:0),-.22+.20*(chance(k,seed,r)-.5),h,.040+.045*chance(k,seed,2),{plain:true,lit:chance(k,seed*3+r,5)>.46,c:chance(k,seed,6)>.88?'b85a4e':wax})}
  curtain(m,-a+.02,a-.02,q+.035,r?.02:.03,{seed:seed*5+r,long:r?.78:.62})
 }
 if(seed%2)m.light(0,1.9,.35,6.4,.58,'ffb964',.05)
}
function coals(m,w,d,seed){
 for(let i=0;i<30;i++){const x=(chance(i,seed)-.5)*w*.84,z=-d*(.2+.65*chance(i,seed,1)),r=.07+.07*chance(i,seed,2),hot=chance(i,seed,3)>.42;m.loft([[-.03,r],[r*.5,r*.9],[r*1.1,r*.35]].map(([y,q])=>[y+.05*(1-abs(x)/w*2),q,q*.8,x,z]),6,hot?i%3?'ff6a22':'ffa040':'2a2226',hot?-2:4,{smooth:false})}
 for(let j=0;j<4;j++)tongue(m,(j-1.5)*.24,.08,-d*.5,.34+.16*(j%2),.075,j%2?'ffbc58':'e8641c',j+seed)
 m.light(0,.5,.3,5.6,.62,'ff9650',.10)
}
// One side of a room from x0 to x1, facing its floor. `level` gives the
// height of the floor along it, so walls follow a stair down.
const shading=[[-.5,.46],[.02,.5],[.5,.72],[1.2,.92],[2.4,1],[4.2,.92],[6,.76],[9.4,.55]]
const tint=y=>{let i=1;while(i<shading.length-1&&y>shading[i][0])i++;const [a,b]=shading[i-1],[c,d]=shading[i];return mix(b,d,min(1,max(0,(y-a)/(c-a))))}
function side(m,s,p,length,x0,x1,seed,level,k){
 const h=s.spring,bay=length/max(1,round(length/(s.from?3.4:4.5))),n=round(length/bay)
 const low=min(level(x0),level(x1)),high=h+max(level(x0),level(x1)),holes=[],dressed=[]
 for(let i=0;i<n;i++){
  const x=i*bay
  if(!(x>x0-.2&&x+bay<x1+.2))continue
  const own=s.from?null:nooks[s.id]?.(i,k,bay-.7,n)
  if(own)holes.push(...own.map(o=>({...o,x:x+bay/2})));else dressed.push(i)
 }
 // The wall itself, painted darker towards the floor and the vault, with the
 // niches cut out of it column by column.
 const cuts=new Set(Array.from({length:max(1,ceil((x1-x0)/1.5))+1},(_,i)=>+mix(x0,x1,i/max(1,ceil((x1-x0)/1.5))).toFixed(3)))
 for(const o of holes)for(let i=0;i<=(o.rise?16:2);i++)cuts.add(+(o.x+o.w*(i/(o.rise?16:2)-.5)).toFixed(3))
 const xs=[...cuts].sort((a,b)=>a-b)
 const skin=(a,b,lo,hi)=>{
  const c=max(1,ceil((max(hi(a),hi(b))-min(lo(a),lo(b)))/1.3))
  for(let j=0;j<c;j++){
   const y=(x,t)=>mix(lo(x),hi(x),t),q=[[a,y(a,j/c)],[b,y(b,j/c)],[b,y(b,(j+1)/c)],[a,y(a,(j+1)/c)]].map(([x,y])=>[x,y,0])
   if(q[2][1]-q[1][1]<.004&&q[3][1]-q[0][1]<.004)continue
   const wild=.95+.1*chance(a,j,seed)
   quad(m,q.map(([x,y,z])=>[x,y+level(x),z]),[0,0,1],q.map(([x,y])=>[x*.29,-y*.29]),q.map(([,y])=>dye(p.rock,tint(y)*wild)),4)
  }
 }
 for(let i=1;i<xs.length;i++){
  const a=xs[i-1],b=xs[i],mid=(a+b)/2,here=holes.filter(o=>abs(mid-o.x)<o.w/2).sort((q,r)=>q.sill-r.sill)
  let from=()=>-.5
  for(const o of here){skin(a,b,from,()=>o.sill);from=x=>o.over(x-o.x)}
  skin(a,b,from,()=>h)
 }
 for(const [i,o] of holes.entries())m.at(T(o.x,0,0),()=>recess(m,o,p,seed+i*7))
 // Dressed stone all over it, laid round the niches.
 if(!s.from){
  ashlar(m,x0+.02,x1-.02,.02,.9,.09,dye(p.rock,.9),holes,{high:.44,wide:1.15,seed})
  ashlar(m,x0+.02,x1-.02,1.12,h-.34,.05,dye(p.rock,.98),holes,{high:.56,wide:1.25,seed:seed+3,keep:.86})
 }
 const course=(y,w,d,step)=>{for(let i=0,c=max(1,round((x1-x0)/step));i<c;i++){
  const a=mix(x0,x1,i/c),b=mix(x0,x1,(i+1)/c),r=y<2&&holes.some(o=>o.sill<y+.1&&o.over(0)>y&&o.x+o.w/2+.2>a&&o.x-o.w/2-.2<b)
  if(!r)hewn(m,[[a+.01,level(a)+y,d/2-.06],[b-.01,level(b)+y,d/2-.06]],w,d,dye(p.trim,.86+.14*chance(i,seed,y)),{tex:4,facing:[0,0,1],seed:i})
 }}
 course(h-.14,.34,.32,2.4);if(!s.from)course(1,.2,.2,1.2)
 for(let i=0;i<=n;i++){
  const x=i*bay
  if(x>x0-.1&&x<x1+.1&&i>0&&i<n)m.at(T(0,level(x),0),()=>pilaster(m,x,h,p,seed+i,s.from?{w:.44,d:.26}:{}))
  if(dressed.includes(i))m.at(T(x+bay/2,level(x+bay/2),0),()=>(dress[s.id]||passageDress)(m,bay-.7,h,p,i+seed))
 }
 return {bay,n,low,high}
}
// Courses of cut stone that stop at the frame of every niche.
function ashlar(m,x0,x1,y0,y1,proud,c,holes,{high,wide,seed,keep=1}){
 const rows=max(1,round((y1-y0)/high)),gap=.014
 for(let j=0;j<rows;j++){
  const a=mix(y0,y1,j/rows),b=mix(y0,y1,(j+1)/rows)
  const gaps=holes.filter(o=>b>o.sill-.12&&a<o.over(0)+.22).map(o=>{let w=o.w/2;if(o.rise)while(w>0&&o.over(w)+.2<a)w-=.05;return [o.x-w-.20,o.x+w+.20]}).sort((p,q)=>p[0]-q[0])
  let x=x0
  for(const [l,r] of [...gaps,[x1,x1]]){
   for(let i=0;x<l-.02;i++){
    let to=x+wide*(.62+.86*chance(i*1.7+seed,j*3.1,x))
    if(l-to<wide*.42)to=l
    if(keep===1||chance(i+x,j,seed+7)<keep)stone(m,x+gap,to-gap,a+gap,b-gap,0,proud*(.7+.6*chance(i,j,seed)),dye(c,tint((a+b)/2)*1.06),seed+j)
    x=to
   }
   x=max(x,r)
  }
 }
}
// The inside of a niche and the stones that frame it.
function recess(m,o,p,seed){
 const a=o.w/2,n=o.rise?14:2,over=Array.from({length:n+1},(_,i)=>{const x=mix(-a,a,i/n);return [x,o.over(x)]}),loop=[[-a,o.sill],...over,[a,o.sill]]
 for(let i=0;i<loop.length;i++){
  const [x,y]=loop[i],[u,v]=loop[(i+1)%loop.length],l=hypot(u-x,v-y)
  if(l<.004)continue
  const n_=[(v-y)/l,-(u-x)/l,0],sill=i===loop.length-1,q=[[x,y,.02],[u,v,.02],[u,v,-o.d],[x,y,-o.d]],w=flat(...q),turned=w[0]*n_[0]+w[1]*n_[1]>0
  const t=sill?[1.05,1.05,.5,.5]:[.7,.7,.3,.3],use=turned?[0,1,2,3]:[1,0,3,2]
  quad(m,use.map(j=>q[j]),n_,use.map(j=>[[0,0],[l*.3,0],[l*.3,o.d*.3],[0,o.d*.3]][j]),use.map(j=>dye(p.rock,t[j])),4)
 }
 const top=o.over(0)
 masonry(m,-a-.05,a+.05,o.sill-.05,top+.05,-o.d,.05,dye(p.rock,.56),{high:.42,wide:.8,seed})
 if(o.rise){
  m.at(T(0,0,0),()=>ogive(m,o.w,o.spring,o.rise,.03,p.trim,{thick:.26,proud:.16,n:8}))
  for(const s of sides)for(let i=0,c=max(1,round((o.spring-o.sill)/.52));i<c;i++){const l=.24+.1*(i%2);stone(m,s>0?a-.02:-a-l,s>0?a+l:-a+.02,mix(o.sill,o.spring,i/c)+.01,mix(o.sill,o.spring,(i+1)/c)-.01,.0,.17,dye(p.trim,.84+.2*chance(i,seed,s)),seed+i)}
 }else{
  stone(m,-a-.16,a+.16,top-.02,top+.20,.0,.14,dye(p.trim,.92),seed)
  for(let q=0;q<3;q++)m.timber((q-1)*.34,o.sill-.11,.135,.2+.08*chance(q,seed),.028,.012,dye(p.trim,.5),-1,0)
 }
 stone(m,-a-.16,a+.16,o.sill-.20,o.sill+.0,.0,.13,dye(p.trim,1.0),seed+3)
 m.at(T(0,o.sill,0),()=>o.fill(m))
}
// Everything of a hall that is not overhead.
export function shell(s){
 const m=new Mesh(),p=moodOf(s),[u0,v0]=middle(s),base=s.from?0:s.h
 for(const [k,[a,b]] of s.shape.entries()){
  const [c,d]=s.shape[(k+1)%s.shape.length],l=hypot(c-a,d-b),nu=(d-b)/l,nv=-(c-a)/l
  const frame=chain(T(a-u0,0,b-v0),Y(Math.atan2(-nu,-nv)))
  const level=x=>s.from?levelOf(s,a+(c-a)*x/l,b+(d-b)*x/l):0
  for(const w of walls)if(w.space===s.id&&abs(w.normal[0]-nu)+abs(w.normal[1]-nv)<1e-6&&abs((w.from[0]-a)*nu+(w.from[1]-b)*nv)<.1){
   const x0=hypot(w.from[0]-a,w.from[1]-b),x1=hypot(w.to[0]-a,w.to[1]-b)
   m.at(frame,()=>side(m,s,p,l,x0,x1,k*31+s.id.length,level,k))
  }
  // A quarter shaft in every corner carries the ribs.
  if(!s.from)m.at(T(a-u0,0,b-v0),()=>{
   const [q,r]=s.shape[(k+s.shape.length-1)%s.shape.length],h=s.spring
   if(open(s,a,b))return
   m.loft([[-.2,.64],[.3,.62],[.42,.50],[.6,.44]],12,dye(p.trim,.9),4,{u:2,v:.4,smooth:false})
   const c=max(3,round((h-1.2)/.92))
   for(let i=0;i<c;i++){const y=mix(.6,h-.62,i/c),t=mix(.6,h-.62,(i+1)/c);m.loft([[y+.01,.395],[y+.05,.425],[t-.05,.42],[t-.01,.39]],14,dye(p.trim,.84+.2*chance(i,k,s.id.length)),4,{u:1.8,v:.42})}
   m.loft([[h-.62,.44],[h-.5,.52],[h-.26,.56],[h-.1,.72],[h+.05,.72]],12,dye(p.trim,1.04),4,{u:2,v:.4,smooth:false})
  })
 }
 for(const o of s.from?[]:passages)lintel(m,s,o,p,u0,v0)
 floorOfHall(m,s,p,u0,v0)
 extras[s.id]?.(m,s,p,u0,v0)
 lamps(m,s,p,u0,v0)
 return m
}
const open=(s,u,v)=>spaces.some(o=>o!==s&&edge(o.shape,u,v)<.3)
const middle=s=>s.at||[(s.from[0]+s.to[0])/2,(s.from[1]+s.to[1])/2]
export const origin=s=>{const [u,v]=middle(s);return {x:vault.x+u,z:vault.z+v,y:s.from?0:s.h}}
// The wall over a passage, cut to the curve of the vault behind it.
function lintel(m,s,o,p,u0,v0){
 for(const [k,end] of [o.from,o.to].entries()){
  if(abs(edge(s.shape,...end))>.4)continue
  const far=k?o.from:o.to,dir=norm([end[0]-far[0],0,end[1]-far[1]])
  const half=min(...[0,1].map(i=>{const list=o.shape.map(q=>q[i]);return (max(...list)-min(...list))/2}).filter((_,i)=>abs(i?dir[2]:dir[0])<.5))
  m.at(chain(T(end[0]-u0,0,end[1]-v0),Y(Math.atan2(dir[0],dir[2]))),()=>{
   const n=16,y=x=>rise(o,half-abs(x)),z=0
   for(let i=0;i<n;i++){
    const a=mix(-half,half,i/n),b=mix(-half,half,(i+1)/n),q=[[a,y(a),z],[b,y(b),z],[b,s.spring,z],[a,s.spring,z]]
    quad(m,q,[0,0,1],q.map(([x,y])=>[x*.29,-y*.29]),[.7,.7,.62,.62].map(t=>dye(p.rock,t*1.15)),4)
    // A thick reveal keeps the edge from looking like paper.
    const r=[[a,y(a),z],[b,y(b),z],[b,y(b),z-1.2],[a,y(a),z-1.2]]
    quad(m,[r[3],r[2],r[1],r[0]],norm([-(a+b)*.1,-1,0]),[[0,0],[.3,0],[.3,.4],[0,.4]],[dye(p.rock,.5)],4)
   }
   // Voussoirs, with a carved keystone.
   for(let i=0;i<13;i++){
    const t=(i+.5)/13,x=mix(-half-.05,half+.05,t),yy=y(min(half,max(-half,x))),lean=Math.atan2(x,2.6)
    m.at(chain(T(x,yy+.2,.02),Z(-lean)),()=>stone(m,-.23,.23,-.2,.36+(i===6?.24:0),.0,.24+(i===6?.12:0),dye(p.trim,.9+.18*chance(i,half)),i))
   }
   for(const sgn of sides)for(let i=0;i<5;i++)stone(m,sgn>0?half-.03:-half-.4-.1*(i%2),sgn>0?half+.4+.1*(i%2):-half+.03,.02+i*o.spring/5,(i+1)*o.spring/5-.02,.0,.26,dye(p.trim,.86+.16*chance(i,sgn)),i)
   for(let i=0;i<4;i++)hewn(m,[[mix(-half,half,i/4)+.01,s.spring-.14,.1],[mix(-half,half,(i+1)/4)-.01,s.spring-.14,.1]],.34,.32,dye(p.trim,.95),{tex:4,facing:[0,0,1],seed:i})
  })
 }
}
// Flagstones, cut to the walls. A round hall is laid in rings.
function clip(poly,shape){
 for(let i=0;i<shape.length&&poly.length;i++){
  const [a,b]=shape[i],[c,d]=shape[(i+1)%shape.length],out=[]
  const f=([u,v])=>(u-a)*(d-b)-(v-b)*(c-a)
  for(let j=0;j<poly.length;j++){
   const p=poly[j],q=poly[(j+1)%poly.length],x=f(p),y=f(q)
   if(x<=0)out.push(p)
   if(x*y<0){const t=x/(x-y);out.push([mix(p[0],q[0],t),mix(p[1],q[1],t)])}
  }
  poly=out
 }
 return poly
}
function slab(m,poly,s,u0,v0,tone,seed){
 if(poly.length<3)return
 const c=times(poly.reduce(([a,b],[u,v])=>[a+u,b+v,0],[0,0,0]),1/poly.length),k=.965
 const top=poly.map(([u,v])=>[mix(c[0],u,k),mix(c[1],v,k)])
 const y=(u,v)=>s.from?levelOf(s,u,v):0,wob=.012*(chance(seed,1)-.5)
 const put=(q,h,n,c_)=>m.vertex([q[0]-u0,y(...q)+h,q[1]-v0],n,[q[0]*.27+chance(seed),q[1]*.27+chance(seed,2)],c_,4)
 const ids=top.map(q=>put(q,.004+wob,[0,1,0],tone)),rim=poly.map(q=>put(q,-.045,[0,1,0],dye(tone,.42)))
 // Corners run clockwise on a map, which is upwards here.
 for(let i=2;i<ids.length;i++)m.tri(ids[0],ids[i],ids[i-1])
 for(let i=0;i<ids.length;i++){const j=(i+1)%ids.length;m.tri(rim[i],ids[j],rim[j]);m.tri(rim[i],ids[i],ids[j])}
}
function floorOfHall(m,s,p,u0,v0){
 const us=s.shape.map(q=>q[0]),vs=s.shape.map(q=>q[1]),[a,b,c,d]=[min(...us),max(...us),min(...vs),max(...vs)]
 if(s.from&&slope(s)){steps(m,s,p,u0,v0);return}
 // Grout under the slabs, so no joint opens on the dark.
 const base=s.shape.map(([u,v])=>m.vertex([u-u0,-.055,v-v0],[0,1,0],[u*.27,v*.27],dye(p.slab,.4),4))
 for(let i=2;i<base.length;i++)m.tri(base[0],base[i],base[i-1])
 if(['silence','chandlery'].includes(s.id)){
  const [cu,cv]=s.at,R=hypot(b-a,d-c)/2+1
  for(let r=0,i=0;r<R;i++){
   const w=i?1.55+.3*(i%3):2.2,n=i?max(8,round(TAU*(r+w/2)/2.05)):8,special=i%4===3
   for(let k=0;k<n;k++){
    const at=(q,t)=>[cu+q*sin(t),cv-q*cos(t)],t0=k*TAU/n+i*.4,t1=(k+1)*TAU/n+i*.4,poly=[at(r+w,t0),at(r+w,t1),...(r?[at(r,t1),at(r,t0)]:[[cu,cv]])]
    slab(m,clip(poly,s.shape),s,u0,v0,dye(special?p.trim:p.slab,(special?.78:.86)+.26*chance(k,i,s.id.length)),k+i*61)
   }
   r+=w
  }
  return
 }
 const w=s.id==='foundry'?1.25:1.9,h=s.id==='foundry'?.8:1.35
 for(let v=c,j=0;v<d;v+=h,j++)for(let u=a-(j%2)*w*.5,i=0;u<b;i++){
  const l=w*(.8+.42*chance(i,j,s.id.length)),aisle=s.id==='nave'&&abs(u+l/2-u0)<2.1
   const rim=edge(s.shape,min(max(u+l/2,a),b),v+h/2)>-1.5
   slab(m,clip([[u,v],[u+l,v],[u+l,v+h],[u,v+h]],s.shape),s,u0,v0,dye(aisle?p.trim:p.slab,(aisle?.76:rim?.58:.84)+.28*chance(i,j)),i+j*53)
  u+=l
 }
}
// A stair. The realm walks a smooth ramp just under the edges.
function steps(m,s,p,u0,v0){
 const [a,b]=s.from,[c,d]=s.to,l=hypot(c-a,d-b),dir=[(c-a)/l,(d-b)/l],side_=[-dir[1],dir[0]]
 const n=round(slope(s)/.2),half=3.02+(s.id==='last'?.5:0),down=s.h[1]<s.h[0]
 for(let i=0;i<n;i++){
  const t0=i/n*l,t1=(i+1)/n*l,y=mix(s.h[0],s.h[1],(i+.5)/n)
  for(let k=0;k<3;k++){
   const x0=mix(-half,half,k/3)+.01,x1=mix(-half,half,(k+1)/3)-.01,tone=dye(p.slab,.86+.24*chance(i,k,l))
   const at=(t,x,h)=>[a+dir[0]*t+side_[0]*x-u0,h,b+dir[1]*t+side_[1]*x-v0]
   const q=[at(t0,x0,y),at(t0,x1,y),at(t1,x1,y),at(t1,x0,y)]
   quad(m,flat(...q)[1]>0?q:q.reverse(),[0,1,0],[[0,0],[.5,0],[.5,.2],[0,.2]],[dye(tone,1.08)],4)
   const e=down?t1:t0,r=[at(e,x0,y-.24),at(e,x1,y-.24),at(e,x1,y),at(e,x0,y)],out=[dir[0]*(down?1:-1),0,dir[1]*(down?1:-1)],nn=flat(...r)
   quad(m,nn[0]*out[0]+nn[2]*out[2]>0?r:r.reverse(),out,[[0,.12],[.5,.12],[.5,0],[0,0]],[dye(tone,.55),dye(tone,.55),dye(tone,.8),dye(tone,.8)],4)
  }
 }
 for(const [e,y] of [[0,s.h[0]],[l,s.h[1]]]){const o=e?1:-1,at=(t,x)=>[a+dir[0]*t+side_[0]*x-u0,y-.012,b+dir[1]*t+side_[1]*x-v0],q=[at(e,-half),at(e,half),at(e+o*.5,half),at(e+o*.5,-half)];quad(m,flat(...q)[1]>0?q:q.reverse(),[0,1,0],[[0,0],[.5,0],[.5,.2],[0,.2]],[dye(p.slab,.9)],4)}
}
// Vaulting: a curved shell between ribs that stand on the pilasters.
export function overhead(s){
 const m=new Mesh(),p=moodOf(s),[u0,v0]=middle(s),n=s.shape.length
 const lines=s.shape.map(([a,b],i)=>{const [c,d]=s.shape[(i+1)%n],l=hypot(c-a,d-b);return {n:[(d-b)/l,-(c-a)/l],k:((d-b)*a-(c-a)*b)/l}})
 const corner=(i,d)=>{
  const p_=lines[(i+n-1)%n],q=lines[i],det=p_.n[0]*q.n[1]-p_.n[1]*q.n[0],e=p_.k-d,f=q.k-d
  return [(e*q.n[1]-f*p_.n[1])/det,(p_.n[0]*f-q.n[0]*e)/det]
 }
 const rows=s.from?5:9,depth=j=>s.reach*(1-cos(j/rows*PI/2))*.999
 const y=(u,v,d)=>rise(s,d)+(s.from?levelOf(s,u,v):0)
 const place=([u,v],d)=>[u-u0,y(u,v,d),v-v0]
 // A passage is open at both ends, so only its long sides curve.
 const runs=s.from?lines.map((l,i)=>i).filter(i=>{const [a,b]=s.shape[i],[c,d]=s.shape[(i+1)%n],[e,f]=[s.to[0]-s.from[0],s.to[1]-s.from[1]];return abs((c-a)*e+(d-b)*f)>.5*hypot(c-a,d-b)*hypot(e,f)}):lines.map((l,i)=>i)
 const ring=(i,d)=>s.from?[0,1].map(k=>{const q=s.shape[(i+k)%n];return [q[0]-lines[i].n[0]*d,q[1]-lines[i].n[1]*d]}):[corner(i,d),corner((i+1)%n,d)]
 const rib=(path,w,c)=>{
  // Ribs are carved from single stones, so their joints follow the curve.
  for(let j=0;j<path.length-1;j++)hewn(m,[path[j],path[j+1]],w,w*1.15,dye(c,.92+.16*chance(j,path[0][0])),{tex:4,facing:[0,1,0],ends:false,seed:j})
 }
 for(const i of runs){
  const l=hypot(s.shape[(i+1)%n][0]-s.shape[i][0],s.shape[(i+1)%n][1]-s.shape[i][1]),bays=max(1,round(l/(s.from?3.4:4.5)))
  for(let j=0;j<rows;j++){
   const d0=depth(j),d1=depth(j+1),[a,b]=ring(i,d0),[c,d]=ring(i,d1),cols=bays*2
   for(let k=0;k<cols;k++){
    const f=t=>[mix(a[0],b[0],t),mix(a[1],b[1],t)],g=t=>[mix(c[0],d[0],t),mix(c[1],d[1],t)],t0=k/cols,t1=(k+1)/cols
    const q=[place(f(t0),d0),place(f(t1),d0),place(g(t1),d1),place(g(t0),d1)],w=flat(...q)
    const shade=e=>.5+.34*sin(e/rows*PI*.5)*(k%2?1:.94),nn=w[1]>0?times(w,-1):w
    const tint=t=>dye(p.rock,t*(.95+.1*chance(k,j,i)))
    quad(m,w[1]>0?[q[1],q[0],q[3],q[2]]:q,nn,(w[1]>0?[1,0,3,2]:[0,1,2,3]).map(e=>[[k*.4,j*.36],[k*.4+.4,j*.36],[k*.4+.4,j*.36+.36],[k*.4,j*.36+.36]][e]),(w[1]>0?[1,0,3,2]:[0,1,2,3]).map(e=>tint(shade(e>1?j+1:j))),4)
   }
  }
  for(let k=s.from?0:1;k<(s.from?bays+1:bays);k++){
   const t=min(.985,max(.015,k/bays)),path=Array.from({length:rows+1},(_,j)=>{const [a,b]=s.shape[i],[c,d]=s.shape[(i+1)%n],e=depth(j);const q=[mix(a,c,t)-lines[i].n[0]*e,mix(b,d,t)-lines[i].n[1]*e];return add(place(q,e),[0,-.07,0])})
   rib(path,s.from?.24:.34,p.trim)
  }
  if(!s.from&&!open(s,...s.shape[i]))rib(Array.from({length:rows+1},(_,j)=>add(place(corner(i,depth(j)),depth(j)),[0,-.08,0])),.42,p.trim)
 }
 // The flat crown in the middle, framed by a ring of stone.
 const lid=s.from?[ring(runs[0],s.reach),ring(runs[1],s.reach)].flat():s.shape.map((_,i)=>corner(i,s.reach*.999))
 const c=times(lid.reduce(([a,b],[u,v])=>[a+u,b+v,0],[0,0,0]),1/lid.length)
 const mid=m.vertex(place(c,s.reach),[0,-1,0],[0,0],dye(p.rock,.78),4),ids=lid.map(q=>m.vertex(place(q,s.reach),[0,-1,0],[(q[0]-c[0])*.29,(q[1]-c[1])*.29],dye(p.rock,.84),4))
 for(let i=0;i<ids.length;i++)m.tri(mid,ids[i],ids[(i+1)%ids.length])
 if(!s.from)for(let i=0;i<lid.length;i++){
  rib([place(lid[i],s.reach),place(lid[(i+1)%lid.length],s.reach)].map(q=>add(q,[0,-.09,0])),.44,p.trim)
  if(lid.length>6)rib([place(lid[i],s.reach),place(c,s.reach)].map(q=>add(q,[0,-.07,0])),.3,p.trim)
 }
 if(!s.from)m.at(T(c[0]-u0,s.top,c[1]-v0),()=>{m.loft([[-.62,.12],[-.55,.44],[-.36,.62],[-.1,.7],[.05,.72]],12,p.trim,4);hung[s.id]?.(m,s,p)})
 for(const o of openings)if(o.hall===s.id)m.at(T(o.u-u0,s.top,o.v-v0),()=>crack(m,o,s,p))
 return m
}
// Where the vault gave way. Behind it is the night, and roots that found it.
function crack(m,o,s,p){
 const n=17,rim=i=>{const a=i*TAU/n,q=o.r*(.85+.45*chance(i%n,o.u))*(i%n%5===2?1.25:1);return [q*sin(a),0,q*cos(a)]},lid=(x,z)=>rise(s,-edge(s.shape,o.u+x,o.v+z))-s.top
 const sky=m.vertex([0,lid(0,0)-.06,0],[0,-1,0],[0,0],'93b0e4',-2),out=Array.from({length:n},(_,i)=>{const [x,,z]=rim(i);return m.vertex([x,lid(x,z)-.06,z],[0,-1,0],[0,0],'415890',-2)})
 for(let i=0;i<n;i++){m.tri(sky,out[i],out[(i+1)%n]);m.tri(sky,out[(i+1)%n],out[i])}
 for(let i=0;i<n;i++){
  const [x,,z]=rim(i+.0),a=i*TAU/n,q=.34+.34*chance(i,o.v),y=lid(x,z)
  m.at(chain(T(x*1.03,y-.04,z*1.03),Y(a+PI),X(.35*(chance(i,o.u,1)-.5)),Z(.7*(chance(i,o.u,2)-.5))),()=>stone(m,-q*.66,q*.66,-.10-.14*chance(i,o.u,3),.2,-.30,.42,dye(p.rock,.5+.3*chance(i,o.u,4)),i))
 }
 for(let i=0;i<7;i++){const a=i*2.4+o.u,q=o.r*(.75+.4*chance(i,1)),l=.9+2.2*chance(i,o.v,2);m.tube(Array.from({length:6},(_,j)=>[q*sin(a)+.22*sin(j*1.4+i),.1-l*j/5,q*cos(a)+.22*cos(j*1.1+i),.055*(1-j/6)+.008]),'5c4738',7,5)}
}
// Roots as thick as a man come in with the light. They follow the vaulting
// down, reach the walls and go on looking for earth.
function roots(m,s,o){
 const [u0,v0]=s.at
 for(let i=0;i<11;i++){
  const a=i*TAU/11+.25*chance(i,3),pts=[],w=.30-.14*chance(i,4),lost=chance(i,6)>.72
  let u=o.u-u0+o.r*.8*sin(a),v=o.v-v0+o.r*.8*cos(a)
  for(let j=0;j<60;j++){
   const d=-edge(s.shape,u0+u,v0+v)
   if(d<.34)break
   pts.push([u,rise(s,d)-.18-.10*sin(j*.8+i),v,w*(1-.0095*j)*(1+.12*sin(j*2.1+i))])
   const b=a+.50*sin(j*.42+i*1.7);u+=.62*sin(b);v+=.62*cos(b)
  }
  // It never hangs in front of a doorway.
  const [x,,z]=pts.at(-1),door=passages.some(q=>edge(q.shape,u0+x,v0+z)<1.5),free=lost||door,down=door?s.spring*.93:lost?s.spring*.55:.05
  const way=norm([z,0,-x]),start=min(s.spring,pts.at(-1)[1]),n=door?6:26,thick=pts.at(-1)[3]
  for(let j=1;j<=n;j++){const t=j/n,f=t*9,o_=(.62*sin(f*.95+i*2)+.24*sin(f*2.1+i)-.62*sin(i*2)-.24*sin(i))*min(1,f/2.5);pts.push([x*(.99-.10*t)+way[0]*o_,mix(start,down,t),z*(.99-.10*t)+way[2]*o_,mix(thick,free?.03:thick*.55,t)*(1+.14*sin(f*2.3))])}
  if(!free)pts.push([x*.965,.02,z*.965,.10],[x*.92,-.05,z*.92,.03])
  m.tube(pts,dye('5a5142',.86+.3*chance(i,8)),7,8)
  // Thinner ones wander off on their own.
  for(let q=0;q<3;q++){
   const f=pts[Math.floor(pts.length*(.28+.2*q))],b=a+(q%2?1:-1)*(1+.5*chance(i,q)),l=1.2+2.2*chance(i,q,2)
   if(f)m.tube(Array.from({length:6},(_,j)=>{const uu=f[0]+l*j/5*sin(b),vv=f[2]+l*j/5*cos(b),d=-edge(s.shape,u0+uu,v0+vv);return [d>.2?uu:f[0]+l*.3*sin(b),d>.2?rise(s,d)-.14:f[1]-l*j/6,d>.2?vv:f[2]+l*.3*cos(b),.09*(1-j/6)+.012]}),'554c3e',7,6)
  }
 }
}

const chainLink=(m,y0,y1,x=0,z=0,r=.09)=>{for(let i=0,n=round((y0-y1)/(r*2.3));i<n;i++)m.at(chain(T(x,y0-(i+.5)*r*2.3,z),Y(i%2*PI/2)),()=>m.loop(0,0,0,r,r*.26,iron,13,9,1.45))}
// A wheel of candles on chains.
function corona(m,y,r,n,{color='ffa95a',reach=12.5,gain=.56}={}){
 m.at(T(0,y,0),()=>{
  m.at(X(PI/2),()=>m.loop(0,0,0,r,.085,brass,12,26));m.at(chain(T(0,.16,0),X(PI/2)),()=>m.loop(0,0,0,r*.98,.03,gilt,12,26))
  for(let i=0;i<n;i++){const a=i*TAU/n;m.loft([[.02,.06],[.07,.16],[.1,.15]].map(([h,q])=>[h,q,q,r*sin(a),r*cos(a)]),8,brass,12);candle(m,r*sin(a),.09,r*cos(a),.3+.1*chance(i),.06)}
  for(let i=0;i<4;i++){const a=i*PI/2+.4;m.tube([[r*sin(a),.05,r*cos(a),.03],[r*.35*sin(a),1.3,r*.35*cos(a),.03],[0,1.9,0,.05]],iron,13,5)}
  m.light(0,.45,0,reach,gain,color,.03)
 })
 chainLink(m,-.5,y+1.8,0,0,.1)
}
const hung={
 porch:(m,s)=>corona(m,-4.6,1.25,8),
 nave(m){for(const v of [-14.5,0,14.5])m.at(T(0,0,v),()=>corona(m,-5.2,1.7,10,{reach:13.5}))},
 chandlery(m){
  corona(m,-5.6,3.1,20,{reach:17,gain:.72,color:'ffb35e'})
  // Whole harvests of candles hang out of reach until they are hard.
  for(let i=0;i<6;i++){const a=i*TAU/6+.3,r=8.6;m.at(T(r*sin(a),0,r*cos(a)),()=>{rack(m,-6.6-.9*(i%2),1.15+.25*(i%3),i);for(const q of [0,2.1,4.2])links(m,[[1.0*sin(q+i),-6.6-.9*(i%2),1.0*cos(q+i)],[.05*sin(q),-1.2,.05*cos(q)]],.055,7)})}
 },
 foundry(m,s,p){
  for(const u of [-9,9])m.at(T(u,0,3),()=>corona(m,-5.4,1.3,8,{color:'ff9448',reach:12,gain:.4}))
  // Two crucibles that were never let down again. They still pour.
  for(const [u,v] of [[11.4,-6.6],[-14,8.6]])m.at(T(u,-s.top,v),()=>{
   const y=4.7
   m.at(chain(T(0,y,0),X(-.42)),()=>{
    m.loft([[-.86,.10],[-.80,.46],[-.42,.66],[.10,.74],[.46,.72],[.52,.80],[.60,.80],[.58,.66],[.30,.62]],16,'5a4a4c',13,{cap:false})
    for(const h of [-.36,.22])m.at(chain(T(0,h,0),X(PI/2)),()=>m.loop(0,0,0,.72+.03*h,.045,iron,13,20))
    m.loft([[.40,.64],[.42,.01]].map(([h,q])=>[h,q,q]),16,'ff8a2a',-28,{cap:false})
    m.relief([[-.22,.30],[.22,.30],[.15,.70],[-.15,.70]].map(([x,z])=>[x,z,-.02]),.05,'5a4a4c',13)
   })
   for(const q of sides){m.tube([[q*.80,y,0,.05],[q*.86,y+.7,0,.05],[q*.5,y+1.25,0,.05],[0,y+1.4,0,.05]],iron,13,7);m.loft([[y-.12,.02],[y,.12],[y+.12,.02]].map(([h,r])=>[h,r,r,q*.78,0]),8,iron,13)}
   links(m,[[0,y+1.4,0],[0,s.top-.7,0]],.15,8)
   m.tube([[0,y+.36,-.70,.13],[0,y+.30,-.92,.115],[0,y-.2,-1.12,.095],[0,y-1.2,-1.24,.085],[0,2.04,-1.30,.10]].map(([x,h,z,r])=>[x,h,z+1.30,r]),'ff8c2e',-28,9)
   m.light(0,3.4,.5,9.5,.8,'ff9c5c',.06)
  })
 },
 garth(m,s){const o=openings.find(o=>o.hall==='garth');m.at(T(0,-s.top,0),()=>roots(m,s,o));for(let i=0;i<7;i++){const a=i*.9,r=2+1.5*(i%3);m.tube(Array.from({length:7},(_,j)=>[r*sin(a)+.3*sin(j+i),-j*.95*(.6+.5*chance(i)),r*cos(a)+.3*cos(j*1.2+i),.16*(1-j/8)]),'544b3c',7,7)}m.light(0,-5.4,0,20,.46,'8fbfae',.02)},
 gallery(m){for(const u of [-13,0,13])m.at(T(u,0,0),()=>corona(m,-4.9,1.35,8))
  // Seven ropes for seven ringers. They end above everybody's reach.
  for(let i=0;i<7;i++){const x=(i-3)*5.6+1.6,z=i%2?2.6:-2.6,l=6.6+.9*chance(i);m.tube([[x,0,z,.06],[x+.05,-l*.5,z,.06],[x,-l,z,.06]],'cba46a',14,6);m.loft([[-l-.9,.03],[-l-.8,.1],[-l-.1,.12],[-l+.1,.05]].map(([y,q])=>[y,q,q,x,z]),8,['a8322f','2f5d8c','c99a34'][i%3],10)}
  // Timber across the hall, and the practice bells that hang from it.
  for(const [i,x] of [-19.2,-9.4,-3.4,6.3,16.2].entries()){
   hewn(m,[[x,-4.05,-7.7],[x,-3.9,0],[x,-4.05,7.7]],.42,.46,beam,{facing:[1,0,0],seed:i});for(const q of sides)hewn(m,[[x,-6.2,q*7.6],[x,-4.2,q*5.2]],.26,.26,beam,{facing:[1,0,0]})
   for(const [j,z] of [-3.6,0,3.6].entries())if((i+j)%2===0||j===1){const k=.40+.12*chance(i,j);m.loft([[-4.5,.07],[-4.1,.07]].map(([y,q])=>[y,q,q,x,z]),7,iron,13);m.at(chain(T(x,-4.34-2.3*k,z),Y(i*1.1+j),S(k)),()=>stamp(m,'mute',q=>bellOf(q)))}
  }
 },
 silence(m,s){
  // The frame that held it, with the clapper's chain still hanging.
  for(let i=0;i<4;i++)m.at(Y(i*PI/2+.3),()=>{hewn(m,[[-7.4,-2.4,2.2],[7.4,-2.4,2.2]],.8,.9,beam);for(const q of sides)hewn(m,[[q*6.2,-2,2.2],[q*2.4,-.2,2.2]],.42,.42,beam)})
  for(let i=0;i<3;i++){const a=i*TAU/3;chainLink(m,-2.6,-7.5-1.4*i,1.6*sin(a),1.6*cos(a),.2)}
  // Chains to the buttresses, from when it still had to be held.
  for(let i=0;i<8;i++){const a=(i+.5)*PI/4,q=19.4;links(m,sagging([5.6*sin(a),-2.6,5.6*cos(a)],[q*sin(a),-12.4-(i%3),q*cos(a)],2.2+.5*(i%3)),.17,7)}
  m.light(0,-6,0,24,.74,'7fb4ff',.02)
 }
}
// Sconces on the pilasters, out of everybody's way.
function lamps(m,s,p,u0,v0){
 if(s.id==='chandlery')return
 // A passage is too narrow for that. Its fire hangs high under the arch.
 if(s.from){
  const [u,v]=[0,1].map(i=>(s.from[i]+s.to[i])/2),y=levelOf(s,u,v),cold=s.id==='last'
  m.at(T(u-u0,y+s.top-1.75,v-v0),()=>{
   for(let i=0;i<4;i++)m.at(Y(i*PI/2+.4),()=>m.tube([[0,1.7,0,.018],[.05,1,0,.018],[.3,.12,0,.022]],iron,13,5))
   m.loft([[-.22,.03],[-.16,.12],[-.06,.27],[.1,.34],[.14,.33]].map(([h,q])=>[h,q,q]),12,iron,13)
   m.loop(0,.12,0,.34,.03,iron,14,13)
   for(let j=0;j<6;j++)tongue(m,.14*sin(j*1.1),.04,.14*cos(j*1.1),.46-.05*(j%3),.085-.01*(j%3),cold?'7fc6ff':j%2?'ffbc58':'e8641c',j)
   m.light(0,.2,0,9.5,.95,p.light,.08)
  })
  return
 }
 for(const [k,w] of walls.filter(w=>w.space===s.id).entries()){
  const l=hypot(w.to[0]-w.from[0],w.to[1]-w.from[1]),n=round(l/(s.id==='silence'?8.8:13.5))
  for(let i=0;i<n;i++){
   if(s.id==='silence'&&k%2)continue
   const t=(i+.5)/n,u=mix(w.from[0],w.to[0],t),v=mix(w.from[1],w.to[1],t)
   m.at(chain(T(u-u0,3,v-v0),Y(Math.atan2(-w.normal[0],-w.normal[1])),T(0,0,.3)),()=>{
    hewn(m,[[0,0,-.3],[0,-.04,.24]],.09,.09,iron,{tex:13,facing:[0,1,0]})
    m.loft([[-.12,.03],[-.04,.17],[.05,.22],[.1,.2]].map(([h,r])=>[h,r,r,0,.28]),9,iron,13)
    if(s.id==='silence'){for(let j=0;j<3;j++)tongue(m,.07*sin(j*2.1+k),.06,.28+.07*cos(j*2.1+k),.5-.12*j,.085-.015*j,'7fc6ff',i+j)}
    else for(let j=0;j<4;j++)tongue(m,.08*sin(j*1.9+k),.05,.28+.08*cos(j*1.9+k),.56-.1*j,.095-.012*j,j%2?'ffbc58':'e8641c',i+j)
    m.light(0,.4,.6,9.5,.8,p.light,.08)
   })
  }
 }
}
// What lies about. Nothing here is in the way: it stays by the walls.
const extras={
 porch(m,s,p,u0,v0){
  // Daylight behind an arch: the way out.
  m.at(T(0,0,exit.z-vault.z-v0+.72),()=>m.at(Y(PI),()=>threshold(m,'c9a672','6e4a2a','ffd9a0')))
  for(const [x,z,k] of [[-6,-5.6,1],[6,-5.4,2],[-6,5.2,3],[6,5.4,4]])heap(m,x,z,.7,8,k)
  for(const [x,z,k] of [[-6.2,1.8,1],[6.1,-1.9,2],[3.6,-6.2,3]])rubble(m,x,z,.8,11,k,p.rock)
  for(const q of sides)m.at(chain(T(q*4.1,6.5,-6.92),Y(0)),()=>banner(m,1.25,3.4,q<0?'6e2434':'2c3f66',q+3))
 },
 nave(m,s,p,u0,v0){
  for(const [i,[x,z]] of [[-9.1,-18.6],[9,-14],[-9,-4.2],[9.1,4],[-9.1,12.7],[9.1,20.6]].entries())heap(m,x,z,.62,8,i+3)
  // Colours of the seven trades, on the pillars along the aisle.
  for(const [i,f] of fittings.filter(f=>f.kind==='pillar').entries()){const q=f.u<0?1:-1;m.at(chain(T(f.u-u0+q*.84,7.9,f.v-v0),Y(q*PI/2)),()=>banner(m,1.1,3.7+.5*chance(i,2),['6e2434','2c3f66','3c4a38','5a3a62'][(i+(i>>1))%4],i))}
  for(let i=0;i<9;i++){const q=i%2?1:-1,z=-20+i*5;rubble(m,q*(8.9+.5*chance(i,1)),z,.75,8+i%4,i,p.rock);if(i%3===0)m.at(T(q*8.2,.01,z+1.5),()=>bones(m,.42,7,i))}
  for(const o of openings)if(o.hall==='nave')fallen(m,o,s,p)
  // A worn carpet up the aisle, all the way to the chandler's door.
  for(let i=0;i<8;i++)m.at(chain(T(.07*(chance(i)-.5),.03+.004*(i%2),-19.3+i*5.5),Y(.03*(chance(i,1)-.5))),()=>rug(m,1.32,2.7,dye('8c2f42',.8+.25*chance(i,2)),'3a3348',8))
 },
 chandlery(m,s,p){
  // Vats along the short walls and a floor nobody has scraped in years.
  for(let i=0;i<4;i++){const a=i*PI/2+PI/4+(i%2?.255:-.255),d=23;m.at(chain(T(0,0,0),Y(a)),()=>{let r=8;while(edge(s.shape,s.at[0]+r*sin(a),s.at[1]+r*cos(a))<-.12&&r<d)r+=.05;m.at(chain(T(0,0,r),Y(PI)),()=>waxfall(m,i))})}
  for(let i=0;i<4;i++){const a=PI/4+i*PI/2,r=19.6;m.at(chain(T(r*.86*sin(a),0,r*.86*cos(a)),Y(a+PI)),()=>{
   for(const x of [-2.4,0,2.4]){m.loft([[0,.86],[.1,.92],[1.05,.98],[1.2,1.04],[1.18,.86],[1.02,.84]].map(([y,q])=>[y,q,q,x,-1.1]),14,'7d5236',7,{cap:false});m.loft([[1,.84],[1.04,.8]].map(([y,q])=>[y,q,q,x,-1.1]),14,x?wax:'f6c873',x?-1:-2);for(const y of [.3,.82])m.loft([[y-.05,.985],[y+.05,.99]].map(([h,q])=>[h,q,q,x,-1.1]),14,iron,13);drips(m,x-.7,x+.7,1.14,-.08,{seed:i+x,long:.9})}
   heap(m,-1.2,.2,.8,9,i);heap(m,1.3,.1,.7,8,i+5);m.light(0,1.7,-.6,9,.72,'ffb35e',.06)})}
  for(let i=0;i<18;i++){const a=i*2.4,r=9.5+6.2*sqrt(chance(i));puddle(m,r*sin(a),r*cos(a),.22+.48*chance(i,2)**2,i,{c:dye('8a7048',.8+.25*chance(i,4)),squash:.55+.4*chance(i,3)})}
 },
 foundry(m,s,p){
  // Channels of cooling bronze from the furnace to the moulds.
  const run=pts=>{for(let i=0;i<pts.length-1;i++){const [a,b]=[pts[i],pts[i+1]],l=hypot(b[0]-a[0],b[1]-a[1]);m.at(chain(T(a[0],.02,a[1]),Y(Math.atan2(b[0]-a[0],b[1]-a[1]))),()=>{m.face([-.42,0,l+.2],[.42,0,l+.2],[.42,0,-.2],[-.42,0,-.2],'2c2226',-1,1,1,[0,1,0]);quad(m,[[-.31,.014,-.15],[.31,.014,-.15],[.31,.014,l+.15],[-.31,.014,l+.15]].reverse(),[0,1,0],[[1,i*7],[-1,i*7],[-1,i*7+l],[1,i*7+l]].reverse(),['ff7e2a'],-28);for(const s of sides)for(let k=0,n=max(1,round(l/.7));k<n;k++)hewn(m,[[s*.41,.02,k*l/n+.02],[s*.41,.02,(k+1)*l/n-.02]],.18,.18,'8a716a',{tex:4,facing:[0,1,0],seed:k})})}}
  run([[0,-8.6],[0,-6.8],[4.5,-6.2],[8.6,-6.4]]);run([[0,-6.8],[-9,-3],[-13,3],[-13,6.4]])
  for(const [i,[x,z]] of [[-16.6,-1.5],[16.7,2.2],[5.5,-13],[-5.5,13]].entries())rubble(m,x,z,.9,12,i+4,p.rock)
  m.light(0,.6,-7.4,10,.85,'ff9250',.09);m.light(-10,.5,-1.5,7.5,.62,'ff9250',.09)
  for(const [i,[x,z]] of [[16.4,-8],[16.6,9.6],[-16.6,-9.4],[14,12.6]].entries())for(let k=0;k<5;k++)m.at(chain(T(x+.5*sin(k*2.2),.12+.22*(k>3),z+.5*cos(k*2.2)),Y(k+i)),()=>hewn(m,[[-.42,0,0],[.42,0,0]],.26,.2,brass,{tex:12,facing:[0,1,0]}))
 },
 garth(m,s,p){
  // Turf has come up through the middle, and he has dug it over.
  earth(m)
  for(const o of openings)if(o.hall==='garth')fallen(m,o,s,p,8)
  // Pale caps grow wherever a root has reached the ground.
  for(let i=0;i<9;i++){const a=i*TAU/9+.45,r=14.6+1.5*chance(i,1);m.at(chain(T(r*sin(a),0,r*cos(a)),Y(a*2)),()=>fungus(m,7+i%4,i));if(i%2===0)m.light(r*.97*sin(a),.75,r*.97*cos(a),4.4,.40,'7fd6c0',.02)}
  for(let i=0;i<6;i++){const a=i*TAU/6+1,r=15.6;m.at(T(r*sin(a),.01,r*cos(a)),()=>bones(m,.5,8,i+20))}
  // Bald paths between the beds, and stones the roots have tipped.
  for(let i=0;i<34;i++){const a=i*2.39996+.7,r=2.4+10.4*sqrt((i+.5)/34),w=.5+.8*chance(i,7);m.at(chain(T(r*sin(a),.012,r*cos(a)),Y(a*1.7),Z(.05*(chance(i,8)-.5))),()=>{if(i%3){m.loft([[-.03,w*1.3],[.024,w],[.03,w*.3]].map(([y,q])=>[y,q,q*.62]),9,dye('6a553e',.8+.35*chance(i,9)),3,{warp:([x,y,z],t)=>[x*(1+.18*sin(t*3+i)),y,z*(1+.2*cos(t*2+i))]})}else stone(m,-w*.6,w*.6,-.06,.05,-w*.4,w*.42,dye(p.trim,.7+.25*chance(i,6)),i)})}
  for(let i=0;i<74;i++){const a=i*2.39996,r=3+13.4*sqrt((i+.5)/74),h=.34+.42*chance(i,11);for(let k=0;k<2;k++)m.card(r*sin(a),h*.46,r*cos(a),h*1.5,h,a+k*1.6,0,0,18,dye(['7c8a5e','6d7a56','8c8a5c'][i%3],.7+.3*chance(i,12)),.4)}
  for(let i=0;i<26;i++){const a=i*2.39996,r=5+11*sqrt(chance(i));m.loft([[-.03,.6],[.1,.42],[.17,.1]].map(([y,q])=>[y,q*(.6+.8*chance(i,3)),q*(.6+.6*chance(i,4)),r*sin(a),r*cos(a)]),8,dye(i%3?'5a4634':moss,.85+.3*chance(i,5)),3)}
  for(let i=0;i<14;i++){const a=i*TAU/14+.2,r=16.4;m.at(chain(T(r*sin(a),0,r*cos(a)),Y(a+PI),Z(.08*(chance(i)-.5))),()=>{const w=.42+.12*chance(i,1),h=.9+.6*chance(i,2);m.relief([[-w,-.1],[w,-.1],[w,h*.7],[w*.62,h*.93],[0,h],[-w*.62,h*.93],[-w,h*.7]].map(([x,y])=>[x,y,.11]),.2,dye('9aa49a',.8+.3*chance(i,3)),4);for(let k=0;k<3;k++)m.timber(0,h*.62-k*.17,.12,w*(1.1-.2*k),.035,.012,'5e675e',-1,0)})}
 },
 gallery(m){
  for(const [i,x] of [-20.4,-14.2,-5.4,4.4,11,17].entries()){m.at(T(x,.02,6.6),()=>{for(let j=0;j<5;j++)m.at(chain(T(0,.07+j*.12,0),X(PI/2)),()=>m.loop(0,0,0,.62-.05*j,.065,dye('cba46a',.86+.05*j),14,18));if(i%2)heap(m,1.4,.3,.5,6,i)})}
 },
 silence(m,s,p){
  for(const o of openings)if(o.hall==='silence')fallen(m,o,s,p,6)
  for(let i=0;i<8;i++){const a=(i+.5)*PI/4;m.at(chain(T(19.55*sin(a),8.7,19.55*cos(a)),Y(a+PI)),()=>banner(m,1.3,4.6,'24385f',i,{gold:'a9b7cf'}))}
  // Where it stood: seven rings of scratches, seven places to kneel.
  for(const [i,r] of [4.6,8.9,13.4].entries())m.at(chain(T(0,.028,0),X(PI/2)),()=>m.loop(0,0,0,r,.07,i===1?'8a7a4a':'53718f',12,48,1))
  for(let i=0;i<7;i++)m.at(chain(Y(i*TAU/7+.2),T(0,0,15.6)),()=>{m.loft([[0,1.02],[.1,.98],[.16,.8]],8,p.trim,4,{phase:PI/8});for(let k=0;k<3;k++)candle(m,-.3+.3*k,.15,0,.2+.3*chance(i,k),.06,{c:'dfe7f5'})})
 }
}
// What came down with the light, on the floor below the crack.
function fallen(m,o,s,p,n=5){
 const [u,v]=[o.foot[0]-s.at[0],o.foot[1]-s.at[1]]
 for(let i=0;i<n;i++){const a=i*2.4+o.r,q=o.r*(.5+.9*chance(i,2));rubble(m,u+q*sin(a),v+q*cos(a),.36,4,i+3,p.rock)}
 m.light(u,2.1,v,4.2+o.r*2.6,.62,'86aef0',.0)
}
// Turned earth: a low bed with a ragged edge, darker where it is fresh.
function earth(m){
 const n=84,rows=[[14.2,-.04],[13.5,.02],[11.4,.05],[8.4,.035],[5.2,.055],[2.4,.04],[.02,.05]],ragged=a=>1+.05*sin(a*5)+.05*sin(a*13+1)+.035*sin(a*23+2)+.02*sin(a*39)
 const ids=rows.map(([r,y],j)=>Array.from({length:n+1},(_,i)=>{
  const a=i%n*TAU/n,q=r*(j<3?ragged(a):1+.03*sin(a*7+j)),x=q*sin(a),z=q*cos(a),bed=.5+.5*sin(x*1.9+.5*sin(z*.8))
  return m.vertex([x,y+(j&&j<6?.03*(bed-.5):0),z],norm([-.05*cos(x*1.9),1,0]),[x*.24,z*.24],hueOf(bed,chance(i%n,j)),j<2?3:1)
 }))
 for(let j=0;j<rows.length-1;j++)for(let i=0;i<n;i++){m.tri(ids[j][i],ids[j][i+1],ids[j+1][i+1]);m.tri(ids[j][i],ids[j+1][i+1],ids[j+1][i])}
}
const hueOf=(bed,c)=>dye(bed>.62?'7a6450':'5e4c40',(.74+.26*bed)*(.86+.28*c))
// A pointed arch full of light, two and a half metres wide.
export function threshold(m,near,far,glow=far){
 const w=1.5,h=2.2,top=1.7,n=9,y=x=>h+top*sqrt(max(0,1-(abs(x)/w)**1.6))
 for(let i=0;i<n*2;i++){
  const a=mix(-w,w,i/(n*2)),b=mix(-w,w,(i+1)/(n*2)),k=x=>1-abs(x)/w
  const q=[[a,0,0],[b,0,0],[b,y(b),0],[a,y(a),0]],tone=(x,t)=>times(add(times(dye(near,1),k(x)*t),times(dye(far,1),1-k(x)*t)),1)
  quad(m,q,[0,0,1],[[0,0],[1,0],[1,1],[0,1]],[tone(a,.9),tone(b,.9),tone(b,.25),tone(a,.25)],-2)
 }
 for(const s of sides)for(let i=0;i<6;i++)stone(m,s>0?w-.04:-w-.5,s>0?w+.5:-w+.04,i*h/6+.01,(i+1)*h/6-.01,-.1,.5,dye('c3bfcb',.8+.25*chance(i,s)),i+s)
 for(let i=0;i<11;i++){const x=mix(-w-.12,w+.12,(i+.5)/11),yy=y(min(w,max(-w,x)));m.at(chain(T(x,yy+.16,-.08),Z(-Math.atan2(x,1.5))),()=>stone(m,-.21,.21,-.2,.42+(i===5?.2:0),0,.5+(i===5?.14:0),dye('c3bfcb',.86+.25*chance(i)),i))}
 for(const s of sides)stone(m,s*1.9-.55,s*1.9+.55,-.1,.24,-.1,.72,'a5a2b0',s)
 m.light(0,1.9,.9,9,.7,glow,.02)
}
// The free-standing pieces, each on the footprint the realm uses.
const pieces={
 pillar(m,{w,h}){
  const c='b4b1c2'
  m.loft([[-.1,1.18],[.32,1.18],[.42,1.02],[.62,.98],[.74,.82]],8,dye(c,.92),4,{phase:PI/8,smooth:false,u:1.4,v:.3})
  for(let i=0;i<9;i++)m.loft([[.74+i*.86,.66],[.74+i*.86+.84,.655]],16,dye(c,.86+.16*chance(i,w)),4,{u:3,v:.5,warp:([x,y,z],a)=>{const k=1+.13*abs(cos(a*2));return [x*k,y,z*k]}})
  for(let i=0;i<4;i++){const a=i*PI/2+PI/4;for(let j=0;j<6;j++){const y=.7+j*1.285;m.loft([[y+.01,.18],[y+.05,.205],[y+1.235,.2],[y+1.275,.175]].map(([h,r])=>[h,r,r,.68*sin(a),.68*cos(a)]),9,dye(c,.98+.16*chance(i,j)),4,{u:.7,v:.42})}}
  m.loft([[8.42,.8],[8.56,.98],[8.8,.92],[9,1.1],[9.3,1.32],[9.5,1.36]],8,c,4,{phase:PI/8,smooth:false,u:1.4,v:.4})
  for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>hewn(m,[[0,9.3,.7],[0,10.4,1.4],[0,11.2,2.7]],.36,.4,c,{tex:4,facing:[1,0,0]}))
  m.loft([[9.4,.9],[12.2,.8]],8,dye(c,.8),4)
  for(let i=0;i<4;i++)m.at(chain(Y(i*PI/2),T(0,2.3,.8)),()=>{m.relief([[-.3,-.4],[.3,-.4],[.3,.4],[-.3,.4]].map(([x,y])=>[x,y,.05]),.06,'6b687c',4);for(let k=0;k<4;k++)m.timber(0,.24-.15*k,.06,.4-.07*k,.03,.012,dye(c,.7),-1,0)})
 },
 // Whoever lies here is only resting his eyes.
 tomb(m,{w,d,h}){
  const c='a8a5b6'
  for(const [y0,y1,g] of [[-.05,.2,.12],[.2,.82,-.04],[.82,.98,.1]])m.timber(0,(y0+y1)/2,0,w+g,y1-y0,d+g,dye(c,y0>.1&&y0<.5?.82:1),4,.06)
  for(const s of sides)for(let i=0;i<3;i++)m.at(chain(T(s*(w/2-.02),.5,(i-1)*d*.3),Y(s*PI/2)),()=>ogive(m,.52,-.16,.3,.02,c,{thick:.07,proud:.05,n:4}))
  m.at(T(0,.98,0),()=>{
   m.loft([[0,.44,1.02],[.1,.42,1],[.2,.3,.86],[.26,.12,.6]].map(([y,a,b])=>[y,a,b,0,.12]),12,c,4)
   m.loft([[.02,.24,.28],[.14,.25,.3],[.3,.18,.2],[.36,.04,.05]].map(([y,a,b])=>[y,a,b,0,-.92]),10,dye(c,1.08),4);m.timber(0,.06,-.96,.86,.13,.52,dye(c,.9),4,.2)
   m.tube([[-.3,.26,-.3,.07],[-.05,.32,.02,.07],[.02,.33,.05,.06]],dye(c,1.05),4,6);m.tube([[.3,.26,-.3,.07],[.05,.32,.02,.07],[-.02,.33,.05,.06]],dye(c,1.05),4,6)
   m.tube([[0,.34,.02,.05],[0,.3,.5,.06],[0,.26,.95,.02]],dye(c,.95),4,6)
  })
 },
 font(m){
  const c='bfbccb'
  m.loft([[-.05,.8],[.12,.8],[.2,.62],[.34,.4],[.56,.38],[.7,.62],[.86,.84],[1.08,.86],[1.1,.7],[.96,.6]],8,c,4,{phase:PI/8,smooth:false,cap:false,u:1,v:1})
  m.loft([[.95,.66],[.98,.64]],16,'6fb2d8',-2);m.light(0,1.5,0,5,.5,'9fd4ff',.02)
 },
 candelabrum(m){
  m.loft([[-.05,.72],[.12,.7],[.2,.46],[.36,.2],[.5,.13],[1.7,.1],[1.8,.19],[1.94,.1],[3.6,.075]],10,brass,12)
  for(const [y,r,n] of [[2.1,1.12,9],[3,.82,7],[3.7,.5,5]]){
   m.at(chain(T(0,y,0),X(PI/2)),()=>m.loop(0,0,0,r,.05,brass,12,20))
   for(let i=0;i<n;i++){const a=i*TAU/n+y;m.tube([[0,y-.3,0,.045],[r*.6*sin(a),y-.36,r*.6*cos(a),.04],[r*sin(a),y,r*cos(a),.045]],brass,12,5);m.loft([[y,.04],[y+.05,.13],[y+.08,.12]].map(([h,q])=>[h,q,q,r*sin(a),r*cos(a)]),8,gilt,12);candle(m,r*sin(a),y+.06,r*cos(a),.24+.14*chance(i,y),.055);if(chance(i,y,3)>.45)m.tube([[r*sin(a),y,r*cos(a),.05],[r*sin(a)*1.03,y-.3-.4*chance(i,y),r*cos(a)*1.03,.03]],wax,-1,5)}
  }
  candle(m,0,3.6,0,.75,.11);heap(m,.5,.42,.36,5,3);heap(m,-.42,-.4,.4,5,6);m.light(0,3.5,0,10.5,.7,'ffb35e',.05)
 },
 furnace(m,{w,d,h}){
  const c='84695f',f=d/2
  for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{const a=(i%2?d:w)/2,b=(i%2?w:d)/2;if(i)masonry(m,-a,a,-.05,3.9,b-.06,.1,c,{high:.34,wide:.72,seed:i});else for(const s of sides)masonry(m,s>0?1.35:-a,s>0?a:-1.35,-.05,3.9,b-.06,.1,c,{high:.34,wide:.72,seed:i+s});for(const s of sides)quoins(m,s*a,-.05,3.9,b,s,.16,dye(c,1.2),{seed:i})})
  // The mouth, with the heat of two hundred years in it.
  const back=f-1.05
  // Bricks that have been red hot for two hundred years, black under the arch.
  masonry(m,-1.4,1.4,.5,3.1,back-.06,.08,'6a4034',{high:.3,wide:.6,seed:31})
  quad(m,[[-1.4,.62,-.02],[1.4,.62,-.02],[1.4,.72,-.98],[-1.4,.72,-.98]].map(([x,y,z])=>[x,y,f-.05+z]),[0,1,0],[[-1,0],[1,0],[1,1.4],[-1,1.4]],['ff7a26'],-28)
  for(const s of sides)quad(m,s<0?[[-1.38,.5,f],[-1.38,.5,back],[-1.38,3,back],[-1.38,3,f]]:[[1.38,.5,back],[1.38,.5,f],[1.38,3,f],[1.38,3,back]],[-s,0,0],[[0,0],[1,0],[1,1],[0,1]],['7a4434','7a4434','3a2422','3a2422'],4)
  m.at(T(0,.52,f-.05),()=>{for(let i=0;i<46;i++){const x=(chance(i,2)-.5)*2.5,z=-.95*chance(i,3),r=.10+.11*chance(i,4),hot=chance(i,5)>.36;m.loft([[-.05,r],[r*.5,r*.92],[r*1.15,r*.35]].map(([y,q])=>[y+.22*(1-abs(x)/1.3)*(.4-z),q,q*.8,x,z]),6,hot?'ff7424':'2b2024',hot?-28:4,{smooth:false,u:.7,v:.4})}
   for(let j=0;j<7;j++)tongue(m,(j-3)*.34,.2,-.62+.12*(j%3),.9+.42*chance(j,6),.15,['ffbc58','e8641c','ffa63e'][j%3],j)});m.light(0,1.5,f-.35,4.2,.75,'ff8a3c',.12)
  masonry(m,-1.4,1.4,-.05,.6,f-.06,.14,c,{high:.3,wide:.6,seed:9});masonry(m,-1.4,1.4,2.7,3.9,f-.06,.1,c,{high:.34,wide:.7,seed:12});ogive(m,2.7,1.5,1.3,f-.02,'c0896a',{thick:.34,proud:.2})
  for(let i=0;i<6;i++)hewn(m,[[-1.1+i*.44,.6,f+.05],[-1.1+i*.44,1.25,f+.05]],.07,.07,iron,{tex:13})
  m.at(T(0,3.9,0),()=>{for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{const a=(i%2?d:w)/2,b=(i%2?w:d)/2;for(let j=0;j<5;j++){const t=j/5,u=(j+1)/5,g=q=>mix(1,.4,q**.8),q=[[-a*g(t),3.5*t,b*g(t)],[a*g(t),3.5*t,b*g(t)],[a*g(u),3.5*u,b*g(u)],[-a*g(u),3.5*u,b*g(u)]];quad(m,q,flat(...q),q.map(([x,y])=>[x*.5,-y*.5]),[dye(c,.92-.1*j)],4)}});m.loft([[3.3,1.35,1.05],[3.6,1.4,1.1],[6.2,1.2,.95]],8,soot,4,{phase:PI/8,smooth:false})})
  for(const s of sides){m.loft([[.3,.05],[.36,.6],[1.7,.66],[1.8,.5]].map(([y,r])=>[y,r,r*.7,s*(w/2+.1),-.4]),9,'6b4030',7);for(const y of [.6,1.1,1.6])m.loft([[y-.04,.67],[y+.04,.68]].map(([h_,r])=>[h_,r,r*.71,s*(w/2+.1),-.4]),9,iron,13)}
  m.light(0,1.7,f+1.6,16,1.15,'ff9654',.1)
 },
 // A mould as tall as the bell that was in it. Half of it still is.
 mould(m,{w,d,h}){
  m.loft([[-.05,1.36],[.2,1.34],[.34,1.2],[.9,1.02],[1.5,.86],[1.86,.6],[2.04,.3]],16,'a2745a',4,{warp:([x,y,z],a)=>[x*(1+.03*sin(a*5+y*3)),y,z*(1+.03*cos(a*4))],u:3,v:1})
  for(const y of [.42,1,1.56])m.loft([[y-.05,1.24-.3*y],[y+.05,1.23-.3*y]],16,iron,13)
  m.loft([[2,.22],[2.1,.26],[2.08,.14]],10,'ff9a3a',-2);for(const s of sides)hewn(m,[[s*1.4,-.05,-.7],[s*1.15,1.7,-.5]],.16,.16,walnut)
  m.light(0,2.6,.0,5,.42,'ffa866',.08)
 },
 pier(m,{w,h}){
  for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{masonry(m,-w/2,w/2,-.05,h-1.6,w/2-.06,.08,'94776c',{high:.4,wide:.8,seed:i});for(const s of sides)quoins(m,s*w/2,-.05,h-1.6,w/2,s,.13,'b39a88',{seed:i+s})})
  m.timber(0,h-1.45,0,w+.5,.34,w+.5,'b39a88',4,.1);m.timber(0,h-.5,0,w+.1,1.9,w+.1,'7c655e',4,.08);m.at(T(0,2.2,w/2+.06),()=>{for(let i=0;i<3;i++)hewn(m,[[-.5+i*.5,.6,.04],[-.5+i*.5,-.5+.2*i,.06]],.07,.05,iron,{tex:13})})
 },
 // Bells that came out wrong. He plants them like bulbs.
 cracked(m,{w,h},seed){
  m.at(chain(T(0,.1,0),X(.16+.1*chance(seed)),Z(.2*(chance(seed,1)-.5))),()=>{
   m.loft([[-.5,1.5],[.1,1.52],[.24,1.4],[.6,1.16],[1.2,.96],[1.8,.84],[2.15,.62],[2.3,.2]],20,seed%2?verdigris:'8b7a4c',12,{shade:(c,j,i)=>dye(c,(i===4||i===5)&&j<5?.28:.86+.22*chance(i,j,seed))})
   for(const y of [.34,1.32,1.92])m.loft([[y-.05,1.38-.28*y],[y+.05,1.37-.28*y]],20,'b08a4a',12)
   m.at(T(0,2.3,0),()=>{for(const s of sides)m.loop(s*.16,.16,0,.2,.07,'8b7a4c',12,10)})
  })
  m.loft([[-.05,2],[.16,1.7],[.3,1.3]],14,'5a4634',3,{warp:([x,y,z],a)=>[x*(1+.08*sin(a*4+seed)),y,z*(1+.08*cos(a*3))]});for(let i=0;i<5;i++)m.loft([[.1,.3],[.3,.22],[.36,.05]].map(([y,r])=>[y,r,r*.8,1.4*sin(i*1.4+seed),1.4*cos(i*1.4+seed)]),7,moss,3)
 },
 winch(m,{w,d,h}){
  for(const s of sides){hewn(m,[[s*w*.42,-.05,-d*.4],[s*w*.42,h,0]],.16,.18,walnut);hewn(m,[[s*w*.42,-.05,d*.4],[s*w*.42,h,0]],.16,.18,walnut);hewn(m,[[s*w*.42,.5,-d*.3],[s*w*.42,.5,d*.3]],.12,.12,walnut)}
  m.at(chain(T(0,h*.76,0),Z(PI/2)),()=>{m.loft([[-w*.5,.09],[w*.5,.09]],8,oak,6);for(let i=0;i<9;i++)m.loft([[-.62+i*.14,.24],[-.55+i*.14,.27],[-.49+i*.14,.24]],12,dye('cba46a',.84+.22*chance(i)),14)});m.at(T(w*.54,h*.76,0),()=>{for(let i=0;i<4;i++)m.at(X(i*PI/2),()=>hewn(m,[[0,0,0],[0,.52,0]],.07,.07,oak))})
  m.tube([[.2,h*.76+.2,0,.055],[.25,3.4,.02,.055],[.2,5.9,-.05,.055]],'cba46a',14,6)
 },
 weeper(m){
  m.loft([[-.05,.92],[.10,.90],[.20,.80],[.26,.82],[.34,.76]],8,'8791a8',4,{phase:PI/8,smooth:false,u:1.4,v:.3});m.at(T(0,.33,-.04),()=>mourning(m));m.light(0,1.2,1.6,5,.30,'ffb878',.06)
  for(let k=0;k<5;k++)candle(m,(k-2)*.25,.0,.88+.10*sin(k*2),.14+.24*chance(k,3),.05,{c:'dfe7f5',plain:k%2>0})
 },
 buttress(m,{w,h}){
  const c='bcc4d6'
  for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{masonry(m,-w/2,w/2,-.05,9.2,w/2-.05,.07,c,{high:.62,wide:1.2,seed:i});for(const s of sides)quoins(m,s*w/2,-.05,9.2,w/2,s,.12,dye(c,1.12),{seed:i+s,high:.6})})
  for(const [i,[y,g]] of [[9.2,.3],[9.5,.6],[9.8,.8]].entries())m.timber(0,y+.14,0,w+g,.3,w+g,dye(c,1.05+.04*i),4,.1)
  hewn(m,[[0,9.6,0],[0,12.6,-1.4],[0,15.2,-3.6]],1,.9,c,{tex:4,facing:[1,0,0]})
  m.at(T(0,4.4,-w/2-.02),()=>m.at(Y(PI),()=>{m.loft([[-1,.05],[-.86,.34],[-.7,.3],[-.2,.2],[.1,.12]].map(([y,r])=>[y,r,r*.6,0,.1]),10,brass,12);m.loop(0,.2,.1,.1,.03,brass,12,9)}))
 }
}
export function fitting(f,i){const m=new Mesh();pieces[f.kind](m,f,i);return m}
// Iron teeth. The client lowers them when a warden wakes.
export function portcullis(g){
 const m=new Mesh(),w=max(g.w,g.d),h=6,n=round(w/.62)
 for(let i=0;i<=n;i++){const x=(i/n-.5)*(w-.1);hewn(m,[[x,.12,0],[x,h,0]],.12,.12,iron,{tex:13,seed:i});m.loft([[-.12,.008],[.16,.085]].map(([y,r])=>[y,r,r,x,0]),4,iron,13)}
 for(let j=0;j<7;j++){const y=.62+j*.84;hewn(m,[[-w/2+.02,y,.03],[w/2-.02,y,.03]],.15,.08,dye(iron,1.1),{tex:13,facing:[0,0,1],seed:j});for(let i=0;i<=n;i++)m.loft([[-.03,.045],[.03,.02]].map(([a,r])=>[y+a,r,r,(i/n-.5)*(w-.1),.1]),5,brass,12)}
 return m
}
// One of the small bells of the peal. Its clapper is tied up: it only falls.
export function smallBell(){const m=new Mesh();bellOf(m);return m}
function bellOf(m){
 m.loft([[0,1.36],[.05,1.47],[.13,1.45],[.27,1.27],[.52,1.08],[.95,.92],[1.4,.83],[1.72,.72],[1.93,.5],[2.02,.2],[2.03,.02]],26,'a8803e',12,{shade:(c,j,i)=>dye(c,(j===1?1.3:j>7?.8:1)*(.84+.22*chance(i,j,5)))})
 m.loft([[1.86,.42],[1.5,.7],[.95,.8],[.4,.98],[.06,1.3]],22,'3b2c20',12,{flip:-1})
 for(const [y,r,w] of [[.36,1.2,.05],[.46,1.13,.03],[1.5,.82,.04],[1.6,.78,.03]])m.at(chain(T(0,y,0),X(PI/2)),()=>m.loop(0,0,0,r,w,gilt,12,26))
 for(let i=0;i<9;i++)m.at(Y(i*TAU/9),()=>{m.loft([[.68,.02],[.8,.12],[1.02,.13],[1.2,.03]].map(([y,r])=>[y,r,r*.4,0,1.05-.26*(y-.5)]),7,i%3?brass:'5c9c8a',12)})
 for(const s of sides)m.at(chain(T(s*.13,2.16,0),Y(s*.5)),()=>m.loop(0,0,0,.2,.07,'8b6a34',12,12))
 m.tube([[0,1.7,0,.07],[.1,.9,.05,.07],[.16,.42,.06,.1]],iron,13,8);m.loft([[.12,.05],[.2,.2],[.36,.24],[.5,.1]].map(([y,r])=>[y,r,r,.17,.06]),10,iron,13)
}
export function vaultPieces(add){
 for(const s of spaces){
  const at=origin(s)
  add('vault/'+s.id,'vault',at.x,at.z,at.y,0,()=>shell(s))
  add('vaulting/'+s.id,'vaulting',at.x,at.z,at.y,0,()=>overhead(s))
 }
 for(const [i,f] of fittings.entries()){
  const s=halls.find(h=>edge(h.shape,f.u,f.v)<.5)
  const name=f.kind==='cracked'?'cracked/'+i%4:f.kind
  add('vault/fitting/'+name,'relic',f.x,f.z,s.h,f.turn*PI/2,()=>fitting(f,i))
 }
 for(const g of gates){
  const o=passages.find(q=>edge(q.shape,g.u,g.v)<.1)
  add('portcullis/'+(max(g.w,g.d)),'portcullis',g.x,g.z,levelOf(o,g.u,g.v),g.d>g.w?PI/2:0,()=>portcullis(g),{gate:g.id})
 }
}
