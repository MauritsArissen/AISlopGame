// Places somebody still lives, or something. Each people builds with what
// its country throws away: hides, hulls, tusks, thread and other folk's roofs.
import {local,sheet,boards,cover,gable,hipped,planked,log,logpile,wheel,crate,sack,jar,hay,tool,ladder,strawTone,turf,wagon,
 hewn,stone,masonry,shingles,snow,chance,mix,dye,lamp,flag,sides,oak,walnut,gilt,iron,linen,bark,cut,moss,
 T,X,Y,Z,S,chain,TAU,PI} from './kit.mjs'
import {brace,drum} from '../masonry.mjs'
import {arcade} from '../joinery.mjs'
import {gem} from '../../models/regalia.mjs'
import {rng} from '../../../../shared/world.mjs'
import {boulder,rubble,creeper} from './ruins.mjs'
const {sin,cos,abs,min,max,round,floor,hypot,pow}=Math

// Hide or canvas pulled over poles, sagging between them. surf(u,v) runs
// round and down. Seams show where one beast ends and another begins.
function hide(m,surf,n,rows,c,{seams=4,seed=0,mat=15,wind=0,patch=.5}={}){
 for(const f of [1,-1]){
  const g=[];for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){
   const u=i/n,v=j/rows,p=surf(u,v),a=surf(min(1,u+.01),v),b=surf(max(0,u-.01),v),d=surf(u,min(1,v+.01)),e=surf(u,max(0,v-.01))
   const x=a.map((q,k)=>q-b[k]),y=d.map((q,k)=>q-e[k]);let q=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];const l=(hypot(...q)||1)*(q[1]*.4+q[0]*p[0]+q[2]*p[2]<0?-1:1)*f
   const seam=abs(((u*seams+.13*sin(v*5+seed))%1+1)%1-.5)>.46,patchy=chance(floor(u*seams+.13*sin(v*5+seed)),floor(v*2.4),seed)
   g.push(m.vertex(p.map((w,k)=>w+q[k]/l*.02*f*f),q.map(w=>w/l),[u*n*.24,v*rows*.24],dye(c,(seam?.55:.78+patch*.5*patchy)*(f>0?1:.55)*(.86+.2*(1-v))),mat,wind*v))}
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+n+1;const P=k=>m.v.slice(g[k]*14,g[k]*14+3),A=P(b),B=P(b+1),C=P(a+1);const nx=(B[1]-A[1])*(C[2]-A[2])-(B[2]-A[2])*(C[1]-A[1]),ny=(B[2]-A[2])*(C[0]-A[0])-(B[0]-A[0])*(C[2]-A[2]),nz=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]),N=m.v.slice(g[b]*14+3,g[b]*14+6)
   if(nx*N[0]+ny*N[1]+nz*N[2]>=0){m.tri(g[b],g[b+1],g[a+1]);m.tri(g[b],g[a+1],g[a])}else{m.tri(g[b],g[a+1],g[b+1]);m.tri(g[b],g[a],g[a+1])}}
 }
}
const tusk=(m,path,c='ecdcb6')=>m.tube(path,c,4,9)
function skull(m,k=1,c='e6d6b0',horns=true){
 m.at(S(k),()=>{m.loft([[-.34,.1,.13,0,.2],[-.2,.15,.2,0,.17],[0,.2,.24,0,.08],[.2,.27,.27,0,0],[.38,.25,.24,0,-.03],[.5,.1,.1,0,-.05]],10,c,4)
  for(const s of sides){m.tube([[s*.13,.12,.22,.05],[s*.15,.13,.3,.075]],'191218',-1,7);m.tube([[s*.05,-.18,.36,.02],[s*.06,-.17,.42,.035]],'191218',-1,6);if(horns)m.tube([[s*.2,.34,0,.09],[s*.5,.42,0,.08],[s*.72,.66,.04,.05],[s*.68,.95,.06,.005]],'c9b48c',4,7)}})
}
const fire=(m,r=.5,k=1)=>{for(let i=0;i<7;i++){const a=i*2.4,q=r*(.2+.55*chance(i));m.tube([[q*cos(a),.1,q*sin(a),.16*k],[q*cos(a)*.8+.05,.42*k,q*sin(a)*.8,.13*k],[q*cos(a)*.4,.95*k*(.7+.5*chance(i,2)),q*sin(a)*.4,.004]],i%2?'ffb03a':'ff7a2a',-2,6)}m.light(0,.9*k,0,8*k,1.3,'ff8a3a',.12)}
const spikes=(m,x0,x1,h,c,seed=0,lean=.2)=>{const n=round((x1-x0)/.42);for(let i=0;i<n;i++){const x=mix(x0,x1,(i+.5)/n),l=h*(.78+.36*chance(i,seed));m.at(chain(T(x,0,0),X(lean*(chance(i,seed,2)-.3)),Z((chance(i,seed,3)-.5)*.2)),()=>{m.tube([[0,-.4,0,.2],[0,l*.6,0,.19],[.02,l*.84,0,.17],[.03,l+.34,0,.012]],dye(bark,.8+.5*chance(i,seed,4)),7,7);m.tube([[.01,l*.82,0,.176],[.03,l+.35,0,.012]],dye(cut,.9),6,7)})}}

function mine(m,p){
 const rock='b3a698'
 for(const [x,y,z,w,h,d,s] of [[0,-.8,-2,10.2,7.4,7,1],[-3.6,-.6,-1,5.4,5,5.6,2],[3.8,-.6,-1.4,5.2,4.4,5.4,3],[-1.6,-.6,-3.2,6.4,6.6,4.4,4],[2.4,-.5,1.4,3.4,4,3,5],[-2.8,-.5,1.5,3.2,3.6,2.8,6]])boulder(m,x,y,z,w,h,d,rock,{seed:s,mossy:2})
 for(let i=0;i<9;i++){const a=-.4+i*.48;m.card(6.2*cos(a),.36,-1.2+5*sin(a),1.1,.8,i,0,0,18,'93b45f',.7)}
 m.at(T(0,0,2.2),()=>{
  sheet(m,[[-1.5,-.1,.35],[1.5,-.1,.35],[1.32,2.9,.35],[-1.32,2.9,.35]],[0,0,1],'0f0c12',-1)
  for(let k=0;k<3;k++){const z=.6+k*.62;for(const s of sides)hewn(m,[[s*1.62,-.2,z],[s*1.4,3.1,z]],.36,.4,p.post,{seed:k+s});hewn(m,[[-1.9,3.2,z],[1.9,3.22,z]],.4,.42,p.post,{seed:k});if(k<2)for(let i=0;i<6;i++)hewn(m,[[-1.6+i*.64,3.44,z-.3],[-1.6+i*.64,3.46,z+.95]],.5,.1,dye(p.plank,.8+.3*chance(i,k)),{facing:[0,1,0]})}
  for(const s of sides)brace(m,[s*1.45,2.1,1.9],[s*.6,3.1,1.9],.2,.2,p.post,.1)
  m.at(chain(T(0,3.75,1.95),Z(-.06)),()=>{boards(m,-1.05,1.05,-.3,.3,0,'b98a56',{wide:.7,back:false});m.tube([[-.5,-.05,.1,.05],[.05,.12,.1,.05],[.5,-.08,.1,.02]],'5c3a28',6,5);m.tube([[.05,.12,.1,.04],[.05,-.2,.1,.035]],'5c3a28',6,5)})
  lamp(m,-1.55,2.45,2.15,1);lamp(m,1.55,2.45,2.15,1);for(const [x,h] of [[-1.2,.5],[-1,.34],[1.15,.42]]){m.tube([[x,3.42,2,.07],[x,3.42+h,2,.055]],'f0e2c4',-1,7);m.tube([[x,3.44+h,2,.02],[x,3.52+h,2,.035],[x,3.66+h,2,.002]],'ffbf5a',-2,6)}
  // Rails, sleepers and a cart of very ordinary rock with one good candle.
  for(let i=0;i<7;i++)hewn(m,[[-.95,.02,.7+i*.62],[.95,.02,.72+i*.62]],.24,.14,dye(oak,.7),{facing:[0,1,0],seed:i});for(const s of sides)hewn(m,[[s*.55,.12,.3],[s*.55,.12,4.9]],.09,.12,'8a8791',{tex:13})
 })
 m.at(chain(T(4.6,0,3.7),Y(-.24)),()=>{for(const s of sides)for(const z of [-.6,.6])m.at(chain(T(s*.55,.3,z),Y(PI/2)),()=>wheel(m,.3,{spokes:5,c:iron,rim:iron,thick:.1}));for(let i=0;i<4;i++)m.at(chain(T(0,.42,0),Y(i*PI/2)),()=>{const a=i%2?1.05:.62,b=i%2?.62:1.05;m.at(X(.12),()=>boards(m,-a,a,0,.86,b,p.plank,{wide:.36,seed:i}));hewn(m,[[-a-.06,.9,b+.12],[a+.06,.9,b+.12]],.1,.1,iron,{tex:13})});for(let i=0;i<9;i++)boulder(m,(chance(i)-.5)*.9,1.05+.1*chance(i,2),(chance(i,3)-.5)*1.6,.56,.5,.5,i%4===0?'7fe0d8':rock,{seed:i})})
 m.at(T(-4.7,0,4.1),()=>{crate(m,-.4,0,0,.95,.8,.9,oak,.1);crate(m,.55,0,.15,.7,.6,.7,'8a6440',-.3);crate(m,-.3,.8,0,.6,.5,.6,'94704a',.5);sack(m,.9,0,-.5,1,'c9a878',2)})
 tool(m,'pick',-3.2,4.4,.3,.2);tool(m,'spade',-2.9,4.5,.34,-.1);rubble(m,3,5.2,.9,7,rock,3,.5);rubble(m,-6,2.2,.7,6,rock,4,.6)
}
// A tree old enough to have a front door. Nobody can remember fitting it.
function hollowoak(m,p){
 const wood='7a5a45',r=rng(4471),turnAt=t=>.42*sin(t*3+.6)+.26*sin(t*5+2)+.12*sin(t*9)
 const rows=[[-.6,5.6],[0,4.9],[.7,4.05],[1.7,3.45],[3.2,3.05],[5,2.85],[7,2.7],[8.6,2.75],[10,3.1],[11.2,3.2],[12,2.2]]
 const dense=[];for(let i=0;i<30;i++){const y=mix(-.6,12,i/29);let k=1;while(rows[k][0]<y-1e-9)k++;const a=rows[k-1],b=rows[k],u=(y-a[0])/(b[0]-a[0]);dense.push([y,a[1]+(b[1]-a[1])*u*u*(3-2*u)])}
 const g=(x,s)=>Math.exp(-((x/s)**2))
 m.loft(dense.map(([y,q])=>[y,q,q]),46,wood,7,{u:7,v:5,warp:([x,y,z],t)=>{const root=max(0,1-(y+.2)/2.6),k=1+(.1+.26*root)*turnAt(t+y*.05),door=g(((t+PI)%TAU)-PI,.36)*g((y-1.9)/1.9,1)*(y<4.4?1:.2);return [x*k*(1-.34*door),y,z*k*(1-.34*door)]},shade:(c,j)=>dye(c,.66+.4*min(1,j/12)+.06*(j%2))})
 // The hollow has a bark lintel, a warm light and too many knots like eyes.
 m.at(T(0,0,2.55),()=>{sheet(m,[[-.95,.2,.0],[.95,.2,.0],[1,2.2,.0],[.6,3.2,.0],[0,3.7,.0],[-.6,3.2,.0],[-1,2.2,.0]],[0,0,1],'1a1118',-1);sheet(m,[[-.5,.3,.03],[.5,.3,.03],[.55,1.8,.03],[0,2.6,.03],[-.55,1.8,.03]],[0,0,1],'ff9a3c',-2);for(const s of sides)m.tube([[s*1.3,-.1,.5,.4],[s*1.12,1.2,.36,.3],[s*1.1,2.3,.24,.28],[s*.72,3.4,.16,.27],[s*.05,3.9,.14,.24]],dye(wood,1.15),7,9);m.light(0,1.6,1.2,8,1.1,'ffa04a',.06)})
 for(const [t,y] of [[-.75,5.6],[.7,5.4]])m.at(chain(Y(t),T(0,y,2.62)),()=>{m.tube(Array.from({length:15},(_,i)=>[.42*cos(i*TAU/14),.3*sin(i*TAU/14),.1,.13]),dye(wood,1.1),7,7);sheet(m,Array.from({length:12},(_,i)=>[.38*cos(i*TAU/12),.26*sin(i*TAU/12),.08]),[0,0,1],'1a1118',-1);m.loft([[-.06,.1,.06],[0,.13,.07],[.06,.1,.06]].map(([a,b,c])=>[a,b,c,0,.1]),8,'9dff9a',-2)})
 for(let i=0;i<13;i++){const t=i*2.4+.6,l=5.4+2*chance(i);if(abs(((t+PI)%TAU)-PI)<.4)continue;m.tube([[2.6*sin(t),1.9,2.6*cos(t),.72],[3.7*sin(t+.05),.8,3.7*cos(t+.05),.56],[4.8*sin(t+.12),.3,4.8*cos(t+.12),.38],[l*sin(t+.2),-.2,l*cos(t+.2),.07]],dye(wood,.86+.2*chance(i,2)),7,8)}
 const heart=[0,13,0]
 for(let i=0;i<11;i++){const t=i*2.4,l=3.3+1.9*chance(i),y=11.4+2.6*chance(i,3)+(i>7?2:0),x=l*sin(t),z=l*cos(t);m.tube([[.9*sin(t),9.6,.9*cos(t),.9],[x*.4,y*.92,z*.4,.56],[x*.8,y*1.02,z*.8,.3],[x,y+.9,z,.03]],wood,7,8);m.tube([[x*.55,y*.96,z*.55,.24],[x*.8+cos(t),y+.8,z*.8-sin(t),.14],[x*.95+1.6*cos(t),y+1.2,z*.95-1.6*sin(t),.01]],wood,7,6);m.clump([x*.94,y+1.1,z*.94],2.7,15,16,dye('e9c98a',.86+.26*chance(i,5)),.6,heart,r,{size:1.4});if(i%2)m.clump([x*.62+1.4*cos(t),y+2.1,z*.62-1.4*sin(t)],2.1,11,16,dye('f0b673',.9+.2*chance(i,6)),.6,heart,r,{size:1.4})}
 m.clump([0,16.6,0],2.9,16,16,'f2d08e',.6,heart,r,{size:1.4})
 for(let i=0;i<9;i++){const t=-1.3+i*.33+(i>3?.6:0);m.at(chain(Y(t),T(0,2.2+.55*i,2.92-.03*i)),()=>{m.loft([[-.07,.1,.08],[0,.52,.44],[.07,.44,.36],[.12,.1,.08]].map(([y,a,b])=>[y,a,b,0,.18]),10,i%2?'e0a35a':'c9663f',4)})}
 for(let i=0;i<6;i++){const t=.6+i*1.1,x=4.4*sin(t),z=4.4*cos(t);m.tube([[x,11.3,z,.02],[x,8.6-1.5*chance(i),z,.02]],'c9b48a',15,4);m.at(T(x,8.4-1.5*chance(i),z),()=>{m.loft([[-.2,.04],[-.14,.13],[.04,.13],[.12,.05]],8,'ffd27a',-2);m.loop(0,.14,0,.05,.02,iron,13,8)})}
}
function logdeck(m,p){
 for(let j=0;j<4;j++)for(let i=0;i<5-j;i++){const z=(i-(4-j)/2)*.72,y=.34+j*.6,k=.36*(.88+.2*chance(i,j));log(m,[-3.5+.3*chance(i,j,2),y,z],[3.4-.3*chance(i,j,3),y+.03,z],k,{n:10,seed:i+j*5})}
 for(const s of sides)for(const z of sides)hewn(m,[[s*2.4,-.3,z*1.86],[s*2.4,1.9,z*1.94]],.2,.2,oak,{seed:s+z});for(const s of sides)m.tube([[s*1.5,.1,1.95,.03],[s*1.5,1.4,1.5,.03],[s*1.5,2.6,0,.03],[s*1.5,1.4,-1.5,.03],[s*1.5,.1,-1.95,.03]],'c9a66a',15,5)
 for(let i=0;i<14;i++){const a=i*2.4,x=3.4*sin(a),z=2.1+.3*cos(a);m.at(chain(T(x,.05,z),Y(a)),()=>sheet(m,[[-.16,0,-.06],[.16,.02,-.06],[.14,.03,.08],[-.14,0,.07]],[0,1,0],dye(cut,.8+.4*chance(i)),6))}
 log(m,[3.1,-.05,1.9],[3.1,.52,1.9],.34,{seed:4});m.at(chain(T(3.1,.52,1.9),Z(-.5)),()=>{hewn(m,[[0,0,0],[.03,.95,0]],.05,.06,'a8764c');m.relief([[-.02,.72,-.04],[.3,.62,-.04],[.34,1,-.04],[-.02,.94,-.04]],.08,'9a9aa6',13)})
}
function hoist(m,p){
 const c=p.post
 for(const s of sides)for(const z of [-1.5,1.2])hewn(m,[[s*1.75,-.3,z],[s*1.3,5.1,z*.72]],.36,.36,c,{seed:s+z});for(const s of sides){hewn(m,[[s*1.32,5,-1.5],[s*1.32,5,1.3]],.32,.34,c);brace(m,[s*1.66,1.4,-1.35],[s*1.42,3.8,.95],.2,.2,c,.05);hewn(m,[[s*1.6,2.2,-1.4],[s*1.6,2.2,1.1]],.2,.2,c)}for(const z of [-1.1,.9])hewn(m,[[-1.7,4.9,z],[1.7,4.9,z]],.3,.32,c)
 // A jib swings out over the road with a trunk already on the hook.
 hewn(m,[[0,4.7,-.4],[0,8.2,.1]],.42,.42,c);hewn(m,[[0,6.6,-1.7],[0,8,4.3]],.34,.36,c,{facing:[1,0,0]});m.tube([[0,8.15,.1,.035],[0,8.05,4.2,.035]],'c9a66a',15,5);m.at(chain(T(0,7.75,4.1),Y(PI/2)),()=>wheel(m,.32,{spokes:0,c:iron,rim:iron,thick:.14}));m.tube([[0,7.5,4.38,.035],[0,3.4,4.38,.035]],'c9a66a',15,5);m.loop(0,3.25,4.38,.16,.05,iron,13,10)
 for(const s of sides)m.tube([[0,3.12,4.38,.035],[s*1.1,2.62,4.38,.035],[s*1.1,2.1,4.38,.035]],'c9a66a',15,5);log(m,[-2.1,2.25,4.3],[2.1,2.32,4.46],.36,{n:11,seed:7})
 m.at(T(0,1.1,-1.8),()=>{m.at(Z(PI/2),()=>{m.loft([[-1.2,.22],[1.2,.22]],12,oak,6);for(let i=0;i<9;i++)m.loft([[-.7+i*.16,.25],[-.62+i*.16,.28],[-.55+i*.16,.25]],12,'c9a66a',15,{cap:false})});for(const s of sides)m.at(chain(T(s*1.35,0,0),Y(PI/2)),()=>{for(let i=0;i<4;i++)m.at(Z(i*PI/2+.4),()=>hewn(m,[[0,0,0],[0,.95,0]],.09,.09,oak))})})
 for(let i=0;i<5;i++)hewn(m,[[-1.2+i*.6,5.3,-1.4],[-1.2+i*.6,5.3,1.2]],.56,.1,dye(p.plank,.8+.3*chance(i)),{facing:[0,1,0]});ladder(m,[1.2,0,2.6],[.9,5.2,1.1],.55);lamp(m,-1.4,3.9,1.15,1)
}
// The choir loft of the burnt cathedral, rebuilt by something with claws.
function ashnest(m,p){
 const char='3a3136',ash='6d6468',ember='ff7a26'
 for(let i=0;i<11;i++){if(i===0||i===10)continue;const a=i*TAU/11+.2856;m.at(chain(Y(a),T(0,0,11.4)),()=>{
  const h=8.4+3.6*chance(i);m.at(X(-.16),()=>{boulder(m,0,-.7,0,3.6,h,2.8,'5b5058',{seed:i,spire:.82})})
  if(i%2){boulder(m,1.8,-.3,.8,1.6,1.5,1.4,'5b5058',{seed:i});boulder(m,-1.7,-.3,1,1.2,1,1.3,'5b5058',{seed:i+3})}})}
 // Organ pipes stand in ranks between the rocks. Two of them still sound.
 for(let i=0;i<13;i++){const t=PI+(i-6)*.135,h=6.8-.5*abs(i-6)+.7*(i%2);m.at(chain(Y(t),T(0,0,9.4),X(-.06),Z((chance(i)-.5)*.09)),()=>{const c=['a8783f','8f6a45','c0914c'][i%3];m.loft([[-.3,.1],[.5,.12],[.9,.3],[1,.32],[h,.32],[h+.04,.38],[h+.16,.38],[h+.14,.28],[h-.4,.26]],11,c,12,{shade:(c,j)=>dye(c,j<3?.5:j===4?1.1:.86)});m.relief([[-.2,1.15,.3],[.2,1.15,.3],[0,1.75,.28]],.05,'1c1418',-1);if(i%5===1){m.loft([[h-.1,.25],[h+.05,.24]],10,ember,-2)}for(let k=0;k<2;k++)m.loop(0,2.2+k*1.9,0,.34,.05,'5b4636',12,12)})}
 // A bed of coins and candlesticks, dished where the weight goes.
 m.at(T(0,0,-5.4),()=>{const dome=(t,q)=>{const r=4.9*q;return [r*sin(t),1.35*(1-q*q)**.7*(1-.42*Math.exp(-((q/.42)**2)))+.05,r*.76*cos(t)]};m.loft([[-.3,4.9,3.75],[.1,4.8,3.6],[.55,4.2,3.15],[.95,3.4,2.55],[1.14,2.5,1.9],[1,1.5,1.1],[.86,.5,.4]],24,'c98f34',12,{u:8,v:3,warp:([x,y,z],t,j,i)=>[x*(.95+.1*chance(i,j)),y+.14*(chance(i,j,2)-.5),z*(.95+.1*chance(i,j,3))]})
  for(let i=0;i<150;i++){const t=i*2.39996,q=Math.sqrt((i+.5)/150),[x,y,z]=dome(t,q);m.at(chain(T(x,y+.03,z),Y(t),X((chance(i)-.5)*1.1),Z((chance(i,2)-.5)*1.1)),()=>m.loft([[-.03,.13],[.03,.13]],7,dye('f2bf4a',.8+.4*chance(i,3)),12))}
  for(let i=0;i<9;i++){const t=i*2.1,q=.45+.5*chance(i,6),[x,y,z]=dome(t,q);m.at(chain(T(x,y,z),Y(t),X(.5*(chance(i)-.5)+.3)),()=>{const k=i%4;if(k===0){m.loft([[0,.2],[.06,.2],[.1,.06],[.5,.05],[.56,.16],[.8,.24],[.86,.23]],10,gilt,12)}else if(k===1)gem(m,0,.2,0,.24,['ff5a4a','5fd0ff','8dff8a'][i%3],1.3);else if(k===2){m.loft([[0,.24],[.05,.24],[.1,.06],[.75,.05],[.8,.13]],9,gilt,12);m.loft([[.8,.07],[1.1,.06]],8,'f3e6cd',-1)}else{m.loop(0,.2,0,.28,.06,gilt,12,16);for(let s=0;s<6;s++)m.at(Y(s*TAU/6),()=>m.tube([[0,.2,.28,.05],[0,.44,.3,.01]],gilt,12,5))}})}
  for(const [x,z,k] of [[-1.1,.3,1],[.2,.8,1.1],[1.1,-.1,.95]])m.at(chain(T(x,.75,z),Z(x*.2),S(k)),()=>m.loft([[-.3,.2],[-.1,.42],[.2,.5],[.55,.42],[.85,.24],[1,.05]],12,'5a2a30',10,{smooth:false,shade:(c,j)=>dye(c,.7+.12*j)}))})
 for(let i=0;i<16;i++){const a=chance(i,31)*TAU,q=3+7*chance(i,32),x=q*sin(a),z=q*cos(a);if(z>6&&abs(x)<3)continue;i%3?boulder(m,x,-.12,z,.5+.5*chance(i),.34,.5,i%2?'8d8288':'5b5058',{seed:i}):m.tube([[x,.1,z,.09],[x+.6,.16,z+.3,.07],[x+1.1,.1,z+.2,.1]],'dccba4',4,6)}
 m.light(0,2.4,-4.4,13,1.5,'ff8a3a',.1);m.at(chain(T(6.4,0,3.4),Y(-.7)),()=>{m.at(chain(T(0,.55,0),Z(.4)),()=>skull(m,1.7,'cdbb96',true))})
}
function webgrove(m,p){
 const silk='efe8f2',wood='6b5a5e'
 const tree=(x,z,h,r,seed)=>{m.tube([[x,-.5,z,r*1.7],[x+.1,.6,z,r*1.15],[x-.2*sin(seed),h*.45,z+.1,r*.9],[x+.3*sin(seed*2),h*.75,z-.1,r*.6],[x+.5*sin(seed),h,z,r*.12]],wood,7,10);for(let i=0;i<5;i++){const a=i*2.4+seed,y=h*(.42+.12*i),l=1.5+1.4*chance(i,seed);m.tube([[x,y,z,r*.5],[x+l*.55*sin(a),y+.5,z+l*.55*cos(a),r*.32],[x+l*sin(a),y+.35+.8*chance(i,seed,2),z+l*cos(a),.03]],wood,7,6);m.tube([[x+l*.6*sin(a),y+.5,z+l*.6*cos(a),r*.2],[x+l*.8*sin(a+.5),y+1.2,z+l*.8*cos(a+.5),.01]],wood,7,5)}for(let i=0;i<6;i++){const a=i*TAU/6+seed;m.tube([[x+r*sin(a),.5,z+r*cos(a),r*.5],[x+r*2.4*sin(a),.05,z+r*2.4*cos(a),r*.3],[x+r*3.4*sin(a+.2),-.2,z+r*3.4*cos(a+.2),.03]],wood,7,6)}}
 tree(-6,-3.8,10,.55,1);tree(5.9,-4.4,10.4,.56,2);tree(.4,-6,11,.6,3);tree(-6.8,3.6,7,.4,4);tree(6.7,3,7.4,.42,5)
 // An orb between each pair of trunks, sagging a little under dew.
 const web=(a,b,y,r,seed)=>{const c=[(a[0]+b[0])/2,y,(a[1]+b[1])/2],dx=(b[0]-a[0]),dz=b[1]-a[1],l=hypot(dx,dz),u=[dx/l,0,dz/l],at=(t,q)=>[c[0]+u[0]*q*cos(t),c[1]+q*sin(t)-.1*(1-abs(sin(t)))*q/r,c[2]+u[2]*q*cos(t)+.12*sin(q*2)]
  const n=13;for(let i=0;i<n;i++){const t=i*TAU/n+seed*.1,out=i%3===0?l*.5+.2:r*1.12;m.tube([[...c,.022],[...at(t,min(out,r*1.4)*.5),.016],[...at(t,min(out,r*1.5)),.012]],silk,-1,4)}
  for(let k=1;k<8;k++)for(let i=0;i<n;i++){if(chance(i,k,seed)<.09)continue;const q=r*k/7.4,t0=i*TAU/n+seed*.1,t1=t0+TAU/n,m0=(t0+t1)/2;m.tube([[...at(t0,q),.018],[...at(m0,q*.955),.018],[...at(t1,q),.018]],silk,-1,3);if((i+k)%9===0)m.tube([[...at(m0,q*.955+.02),.01],[...at(m0,q*.955),.045],[...at(m0,q*.955-.03),.01]],'c9f0ff',-2,5)}}
 web([-6,-3.8],[.4,-6],4.6,2.5,1);web([.4,-6],[5.9,-4.4],5.4,2.2,2);web([-6.8,3.6],[-6,-3.8],3.8,2.3,3)
 for(let i=0;i<8;i++){const [x,z,y,l]=[[-3.6,-4.6,7.6,1.1],[3.4,-5,7.9,1.4],[-5.6,-1.4,5.8,.9],[5.2,-2,6.4,1.5],[-.8,-5.4,8.2,1.2],[6.4,1,5,1],[-6.6,1.6,5,1.2],[2.2,-5.4,6.2,.8]][i];m.tube([[x,y+2,z,.02],[x,y,z,.03]],silk,-1,4);m.at(T(x,y,z),()=>{m.loft([[0,.05],[-.14,.22],[-l*.45,.36],[-l*.85,.32],[-l*1.1,.16],[-l*1.2,.03]].reverse(),11,'e8e0ea',15,{warp:([a,b,c],t,j)=>[a*(1+.1*sin(t*3+i+j)),b,c]});for(let k=0;k<5;k++)m.loop(0,-l*(.2+.18*k),0,.35-.03*abs(k-2),.022,dye(silk,.8),15,10);if(i===3)m.tube([[0,-l*1.15,.12,.09],[.02,-l*1.5,.2,.08],[.02,-l*1.55,.4,.05]],'5b3a2a',14,6)})}
 // A bobbin the size of a wagon. The thread is dyed, so somebody cares.
 m.at(chain(T(1.9,1.05,-1.8),Y(.4),Z(PI/2)),()=>{m.loft([[-1.05,.95],[-1,1.03],[-.85,1.03],[-.8,.95]],20,oak,6,{smooth:false});m.loft([[.8,.95],[.85,1.03],[1,1.03],[1.05,.95]],20,oak,6,{smooth:false});for(let i=0;i<14;i++)m.loft([[-.79+i*.113,.76],[-.735+i*.113,.82+.03*chance(i)],[-.68+i*.113,.76]],18,['b75a9a','d07ab0','9a4a88'][i%3],15,{cap:false});for(const y of [-1.06,1.06])m.loft([[y-.01,.2],[y+.01,.2]],10,'2a1c22',-1)})
 m.tube([[1.4,.4,-.9,.04],[.2,.05,.6,.04],[-1.4,.05,.2,.04],[-2.2,.05,1.6,.04],[-.6,.05,2.6,.035]],'d07ab0',15,5);for(const [x,z,r] of [[-2.8,-2.4,.34],[-3.4,-2,.42],[-2.9,-1.6,.3],[-3.6,-2.8,.36],[-2.4,-3,.4]])m.loft([[0,r*.6],[r*.5,r],[r*1.2,r*.95],[r*1.8,r*.5],[r*1.95,.03]].map(([y,q])=>[y,q,q,x,z]),10,'e9dcc6',-17)
 for(const s of sides)m.tube([[s*4.4,-.1,2.6,.05],[s*4.4,1.6,2.6,.05],[s*4.4,1.66,2.6,.09],[s*4.4,1.75,2.6,.02]],'d5dbe2',13,6)
}
function ogrehall(m,p){
 const hideC='a9805c',W=8,D=10.6,z=-1
 for(const s of sides){for(let j=0;j<6;j++)log(m,[s*(W/2-.1),.25+j*.62,z-D/2],[s*(W/2-.1)+.04,.27+j*.62,z+D/2],.37,{n:9,seed:j+s});for(let i=0;i<4;i++)hewn(m,[[s*(W/2+.3),-.3,z-D/2+.6+i*3.1],[s*(W/2+.3),4,z-D/2+.6+i*3.1]],.36,.36,p.post,{seed:i})}
 m.at(chain(T(0,0,z-D/2+.2),Y(PI)),()=>{for(let j=0;j<6;j++)log(m,[-W/2,.25+j*.62,0],[W/2,.27+j*.62,0],.36,{n:9,seed:j+9})})
 for(const s of sides)for(let j=0;j<6;j++)log(m,[s*1.35,.25+j*.62,z+D/2-.2],[s*W/2,.27+j*.62,z+D/2-.2],.36,{n:9,seed:j+s*7})
 // Hides over a crooked ridge, laced to the wall logs with gut.
 const ridge=v=>6.9+.5*sin(v*5)-.4*sin(v*PI);for(const s of sides)hide(m,(u,v)=>{const q=z-D/2-.9+u*(D+2),y=mix(ridge(u),3.5,v)-.38*sin(v*PI)*(.6+.4*sin(u*17))+.16*sin(u*23)*v*v;return [s*(W/2+.75)*v,y,q]},26,9,hideC,{seams:5,seed:s+2,mat:14})
 hewn(m,Array.from({length:8},(_,i)=>[0,ridge(i/7)+.06,z-D/2-1.2+i/7*(D+2.7)]),.4,.4,p.post);for(let i=0;i<6;i++)for(const s of sides){const q=z-D/2+.2+i*2.05;hewn(m,[[s*4.8,3.5,q],[0,ridge((q-z+D/2+.9)/(D+2))+.24,q],[-s*.7,ridge((q-z+D/2+.9)/(D+2))+1.15,q]],.17,.17,oak,{seed:i+s})}
 for(const e of sides)m.at(chain(T(0,0,z+e*(D/2+.05)),Y(e>0?0:PI)),()=>{for(let i=0;i<9;i++){const x=-3.6+i*.9,h=3.6+3*(1-abs(x)/4);if(e>0&&abs(x)<1&&false)continue;hewn(m,[[x,e>0&&abs(x)<1.2?3.7:3.4,0],[x*.94,h,0]],.72,.2,dye(bark,.8+.4*chance(i,e)),{seed:i,facing:[0,0,1]})}})
 // The door is the open mouth of something, and the hinges are its tusks.
 m.at(T(0,0,z+D/2+.1),()=>{sheet(m,[[-1.35,-.1,.0],[1.35,-.1,.0],[1.35,3.7,.0],[-1.35,3.7,.0]],[0,0,1],'140f14',-1);sheet(m,[[-1.2,0,.02],[1.2,0,.02],[1,1.5,.02],[0,2.3,.02],[-1,1.5,.02]],[0,0,1],'4a1f14',-1);m.at(T(0,-.05,.3),()=>fire(m,.42,.85));for(let i=0;i<5;i++)m.at(chain(T(0,.05,.35),Y(i*1.3)),()=>log(m,[.55,0,0],[.05,.2,0],.09,{seed:i}));for(const s of sides){tusk(m,[[s*2.3,-.3,1.3,.46],[s*2.55,1.6,1.5,.42],[s*2.2,3.6,1.4,.3],[s*1.1,5,1.1,.14],[s*.35,5.4,.9,.02]]);for(let i=0;i<3;i++)m.loft([[.6+i*.5,.5],[.8+i*.5,.5]].map(([y,r])=>[y,r,r,s*(2.42+.05*i),1.38]),10,i%2?'8f3a2c':'c9a25a',15);hide(m,(u,v)=>[s*(1.35-.75*u*(1-.3*v)),3.6-3.3*v,.12+.14*sin(u*9+v*2)],7,8,'8f3a2c',{seams:2,seed:s,wind:.4})}m.at(T(0,4.35,.55),()=>skull(m,2.1));m.light(0,1.4,1.4,8,1.2,'ff8a3a',.08)})
 for(const s of sides){m.at(T(s*3.4,0,z+D/2+1.2),()=>{hewn(m,[[0,-.2,0],[0,2.6,0]],.2,.2,oak);m.at(T(0,2.75,0),()=>skull(m,.8,'e6d6b0',s>0));for(let i=0;i<3;i++)m.tube([[0,2.3,0,.02],[(i-1)*.2,1.8,.12,.02],[(i-1)*.24,1.4,.14,.035]],i%2?'c9a25a':'e6d6b0',4,5)});m.at(T(s*(W/2+.9),0,z-1.6*s),()=>logpile(m,1.6,1.1,1,{seed:s+3}))}
 flag(m,-4.6,5.4,z+D/2-.3,1.1,2.6,'8f3a2c')
}
function cauldron(m,p){
 for(let i=0;i<9;i++){const a=i*TAU/9;boulder(m,1.2*cos(a),-.12,1.2*sin(a),.58,.46,.52,'8a8480',{seed:i})}for(let i=0;i<6;i++){const a=i*TAU/6+.3;log(m,[1*cos(a),.12,1*sin(a)],[.1*cos(a),.4,.1*sin(a)],.12,{seed:i})}fire(m,.7,.9)
 for(let i=0;i<3;i++){const a=i*TAU/3+.5;hewn(m,[[1.6*cos(a),-.2,1.6*sin(a)],[-.14*cos(a),4,-.14*sin(a)]],.17,.17,oak,{seed:i})}m.tube(Array.from({length:7},(_,i)=>[.03*sin(i*2),3.6-i*.24,0,.045]),iron,13,5);for(const s of sides)m.tube([[0,2.15,0,.04],[s*.5,2,0,.04],[s*.85,1.62,0,.05]],iron,13,5)
 m.loft([[.62,.28],[.72,.62],[1,.9],[1.32,.95],[1.56,.86],[1.62,.94],[1.7,.94],[1.7,.8],[1.5,.78]],18,'4b4650',13,{shade:(c,j)=>dye(c,[.6,.75,.95,1.1,1,1.3,1.4,.6,.4][j])});m.loft([[1.52,.8],[1.56,.78]],18,'7fa04a',11);for(let i=0;i<6;i++){const a=i*2.4,q=.5*chance(i);m.loft([[1.55,.09],[1.62,.1],[1.68,.05]].map(([y,r])=>[y,r,r,q*cos(a),q*sin(a)]),7,i%3?'a9c96a':'d98a4a',-17)}m.tube([[.2,1.4,.2,.05],[.7,2,.35,.05],[1.1,2.5,.45,.045]],oak,6,6);m.tube([[-.4,1.5,.3,.07],[-.5,1.85,.35,.06],[-.46,2.05,.36,.1],[-.44,2.1,.36,.03]],'ecdcb6',4,7)
}
function gillhut(m,p){
 // Half a hull, one giant clam and enough net to hold the argument together.
 const shell='a8746f'
 for(let i=0;i<7;i++){const a=i*TAU/7+.45;hewn(m,[[2.25*sin(a),-.5,2.25*cos(a)],[2*sin(a),1.2,2*cos(a)]],.24,.24,'7a6250',{seed:i})}
 m.loft([[.75,2.35],[.95,2.5],[1.05,2.4]],16,'94775c',6,{smooth:false});drum(m,()=>1.92,1.05,3.2,'a58a66',{high:.72,wide:.46,proud:.08,seed:2});m.loft([[1,1.88],[3.2,1.88]],16,dye('5b4636',.7),6)
 for(let i=0;i<16;i++){const a=i*TAU/16;if(abs(((a+PI)%TAU)-PI)<.4)continue;m.tube(Array.from({length:7},(_,k)=>[2.08*sin(a+.12*sin(k*2.2)),3.2-k*.34,2.08*cos(a+.12*sin(k*2.2)),.022]),'c9c0a0',15,4)}
 const n=17,ridge=t=>1+.09*Math.cos(t*n);m.loft([[2.9,2.9],[3.08,3],[3.4,2.86],[3.95,2.4],[4.6,1.6],[5.2,.7],[5.5,.16]].map(([y,r],j)=>[y,r,r*.94,0,-.05*j]),51,shell,-17,{u:9,warp:([x,y,z],t,j)=>{const k=1+(.1*abs(sin(t*n/2))-.05)*(1-j/8);return [x*k,y+(j<2?.16*abs(sin(t*n/2)):0),z*k]},shade:(c,j)=>dye(c,[.6,.8,1,1.08,1.16,1.1,1][j])})
 for(let i=0;i<n;i++){const a=(i+.5)*TAU/n;m.tube([[2.98,3.02],[2.86,3.36],[2.4,3.95],[1.6,4.62],[.72,5.22],[.2,5.52]].map(([r,y],j)=>[r*sin(a),y+.04,r*.94*cos(a)-.05*j,.17*(1-.12*j)]),i%2?'b57f78':'8f5f66',-17,6,.7)}for(const [y,r] of [[3.42,2.86],[4.02,2.36]])m.loft([[y-.05,r+.02,(r+.02)*.94],[y+.05,r-.04,(r-.04)*.94]],34,'7d525c',-17,{cap:false})
 m.at(T(0,1,1.9),()=>{sheet(m,[[-.55,0,.12],[.55,0,.12],[.55,1.2,.12],[0,1.75,.12],[-.55,1.2,.12]],[0,0,1],'0f1a20',-1);for(let i=0;i<7;i++){const t=PI*i/6;m.at(chain(T(-.68*cos(t),1.1+.68*sin(t),.2),Z(PI/2-t)),()=>m.loft([[-.02,.13,.06],[.12,.16,.07],[.24,.03,.03]],7,i%2?'f0d9c4':'e8a48c',4))}for(let i=0;i<4;i++)m.card(-.36+i*.24,.8,.2,.3,1.4,0,0,0,18,'4f8a5c',.7);m.light(0,.8,.8,6,.9,'7fe8c8',.05)})
 ladder(m,[0,-.1,3.1],[0,1,2.3],.9,'8a6f55');for(let i=0;i<5;i++){const a=.9+i*1.05;m.at(chain(Y(a),T(0,2.4+.3*(i%2),2.2)),()=>{m.loft([[-.12,.05,.03],[0,.22,.07],[.14,.2,.06],[.24,.05,.03]],9,['f0d9c4','e8a48c','c9d8e0'][i%3],4)})}
 for(const s of sides){hewn(m,[[s*2.7,-.3,1.9],[s*2.72,2.5,1.9]],.13,.13,oak);}hewn(m,[[2.72,2.4,1.9],[2.2,2.45,-.6]],.08,.08,oak);for(let i=0;i<4;i++)m.at(T(2.66-.12*i,2.36,1.6-.55*i),()=>{m.tube([[0,0,0,.012],[0,-.16,0,.012]],'c9c0a0',15,4);m.loft([[-.62,.16,.03],[-.52,.03,.03],[-.38,.11,.05],[-.2,.07,.04],[-.14,.02,.02]],8,i%2?'8fb0c0':'c9a87a',13)})
}
function shelltotem(m,p){
 m.tube([[0,-.5,0,.34],[0,2.4,0,.29],[.03,4.3,0,.24]],'6b5648',7,9);const eye=(x,y,z,r)=>{m.tube([[x,y,z-.06,r],[x,y,z+.05,r]],'f4e8cc',4,9);m.tube([[x,y,z+.05,r*.5],[x,y,z+.1,r*.45]],'16202a',-1,7)}
 for(const [j,[y,c]] of [[.9,'5d8f7a'],[2,'c4683f'],[3.1,'4f7fa0']].entries())m.at(T(0,y,0),()=>{m.loft([[-.48,.36,.4],[-.3,.52,.6],[.1,.56,.62],[.36,.46,.5],[.48,.34,.38]],16,dye(c,.72),-17,{warp:([a,b,d],t)=>[a,b,d*(d>0?1.12:1)]});for(const s of sides)eye(s*.24,.2,.56,.15);m.tube([[-.42,-.16,.5,.05],[0,-.2,.76,.07],[.42,-.16,.5,.05]],dye(c,.5),6,5);for(let i=0;i<6;i++)m.tube([[-.34+i*.136,-.14,.68-.5*(abs(-.34+i*.136))**1.6,.045],[-.34+i*.136,-.36,.68-.5*(abs(-.34+i*.136))**1.6,.004]],'f4e8cc',4,5);for(const s of sides)for(let i=0;i<4;i++)m.tube([[s*.5,.3-.14*i,.05,.05],[s*(.95+.06*i),.52-.24*i,-.12,.03],[s*(1.1+.05*i),.5-.3*i,-.16,.004]],i%2?'e0a04a':'d9743a',4,5)})
 m.at(T(0,4.4,0),()=>{for(let i=0;i<7;i++){const a=-1.2+i*.4;m.tube([[0,-.1,0,.08],[.5*sin(a),.45*cos(a)+.1,0,.1],[.78*sin(a),.8*cos(a)+.1,0,.02]],i%2?'f0d9c4':'e8a48c',4,7)}gem(m,0,.2,.12,.17,'7ffce0');m.light(0,.3,.5,6,.8,'7fe8c8',.05)});for(let i=0;i<5;i++){const a=i*1.3;boulder(m,.8*cos(a),-.1,.8*sin(a),.55,.36,.5,'9a958a',{seed:i})}
}
function hidetent(m,p){
 const c='b98a5a',n=7
 for(let i=0;i<n;i++){const a=(i+.5)*TAU/n;hewn(m,[[2.75*sin(a),-.2,2.75*cos(a)],[.12*sin(a),4.3,.12*cos(a)],[-.62*sin(a),5.6,-.62*cos(a)]],.14,.14,oak,{seed:i});if(i%2)m.tube([[-.62*sin(a),5.5,-.62*cos(a),.02],[-.8*sin(a),5.2,-.8*cos(a)+.1,.03],[-.86*sin(a),4.9,-.86*cos(a),.005]],'a93a2c',15,4)}
 hide(m,(u,v)=>{const t=.36+u*(TAU-.72),dip=.24*abs(sin(t*n/2))*sin(v*PI),r=mix(.24,2.72,v)-dip+.06*sin(t*13)*v;return [r*sin(t),mix(4.35,.04+.14*abs(sin(t*5)),v**.94),r*cos(t)]},36,10,c,{seams:7,seed:3,mat:14,patch:.8})
 for(const s of sides)hide(m,(u,v)=>{const t=s*(.36-.0*u),r=mix(.24,2.72,v);return [r*sin(t)+s*.7*u*v,mix(4.35,.1,v**.94)-.1*u,r*cos(t)+.34*u*v+.05*sin(u*8)]},5,9,dye(c,.8),{seams:1,seed:s,mat:14,wind:.3})
 sheet(m,[[-.92,.03,2.3],[.92,.03,2.3],[.1,4,.3],[-.1,4,.3]],[0,.4,.9],'140e12',-1);m.light(0,1.1,1.6,6,1,'ff9a4a',.08)
 for(let i=0;i<11;i++){const t=.7+i*.49;m.tube([[2.66*sin(t),.3,2.66*cos(t),.02],[3.05*sin(t),.02,3.05*cos(t),.03]],'c9a66a',15,4)}m.at(T(0,3.2,1.05),()=>m.at(X(-.5),()=>skull(m,.72,'e6d6b0',true)))
 for(const [t,q] of [[1.6,'a93a2c'],[2.9,'5b3f6a'],[4.4,'d99a3a']])m.at(chain(Y(t),T(0,1.7,1.78),X(-.52)),()=>{m.tube([[-.3,-.3,0,.05],[0,.3,.01,.06],[.3,-.3,0,.05]],q,15,5);m.tube([[-.2,-.05,.01,.04],[.2,-.05,.01,.04]],q,15,5)})
 m.at(T(2.1,0,2.5),()=>{sack(m,0,0,0,.9,'b89a6c',3);crate(m,.1,0,-.7,.6,.5,.6,'8a6440',.4)})
}
function palisade(m,p){
 spikes(m,-3.9,3.9,2.6,bark,4,.12);for(const y of [.8,1.9])m.tube([[-3.9,y,.2,.09],[0,y+.05,.22,.1],[3.9,y,.2,.09]],oak,7,7);for(let i=0;i<7;i++)m.at(T(-3.3+i*1.1,1.9,.2),()=>m.loop(0,0,0,.17,.04,'c9a66a',15,10))
 for(let i=0;i<5;i++)m.at(chain(T(-3+i*1.5,0,.55),X(.75)),()=>m.tube([[0,-.4,0,.12],[0,1.3,0,.1],[0,1.75,0,.008]],dye(bark,1.1),7,6));m.at(T(-1.4,3,.12),()=>skull(m,.62,'e6d6b0',false));m.at(T(2.2,2.8,.12),()=>skull(m,.6,'d9c9a2',true));for(const x of [-2.6,.5,3.1])m.tube([[x,2.4,.24,.04],[x+.1,1.8,.3,.09],[x-.05,1.1,.3,.07],[x+.06,.8,.28,.01]],x>0?'a93a2c':'d99a3a',15,5,.4)
}
function burntmill(m,p){
 const rock=dye(p.rock,.86),char='3a2c2c',r=y=>3.2-.105*y,high=t=>9.6-2.4*max(0,sin(t+2))-1.1*abs(sin(t*2.5))
 for(let j=0;j<20;j++){const y=-.3+j*.52;for(let i=0,k=round(TAU*r(y)/.98);i<k;i++){const t=(i+(j%2)*.5)*TAU/k;if(y+.3>high(t))continue;const burnt=sat((y-3.5)/5+.3*sin(t*3));m.at(chain(Y(t),T(0,y,r(y)-.04)),()=>stone(m,-.47,.47,.012,.508,-.02,.16,mixer(rock,char,burnt*.8),i*2+j));if(y>4.6)m.at(chain(Y(t),T(0,y,r(y)-.56),Y(PI)),()=>stone(m,-.42,.42,.012,.508,-.02,.1,dye(char,1.1),i+j));if(y+.84>high(t))m.at(chain(Y(t),T(0,y+.51,r(y)-.26)),()=>sheet(m,[[-.5,0,-.3],[.5,0,-.3],[.5,0,.34],[-.5,0,.34]],[0,1,0],dye(char,1.5),4))}}
 m.loft([[-.5,3.1],[5.4,2.55]],20,dye(char,.8),4,{cap:false});function sat(x){return max(0,min(1,x))}function mixer(a,b,t){const A=dye(a,1),B=dye(b,1);return A.map((v,i)=>mix(v,B[i],t))}
 for(let i=0;i<6;i++){const a=i*TAU/6;hewn(m,[[2.1*sin(a),7,2.1*cos(a)],[1.1*sin(a+.2),10.4+1.6*chance(i),1.1*cos(a+.2)]],.24,.24,char,{seed:i,taper:.6})}hewn(m,[[-2.4,8.6,0],[2.5,8.9,.2]],.34,.34,char)
 m.at(chain(T(0,8.7,2.6),Z(.42)),()=>{hewn(m,[[0,0,-1.6],[0,0,.5]],.5,.5,char,{facing:[0,1,0]});m.at(X(PI/2),()=>m.loft([[.3,.5],[.5,.52],[.72,.24]],10,iron,13));for(const [i,l] of [4.6,2.1,5.2,1.3].entries())m.at(Z(i*PI/2),()=>{hewn(m,[[0,0,.45],[0,l,.5]],.24,.2,char,{taper:.7,seed:i});if(l>3){hewn(m,[[1.15,1,.45],[1.05,l-.3,.5]],.1,.1,char);for(let k=0;k<7;k++)if(chance(k,i)>.18)hewn(m,[[-.05,1+k*.52,.48],[1.15,1.02+k*.52,.48]],.08,.07,char,{seed:k});hide(m,(u,v)=>[.08+1*u,1.1+(l-2.6)*v+.12*sin(u*8),.58+.1*sin(v*6+u*3)],6,6,'a08d74',{seams:2,seed:i,wind:.6})}})})
 m.at(T(0,0,3.02),()=>{sheet(m,[[-.66,-.1,.12],[.66,-.1,.12],[.66,1.8,.12],[0,2.4,.12],[-.66,1.8,.12]],[0,0,1],'140f12',-1);arcade(m,.7,1.6,.75,.1,.3,.32,dye(rock,1.2),4,9);for(const s of sides)for(let i=0;i<4;i++)stone(m,min(s*.7,s*1.05),max(s*.7,s*1.05),.4*i,.4*(i+1),.04,.24,dye(rock,1.2),i);m.at(chain(T(.9,.05,.9),X(-1.35),Z(.3)),()=>planked(m,1.3,2,char,{seed:3}))})
 for(const [t,y] of [[1.4,4.2],[-1.6,3.4],[2.9,5.4]])m.at(chain(Y(t),T(0,y,r(y)+.08)),()=>{sheet(m,[[-.3,-.5,.05],[.3,-.5,.05],[.3,.5,.05],[-.3,.5,.05]],[0,0,1],'140f12',-1);for(const s of sides)stone(m,min(s*.3,s*.55),max(s*.3,s*.55),-.52,.52,0,.16,dye(rock,1.2),s);sheet(m,[[-.5,.55,.12],[.5,.55,.12],[.3,2,.1],[-.25,2.2,.1]],[0,0,1],'2c2225',-17)})
 m.at(chain(T(3.9,.34,2.9),X(.3)),()=>{m.loft([[-.2,.95],[-.16,1],[.16,1],[.2,.95],[.2,.2],[-.1,.18]],20,'a59a8c',4,{smooth:false})});rubble(m,-3.7,1.9,1,9,rock,7,.7);for(let i=0;i<4;i++)hewn(m,[[-2.9+i*.5,.1,3.6+.4*i],[-4.4+i*.7,.3+.2*(i%2),2.6+.7*i]],.2,.2,char,{seed:i});for(let i=0;i<8;i++){const a=i*.8;m.card(3.7*cos(a),.28,3.7*sin(a),.8,.6,i,0,0,18,'9aa85a',.7)}
}
function icespire(m,p){
 const ice=(x,z,h,r,lean,seed,c='a9ddf5')=>m.at(chain(T(x,-.6,z),Y(seed),X(lean),Z(lean*.6*sin(seed))),()=>{m.loft([[0,r*1.05],[h*.5,r],[h*.82,r*.78],[h+.6,.03]].map(([y,q])=>[y,q,q*.86]),6,c,-17,{smooth:false,warp:([a,b,d],t,j,k)=>[a*(.86+.28*chance(k,seed)),b+(j===2?h*.14*(chance(k,seed,2)-.5):0),d*(.86+.28*chance(k,seed,3))],shade:(c,j)=>dye(c,[.62,.86,1.08,1.3][j])});m.loft([[.2,r*.4],[h*.7,r*.34],[h*.8,.02]],5,'dff8ff',-1,{smooth:false});m.at(T(0,.6,0),()=>snow(m,(t,u)=>{const a=u*PI;return [r*(1+.5*t)*sin(a),-.1*t,r*(1+.5*t)*cos(a)]},{to:1,deep:.2,seed}))})
 ice(0,-1.8,15.4,1.9,.02,1);ice(-1.7,-2.6,10.6,1.2,-.12,2,'8fcbee');ice(1.9,-2.4,12,1.25,.1,3,'bfe8fa');ice(.9,-.1,7.2,.95,.16,4);ice(-1.4,-.3,5.6,.85,-.2,5,'8fcbee')
 ice(-4.2,.3,6.6,1,-.12,6);ice(-4.9,1.2,3.6,.6,-.3,7,'8fcbee');ice(4,-.6,8.2,1.05,.13,8,'bfe8fa');ice(4.9,.4,4.2,.66,.3,9);ice(2.6,3.5,3,.62,.2,10);ice(-2.3,3.7,2.6,.56,-.2,11,'bfe8fa');ice(5.6,-2.4,3,.6,.4,12);ice(-5.4,-2.2,4.4,.8,-.3,13)
 // A bell is frozen into the tallest one. It has not finished ringing.
 m.at(T(0,3.2,.25),()=>{m.loft([[-.7,.72],[-.62,.74],[-.4,.6],[.1,.5],[.5,.4],[.72,.16]],14,gilt,12);m.loop(0,.84,0,.14,.05,gilt,12,10)});m.light(0,3.4,1.6,11,1.4,'8fe4ff',.04);m.loft([[-.3,6.6,5.9],[.12,6,5.3],[.34,4.4,3.8],[.42,1.6,1.4]].map(([y,a,b])=>[y,a,b,0,-.6]),20,'edf4fd',-17)
 for(let i=0;i<9;i++){const a=i*2.4,q=3+2.6*chance(i);m.at(chain(T(q*cos(a),.2,q*sin(a)*.85),Y(a)),()=>m.loft([[0,.24,.2],[.3,.2,.16],[.55+.4*chance(i,2),.01,.01]],5,i%2?'dff8ff':'9fd8f2',-17,{smooth:false}))}for(const s of sides)m.at(chain(T(s*2.9,.45,1.6),Y(-s*.5)),()=>{for(let i=0;i<5;i++)m.tube([[s*.1*i,-.4,-.1*i,.05],[s*.1*i+.1,.24+.1*(i%2),-.1*i,.05]],'c9d5df',4,5)})
}
function icegate(m,p){
 const rock='7f91ab',pale='b9c9dc'
 for(const s of sides)m.at(T(s*4.1,0,0),()=>{for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{const a=i%2?1.35:1.45,b=i%2?1.45:1.35;masonry(m,-a,a,-.5,.9,b+.06,.2,pale,{high:.5,wide:1,seed:i});masonry(m,-a+.12,a-.12,.9,7.4-(s>0?1.2:0),b-.12,.16,rock,{high:.56,wide:.96,seed:i+s*3+4,keep:.97});if(i%2===0)m.at(T(0,4.2,b+.06),()=>{m.relief([[-.62,-1.5,0],[.62,-1.5,0],[.62,1.2,0],[0,1.9,0],[-.62,1.2,0]],.08,'42557a',4);m.tube([[0,-1.1,.1,.06],[0,1.2,.1,.06]],'9fe4ff',-2,5);for(const k of sides)for(let j=0;j<3;j++)m.tube([[0,-.7+.6*j,.1,.05],[k*.38,-.36+.6*j,.1,.04]],'9fe4ff',-2,5)})});m.timber(0,3.4,0,2.3,7.4,2.1,dye(rock,.6),4,.03);const t=7.4-(s>0?1.2:0);stone(m,-1.7,1.7,t,t+.42,1.2,.5,pale,s);m.at(Y(PI),()=>stone(m,-1.7,1.7,t,t+.42,1.2,.5,pale,s));sheet(m,[[-1.7,t+.42,-1.6],[1.7,t+.42,-1.6],[1.7,t+.42,1.6],[-1.7,t+.42,1.6]],[0,1,0],pale,4);m.loft([[t+.38,1.7,1.6],[t+.62,1.5,1.4],[t+.82,.7,.6]],10,'edf4fd',-17,{power:.7});for(let i=0;i<7;i++){const x=-1.5+i*.5,l=.5+1.1*chance(i,s);m.tube([[x,t+.05,1.72,.1],[x,t-l*.5,1.72,.06],[x,t-l,1.7,.004]],'c9ecfa',-17,5)}})
 // The arch broke on the right. Its last stones are held up by ice alone.
 for(const k of [0,1])m.at(Y(k*PI),()=>{for(let i=0;i<13;i++){const u=k?12-i:i;if(u>9)continue;const a=PI*(i+.5)/13;m.at(chain(T(-3*cos(a),7.4+2.4*sin(a),0),Z(PI/2-a)),()=>{stone(m,-.4,.4,-.36,.42,1,.26,u===6?pale:rock,i);m.timber(0,.03,0,.76,.74,2,dye(rock,.8),4,.04)})}});m.tube([[1.1,9.7,0,.5],[2,9.1,.1,.42],[2.8,7.7,0,.3],[3,6.8,0,.5]],'bfe8fa',-17,7);for(let i=0;i<8;i++){const x=-2.4+i*.56,l=.7+1.5*chance(i,8),y=7.4+2.2*Math.sqrt(max(0,1-(x/2.9)**2));m.tube([[x,y-.2,.3*sin(i),.12],[x,y-.2-l*.5,.3*sin(i),.07],[x,y-.2-l,.3*sin(i),.004]],i%2?'dff8ff':'a9ddf5',-17,5)}
 m.at(chain(T(-5.8,.3,1.7),Z(.4),Y(.6)),()=>{stone(m,-.55,.55,-.5,.5,.4,.2,pale,3);m.timber(0,0,0,1.06,.96,.9,dye(rock,.9),4,.05)});m.loft([[-.3,6.4,2.8],[.1,5.8,2.4],[.3,3.6,1.4]],16,'edf4fd',-17);m.light(0,3.6,1,9,1,'8fe4ff',.04)
}
function scarecrow(m,p){
 hewn(m,[[0,-.3,0],[.03,2.5,0]],.12,.12,oak);hewn(m,[[-1.05,1.85,0],[1.05,1.95,0]],.1,.1,oak)
 m.loft([[.8,.36,.24],[1,.4,.28],[1.5,.3,.24],[1.9,.34,.22],[2.02,.12,.12]],11,'9c4a3a',15,{warp:([x,y,z],t,j)=>[x*(1+.08*sin(t*5+j)),y+(j===0?.12*sin(t*7):0),z]});for(const s of sides){m.tube([[s*.24,1.88,0,.17],[s*.7,1.9,.02,.14],[s*.98,1.9,.02,.16]],'9c4a3a',15,8);for(let i=0;i<6;i++)m.tube([[s*.96,1.9,0,.03],[s*(1.16+.06*(i%2)),1.9+.14*cos(i),.14*sin(i),.006]],strawTone('e9b957'),-14,4)}
 for(let i=0;i<9;i++)m.tube([[.17*cos(i*.7),2.06,.17*sin(i*.7),.025],[.3*cos(i*.7),1.94,.27*sin(i*.7),.005]],strawTone('e9b957'),-14,4);for(let i=0;i<9;i++)m.tube([[.2*cos(i*.7),.86,.16*sin(i*.7),.035],[.3*cos(i*.7),.5+.1*(i%2),.26*sin(i*.7),.006]],strawTone('e9b957'),-14,4);m.loft([[2,.09],[2.08,.2],[2.26,.25],[2.44,.2],[2.52,.08]],11,'dcc08a',15);for(const s of sides)m.tube([[s*.09,2.3,.22,.03],[s*.09,2.3,.25,.045]],'2a1c1c',-1,7);m.tube([[-.13,2.16,.2,.014],[0,2.12,.245,.018],[.13,2.18,.2,.014]],'2a1c1c',-1,5);m.loft([[2.42,.44],[2.46,.42],[2.5,.22],[2.78,.17],[2.86,.05]],13,strawTone('d9a94e'),-14,{warp:([x,y,z],t,j)=>[x+(j>2?.06:0),y+(j<2?.05*sin(t*2):0),z]});m.loop(.02,2.54,0,.21,.035,'3f6d9a',15,12)
 m.at(T(.78,2.02,.02),()=>{m.loft([[0,.06,.09],[.09,.09,.14],[.2,.06,.09],[.24,.02,.03]],8,'26242e',-14);m.loft([[.2,.05],[.27,.065],[.34,.03]].map(([y,r])=>[y,r,r,0,.1]),7,'26242e',-14);m.tube([[0,.27,.15,.022],[0,.25,.26,.004]],'d9a24a',4,5);m.tube([[0,.1,-.1,.05],[0,.02,-.28,.03]],'26242e',-14,5,.5)})
}
function vines(m,p){
 for(const [j,z] of [-3,-1,1,3].entries()){for(let i=0;i<5;i++)hewn(m,[[-4.5+i*2.25,-.3,z],[-4.5+i*2.25,1.85,z]],.13,.13,oak,{seed:i+j});for(const y of [.95,1.6])m.tube([[-4.5,y,z,.016],[4.5,y,z,.016]],'8a8791',13,4)
  for(let i=0;i<9;i++){const x=-4+i;m.tube([[x,-.1,z,.08],[x+.06,.5,z+.03,.065],[x-.04,.95,z,.05],[x+.45,1.02,z,.03],[x+.8,1.6,z,.01]],'6b4a3a',7,6);for(let k=0;k<5;k++)m.card(x+.24*sin(k*2+i),.85+.24*k,z+.14*(k%2?1:-1),.86,.66,k%2?PI:0,.25,k*1.3+i,16,dye('b7cf6a',.72+.36*chance(k,i,j)),.35)
   if((i+j)%2===0)m.at(T(x+.2,.78,z+.2),()=>{for(let q=0;q<9;q++){const v=floor(q/3);m.loft([[-.05,.03],[0,.062],[.05,.03]].map(([y,r])=>[y-.09*v,r,r,(q%3-1)*.07*(1-.3*v),.03*(q%2)]),6,dye('6a3f7d',.85+.4*chance(q,i)),-17)}})}}
 for(let i=0;i<3;i++){const x=-3+i*3;m.at(T(x,0,2+.0*i),()=>{m.loft([[0,.26],[.36,.34],[.38,.3]],10,oak,6);for(let q=0;q<12;q++)m.loft([[.34,.04],[.4,.07],[.46,.03]].map(([y,r])=>[y+.04*(q%3),r,r,.2*cos(q*2.4)*Math.sqrt(q/12),.2*sin(q*2.4)*Math.sqrt(q/12)]),6,'6a3f7d',-17)})}
}
function winepress(m,p){
 m.loft([[-.2,1.35],[.24,1.3],[.3,1.42],[.42,1.4],[.4,1.1],[.3,1.05]],16,p.rock,4,{smooth:false});m.loft([[.42,1],[1.5,1],[1.52,.92],[1.3,.9]],22,oak,6,{smooth:false});for(let i=0;i<18;i++){const a=i*TAU/18;hewn(m,[[1.02*cos(a),.42,1.02*sin(a)],[1.02*cos(a),1.62,1.02*sin(a)]],.26,.08,dye(oak,.86+.3*chance(i)),{facing:[cos(a),0,sin(a)]})}for(const y of [.62,1.38])m.loft([[y-.05,1.09],[y+.05,1.09]],20,iron,13,{cap:false});m.loft([[1.36,.9],[1.42,.88]],16,'7d3f6a',11);m.loft([[1.6,.8],[1.78,.8],[1.8,.3],[1.98,.26]],14,walnut,6)
 for(const s of sides){hewn(m,[[s*1.6,-.3,0],[s*1.6,4.1,0]],.4,.4,p.post);brace(m,[s*1.6,2.9,0],[s*.7,3.7,0],.22,.22,p.post,.1)}hewn(m,[[-2,3.9,0],[2,3.9,0]],.52,.5,p.post);m.loft(Array.from({length:19},(_,i)=>[1.95+i*.12,.13+.035*(i%2)]),9,'a8794f',6,{smooth:false});m.at(T(0,2.7,0),()=>{hewn(m,[[-1.35,0,.1],[1.35,.04,-.1]],.13,.13,oak);m.loft([[-.12,.24],[.12,.24]],10,oak,6)})
 gable(m,{w:3.6,d:2.4,y:4.2,rise:1,over:.4,end:.4,p,seed:4,scale:.6,curl:0});m.tube([[0,.34,1.36,.08],[0,.3,1.72,.075]],oak,6,7);m.tube([[0,.3,1.7,.035],[0,.14,1.86,.03],[0,.02,1.88,.05]],'8f3f78',-17,5);m.loft([[-.02,.3],[.02,.36],[.26,.4],[.27,.34]].map(([y,r])=>[y,r,r,0,1.95]),12,oak,6)
 m.at(T(1.9,0,1.7),()=>{m.loft([[0,.38],[.3,.46],[.7,.46],[1,.38]],13,oak,6,{shade:(c,j)=>dye(c,.8+.12*j)});for(const y of [.14,.36,.66,.88])m.loft([[y-.03,.44+.02*(y>.3&&y<.8)],[y+.03,.44+.02*(y>.3&&y<.8)]],13,iron,13,{cap:false})});m.at(T(-1.9,0,1.5),()=>{jar(m,0,0,0,.8,'a7603f',{lid:true});jar(m,-.1,0,.55,.55,'8a5a3a')})
}
function fold(m,p){
 // A lambing fold. One rail is always being mended.
 const rail=(a,b,seed)=>{const l=hypot(b[0]-a[0],b[1]-a[1]),n=max(1,round(l/2.1));for(let i=0;i<=n;i++){const x=mix(a[0],b[0],i/n),z=mix(a[1],b[1],i/n);hewn(m,[[x,-.3,z],[x,1.32,z]],.19,.19,oak,{seed:i+seed})}for(let i=0;i<n;i++)for(const y of [.4,.76,1.1]){if(chance(i,y,seed)<.05)continue;const f=k=>[mix(a[0],b[0],k),y+.05*(chance(k,y,seed)-.5),mix(a[1],b[1],k)];hewn(m,[f(i/n-.02),f((i+1)/n+.02)],.06,.17,dye(oak,.9+.25*chance(i,y)),{seed:i})}}
 rail([-4.1,-3.6],[4.1,-3.6],1);rail([-4.1,-3.6],[-4.1,3.6],2);rail([4.1,-3.6],[4.1,3.6],3);rail([-4.1,3.6],[-.9,3.6],4);rail([.9,3.6],[4.1,3.6],5)
 m.at(chain(T(.9,0,3.6),Y(-1.1)),()=>{for(const y of [.35,.7,1.05])hewn(m,[[0,y,0],[1.7,y,0]],.06,.15,dye(oak,1.1),{seed:y});for(const x of [.08,1.62])hewn(m,[[x,.2,0],[x,1.2,0]],.1,.1,oak);hewn(m,[[.1,.32,.05],[1.6,1.06,.05]],.05,.13,oak)})
 m.at(T(1.9,0,-2.4),()=>{for(const s of sides){hewn(m,[[s*.8,-.1,-.3],[s*.8,.5,.3]],.1,.1,oak);hewn(m,[[s*.8,-.1,.3],[s*.8,.5,-.3]],.1,.1,oak)}for(const s of sides)hewn(m,[[-1,.5,s*.26],[1,.5,s*.26]],.07,.34,dye(oak,1.05),{facing:[0,0,1]});m.loft([[.4,.95,.22],[.66,.8,.2],[.78,.3,.1]],10,strawTone('e9b957'),-14)});hay(m,-2.7,0,-2.4,1.6,1,1.4,2)
 for(let i=0;i<26;i++){const x=(chance(i,3)-.5)*7.4,z=(chance(i,4)-.5)*6.4;m.tube([[x,.03,z,.02],[x+.3*sin(i),.05,z+.3*cos(i),.008]],strawTone('e9b957'),-14,3)}m.at(T(-3.4,0,2.8),()=>{m.loft([[0,.24],[.36,.3],[.36,.26],[.24,.24]],11,oak,6);m.loft([[.26,.25],[.3,.25]],11,'6fb0c0',11)})
}
function lostwagon(m,p){m.at(chain(T(-.1,-.14,-.3),Z(.2),X(-.06)),()=>wagon(m,{body:'7a4a3a',trim:'b98a4a',load:0}));m.at(chain(T(1.35,.1,1.5),X(PI/2-.1),Z(.5)),()=>wheel(m,.55,{c:'b98a4a'}));crate(m,-1.35,0,1.4,.66,.55,.66,oak,.5);crate(m,-1.2,0,2.2,.5,.42,.5,'8a6440',.9);sack(m,1.1,0,-1.9,1,'c9a878',1);for(let i=0;i<8;i++)m.loft([[0,.05],[.06,.09],[.13,.04]].map(([y,r])=>[y,r,r,-.6+.9*chance(i),2.3+.5*chance(i,2)]),7,i%2?'c9502e':'d9902e',-17);for(let i=0;i<5;i++)m.card(-1.3+i*.6,.24,-2+.6*(i%2),.7,.5,i,0,0,18,'93b45f',.6)}
function wayshrine(m,p){
 const rock=dye(p.rock,1.05);for(let i=0;i<4;i++)m.at(chain(T(0,0,-.2),Y(i*PI/2)),()=>{masonry(m,-.66,.66,-.3,.9,.44,.16,rock,{high:.36,wide:.6,seed:i});if(i)masonry(m,-.52,.52,.9,2.3,.4,.12,rock,{high:.34,wide:.5,seed:i+3})})
 hewn(m,[[-.74,.96,-.2],[.74,.96,-.2]],1.32,.16,dye(rock,1.2),{tex:4,facing:[0,1,0]});sheet(m,[[-.5,1,-.5],[.5,1,-.5],[.5,2.3,-.5],[-.5,2.3,-.5]],[0,0,1],'3b4f7a',-17);for(let i=0;i<9;i++)m.loft([[-.02,.02],[.02,.02]].map(([y,r])=>[1.4+.8*chance(i)+y,r,r,(chance(i,2)-.5)*.8,-.47]),5,'ffe6a0',-2);for(const s of sides)hewn(m,[[s*.5,1,.24],[s*.5,2.3,.24]],.16,.2,dye(rock,1.15),{tex:4})
 gable(m,{w:1.2,d:1.1,y:2.35,rise:.95,over:.3,end:.24,p,seed:3,scale:.5,curl:0});m.at(T(0,1.04,-.1),()=>{m.loft([[0,.2],[.05,.22],[.3,.13],[.52,.15],[.66,.09],[.72,.12],[.86,.13],[.94,.05]],10,gilt,12);for(const s of sides)m.tube([[s*.1,.5,.04,.05],[s*.22,.38,.12,.04],[s*.04,.4,.2,.04]],gilt,12,6)});for(const [x,h] of [[-.36,.2],[.34,.26],[.22,.14]]){m.tube([[x,1.04,.18,.045],[x,1.04+h,.18,.04]],'f3e6cd',-1,6);m.tube([[x,1.05+h,.18,.015],[x,1.11+h,.18,.028],[x,1.2+h,.18,.002]],'ffbf5a',-2,5)}m.light(0,1.5,.4,5.5,.9,'ffb765',.07)
 for(let i=0;i<9;i++){const a=.2+i*.33;m.card(cos(a)*.95,.22,.35+.5*sin(a),.5,.44,i,0,0,i%2?19:18,i%2?['f7b7c8','fff0c0','c9c0ff'][i%3]:'93b45f',.6)}
}
export const lairs={mine,hollowoak,logdeck,hoist,ashnest,webgrove,ogrehall,cauldron,gillhut,shelltotem,hidetent,palisade,burntmill,icespire,icegate,scarecrow,vines,winepress,fold,lostwagon,wayshrine}
