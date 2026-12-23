// Along the water. Old ships end up as houses here, and houses as lamps.
import {local,sheet,boards,cover,gable,hipped,leanTo,planked,log,logpile,wheel,sack,crate,jar,hay,tool,ladder,cone,mouth,strawTone,
 hewn,stone,masonry,shingles,verge,chance,mix,crown,dye,lamp,flag,casement,sides,oak,walnut,honey,gilt,iron,linen,cut,bark,moss,ember,tar,
 T,X,Y,Z,S,chain,TAU,PI} from './kit.mjs'
import {brace,drum,portal,chimney,panel} from '../masonry.mjs'
import {frame,brazier,fish} from './farm.mjs'
import {cask} from '../props.mjs'
const {sin,cos,abs,min,max,round,hypot,pow}=Math

// A brig that ran aground a century ago, rolled over and roofed a family.
function hull(m,p,{w,d}){
 const L=d-1.6,B=w-1,base=1.3,H=4.1,tarry='6b2f2c',seams=9
 const beam=u=>B/2*pow(max(0,1-pow(abs(u+.12)/1.13,u>0?2.3:3.2)),.62),sheer=u=>base+.42*u*u,keel=u=>base+H*(1-.16*u*u-(u>.72?(u-.72)*.9:0))
 const at=(s,t,u)=>{const q=t*PI/2,k=pow(max(0,sin(q)),.72),h=pow(max(0,cos(q)),.86);return [s*beam(u)*k,mix(sheer(u),keel(u),h),u*L/2]}
 for(const s of sides)for(let j=0;j<seams;j++)for(let i=0;i<14;i++){
  // Clinker strakes lap downward now that she lies upside down.
  const u0=i/7-1,u1=(i+1)/7-1,t0=max(0,j/seams-.02),t1=(j+1)/seams+.018,lost=chance(i,j,s)>.965&&j<7
  const P=(t,u,o)=>{const a=at(s,t,u),b=at(s,min(1,t+.05),u),n=[s*(a[1]-b[1]+.12),abs(b[0]-a[0])+.05,u>.6?.4:u<-.8?-.3:0],l=hypot(...n);return a.map((v,k)=>v+n[k]/l*o)}
  const q=[P(t0,u0,.03),P(t0,u1,.03),P(t1,u1,.12),P(t1,u0,.12)],out=[s*(.35+t1),1.2-t1,0]
  const tone=dye(j%4===3?'a2453a':tarry,(.82+.36*chance(floor2(i,j),j,s))*(lost?.32:1))
  sheet(m,q,out,[dye(tone,.78),dye(tone,.78),dye(tone,1.16),dye(tone,1.16)],6,.45)
  sheet(m,[P(t1,u0,.12),P(t1,u1,.12),P(t1,u1,0),P(t1,u0,0)],[s*.3,-1,0],dye(tone,.4),6)
 }
 const path=Array.from({length:13},(_,i)=>{const u=i/6-1;return [0,keel(u)+.12,u*L/2]})
 hewn(m,path,.34,.42,'4a2f2b',{facing:[1,0,0]})
 for(let i=1;i<6;i++)for(const s of sides){const u=i/3-1;m.tube([at(s,1,u),at(s,.72,u),at(s,.45,u)].map(([x,y,z],k)=>[x*1.025+s*.05,y-.02,z,.09-.012*k]),'4a2f2b',6,6)}
 // Stem and the red lady, still looking for the horizon.
 const z=L/2
 hewn(m,[[0,keel(1)+.05,z-.35],[0,keel(1)-.7,z+.18],[0,base+1.5,z+.34],[0,base+.2,z+.1]],.3,.4,'4a2f2b',{facing:[1,0,0]})
 m.at(chain(T(0,base+1.72,z+.62),X(.24)),()=>{
  m.loft([[-1.25,.09,.16],[-1,.24,.24],[-.45,.3,.27],[.02,.21,.19],[.3,.24,.2,0,.03],[.56,.27,.17,0,.02],[.7,.12,.1],[.8,.09,.09]],12,'b3362f',-17,{shade:(c,j)=>dye(c,[.6,.76,1,.95,1.08,1.18,.9,.9][j])})
  m.loft([[.78,.09,.1],[.88,.14,.16,0,.02],[1.02,.15,.18,0,.03],[1.14,.12,.14],[1.2,.03,.04]],12,'e0b48e',-17)
  for(const s of sides){m.tube([[s*.24,.58,0,.085],[s*.36,.25,-.03,.07],[s*.3,-.12,.12,.06],[s*.08,-.22,.25,.05]],'e0b48e',-17,7);m.tube([[s*.05,1.18,-.02,.09],[s*.17,1,-.1,.1],[s*.22,.6,-.2,.09],[s*.3,.1,-.24,.05],[s*.36,-.25,-.2,.01]],'5a2320',14,6)}
  m.loop(0,1.13,.02,.16,.025,gilt,12,12,.5)
 })
 // Dry stone follows the wales round to the bow and keeps the wet out.
 for(const s of sides){
  const n=10,foot=i=>{const u=mix(-.97,.985,i/n);return [s*max(.12,beam(u)*.95),u*L/2,sheer(u)]}
  for(let i=0;i<n;i++){
   const [x0,z0,y0]=foot(i),[x1,z1,y1]=foot(i+1),dx=(x1-x0)*s,dz=z1-z0,l=hypot(dx,dz)
   m.at(chain(T((x0+x1)/2,0,(z0+z1)/2),Y(s*(PI/2+Math.atan2(dx,dz)))),()=>{
    m.timber(0,.3,-.2,l+.16,1.9,.3,dye(p.rock,.5),4,0)
    masonry(m,-l/2-.05,l/2+.05,-.5,max(y0,y1)+.12,-.06,.2,p.rock,{high:.34,wide:.62,seed:s+i*2})
   })
  }
  m.at(chain(T(s*(B/2-.42),0,-.4),Y(s*PI/2)),()=>{for(const x of [-L*.24,L*.04])m.at(T(x,base+1.12,.02),()=>{hewn(m,[[-.52,-.4,.1],[.52,-.4,.1]],.18,.5,'4a2f2b',{facing:[0,1,0]});casement(m,0,-.28,.16,.3,.4,p.style,p.light)})})
 }
 // The transom: stern windows lit, a door cut below the name board.
 m.at(chain(T(0,0,-L/2-.02),Y(PI)),()=>{
  const top=x=>base+.42+(keel(-1)-base-.5)*pow(max(0,1-pow(abs(x)/(B*.44),2.4)),.7)
  boards(m,-B*.43,B*.43,-.2,top,0,'8a4335',{wide:.34,seed:5,proud:.09})
  for(const [y,k] of [[base+1.02,.42],[base+2.42,.36]])hewn(m,[[-B*k,y,.16],[0,y+.08,.2],[B*k,y,.16]],.2,.16,gilt,{tex:12,facing:[0,0,1]})
  for(const x of [-1.32,-.46,.46,1.32])casement(m,x,base+1.3,.13,.3,.52,p.style,p.light)
  m.at(T(0,-.02,.12),()=>planked(m,1.06,1.82,'5b2c27',{arch:.24,seed:3}));for(const s of sides)hewn(m,[[s*.66,-.2,.14],[s*.62,2.05,.14]],.2,.2,'4a2f2b')
  for(const s of sides)lamp(m,s*1.02,1.86,.38,.95)
  for(let i=0;i<3;i++)hewn(m,[[-.8+.1*i,-.05+.13*i,1.1-.32*i],[.8-.1*i,-.05+.13*i,1.1-.32*i]],.36,.13,oak,{facing:[0,1,0],seed:i})
  m.relief([[-.95,base+.62,.2],[.95,base+.62,.2],[.88,base+.95,.2],[-.88,base+.95,.2]],.08,'e6cf9d',6)
 })
 m.at(T(-.72,keel(-.3)-1.15,-L*.15),()=>m.tube([[0,0,0,.2],[-.1,1.1,0,.18],[-.12,1.75,.02,.17],[.25,2.05,.02,.17],[.55,2.02,.02,.21]],iron,13,9))
 for(let i=0;i<16;i++){const u=chance(i,1)*1.6-.9,t=.1+.35*chance(i,2),s=i%2?1:-1,[x,y,zz]=at(s,t,u),k=.3+.35*chance(i,3);m.loft([[-.06,k,k*.7],[.03,k*.8,k*.55],[.08,k*.3,k*.2]].map(([a,b,c])=>[y+.1+a,b,c,x,zz]),8,dye(moss,.8+.3*chance(i,4)),3)}
 ladder(m,[B/2+.55,0,1.1],[B/2-.35,base+2.3,1.1],.44)
 anchor(m,-B/2-.1,-L/2+.6)
}
const floor2=(i,j)=>Math.floor((i+j*1.7)/3)
function anchor(m,x,z){
 m.at(chain(T(x,.72,z),Y(1.9),X(-.35)),()=>{
  m.tube([[0,.62,0,.055],[0,-.62,0,.075]],iron,13,7);m.tube([[-.4,.46,0,.045],[.4,.46,0,.045]],oak,6,6);m.loop(0,.72,0,.1,.024,iron,13,10)
  m.tube([[-.52,-.2,0,.012],[-.44,-.42,0,.05],[-.2,-.6,0,.066],[0,-.66,0,.075],[.2,-.6,0,.066],[.44,-.42,0,.05],[.52,-.2,0,.012]],iron,13,7)
  for(const s of sides)sheet(m,[[s*.54,-.14,.03],[s*.3,-.36,.03],[s*.56,-.46,.03]],[0,0,1],iron,13)
 })
}
// The Wall of Kept Lamps. One flame for every ship that did not come home.
function lampwall(m,p,{w}){
 const W=w-1,h=5.1
 masonry(m,-W/2-.3,W/2+.3,-.4,.52,.62,.2,p.rock,{seed:3});m.at(Y(PI),()=>masonry(m,-W/2-.3,W/2+.3,-.4,.52,.62,.2,p.rock,{seed:5}))
 for(const s of sides)m.at(Y(s*PI/2),()=>masonry(m,-.62,.62,-.4,.52,W/2+.3,.2,p.rock,{seed:s+8}))
 stone(m,-W/2-.42,W/2+.42,.5,.66,-.7,.02,dye(p.rock,1.1),2);m.timber(0,.6,0,W+.9,.16,1.62,dye(p.rock,1.12),4,.1)
 const bays=5,b=W/bays
 for(let i=0;i<=bays;i++){
  const x=(i-bays/2)*b
  hewn(m,[[x,.6,0],[x,h,0]],.3,.34,p.post,{seed:i})
  for(const s of sides)hewn(m,[[x,.7,s*.62],[x,2.1,s*.13]],.17,.17,p.post)
 }
 for(const y of [1.86,3.12,4.38])for(const s of [1]){
  hewn(m,[[-W/2-.16,y,0],[W/2+.16,y,0]],.2,.5,dye(oak,.86),{facing:[0,0,1]})
  for(let i=0;i<bays;i++)for(const k of sides)brace(m,[(i-bays/2+(k>0?0:1))*b+.1*k,y-.5,0],[(i-bays/2+(k>0?.36:.64))*b,y-.08,0],.1,.14,p.post,k*.12)
 }
 let n=0
 for(const [j,y] of [1.86,3.12,4.38].entries())for(let i=0;i<bays;i++)for(const k of [-.27,.27]){
  const x=(i+.5-bays/2)*b+k*b,out=chance(i,j,k)>.87
  n++
  m.tube([[x,y-.08,0,.012],[x,y-.27,0,.012]],iron,13,4)
  const c=chance(i,j,k+1),kind=n%3
  if(kind===0)lamp(m,x,y-.6,0,.68,n%6===0)
  else m.at(chain(T(x,y-.62,0),Y(c*3)),()=>{
   // Salvaged ship's lanterns, no two from the same yard.
   if(kind===1){m.loft([[-.24,.1],[-.2,.17],[-.17,.15],[.13,.15],[.17,.18],[.28,.09],[.33,.03]],10,dye(gilt,.9),12);m.loft([[-.165,.158],[.125,.158]],10,out?'4d4a55':'ffb84e',out?-17:-2,{cap:false});for(let q=0;q<5;q++)m.at(Y(q*TAU/5),()=>m.tube([[0,-.18,.162,.011],[0,.14,.162,.011]],gilt,12,4))}
   else{m.loft([[-.25,.05],[-.2,.12],[-.02,.17],[.13,.11],[.17,.05]],10,out?'4c6470':['7fe0d0','ffc861','ff8a5a'][n%4%3],out?-17:-2);for(const v of [-.21,.15])m.loft([[v-.02,.11],[v+.03,.11]],10,iron,13);for(let q=0;q<6;q++)m.at(Y(q*TAU/6),()=>m.tube([[0,-.21,.11,.01],[0,-.02,.18,.01],[0,.15,.1,.01]],iron,13,4))}
  })
  m.relief([[x-.13,y-.04,.26],[x+.13,y-.04,.26],[x+.12,y+.07,.26],[x-.12,y+.07,.26]],.02,'e9d6a6',12)
 }
 m.at(chain(T(0,h-.05,0),Y(PI/2)),()=>gable(m,{w:1.7,d:W+.3,y:0,rise:.92,over:.36,end:.42,p,seed:4,scale:.72,curl:1}))
 for(const s of sides)m.at(chain(T(s*(W/2+.72),h+.02,0),Y(0)),()=>{hewn(m,[[-s*.3,.02,0],[s*.1,.05,0],[s*.42,.5,0]],.18,.2,oak,{taper:.4});lamp(m,s*.32,-.24,0,.8,false)})
 ladder(m,[W/2-.8,.66,.78],[W/2-.8,3.5,.22],.46)
 m.at(T(-W/2+.5,.68,.46),()=>{for(let i=0;i<4;i++)m.tube([[.16*i,0,.05*sin(i*5),.045],[.16*i,.12+.05*i%.13,.05*sin(i*5),.04]],'eee0c0',-17,6)})
 for(const x of [-1.6,1.05]){m.card(x,.86,.6,.5,.42,x,.5,0,19,'ffffff',.2);m.card(x+.34,.82,.62,.42,.36,x+1,.6,0,19,'f6c6d2',.2)}
}
// Open to the slip. A half-finished clinker boat sits on the stocks.
function boathouse(m,p,{w,d}){
 const W=w-1,D=d-1.1,h=2.75
 const roof=gable(m,{w:W,d:D,y:h,rise:2.3,p,seed:3,over:.62,end:.6,curl:p.style==='harbour'?1:0})
 for(const s of sides)m.at(chain(T(s*W/2,0,0),Y(s*PI/2)),()=>{
  masonry(m,-D/2,D/2,-.4,.7,0,.17,p.rock,{seed:s+2});boards(m,-D/2,D/2,.7,h,0,p.plank,{seed:s+4})
  m.at(Y(PI),()=>boards(m,-D/2,D/2,0,h,.03,dye(p.plank,.72),{seed:s+9,back:false}))
  for(const x of [-D/2,0,D/2])hewn(m,[[x,0,.08],[x,h,.08]],.2,.18,p.post)
  casement(m,D*.25,1.35,.08,.32,.38,p.style,p.light)
 })
 m.at(chain(T(0,0,-D/2),Y(PI)),()=>{boards(m,-W/2,W/2,0,x=>roof.peak(x)-.05,0,p.plank,{seed:8});m.at(Y(PI),()=>boards(m,-W/2,W/2,0,x=>roof.peak(x)-.2,.03,dye(p.plank,.72),{seed:2,back:false}))})
 m.at(T(0,0,D/2),()=>{
  boards(m,-W/2,W/2,h+.15,x=>roof.peak(x)-.05,0,p.cloth,{seed:3,wide:.3})
  for(const s of sides){hewn(m,[[s*W/2,-.1,0],[s*W/2,h,0]],.28,.28,p.post);brace(m,[s*(W/2-.05),h-1,0],[s*(W/2-1),h-.05,0],.18,.18,p.post,s*.1)}
  hewn(m,[[-W/2-.2,h,0],[W/2+.2,h,0]],.28,.28,p.post)
  m.at(T(0,h+.92,.12),()=>{for(const s of sides)m.at(Z(s*.85),()=>oar(m,2.1,s>0?'d8bb7c':'c2543a'));m.loop(0,.02,.07,.3,.06,'e9dcc0',15,14);for(let i=0;i<4;i++)m.at(chain(Z(i*PI/2+.4),T(0,.3,.07)),()=>m.timber(0,0,0,.13,.15,.15,'c2412f',15))})
 })
 m.at(T(-.1,0,.15),()=>{
  skiff(m,1.5,4.3,.52,true)
  for(const z of [-1.4,0,1.3]){hewn(m,[[-.72,.12,z],[.72,.12,z]],.2,.2,oak);for(const s of sides)hewn(m,[[s*.62,.1,z],[s*.78,.86,z]],.12,.12,oak)}
 })
 for(let i=0;i<5;i++)hewn(m,[[-W/2+.36,.5+.16*i,-D/2+.35],[-W/2+.36,.5+.16*i,D/2-.6]],.24,.07,dye(cut,.8+.07*i),{facing:[0,1,0],seed:i})
 m.at(T(W/2-.42,0,D/2+.55),()=>net(m));cask(m,-W/2+.1,0,D/2+.52);m.at(T(-W/2+.72,0,D/2+.66),()=>pot(m))
 lamp(m,0,h-.55,D/2+.2,.95)
}
export function oar(m,l,c='c9a05f'){
 m.tube([[0,-l/2,0,.03],[0,l*.18,0,.034],[0,l*.22,0,.03]],'b98a55',6,6)
 m.relief([[-.04,l*.2,.012],[.04,l*.2,.012],[.09,l*.32,.012],[.085,l*.5,.012],[-.085,l*.5,.012],[-.09,l*.32,.012]],.028,c,6)
}
// `raw` leaves the ribs showing where the upper planks are still to come.
export function skiff(m,w,l,y,raw=false,paint='3d7a8c'){
 const half=u=>w/2*pow(max(0,1-pow(abs(u),2.3)),.7)+.03,rim=u=>y+.62+.26*u*u,bot=u=>y+.2*u**4,rows=5
 const at=(s,t,u)=>{const q=t*PI/2;return [s*half(u)*pow(max(0,sin(q)),.65),mix(bot(u),rim(u),1-pow(max(0,cos(q)),.8)),u*l/2]}
 const n=10
 for(const s of sides)for(let j=0;j<(raw?rows-2:rows);j++)for(let i=0;i<n;i++){
  const u0=i/n*2-1,u1=(i+1)/n*2-1,t0=j/rows,t1=(j+1)/rows+.02
  if(raw&&j===rows-3&&chance(i,s)>.62&&i>5)continue
  const q=[at(s,t0,u0),at(s,t0,u1),at(s,t1,u1),at(s,t1,u0)],c=raw?dye(cut,.82+.2*chance(j,s,i>>1)):dye(j===rows-1?'e4d3ab':j===2?'c04a35':paint,.85+.25*chance(j,s,i>>1))
  const o=(v,k)=>[v[0]+s*k,v[1]-k*.3,v[2]]
  sheet(m,[o(q[0],.03),o(q[1],.03),o(q[2],.012),o(q[3],.012)],[s,-.35,0],[dye(c,1.1),dye(c,1.1),dye(c,.78),dye(c,.78)],6,.5)
  sheet(m,q.map(v=>o(v,-.03)),[-s,.4,0],dye(c,.62),6,.5)
 }
 for(let i=1;i<9;i++){const u=i/4.5-1;for(const s of sides)m.tube([0,.3,.6,.85,1].map(t=>{const [a,b,c]=at(s,t,u);return [a-s*.05,b+.04,c,.034]}),oak,6,5)}
 if(!raw){for(const s of sides)m.tube(Array.from({length:11},(_,i)=>{const [a,b,c]=at(s,1,i/5-1);return [a,b+.02,c,.045]}),oak,6,6);for(const z of [-.45,.1,.6])hewn(m,[[-half(z)+.06,y+.45,z*l/2],[half(z)-.06,y+.45,z*l/2]],.24,.06,oak,{facing:[0,1,0]})}
 for(const s of sides)hewn(m,[[0,y-.04,s*l*.44],[0,y+.35,s*l*.51],[0,y+.98,s*l*.53]],.11,.13,oak,{facing:[1,0,0]})
 hewn(m,[[0,y-.06,-l*.46],[0,y-.06,l*.46]],.12,.14,oak,{facing:[1,0,0]})
}
function net(m){
 for(const s of sides)hewn(m,[[s*.2,0,-.1],[s*.24,1.9,-.1]],.08,.08,oak)
 for(let i=0;i<7;i++)m.tube([[-.24,1.8-.06*i,-.04+.02*i,.012],[-.05,1.25-.08*i,.03+.03*i,.014],[.12,1.3-.09*i,.05+.02*i,.014],[.26,1.75-.07*i,0,.012]],i%2?'8f9c84':'73826f',15,4)
 for(let i=0;i<6;i++)m.at(T(-.2+.08*i,1.35-.12*(i%3),.13),()=>m.loft([[-.05,.02],[-.02,.05],[.03,.05],[.06,.02]],7,i%2?'d8773a':'e4c273',6))
}
function pot(m){
 for(let i=0;i<5;i++)m.at(T(0,.24,(i-2)*.14),()=>m.loop(0,0,0,.24,.018,oak,6,12))
 for(let i=0;i<9;i++)m.tube([[.24*cos(i*TAU/9),.24+.24*sin(i*TAU/9),-.3,.012],[.24*cos(i*TAU/9),.24+.24*sin(i*TAU/9),.3,.012]],dye(oak,1.1),6,4)
}
// Cloth sails on a spinning rose. The wheel itself is `fan`, hung by the client.
function windpump(m,p,{w}){
 const h=8.2,r=w/2-.55
 for(const s of sides)for(const k of sides){
  stone(m,s*r-.28,s*r+.28,-.3,.26,k*r+.1,.16,p.rock,s+k)
  hewn(m,[[s*r,.1,k*r],[s*.42,h,k*.42]],.24,.24,p.post,{taper:.72,seed:s+k})
 }
 for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{
  const x=y=>mix(r,.42,(y-.1)/(h-.1))
  for(const y of [1.6,3.3,4.9,6.4])hewn(m,[[-x(y)-.08,y,x(y)],[x(y)+.08,y,x(y)]],.15,.13,p.post)
  for(const [a,b] of [[1.6,3.3],[3.3,4.9],[4.9,6.4]])for(const s of sides)hewn(m,[[-s*x(a),a,x(a)],[s*x(b),b,x(b)]],.09,.07,dye(oak,.92))
 })
 for(let i=0;i<5;i++)hewn(m,[[-.95,6.52,(i-2)*.38],[.95,6.52,(i-2)*.38]],.35,.09,oak,{facing:[0,1,0]})
 m.at(T(0,h,0),()=>{
  m.loft([[-.3,.5],[-.1,.62],[.12,.55]],10,iron,13)
  m.at(chain(T(0,.08,0)),()=>{const roof=gable(m,{w:1.1,d:1.7,y:.55,rise:.6,over:.22,end:.26,p,seed:3,scale:.45,kind:'board'});for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>boards(m,-(i%2?.85:.55),i%2?.85:.55,0,i%2?.6:x=>roof.peak(x),i%2?.55:.85,dye(p.cloth,1.05),{wide:.22,proud:.04,seed:i}))})
  m.tube([[0,.32,.7,.11],[0,.32,1.34,.1]],iron,13,8)
  hewn(m,[[0,.4,-.8],[0,.46,-2.5]],.12,.12,oak)
  sheet(m,[[.02,.08,-1.85],[.02,.05,-3.1],[.02,1.05,-3.3],[.02,.85,-1.9]],[1,0,0],p.cloth,15,.5);sheet(m,[[-.02,.08,-1.85],[-.02,.05,-3.1],[-.02,1.05,-3.3],[-.02,.85,-1.9]],[-1,0,0],p.cloth,15,.5)
 })
 // Rod, pump and the trough it has kept full for three generations.
 m.tube([[0,h,0,.04],[0,1.35,0,.04]],iron,13,6)
 m.loft([[-.2,.4],[.3,.36],[.36,.24],[1.2,.2],[1.26,.28],[1.36,.27]],12,'7a6a58',4);m.tube([[0,.95,.16,.075],[0,.98,.62,.07],[0,.84,.78,.062]],iron,13,7)
 m.at(T(0,0,1.32),()=>trough(m,1.7,.8,p.rock));m.tube([[0,.84,.78,.05],[0,.6,.86,.045],[0,.42,.92,.05]],'9fdcea',-1,6)
 ladder(m,[r-.5,.1,r+.32],[.55,6.5,.72],.42)
}
export function trough(m,w,d,c){
 for(const s of sides){m.timber(0,.27,s*(d/2-.08),w,.6,.16,c,4);m.timber(s*(w/2-.08),.27,0,.16,.6,d,c,4)}
 m.timber(0,.05,0,w-.1,.2,d-.1,dye(c,.6),4)
 sheet(m,[[-w/2+.12,.44,d/2-.12],[w/2-.12,.44,d/2-.12],[w/2-.12,.44,-d/2+.12],[-w/2+.12,.44,-d/2+.12]],[0,1,0],'4c9db4',11,.5)
}
export function fan(p){
 return m=>{
  const n=8
  m.at(X(PI/2),()=>m.loft([[-.12,.1],[-.08,.3],[.1,.3],[.22,.12],[.3,.04]],12,iron,13))
  for(let i=0;i<n;i++)m.at(Z(i*TAU/n),()=>{
   hewn(m,[[0,.1,0],[0,2.55,0]],.075,.075,oak,{taper:.7})
   const c=i%2?p.cloth:'f0e3c6'
   for(const f of sides)sheet(m,[[.03,.62,.02*f],[.34,.7,.02*f+.14],[.78,2.28,.02*f+.05],[.03,2.45,.02*f]],[0,0,f],c,15,.5)
   m.tube([[.78,2.28,.05,.014],[0,2.55,0,.012]],linen,15,4)
  })
  for(const r of [1.15,2.5])m.loop(0,0,-.03,r,.025,iron,13,24)
  for(let i=0;i<n;i++)m.at(Z(i*TAU/n+PI/n),()=>m.tube([[-.95,2.31,-.03,.012],[.95,2.31,-.03,.012]],linen,15,4))
 }
}
// Shells for shingles, a counter for the catch and gulls on the chimney.
function oysterhouse(m,p,{w,d}){
 const W=w-1.2,D=d-1.9,f=1,h=2.35,shell='e6dfe0'
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)log(m,[i*(W/2-.1),-.3,j*(D/2-.1)-.3],[i*(W/2-.12),f,j*(D/2-.12)-.3],.15,{seed:i*3+j})
 for(let i=0;i<7;i++)hewn(m,[[(i-3)*(W+.7)/7,f,-D/2-.5],[(i-3)*(W+.7)/7,f,D/2+.75]],(W+.7)/7-.03,.13,dye(oak,.82+.2*chance(i)),{facing:[0,1,0],seed:i})
 m.at(T(0,f+.06,-.3),()=>{
  const roof=gable(m,{w:W,d:D,y:h,rise:2.05,p:{...p,tile:shell,straw:false,icy:false},kind:'tile',seed:5,scale:.62,over:.5,end:.4})
  for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{
   const a=(i%2?D:W)/2,b=(i%2?W:D)/2
   // Fish-scale cladding, sea-washed and pink at the lip.
   if(i)shingles(m,(t,u)=>[a*u,h*(1-t),b+.02+.07*t],dye('8fb9bd',1.02),{tex:6,wide:.36,high:.34,lift:.045,seed:i,cut:.5,tip:.32})
   if(i%2===0)sheet(m,[[-a,h,b+.02],[a,h,b+.02],...Array.from({length:7},(_,k)=>{const x=a*(1-k/3);return [x,roof.peak(x)-.02,b+.02]})],[0,0,1],dye(p.plaster,.86),5)
   for(const s of sides)hewn(m,[[s*a,0,b+.05],[s*a,h+.05,b+.05]],.18,.18,p.post)
   hewn(m,[[-a,h,b+.08],[a,h,b+.08]],.16,.14,p.post)
  })
  m.at(T(0,0,D/2),()=>{
   boards(m,-W/2,W/2,0,.98,0,'8fb9bd',{seed:4,wide:.3});sheet(m,[[-W/2,.98,-.9],[W/2,.98,-.9],[W/2,h,-.9],[-W/2,h,-.9]],[0,0,1],'4a3a36',6)
   hewn(m,[[-W/2,1.02,.2],[W/2,1.02,.2]],.62,.11,cut,{facing:[0,1,0]})
   for(let i=0;i<9;i++)m.at(chain(T((i-4)*.36,1.09,.2+.1*sin(i*3)),Y(i)),()=>oyster(m))
   for(let i=0;i<8;i++){const x=(i-3.5)*W/8,c=i%2?'f2ead4':p.cloth;for(let k=0;k<3;k++){const y=t=>h-.02-.62*t-.12*t*t,z=t=>.06+1.05*t;sheet(m,[[x-W/16,y((k+1)/3),z((k+1)/3)],[x+W/16,y((k+1)/3),z((k+1)/3)],[x+W/16,y(k/3),z(k/3)],[x-W/16,y(k/3),z(k/3)]],[0,1,.6],c,15,.5)}sheet(m,[[x-W/16,h-.76,1.12],[x+W/16,h-.76,1.12],[x,h-1,1.13]],[0,.1,1],c,15)}
   for(const s of sides)m.tube([[s*(W/2-.05),h-.74,1.1,.03],[s*(W/2-.05),1,.3,.03]],oak,6,5)
   lamp(m,0,h-.4,-.4,.9)
  })
  m.at(T(-W*.24,h+.5,-D*.2),()=>m.tube([[0,0,0,.15],[0,2,0,.14],[0,2.05,0,.2],[0,2.25,0,.2]],iron,13,9))
 })
 for(const [x,z,k] of [[W/2+.4,-.9,1],[W/2+.55,.2,.72],[-W/2-.45,-.6,.85]])m.at(T(x,0,z),()=>{m.loft([[0,.55*k],[.2*k,.42*k],[.42*k,.18*k],[.5*k,.04]],11,'b9b3b5',10);for(let i=0;i<11;i++){const a=i*2.4,r=.5*k*(1-i/14);m.at(chain(T(r*cos(a),.42*k*i/11+.05,r*sin(a)),Y(a),Z(.5)),()=>oyster(m))}})
 for(let i=0;i<4;i++)hewn(m,[[-.6,.12+.23*i,D/2+1.35-.28*i],[.6,.12+.23*i,D/2+1.35-.28*i]],.3,.09,oak,{facing:[0,1,0],seed:i})
 cask(m,W/2-.2,0,D/2+.95,.95);m.at(T(-W/2+.1,0,D/2+1),()=>pot(m))
}
function oyster(m){
 for(const [c,q,y] of [['8f8a94',0,.0],['efe6e2',.62,.03]])m.at(chain(T(0,y,0),X(-q)),()=>m.relief([[-.05,-.02,.02],[.05,-.02,.02],[.11,.08,.02],[.08,.19,.02],[-.05,.21,.02],[-.11,.1,.02]].map(([a,b,z])=>[a,b*.9,z]),.02,c,-17))
 m.loft([[.02,.03],[.045,.036],[.065,.012]].map(([y,r])=>[y,r,r,0,.03]),7,'fbf4ff',13)
}
// Two storeys on stilts. The ground floor belongs to the river every spring.
function pilehouse(m,p,{w,d}){
 const W=w-1.6,D=d-2.4,f=1.95,h=2.3,z=-.55
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)hewn(m,[[i*W/2,-.3,z+j*D/2],[i*(W/2-.06),f,z+j*(D/2-.04)]],.25,.25,dye(p.post,.92),{seed:i*3+j})
 for(const s of sides){hewn(m,[[s*W/2,.4,z-D/2],[s*W/2,f-.1,z+D/2]],.12,.12,p.post);hewn(m,[[-s*W/2,.4,z-D/2],[s*W/2,f-.1,z-D/2]],.12,.12,p.post)}
 const n=11
 for(let i=0;i<n;i++)hewn(m,[[(i-(n-1)/2)*(W+1.3)/n,f,z-D/2-.35],[(i-(n-1)/2)*(W+1.3)/n,f,z+D/2+1.55]],(W+1.3)/n-.03,.13,dye(oak,.8+.22*chance(i)),{facing:[0,1,0],seed:i})
 for(const s of sides)hewn(m,[[s*(W/2+.4),-.3,z+D/2+1.35],[s*(W/2+.4),f+1,z+D/2+1.35]],.18,.18,p.post)
 m.at(T(0,f+.06,z),()=>{
  const roof=gable(m,{w:W,d:D,y:h,rise:2.25,p,seed:7,over:.62,end:.62,curl:1})
  for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{
   const a=(i%2?D:W)/2,b=(i%2?W:D)/2
   panel(m,-a,a,0,h,b,p.plaster,5,{ground:-.2,sky:h})
   if(i%2===0)sheet(m,[[-a,h,b],[a,h,b],...Array.from({length:7},(_,k)=>{const x=a*(1-k/3);return [x,roof.peak(x)-.02,b]})],[0,0,1],dye(p.plaster,.82),5)
   boards(m,-a,a,0,.72,b,p.plank,{seed:i+2,wide:.28,proud:.09})
   for(const s of sides)hewn(m,[[s*a,0,b+.03],[s*a,h,b+.03]],.24,.22,p.post)
   for(const y of [.76,h-.05])hewn(m,[[-a,y,b+.06],[a,y,b+.06]],.18,.18,p.post)
   if(i%2)casement(m,-.1,1.05,b+.05,.38,.5,p.style,p.light);else if(i===2)casement(m,.5,1.05,b+.05,.34,.44,p.style,p.light)
   if(!(i%2))m.at(T(0,h+.62,b+.04),()=>{m.loop(0,.18,.08,.36,.07,p.post,6,14);sheet(m,Array.from({length:12},(_,k)=>[.33*cos(k*TAU/12),.18+.33*sin(k*TAU/12),.06]),[0,0,1],p.light,-24,1);hewn(m,[[0,-.18,.1],[0,.54,.1]],.05,.05,p.post)})
  })
  m.at(T(-.72,.05,D/2+.06),()=>planked(m,.94,1.78,dye(p.cloth,1.08),{seed:4}));casement(m,.68,1.0,D/2+.05,.4,.52,p.style,p.light)
  m.at(T(W*.16,h+.4,-D*.22),()=>chimney(m,.7,.66,2.1,p.rock,{pots:1,ground:0,seed:3}))
 })
 // Rail, ladder, and the family's washing next to the family's nets.
 const y=f+.95,k=z+D/2+1.42
 for(const s of sides){hewn(m,[[s*(W/2+.42),y,z+D/2+.2],[s*(W/2+.42),y,k]],.1,.1,oak);hewn(m,[[s*(W/2+.42),y,k],[s*.62,y,k]],.1,.1,oak);for(let i=0;i<4;i++)hewn(m,[[s*(.62+i*(W/2-.2)/3),f+.1,k],[s*(.62+i*(W/2-.2)/3),y,k]],.07,.07,oak)}
 ladder(m,[0,0,k+.95],[0,f+.12,k+.08],.9)
 m.at(T(W/2+.42,f+.95,z+.4),()=>{for(let i=0;i<6;i++)m.tube([[0,0,(i-2.5)*.16,.014],[.12,-.6-.12*sin(i*2),(i-2.5)*.17,.014],[.05,-1.1-.1*cos(i),(i-2.5)*.15,.01]],i%2?'8f9c84':'73826f',15,4);for(let i=0;i<5;i++)m.tube([[.06,-.18-.2*i,-.42,.012],[.13,-.22-.2*i,0,.013],[.06,-.18-.2*i,.42,.012]],'7f8d79',15,4)})
 for(let i=0;i<4;i++)m.at(T(-W/2-.42,f+.88,z-.4+.36*i),()=>fish(m,.42,'a9b7c4'))
 hewn(m,[[-W/2-.42,f+.95,z-.7],[-W/2-.42,f+.95,z+1]],.07,.07,oak)
 m.at(chain(T(-.55,0,z+.1),Y(.12)),()=>skiff(m,1.05,2.9,.12));cask(m,W/2-.25,0,z+D/2-.3);m.at(T(W/2-.8,0,z+D/2-.2),()=>pot(m));m.at(chain(T(W/2+.1,1.2,z+D/2+.05),Z(1.2)),()=>oar(m,2))
}
// Where the letter birds take off: a mast, a boom and far too many nests.
function flightdeck(m,p,{w}){
 const r=w/2-.6,decks=[2.7,5.4]
 for(const s of sides)for(const k of sides)hewn(m,[[s*r,-.3,k*r],[s*(r-.42),7.1,k*(r-.42)]],.24,.24,p.post,{seed:s*2+k})
 for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{const x=y=>r-.42*y/7.1;for(const [a,b] of [[.3,2.6],[2.8,5.3]])hewn(m,[[-x(a),a,x(a)],[x(b),b,x(b)]],.11,.1,dye(oak,.9));for(const y of [6.3,7])hewn(m,[[-x(y)-.1,y,x(y)],[x(y)+.1,y,x(y)]],.13,.12,p.post)})
 for(const [j,y] of decks.entries()){
  const e=r+.5-.2*j,n=8
  for(let i=0;i<n;i++)hewn(m,[[(i-(n-1)/2)*2*e/n,y,-e],[(i-(n-1)/2)*2*e/n,y,e]],2*e/n-.03,.12,dye(oak,.8+.25*chance(i,j)),{facing:[0,1,0],seed:i+j})
  for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{if(i===0)return;hewn(m,[[-e,y+.85,e-.08],[e,y+.85,e-.08]],.09,.09,p.post);for(let q=0;q<5;q++)hewn(m,[[(q/4*2-1)*e,y,e-.08],[(q/4*2-1)*e,y+.88,e-.08]],.08,.08,p.post)})
 }
 // Launch boom, chalked with the departure times.
 for(const s of sides)hewn(m,[[s*.42,5.5,r-.4],[s*.3,5.72,r+2.1]],.13,.16,oak)
 for(let i=0;i<9;i++)hewn(m,[[-.42+.012*i,5.6+.022*i,r+.1+.24*i],[.42-.012*i,5.6+.022*i,r+.1+.24*i]],.2,.06,i%2?cut:'d9654a',{facing:[0,1,0]})
 for(const s of sides)m.tube([[s*(r-.45),7,r-.45,.018],[s*.32,5.8,r+2,.018]],linen,15,4)
 m.at(T(0,7.05,0),()=>{hipped(m,{w:1.9,d:1.9,y:0,rise:1.6,over:.55,p,seed:4,scale:.62,finial:false});m.tube([[0,1.5,0,.06],[0,3.2,0,.03]],oak,6,6);m.wind=.7;for(let i=0;i<4;i++)m.at(T(0,2.9-.02*i,0),()=>sheet(m,[[i*.42,-.17+.03*i,.05*sin(i*2)],[(i+1)*.42,-.14+.03*i,.05*sin(i*2+2)],[(i+1)*.42,.14-.03*i,.05*sin(i*2+2)],[i*.42,.17-.03*i,.05*sin(i*2)]],[0,0,1],i%2?'f2ead4':'d2502f',15));m.wind=0})
 for(const [x,y,z,k] of [[r-.35,5.5,-r+.3,1],[-r+.4,5.5,-r+.45,.85],[-r+.35,2.8,.4,1.05],[r-.4,2.8,-.7,.9],[.1,8.95,.1,.62]])nest(m,x,y,z,k)
 ladder(m,[-r+.3,0,r+.55],[-r+.62,2.8,r-.25],.5);ladder(m,[r-.55,2.8,.5],[r-.75,5.5,-.3],.46)
 // Outgoing post on the hoist.
 hewn(m,[[-r+.3,5.2,r-.2],[-r-.75,5.42,r+.2]],.12,.12,oak);m.tube([[-r-.7,5.4,r+.18,.015],[-r-.7,1.15,r+.18,.015]],'c9a56a',15,4)
 m.at(T(-r-.7,.55,r+.18),()=>{m.loft([[0,.24],[.36,.32],[.42,.33],[.4,.27],[.1,.2]],10,'b98a4d',6);for(let i=0;i<5;i++)m.at(chain(T(.1*sin(i*2),.42+.02*i,.1*cos(i*2)),Y(i),X(.9)),()=>m.timber(0,0,0,.26,.18,.02,i%2?'f6ecd2':'e9d6ae',15));m.tube([[-.3,.4,0,.014],[0,.72,0,.014],[.3,.4,0,.014]],'c9a56a',15,4)})
}
export function nest(m,x,y,z,k=1,eggs='cfe6e2'){
 m.at(chain(T(x,y,z),S(k)),()=>{
  for(let i=0;i<30;i++){const a=i*2.4,r=.42+.1*chance(i),h=.05+.24*chance(i,2),l=.35+.3*chance(i,3);m.tube([[r*cos(a)-l*sin(a)*.5,h,r*sin(a)+l*cos(a)*.5,.022],[r*1.06*cos(a),h+.04,r*1.06*sin(a),.026],[r*cos(a)+l*sin(a)*.5,h-.02,r*sin(a)-l*cos(a)*.5,.012]],dye(i%3?'8a6440':'b58c56',.8+.4*chance(i,4)),7,4)}
  m.loft([[.02,.4],[.1,.44],[.12,.3],[.08,.1]],12,'c9a56a',-14)
  for(let i=0;i<3;i++)m.loft([[.08,.03],[.13,.085],[.21,.09],[.29,.05],[.32,.012]].map(([h,r])=>[h,r,r,.13*cos(i*2.1),.13*sin(i*2.1)]),8,eggs,-17)
 })
}
// A wrought-iron cage tall enough for a small tree and its opinions.
function aviary(m,p,{w}){
 const r=w/2-.5,h=3.4,c='4a6b6d'
 masonryRing(m,r,p);const top=t=>[h+1.9*sin(t),r*cos(t)]
 for(let i=0;i<16;i++)m.at(Y(i*TAU/16),()=>{m.tube([[0,.55,r,.03],[0,h,r,.03],...[.3,.6,.9,1.2,1.5].map(t=>[0,top(t)[0],top(t)[1],.028])],c,13,5);if(i%2===0)m.tube([[-.19,h-.34,r+.02,.016],[0,h-.1,r+.02,.018],[.19,h-.34,r+.02,.016]],gilt,12,4)})
 for(const [y,q] of [[.62,r],[1.95,r],[h,r],[top(.75)[0],top(.75)[1]]])m.at(chain(T(0,y,0),X(PI/2)),()=>m.loop(0,0,0,q,.04,y===h?gilt:c,y===h?12:13,28))
 m.loft([[h+1.82,.5],[h+1.95,.42],[h+2.05,.14],[h+2.3,.22],[h+2.5,.1],[h+3.1,.012]],10,gilt,12)
 m.at(T(0,.4,r+.02),()=>{for(const s of sides)m.tube([[s*.48,0,0,.045],[s*.48,1.7,0,.045],[s*.3,2,0,.045],[0,2.12,0,.045]],gilt,12,6);for(let i=-2;i<=2;i++)m.tube([[i*.16,0,.02,.018],[i*.16,1.95-.12*abs(i),.02,.018]],c,13,4)})
 m.tube([[0,.3,0,.2],[.1,1.2,.05,.15],[-.12,2.1,0,.12],[.05,2.9,-.05,.07]],bark,7,8)
 const bough=[[1.05,1.7,.3],[-1.1,2.1,-.2],[.3,2.6,-1],[-.35,2.35,1.05],[.75,3.1,.6]]
 for(const [x,y,z] of bough){m.tube([[0,y-.35,0,.08],[x*.55,y-.05,z*.55,.055],[x,y,z,.03]],bark,7,6);for(let i=0;i<4;i++)m.card(x*.92+.2*cos(i*2),y+.12+.1*i,z*.92+.2*sin(i*2),.95,.8,i*1.3,.35*i,.2*i,16,i%2?'6fae5a':'8cc567',.3)}
 for(const [i,[x,y,z]] of bough.entries())m.at(chain(T(x*.75,y+.03,z*.75),Y(i*1.4)),()=>songbird(m,['d8472e','2f86c4','f0b52a','5fae52','a24fb0'][i]))
 for(let i=0;i<12;i++)m.card(1.5*cos(i*2.4)*(.5+.4*chance(i)),.72,1.5*sin(i*2.4)*(.5+.4*chance(i)),.5,.44,i,0,0,i%4?18:19,i%4?'9ccf6b':'ffffff',.3)
}
function masonryRing(m,r,p){
 drum(m,()=>r+.12,-.4,.5,p.rock,{high:.45,wide:.7,proud:.16});for(let i=0;i<16;i++)m.at(Y(i*TAU/16),()=>stone(m,-.52,.52,.46,.62,r-.16,.42,dye(p.rock,1.14),i));m.loft([[.3,r-.05],[.46,r*.9],[.52,.1]],20,moss,3)
}
export function songbird(m,c,k=1){
 m.at(S(.9*k),()=>{
  m.loft([[.03,.03,.04],[.08,.075,.1],[.16,.085,.11,0,.02],[.23,.055,.065,0,.07],[.29,.055,.06,0,.09],[.34,.02,.025,0,.085]],9,c,14,{shade:(c,j,i)=>j<3&&(i<2||i>7)?dye('f2e2c4',.95):dye(c,.8+.1*j)})
  m.tube([[0,.29,.14,.018],[0,.28,.2,.002]],'3a3038',-17,4);m.relief([[-.03,.12,-.08],[.03,.12,-.08],[.04,.06,-.34],[-.04,.06,-.34]],.015,dye(c,.6),14)
  for(const s of sides)m.tube([[s*.07,.18,.04,.02],[s*.085,.14,-.07,.04],[s*.04,.1,-.2,.004]],dye(c,.7),14,5)
 })
}
export const harbour={hull,lampwall,boathouse,windpump,oysterhouse,pilehouse,flightdeck,aviary}
