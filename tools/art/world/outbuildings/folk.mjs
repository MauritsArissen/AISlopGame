// Nobody told these builders how a house is supposed to look.
import {local,sheet,boards,cover,gable,hipped,leanTo,planked,log,logpile,wheel,sack,crate,jar,hay,tool,ladder,cone,mouth,strawTone,turf,wagon,
 hewn,stone,masonry,shingles,snow,verge,chance,mix,crown,dye,lamp,flag,casement,sides,oak,walnut,honey,gilt,iron,linen,cut,bark,moss,tar,straw,
 T,X,Y,Z,S,chain,TAU,PI} from './kit.mjs'
import {brace,drum,portal,quoins,chimney,panel} from '../masonry.mjs'
import {bell} from '../structures.mjs'
import {arcade,rose} from '../joinery.mjs'
import {gem} from '../../models/regalia.mjs'
import {frame,hen,axe,fish} from './farm.mjs'
import {nest,songbird} from './harbour.mjs'
import {cask} from '../props.mjs'
const {sin,cos,abs,min,max,round,hypot,pow}=Math

// Round front door: a ring of timber, vertical planks and a knob in the middle.
function roundDoor(m,r,c,ring=walnut){
 for(let i=0;i<7;i++){const x=(i-3)*r*2/7,h=Math.sqrt(max(.05,r*r-x*x))-.02;hewn(m,[[x,r-h,0],[x,r+h,0]],r*2/7-.015,.12,dye(c,.9+.22*chance(i,r)),{seed:i})}
 const n=18;for(let i=0;i<n;i++){const a=i*TAU/n,b=(i+1)*TAU/n,q=(t,k,z)=>[k*cos(t),r+k*sin(t),z],tone=dye(ring,.95+.35*chance(i,r));sheet(m,[q(a,r-.02,.16),q(b,r-.02,.16),q(b,r+.24,.16),q(a,r+.24,.16)],[0,0,1],tone,6,.8);sheet(m,[q(a,r-.02,.16),q(b,r-.02,.16),q(b,r-.02,-.1),q(a,r-.02,-.1)],[-cos(a),-sin(a),0],dye(tone,.6),6);sheet(m,[q(a,r+.24,.16),q(b,r+.24,.16),q(b,r+.24,-.2),q(a,r+.24,-.2)],[cos(a),sin(a),0],dye(tone,1.12),6)}
 for(const s of sides)m.tube([[s*r*.9,r+.38*r,.09,.035],[s*r*.3,r+.34*r,.1,.03],[0,r+.5*r,.1,.01]],iron,13,5);m.at(chain(T(0,r,.12),X(PI/2)),()=>m.loft([[-.02,.1],[.03,.11],[.1,.05]],10,gilt,12))
}
// The Great Skep. Forty generations of bees, one long argument about rent.
function skep(m,p,{w}){
 const r=w/2-1.05,H=5.5,n=14,c=strawTone('eab552')
 drum(m,()=>r+.52,-.45,.42,p.rock,{high:.42,wide:.8,proud:.18,seed:4});m.loft([[-.1,r+.5],[.44,r+.52]],20,dye(p.rock,.8),4)
 for(let i=0;i<18;i++)m.at(Y(i*TAU/18),()=>hewn(m,[[0,.48,r-.4],[0,.48,r+.78]],.76,.12,dye(oak,.82+.25*chance(i)),{facing:[0,1,0],seed:i}))
 const rad=t=>r*pow(max(0,1-pow(t,2.35)),.56)*(1+.05*sin(PI*min(1,t*1.6)))
 for(let j=0;j<n;j++){
  const y=.55+j*H/n,q=rad(j/n),q2=rad((j+1)/n),t=H/n
  m.loft([[y,q-.12],[y+t*.12,q+.04],[y+t*.5,mix(q,q2,.5)+.13],[y+t*.88,q2+.05],[y+t,q2-.1]],30,dye(c,.94+.14*(j%2)),-14,{u:q*4,v:.6,cap:false,warp:([x,h,z],a)=>[x,h+.035*sin(a*3+j),z],shade:(c,k)=>dye(c,[.42,.8,1.1,1.02,.5][k])})
  // Bramble binding, laid round and round by hand.
  if(j%2===0)for(let i=0,k=round(q*5);i<k;i++)m.at(Y((i+.5*(j%4)/2)*TAU/k),()=>m.tube([[-.05,y+.02,q+.03,.022],[0,y+t*.5,mix(q,q2,.5)+.155,.026],[.05,y+t-.02,q2+.04,.02]],'8d5a2e',15,4))
 }
 m.loft([[.55+H-.12,.5],[.55+H+.1,.36],[.55+H+.3,.12],[.55+H+.72,.17],[.55+H+.95,.05]],12,strawTone('d8a040'),-14)
 // Door inside a comb of amber cells.
 m.at(T(0,.52,r-.02),()=>{
  m.timber(0,1.02,.02,1.34,2.1,.4,dye(p.post,.9),6);m.at(T(0,0,.24),()=>roundDoor(m,.88,'c87f2c','8a4a22'))
  const cell=(x,y,lit)=>m.at(T(x,y,.2-.045*x*x),()=>{const q=Array.from({length:6},(_,i)=>[.25*cos(i*PI/3+PI/6),.25*sin(i*PI/3+PI/6),0]);sheet(m,q.map(v=>[v[0]*.86,v[1]*.86,.05]),[0,0,1],lit?'ffb52e':'a96520',lit?-2:-17);for(let i=0;i<6;i++){const a=q[i],b=q[(i+1)%6];m.tube([[a[0],a[1],.1,.045],[b[0],b[1],.1,.045]],'e6a83e',-17,5)}})
  for(const [x,y,l] of [[-.44,2.4,1],[0,2.4,0],[.44,2.4,1],[-.22,2.78,0],[.22,2.78,1],[0,3.16,1],[-.66,2.02,0],[.66,2.02,1],[-1.12,1.98,1],[1.12,1.98,0],[-1.36,1.6,0],[1.36,1.6,1],[-1.36,.86,1],[1.36,.86,0]])cell(x,y,l)
  for(const [x,y,l] of [[-.3,2.16,.5],[.52,2.2,.72],[1.18,1.72,.55],[-1.16,1.74,.8]])m.tube([[x,y,.3,.05],[x,y-l*.6,.33,.035],[x,y-l*.93,.34,.062],[x,y-l,.34,.01]],'f3a21e',13,7)
  m.light(0,1.9,.9,6,1.05,'ffb040',.02)
  for(let i=0;i<3;i++)hewn(m,[[-.85+.08*i,-.44+.15*i,1.2-.3*i],[.85-.08*i,-.44+.15*i,1.2-.3*i]],.34,.14,oak,{facing:[0,1,0],seed:i})
 })
 for(const [a,y] of [[1.25,1.9],[-1.25,1.9],[2.3,3.1],[-2.3,3.1],[.75,3.7],[-.75,3.7]])m.at(chain(Y(a),T(0,y,rad((y-.55)/H)-.02),X(-.16-(y>3?.35:0))),()=>{const q=(k,z)=>Array.from({length:6},(_,i)=>[k*cos(i*PI/3),k*sin(i*PI/3),z]);sheet(m,q(.34,.12),[0,0,1],'ffbe45',-24,1);const o=q(.4,.14);for(let i=0;i<6;i++)hewn(m,[o[i],o[(i+1)%6]],.13,.2,'8a4a22')})
 for(let i=0;i<7;i++)m.at(chain(Y(i*.9+.3),T(0,2.2+2.4*chance(i),r+.55+.5*chance(i,2)),Y(i),S(1.2)),()=>bee(m))
 for(const s of sides){jar(m,s*1.5,.55,r*.72+.35,.62,'d99a35',{lid:true,band:'fbe6b0'});jar(m,s*1.86,.55,r*.6+.2,.46,'c57f28',{lid:true})}
 for(const s of sides)flag(m,s*2.35,3.35,r*.62,.8,1.7,p.cloth)
}
function bee(m){
 m.at(X(PI/2),()=>m.loft([[-.16,.012],[-.1,.06],[-.02,.075],[.06,.065],[.12,.05],[.17,.02]],8,'f0ad28',14,{shade:(c,j)=>j%2?'3b271f':c}));for(const s of sides)m.at(chain(Z(s*.5),Y(s*.5)),()=>sheet(m,[[0,.05,0],[s*.1,.17,-.02],[s*.2,.18,-.05],[s*.13,.07,-.05]],[0,1,0],'e9f4f6',-1))
}
// Town hall, market and court of appeal. The goose presides on Thursdays.
function moothall(m,p,{w,d}){
 const W=w-1.2,D=d-1.4,f=2.75,h=2.3
 for(let i=0;i<2;i++)for(let j=0;j<4;j++){const x=(i*2-1)*W/2,z=(j/3-.5)*D;m.loft([[-.3,.34],[.2,.33],[.34,.24]].map(([y,r])=>[y,r,r,x,z]),8,p.rock,4);hewn(m,[[x,.3,z],[x,f,z]],.36,.36,p.post,{seed:i+j});for(const s of sides)if(abs(z+s)<D/2+.1)brace(m,[x,f-1.05,z],[x,f-.1,z+s*.92],.18,.2,p.post,.12*s,{facing:[1,0,0]});brace(m,[x,f-1.05,z],[x-(i*2-1)*.92,f-.1,z],.18,.2,p.post,-.12*(i*2-1))}
 for(let j=0;j<5;j++)hewn(m,[[-W/2-.42,f+.05,(j/4-.5)*D],[W/2+.42,f+.05,(j/4-.5)*D]],.26,.3,p.post);for(const s of sides)hewn(m,[[s*(W/2+.1),f,-D/2-.4],[s*(W/2+.1),f,D/2+.4]],.3,.3,p.post)
 sheet(m,[[-W/2-.35,f+.18,D/2+.35],[W/2+.35,f+.18,D/2+.35],[W/2+.35,f+.18,-D/2-.35],[-W/2-.35,f+.18,-D/2-.35]],[0,-1,0],dye(oak,.7),6)
 m.at(T(0,f+.2,0),()=>{
  const a0=W/2+.36,d0=D/2+.36,roof=gable(m,{w:a0*2,d:d0*2,y:h,rise:3,over:.5,end:.4,p,seed:5,curl:1})
  for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{const a=i%2?d0:a0,b=i%2?a0:d0,n=i%2?5:3
   panel(m,-a,a,0,h,b,p.plaster,5,{ground:-.4,sky:h+.1});if(!(i%2))sheet(m,[[-a,h,b],[a,h,b],...Array.from({length:7},(_,k)=>{const x=a*(1-k/3);return [x,roof.peak(x)-.03,b]})],[0,0,1],dye(p.plaster,.86),5)
   for(const y of [.08,h-.03])hewn(m,[[-a-.1,y,b+.05],[a+.1,y,b+.05]],.26,.24,p.post);for(let j=0;j<=n;j++)hewn(m,[[(j/n*2-1)*a,0,b+.03],[(j/n*2-1)*a,h,b+.03]],j%n?.18:.28,.2,p.post,{seed:j})
   for(let j=0;j<n;j++){const x=((j+.5)/n*2-1)*a;if(i===0&&j===1){casement(m,x,.62,b+.04,.52,.86,p.style,p.light)}else if((i+j)%2)casement(m,x,.78,b+.04,.34,.62,p.style,p.light);else for(const s of sides)brace(m,[x+s*a/n*.72,.2,b+.04],[x-s*a/n*.3,h-.2,b+.04],.14,.14,p.post,.14*s)}
  })
  // Clock in the gable; it runs on goose time.
  m.at(T(0,h+1.12,d0+.08),()=>{m.at(X(PI/2),()=>m.loft([[-.04,.62],[.08,.64],[.12,.52]],22,p.post,6));sheet(m,Array.from({length:20},(_,i)=>[.5*cos(i*TAU/20),.5*sin(i*TAU/20),.13]),[0,0,1],'f3e2b8',-17);for(let i=0;i<12;i++)m.at(Z(i*TAU/12),()=>m.timber(0,.42,.14,.04,i%3?.07:.13,.02,'7a3427',12));hewn(m,[[0,0,.17],[.2,.24,.17]],.06,.03,iron,{tex:13});hewn(m,[[0,0,.19],[-.06,.42,.19]],.045,.03,iron,{tex:13})})
  m.at(T(0,h+2.72,0),()=>{for(const s of sides)for(const k of sides)hewn(m,[[s*.55,0,k*.55],[s*.55,1.35,k*.55]],.15,.15,p.post);m.timber(0,.18,0,1.3,.42,1.3,p.plank,6);bell(m,0,.98,0,.4);hipped(m,{w:1.2,d:1.2,y:1.35,rise:1.35,over:.36,p,seed:4,scale:.5,finial:false});m.at(chain(T(0,2.72,0),Y(PI/2)),()=>goose(m,.62))})
  for(const s of sides)flag(m,s*(a0-.35),h-.2,d0+.35,.7,1.8,p.cloth);flag(m,0,.55,d0+.3,1.5,1.25,p.cloth)
 })
 // Beneath: a petition desk, the stocks and a heap of unanswered letters.
 m.at(chain(T(.2,0,-.55),Y(.06)),()=>{for(const s of sides)for(const k of sides)hewn(m,[[s*.72,0,k*.3],[s*.72,.86,k*.3]],.1,.1,oak);hewn(m,[[-.92,.9,0],[.92,.9,0]],.86,.09,oak,{facing:[0,1,0]});for(let i=0;i<7;i++)m.at(chain(T(-.6+.2*i,.96+.012*i,.1*sin(i*3)),Y(i)),()=>m.timber(0,0,0,.24,.012+.05*(i%3),.32,'f5e8c8',15));m.loft([[.95,.06],[1.05,.07],[1.08,.03]].map(([y,r])=>[y,r,r,.72,.2]),8,'2f3b60',13);m.tube([[.72,1.05,.2,.008],[.8,1.38,.1,.03],[.84,1.5,.06,.004]],'f3f0e6',14,4)})
 for(const s of sides){hewn(m,[[s*.7,0,D/2-.6],[s*.7,.42,D/2-.6]],.12,.3,oak)}hewn(m,[[-.95,.46,D/2-.6],[.95,.46,D/2-.6]],.36,.09,oak,{facing:[0,1,0]});lamp(m,0,f-.42,.55,1)
 // Outside stair up the flank.
 m.at(T(W/2+.36+.62,0,0),()=>{for(let i=0;i<11;i++)hewn(m,[[-.42,.22+i*.255,D/2-.35-i*.3],[.42,.22+i*.255,D/2-.35-i*.3]],.32,.09,dye(oak,.85+.2*chance(i)),{facing:[0,1,0]});hewn(m,[[.42,.1,D/2-.1],[.42,f+.15,-D/2+1.05]],.1,.26,p.post);hewn(m,[[.42,1.1,D/2-.1],[.42,f+1.15,-D/2+1.05]],.09,.09,p.post);for(let i=0;i<5;i++)hewn(m,[[.42,.2+i*.62,D/2-.2-i*.74],[.42,1.15+i*.62,D/2-.2-i*.74]],.08,.08,p.post)})
}
export function goose(m,k=1,c=gilt,tex=12){
 m.at(S(k),()=>{m.loft([[0,.1,.2],[.12,.24,.46],[.32,.27,.5,0,-.02],[.5,.2,.36,0,-.06],[.6,.08,.16,0,-.1]],12,c,tex);m.tube([[0,.4,.3,.15],[0,.72,.46,.09],[0,1.05,.4,.075],[0,1.28,.46,.1],[0,1.26,.62,.07]],c,tex,9);m.tube([[0,1.25,.66,.045],[0,1.2,.84,.012]],'d2762c',tex===12?12:-17,6);for(const s of sides)m.tube([[s*.22,.42,.2,.05],[s*.3,.36,-.1,.13],[s*.2,.4,-.42,.09],[s*.1,.5,-.68,.012]],dye(c,.86),tex,7);m.tube([[0,.44,-.44,.14],[0,.6,-.66,.03]],c,tex,6)})
}
// Official residence of the acting mayor. Carpet, columns, corn on demand.
function goosepalace(m,p,{w}){
 const r=w/2-.75,f=.75,c='f3ead8',trim=gilt
 for(let i=0;i<8;i++)m.at(Y(i*TAU/8+PI/8),()=>{hewn(m,[[0,-.2,r],[0,f+.1,r]],.2,.2,p.post);m.loft([[f+.08,.13],[f+.2,.09],[f+1.35,.075],[f+1.45,.13],[f+1.55,.14]].map(([y,q])=>[y,q,q,0,r+.05]),9,c,5);m.loft([[f+1.42,.11],[f+1.5,.15]].map(([y,q])=>[y,q,q,0,r+.05]),9,trim,12)})
 m.loft([[f-.06,r+.42],[f+.06,r+.46],[f+.12,r+.4]],16,oak,6,{smooth:false});m.loft([[f+.1,r-.24],[f+1.6,r-.24]],8,c,5,{phase:PI/8,smooth:false})
 for(let i=1;i<8;i++)m.at(chain(Y(i*TAU/8),T(0,f+.42,r-.42)),()=>casement(m,0,0,.17,.24,.42,p.style,p.light))
 m.at(T(0,f+.1,r-.3),()=>{sheet(m,[[-.34,0,.05],[.34,0,.05],...Array.from({length:7},(_,i)=>[.34*cos(PI*i/6),.72+.34*sin(PI*i/6),.05])],[0,0,1],'3a2030',-17);m.tube([[-.38,0,.08,.05],...Array.from({length:9},(_,i)=>[-.38*cos(PI*i/8),.72+.38*sin(PI*i/8),.08,.055]),[.38,0,.08,.05]],trim,12,6);for(const s of sides)m.tube([[s*.34,1.02,.1,.12],[s*.36,.6,.12,.09],[s*.33,.12,.1,.11]],p.cloth,15,6,.5);hay(m,0,0,.1,.55,.14,.34,3)})
 cone(m,[[f+1.5,r+.62],[f+1.85,r*.92],[f+2.5,r*.6],[f+2.95,r*.5]],{...p,icy:false},{wide:.46,high:.36,mat:9,tile:'c4553c',lift:.06})
 m.at(T(0,f+2.85,0),()=>{for(let i=0;i<6;i++)m.at(Y(i*TAU/6),()=>hewn(m,[[0,0,.46],[0,.55,.46]],.09,.09,c,{tex:5}));m.loft([[.5,.68],[.62,.7],[.95,.5],[1.2,.2],[1.3,.06]],14,trim,12);m.at(T(0,1.28,0),()=>goose(m,.5))})
 // Red carpet down the ramp, guarded by two extremely serious hens.
 m.at(T(0,0,r+.3),()=>{hewn(m,[[0,f+.06,0],[0,.03,1.55]],.95,.08,oak,{facing:[0,1,0]});for(let i=0;i<5;i++){const a=i/5,b=(i+1)/5,y=t=>mix(f+.12,.08,t),z=t=>1.6*t;sheet(m,[[-.33,y(b),z(b)],[.33,y(b),z(b)],[.33,y(a),z(a)],[-.33,y(a),z(a)]],[0,1,.3],p.cloth,15,.7);for(const s of sides)sheet(m,[[s*.33,y(b)+.005,z(b)],[s*.38,y(b)+.005,z(b)],[s*.38,y(a)+.005,z(a)],[s*.33,y(a)+.005,z(a)]],[0,1,.3],trim,12)}})
 hen(m,-.85,0,r+1.3,.5,'8d4a2c');hen(m,.85,0,r+1.35,-.5,'8d4a2c');for(const s of sides)flag(m,s*(r+.15),f+1.35,r*.62,.5,1.05,p.cloth);m.loft([[0,.3],[.16,.36],[.17,.26],[.08,.24]].map(([y,q])=>[y,q,q,r+.1,r+.9]),12,oak,6);m.loft([[.1,.26],[.17,.2],[.2,.03]].map(([y,q])=>[y,q,q,r+.1,r+.9]),10,'eec04a',-17)
}
// A hill with a chimney. In Veilgrove it glows, in Foxrun it smells of jam.
function burrow(m,p,{w,d}){
 const a=w/2-.55,b=d/2-.75,H=3.05,fox=p.town==='fox',seed=fox?3:7
 const surf=(t,u)=>{const q=PI*u,k=pow(sin(min(1,t)*PI/2),.72)*(1+.06*sin(q*3+seed)+.03*sin(q*7)),front=max(0,cos(q));return [a*k*sin(q),H*pow(max(0,cos(t*PI/2)),.62)*(1+.05*sin(q*2+seed))-.02,b*k*cos(q)*(1-.14*front*t)-.25]}
 turf(m,surf,{n:30,rows:9,c:fox?'6f9b45':'5b8a62',flowers:26,seed,bloom:fox?'ffd36a':'d7b3ff'})
 const z=b*.86-.25
 m.at(T(-.35,0,z-.12),()=>{
  // Cheek walls of roots and boulders hold the bank away from the door.
  m.timber(0,1.15,-.1,2.7,2.5,.5,dye(p.post,.5),6);m.at(T(0,.02,.22),()=>roundDoor(m,.92,fox?'3f7a58':'6d3f8c',oak))
  for(const s of sides){m.tube([[s*1.45,-.2,.5,.34],[s*1.28,.8,.42,.24],[s*1.18,1.7,.3,.2],[s*.7,2.28,.3,.17],[0,2.42,.32,.14]],bark,7,8);m.tube([[s*1.6,-.1,.3,.2],[s*1.9,.5,.2,.15],[s*1.72,1.3,-.05,.08]],dye(bark,.85),7,7);for(let i=0;i<4;i++)m.loft([[-.2,.34],[.12,.36],[.34,.24],[.4,.06]].map(([y,q])=>[y,q*(1-.12*i),q*.8,s*(1.75+.42*i),.42-.2*i]),8,'8f8b93',10,{smooth:false})}
  for(let i=0;i<3;i++)m.loft([[-.1,.42,.3],[.05,.44,.32],[.07,.38,.27]].map(([y,q,k])=>[y,q,k,.1*sin(i*3),.72+.62*i]),9,'a09a98',4);lamp(m,1.12,1.92,.72,.85)
  for(const s of sides)m.card(s*1.15,1.95,.6,.75,.95,s*.3,0,.2*s,16,fox?'6fae4a':'7c6fc0',.3)
 })
 m.at(chain(Y(.95),T(0,.72,b*.78)),()=>{m.timber(0,.38,-.12,1.15,1.1,.5,dye(p.post,.5),6);sheet(m,Array.from({length:14},(_,i)=>[.36*cos(i*TAU/14),.4+.36*sin(i*TAU/14),.2]),[0,0,1],p.light,-24,1);for(let i=0;i<12;i++){const t=i*TAU/12,u=(i+1)*TAU/12;hewn(m,[[.42*cos(t),.4+.42*sin(t),.2],[.42*cos(u),.4+.42*sin(u),.2]],.13,.2,oak,{ends:false})}hewn(m,[[0,.02,.24],[0,.78,.24]],.05,.05,oak);hewn(m,[[-.38,.4,.24],[.38,.4,.24]],.05,.05,oak)})
 m.at(T(.9,H*.78,-.75),()=>chimney(m,.62,.58,1.45,'a89a8c',{pots:1,lean:.07,seed}))
 if(fox)for(let i=0;i<2;i++){const x=[-1.25,.2][i],zz=[-1,-1.6][i],l=2.6+.6*i;m.tube([[x,H*.8,zz,.1],[x+.1,H*.8+l*.5,zz+.1,.07],[x-.05,H*.8+l,zz,.03]],'d9d2c4',7,7);for(let k=0;k<7;k++)m.card(x+.45*cos(k*2),H*.8+l*(.55+.07*k),zz+.45*sin(k*2),1.25,1.05,k,.3*sin(k),.2,16,k%2?'e79a3c':'d9762e',.5)}
 else for(const [x,zz,k,q] of [[-1.35,-.6,1.05,-.2],[-.75,-1.4,.72,.12],[1.7,.1,.6,.3]])m.at(chain(T(x,H*.72-(x>1?.7:0),zz),Z(q),S(k)),()=>cap(m,1.35,.86,'7a4bb5'))
}
// Mushroom: stem, gills and a spotted hood, for houses and for hats of hills.
export function cap(m,h,r,c,stem='e6d3b4'){
 m.loft([[-.3,r*.3],[h*.5,r*.23],[h,r*.27]],10,stem,14);m.loft([[h-.04,r*.24],[h+r*.03,r*.82],[h+r*.12,r*1]],22,dye(stem,.85),14,{cap:false})
 for(let i=0;i<16;i++)m.at(Y(i*TAU/16),()=>sheet(m,[[-.01,h,r*.26],[.01,h-.04*r,r*.6],[0,h+.09*r,r*.96]],[1,0,0],dye(stem,.7),14))
 m.loft([[h+r*.1,r*1],[h+r*.2,r*1.02],[h+r*.42,r*.86],[h+r*.62,r*.52],[h+r*.71,r*.18],[h+r*.72,.02]],24,c,15,{warp:([x,y,z],a)=>[x,y+.04*r*sin(a*3),z],shade:(c,j)=>dye(c,[.66,.9,1,1.08,1.14,1.14][j])})
 for(let i=0;i<11;i++){const a=i*2.4,t=.24+.62*chance(i,h),q=r*(1.02-pow(1-t,1.4)*.98),y=h+r*(.72-.5*pow(t,2.2));m.at(chain(Y(a),T(0,y+.012*r,q*.93),X(.35+t*.75)),()=>m.loft([[-.02,r*.1*(1.3-t*.5)],[.02*r,r*.085*(1.3-t*.5)],[.035*r,.01]],9,'f7e6c9',14))}
}
function capcottage(m,p,{w}){
 const r=w/2-1.8,h=3.1
 m.loft([[-.4,r*1.18],[.2,r*1.1],[1.2,r*.98],[2.4,r*.92],[h+.3,r*1.02]],20,'e9d4ae',14,{u:4,v:2,warp:([x,y,z],a,j)=>[x*(1+.03*sin(a*4+j)),y,z*(1+.03*cos(a*3+j))],shade:(c,j)=>dye(c,[.62,.78,1,1.02,.7][j])})
 for(let i=0;i<9;i++)m.at(Y(i*TAU/9+.35),()=>m.tube([[0,-.2,r*1.4,.05],[.03,.25,r*1.16,.14],[0,1.1,r*.98,.09],[-.02,2.2,r*.92,.05]],'d3b88c',14,6))
 m.at(T(0,.02,r*1.02),()=>{m.at(T(0,0,.08),()=>roundDoor(m,.78,p.cloth,walnut));for(let i=0;i<2;i++)m.loft([[-.1,.5,.32],[.08,.5,.32],[.1,.44,.28]].map(([y,a,b])=>[y,a,b,.08*i,.55+.55*i]),9,'a59b98',4);lamp(m,.98,1.75,.34,.8);m.tube([[.98,2.1,-.1,.03],[.98,2.18,.2,.03],[.98,2.02,.34,.025]],iron,13,5)})
 for(const [a,y] of [[1.05,1.25],[-1.05,1.25],[2.4,1.5],[-2.3,1.4]])m.at(chain(Y(a),T(0,y,r*.96)),()=>casement(m,0,0,.03,.3,.36,'bower',p.light))
 cap(m,h,w/2-.35,dye(p.cloth,1.12),'e6cda2');m.light(0,h-.4,r+1,5.4,.75,'b8ffd8',.02)
 // Attic: a smaller hood with its own window and stovepipe.
 m.at(T(-.6,h+(w/2-.35)*.5,.55),()=>{m.loft([[0,.62],[1.05,.56]],14,'e9d4ae',14);casement(m,0,.35,.6,.24,.3,'bower',p.light);cap(m,1.02,1.15,'c65a78','e6cda2')});m.at(T(1.15,h+(w/2-.35)*.45,-.4),()=>m.tube([[0,0,0,.12],[.05,.9,0,.11],[-.08,1.35,.03,.11],[.06,1.8,0,.12],[.06,1.84,0,.17],[.06,1.98,0,.17]],iron,13,9))
 for(const [x,z,k,c] of [[r+1,.7,.5,'7b4a9c'],[r+1.25,-.1,.34,'c65a78'],[-r-.9,1,.42,'4a69a8']])m.at(T(x,0,z),()=>cap(m,k*1.7,k,c))
}
// Moon-dyed silk, forty ells to the bolt, out of reach of the moths. Nearly.
function silkrack(m,p,{w,d}){
 const W=w-.7,h=4.1,cols=['7a3f9f','b06fc9','4f6fc0','8e3f7a','d79ad6']
 for(let i=0;i<4;i++){const x=(i/3-.5)*W;for(const s of sides){hewn(m,[[x,-.2,s*d*.36],[x,h,s*.28]],.16,.16,p.post,{seed:i+s})}hewn(m,[[x,h-.05,-.55],[x,h-.05,.55]],.13,.13,p.post);hewn(m,[[x,1.9,-d*.23],[x,1.9,d*.23]],.11,.11,oak)}
 for(const [y,z] of [[h,-.4],[h,.4],[1.95,-d*.24],[1.95,d*.24]])hewn(m,[[-W/2-.25,y,z],[W/2+.25,y,z]],.1,.1,oak)
 const drop=(x,wide,y0,l,z,c,k)=>{for(let j=0;j<5;j++){const a=j/5,b=(j+1)/5,q=(t,s)=>[x+s*wide/2+.03*sin(t*5+k),y0-l*t,z+(.05+.22*t)*sin(t*3.4+k+s*.8)];m.wind=0;const A=q(b,-1),B=q(b,1),C=q(a,1),D=q(a,-1);for(const f of sides){const n=[0,.1,f],ids=[A,B,C,D].map((v,i)=>m.vertex(v,n,[(i===1||i===2?1:0)*wide*.5,(i<2?b:a)*l*.5],dye(c,(.84+.2*sin(a*7+k))*(f>0?1.05:.78)),15,(i<2?b:a)*.8));f>0?(m.tri(ids[0],ids[1],ids[2]),m.tri(ids[0],ids[2],ids[3])):(m.tri(ids[0],ids[2],ids[1]),m.tri(ids[0],ids[3],ids[2]))}}m.tube([[x-wide/2,y0+.02,z,.035],[x+wide/2,y0+.02,z,.035]],dye(c,1.1),15,6)}
 for(let i=0;i<6;i++)drop((i-2.5)*W/6.2,W/7.4,h+.04,2.5+.7*chance(i),i%2?.4:-.4,cols[i%5],i*1.7);for(let i=0;i<3;i++)drop((i-1)*W/3.1,W/4.2,1.98,1.35,d*.24,cols[(i+2)%5],i*2.3+1)
 m.at(chain(T(0,h+.08,0),Y(PI/2)),()=>gable(m,{w:1.5,d:W+.3,y:0,rise:.7,over:.3,end:.24,p,seed:5,scale:.6}))
 for(const [x,c] of [[-W/2+.2,'7a3f9f'],[-W/2+1.15,'4f6fc0']])m.at(T(x,0,d*.5),()=>{m.loft([[0,.36],[.34,.42],[.42,.42],[.4,.35],[.2,.3]],12,oak,6);m.loft([[.3,.36],[.33,.35]],12,c,13);for(const y of [.08,.3])m.loft([[y,.385+y*.1],[y+.05,.39+y*.1]],12,iron,13,{cap:false});hewn(m,[[.1,.3,0],[.36,1.05,.1]],.05,.05,'a8764c')})
 for(let i=0;i<4;i++)m.at(chain(T(W/2-.35-.34*(i%2),.14+.26*(i>>1),d*.47),X(PI/2)),()=>m.loft([[-.42,.13],[-.4,.15],[.4,.15],[.42,.13]],10,cols[i],15))
}
// A house in the stump of a tree that was old before there were axes.
function rootlodge(m,p,{w}){
 const r=w/2-1.5,H=5.2,c='7d5338'
 const warp=([x,y,z],a,j)=>{const k=1+(j<3?.16-.05*j:.05)*sin(a*7+.4)+.05*sin(a*3+j);return [x*k,y+(j===6?.55*sin(a*2+1)+.25*sin(a*5):0),z*k]}
 m.loft([[-.5,r*1.5],[.2,r*1.28],[.9,r*1.05],[2.2,r*.93],[3.6,r*.95],[4.7,r*1.02],[H,r*1.07]],28,c,7,{u:7,v:3.4,warp,shade:(c,j,i)=>dye(c,(.7+.07*j)*(.92+.14*(i%4===0)))})
 for(let i=0;i<9;i++)m.at(Y(i*TAU/9+.35),()=>m.tube([[.1,1.8,r*.86,.16],[0,.95,r*1.08,.28],[-.12,.3,r*1.42,.24],[.1,-.05,r*1.78,.17],[.28,-.22,r*2.05,.05]],dye(c,.86+.2*chance(i)),7,8))
 m.at(T(0,0,r*.98),()=>{m.timber(0,1.1,0,1.9,2.3,.6,dye(c,.5),7);m.at(T(0,.03,.34),()=>roundDoor(m,.86,'2f6d5e',oak));for(const s of sides)m.tube([[s*1.1,-.1,.44,.2],[s*1.08,1,.4,.15],[s*.8,1.9,.36,.13],[0,2.3,.42,.12]],dye(c,1.1),7,8);for(let i=0;i<3;i++)m.loft([[-.1,.55,.36],[.07,.55,.36],[.09,.48,.3]].map(([y,a,b])=>[y,a,b,.12*sin(i*4),.75+.6*i]),9,'8e958c',4);lamp(m,-1.2,1.95,.7,.95)})
 for(const [a,y,k] of [[1,1.6,1],[-1,1.7,1],[.5,3.45,.82],[-.6,3.3,.82],[2.3,2.2,1],[-2.2,2.6,.9]])m.at(chain(Y(a),T(0,y,r*.93)),()=>{m.timber(0,.42*k,-.1,1.05*k,1.2*k,.35,dye(c,.6),7);casement(m,0,.1,.1,.36*k,.5*k,'bower',p.light);m.at(chain(T(0,1.02*k,.1),X(-.5)),()=>shelfFungus(m,.52*k))})
 // Roofed with leaves as large as doors, overlapping like feathers.
 for(let j=0;j<4;j++){const n=[14,12,9,6][j],R=[r*1.55,r*1.25,r*.86,r*.42][j],y=[H-.1,H+.75,H+1.65,H+2.45][j];for(let i=0;i<n;i++)m.at(chain(Y((i+j*.5)*TAU/n),T(0,y,R*.46),X(.62-.07*j)),()=>leaf(m,R*.78,1.05-.12*j,dye(p.tile,(.85+.3*chance(i,j))*(1+.06*j))))}
 m.loft([[H-.3,r*.98],[H+1.3,r*.8],[H+2.8,r*.2],[H+3,.05]],14,dye(p.tile,.35),15);m.tube([[0,H+2.7,0,.12],[.1,H+3.4,.05,.08],[-.12,H+3.9,.12,.05],[.12,H+4.2,.2,.01]],'5f8a45',7,7)
 m.tube([[r*.9,3.9,0,.24],[r*1.5,4.35,.3,.17],[r*1.95,4.25,.5,.09],[r*2.1,4.05,.55,.03]],c,7,8);lamp(m,r*1.95,3.62,.5,1);for(let i=0;i<6;i++)m.card(r*(1.3+.12*i),4.55+.12*sin(i*3),.3+.2*cos(i*2),.95,.8,i,.5,.2,16,i%2?'6fb27a':'8fca86',.4)
 for(let i=0;i<5;i++)m.at(chain(Y(1.7+i*.62),T(0,.7+.55*i,r*1.0),X(-.2)),()=>shelfFungus(m,.42+.05*(i%3)))
}
function shelfFungus(m,r){m.loft([[-.02,r*.7,r*.5],[.05,r,r*.72],[.12,r*.86,r*.6],[.2,r*.35,r*.25],[.22,.03]].map(([y,a,b=a])=>[y,a,b,0,r*.35]),14,'d08a4e',14,{shade:(c,j)=>dye(c,[.7,1.25,1,.86,.8][j])})}
function leaf(m,l,w,c){
 const at=(t,s)=>[s*w*.55*pow(sin(PI*min(.98,.08+t*.9)),.8),.12*sin(t*PI)-abs(s)*.1,l*t]
 for(let i=0;i<5;i++)for(const s of sides){const a=i/5,b=(i+1)/5;sheet(m,[at(a,0),at(b,0),at(b,s),at(a,s)],[s*.2,1,.1],[dye(c,.6+.5*a),dye(c,.6+.5*b),dye(c,.8+.4*b),dye(c,.8+.4*a)],15,.5);sheet(m,[at(a,0),at(b,0),at(b,s),at(a,s)].map(([x,y,z])=>[x,y-.03,z]),[0,-1,0],dye(c,.5),15,.5)}
 m.tube([0,.35,.7,1].map(t=>{const [x,y,z]=at(t,0);return [x,y+.02,z,.045*(1.1-t)]}),dye(c,1.4),15,4)
}
// Five arches of shade. Trade happens on the carpets, gossip in the corners.
function caravanserai(m,p,{w,d}){
 const n=5,W=w-1,step=W/n,h=3.75,D=d-1,rock=dye(p.plaster,.98)
 m.at(T(0,0,-D/2),()=>{for(const k of [0,PI])m.at(Y(k),()=>{panel(m,-W/2-.3,W/2+.3,-.3,h+.55,k?.12:0,dye(rock,k?.96:.8),4,{ground:0,sky:h+1});if(k)masonry(m,-W/2-.35,W/2+.35,-.4,.8,.12,.18,p.rock,{high:.4,wide:.86,seed:3})})})
 for(const s of sides)m.at(chain(T(s*(W/2+.12),0,0),Y(s*PI/2)),()=>{panel(m,-D/2-.1,D/2+.1,-.3,h+.55,.16,rock,4,{ground:0,sky:h+1});panel(m,-D/2,D/2,0,h,-.14,dye(rock,.72),4,{out:-1,ground:0});masonry(m,-D/2-.15,D/2+.15,-.4,.8,.16,.16,p.rock,{high:.4,wide:.8,seed:s+6});m.at(T(0,1.35,.18),()=>casement(m,0,0,0,.4,.72,'dome',p.light))})
 for(let i=0;i<n;i++)m.at(T((i-(n-1)/2)*step,0,D/2),()=>{
  const q=step/2-.32;arcade(m,q,1.9,1.35,.1,.5,.32,dye(p.rock,1.18),4,11,.28)
  for(let k=0;k<12;k++){const a=PI*k/12,b=PI*(k+1)/12,v=t=>[-(q+.3)*cos(t),1.9+(1.35+.3)*sin(t)*(1-.28*abs(cos(t)))];const A=v(a),B=v(b);sheet(m,[[A[0],A[1],.1],[B[0],B[1],.1],[B[0],h+.5,.1],[A[0],h+.5,.1]],[0,0,1],[rock,rock,dye(rock,.86),dye(rock,.86)],4,.37);sheet(m,[[A[0],A[1],-.36],[B[0],B[1],-.36],[B[0],h+.5,-.36],[A[0],h+.5,-.36]],[0,0,-1],dye(rock,.7),4,.37)}
  for(const s of sides)m.relief([[s*q*.98,3.3,.13],[s*(q*.98-.24),3.5,.13],[s*q*.98,3.7,.13],[s*(q*.98+.24),3.5,.13]],.05,p.cloth,15)
  lamp(m,0,2.55,-D*.3,.78,i%2===0);if(i!==2)carpet(m,-.1,D*-.45,step*.62,1.7,i)
 })
 for(let i=0;i<=n;i++)m.at(T((i-n/2)*step,0,D/2-.13),()=>{m.loft([[-.3,.4],[.32,.4],[.42,.3],[.56,.27],[1.66,.23],[1.74,.32],[1.96,.4]],8,dye(p.rock,1.12),4,{phase:PI/8,shade:(c,j)=>dye(c,.76+.06*j)});for(const y of [.46,1.7])m.loft([[y-.05,.33],[y+.05,.34]],10,gilt,12,{cap:false})})
 m.timber(0,h+.4,-.05,W+.5,.24,D+.5,dye(rock,.86),4,.02);sheet(m,[[-W/2,h+.27,D/2],[W/2,h+.27,D/2],[W/2,h+.27,-D/2],[-W/2,h+.27,-D/2]],[0,-1,0],'7d5a3c',6)
 for(const s of [0,PI])m.at(Y(s),()=>{for(let i=0,k=round(W/.85);i<k;i++)m.at(T((i+.5-k/2)*W/k*1.02,h+.52,D/2+.12),()=>m.relief([[-.3,0],[.3,0],[.3,.32],[.14,.42],[0,.66],[-.14,.42],[-.3,.32]],.26,dye(p.rock,1.08+.1*(i%2)),4))})
 for(const x of [-1.5*step,1.5*step]){const y=t=>3.05-.75*t-.2*sin(PI*t),z=t=>D/2+.2+1.55*t;for(let j=0;j<6;j++)for(let k=0;k<3;k++){const a=x+(j/6-.5)*step*1.02,b=x+((j+1)/6-.5)*step*1.02;sheet(m,[[a,y((k+1)/3),z((k+1)/3)],[b,y((k+1)/3),z((k+1)/3)],[b,y(k/3),z(k/3)],[a,y(k/3),z(k/3)]],[0,1,.4],j%2?'f6e4bc':p.cloth,15,.5)}for(const s of sides)hewn(m,[[x+s*step*.49,-.1,z(1)-.05],[x+s*step*.49,2.34,z(1)-.05]],.09,.09,oak)}
 for(const [x,z,k,c] of [[-W/2+.55,-.9,.95,'b8663c'],[-W/2+1.2,-1.05,.7,'c98a4a'],[W/2-.6,-.9,1,'3e8b8c'],[W/2-.5,.05,.62,'b8663c'],[-.55,-1.0,.8,'c98a4a']])jar(m,x,0,z,k,c,{lid:k>.8,band:gilt});sack(m,.5,0,-.95,1.05,'d8b27e',2);sack(m,.95,0,-1.0,.9,'c98f52',4);crate(m,.1,0,-1.05,.62,.5,.55,oak,.1)
}
function carpet(m,x,z,w,l,i){
 const c=[['a8322e','e3b04a','1f6f78'],['1f6f78','e8c98a','a8322e'],['6a3a7c','e3b04a','c25a3a'],['b8502e','f0d8a0','2d5f8a'],['2d5f8a','e3b04a','a8322e']][i%5]
 m.at(chain(T(x,0,z+l/2+.35),Y(.06*sin(i*5))),()=>{const r=(a,b,y,c)=>sheet(m,[[-a,y,b],[a,y,b],[a,y,-b],[-a,y,-b]],[0,1,0],c,15,.5);r(w/2,l/2,.03,c[0]);r(w/2-.1,l/2-.1,.035,c[1]);r(w/2-.17,l/2-.17,.04,c[0]);for(let k=-1;k<=1;k++)sheet(m,[[0,.045,k*l*.27+l*.12],[w*.24,.045,k*l*.27],[0,.045,k*l*.27-l*.12],[-w*.24,.045,k*l*.27]],[0,1,0],k?c[2]:c[1],15,.5);for(let k=0;k<9;k++)for(const s of sides)m.tube([[(k/8-.5)*w*.95,.03,s*l/2,.012],[(k/8-.5)*w*.95+.02,.02,s*(l/2+.1),.008]],c[1],15,3);m.loft([[.04,.3,.22],[.14,.33,.25],[.24,.2,.15],[.26,.03]].map(([y,a,b=a])=>[y,a,b,-w*.22,-l*.24]),12,c[2],15);m.loft([[.04,.28,.22],[.13,.31,.25],[.22,.2,.15],[.24,.03]].map(([y,a,b=a])=>[y,a,b,w*.24,-l*.2]),12,c[1],15)})
}
// Catches the evening wind and pours it into the cellar, cool as a coin.
function windtower(m,p,{w}){
 const r=w/2-.75,H=9.4,rock=dye(p.plaster,1)
 for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{
  const a=y=>mix(r,r*.78,y/H),seg=(y0,y1,c,o=0)=>sheet(m,[[-a(y0)-o,y0,a(y0)+o],[a(y0)+o,y0,a(y0)+o],[a(y1)+o,y1,a(y1)+o],[-a(y1)-o,y1,a(y1)+o]],[0,0,1],c,4,.37)
  for(const [y0,y1,t] of [[-.4,.9,.72],[.9,3,.96],[3,6,1.02],[6,H,.94]])seg(y0,y1,[dye(rock,t*.92),dye(rock,t*.92),dye(rock,t),dye(rock,t)])
  masonry(m,-r-.12,r+.12,-.4,.92,r,.17,p.rock,{high:.42,wide:.8,seed:i});for(const [y,k] of [[3.05,.3],[6.1,.3],[H-.25,.34]]){seg(y,y+k,p.cloth,.05);for(const q of [y-.05,y+k])m.timber(0,q,a(q)+.02,a(q)*2+.16,.08,.12,gilt,12);const n=5;for(let j=0;j<n;j++)m.at(T(((j+.5)/n-.5)*a(y)*2,y+k/2,a(y)+.05),()=>m.relief([[0,-k*.38,.02],[.14,0,.02],[0,k*.38,.02],[-.14,0,.02]],.02,gilt,12))}
  for(const y of [4.4,5.3,7.4,8.3])for(const s of [-1,0,1])hewn(m,[[s*a(y)*.62,y,a(y)-.2],[s*a(y)*.62,y+.03,a(y)+.5]],.14,.14,oak,{seed:s+y})
  if(i%2)casement(m,0,1.55,a(1.6)+.02,.32,.62,'dome',p.light);if(i===0)m.at(T(0,0,a(.6)),()=>portal(m,.6,1.45,.08,dye(p.rock,1.15),p.cloth))
  // Tall throats at the crown, each with its own fluttering strip.
  const b=r*.86;m.at(T(0,H,0),()=>{for(let j=0;j<4;j++)hewn(m,[[(j/3*2-1)*b,0,b],[(j/3*2-1)*b,2.5,b]],.24,.34,rock,{tex:4,seed:j});for(let j=0;j<3;j++){const x=(j-1)*b*2/3;sheet(m,[[x-b/3,.02,b-.42],[x+b/3,.02,b-.42],[x+b/3,2.45,b-.42],[x-b/3,2.45,b-.42]],[0,0,1],'3a2a2c',-17);m.at(T(x,2.02,b-.05),()=>arcade(m,b/3-.11,0,.3,.08,.22,.14,dye(p.rock,1.15),4,5));m.wind=.9;sheet(m,[[x-.11,.85,b+.04],[x+.11,.8,b+.08],[x+.12,1.95,b-.05],[x-.12,1.95,b-.05]],[0,0,1],j%2?'f3dfae':p.cloth,15);m.wind=0}
   hewn(m,[[-b-.24,-.02,b+.1],[b+.24,-.02,b+.1]],.28,.34,dye(p.rock,1.15),{tex:4});hewn(m,[[-b-.24,2.56,b+.1],[b+.24,2.56,b+.1]],.26,.36,dye(p.rock,1.15),{tex:4});for(let j=0;j<4;j++)m.at(T((j-1.5)*b*.6,2.68,b+.08),()=>m.relief([[-.2,0],[.2,0],[.2,.2],[0,.46],[-.2,.2]],.24,dye(p.rock,1.1),4))})
 })
 m.at(T(0,H,0),()=>{m.timber(0,2.62,0,r*1.72,.16,r*1.72,rock,4,.02);m.loft([[2.66,.82],[2.9,.84],[3.2,.72],[3.48,.42],[3.62,.12],[3.72,.06]],16,p.tile,8,{u:4});m.loft([[3.6,.1],[3.76,.17],[3.92,.07],[4.4,.012]],9,gilt,12)})
 for(const s of sides)lamp(m,s*.98,2.1,r+.3,.8);jar(m,r+.12,0,r+.18,.8,'3e8b8c',{lid:true,band:gilt});jar(m,-r-.05,0,r+.25,.62,'b8663c')
}
// All roof. Foxrun hunters say walls only give the wind something to push.
function lodge(m,p,{w,d}){
 const W=w-.9,D=d-2.2,H=6.6,z=-.4,c='8a5636'
 const line=t=>[W/2*(1-t)*(1+.12*sin(PI*t)),H*t]
 m.at(T(0,0,z),()=>{
  for(const s of sides){const surf=(t,u)=>{const [x,y]=line(1-t*.965);return [s*(x+.1),y+.05-.1*(1-u*u)*(1-t),u*(D/2+.75)]};cover(m,surf,p,{seed:s+4,scale:1.05,rows:8});for(const k of sides){const q=Array.from({length:9},(_,i)=>{const [x,y,zz]=surf(i/8,k);return [x+s*.04,y+.02,zz+k*.05]});q.unshift([-s*.5,H+.72,k*(D/2+.8)]);hewn(m,q,.24,.42,c,{facing:[0,0,1]})}m.at(T(s*(W/2+.05),0,0),()=>{for(let i=0;i<7;i++)stone(m,-.3,.3,-.3,.34,(i/3-1)*D/2,.42,'938d88',i)})}
  hewn(m,[[0,H+.02,-D/2-.9],[0,H-.04,0],[0,H+.02,D/2+.9]],.3,.32,c)
  for(const k of sides)m.at(chain(T(0,0,k*D/2),Y(k>0?0:PI)),()=>{
   // Round logs, saddle by saddle, up to the attic glass.
   for(let j=0;j<11;j++){const y=.18+j*.33,x=line(min(1,(y+.1)/H))[0]-.12;for(const s of sides){const gap=k>0&&y<2.15?.74:0;if(x>gap+.1)log(m,[s*max(gap,.001),y,0],[s*x,y,0],.175,{n:9,seed:j+s,taper:1,c:'a06a42'})}}
   sheet(m,[[-line(.02)[0],0,-.1],[line(.02)[0],0,-.1],[0,H*.97,-.1]],[0,0,1],dye(c,.42),6)
   const x=line(.62)[0];hewn(m,[[-x-.7,3.86,.08],[x+.7,3.86,.08]],.28,.34,c);m.at(T(0,4,.06),()=>{const a=1.02,g=[[-a,.02],[a,.02],[.36,1.62],[-.36,1.62]];sheet(m,g.map(([x,y])=>[x,y,0]),[0,0,1],p.light,-24,.8);for(const [A,B] of [[g[0],g[1]],[g[1],g[2]],[g[2],g[3]],[g[3],g[0]],[[0,0],[0,1.62]],[[-.76,.68],[.76,.68]]])hewn(m,[[...A,.05],[...B,.05]],.13,.15,c)})
  })
  m.at(T(0,0,D/2+.05),()=>{m.at(T(0,.05,.1),()=>planked(m,1.36,2.05,'7a3526',{seed:3}));for(const s of sides)hewn(m,[[s*.82,-.1,.12],[s*.78,2.3,.12]],.24,.26,c);hewn(m,[[-1.1,2.36,.14],[1.1,2.36,.14]],.28,.3,c);m.at(T(0,2.98,.3),()=>foxmask(m));for(const s of sides)m.tube([[s*.16,3.42,.2,.05],[s*.5,3.72,.25,.045],[s*.62,4.1,.3,.035],[s*.56,4.42,.3,.006]],'e6d3b0',-17,6),m.tube([[s*.5,3.72,.25,.035],[s*.86,3.86,.34,.028],[s*.98,4.12,.36,.005]],'e6d3b0',-17,5)
   for(let i=0;i<7;i++)hewn(m,[[(i-3)*.62,.12,.1],[(i-3)*.62,.12,1.5]],.58,.12,oak,{facing:[0,1,0],seed:i});for(const s of sides){lamp(m,s*1.32,1.95,.42,.9);m.at(T(s*2,.18,.72),()=>s>0?logpile(m,1.05,.85,.55,{seed:3,r:.1}):barrelseat(m))}for(let i=0;i<2;i++)hewn(m,[[-.8,.02-.02*i,1.72+.3*i],[.8,.02-.02*i,1.72+.3*i]],.32,.1,oak,{facing:[0,1,0]})})
  m.at(T(W*.27,0,-D*.18),()=>chimney(m,1.05,.95,H+.6,'9b8f86',{pots:1,ground:2.4,seed:6}))
 })
}
function barrelseat(m){cask(m,-.25,0,0,.8);m.loft([[0,.24],[.42,.21],[.46,.26],[.52,.25]].map(([y,r])=>[y,r,r,.45,.1]),9,'a87549',6)}
function foxmask(m){
 const f='d8692c';m.relief([[-.3,.08,.1],[-.42,.5,.02],[-.16,.32,.12],[.16,.32,.12],[.42,.5,.02],[.3,.08,.1],[.1,-.2,.2],[0,-.36,.26],[-.1,-.2,.2]],.16,f,6);for(const s of sides){m.relief([[s*.06,-.02,.24],[s*.28,.06,.15],[s*.12,-.18,.24]],.05,'f3e4cc',6);m.loft([[.08,.03],[.13,.04],[.16,.012]].map(([y,r])=>[y,r,r,s*.14,.2]),6,'2b1c1a',-17)}m.loft([[-.36,.03],[-.3,.05],[-.26,.02]].map(([y,r])=>[y,r,r,0,.27]),7,'2b1c1a',-17)
}
// The whale gave its bones. In return nobody in Northlight may waste a candle.
function whalehall(m,p,{w,d}){
 const W=w/2-.7,D=d-2.6,n=9,H=4.6,bone='ece1cc',z0=-D/2-.4
 for(const s of sides)m.at(chain(T(s*(W-.35),0,-.4),Y(s*PI/2)),()=>masonry(m,-D/2,D/2-.6,-.4,.95,.1,.26,'8b8f9c',{high:.36,wide:.7,seed:s+3}))
 const rib=(t,s,k)=>[s*W*k*pow(sin(min(1,t)*PI/2+.0),.62)*(1-.1*(1-t)),H*k*pow(max(0,cos(t*PI/2)),.72)]
 for(let i=0;i<n;i++){const u=i/(n-1),z=z0+D*u,k=.82+.2*sin(PI*(.18+u*.72));for(const s of sides){const path=Array.from({length:9},(_,j)=>{const t=.04+j/8*.96,[x,y]=rib(t,s,k);return [x*1.03,y+.1,z+.05*sin(j+i),.085+.075*sin(PI*(j/8*.8+.1))]});path.push([s*W*k*1.02,-.2,z,.13]);m.tube(path,bone,-17,8,.8)}
  m.loft([[H*k-.1,.24,.2],[H*k+.1,.3,.24],[H*k+.24,.2,.15],[H*k+.5,.06,.05]].map(([y,a,b])=>[y,a,b,0,z]),8,bone,-17)}
 // Hides laced between the ribs, patched wherever a storm found them.
 for(let i=0;i<n-2;i++){const a=i/(n-1),b=(i+1)/(n-1),ka=.82+.2*sin(PI*(.18+a*.72)),kb=.82+.2*sin(PI*(.18+b*.72));for(const s of sides)for(let j=0;j<7;j++){const q=(t,k,u,o)=>{const [x,y]=rib(t,s,k);return [x*(.985-o),y+.05-o,z0+D*u]},t0=.02+j/7*.98,t1=.02+(j+1)/7*.98,mid=(a+b)/2,km=(ka+kb)/2,tone=dye(chance(i,j,s)>.86?'b9a27c':i%2?'8b6a50':'9c7a5a',.8+.3*chance(i,j,s+1));for(const [u0,u1,k0,k1,o0,o1] of [[a,mid,ka,km,0,.05],[mid,b,km,kb,.05,0]]){const v=[q(t1,k0,u0,o0),q(t1,k1,u1,o1),q(t0,k1,u1,o1),q(t0,k0,u0,o0)];sheet(m,v,[s*(.2+t0),1.1-t0,0],[dye(tone,.8),dye(tone,.8),tone,tone],14,.5);sheet(m,v.map(([x,y,z])=>[x*.97,y-.04,z]),[-s*(.2+t0),t0-1.1,0],dye(tone,.42),14,.5)}}}
 for(const s of sides)snow(m,(t,u)=>{const [x,y]=rib(.02+t*.7,s,.98);return [x*1.02,y+.16,z0+D*.39+u*D*.4]},{to:.52,deep:.16,seed:s+3})
 // Back wall, then the skull: jaws for a doorway and a lamp where it thought.
 m.at(chain(T(0,0,z0+.1),Y(PI)),()=>boards(m,-W*.86,W*.86,0,x=>max(.4,H*.86*pow(max(0,1-pow(abs(x)/W/.92,2.2)),.6)),0,p.plank,{seed:3}))
 const zf=z0+D*(n-3)/(n-1);m.at(T(0,0,zf),()=>{boards(m,-W*.92,-.75,0,x=>H*.9*pow(max(0,1-pow(abs(x)/W/.97,2.3)),.6),0,p.plank,{seed:5});boards(m,.75,W*.92,0,x=>H*.9*pow(max(0,1-pow(abs(x)/W/.97,2.3)),.6),0,p.plank,{seed:6});boards(m,-.75,.75,2.1,x=>H*.9*pow(max(0,1-pow(abs(x)/W/.97,2.3)),.6),0,p.plank,{seed:7});m.at(T(0,.04,.05),()=>planked(m,1.4,2.02,'3f6f87',{seed:2}));for(const s of sides)casement(m,s*1.6,1.1,.08,.32,.42,p.style,p.light)
  for(const s of sides)lamp(m,s*1,1.9,.42,.9)})
 const zj=z0+D+1.35;m.at(T(0,0,zj),()=>{for(const s of sides)m.tube([[s*1.75,-.25,.1,.3],[s*1.72,1.1,.12,.25],[s*1.36,2.6,.05,.22],[s*.72,3.75,-.05,.19],[s*.12,4.5,-.1,.13],[0,4.72,-.1,.04]],bone,-17,10,.8);for(const s of sides)for(let i=0;i<7;i++){const t=.16+i*.105,y=mix(.6,3.9,t*1.1),x=s*(1.6-1.35*pow(t*1.1,2));m.tube([[x*.92,y,.12,.05],[x*.78,y-.1,.2,.035],[x*.7,y-.26,.22,.004]],'fbf3e0',-17,5)}flag(m,0,3.6,.2,.62,1.2,p.cloth)
  m.at(T(0,3.02,.14),()=>lamp(m,0,-.72,0,.9,false))})
 fishrack(m,W+.05,.6)
}
function fishrack(m,x,z){for(const k of [-.8,.8])hewn(m,[[x,0,z+k],[x,1.9,z+k]],.09,.09,oak);hewn(m,[[x,1.85,z-.95],[x,1.85,z+.95]],.07,.07,oak);for(let i=0;i<5;i++)m.at(chain(T(x,1.8,z-.6+.3*i),Y(PI/2)),()=>fish(m,.5,'b5bfca'))}
// Cut from the glacier in autumn. By spring the family moves next door.
function iceden(m,p,{w,d}){
 const r=w/2-.6,ice='b9dcf0',z=-.7,rad=y=>r*pow(max(0,1-pow(y/3.15,2.3)),.55)
 m.at(T(0,0,z),()=>{
  m.loft([[-.3,r*.97],[.8,rad(.8)-.07],[1.6,rad(1.6)-.08],[2.3,rad(2.3)-.08],[2.85,rad(2.85)-.08],[3.05,.2]],24,'7fb8dc',-17);const rows=9
  for(let j=0;j<rows;j++){const y0=-.25+j*.36,y1=y0+.36,a=rad(max(0,y0)),b=rad(min(3.1,y1)),k=max(6,round(a*TAU/.86)),lean=Math.atan2(a-b,.36);for(let i=0;i<k;i++){const t=(i+(j%2)*.5+.12*(chance(i,j)-.5))*TAU/k;if(cos(t)>.93&&y0<1.2)continue;m.at(chain(Y(t),T(0,y0,a),X(-lean)),()=>stone(m,-a*Math.tan(PI/k)*.97,a*Math.tan(PI/k)*.97,.012,hypot(.36,a-b)-.01,-.03,.12,dye(ice,.94+.12*chance(i,j,2)),i+j*7,-17))}}
  m.loft([[2.98,.5],[3.08,.48],[3.14,.3],[3.16,.05]],10,'eaf6fd',-17);m.at(T(.7,2.35,-.6),()=>m.tube([[0,0,0,.13],[.05,1.05,0,.12],[.05,1.1,0,.18],[.05,1.24,0,.18]],iron,13,9))
  for(const a of [1.15,-1.15,2.6])m.at(chain(Y(a),T(0,.95,rad(1.2)-.02),X(-.3)),()=>{sheet(m,Array.from({length:12},(_,i)=>[.32*cos(i*TAU/12),.3+.32*sin(i*TAU/12),.14]),[0,0,1],'ffc766',-24,1);for(let i=0;i<9;i++)m.at(chain(T(0,.3,.02),Z(i*TAU/9)),()=>stone(m,-.14,.14,.32,.52,0,.2,'e2f1fa',i,-17))})
 })
 // Barrel tunnel, hides for a curtain and light from the seal-oil lamps.
 const f=z+r+1.25;for(let j=0;j<4;j++)m.at(T(0,0,z+r-.35+j*.52),()=>{for(let i=0;i<8;i++){const a=PI*i/8,b=PI*(i+1)/8,q=(t,k)=>[-k*cos(t),1.5*k*sin(t)*.98],v=[q(a,.95),q(b,.95),q(b,1.24),q(a,1.24)],tone=dye(ice,.95+.12*chance(i,j));sheet(m,v.map(([x,y])=>[x,y,.25]),[0,0,1],tone,-17);sheet(m,[[...v[3],.25],[...v[2],.25],[...v[2],-.28],[...v[3],-.28]],[v[3][0]+v[2][0],v[3][1]+v[2][1],0],dye(tone,1.05),-17);sheet(m,[[...v[0],.25],[...v[1],.25],[...v[1],-.28],[...v[0],-.28]],[-v[0][0]-v[1][0],-v[0][1]-v[1][1],0],'ffd79a',-17)}})
 m.at(T(0,0,f-.75),()=>{sheet(m,[[-.92,0,0],[.92,0,0],...Array.from({length:7},(_,i)=>[.92*cos(PI*i/6),1.42*sin(PI*i/6)+.02,0])],[0,0,1],'ffa84a',-2);for(const s of sides)m.tube([[s*.5,1.25,.08,.2],[s*.78,.7,.1,.16],[s*.8,.05,.08,.22]],'8b6a50',14,7,.5)});m.light(0,.9,f+.3,5.5,1.1,'ffb25c',.03)
 m.loft([[-.05,r+.7,r+.55],[.16,r+.42,r+.3],[.3,r+.05,r-.02]].map(([y,a,b])=>[y,a,b,0,z]),26,'eef6fc',-17,{cap:false,warp:([x,y,zz],a)=>[x*(1+.05*sin(a*5)),y,zz*(1+.05*cos(a*4))]})
 sled(m,r-.15,f-.35);log(m,[-r+.1,.12,f],[-r+.7,.12,f+.4],.12,{seed:3});m.at(chain(T(-r+.15,.12,f-.55),X(-.4)),()=>{for(const s of sides)m.tube([[s*.2,-.1,0,.03],[s*.2,1.5,0,.03],[s*.2,1.7,.12,.02]],oak,6,5)})
}
function sled(m,x,z){m.at(chain(T(x,0,z),Y(-.5)),()=>{for(const s of sides){m.tube([[s*.3,.06,-.75,.04],[s*.3,.06,.55,.04],[s*.3,.2,.85,.035],[s*.3,.46,.9,.03]],oak,6,6);for(const k of [-.55,0,.45])hewn(m,[[s*.3,.06,k],[s*.27,.36,k]],.06,.06,oak)}for(let i=-2;i<=2;i++)hewn(m,[[i*.13,.4,-.75],[i*.13,.4,.62]],.11,.05,'b9543a',{facing:[0,1,0]});crate(m,0,.43,-.25,.5,.36,.42,oak);sack(m,.02,.43,.3,.62,'c9b28a',2)})}
// A frozen waterfall turned tenement. Rent is paid in fish.
function roost(m,p,{w}){
 const r=w/2-.5,ice='a8d4ee';for(let i=0;i<8;i++){const a=i*2.4,q=i?r*(.42+.3*chance(i)):0,h=i?2.4+3.2*chance(i,2):6.6,k=i?.42+.3*chance(i,3):.85;m.loft([[-.4,k*1.25],[.2,k*1.12],[h*.4,k*.86],[h*.75,k*.55],[h,k*.12],[h+.1,.02]].map(([y,b])=>[y,b,b,q*cos(a)*(1-.18*y/h),q*sin(a)*(1-.18*y/h)]),7,ice,-17,{smooth:false,warp:([x,y,z],t,j)=>[x+.05*sin(t*3+j),y,z+.05*cos(t*2+j)],shade:(c,j,s)=>dye(c,(.78+.07*j)*(.86+.28*chance(s,i)))})}
 m.loft([[-.1,r+.25],[.18,r+.05],[.42,r*.72]],18,'eef6fc',-17,{warp:([x,y,z],a)=>[x*(1+.07*sin(a*4)),y,z*(1+.07*cos(a*3))]})
 const ledge=[[.2,1.25,.95],[1.7,2,.92],[3.3,1.55,.98],[4.6,2.75,.84],[.9,3.6,.72],[2.7,4.3,.62],[5.6,1.05,1.02]]
 for(const [i,[a,y,k]] of ledge.entries())m.at(chain(Y(a),T(0,y,r*k*.72)),()=>{m.loft([[-.34,.16,.12],[-.05,.52,.4],[.04,.56,.44],[.08,.46,.36]],9,'d8ecf8',-17,{smooth:false});m.at(T(0,.06,.02),()=>nest(m,0,0,0,.62,'d9eef6'));if(i%2===0)m.at(chain(T(.05,.2,.08),Y(i),S(1.25)),()=>songbird(m,i%4?'f4f7fa':'5d86b4'));for(let q=0;q<3;q++)m.tube([[(q-1)*.3,-.05,.36,.04],[(q-1)*.3,-.42-.2*chance(i,q),.36,.004]],'d6ecfa',-1,5)})
 m.light(0,2.2,0,6,.5,'9fd6ff',.02)
}
// Twelve stalls, one bay per season, and a groom asleep in the last one.
function stables(m,p,{w,d}){
 const W=w-1.1,D=d-1.5,h=2.95,n=4,step=W/n
 let roof;m.at(Y(PI/2),()=>{roof=gable(m,{w:D,d:W,y:h,rise:2.55,p,seed:8,over:.72,end:.5,curl:1})})
 m.at(chain(T(0,0,-D/2),Y(PI)),()=>{panel(m,-W/2,W/2,0,h,0,p.plaster,5);masonry(m,-W/2-.1,W/2+.1,-.4,1,0,.2,p.rock,{seed:4});for(let i=0;i<=n;i++)hewn(m,[[(i/n-.5)*W,.9,.03],[(i/n-.5)*W,h,.03]],.24,.22,p.post);for(let i=0;i<n;i++)casement(m,((i+.5)/n-.5)*W,1.55,.03,.32,.4,p.style,p.light)})
 for(const s of sides)m.at(chain(T(s*W/2,0,0),Y(s*PI/2)),()=>{panel(m,-D/2,D/2,0,h,0,p.plaster,5);sheet(m,[[-D/2,h,0],[D/2,h,0],...Array.from({length:7},(_,k)=>{const x=D/2*(1-k/3);return [x,roof.peak(x)-.03,0]})],[0,0,1],dye(p.plaster,.86),5);masonry(m,-D/2-.1,D/2+.1,-.4,1,0,.2,p.rock,{seed:s+8});for(const x of [-D/2,0,D/2])hewn(m,[[x,.9,.04],[x,h,.04]],.24,.22,p.post);for(const k of sides)brace(m,[k*D*.46,1.1,.05],[k*D*.06,h-.15,.05],.17,.17,p.post,.12*k);hewn(m,[[-D/2,h,.05],[D/2,h,.05]],.26,.24,p.post);m.at(T(0,h+.9,.05),()=>horseshoe(m))})
 for(let i=0;i<n;i++)m.at(T(((i+.5)/n-.5)*W,0,D/2),()=>{
  const q=step/2-.26;sheet(m,[[-q,0,-1.3],[q,0,-1.3],[q,h,-1.3],[-q,h,-1.3]],[0,0,1],'3a2a22',6);for(const s of sides)sheet(m,[[s*q,0,0],[s*q,0,-1.3],[s*q,h,-1.3],[s*q,h,0]],[-s,0,0],'5a4030',6)
  m.at(T(0,1.98,.02),()=>arcade(m,q,0,.72,.1,.34,.28,dye(p.rock,1.1),4,9));for(let k=0;k<9;k++){const a=PI*k/9,b=PI*(k+1)/9,v=t=>[-(q+.25)*cos(t),1.98+(.72+.25)*sin(t)],A=v(a),B=v(b);sheet(m,[[A[0],A[1],.06],[B[0],B[1],.06],[B[0],h,.06],[A[0],h,.06]],[0,0,1],dye(p.plaster,.92),5)}
  if(i===n-1){hay(m,0,0,-.55,q*1.7,1.25,1.2,4);tool(m,'fork',-q+.2,.35,.2,.08,1.5)}else{m.at(T(0,.02,.06),()=>{boards(m,-q+.03,q-.03,.06,1.12,0,p.cloth,{wide:.3,seed:i,ragged:.02});for(const y of [.2,1.1])hewn(m,[[-q,y,.1],[q,y,.1]],.15,.08,'f0dcb4');hewn(m,[[-q+.1,.26,.1],[q-.1,1.02,.1]],.12,.06,'f0dcb4')});stallhorse(m,i)}
  lamp(m,q+.26,2.2,.42,.78,i%2===0)
 })
 for(let i=0;i<=n;i++)m.at(T((i/n-.5)*W,0,D/2),()=>{for(let k=0;k<5;k++)stone(m,-.27-.04*(k%2),.27+.04*(k%2),k*.4,(k+1)*.4,-.06,.24,dye(p.rock,1.05),k+i);hewn(m,[[0,2,.05],[0,h,.05]],.24,.22,p.post)})
 hewn(m,[[-W/2-.1,h,D/2+.05],[W/2+.1,h,D/2+.05]],.28,.26,p.post)
 m.at(T(0,h+2.3,0),()=>{for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{boards(m,-.62,.62,0,.95,.62,p.plank,{seed:i,wide:.24});for(let j=0;j<3;j++)hewn(m,[[-.42,.35+.17*j,.68],[.42,.35+.17*j,.68]],.13,.06,'f0dcb4',{facing:[0,.6,1],ends:false})});hipped(m,{w:1.24,d:1.24,y:.95,rise:1.25,over:.34,p,seed:3,scale:.5})})
 m.at(T(-W/2+.2,0,D/2+.85),()=>{cask(m,0,0,0,.92)});hay(m,W/2-.4,0,D/2+.9,1.2,.75,.9,6);m.at(T(W/2-1.5,0,D/2+.95),()=>{m.loft([[0,.2],[.34,.26],[.36,.22],[.1,.16]],10,oak,6);m.loop(0,.36,0,.24,.012,iron,13,10,.6)})
}
function horseshoe(m){m.tube(Array.from({length:11},(_,i)=>{const a=-.35*PI+i*1.7*PI/10;return [.34*cos(a),.34*sin(a),.06,.05]}),gilt,12,6)}
// Only the heads come out before breakfast.
function stallhorse(m,i){
 const c=['7a452a','d8c7ab','4a3835'][i],mane=['2f211e','f4ead2','1f1a1c'][i];m.at(chain(T([.1,-.15,.05][i],0,0),Y([.25,-.3,.1][i])),()=>{
  m.tube([[0,1.05,-.75,.34],[0,1.35,-.32,.28],[0,1.72,.02,.2],[0,1.98,.22,.165]],c,14,11,1.25);m.tube([[0,2.02,.12,.15],[0,2,.36,.165],[0,1.84,.6,.125],[0,1.7,.8,.105],[0,1.66,.9,.075]],c,14,10,1.18);m.loft([[1.6,.05],[1.68,.09],[1.76,.06]].map(([y,r])=>[y,r,r,0,.87]),8,dye(c,.6),14)
  for(const s of sides){m.tube([[s*.085,2.1,.14,.045],[s*.11,2.26,.13,.04],[s*.1,2.36,.15,.004]],c,14,6);m.loft([[1.95,.015],[1.985,.03],[2.02,.012]].map(([y,r])=>[y,r,r,s*.145,.42]),6,'1c1414',-17);m.tube([[s*.12,1.9,.58,.015],[s*.16,1.92,.3,.015],[s*.1,2.12,.18,.015]],'8a3a2a',14,4)}m.tube([[-.13,1.82,.62,.017],[0,1.95,.68,.017],[.13,1.82,.62,.017]],'8a3a2a',14,4)
  for(let k=0;k<8;k++){const t=k/7;m.tube([[0,mix(2.2,1.5,t),mix(.16,-.4,t),.055],[.12,mix(2.06,1.36,t),mix(.05,-.5,t),.055],[.2,mix(1.86,1.14,t),mix(.04,-.48,t),.01]],dye(mane,.9+.2*chance(k,i)),14,5)}if(i!==2)sheet(m,[[-.045,2.06,.47],[.045,2.06,.47],[.03,1.8,.745],[-.03,1.8,.745]],[0,.7,.7],'f4ead8',14)})
}
export const folk={skep,moothall,goosepalace,burrow,capcottage,silkrack,rootlodge,caravanserai,windtower,lodge,whalehall,iceden,roost,stables}
