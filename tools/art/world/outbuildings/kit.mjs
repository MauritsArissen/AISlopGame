// What a village carpenter brings along for barns, sheds and workshops.
// Everything is built facing local +Z, in the materials of its own town.
import {dye} from '../../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI,add,sub,times,norm,dot} from '../../render/math.mjs'
import {hewn,stone,masonry,shingles,thatch,snow,verge,rafters,chance,mix,quad,flat,planks,crown} from '../masonry.mjs'
import {localStyle,fieldstone} from '../homes.mjs'
import {casement,sides,oak,walnut,honey,gilt,iron,linen} from '../joinery.mjs'
import {lamp,flag} from '../structures.mjs'
const {sin,cos,abs,min,max,round,ceil,floor,hypot}=Math
export {sides,oak,walnut,honey,gilt,iron,linen,lamp,flag,casement}
export const straw='c99a4b',bark='7b563e',cut='e3c08d',ember='ff9a35',moss='6f9a45',tar='3d3540'

// The plain wood, walls and roof of one settlement.
export function local(town){
 const p=localStyle(town),sun=p.style==='dome'||p.style==='terrace'
 const plank=dye(p.post,1.32),rock=sun||p.style==='fort'?dye(p.plaster,.86):fieldstone(p.plaster)
 return {...p,town,sun,plank,rock,icy:p.style==='snow',straw:p.style==='straw',mat:['harbour','bower','snow'].includes(p.style)?8:9}
}
// A flat piece that always faces `out`, whichever way its corners run.
export function sheet(m,p,out,c,tex=6,k=.4){
 const n=flat(p[0],p[1],p[2]),tone=Array.isArray(c)&&c.length===p.length&&(typeof c[0]==='string'||Array.isArray(c[0]))?c:p.map(()=>c)
 const [a,b]=abs(out[1])>.8?[0,2]:abs(out[0])>abs(out[2])?[2,1]:[0,1]
 const ids=p.map((v,i)=>m.vertex(v,norm(add(times(out,.35),times(n,dot(n,out)<0?-1:1))),[v[a]*k,-v[b]*k],tone[i],tex))
 for(let i=2;i<ids.length;i++)dot(n,out)<0?m.tri(ids[0],ids[i],ids[i-1]):m.tri(ids[0],ids[i-1],ids[i])
}
// Upright planks between x0 and x1, each sawn, split and weathered alone.
export function boards(m,x0,x1,y0,top,z,c,{wide=.36,proud=.07,seed=0,ragged=.07,keep=1,tex=6,back=true}={}){
 const high=typeof top==='function'?top:()=>top,n=max(1,round((x1-x0)/wide))
 const cutline=Array.from({length:n+1},(_,i)=>i===0?x0:i===n?x1:mix(x0,x1,(i+(chance(i,seed,x0)-.5)*.5)/n))
 for(let i=0;i<n;i++){
  const a=cutline[i],b=cutline[i+1],g=.012,r=k=>chance(i,seed+y0,k)
  if(back)sheet(m,[[a,y0,z],[b,y0,z],[b,high(b),z],[a,high(a),z]],[0,0,1],dye(c,.3),-17)
  if(r(1)>keep)continue
  const f=z+proud*(.75+.6*r(2)),e=.028,lo=y0-ragged*r(3),ya=high(a+g)-ragged*.3*r(4),yb=high(b-g)-ragged*.3*r(5)
  const [u0,u1]=planks[floor(r(6)*3)],v=r(7),tone=dye(c,.78+.42*r(8)),turn=(r(9)-.5)*.16
  const front=[[a+g+e,lo,f],[b-g-e,lo,f],[b-g-e,yb,f],[a+g+e,ya,f]]
  const uv=(x,y)=>[x,v+y/1.9]
  quad(m,front,norm([turn,0,1]),[uv(u0,-lo),uv(u1,-lo),uv(u1,-yb),uv(u0,-ya)],[dye(tone,.74),dye(tone,.74),dye(tone,1.04),dye(tone,1.04)],tex)
  const left=[[a+g,lo,z],front[0],front[3],[a+g,ya,z]],right=[front[1],[b-g,lo,z],[b-g,yb,z],front[2]]
  quad(m,left,[-.8,0,.6],[uv(u0,-lo),uv(u0+.03,-lo),uv(u0+.03,-ya),uv(u0,-ya)],[dye(tone,1.12)],tex)
  quad(m,right,[.8,0,.6],[uv(u1-.03,-lo),uv(u1,-lo),uv(u1,-yb),uv(u1-.03,-yb)],[dye(tone,.62)],tex)
 }
}
// A covering in the local manner over surf(t,u), ridge to eave.
export function cover(m,surf,p,{seed=0,scale=.8,lining=true,kind,bare=false,rows=6}={}){
 const {tile,post}=p,at=(t,u)=>surf(min(1,t),u)
 if(lining)for(let i=0;i<rows;i++)for(let j=0;j<4;j++){
  const a=i/rows,b=(i+1)/rows,c=j/2-1,d=(j+1)/2-1,q=[at(a,c),at(b,c),at(b,d),at(a,d)]
  let n=flat(q[0],q[1],q[2]);if(n[1]<0)n=times(n,-1)
  sheet(m,q,n,dye(post,.4))
  sheet(m,q.map(v=>add(v,times(n,-.045))),times(n,-1),dye(post,.82),6,.62)
 }
 const use=kind||(p.straw?'straw':'tile')
 if(use==='straw')thatch(m,surf,p.straw?strawTone(tile):strawTone('d2a45a'),{coats:max(2,round(hypot(...sub(surf(1,0),surf(0,0)))/1.25)),thick:.26,seed})
 else if(use==='board')shingles(m,surf,dye(p.plank,.92),{tex:6,wide:.44,high:1.35,lift:.08,cut:.05,tip:.04,seed,lost:.03,to:1.02})
 else shingles(m,surf,tile,{tex:p.mat,wide:.82*scale,high:.6*scale,lift:.1*scale,seed,to:1.004})
 if(p.icy&&!bare){
  snow(m,surf,{to:.42,deep:.2,seed})
  snow(m,surf,{from:.82,to:1.01,deep:.2,seed:seed+3,both:true})
  for(let j=0;j<7;j++){
   const [x,h,z]=surf(1,(j+.5+.7*(chance(j,seed)-.5))/3.5-1),l=.2+.5*chance(j,seed,2)
   m.tube([[x,h+.02,z,.06],[x,h-l*.5,z,.034],[x,h-l,z,.004]],'c3e4f7',-1,5)
  }
 }
}
export const strawTone=c=>dye(c,.62).map((v,i)=>mix(v,[.5,.4,.25][i],.45))
// A pitched roof with its ridge along Z. `fold` breaks it like a barn's.
export function gable(m,{w,d,y,rise,over=.46,end=.42,p,seed=0,fold=false,kick=.3,kind,scale=.8,trim=true,curl=0,sag}){
 const a=w/2+over,b=d/2+end,dip=sag??.014*d
 const fall=q=>fold?(q<.58?1-.34*q/.58:q<1?.66*(1-(q-.58)/.42):-(q-1)*.95):1-q*(1+kick)+kick*q*q
 const at=(s,t,u)=>[s*a*t,y+rise*fall(a*t/(w/2))-dip*(1-u*u)+.05*u**4,b*u]
 const peak=(x,u=1)=>y+rise*fall(min(1.05,abs(x)/(w/2)))-dip*(1-u*u)
 const covered=kind||(p.straw?'straw':'tile')
 for(const s of sides){
  cover(m,(t,u)=>at(s,t,u),p,{seed:seed+s*3,scale,kind})
  for(const k of sides){
   if(!trim)continue
   const line=Array.from({length:fold?9:6},(_,i,n=fold?8:5)=>{const [x,h,z]=at(s,i/n,k);return [x,h-.08,z+k*.04]})
   verge(m,line,.15,.36,p.post,null,curl)
  }
  const e=at(s,.99,0)
  hewn(m,[at(s,.97,-.95),at(s,.97,.95)].map(([x,h,z])=>[x,h-.13,z]),.15,.13,p.post)
  if(over>.3)rafters(m,[s*w/2,y,-d*.47],[s*w/2,y,d*.47],[s*over*.92,0,0],p.post,{space:.92,size:.13})
 }
 const spine=Array.from({length:7},(_,i)=>{const [,h,z]=at(1,0,i/3-1);return [0,h,z]})
 if(covered==='straw'){
  m.tube(spine.map(([x,h,z],i)=>[x,h+.07,z*1.02,.27+.03*(i%2)]),strawTone(p.straw?p.tile:'d2a45a'),-14,8)
  for(const [i,[,h,z]] of spine.entries())if(i&&i<6)for(const s of sides)m.tube([[-s*.05,h+.36,z-.3,.035],[s*.26,h+.2,z,.035],[s*.4,h-.05,z+.3,.035]],dye(p.post,1.2),6,5)
 }else{
  hewn(m,spine.map(([x,h,z])=>[x,h+.03,z]),.27,.24,covered==='board'?p.plank:p.post)
  if(covered==='tile')for(let i=0,n=ceil(b*2/.62);i<n;i++){
   const u=(i+.5)/n*2-1,[,h,z]=at(1,0,u)
   m.at(chain(T(0,h+.1,z),X(-.08),Z((chance(i,seed)-.5)*.1)),()=>{
    for(const s of sides)sheet(m,[[0,.12,-b/n*1.1],[0,.13,b/n*1.1],[s*.27,-.1,b/n*1.1],[s*.27,-.1,-b/n*1.1]],[s*.6,.8,0],dye(p.tile,.9+.3*chance(i,seed,s)),p.mat,.5)
   })
  }
  if(p.icy)m.tube(spine.map(([x,h,z],i)=>[x,h+.24,z,.23+.05*chance(i,seed)]),'edf4fd',-17,8,.8)
 }
 return {at,peak,a,b}
}
// Four slopes over a rectangle, meeting in a cap `top` metres across.
export function hipped(m,{w,d,y,rise,over=.5,top=.12,p,seed=0,kick=.34,kind,scale=.8,finial=true}){
 const h=t=>y+rise*(1-t*(1+kick)+kick*t*t)
 for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{
  const a=(i%2?d:w)/2+over,b=(i%2?w:d)/2+over
  cover(m,(t,u)=>[u*mix(top,a,t),h(t)+.09*(u*t)**4,mix(top,b,t)],p,{seed:seed+i,scale,kind,rows:4})
  m.tube(Array.from({length:6},(_,j)=>[mix(top,a,j/5),h(j/5)+.09*(j/5)**4+.07,mix(top,b,j/5),.1]),kind==='straw'||p.straw?strawTone(p.tile):p.icy?'e4edf8':dye(p.tile,.94),p.icy?-17:kind==='straw'||p.straw?-14:p.mat,6)
 })
 if(finial){
  m.loft([[h(0)-.12,top+.16],[h(0)+.12,top+.12],[h(0)+.3,.1],[h(0)+.52,.17],[h(0)+.72,.08],[h(0)+1.12,.015]],8,gilt,12)
 }
}
// One slope from the back wall down to a front eave.
export function leanTo(m,{w,d,y,rise,over=.34,p,seed=0,kind='board',scale=.7}){
 const a=w/2+over
 const at=(t,u)=>[a*u,y+rise*(1-t)-.05*(1-u*u),mix(-d/2-over*.5,d/2+over,t)]
 cover(m,at,p,{seed,scale,kind,rows:3})
 for(const s of sides)hewn(m,[at(0,s),at(.5,s),at(1,s)].map(([x,h,z])=>[x+s*.02,h-.06,z]),.09,.22,p.post,{facing:[1,0,0]})
 hewn(m,[at(1,-1),at(1,1)].map(([x,h,z])=>[x,h-.1,z-.03]),.15,.12,p.post)
 return at
}
// A plank door on strap hinges. Swing it by turning the matrix outside.
export function planked(m,w,h,c,{arch=0,seed=0}={}){
 boards(m,-w/2,w/2,.04,x=>h+arch*Math.sqrt(max(0,1-(2*x/w)**2)),0,c,{wide:.27,seed,ragged:.02,back:false})
 sheet(m,[[-w/2,.04,0],[w/2,.04,0],[w/2,h,0],[-w/2,h,0]],[0,0,-1],dye(c,.7))
 for(const y of [h*.17,h*.8])hewn(m,[[-w*.46,y,.1],[w*.46,y,.1]],.17,.08,dye(c,.8),{facing:[0,0,1]})
 hewn(m,[[-w*.4,h*.2,.1],[w*.4,h*.77,.1]],.15,.07,dye(c,.86),{facing:[0,0,1]})
 for(const y of [h*.17,h*.8]){m.timber(-w*.21,y,.16,w*.5,.06,.03,iron,13);m.loft([[y-.05,.05,.05,-w*.43,.15],[y+.05,.05,.05,-w*.43,.15]],6,iron,13)}
 m.loop(w*.36,h*.5,.13,.07,.018,iron,13,10)
}
// A felled trunk with a pale sawn face at both ends.
export function log(m,a,b,r,{c=bark,face=cut,n=8,taper=.94,seed=0}={}){
 m.tube([[...a,r],[...times(add(a,b),.5),r*(1+taper)*.5*(1.02+.04*chance(seed))],[...b,r*taper]],dye(c,.86+.3*chance(seed,2)),7,n)
 const axis=norm(sub(b,a))
 for(const [p,s,k] of [[a,-1,r],[b,1,r*taper]]){
  const out=times(axis,s),guide=abs(axis[1])>.8?[1,0,0]:[0,1,0],x=norm([axis[1]*guide[2]-axis[2]*guide[1],axis[2]*guide[0]-axis[0]*guide[2],axis[0]*guide[1]-axis[1]*guide[0]])
  const y=[x[1]*axis[2]-x[2]*axis[1],x[2]*axis[0]-x[0]*axis[2],x[0]*axis[1]-x[1]*axis[0]]
  const ring=(q,o)=>Array.from({length:n},(_,i)=>add(add(p,times(out,o)),add(times(x,q*sin(i*TAU/n)),times(y,q*cos(i*TAU/n)))))
  const tone=dye(face,.86+.24*chance(seed,s))
  sheet(m,ring(k*.99,.004),out,dye(tone,.66),6,.8)
  sheet(m,ring(k*.86,.012),out,tone,6,.9)
  sheet(m,ring(k*.4,.018),out,dye(tone,.8),6,.9)
 }
}
// Split and round firewood stacked along X, ends to the front.
export function logpile(m,w,h,d,{r=.14,seed=0,z=0,y=0,round_=.45}={}){
 const rows=max(1,round((h-r)/(r*1.74)))
 for(let j=0;j<rows;j++){
  const n=max(1,floor(w/(r*2.04))-(j%2))
  for(let i=0;i<n;i++){
   const k=r*(.84+.26*chance(i,j,seed)),x=(i-(n-1)/2)*r*2.04+(chance(i,j,seed+1)-.5)*r*.3,v=y+r+j*r*1.74,out=z+(chance(i,j,seed+2)-.5)*.16
   if(chance(i,j,seed+3)<round_)log(m,[x,v,out-d/2],[x,v,out+d/2],k,{n:7,seed:i+j*9+seed,taper:1})
   else{
    const t=chance(i,j,seed+4)*TAU,ring=[0,1,2.1,4].map(q=>[x+k*1.05*cos(t+q*1.35),v+k*sin(t+q*1.35)])
    const tone=dye(cut,.84+.26*chance(i,j,seed+5))
    sheet(m,ring.map(([a,b])=>[a,b,out+d/2]),[0,0,1],tone,6,.9)
    for(let q=0;q<4;q++){const A=ring[q],B=ring[(q+1)%4],o=norm([A[0]+B[0]-2*x,A[1]+B[1]-2*v,0]);sheet(m,[[...A,out-d/2],[...B,out-d/2],[...B,out+d/2],[...A,out+d/2]],o,q%2?dye(bark,.95):dye(cut,.74),q%2?7:6,.7)}
   }
  }
 }
}
// A spoked cart wheel in the XY plane.
export function wheel(m,r,{spokes=8,c='a5522d',rim=oak,thick=.1}={}){
 const n=16,at=(a,k,z)=>[k*cos(a),k*sin(a),z]
 for(let i=0;i<n;i++){
  const a=i*TAU/n,b=(i+1)*TAU/n,t=thick*.5,o=r,q=r-.13*r-.04,tone=dye(rim,.86+.26*chance(i,r))
  for(const s of sides)sheet(m,[at(a,q,s*t),at(b,q,s*t),at(b,o,s*t),at(a,o,s*t)],[0,0,s],tone,6,.8)
  sheet(m,[at(a,q,-t),at(b,q,-t),at(b,q,t),at(a,q,t)],[-cos((a+b)/2),-sin((a+b)/2),0],dye(tone,.7),6,.8)
  sheet(m,[at(a,o,-t),at(b,o,-t),at(b,o,t),at(a,o,t)],[cos((a+b)/2),sin((a+b)/2),0],iron,13,.8)
 }
 for(let i=0;i<spokes;i++)m.at(Z(i*TAU/spokes),()=>hewn(m,[[0,.08*r,0],[0,r*.86,0]],.075+.03*r,.06+.02*r,c,{ends:false,taper:.8}))
 m.at(X(PI/2),()=>m.loft([[-thick*1.1,r*.09],[-thick*.8,r*.19],[thick*.8,r*.19],[thick*1.1,r*.09]],10,dye(rim,.8),6))
}
export function sack(m,x,y,z,k=1,c='d0b184',seed=0){
 m.at(chain(T(x,y,z),Y(seed*2.1),Z((chance(seed,k)-.5)*.24),S(k)),()=>{
  const warp=([a,h,b],t)=>[a*(1+.09*sin(t*3+seed)),h,b*(1+.07*cos(t*4+seed))]
  m.loft([[0,.2],[.05,.28],[.26,.31],[.47,.25],[.58,.12],[.62,.075],[.72,.13],[.76,.09]],10,c,15,{warp,shade:(c,j)=>dye(c,[.62,.78,1,1.12,.96,.6,1.1,.8][j])})
  m.loop(0,.61,0,.085,.018,'8a5a34',15,8)
 })
}
export function crate(m,x,y,z,w,h=w,d=w,c=oak,turn=0){
 m.at(chain(T(x,y,z),Y(turn)),()=>{
  m.timber(0,h/2,0,w*.94,h*.92,d*.94,dye(c,.62),6)
  for(const s of sides)for(const k of sides){
   hewn(m,[[s*w*.46,0,k*d*.46],[s*w*.46,h,k*d*.46]],.09,.09,c,{seed:s+k*2})
  }
  for(const v of [.12,.5,.88])for(const s of sides){
   hewn(m,[[-w*.48,h*v,s*d*.49],[w*.48,h*v,s*d*.49]],h*.25,.05,dye(c,.9+.2*chance(v,s,x)),{facing:[0,0,1],ends:false})
   hewn(m,[[s*w*.49,h*v,-d*.48],[s*w*.49,h*v,d*.48]],.05,h*.25,dye(c,.8+.2*chance(v,s,z)),{facing:[0,1,0],ends:false})
  }
 })
}
export function jar(m,x,y,z,k,c='b8663c',{lid=false,band}={}){
 m.at(chain(T(x,y,z),S(k)),()=>{
  m.loft([[0,.2],[.05,.25],[.3,.41],[.6,.42],[.82,.27],[.9,.19],[.98,.21],[1.03,.24],[1.02,.16],[.94,.14]],12,c,-17,{shade:(c,j)=>dye(c,[.6,.74,.95,1.14,1.05,.8,1,1.16,.6,.4][j])})
  if(band)m.loft([[.46,.428],[.56,.434]],12,band,15,{cap:false})
  if(lid)m.loft([[.98,.27],[1.05,.27],[1.12,.12],[1.2,.09],[1.24,.03]],10,oak,6)
 })
}
export function hay(m,x,y,z,w,h,d,seed=0){
 const warp=([a,b,c],t,j)=>[a*(1+.12*sin(t*5+seed+j)),b+.05*sin(t*7+seed),c*(1+.1*cos(t*4+seed*2+j))]
 m.at(T(x,y,z),()=>{
  m.loft([[0,w*.5,d*.5],[h*.35,w*.49,d*.48],[h*.72,w*.36,d*.36],[h*.94,w*.18,d*.18],[h,w*.05,d*.05]],14,strawTone('e9b957'),-14,{warp,u:w*1.6,v:h*1.1,shade:(c,j)=>dye(c,.84+j*.12)})
  for(let i=0;i<14;i++){
   const a=i*2.4+seed,r=.32+.2*chance(i,seed),k=.3+.5*chance(i,seed,2)
   m.tube([[w*r*cos(a),h*(1-r*1.5),d*r*sin(a),.02],[w*r*cos(a)*1.15,h*(1-r*1.5)+.1,d*r*sin(a)*1.15,.018],[w*r*cos(a)*1.3+.1*sin(i),h*(1-r*1.5)+.02-.2*k,d*r*sin(a)*1.3,.004]],'d9a94e',-14,4)
  }
 })
}
// Long-handled tools, resting against whatever stands at the top of `lean`.
export function tool(m,kind,x,z,lean=.2,roll=0,h=1.6){
 m.at(chain(T(x,0,z),Z(roll),X(-lean)),()=>{
  hewn(m,[[0,0,0],[.015,h*.55,.01],[0,h,0]],.05,.05,'a8764c')
  if(kind==='rake'){hewn(m,[[-.28,h,0],[.28,h,0]],.06,.06,oak);for(let i=-3;i<=3;i++)m.tube([[i*.085,h,0,.013],[i*.085,h+.02,.14,.007]],oak,6,4)}
  else if(kind==='fork')for(let i=-1;i<=1;i++)m.tube([[i*.03,h-.04,0,.016],[i*.1,h+.1,.03,.015],[i*.1,h+.36,0,.005]],'8e8b97',13,5)
  else if(kind==='scythe')m.tube([[0,h,0,.03],[.25,h+.07,0,.036],[.6,h-.06,0,.022],[.8,h-.28,0,.004]],'a5a6b2',13,5,.3)
  else{m.relief([[-.11,h-.02,.02],[.11,h-.02,.02],[.12,h+.22,.02],[0,h+.36,.02],[-.12,h+.22,.02]],.03,'9a9aa6',13);m.tube([[-.1,.02,0,.02],[.1,.02,0,.02]],oak,6,5)}
 })
}
export function ladder(m,a,b,w=.5,c=oak){
 const l=hypot(...sub(b,a)),n=max(2,round(l/.36)),side=[1,0,0]
 for(const s of sides)hewn(m,[add(a,times(side,s*w/2)),add(b,times(side,s*w/2))],.08,.08,c,{seed:s})
 for(let i=1;i<n;i++){const p=times(add(times(a,n-i),times(b,i)),1/n);hewn(m,[add(p,times(side,-w/2-.05)),add(p,times(side,w/2+.05))],.06,.05,dye(c,1.12),{facing:[0,1,0]})}
}
// A farm wagon with its shafts resting on the ground at the front.
export function wagon(m,{body='38618c',trim='d99a3a',load=0}={}){
 for(const s of sides)for(const [z,r] of [[-.95,.62],[1.02,.5]])m.at(chain(T(s*.86,r,z),Y(PI/2)),()=>wheel(m,r,{c:trim}))
 for(const z of [-.95,1.02])hewn(m,[[-.84,z<0?.62:.5,z],[.84,z<0?.62:.5,z]],.13,.13,oak)
 for(let i=0;i<5;i++)hewn(m,[[(i-2)*.24,.84,-1.62],[(i-2)*.24,.84,1.62]],.23,.09,dye(oak,.9+.2*chance(i)),{facing:[0,1,0]})
 for(const s of sides){
  m.at(chain(T(s*.62,.88,0),Z(-s*.24),Y(s*PI/2)),()=>{boards(m,-1.62,1.62,0,.52,0,body,{wide:.54,proud:.05});hewn(m,[[-1.72,.56,.03],[1.72,.56,.03]],.1,.12,trim)})
  m.at(chain(T(s*.62,.88,0),Z(-s*.24),Y(-s*PI/2)),()=>boards(m,-1.62,1.62,0,.52,-.04,dye(body,.7),{wide:.54,proud:.03}))
  hewn(m,[[s*.3,.7,1.5],[s*.36,.42,2.5],[s*.4,.08,3.2]],.09,.09,oak)
 }
 for(const s of sides)m.at(chain(T(0,.88,s*1.63),Y(s>0?0:PI)),()=>boards(m,-.62,.62,0,.5,0,body,{wide:.4,proud:.05}))
 if(load===1)hay(m,0,.9,0,1.5,1.35,3.1,3)
 if(load===2){sack(m,-.28,.9,-.9,1.1,'d0b184',1);sack(m,.3,.9,-.6,1.15,'c5a27a',2);sack(m,-.2,.9,.2,1.1,'d8bd92',3);crate(m,.2,.9,1.05,.62,.5,.6,oak,.2)}
}
// Turf laid over a dome. Grass hangs over the edge and flowers seed on top.
export function turf(m,surf,{n=22,rows=6,c=moss,seed=0,flowers=0,bloom='ffffff'}={}){
 const grid=[]
 for(let j=0;j<=rows;j++)for(let i=0;i<n;i++)grid.push(surf(j/rows,i/n*2))
 const g=(j,i)=>grid[j*n+(i%n+n)%n]
 const id=grid.map((p,k)=>{
  const j=floor(k/n),i=k%n,a=sub(g(j,i+1),g(j,i-1)),b=sub(g(min(rows,j+1),i),g(max(0,j-1),i))
  let q=norm([a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]);if(q[1]<-.05||q[0]*p[0]+q[2]*p[2]<-.2)q=times(q,-1)
  if(j===0)q=[0,1,0]
  return m.vertex(p,q,[p[0]*.32,p[2]*.32+p[1]*.3],dye(c,(.72+.42*(1-j/rows))*(.92+.16*chance(i,j,seed))),3)
 })
 for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
  const a=id[j*n+i],b=id[j*n+(i+1)%n],d=id[(j+1)*n+i],e=id[(j+1)*n+(i+1)%n]
  const p=g(j,i),q=g(j+1,i),r=g(j+1,i+1),f=flat(q,r,p),out=[p[0]+q[0]+r[0],1.2,p[2]+q[2]+r[2]]
  if(dot(f,out)>=0){m.tri(d,e,b);m.tri(d,b,a)}else{m.tri(d,b,e);m.tri(d,a,b)}
 }
 for(let i=0;i<flowers;i++){
  const p=surf(.1+.8*chance(i,seed,1),2*chance(i,seed,2)),k=.42+.34*chance(i,seed,3)
  for(const a of [0,PI/2])m.card(p[0],p[1]+k*.36,p[2],k,k,a+i,0,0,i%3?18:19,i%3?dye(c,1.5):bloom,.6)
 }
}
// A ring of shingles around a turned profile, crown at the top.
export function cone(m,rows,p,{seed=0,wide=.6,high=.46,tile=p.tile,mat=p.mat,lift=.08}={}){
 m.loft([[rows[0][0]-.12,rows[0][1]*.9],...rows],14,dye(p.post,.5),6,{cap:true})
 if(p.straw){
  const surf=crown(rows)
  for(let k=0;k<4;k++)thatch(m,(t,u)=>surf(t,(u+k*2)/4),strawTone(tile),{coats:max(2,round(hypot(rows.at(-1)[0]-rows[0][0],rows[0][1])/1.2)),thick:.24,seed:seed+k})
 }else shingles(m,crown(rows),tile,{tex:mat,wrap:true,wide,high,lift,from:.04,lost:0,seed})
 if(p.icy){const surf=crown(rows);for(let k=0;k<4;k++)snow(m,(t,u)=>surf(t,(u+k*2)/4),{to:.5,deep:.2,seed:seed+k})}
}
// Stones fitted around an open or glowing mouth, low enough for a stoker.
export function mouth(m,r,h,z,c,glow){
 const n=7
 for(let i=0;i<n;i++){
  const a=PI*i/n,b=PI*(i+1)/n,p=(t,q)=>[-cos(t)*(r+q),h+(r+q)*sin(t),0]
  const q=[p(a,0),p(b,0),p(b,.24),p(a,.24)],tone=dye(c,.85+.3*chance(i,r,z))
  sheet(m,q.map(v=>[v[0],v[1],z+.14]),[0,0,1],tone,4)
  sheet(m,[p(a,.24),p(b,.24)].flatMap(v=>[[v[0],v[1],z+.14],[v[0],v[1],z-.2]]).map((v,i,l)=>l[[0,1,3,2][i]]),norm([p((a+b)/2,1)[0],p((a+b)/2,1)[1]-h,0]),dye(tone,1.1),4)
  sheet(m,[p(a,0),p(b,0)].flatMap(v=>[[v[0],v[1],z+.14],[v[0],v[1],z-.2]]).map((v,i,l)=>l[[0,1,3,2][i]]),norm([-p((a+b)/2,1)[0],h-p((a+b)/2,1)[1],0]),dye(tone,.6),4)
 }
 for(const s of sides)stone(m,min(s*r,s*(r+.26)),max(s*r,s*(r+.26)),0,h,z,.14,c,s)
 const pts=[[-r,0,z+.02],[r,0,z+.02],...Array.from({length:9},(_,i)=>[r*cos(PI*i/8),h+r*sin(PI*i/8),z+.02])]
 if(!glow){sheet(m,pts,[0,0,1],'241c22',-17);return}
 // Embers light the back of the arch from below. The crown stays sooty.
 const heart=m.vertex([0,h*.3,z+.02],[0,0,1],[0,0],dye(glow,.62),-2)
 const rim=pts.map(([x,y,d])=>m.vertex([x,y,d],[0,0,1],[0,0],y<.02?dye(glow,.34):dye('5a2016',mix(.8,.3,y/(h+r))),-2))
 for(let i=0;i<rim.length;i++)m.tri(heart,rim[i],rim[(i+1)%rim.length])
}
export {hewn,stone,masonry,shingles,thatch,snow,verge,chance,mix,quad,flat,crown,dye,fieldstone}
export {T,X,Y,Z,S,chain,TAU,PI,add,sub,times,norm,dot}
