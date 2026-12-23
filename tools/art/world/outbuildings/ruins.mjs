// Old stones a long way from any mason. Every wall stops where a real one
// would have fallen, and what fell is still lying next to it.
import {local,sheet,boards,cover,gable,planked,log,crate,jar,cone,mouth,strawTone,turf,wheel,ladder,
 hewn,stone,masonry,shingles,chance,mix,dye,lamp,flag,casement,sides,oak,walnut,gilt,iron,linen,bark,moss,cut,
 T,X,Y,Z,S,chain,TAU,PI} from './kit.mjs'
import {drum,quoins,brace} from '../masonry.mjs'
import {bell} from '../structures.mjs'
import {arcade} from '../joinery.mjs'
import {gem} from '../../models/regalia.mjs'
import {rockModel} from '../landscape.mjs'
import {terrace,terraceAt} from '../../../../shared/world/lairs.mjs'
const {sin,cos,abs,min,max,round,floor,hypot,pow}=Math
const turn4=fn=>m=>{for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>fn(m,i))}

// The same split rock that lies about the country, stretched to fit. A spire
// is one that narrows on its way up.
const quarried=new Map()
export function boulder(m,x,y,z,w,h,d,c,{seed=0,mossy=0,lean=0,spire=0,turn=seed*1.9}={}){
 const detail=max(w,h)>2.4?3:max(w,h)>.8?2:1,key=(seed%7)*4+detail
 if(!quarried.has(key))quarried.set(key,rockModel(seed%7,detail))
 const {v,idx}=quarried.get(key),k=[w/2.3,h/1.7,d/2.1],grain=pow(max(w,d)/2.1,.72),from=[],tint=dye(c,1),old=dye('c3ccd6',1)
 const skin=[]
 m.at(chain(T(x,y+.42*k[1],z),Y(turn),Z(lean)),()=>{
  for(let i=0;i<v.length;i+=14){
   const up=max(0,(v[i+1]+.4)/1.7),r=1-spire*up,n=[v[i+3]/k[0],v[i+4]/k[1]+spire*.4,v[i+5]/k[2]],l=hypot(...n),green=mossy&&n[1]/l>.72&&chance(floor(v[i]*2),floor(v[i+2]*2),seed)<.16*mossy
   const q=[v[i]*k[0]*r+spire*.12*w*sin(up*3+seed),v[i+1]*k[1],v[i+2]*k[2]*r]
   skin.push([x+q[0]*cos(turn)+q[2]*sin(turn),y+.42*k[1]+q[1],z-q[0]*sin(turn)+q[2]*cos(turn)])
   from.push(m.vertex(q,n.map(q=>q/l),[v[i+6]*grain,v[i+7]*grain*pow(h/w,.6)],green?dye(moss,.9):tint.map((q,j)=>q*v[i+8+j]/old[j]),10))
  }
  for(let i=0;i<idx.length;i+=3)m.tri(from[idx[i]],from[idx[i+1]],from[idx[i+2]])
 })
 // Where its face is, for whoever comes along later with a chisel.
 return (a,b,side=1)=>side*skin.reduce((best,q)=>hypot(q[0]-a,q[1]-b)<.32?max(best,q[2]*side):best,-9)
}
// Broken blocks spilled around a point.
function rubble(m,x,z,r,n,c,seed=0,size=.5){
 for(let i=0;i<n;i++){
  const t=chance(i,seed)*TAU,q=r*Math.sqrt(chance(i,seed,2)),k=size*(.55+.8*chance(i,seed,3))
  m.at(chain(T(x+q*cos(t),k*.12,z+q*sin(t)),Y(t*3),X((chance(i,seed,4)-.5)*.7),Z((chance(i,seed,5)-.5)*.6)),()=>{
   const a=k*.62,b=k*.36,d=k*.46;stone(m,-a,a,-b,b,d-.1,.12,c,i+seed);m.at(Y(PI),()=>stone(m,-a,a,-b,b,d-.1,.12,c,i+seed));sheet(m,[[-a,b,-d],[a,b,-d],[a,b,d],[-a,b,d]],[0,1,0],dye(c,1.2),4);for(const s of sides)sheet(m,[[s*a,-b,-d],[s*a,-b,d],[s*a,b,d],[s*a,b,-d]],[s,0,0],dye(c,.85),4)
  })
 }
}
// Ivy, or whatever the country grows, hanging over a wall in strands.
function creeper(m,x0,x1,top,z,c,{seed=0,n=9,drop=1.6}={}){
 for(let i=0;i<n;i++){
  const x=mix(x0,x1,(i+chance(i,seed))/n),l=drop*(.35+.9*chance(i,seed,2)),y=typeof top==='function'?top(x):top
  m.tube([[x,y+.06,z-.12,.03],[x+.04,y-.02,z+.05,.03],[x-.05,y-l*.5,z+.07,.022],[x+.06,y-l,z+.06,.004]],bark,7,4)
  for(let k=0;k<max(2,round(l*2.6));k++){const t=(k+.5)/max(2,round(l*2.6));m.card(x+.1*sin(k*2.3+i),y+.08-l*t,z+.1+.05*(k%2),.52*(1-.25*t),.46,.3*sin(k+i),.18,k*1.7,16,dye(c,.8+.36*chance(k,i,seed)),.35)}
 }
}
// A wall that stops where it broke. `high` gives the surviving height, and
// every course is laid in running bond so the break climbs in steps.
function broken(m,x0,x1,high,z,thick,c,{seed=0,tall=.46,wide=.86,both=true}={}){
 const l=x1-x0,n=max(2,round(l/(wide*.5))),step=l/n,cap=Array(n).fill(0)
 const rows=[];for(let y=-.4,j=0;j<60;j++){const y1=y+tall*(.84+.32*chance(j,seed));rows.push([y,y1]);y=y1}
 for(const [j,[y,y1]] of rows.entries()){
  const k=max(1,round(l/wide)),w=l/k,o=j%2?.5*w:0
  for(let i=0;i<=k;i++){
   const a=max(x0,x0+i*w-o+(i&&i<k+(o?1:0)?(chance(i,j,seed)-.5)*.2*w:0)),b=min(x1,x0+(i+1)*w-o+(i+1<k+(o?1:0)?(chance(i+1,j,seed)-.5)*.2*w:0))
   if(b-a<.1||high((a+b)/2)<y+tall*.55)continue
   for(let q=0;q<n;q++){const at=x0+(q+.5)*step;if(at>a-.02&&at<b+.02)cap[q]=max(cap[q],y1)}
   for(const s of both?sides:[1])if(chance(i,j,seed+s+3)>.03)m.at(chain(T(0,0,z),Y(s>0?0:PI)),()=>stone(m,(s>0?a:-b)+.006,(s>0?b:-a)-.006,y+.006,y1-.006,thick/2-.08,.13+.05*chance(i,j,seed+9),dye(c,.88+.24*chance(j,i,seed)),seed+i*3+j))
  }
 }
 for(let i=0;i<n;i++){const a=x0+i*step,b=a+step,h=cap[i],l=i?cap[i-1]:0,r=i<n-1?cap[i+1]:0
  if(h<.2)continue
  for(const s of both?sides:[1])m.at(chain(T(0,0,z),Y(s>0?0:PI)),()=>{const [p,q]=s>0?[a,b]:[-b,-a];sheet(m,[[p,-.4,thick/2-.02],[q,-.4,thick/2-.02],[q,h,thick/2-.02],[p,h,thick/2-.02]],[0,0,1],dye(c,.56),4)})
  sheet(m,[[a,h-.01,z-thick/2],[b,h-.01,z-thick/2],[b,h-.01,z+thick/2],[a,h-.01,z+thick/2]],[0,1,0],dye(c,1.12),4)
  if(l<h)sheet(m,[[a,max(-.4,l-.02),z-thick/2],[a,max(-.4,l-.02),z+thick/2],[a,h,z+thick/2],[a,h,z-thick/2]],[-1,0,0],dye(c,.92),4,.5)
  if(r<h)sheet(m,[[b,max(-.4,r-.02),z-thick/2],[b,max(-.4,r-.02),z+thick/2],[b,h,z+thick/2],[b,h,z-thick/2]],[1,0,0],dye(c,.84),4,.5)}
}
function pyramid(m,p){
 const rock='dcae72',trim='f0cd93',teal='2f8f95'
 m.at(T(0,0,-1.4),()=>{
  for(let j=0;j<terrace.count;j++){
   const a=terraceAt(j),y0=j?j*terrace.rise:-.5,y1=(j+1)*terrace.rise
   for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{
    masonry(m,-a,a,y0,y1-.26,a-.14,.16,dye(rock,.92+.012*j),{high:.55,wide:1.5,seed:i+j*7,keep:.985})
    const n=max(2,round(a*2/2.3));for(let k=0;k<n;k++){const x0=-a-.06+(2*a+.12)*k/n,x1=-a-.06+(2*a+.12)*(k+1)/n;if(chance(k,i,j)>.05)stone(m,x0+.012,x1-.012,y1-.26,y1,a-.16,.26,dye(trim,.9+.14*chance(k,j,i)),k)}
    // Painted reliefs tell the same story on three terraces.
    if([1,4,7].includes(j))for(let k=0;k<(j===1?7:j===4?5:3);k++){const c=j===1?7:j===4?5:3,x=(k-(c-1)/2)*(a*1.7/c);if(i===0&&abs(x)<2)continue
     m.at(T(x,(y0+y1)/2-.12,a+.05),()=>{m.relief([[-.42,-.36,.02],[.42,-.36,.02],[.42,.36,.02],[-.42,.36,.02]],.05,teal,4)
      if((k+j)%3===0){for(let q=0;q<8;q++)m.at(Z(q*TAU/8),()=>m.relief([[-.05,.13,.06],[.05,.13,.06],[0,.31,.06]],.03,gilt,12));m.loop(0,0,.09,.1,.03,gilt,12,12)}
      else if((k+j)%3===1){m.tube([[-.3,0,.08,.03],[-.1,.17,.09,.04],[.14,.16,.09,.04],[.32,0,.08,.02]],gilt,12,5);m.tube([[-.3,0,.08,.03],[-.05,-.13,.09,.035],[.32,0,.08,.02]],gilt,12,5);m.loop(.02,.02,.1,.07,.04,'23304a',4,10)}
      else for(const s of [-1,0,1])m.tube([[s*.22,-.26,.08,.035],[s*.22,.1,.09,.04],[s*.22+.1,.27,.09,.012]],gilt,12,5)})}
   })
   sheet(m,[[-a,y1,-a],[a,y1,-a],[a,y1,a],[-a,y1,a]],[0,1,0],dye(rock,1.02),4,.34)
   // The desert is patient: sand collects on every ledge.
   for(let k=0;k<3;k++){const s=k%2?1:-1,x=s*a*(.35+.5*chance(k,j)),i=floor(chance(j,k,2)*4);if(i===0&&abs(x)<3)continue;m.at(Y(i*PI/2),()=>m.loft([[y1-.02,1.5,.5],[y1+.12,1.1,.36],[y1+.2,.3,.12]].map(([y,w,d])=>[y,w,d,x,a-.42]),9,'e5c38b',1))}
  }
  // Processional stair with a serpent down either side.
  const steps=terrace.count*4
  for(let i=0;i<steps;i++){const y=(i+1)*terrace.rise/4,z=terraceAt(0)+terrace.inset-(i+.5)*terrace.inset/4;stone(m,-1.46,1.46,y-.34,y,z-.16,.3,dye(trim,.84+.2*chance(i)),i);sheet(m,[[-1.46,y,z-.2],[1.46,y,z-.2],[1.46,y,z+.16],[-1.46,y,z+.16]],[0,1,0],dye(trim,1.05),4)}
  for(const s of sides){
   const line=Array.from({length:23},(_,i)=>{const t=i/22;return [s*(1.86+.13*sin(i*1.25)),.5+t*(terrace.count*terrace.rise-.2),terraceAt(0)+terrace.inset+.3-t*(terrace.inset*terrace.count),.4-.13*t]})
   m.tube(line,teal,4,9);for(let i=1;i<22;i++){const [x,y,z,r]=line[i];m.at(chain(T(x,y+r*.72,z+r*.5),X(-.86)),()=>m.relief([[-.14,-.12],[.14,-.12],[0,.24]],.07,i%2?gilt:'c4562e',12))}
   m.at(T(s*2.5,0,terraceAt(0)+terrace.inset+.55),()=>{ // Its head, jaws resting on the pavement
    m.loft([[-.2,.72,.9],[.2,.7,.88],[.32,.62,.8]],4,rock,4,{phase:PI/4,smooth:false})
    m.tube([[0,1.1,-1,.5],[0,1.35,-.4,.6],[0,1.2,.35,.52],[0,1.02,1,.3],[0,1,1.18,.1]],teal,4,10,.8);m.tube([[0,.72,-.7,.4],[0,.62,.1,.42],[0,.6,.8,.24],[0,.62,1,.08]],dye(teal,.8),4,9,.5)
    for(const k of sides){m.tube([[k*.42,1.5,-.02,.05],[k*.5,1.56,.14,.13],[k*.46,1.5,.28,.05]],gilt,12,7);gem(m,k*.5,1.56,.24,.08,'ff7a3a');for(let i=0;i<4;i++)m.tube([[k*(.42-.05*i),.95,.2+.24*i,.05],[k*(.42-.05*i),.72,.22+.24*i,.004]],'fff1d0',4,5);for(let i=0;i<4;i++)m.tube([[k*.3,1.5+.05*i,-.4-.1*i,.1],[k*(.6+.12*i),1.9+.1*i,-.7-.12*i,.07],[k*(.85+.12*i),2.1+.14*i,-1.1-.1*i,.01]],i%2?gilt:'c4562e',i%2?12:4,6)}
   })
  }
  const top=terrace.count*terrace.rise
  // The shrine and its sun, which still catches the first light.
  m.at(T(0,top,-.4),()=>{
   for(const s of sides)for(const [z,d] of [[-1.05,1.5],[1.1,.9]])m.at(T(s*1.12,0,z),()=>{for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>masonry(m,-(i%2?d:.72)/2,(i%2?d:.72)/2,0,2.6,(i%2?.72:d)/2-.08,.12,trim,{high:.5,wide:.7,seed:i+s+z}))})
   masonry(m,-1.2,1.2,0,2.6,-1.6,.14,rock,{seed:3});hewn(m,[[-1.85,2.76,0],[1.85,2.76,0]],3.9,.4,trim,{tex:4,facing:[0,1,0]});for(const f of [0,PI])m.at(Y(f),()=>{for(let i=-3;i<=3;i++)m.at(T(i*.5,2.76,1.98),()=>m.relief([[-.15,-.13],[.15,-.13],[0,.15]],.06,i%2?teal:'c4562e',4))})
   for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{const q=1.62,h=2.1;sheet(m,[[-q,2.96,q],[q,2.96,q],[0,2.96+h,0]],[0,.6,.8],['f3c053','d99a34','b9792a','e7ae44'][i],12,.5);for(let k=1;k<4;k++){const t=k/4;hewn(m,[[-q*(1-t),2.96+h*t,q*(1-t)+.02],[q*(1-t),2.96+h*t,q*(1-t)+.02]],.07,.06,'fbd983',{tex:12,ends:false})}})
   m.at(T(0,1.35,-.7),()=>{gem(m,0,0,0,.4,'5ff0d8',1.4);m.loft([[-1.35,.55],[-1.2,.6],[-1,.4],[-.6,.36],[-.5,.5],[-.42,.48]],8,rock,4,{smooth:false})});m.light(0,1.5,.6,9,1.2,'7ff0df',.03)
  })
 })
 for(const s of sides)m.at(T(s*4.6,0,13.4),()=>{m.loft([[-.3,.62],[.2,.6],[.3,.4],[1.1,.32],[1.2,.52],[1.42,.66],[1.4,.5]],10,rock,4,{smooth:false});m.loft([[1.3,.44],[1.5,.3],[1.9,.16],[2.35,.01]],9,'ff9c33',-2);m.light(0,1.9,0,8,1.1,'ff9a3c',.09)})
 rubble(m,-9.4,13.2,1.6,7,rock,3,.9);rubble(m,10.6,12.6,1.5,6,rock,8,.8)
 for(const [x,z,w] of [[-11,12.6,4.4],[11.8,8,4],[-12.8,-3,3.4]])m.loft([[-.2,w,w*.62],[.35,w*.7,w*.42],[.62,w*.24,w*.14]].map(([y,a,b])=>[y,a*.62,b*.62,x,z]),12,'e5c38b',1)
}
// Asleep to the chin in sand. One hand has come up to look for the crown.
function titan(m,p){
 const rock='b98a55',lit='d1a368',blue='3a7f92'
 m.at(chain(T(-1.4,-.6,-1.2),Z(.13),X(-.2),Y(.12)),()=>{
  const rows=[[0,2,2.1,0,-.1],[.8,2.1,2.3,0,0],[1.7,2.2,2.45,0,.05],[2.6,2.3,2.5,0,.05],[3.5,2.38,2.5,0,0],[4.4,2.4,2.45,0,-.05],[5.2,2.3,2.3,0,-.1],[5.9,1.95,1.95,0,-.15],[6.4,1.3,1.35,0,-.2],[6.6,.5,.5,0,-.2]]
  const g=(x,s)=>Math.exp(-((x/s)**2))
  const face=([x,y,z],t,j)=>{
   if(z<.3)return [x,y,z]
   const q=abs(x);let o=0
   o+=.62*g(x,.3)*g(y-2.75,.62)+.3*g(x,.42)*g(y-2.35,.24)          // nose
   o-=.5*g(q-.92,.46)*g(y-3.42,.33);o+=.3*g(q-.85,.75)*g(y-4,.26)   // sockets and brow
   o+=.2*g(q-1.2,.5)*g(y-2.5,.5);o+=.26*g(x,.62)*g(y-1.55,.2)+.22*g(x,.5)*g(y-1.18,.17);o-=.16*g(x,.75)*g(y-1.38,.09)
   o+=.3*g(x,.7)*g(y-.5,.4)
   return [x,y,z+o*min(1,(z-.3)*1.2)]
  }
  const dense=[];for(let i=0;i<34;i++){const y=6.6*i/33;let k=1;while(rows[k][0]<y-1e-9)k++;const a=rows[k-1],b=rows[k],u=(y-a[0])/(b[0]-a[0]);dense.push(a.map((v,n)=>v+(b[n]-v)*u))}
  m.loft(dense,44,rock,-17,{u:6,v:4,warp:face,shade:(c,j)=>dye(c,.78+.32*j/33+.05*sin(j*2.4))})
  for(const s of sides){ // Eyes shut, lids cut in one line
   m.tube([[s*.5,3.36,2.24,.03],[s*.75,3.25,2.3,.05],[s*1.05,3.25,2.16,.05],[s*1.36,3.38,1.82,.02]],dye(rock,.42),-1,5);m.tube([[s*.42,3.92,2.62,.05],[s*.85,4.12,2.52,.1],[s*1.35,4,2.1,.08],[s*1.75,3.7,1.6,.02]],lit,-17,6)
   m.loft([[2.1,.2,.34],[2.6,.3,.5],[3.2,.3,.56],[3.7,.18,.4]].map(([y,a,b])=>[y,a,b,s*2.42,-.1]),9,rock,-17)
   // Striped lappets of the headcloth.
   for(let j=0;j<11;j++){const t=j/10,y=5.4-t*5,x=s*(2.05+.75*sin(t*PI*.8)),z=.35+.95*t;hewn(m,[[x,y,z],[x+s*.05,y-.42,z+.06]],1.25+.3*t,.62,j%2?blue:'d9a94e',{tex:4,facing:[0,0,1],seed:j})}
  }
  m.tube([[-.62,1.4,2.56,.02],[0,1.36,2.72,.045],[.62,1.4,2.56,.02]],dye(rock,.38),-1,5)
  for(let j=0;j<9;j++){const a=-1.5+j*.375;m.at(chain(T(0,5.05,-.1),Y(a)),()=>hewn(m,[[0,-.3,2.42],[0,.5,2.28],[0,1.25,1.6]],.86,.34,j%2?blue:'d9a94e',{tex:4,facing:[0,0,1],seed:j}))}
  m.at(T(0,5.25,2.42),()=>{m.tube([[0,-.3,0,.13],[0,.1,.18,.16],[0,.6,.12,.19],[0,.95,.32,.2],[0,.92,.62,.09]],gilt,12,8);for(const s of sides)m.tube([[s*.1,1,.44,.03],[s*.13,1.02,.5,.045],[s*.12,1,.55,.02]],'57e0c8',-2,6)})
  // A crack runs from the crown to the cheek.
  m.tube([[.5,6.1,1.2,.03],[.8,5.4,2.05,.07],[.7,4.6,2.42,.06],[1.05,3.8,2.35,.05],[1.25,3,2.2,.05],[1.7,2.4,1.85,.01]],'5a3a2c',-1,5)
 })
 m.at(chain(T(3.7,-.5,2.1),Y(-.5),X(-.16)),()=>{ // the hand
  m.loft([[0,1,.62],[.8,1.1,.6],[1.5,1.14,.56],[1.9,1,.46]],12,rock,-17,{power:.72,u:3,v:1.2})
  for(let i=0;i<4;i++){const x=(i-1.5)*.52,l=[1.15,1.45,1.35,1][i],b=.42+.1*i;m.tube([[x,1.7,0,.31],[x*1.08,1.7+l*.5,.12,.29],[x*1.1,1.7+l*.85,.45+b*.3,.26],[x*1.08,1.7+l*.9,.9+b*.4,.2]],dye(rock,.95+.06*(i%2)),-17,9);m.at(chain(T(x*1.08,1.7+l*.93,.93+b*.4),X(-.2)),()=>m.loft([[0,.14,.12],[.06,.12,.1]],8,lit,-17))}
  m.tube([[-1,.8,.2,.36],[-1.35,1.3,.55,.31],[-1.1,1.75,.95,.22]],rock,-17,9);m.loft([[.5,1.24,.74],[.62,1.28,.78],[.9,1.28,.78],[1.02,1.22,.72]],14,gilt,12,{power:.72});for(let i=-2;i<=2;i++)gem(m,i*.36,.76,.78,.11,i%2?'ff7a3a':'5ff0d8')
 })
 boulder(m,-4.4,-.1,-2.6,2.3,2.6,2.9,rock,{seed:2});rubble(m,.8,3.8,1.7,7,rock,4,.8)
 for(const [x,z,w] of [[-1.4,1.7,5.2],[3.6,.4,3],[-4,1.4,3]])m.loft([[-.25,w*.62,w*.42],[.4,w*.46,w*.3],[.75,w*.16,w*.1]].map(([y,a,b])=>[y,a,b,x,z]),13,'e5c38b',1)
}
function needle(m,p){
 const rock='c0935c',c='2f8f95'
 for(const [a,y0,y1] of [[1.45,-.4,.55],[1.15,.55,1.15]]){for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>masonry(m,-a,a,y0,y1,a-.13,.15,rock,{high:.5,wide:.9,seed:i+a*3}));sheet(m,[[-a,y1,-a],[a,y1,-a],[a,y1,a],[-a,y1,a]],[0,1,0],dye(rock,1.1),4)}
 const w=y=>mix(.86,.5,(y-1.15)/11)
 for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{
  for(let j=0;j<11;j++){const y0=1.15+j,y1=y0+1;if(j===10&&i%2)continue
   const a=w(y0),b=w(y1);sheet(m,[[-a,y0,a],[a,y0,a],[b,y1,b],[-b,y1,b]],[0,0,1],dye(rock,.94+.12*chance(i,j)),-17,.4)
   for(const s of sides)hewn(m,[[s*a,y0+.02,a],[s*b,y1-.02,b]],.1,.1,dye(rock,1.12),{tex:4,ends:false})
   // One line of glyphs climbs each side, picked out in blue.
   m.at(T(0,y0+.5,(a+b)/2+.02),()=>{const k=(i*3+j)%5;if(k===0){m.loop(0,0,.02,.2,.05,c,4,12);m.loft([[-.03,.08],[.03,.08]].map(([y,r])=>[y,r,.05]),8,gilt,12)}else if(k===1)m.tube([[-.26,-.1,.02,.04],[-.1,.14,.03,.04],[.06,-.1,.03,.04],[.24,.14,.02,.02]],c,4,5);else if(k===2)m.relief([[-.2,-.22,.01],[.2,-.22,.01],[0,.26,.01]],.05,gilt,12);else if(k===3){for(const q of [-1,0,1])m.tube([[q*.16,-.22,.02,.035],[q*.16,.22,.02,.035]],c,4,5)}else{m.tube([[0,-.26,.02,.04],[0,.26,.02,.04]],c,4,5);m.tube([[-.2,.08,.02,.035],[.2,.08,.02,.035]],c,4,5)}})}
 })
 m.at(T(0,12.1,0),()=>{for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>sheet(m,[[-.52,0,.52],[.52,0,.52],[0,1.55,0]],[0,.4,.9],['f3c053','d99a34','b9792a','e7ae44'][i],12));m.loft([[-.1,.6],[.06,.6]],4,gilt,12,{phase:PI/4,smooth:false})})
 rubble(m,1.2,1.55,.5,4,rock,2,.45)
}
// The roof went first. The arches are still arguing about who goes next.
function nave(m,p){
 const rock='cfc5b6',pale='ebe3d4',a=5.4,green=p.style==='bower'?'7fb35c':'8db45d'
 const hi={'-1':[7,8.4,4.4,6.2,3.1,8.2],1:[6.1,7.5,3.5,5.3,2.2,7.3]},bay={'-1':[5,0,0,1.5,4],1:[4.6,2.6,0,0,2.2]}
 for(const s of sides){
  const y=[-9,-5.4,-1.8,1.8,5.4,9]
  for(const [i,z] of y.entries())m.at(T(s*a,0,z),()=>{
   const h=hi[s][i]
   for(let k=0;k<4;k++)m.at(Y(k*PI/2),()=>masonry(m,-.55,.55,-.4,h-.3*(k%2),.46,.16,rock,{high:.62,wide:1.1,seed:i*4+k+s}))
   m.timber(0,h/2-.15,0,.96,h,.96,dye(rock,.7),4,.02)
   // Buttress outside, half column inside.
   m.at(Y(s*PI/2),()=>{masonry(m,-.42,.42,-.4,h*.62,.86,.14,rock,{high:.62,wide:.84,seed:i+9});for(const q of sides)m.at(chain(T(q*.42,0,.62),Y(q*PI/2)),()=>masonry(m,-.36,.36,-.4,h*.62,-.02,.08,rock,{high:.62,wide:.72,seed:i}));sheet(m,[[-.48,h*.62,1.06],[.48,h*.62,1.06],[.48,h*.62+.5,.5],[-.48,h*.62+.5,.5]],[0,1,.7],pale,4)})
   m.loft([[0,.34],[.3,.32],[.4,.22],[h*.8,.2],[h*.86,.34],[h*.9,.36]].map(([q,r])=>[q,r,r,-s*.62,0]),9,pale,4)
   if(h>5)for(let k=0;k<4;k++){const t=k/4;m.tube([[-s*(.62+1.7*t*t),h*.88+1.5*t,0,.17],[-s*(.62+1.7*(t+.25)**2),h*.88+1.5*(t+.25)*(1-.12*t),0,.16]],pale,4,7)}
  })
  for(const [i,z] of [-7.2,-3.6,0,3.6,7.2].entries()){
   const h=bay[s][i],full=min(hi[s][i],hi[s][i+1])
   if(h)m.at(chain(T(s*a,0,z),Y(PI/2)),()=>{broken(m,-1.3,1.3,x=>h*(.74+.36*chance(round(x*1.2),i,s)),0,.56,rock,{seed:i+s*4})})
   // Tracery survives where both of its piers do.
   if(full>5)m.at(chain(T(s*a,0,z),Y(PI/2)),()=>{for(const f of [0,PI])m.at(chain(Y(f)),()=>arcade(m,1.24,full-2.2,1.5,.12,.3,.32,pale,4,11,.35));for(const x of [-.42,.42])hewn(m,[[x,h||.2,0],[x,full-1.2,0]],.13,.24,pale,{tex:4});m.loop(0,full-1.1,0,.34,.07,pale,4,14);for(const x of [-.83,0,.83])if(chance(i,s,round(x*4))>.35)sheet(m,[[x-.3,h+.3,.02],[x+.3,h+.3,.02],[x+.3,full-1.9,.02],[x-.3,full-1.5,.02]],[0,0,1],['c9556a','4f82c9','e3b04b'][round(x+1.4)%3],-24,1)})
   if(h||full>5)m.at(chain(T(s*(a+.42),0,z),Y(s*PI/2)),()=>creeper(m,-1.3,1.3,(h||full-1)*.9,0,green,{seed:i+s*3,n:6,drop:h?2.2:1}))
  }
 }
 // West front: a tower stump, the portal and what is left of the rose.
 for(const s of sides)m.at(T(s*3.45,0,10.3),()=>{const top=s<0?9.2:6.4;broken(m,-1.7,1.7,x=>top*(.82+.2*chance(round(x*1.1),s))+(x*-s)*.35,0,1,rock,{seed:20+s,tall:.5});for(const q of sides)quoins(m,q*1.7,0,top*.78,.5,q,.17,pale,{seed:q+s})
  for(const f of [0,PI])m.at(chain(Y(f),T(0,3.6,.52)),()=>{sheet(m,[[-.34,-.8,0],[.34,-.8,0],[.34,.6,0],[0,1.05,0],[-.34,.6,0]],[0,0,1],'2c2630',-17);arcade(m,.36,.55,.55,.04,.1,.2,pale,4,7,.35)})})
 m.at(T(0,0,10.3),()=>{for(const [q,o] of [[.3,.62],[0,.36]])for(const f of q?[0]:[0,PI])m.at(Y(f),()=>{arcade(m,1.55+q,3,1.5+q*.7,o-.1,.35,.36,dye(pale,.9+q*.4),4,13,.3);for(const s of sides)for(let i=0;i<7;i++)stone(m,min(s*(1.55+q),s*(1.92+q)),max(s*(1.55+q),s*(1.92+q)),.44*i-.1,.44*(i+1)-.1,o-.14,.24,pale,i+s)})
  m.at(T(0,6.6,0),()=>{for(let i=2;i<9;i++)m.at(Z(i*TAU/16-PI/2+.4),()=>stone(m,-.36,.36,1.45,1.85,-.1,.4,pale,i));for(let i=3;i<8;i++)m.at(Z(i*TAU/16-PI/2+.4),()=>m.tube([[0,.45,0,.07],[0,1.5,0,.07]],pale,4,5))})})
 // The apse keeps a window the storms have not found.
 m.at(T(0,0,-10.6),()=>{broken(m,-2.8,2.8,x=>9.6-abs(x)*.9-(x>1?1.6:0),0,.9,rock,{seed:31,tall:.5});m.at(T(0,0,.5),()=>{sheet(m,[[-1.15,2.4,.02],[1.15,2.4,.02],[1.15,6,.02],[.7,7.05,.02],[0,7.6,.02],[-.7,7.05,.02],[-1.15,6,.02]],[0,0,1],'241d2c',-17);for(let i=0;i<4;i++)for(let j=0;j<7;j++){if(chance(i,j,4)<.2||j>4&&(i===0||i===3))continue;const x=-1.02+i*.52,y=2.5+j*.66;sheet(m,[[x,y,.06],[x+.46,y,.06],[x+.46,y+.6,.06],[x,y+.6,.06]],[0,0,1],['d14a55','ef9d3e','4c7fd0','7a4fb0','4fae93'][(i*2+j*3)%5],-24,1)}arcade(m,1.2,6,1.7,.04,.2,.34,pale,4,11,.3);for(const s of sides)for(let i=0;i<9;i++)stone(m,min(s*1.2,s*1.56),max(s*1.2,s*1.56),2.3+.42*i,2.3+.42*(i+1),0,.2,pale,i);for(const x of [-.5,0,.5])hewn(m,[[x,2.3,.1],[x,7,.1]],.09,.12,pale,{tex:4})})
  m.at(Y(PI),()=>creeper(m,-2.6,2.6,x=>8.6-abs(x)*.9,.5,green,{seed:4,n:12,drop:4}))})
 for(const s of sides)m.at(chain(T(s*3.6,0,-10),Y(-s*.63)),()=>{const h=s<0?6.4:5.6;broken(m,-1.1,1.1,x=>h*(.86+.2*chance(round(x*2),s)),0,.9,rock,{seed:40+s,tall:.5});creeper(m,-1,1,h*.95,.5,green,{seed:s,n:4,drop:2.6})})
 // Altar, one candle that has no business burning, and a green floor.
 m.at(T(0,0,-7.3),()=>{m.timber(0,.5,0,2,.95,.8,dye(rock,.9),4,.05);hewn(m,[[-1.2,1.05,0],[1.2,1.05,0]],1.1,.2,pale,{tex:4,facing:[0,1,0]});for(const [x,h] of [[-.8,.32],[-.6,.2],[.76,.4],[.55,.22]]){m.tube([[x,1.14,.1,.06],[x,1.14+h,.1,.05]],'f3e6cd',-1,7);m.tube([[x,1.16+h,.1,.02],[x,1.24+h,.1,.035],[x,1.36+h,.1,.002]],'ffbf5a',-2,6)}m.light(0,1.9,.4,6.5,1,'9fe8c8',.08)})
 for(let i=0;i<16;i++){const x=(chance(i,71)-.5)*8.6,z=(chance(i,72)-.5)*17;m.at(chain(T(x,.03,z),Y(chance(i,73)*.5)),()=>sheet(m,[[-.62,0,-.45],[.62,0,-.45],[.62,.01,.45],[-.62,.01,.45]],[0,1,0],dye(rock,.8+.3*chance(i,74)),4,.5));m.card(x+.7,.26,z+.4,.8,.55,i,0,0,i%4?18:19,i%4?'9fc46a':'fff2cf',.7)}
 rubble(m,2.8,.2,1.5,9,rock,11,.8);rubble(m,-2.9,3,1.1,6,rock,12,.7);rubble(m,5.7,1.2,.8,6,rock,13,.7)
}
function mausoleum(m,p){
 const rock=dye('a19ca8',1.05),pale='cfc9ca',a=2.15,b=2.4,z=-.3,roof='56606e'
 for(const [k,y0,y1] of [[.36,-.3,.22],[.14,.22,.5]])for(let i=0;i<4;i++)m.at(chain(T(0,0,z),Y(i*PI/2)),()=>{const u=(i%2?b:a)+k,v=(i%2?a:b)+k;masonry(m,-u,u,y0,y1,v-.1,.12,pale,{high:.3,wide:.9,seed:i});sheet(m,[[-u,y1,v-.5],[u,y1,v-.5],[u,y1,v],[-u,y1,v]],[0,1,0],pale,4)})
 for(let i=0;i<4;i++)m.at(chain(T(0,.5,z),Y(i*PI/2)),()=>{const u=i%2?b:a,v=i%2?a:b;masonry(m,-u,u,0,3.2,v-.14,.14,rock,{high:.46,wide:.86,seed:i+3});for(const s of sides)quoins(m,s*u,0,3.2,v,s,.12,pale,{seed:i+s});stone(m,-u-.16,u+.16,3.2,3.52,v-.1,.34,pale,i);if(i%2)m.at(T(0,1.7,v+.04),()=>{sheet(m,[[-.3,-.6,0],[.3,-.6,0],[.3,.4,0],[0,.75,0],[-.3,.4,0]],[0,0,1],'6fdcc0',-24,1);arcade(m,.32,.35,.45,.02,.1,.18,pale,4,7,.35)})})
 gable(m,{w:a*2,d:b*2,y:3.95,rise:1.65,over:.35,end:.2,p:{...p,tile:roof,mat:8,straw:false,icy:false,post:'6e6872'},seed:4,scale:.7,curl:0,kick:0});m.at(T(0,0,z),()=>{for(const s of sides)m.at(Y(s>0?0:PI),()=>sheet(m,[[-a,3.9,b-.02],[a,3.9,b-.02],[0,5.55,b-.02]],[0,0,1],dye(rock,.95),4))})
 // Porch: two columns, a broken pediment and a door left ajar.
 for(const s of sides)m.loft([[.2,.32],[.45,.32],[.55,.22],[2.9,.18],[3.05,.32],[3.25,.34]].map(([y,r])=>[y,r,r,s*1.5,2.55]),10,pale,4,{shade:(c,j)=>dye(c,.82+.06*j)})
 hewn(m,[[-1.95,3.42,2.45],[1.95,3.42,2.45]],.42,.6,pale,{tex:4,facing:[0,0,1]});for(const s of sides)hewn(m,[[s*2,3.7,2.5],[s*.35,4.5,2.5]],.26,.5,pale,{tex:4,facing:[0,0,1]});m.at(T(0,4.1,2.6),()=>{m.loft([[-.2,.16,.12],[-.05,.24,.18],[.12,.25,.19],[.24,.16,.14],[.28,.05,.05]],9,'d9cfb6',4);for(const s of sides)m.tube([[s*.085,.05,.15,.02],[s*.09,.05,.18,.045]],'1d1720',-1,7)})
 m.at(T(0,.5,z+b),()=>{sheet(m,[[-.72,0,.03],[.72,0,.03],[.72,2.4,.03],[-.72,2.4,.03]],[0,0,1],'15121c',-1);m.at(chain(T(-.72,0,.08),Y(-.75),T(.36,0,0)),()=>{sheet(m,[[-.36,0,0],[.36,0,0],[.36,2.36,0],[-.36,2.36,0]],[0,0,1],'5f7f6c',13,.6);for(let i=0;i<3;i++)hewn(m,[[-.33,.4+i*.78,.04],[.33,.4+i*.78,.04]],.1,.06,'4a6456',{tex:13})});m.at(T(.36,0,.06),()=>{sheet(m,[[-.36,0,0],[.36,0,0],[.36,2.36,0],[-.36,2.36,0]],[0,0,1],'5f7f6c',13,.6);m.loop(-.2,1.2,.07,.1,.025,gilt,12,10)});m.light(0,1.3,.9,5.5,.9,'78e8c4',.05)})
 for(let i=0;i<3;i++)hewn(m,[[-1.3,-.02+.17*i,3.62-.32*i],[1.3,-.02+.17*i,3.62-.32*i]],.36,.18,pale,{tex:4,facing:[0,1,0]})
 for(const s of sides){m.at(chain(T(0,0,z),Y(s*PI/2)),()=>creeper(m,-2,1.4,3.9,a,'5f8f5c',{seed:s+2,n:7,drop:2.8}))}
}
function graves(m,p){
 const stones=[[-3.6,-2.4,0],[-1.2,-2.6,1],[1.3,-2.3,2],[3.7,-2.5,0],[-3.5,.4,2],[-1.1,.6,0],[1.2,.3,3],[-2.2,3,1],[2.4,2.9,2]]
 for(const [i,[x,z,k]] of stones.entries())m.at(chain(T(x,0,z),Y((chance(i)-.5)*.3),X((chance(i,2)-.5)*.2),Z((chance(i,3)-.5)*.26)),()=>{
  const c=dye('7e7a82',.86+.3*chance(i,4)),w=.4,h=1.15
  const shape=k===0?[[-w,-.2],[w,-.2],[w,h*.66],...Array.from({length:7},(_,j)=>[w*cos(PI*(j+1)/8),h*.66+w*sin(PI*(j+1)/8)]),[-w,h*.66]]:k===1?[[-w,-.2],[w,-.2],[w,h*.8],[0,h*1.1],[-w,h*.8]]:k===2?[[-w,-.2],[w,-.2],[w,h*.55],[w*.55,h*.8],[w*.25,h*.62],[-.05,h*.9],[-w,h*.85]]:null
  if(shape){m.relief(shape.map(([a,b])=>[a,b,.06]),.17,c,-17);m.at(T(0,h*.55,.24),()=>{if(i%2)for(let j=0;j<3;j++)hewn(m,[[-.22,.14-j*.13,0],[.22-.07*j,.14-j*.13,0]],.04,.02,dye(c,.5),{tex:-1,ends:false});else{m.tube([[0,-.16,0,.03],[0,.2,0,.03]],dye(c,.55),-1,5);m.tube([[-.14,.07,0,.026],[.14,.07,0,.026]],dye(c,.55),-1,5)}})}
  else{hewn(m,[[0,-.2,0],[0,1.65,0]],.24,.2,c,{tex:-17});hewn(m,[[-.48,1.15,0],[.48,1.15,0]],.22,.2,c,{tex:-17});m.loop(0,1.15,0,.3,.06,c,-17,16)}
  m.loft([[-.1,.5,.95],[.13,.42,.85],[.2,.2,.5]].map(([y,a,b])=>[y,a,b,0,.98]),12,i===5?'5a4030':'7f9a55',i===5?1:3)
  if(i===5){for(let j=0;j<4;j++)m.tube([[.12*(j-1.5),.05,1.05,.03],[.13*(j-1.5),.4,.95+.05*(j%2),.028],[.15*(j-1.5),.5+.06*(j%2),1.1,.008]],'e4d8b4',4,5);m.tube([[0,-.1,1.05,.07],[0,.12,1.02,.06]],'e4d8b4',4,6)}
  if(i%3===0){m.tube([[.3,.06,.42,.05],[.3,.22,.42,.045]],'f3e6cd',-1,7);m.tube([[.3,.23,.42,.02],[.3,.3,.42,.03],[.3,.4,.42,.002]],'9dffd0',-2,6)}
  m.card(-.45,.2,.3,.6,.42,i,0,0,18,'8fab62',.6)
 })
 m.at(T(3.7,0,.6),()=>{ // An angel who has been crying for some time.
  for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>masonry(m,-.36,.36,-.2,.95,.28,.1,'8c8794',{high:.4,wide:.6,seed:i}));m.timber(0,1,0,.86,.14,.86,'bdb6b8',4,.03)
  m.loft([[1.05,.3],[1.3,.27],[1.8,.19],[2.15,.2],[2.4,.22],[2.52,.1],[2.6,.08],[2.7,.13],[2.84,.15],[2.96,.12],[3.02,.03]].map(([y,r],j)=>[y,r,r*(j>4&&j<6?.7:.85),0,j>5?.07:0]),12,'918c94',-17,{warp:([x,y,z],t,j)=>j<4?[x*(1+.1*sin(t*7)),y,z*(1+.1*cos(t*7))]:[x,y,z]})
  for(const s of sides){m.tube([[s*.2,2.36,.02,.075],[s*.24,2.12,.2,.065],[s*.06,2.4,.24,.05],[s*.05,2.72,.2,.05]],'918c94',-17,7);for(let j=0;j<9;j++){const t=j/8,x=s*(.1+.62*Math.sin(t*1.9)),y=2.5+.52*Math.sin(t*2.6)-.5*t;m.tube([[s*.07,2.36-.05*j,-.12,.05],[x*.72,y-.02,-.2,.075],[x+s*.06*t,y-.42-.5*t,-.23,.07],[x+s*.1*t,y-.78-.62*t,-.2,.008]],dye('918c94',.84+.1*(j%3)),-17,6,.42)}}
 })
 for(const s of [-1,1])for(let i=0;i<8;i++){const z=-3.6+i*1.03;hewn(m,[[s*4.75,-.1,z],[s*4.75,1.15,z]],.05,.05,iron,{tex:13,ends:false});m.loft([[1.12,.05],[1.2,.06],[1.36,.004]].map(([y,r])=>[y,r,r,s*4.75,z]),5,iron,13);if(i<7&&!(s>0&&i===3))for(const y of [.3,.92])hewn(m,[[s*4.75,y,z],[s*4.75,y,z+1.03]],.035,.035,iron,{tex:13,ends:false})}
}
function henge(m,p){
 const rock='7c828f',glow='9fe3ff',n=10,r=8,at=i=>i*TAU/n+.314
 for(let i=0;i<n;i++)m.at(chain(Y(at(i)),T(0,0,r)),()=>{
  const h=[4.7,4.6,4.7,3.1,4.7,4.65,4.7,4.6,2.6,4.7][i],w=.82,d=.44
  m.at(chain(Z((chance(i)-.5)*(h<4?.16:.03)),X((chance(i,1)-.5)*.05)),()=>{
   const face=boulder(m,0,-.6,0,2.05,h+.75,1.2,'c9ced8',{seed:i,turn:0,spire:.12,mossy:1})
   for(const f of [1,-1]){const carve=(path,r)=>m.tube(path.map(([x,y])=>[x*f,h*.52+y,face(x*f,h*.52+y,f)+f*.012,r]),f<0?glow:'3a3f4a',f<0?-2:-1,5)
    if((i+(f<0?1:0))%2)carve(Array.from({length:19},(_,k)=>{const t=k/18*2.4*TAU,q=.05+.36*k/18;return [q*cos(t),q*sin(t)]}),.034)
    else for(let k=0;k<3;k++)carve([[-.32+.1*k,-.5+.4*k],[-.12,-.3+.4*k],[.04,-.2+.4*k],[.16,-.32+.4*k],[.32-.1*k,-.5+.4*k]],.034)}
   m.card(.7,.3,.6,.9,.62,i,0,0,18,'9fc27e',.7)
  })
 })
 for(const i of [0,1,4,5,6])m.at(chain(Y(at(i+.5)),T(0,4.42+.05*chance(i),r*cos(PI/n))),()=>boulder(m,0,0,0,6,1.02,1.5,'c9ced8',{seed:i+2,turn:0,mossy:2}))
 boulder(m,6.4,-.12,5.2,5.4,1.02,1.4,'c9ced8',{seed:4,turn:.8,mossy:2})
 // The altar has a bowl in it, and the bowl has lightning in it.
 m.loft([[-.3,1.36,.95],[.5,1.3,.9],[.8,1.4,.98],[.95,1.32,.9],[.95,.6,.42],[.78,.4,.3]],11,dye(rock,1.05),-17,{smooth:false});m.loft([[.82,.5,.36],[.86,.46,.33]],12,glow,-2)
 for(let i=0;i<5;i++){const a=i*TAU/5;m.tube([[.15*cos(a),.85,.12*sin(a),.03],[.5*cos(a+.3),1.3,.4*sin(a+.3),.022],[.25*cos(a+.7),1.7,.3*sin(a+.7),.018],[.6*cos(a+.9),2.3+.3*(i%2),.5*sin(a+.9),.003]],glow,-2,5)}m.light(0,1.6,0,8,1.2,'8fd8ff',.12)
}
function dolmen(m,p){
 const rock='867f74'
 const face={}
 for(const s of sides)for(const [i,z] of [-1.3,.2,1.7].entries())face[s]=boulder(m,s*1.7,-.5,z,1.05,3.3,1.75,'d6cfc2',{seed:i+(s>0?3:0),turn:0,spire:.12})
 boulder(m,0,-.4,-2.6,3.5,3.1,1,'bdb6aa',{seed:6,turn:0});boulder(m,0,2.42,-.1,5.3,1.55,6.3,'d6cfc2',{seed:5,turn:.05,lean:-.03,mossy:2})
 for(let i=0;i<8;i++){const t=i*2.4,q=.5+1.5*chance(i);if(i%2)m.card(q*.8*cos(t),4.05-.16*q,q*sin(t),.6,.5,i,0,0,i%4===1?19:18,i%4===1?'ffe6a8':'a7c871',.6)}
 // Offerings, kept tidy by somebody.
 m.at(T(0,0,-1.6),()=>{hewn(m,[[-.7,.34,0],[.7,.34,0]],.6,.16,dye(rock,1.15),{tex:10,facing:[0,1,0]});for(const s of sides)boulder(m,s*.45,-.05,0,.4,.34,.4,rock,{seed:s});jar(m,-.36,.42,0,.4,'a7603f');jar(m,.12,.42,.05,.3,'d1a15a');m.tube([[.45,.42,0,.06],[.45,.7,0,.05]],'f3e6cd',-1,7);m.tube([[.45,.71,0,.02],[.45,.8,0,.035],[.45,.93,0,.002]],'ffbf5a',-2,6);m.light(.45,.95,.2,5,.9,'ffb060',.08)})
 for(const s of sides){m.tube(Array.from({length:15},(_,k)=>{const t=k/14*2.2*TAU,q=.04+.24*k/14,x=s*1.7+q*cos(t),y=1.3+q*sin(t);return [x,y,face[s](x,y)+.012,.028]}),dye(rock,.4),-1,5);boulder(m,s*2.7,-.1,2.7,.9,.7,.8,rock,{seed:s+4,mossy:1})}
 for(let i=0;i<10;i++){const t=chance(i,4)*TAU,q=2.9+.6*chance(i,5);m.card(q*cos(t)*.95,.28,q*sin(t),.85,.6,i,0,0,i%3?18:19,i%3?'93b863':'ffd9e6',.7)}
}
// It carried water to Crownfast until somebody asked who was paying for it.
function aqueduct(m,p){
 const rock='bfae93',pale='ddceb2',h=9.2,pier=[-19,-11.4,-3.8,3.8,11.4,19],top=[12.4,12.4,12.4,9.4,5.2,11]
 const pillar=(x,y0,y1,w,d,seed,ruin)=>{for(let i=0;i<4;i++)m.at(chain(T(x,0,0),Y(i*PI/2)),()=>masonry(m,-(i%2?d:w)/2,(i%2?d:w)/2,y0,y1-(ruin?.5*chance(i,seed):0),(i%2?w:d)/2-.14,.16,rock,{high:.52,wide:.92,seed:seed+i}));m.timber(x,(y0+y1)/2-(ruin?.3:0),0,w-.3,y1-y0,d-.3,dye(rock,.62),4,.02)}
 for(const [i,x] of pier.entries()){
  pillar(x,-.5,.9,2.9,3.5,i,false);for(const k of [0,1])m.at(Y(k*PI),()=>stone(m,x*(k?-1:1)-1.5,x*(k?-1:1)+1.5,.86,1.12,1.5,.36,pale,i))
  const full=top[i]>10,to=full?h-2.4:min(top[i],h-2.4);pillar(x,1.1,to,2.2,2.8,i+9,!full)
  if(full)for(const k of [0,1])m.at(Y(k*PI),()=>stone(m,x*(k?-1:1)-1.35,x*(k?-1:1)+1.35,h-2.55,h-2.2,1.2,.34,pale,i))
  if(top[i]>9&&top[i]<10)pillar(x,to,top[i],2,2.6,i+30,true)
 }
 const deck=(x0,x1,seed)=>{for(const k of [0,1])m.at(Y(k*PI),()=>{const [a,b]=k?[-x1,-x0]:[x0,x1];masonry(m,a,b,h+.75,h+1.5,1.2,.16,rock,{high:.4,wide:.95,seed});for(let q=a;q<b-.1;q+=1.3)stone(m,q+.02,min(b,q+1.28),h+1.5,h+1.8,1.12,.4,pale,q);masonry(m,a,b,h+1.8,h+3,1.1,.16,rock,{high:.42,wide:.8,seed:seed+3,keep:.95});for(let q=a;q<b-.1;q+=1.1)if(chance(q,seed)>.14)stone(m,q+.02,min(b,q+1.08),h+3,h+3.24,1.02,.32,pale,q);m.at(Y(PI),()=>sheet(m,[[-b,h+1.8,-.96],[-a,h+1.8,-.96],[-a,h+3,-.96],[-b,h+3,-.96]],[0,0,1],dye(rock,.7),4))});sheet(m,[[x0,h+1.9,-1],[x1,h+1.9,-1],[x1,h+1.9,1],[x0,h+1.9,1]],[0,1,0],'5d8d8c',11,.3);for(const [x,s] of [[x0,-1],[x1,1]])sheet(m,[[x,h+.7,-1.25],[x,h+.7,1.25],[x,h+1.8,1.25],[x,h+1.8,-1.25]],[s,0,0],dye(rock,.8),4)}
 for(let i=0;i<5;i++){
  const c=(pier[i]+pier[i+1])/2,whole=i<2,r=2.72
  if(whole)for(const k of [0,1])m.at(chain(T(c,0,0),Y(k*PI)),()=>{arcade(m,r,h-2.2,2.4,1.24,2.6,.52,pale,4,15);for(const s of sides)for(let j=0;j<5;j++){const y=h-2.1+j*.58,edge=Math.sqrt(max(0,1-min(1,(y+.58-(h-2.2))/2.9)**2))*(r+.5);if(3.8-edge>.2)stone(m,min(s*edge,s*3.8),max(s*edge,s*3.8),y,y+.57,1.16,.16,rock,j+s)}})
  else if(i===2)for(const k of [0,1])m.at(chain(T(c,0,0),Y(k*PI)),()=>{for(let j=0;j<(k?3:5);j++){const a=PI*(j+.5)/15*(1);m.at(chain(T((k?1:-1)*0,h-2.2,1.2)),()=>{const q=k?PI-a:a,x=-cos(q)*(r+.26),y=2.62*sin(q);m.at(chain(T(x,y,0),Z(PI/2-q)),()=>{stone(m,-.27,.27,-.27,.27,0,.2,pale,j);m.timber(0,0,-1.2,.5,.5,2.4,dye(pale,.8),4,.04)})})}})
 }
 deck(-20.2,-2.9,3)
 creeperLine(m,h);function creeperLine(m,h){for(const k of [0,1])m.at(Y(k*PI),()=>{creeper(m,k?3:-20,k?20:-3,h+3.1,1.36,'93b863',{seed:k,n:15,drop:3.2});creeper(m,k?-4.8:2.8,k?-2.8:4.8,9.2,1.32,'93b863',{seed:k+6,n:4,drop:3})})}
 // The last of the water still falls from the broken end.
 for(let i=0;i<5;i++){const z=(i-2)*.3;m.tube([[-3,h+1.95,z,.2],[-2.3,h+1.8,z,.2],[-1.7,h+.6,z*1.05,.16],[-1.4,h-3,z*1.1,.13],[-1.3,.1,z*1.3,.2]],i%2?'bfe9ee':'8fcfdc',-1,5,.5)}
 m.loft([[-.2,2.6,2],[.02,2.4,1.8]].map(([y,a,b])=>[y,a,b,-1.1,.1]),16,'5d8d8c',11);for(let i=0;i<9;i++){const t=i*TAU/9;boulder(m,-1.1+2.6*cos(t),-.1,.1+2*sin(t),.9,.5,.8,rock,{seed:i,mossy:i%2})}
 m.at(chain(T(7.4,.45,2),Z(.3),Y(.3)),()=>{for(let i=0;i<4;i++)m.at(Z(-.6+i*.4),()=>{stone(m,-.3,.3,.6,1.15,.5,.2,pale,i);m.timber(0,.87,0,.56,.52,1.1,dye(pale,.84),4,.04)})})
 rubble(m,9,-1.9,1.3,8,rock,21,.95);rubble(m,14.6,1.8,1.3,7,rock,22,.8);rubble(m,8.4,.3,2.2,11,rock,23,.8)
}
// She came in on a spring tide with nobody at the wheel.
function galleon(m,p){
 const skin='8a6248',dark='5a4036',trim='c08a3e',n=22,strakes=12
 const beam=t=>t<.5?mix(2.35,3.1,sin(min(1,t/.42)*PI/2)):max(.16,3.1*Math.sqrt(max(0,1-pow((t-.5)/.5,2.3))))
 const sheer=t=>4+(t<.34?pow((.34-t)/.34,1.4)*2.5:0)+pow(max(0,t-.55)/.45,2)*1.9
 const at=(s,t,v,o=0)=>{const rise=pow(max(0,t-.76)/.24,2)*2.2,y=-1.2+rise+(sheer(t)+1.2-rise)*v,full=pow(sin(min(1,.1+v*1.25)*PI/2),mix(.55,1.5,max(0,t-.6)/.4)),flare=1-.1*max(0,v-.62)*(t<.4?2:0)
  return [s*(beam(t)*full*flare+o),y,-12.2+t*23.4+max(0,t-.8)*v*4.2]}
 const torn=(s,j)=>{const deep=s>0?2:6;return j<deep?null:[.4+.13*chance(j,s,5),.62+.15*chance(j,s,6)]}
 m.at(chain(T(-.2,-.1,0),Z(.17),X(.04)),()=>{
  for(const s of sides)for(let j=0;j<strakes;j++){
   const v0=j/strakes,v1=(j+1)/strakes,gap=torn(s,j),runs=gap?[[0,gap[0]],[gap[1],1]]:[[0,1]],c=dye(j===strakes-1||j===8?trim:j===9||j===10?'7a3a34':skin,.88+.24*chance(j,s))
   for(const [a,b] of runs){const k=max(2,round((b-a)*n)),g=[]
    for(let i=0;i<=k;i++){const t=mix(a,b,i/k),wave=.035*sin(i*2+j);g.push([at(s,t,v0+.004,.09),at(s,t,v1-.004,.05+wave*.4),at(s,t,v0,-.04),at(s,t,v1,-.04)])}
    for(let i=0;i<k;i++){const A=g[i],B=g[i+1],u=1-v0*1.4,q=dye(c,.9+.2*chance(i>>1,j,s))
     sheet(m,[A[0],B[0],B[1],A[1]],[s,-.15*u,i>k*.7&&b===1?.4:0],q,6,.42);sheet(m,[A[2],B[2],B[3],A[3]],[-s,.1,0],dye(q,.56),6,.42);sheet(m,[A[1],B[1],B[3],A[3]],[0,1,0],dye(q,1.2),6);sheet(m,[A[0],B[0],B[2],A[2]],[0,-1,0],dye(q,.4),6)}
    for(const [e,f] of [[g[0],-1],[g[k],1]])sheet(m,[e[0],e[1],e[3],e[2]],[0,0,f],dye(cut,.8),6)
   }
  }
  for(let i=0;i<17;i++)for(const s of sides){const t=.08+i*.052,h=t>.38&&t<.8?.86+.16*chance(i,s):.97;hewn(m,Array.from({length:8},(_,k)=>at(s,t,.02+h*k/7,-.16)),.24,.24,dark,{seed:i})}
  for(const s of sides)for(const v of [.72,1]){for(const [a,b] of [[0,.4],[.76,1]])hewn(m,Array.from({length:7},(_,k)=>at(s,mix(a,b,k/6),v,.1)),.2,.18,dye(trim,v===1?1.1:.8),{seed:v})}
  hewn(m,[[0,-1.35,-12],[0,-1.4,0],[0,-1.2,5.4],...[0,.25,.5,.75,1.04].map(v=>at(0,1,v).map((q,i)=>i===2?q+.16:q))],.42,.5,dark,{facing:[1,0,0]});hewn(m,[[0,5.1,10.6],[0,5.9,13],[0,6.7,16.2]],.34,.34,trim,{taper:.6})
  // Stern castle with its row of windows, all lit by somebody.
  m.at(chain(T(0,0,-12.16),Y(PI)),()=>{const f=(x,y)=>[x,y,.02+max(0,y-2)*.12];sheet(m,[f(-1.5,-1),f(1.5,-1),f(2.3,2),f(2.2,6.1),f(1.3,7),f(-1.3,7),f(-2.2,6.1),f(-2.3,2)],[0,0,1],dye(skin,.9),6,.5);for(let i=-2;i<=2;i++){m.at(T(i*.78,3.35,.34),()=>{sheet(m,[[-.28,-.5,0],[.28,-.5,0],[.28,.4,0],[0,.6,0],[-.28,.4,0]],[0,0,1],i===1?'1c1820':'66d8c0',i===1?-1:-24,1);for(const s of sides)hewn(m,[[s*.31,-.6,.04],[s*.31,.5,.04]],.09,.12,trim)});m.at(T(i*.66,5.2,.5),()=>{sheet(m,[[-.2,-.34,0],[.2,-.34,0],[.2,.34,0],[-.2,.34,0]],[0,0,1],'1c1820',-1);m.loop(0,0,.02,.27,.07,trim,6,12)})}for(const y of [2.35,4.35,6.15])hewn(m,[[-2.4+.1*y,y,.16+max(0,y-2)*.12],[2.4-.1*y,y,.16+max(0,y-2)*.12]],.22,.26,trim)
   for(const s of sides){hewn(m,[[s*2.32,1.6,.1],[s*2.3,4,.3],[s*2.2,6.2,.55]],.24,.28,trim);m.tube([[s*2.2,6.2,.55,.12],[s*2.3,6.7,.6,.17],[s*2.2,7,.6,.05]],gilt,12,8)}m.light(0,3.6,1.2,7,.9,'66e0c8',.06)})
  for(const [y,z0,k,w] of [[3.1,-11.9,7,.9],[5.5,-11.9,6,.7]])for(let i=0;i<k;i++){const z=z0+i*(y>4?.7:.95),x=at(1,(z+12.2)/23.4,min(1,(y+1.2)/(sheer((z+12.2)/23.4)+1.2)),-.1)[0];hewn(m,[[-x,y,z],[x,y,z]],w,.12,dye(skin,1+.2*chance(i,y)),{facing:[0,1,0],seed:i})}
  for(let i=0;i<5;i++){const z=6.2+i*.95,x=at(1,(z+12.2)/23.4,.8,-.1)[0];hewn(m,[[-x,3.6+.12*i,z],[x,3.6+.12*i,z]],.9,.12,dye(skin,1+.2*chance(i,8)),{facing:[0,1,0],seed:i})}
  for(let i=0;i<4;i++){const z=-5+i*1.1,x=1.9;hewn(m,[[-x*(.4+.6*chance(i)),1.2-.3*i,z],[x,1.3-.1*i,z+.2]],.8,.12,dye(skin,.9),{facing:[0,1,0],seed:i})}
  // One mast snapped at the first yard. Its sail became a tent for gulls.
  hewn(m,[[.2,-.6,2],[.26,4,2],[.5,9.2,1.85]],.62,.62,'94704f',{taper:.8});for(let i=0;i<3;i++)m.loft([[3.2+i*1.6,.36],[3.4+i*1.6,.36]].map(([y,r])=>[y,r,r,.24+.03*i,1.97]),9,iron,13);for(let i=0;i<5;i++)m.tube([[.5,9,1.85,.12],[.5+.2*cos(i*1.3),9.6+.3*(i%2),1.85+.2*sin(i*1.3),.004]],'d5ae7e',6,5)
  hewn(m,[[-3.9,7.5,2.2],[.5,7.9,1.9],[4.3,7.2,1.5]],.26,.26,'94704f');for(let i=0;i<9;i++)if(i!==4)m.at(T(-3.5+i*.9,7.6-.09*abs(i-4),2.05-.05*i),()=>m.loop(0,0,0,.18,.035,'c9a66a',15,9))
  for(const f of [1,-1]){const g=[],w=14,h=9;for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){const u=i/w,v=j/h,len=(u<.52?3.3+.7*sin(u*17):1.7+.8*sin(u*21+1)),x=mix(-3.7,4,u),y=7.52-.6*abs(u-.5)-v*len,z=2+.75*sin(v*2.6)*(1-.4*u)+.1*sin(u*26+v*3);g.push(m.vertex([x,y,z],[0,.25,f],[u*3,v*2],dye(i%4<2?'a99a7c':'96866a',(.8+.25*sin(u*26+v*3+1)*.5+.1*(1-v))*(f>0?1:.75)),-17,.35*v))}for(let j=0;j<h;j++)for(let i=0;i<w;i++){const a=j*(w+1)+i,b=a+w+1;if(j>h-3&&chance(i>>1,j,7)<.4||chance(i,j,9)<.04)continue;f>0?(m.tri(g[b],g[b+1],g[a+1]),m.tri(g[b],g[a+1],g[a])):(m.tri(g[b],g[a+1],g[b+1]),m.tri(g[b],g[a],g[a+1]))}}
  for(const s of sides){for(const [z,x] of [[-.6,2.8],[-1.6,2.75],[-2.6,2.7]])m.tube([[.45,8.6,1.9,.03],[s*1.6,5.4,z*.4+1,.03],[s*x,3.7,z,.035]],'5a4636',15,4);for(let k=0;k<4;k++){const t=.35+.16*k,a=z=>[mix(.45,s*2.75,t),mix(8.6,3.7,t),mix(1.9,z,t)];m.tube([[...a(-.6),.02],[...a(-2.6),.02]],'5a4636',15,4)}}
 })
 for(const s of sides)for(let i=0;i<9;i++)m.card(s*(2.6+.4*chance(i)),.3+.7*chance(i,2),-10+i*2.1,.9,.7,s*PI/2+.3*sin(i),0,PI*(i%2),18,'5f8d62',.4)
 for(const [x,z,w,l] of [[-2.6,-4,3.4,8],[2.2,3,3.6,6.4],[.4,9.6,3,3.2]])m.loft([[-.3,w*.62,l*.62],[.12,w*.5,l*.5],[.3,w*.34,l*.34],[.36,w*.1,l*.1]].map(([y,a,b])=>[y,a,b,x,z]),18,'d9c08a',1)
 m.at(chain(T(4.6,0,6.4),Z(.18),Y(.6)),()=>{crate(m,0,-.05,0,1,.9,.9,oak,0);crate(m,.2,.84,.1,.6,.55,.6,'8a6440',.5)});m.at(chain(T(3.9,.35,8.3),X(PI/2),Z(.3)),()=>{m.loft([[-.5,.3],[-.2,.38],[.2,.38],[.5,.3]],13,oak,6);for(const y of [-.36,.36])m.loft([[y-.04,.36],[y+.04,.36]],13,iron,13,{cap:false})});for(const [x,z] of [[-4.6,7],[3.6,-7.4]])m.at(chain(T(x,.16,z),Y(x)),()=>{m.loop(0,.4,0,.34,.09,'6b7280',13,14);m.tube([[0,.1,0,.1],[0,-.0,1.1,.09]],'6b7280',13,6)})
}
// Something with wings landed here, once.
function ribs(m,p){
 const bone='eadbb8',old='b79f79',b=(path,c=bone,n=8,k=1)=>m.tube(path,c,4,n,k)
 const spine=t=>{const z=9-t*22.5;return [.5*sin(t*4.4),max(.35,2.05+2.75*sin(PI*min(1,t*1.32))-3.6*max(0,t-.62)),z]}
 for(let i=0;i<30;i++){const t=i/29,[x,y,z]=spine(t),r=.36*(1-.62*t)+.05;m.at(chain(T(x,y,z),Y(.4*cos(t*4.4))),()=>{m.at(X(PI/2),()=>m.loft([[-.3,r*.86],[-.2,r],[.2,r],[.3,r*.86]],9,dye(bone,.86+.2*chance(i)),4));if(i%2===0||t<.6)b([[0,r*.6,.05,r*.4],[0,r+.45*(1-.6*t),-.14,r*.26],[0,r+.8*(1-.6*t),-.3,.01]],old,6);for(const s of sides)b([[s*r*.6,0,0,r*.36],[s*(r+.36*(1-t)),-.06,-.05,.02]],old,5)})}
 for(const [i,v] of [7,4.2,1.4,-1.4,-4.2].entries())for(const s of sides){
  const w=[2.6,3.5,3.8,3.4,2.6][i],[x,y]=spine((9-v)/22.5);if(i===3&&s>0){b([[x+s*.3,y,v,.2],[s*w*.6,y+.2,v,.18],[s*w*.86,y-.7,v,.12],[s*w*.9,y-1.1,v+.1,.02]]);b([[s*w,.1,v-.9,.15],[s*w*.7,.3,v+.4,.13],[s*w*.4,.12,v+1.5,.03]],old);continue}
  b([[x+s*.25,y,v,.22],[s*w*.55,y+.35,v-.05,.21],[s*w*.95,y-.7,v,.2],[s*w*1.04,1.5,v+.1,.18],[s*w*.92,.5,v+.2,.15],[s*w*.74,-.2,v+.25,.1]],dye(bone,.9+.14*chance(i,s)),9,1.25)
 }
 // Skull on the pavement of its own teeth.
 m.at(chain(T(0,0,11),Y(.16),Z(-.05)),()=>{
  const g=(x,s)=>Math.exp(-((x/s)**2))
  m.at(X(PI/2),()=>m.loft([[-2.2,.7,.5,0,-1.3],[-1.7,1.25,.95,0,-1.4],[-1,1.42,1.08,0,-1.45],[-.4,1.3,.98,0,-1.36],[.3,.95,.7,0,-1.18],[1.1,.74,.52,0,-1.06],[1.9,.62,.44,0,-1.02],[2.3,.34,.26,0,-.98]],16,bone,4,{u:3,v:3,warp:([x,y,z],t)=>{const q=abs(x);const dent=.4*g(q-.88,.34)*g(y+.35,.42)*(z<-1.4?1:0);return [x*(1-dent*.25),y,z+dent]},shade:(c,j)=>dye(c,.84+.05*j)}))
  for(const s of sides){m.tube([[s*.86,1.92,-.42,.24],[s*.98,1.98,-.34,.3],[s*.9,1.92,-.2,.2]],'1d1519',-1,10,.8);m.tube([[s*.9,1.95,-.3,.03],[s*.98,1.97,-.24,.075],[s*.96,1.95,-.18,.02]],'ffb04a',-2,7);b([[s*.55,2.4,-1.3,.3],[s*1.1,2.95,-2,.25],[s*1.5,3.05,-3,.17],[s*1.45,3.5,-3.9,.02]],old,9);b([[s*1.2,1.5,-1.5,.2],[s*1.7,1.5,-2.2,.14],[s*2,1.75,-2.9,.01]],old,7);m.tube([[s*.22,1.5,1.96,.07],[s*.26,1.52,2.08,.09],[s*.24,1.46,2.16,.03]],'1d1519',-1,7)
   for(let i=0;i<8;i++){const z=-.1+i*.3,x=s*(1-.075*i-.02*i);b([[x,.86-.02*i,z,.1],[x*.98,.45,z+.03,.075],[x*.96,.1,z,.008]],'fff3d8',6)}
   b([[s*1.15,.75,-1.5,.2],[s*1.1,.35,-.3,.19],[s*.72,.16,1.3,.15],[s*.25,.12,2.05,.12]],dye(bone,.92),9);for(let i=0;i<6;i++){const z=.0+i*.32;b([[s*(1.03-.1*i),.3,z,.07],[s*(1-.1*i),.62,z,.006]],'fff3d8',5)}}
 })
 for(const s of sides){b([[s*2.7,.3,8,.26],[s*3.6,.35,6.6,.2],[s*4.4,.25,5.6,.25]],bone,8);for(let i=0;i<4;i++)b([[s*4.4,.25,5.6,.13],[s*(4.9+.2*i),.42,6.3+.5*i,.1],[s*(5.1+.1*i),.06,7+.62*i,.03]],old,6);b([[s*1.6,.4,-5.6,.26],[s*3.4,.5,-6.4,.2],[s*3.7,.2,-4.6,.2]],bone,8)}
 // Fingers of a wing, still pointing where it meant to go.
 for(let i=0;i<4;i++)b([[1.5,.5,-8.4,.16],[2.6+.6*i,1.9+.6*(3-i),-9.4-.5*i,.11],[3.6+.7*i,.9+.9*(3-i),-11.6-.4*i,.02]],old,6)
 for(const [x,z,w] of [[1.6,-1.6,4.6],[-2.2,5.4,3.8],[-1.4,-9.4,3.4]])m.loft([[-.25,w*.6,w*.42],[.22,w*.44,w*.3],[.42,w*.14,w*.1]].map(([y,a,b])=>[y,a,b,x,z]),13,'e5c38b',1)
}
function towerRuin(m,p,{r,h,taper,rock,seed,green}){
 const rad=y=>r-taper*max(0,y),high=t=>h-2.6*max(0,sin(t+.6))-1.5*max(0,sin(t*3+1))*.6
 const n=y=>round(TAU*rad(y)/.95),rows=round(h/.5)
 m.loft([[-.5,rad(0)-.03],[h*.55,rad(h*.55)-.05]],20,dye(rock,.45),4,{cap:false})
 for(let j=0;j<rows;j++){const y=-.3+j*.5;for(let i=0,k=n(y);i<k;i++){const t=(i+(j%2)*.5)*TAU/k;if(y+.3>high(t)||chance(i,j,seed)<.02)continue
  m.at(chain(Y(t),T(0,y,rad(y)-.04)),()=>stone(m,-.45*(TAU*rad(y)/k/.95)*1.02,.45*(TAU*rad(y)/k/.95)*1.02,.012,.488,-.02,.17,rock,i*2.7+j))
  if(y>h*.42)m.at(chain(Y(t),T(0,y,rad(y)-.62),Y(PI)),()=>stone(m,-.42,.42,.012,.488,-.02,.12,dye(rock,.8),i+j))
  if(y+.8>high(t))m.at(chain(Y(t),T(0,y+.49,rad(y)-.28)),()=>sheet(m,[[-.48,0,-.3],[.48,0,-.3],[.48,0,.36],[-.48,0,.36]],[0,1,0],dye(rock,1.15),4))}}
 return {rad,high}
}
function watchruin(m,p){
 const rock=dye(p.rock,1.02),pale=dye(p.rock,1.25),{rad,high}=towerRuin(m,p,{r:3.7,h:12.6,taper:.045,rock,seed:3})
 m.at(T(0,0,rad(1)-.1),()=>{sheet(m,[[-.72,-.1,.16],[.72,-.1,.16],[.72,1.8,.16],[0,2.5,.16],[-.72,1.8,.16]],[0,0,1],'17131b',-1);arcade(m,.76,1.7,.85,.16,.3,.36,pale,4,9,.2);for(const s of sides)for(let i=0;i<4;i++)stone(m,min(s*.76,s*1.14),max(s*.76,s*1.14),.43*i-.05,.43*(i+1)-.05,.1,.26,pale,i+s);m.at(chain(T(-.72,0,.3),Y(-1.1),T(.62,0,0),Z(-.12)),()=>planked(m,1.2,1.9,p.plank,{arch:.4,seed:2}))})
 for(const [t,y] of [[1.2,4.4],[-1.4,6.2],[2.8,5.2],[.2,7.4]])m.at(chain(Y(t),T(0,y,rad(y)+.1)),()=>{sheet(m,[[-.2,-.6,.04],[.2,-.6,.04],[.2,.6,.04],[-.2,.6,.04]],[0,0,1],'17131b',-1);for(const s of sides)stone(m,min(s*.2,s*.44),max(s*.2,s*.44),-.62,.62,0,.16,pale,s);stone(m,-.48,.48,.62,.9,0,.2,pale,2)})
 // Broken floors: joists stick out of the wall, and a rook has moved in.
 for(const [y,k] of [[8.2,5],[5.2,0]])for(let i=0;i<k;i++)hewn(m,[[-2.6+i*1.2,y,-2.4],[-2.6+i*1.2,y+.05,.3+1.3*chance(i)]],.24,.26,p.post,{seed:i})
 for(let i=0;i<11;i++)m.at(chain(Y(2.4+i*.32),T(0,2.1+i*.62,rad(3)+.35)),()=>hewn(m,[[-.5,0,0],[.5,0,0]],.62,.18,pale,{tex:4,facing:[0,1,0],seed:i}))
 for(let i=0;i<9;i++)m.at(Y(i*.7+.4),()=>creeper(m,-.9,.9,high(i*.7+.4)*(i%3?.6:.95),rad(4)+.16,'8aa556',{seed:i,n:4,drop:3.6}))
 m.at(chain(Y(PI*.85),T(0,11.9,rad(11)-.3)),()=>{for(let i=0;i<14;i++)m.tube([[.7*cos(i),.1+.05*(i%3),.5*sin(i),.05],[.75*cos(i+1),.16+.06*(i%2),.55*sin(i+1),.04],[.62*cos(i+1.9),.12,.46*sin(i+1.9),.03]],bark,7,4)})
 rubble(m,4,2.3,1.1,8,rock,5,.8);rubble(m,-3.4,4,.9,6,rock,6,.7);boulder(m,4.5,-.1,2.2,1.4,1,1.2,rock,{seed:2,mossy:2});flag(m,1.7,3.6,rad(3.6)-.1,.8,2.1,p.cloth)
}
function lightruin(m,p){
 const white='e9dcc6',red='b9493a',{rad,high}=towerRuin(m,p,{r:2.95,h:12.4,taper:.1,rock:white,seed:8})
 for(const y of [2.6,6.4])for(let i=0;i<20;i++){const t=i*TAU/20;for(let j=0;j<2;j++)if(y+j*.6<high(t)-.6&&chance(i,j,y)>.18)m.at(chain(Y(t),T(0,y+j*.6,rad(y)+.09)),()=>stone(m,-.44,.44,.02,.58,0,.09,red,i+j))}
 m.at(T(0,0,rad(1)-.02),()=>{sheet(m,[[-.62,-.05,.16],[.62,-.05,.16],[.62,1.9,.16],[-.62,1.9,.16]],[0,0,1],'17131b',-1);arcade(m,.64,1.6,.6,.14,.2,.3,'cbb89a',4,9);for(const s of sides)for(let i=0;i<4;i++)stone(m,min(s*.64,s*.94),max(s*.64,s*.94),.4*i,.4*(i+1),.08,.22,'cbb89a',i);for(let i=0;i<3;i++)hewn(m,[[-.5,.5+.55*i,.3],[.5,.42+.62*i,.32]],.2,.07,oak,{seed:i})})
 // Half of the gallery and the great lens, hanging on one bolt.
 for(let i=0;i<8;i++)m.at(chain(Y(2.7+i*.3),T(0,10.4,rad(10)+.36)),()=>{hewn(m,[[-.34,0,0],[.34,0,0]],.8,.14,'6b7280',{tex:13,facing:[0,1,0]});brace(m,[0,-.9,-.36],[0,-.05,.2],.1,.1,iron,-.1,{tex:13});if(i%2===0){m.tube([[0,.05,.34,.03],[0,1.1,.34,.03]],iron,13,5)}m.tube([[-.34,1.1,.34,.03],[.34,1.1,.36,.03]],iron,13,5)})
 m.at(chain(T(0,11.2,-.6),Z(.42)),()=>{for(let i=0;i<9;i++){const y=(i-4)*.2,r=.86*Math.sqrt(1-(i/4-1)**2*.6);m.loft([[y-.09,r-.06],[y,r],[y+.09,r-.06]],12,i===4?'fff0b0':'9fe0e8',i===4?-2:-24,{smooth:false,cap:false})}for(let i=0;i<6;i++)m.at(Y(i*TAU/6),()=>m.tube([[.5,-1,0,.04],[.9,0,0,.05],[.5,1,0,.04]],gilt,12,5))});m.light(0,11.4,.4,10,1,'ffe6a0',.05)
 m.at(chain(T(2.7,0,2.9),Y(.6)),()=>crate(m,0,0,0,1,.75,.85,oak,0));rubble(m,-2.8,2.6,.9,7,white,2,.7);for(let i=0;i<7;i++)boulder(m,3.1*cos(i*.9+2),-.15,3.1*sin(i*.9+2),1.1,.7,.9,'8d8a86',{seed:i})
 for(let i=0;i<5;i++)m.at(Y(i*1.2),()=>creeper(m,-.7,.7,high(i*1.2)*.5,rad(4)+.13,'7fa066',{seed:i,n:3,drop:2.6}))
}
export const ruins={pyramid,titan,needle,nave,mausoleum,graves,henge,dolmen,aqueduct,galleon,ribs,watchruin,lightruin}
export {rubble,creeper}
