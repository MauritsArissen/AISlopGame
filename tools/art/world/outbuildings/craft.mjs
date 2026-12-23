// Workshops with one big idea each: a bottle, a kettle, a heap of salt.
import {local,sheet,boards,cover,gable,hipped,leanTo,planked,log,logpile,wheel,sack,crate,jar,hay,tool,ladder,cone,mouth,strawTone,turf,
 hewn,stone,masonry,shingles,verge,chance,mix,crown,dye,lamp,flag,casement,sides,oak,walnut,honey,gilt,iron,linen,cut,bark,moss,ember,tar,
 T,X,Y,Z,S,chain,TAU,PI} from './kit.mjs'
import {brace,drum,portal,quoins,chimney,panel} from '../masonry.mjs'
import {frame,brazier,axe} from './farm.mjs'
import {trough} from './harbour.mjs'
import {cask} from '../props.mjs'
const {sin,cos,abs,min,max,round,hypot,pow}=Math
const brick='b4583c',copper='c8743c',glass=['e2543f','f3b23c','43b0a2','4a7fd0','9a5cc4','7fc25a']

// Brick bottle oven. Seven fire mouths, one door and a very hot chimney.
function bottlekiln(m,p,{w}){
 const r=w/2-.62,h=9.2
 const rows=[[-.5,r+.02],[.35,r],[1.6,r*1.03],[3,r*.97],[4.4,r*.77],[5.7,r*.53],[7.2,r*.38],[8.5,r*.35],[8.7,r*.42],[h,r*.42],[h-.05,r*.3],[h-.8,r*.26]]
 const wall=y=>{for(let i=1;i<rows.length;i++)if(y<=rows[i][0])return mix(rows[i-1][1],rows[i][1],(y-rows[i-1][0])/(rows[i][0]-rows[i-1][0]));return r*.42}
 m.loft(rows,18,dye(brick,.62),4,{u:7,v:9,cap:false,shade:(c,j)=>dye(c,j>8?.35:j>5?.72:1)})
 drum(m,wall,-.4,3.2,brick,{high:.27,wide:.56,proud:.085,seed:1});drum(m,wall,3.2,7.6,dye(brick,1.05),{high:.29,wide:.5,proud:.07,keep:.74,seed:3})
 drum(m,wall,7.6,8.46,'8d4632',{high:.28,wide:.46,proud:.075,seed:6});drum(m,()=>r*.41,8.62,h,'d0785a',{high:.29,wide:.44,proud:.12,seed:8})
 for(const y of [1.7,3.1,4.6,6.1]){
  m.loft([[y-.07,wall(y)+.1],[y-.05,wall(y)+.16],[y+.05,wall(y)+.155],[y+.07,wall(y)+.09]],20,iron,13,{cap:false})
  for(let i=0;i<3;i++)m.at(chain(Y(i*TAU/3+.8+y),T(0,y,wall(y)+.17)),()=>{m.timber(0,0,0,.3,.26,.07,iron,13);for(const s of sides)m.loft([[-.035,.035],[.035,.035]].map(([a,b])=>[a,b,b,s*.09,.05]),6,'8e8590',13)})
 }
 for(let i=1;i<7;i++)m.at(chain(Y(i*TAU/7),T(0,.02,wall(.4)-.02)),()=>{mouth(m,.33,.42,.08,dye(brick,1.12),i%2?'ff7a24':'ffa23a');hewn(m,[[-.44,-.03,.34],[.44,-.03,.34]],.26,.12,'8f8a88',{tex:4,facing:[0,1,0]});if(i===2||i===5)m.light(0,.5,.8,4.6,.9,'ff7a30',.08)})
 portal(m,.62,1.5,wall(1)+.02,'c9b19c','5d3a30')
 m.loft([[h-.5,r*.26],[h-.2,r*.27],[h+.02,r*.12]],12,'ff8a2c',-2);m.light(0,h+.3,0,8,.9,'ff8a3a',.05)
 for(let i=0;i<5;i++)m.tube([[.2*cos(i*2.4),h-.25,.2*sin(i*2.4),.22],[.26*cos(i*2.4),h+.2+.1*i,.22*sin(i*2.4),.13],[.12*cos(i*2.4)+.12,h+.55+.16*i,.08*sin(i*2.4),.01]],i%2?'ff7420':'ffc248',-2,6)
 // Biscuit ware waiting its turn on the saggar boards.
 m.at(chain(Y(.62),T(0,0,r+.55)),()=>{for(const y of [.02,.52])hewn(m,[[-.7,y+.05,0],[.7,y+.05,0]],.34,.07,oak,{facing:[0,1,0]});for(const s of sides)m.timber(s*.55,.27,0,.14,.46,.3,dye(brick,.9),4);for(let i=0;i<5;i++)jar(m,-.52+.26*i,.6,.02*sin(i*4),.3+.05*sin(i*2),['e6cfae','c98d62','e6cfae','8fb2b8','c98d62'][i]);for(let i=0;i<3;i++)jar(m,-.3+.3*i,.11,0,.33,'d9b58d')})
 m.at(chain(Y(-.72),T(0,0,r+.5)),()=>logpile(m,1.4,.85,.6,{seed:3,r:.11}))
}
// Panes leaned out to cool, a whole church window's worth of colours.
function glassrack(m,p,{w}){
 const W=w-.5
 for(const s of sides){hewn(m,[[s*W/2,-.1,.62],[s*W/2,1.86,.02]],.14,.14,p.post);hewn(m,[[s*W/2,-.1,-.62],[s*W/2,1.86,-.02]],.14,.14,p.post);hewn(m,[[s*W/2,.42,-.5],[s*W/2,.42,.5]],.11,.11,oak)}
 hewn(m,[[-W/2-.16,1.86,0],[W/2+.16,1.86,0]],.15,.15,p.post)
 for(const f of sides){
  hewn(m,[[-W/2,.4,f*.52],[W/2,.4,f*.52]],.12,.12,oak)
  for(let i=0;i<4;i++)m.at(chain(T((i-1.5)*W/4,.46,f*.53),Y(f>0?0:PI),X(-.33)),()=>{
   const a=W/9.4,h=1.02+.18*chance(i,f),k=i+(f>0?0:3)
   sheet(m,[[-a,0,0],[a,0,0],[a,h,0],[-a,h,0]],[0,0,1],dye(glass[k%6],1.1),13,1)
   for(let q=0;q<4;q++){const x=(q%2?1:-1)*a*.48,y=h*(q<2?.27:.74);sheet(m,[[x-a*.42,y-h*.2,.014],[x+a*.42,y-h*.2,.014],[x+a*.42,y+h*.2,.014],[x-a*.42,y+h*.2,.014]],[0,0,1],glass[(k+q*2)%6],-24,1)}
   for(const [A,B] of [[[-a,0],[a,0]],[[-a,h],[a,h]],[[-a,0],[-a,h]],[[a,0],[a,h]],[[0,0],[0,h]],[[-a,h*.5],[a,h*.5]]])m.tube([[...A,.02,.022],[...B,.02,.022]],iron,13,4)
  })
 }
 crate(m,-W/2+.2,0,1.12,.7,.42,.5,oak,.2);for(let i=0;i<4;i++)m.at(chain(T(-W/2+.02+.12*i,.42,1.1),X(-.1),Z(.1*sin(i*3))),()=>m.loft([[0,.08],[.1,.1],[.2,.09],[.27,.035],[.42,.03],[.44,.045]],9,glass[i+1],13))
}
// White gold. The cone inside is as old as the town wall.
function salthouse(m,p,{w}){
 const r=w/2-.95,n=8,h=2.7,salt='f1f3f4'
 for(let i=0;i<n;i++){
  m.at(Y((i+.5)*TAU/n),()=>{const x=0,z=r/cos(PI/n);stone(m,-.34,.34,-.3,.5,z-.3,.5,p.rock,i);hewn(m,[[x,.4,z-.1],[x,h+.05,z-.1]],.32,.32,p.post,{seed:i});brace(m,[x,h-.85,z],[x,h+.32,z+.72],.16,.18,p.post,.05,{facing:[1,0,0]})})
  m.at(Y(i*TAU/n),()=>{
   const a=r*Math.tan(PI/n),open=i%2===0
   hewn(m,[[-a,h,r-.08],[a,h,r-.08]],.28,.28,p.post)
   for(const s of sides)brace(m,[s*a*.98,h-.8,r-.06],[s*a*.35,h-.08,r-.06],.15,.16,p.post,-.1*s)
   masonry(m,-a,a,-.4,open?.55:1.05,r-.1,.2,p.rock,{seed:i,high:.34,wide:.62});if(!open)boards(m,-a+.1,a-.1,1.05,h-.1,r-.12,p.plank,{seed:i+2,wide:.3})
   else m.at(T(0,.56,r+.02),()=>hewn(m,[[-a*.96,0,0],[a*.96,0,0]],.5,.09,oak,{facing:[0,1,0]}))
  })
 }
 m.loft([[-.2,r*.98],[.5,r*.94],[1.2,r*.62],[1.9,r*.33],[2.5,r*.1],[2.62,.05]],26,salt,-17,{warp:([x,y,z],a,j)=>{const k=1+.05*sin(a*5+j)+.03*sin(a*11);return [x*k,y+.05*sin(a*7+j*2),z*k]},shade:(c,j,i)=>dye(c,[.8,.9,1,1.04,1.06,1.08][j]*(1-.05*(i%3)))})
 cone(m,[[h-.1,r+1.05],[h+.45,r*.98],[h+1.7,r*.66],[h+3.4,r*.36],[h+4.4,r*.25]],p,{wide:.74,high:.54})
 for(let i=0;i<n;i++)m.at(Y((i+.5)*TAU/n),()=>m.tube([[0,h-.02,r+1.1,.11],[0,h+.53,r*1.0+.02,.1],[0,h+1.8,r*.68+.02,.09],[0,h+3.45,r*.38+.02,.08],[0,h+4.4,r*.27,.07]],p.post,6,6))
 m.at(T(0,h+4.3,0),()=>{for(let i=0;i<n;i++)m.at(Y(i*TAU/n),()=>{hewn(m,[[.0,0,r*.3],[0,1.1,r*.3]],.1,.1,p.post);for(let j=0;j<4;j++)hewn(m,[[-.2,.15+.24*j,r*.28],[.2,.15+.24*j,r*.28]],.14,.05,p.plank,{facing:[0,.7,1],ends:false})});cone(m,[[1.02,r*.56],[1.3,r*.38],[2.2,r*.12],[2.8,.04]],p,{wide:.42,high:.34});m.loft([[2.7,.07],[2.85,.15],[3,.07],[3.6,.012]],8,gilt,12)})
 m.at(T(.35,0,r+.9),()=>{m.loft([[0,.55],[.2,.4],[.42,.14],[.5,.03]],14,salt,-17,{warp:([a,b,c],t)=>[a*(1+.08*sin(t*4)),b,c]});tool(m,'spade',.2,.22,.3,.1,1.3)})
 for(const [x,z,s] of [[-.75,r+.72,1],[-1.2,r+.5,2],[-.98,r+.62,3]])sack(m,x,s===3?.62:0,z,1.05,'efe6d2',s);m.at(chain(T(1.6,0,r+.5),Y(-.5)),()=>barrow(m,salt))
 flag(m,0,h+.1,r+1.3,.9,2.1,p.cloth)
}
export function barrow(m,load){
 m.at(chain(T(0,.24,.62),Y(PI/2)),()=>wheel(m,.24,{spokes:6,c:oak,rim:walnut,thick:.08}))
 for(const s of sides){hewn(m,[[s*.05,.26,.7],[s*.24,.34,0],[s*.3,.46,-.85]],.06,.07,oak);hewn(m,[[s*.26,.36,-.25],[s*.28,0,-.35]],.06,.06,oak)}
 for(const s of sides)m.at(chain(T(s*.3,.4,.05),Z(-s*.35)),()=>m.timber(0,.14,0,.05,.32,.82,oak))
 m.timber(0,.38,.05,.54,.06,.8,oak);m.timber(0,.55,-.34,.6,.3,.05,oak);m.at(chain(T(0,.52,.44),X(.5)),()=>m.timber(0,.05,0,.6,.34,.05,oak))
 if(load)m.loft([[.42,.26,.36],[.62,.3,.38],[.78,.15,.2],[.84,.04]].map(([y,a,b=a])=>[y,a,b,0,.04]),12,load,-17)
}
function saltpan(m,p,{w,d}){
 const W=w-1,D=d-1.2
 for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{const a=(i%2?D:W)/2,b=(i%2?W:D)/2;masonry(m,-a-.12,a+.12,-.3,.72,b,.16,brick,{high:.24,wide:.46,seed:i});if(!(i%2))for(const x of [-a*.5,a*.5])m.at(T(x,.02,b+.08),()=>mouth(m,.24,.2,.05,dye(brick,1.15),'ff8a2c'))})
 m.light(0,.6,D/2+.8,4.5,.9,'ff8033',.09)
 for(const s of sides){m.timber(s*W/2,.82,0,.1,.3,D+.1,iron,13);m.timber(0,.82,s*D/2,W+.1,.3,.1,iron,13)}
 sheet(m,[[-W/2,.88,D/2],[W/2,.88,D/2],[W/2,.88,-D/2],[-W/2,.88,-D/2]],[0,1,0],'8cc3cf',11,.5)
 for(let i=0;i<14;i++){const x=(chance(i,1)-.5)*W*.9,z=(chance(i,2)-.5)*D*.9,k=.16+.24*chance(i,3);m.loft([[.86,k,k*.7],[.9,k*.8,k*.5],[.92,k*.2,k*.1]].map(([y,a,b])=>[y,a,b,x,z]),8,'f4f5f3',-17)}
 for(const s of sides){hewn(m,[[s*(W/2+.12),-.2,-D/2-.1],[s*(W/2+.12),2.1,-D/2-.1]],.15,.15,p.post);hewn(m,[[s*(W/2+.12),2.1,-D/2-.2],[s*(W/2+.12),1.95,D/2-.1]],.11,.12,p.post)}
 for(let i=0;i<4;i++)hewn(m,[[-W/2-.2,2.12-.05*i,-D/2+.1+i*.5],[W/2+.2,2.12-.05*i,-D/2+.1+i*.5]],.07,.07,oak)
 for(let i=0;i<5;i++)m.at(T((i-2)*W/5.2,1.62,-D/2+.35),()=>{m.loft([[-.36,.03],[-.22,.13],[.1,.19],[.3,.2]],10,'d9b878',-14);m.loft([[.28,.18],[.36,.12],[.4,.03]],10,'f4f5f3',-17);for(const s of sides)m.tube([[s*.17,.28,0,.01],[0,.5,0,.01]],'c9a56a',15,4)})
 for(const s of sides)m.at(chain(T(s*W*.3,.95,D/2+.25),Y(s*.2),X(.42)),()=>{hewn(m,[[0,-.1,0],[0,1.5,0]],.05,.05,'a8764c');hewn(m,[[-.24,-.12,0],[.24,-.12,0]],.05,.14,oak)})
}
// The whole village eats from it. The lid needs two people and a ladder.
function kettlehouse(m,p,{w}){
 const r=w/2-1.15,h=2.35
 m.loft([[-.5,r],[h,r*.97]],20,dye(p.rock,.55),4);drum(m,()=>r,-.4,h-.3,p.rock,{high:.4,wide:.74,proud:.16,seed:3})
 for(let i=0;i<14;i++)m.at(Y(i*TAU/14),()=>{stone(m,-r*.235,r*.235,h-.32,h,r-.1,.42,dye(p.rock,1.15),i);if(i%2)hewn(m,[[0,h-.75,r+.05],[0,h-.36,r+.3]],.2,.24,dye(p.rock,.9),{tex:4})})
 m.at(T(0,.02,r+.05),()=>{mouth(m,.72,.72,.12,'c4a48c','ff8126');for(let i=0;i<4;i++)log(m,[-.42+.12*i,.14+.09*(i%2),.12],[.3+.06*i,.18+.12*(i%2),.24],.075,{n:6,seed:i});for(let i=0;i<7;i++)m.tube([[(i-3)*.17,.2,.18,.1],[(i-3)*.16+.03,.55+.12*sin(i*2),.2,.07],[(i-3)*.13,.92+.14*sin(i*3),.17,.004]],i%2?'ffb43a':dye('ff5a10',.62),-2,5)})
 m.light(0,.9,r+.9,7,1.35,'ff8636',.09);for(const a of [2.1,-2.1])m.at(chain(Y(a),T(0,.75,r-.02)),()=>casement(m,0,.1,.12,.36,.5,p.style,p.light))
 m.at(chain(Y(PI/2),T(0,0,0)),()=>portal(m,.56,1.4,r+.04,p.rock,p.plank))
 // Beaten copper: dents, a soldered belly band and a row of rivets.
 const b=h+.16,k=r*1.12,dent=([x,y,z],a,j)=>{const q=1+.012*sin(a*9+j*1.7)+.01*sin(a*17+j);return [x*q,y,z*q]}
 for(let i=0;i<3;i++)m.at(Y(i*TAU/3+.5),()=>m.tube([[0,h-.06,k*.6,.2],[0,h+.2,k*.66,.17],[0,h+.42,k*.74,.13]],iron,13,8))
 m.loft([[b,k*.52],[b+.12,k*.78],[b+.55,k*1],[b+1.25,k*1.06],[b+1.95,k*.95],[b+2.45,k*.7],[b+2.62,k*.5],[b+2.7,k*.52],[b+2.8,k*.53]],28,copper,12,{u:6,v:3,warp:dent,shade:(c,j)=>dye(c,[.55,.66,.86,1,1.1,1.14,.9,1.15,1.15][j])})
 m.loft([[b+2.78,k*.56],[b+2.86,k*.57],[b+3.05,k*.42],[b+3.2,k*.18],[b+3.24,.12],[b+3.36,.1],[b+3.44,.26],[b+3.6,.27],[b+3.7,.08]],24,dye(copper,1.08),12,{warp:dent})
 for(const [y,q] of [[b+1.22,k*1.075],[b+2.05,k*.945]]){m.loft([[y-.09,q-.01],[y-.05,q+.035],[y+.06,q+.03],[y+.1,q-.02]],28,'9c5630',12,{cap:false});for(let i=0;i<24;i++)m.at(Y(i*TAU/24),()=>m.loft([[y-.035,.03],[y+.035,.03]].map(([a,c])=>[a,c,c,0,q+.035]),6,gilt,12))}
 m.at(Y(-PI/2),()=>{m.tube([[0,b+.75,k*.94,.42],[0,b+1.05,k*1.3,.32],[0,b+1.85,k*1.52,.22],[0,b+2.5,k*1.72,.19],[0,b+2.62,k*1.86,.21]],copper,12,12)})
 const arc=Array.from({length:13},(_,i)=>{const a=PI*(i/12);return [0,b+2.25+1.95*sin(a),-k*.86*cos(a),.085]});m.at(Y(PI/2),()=>{m.tube(arc,iron,13,8);m.tube(arc.slice(4,9).map(([x,y,z])=>[x,y,z,.15]),walnut,6,9);for(const s of sides)m.loft([[b+2.02,.16],[b+2.35,.16]].map(([y,q])=>[y,q,q,0,s*k*.84]),8,iron,13)})
 ladder(m,[-r-.35,0,1.2],[-k*.72,b+2.7,.7],.5,oak)
 // A shelf of the communal bowls and an honest woodpile.
 m.at(chain(Y(.95),T(0,0,r+.5)),()=>{for(const y of [.55,1.1])hewn(m,[[-.62,y,0],[.62,y,0]],.32,.07,oak,{facing:[0,1,0]});for(const s of sides)hewn(m,[[s*.58,0,0],[s*.58,1.4,0]],.1,.1,oak);for(let i=0;i<8;i++){const x=-.45+.3*(i%4),y=i<4?.6:1.15;m.loft([[0,.06],[.05,.12],[.13,.14],[.12,.1],[.05,.06]].map(([a,q])=>[y+a,q,q,x,0]),9,['c65b3a','e2cfae','5d8fa6','e2cfae'][i%4],-17)}})
 m.at(chain(Y(-.8),T(0,0,r+.5)),()=>logpile(m,1.5,1.05,.6,{seed:8,r:.115}))
}
// Frame saw, log carriage and a year of seasoning planks.
function sawmill(m,p,{w,d}){
 const W=w-1.2,D=d-1.2,h=3.1,z=-.1
 let roof
 for(let i=0;i<4;i++)for(const s of sides){const x=(i/3-.5)*W;stone(m,x-.32,x+.32,-.3,.26,z+s*D/2+(s>0?.18:-.34),.15,p.rock,i);hewn(m,[[x,.1,z+s*D/2],[x,h,z+s*D/2]],.27,.27,p.post,{seed:i+s});for(const k of sides)if(abs(x+k*.8)<W/2+.1)brace(m,[x,h-1,z+s*D/2],[x+k*.8,h-.1,z+s*D/2],.16,.17,p.post,-.1*k)}
 for(const s of sides)hewn(m,[[-W/2-.3,h,z+s*D/2],[W/2+.3,h,z+s*D/2]],.27,.27,p.post);for(let i=0;i<4;i++)hewn(m,[[(i/3-.5)*W,h+.06,z-D/2-.2],[(i/3-.5)*W,h+.06,z+D/2+.2]],.22,.24,p.post)
 m.at(chain(T(0,0,z),Y(PI/2)),()=>{roof=gable(m,{w:D,d:W,y:h+.1,rise:1.7,p,seed:3,over:.62,end:.5,kind:'board'})})
 for(const s of sides)m.at(chain(T(s*W/2,0,z),Y(s*PI/2)),()=>{boards(m,-D/2,D/2,h,x=>roof.peak(x)-.06,0,p.plank,{seed:s+2,wide:.3});m.at(Y(PI),()=>boards(m,-D/2,D/2,h,x=>roof.peak(x)-.1,.03,dye(p.plank,.75),{seed:s+3,back:false}))})
 // Carriage on rails with the great trunk half opened.
 for(const s of sides)hewn(m,[[-W/2+.3,.42,z+s*.42],[W/2-.3,.42,z+s*.42]],.16,.16,oak);for(let i=0;i<6;i++){const x=(i/5-.5)*(W-.9);hewn(m,[[x,.16,z-.72],[x,.16,z+.72]],.2,.22,oak)}
 log(m,[-W/2+.35,1.02,z],[.15,1.05,z],.52,{n:12,seed:3,taper:1})
 m.at(T(0,0,z),()=>{for(let i=0;i<4;i++)hewn(m,[[.25,.66+.24*i,.02*i],[W/2-.45,.6+.24*i,.05*sin(i*2)]],.94-.1*abs(i-1.5),.17,dye(cut,.9+.06*i),{facing:[0,1,0],seed:i})})
 for(const s of sides){hewn(m,[[.2,.1,z+s*.86],[.2,h+.05,z+s*.86]],.22,.22,walnut);hewn(m,[[.2,.62,z+s*.68],[.2,2.25,z+s*.68]],.1,.12,oak)}
 for(const y of [.62,2.25])hewn(m,[[.2,y,z-.74],[.2,y,z+.74]],.15,.16,oak)
 for(let i=-2;i<=2;i++)sheet(m,[[.17,.66,z+i*.2],[.31,.66,z+i*.2],[.31,2.2,z+i*.2],[.17,2.2,z+i*.2]],[0,0,1],'c3c6cf',13);for(let i=-2;i<=2;i++)sheet(m,[[.17,.66,z+i*.2-.012],[.31,.66,z+i*.2-.012],[.31,2.2,z+i*.2-.012],[.17,2.2,z+i*.2-.012]],[0,0,-1],'9da0ac',13)
 hewn(m,[[.2,2.32,z],[.2,h+.3,z]],.1,.1,iron,{tex:13})
 // Stacked and stickered boards, a drift of sawdust, tomorrow's logs.
 for(let j=0;j<6;j++)for(let i=0;i<3;i++)hewn(m,[[W/2+.55+i*.34,.14+j*.21,z-D*.45],[W/2+.55+i*.34,.14+j*.21,z+D*.42]],.31,.12,dye(cut,.84+.22*chance(i,j)),{facing:[0,1,0],seed:i*7+j});for(let j=0;j<6;j++)for(const k of [-.3,.02,.32])hewn(m,[[W/2+.34,.05+j*.21,z+k*D],[W/2+1.4,.05+j*.21,z+k*D]],.07,.06,oak,{ends:false})
 m.loft([[-.05,1.05,.75],[.18,.8,.55],[.42,.35,.26],[.52,.06,.05]].map(([y,a,b])=>[y,a,b,.35,z+1.5]),16,'e2bd80',-17,{warp:([a,b,c],t)=>[a+.08*sin(t*4),b,c+.06*sin(t*3)]})
 for(const [i,[y,q]] of [[.28,0],[.28,.58],[.28,1.14],[.76,.3],[.76,.88]].entries())log(m,[-W/2+.1,y,z+D/2+.7+q],[-.55+.1*sin(i*3),y,z+D/2+.7+q],.275,{n:10,seed:i+4})
 for(const x of [-W/2+.35,-.9])hewn(m,[[x,-.1,z+D/2+2.1],[x,.8,z+D/2+2.16]],.13,.13,oak)
 m.at(chain(T(W/2-.7,0,z+D/2+.55),X(-.12)),()=>{m.relief([[-1.1,.3,0],[1.1,.3,0],[1.1,.52,0],[.4,.62,0],[-.4,.62,0],[-1.1,.52,0]],.02,'b9bcc6',13);for(const s of sides)hewn(m,[[s*1.14,.3,0],[s*1.14,.86,0]],.07,.07,oak)});lamp(m,-.4,h-.45,z+D/2,.9)
}
// Charcoal clamp under turf, vented at the crown and watched all night.
function clamp(m,p,{w}){
 const r=w/2-.55,h=2.15
 const surf=(t,u)=>{const a=PI*u,k=pow(sin(t*PI/2),.8)*(1+.05*sin(a*5));return [r*k*sin(a),h*pow(cos(t*PI/2),.75)+.04*sin(a*7),r*k*cos(a)]}
 turf(m,(t,u)=>surf(mix(.12,1,t),u),{n:26,rows:7,c:'5d6b3a',flowers:7,seed:2})
 for(let i=0;i<15;i++){const a=i*TAU/15;m.tube([[r*1.05*sin(a),-.05,r*1.05*cos(a),.075],[r*.93*sin(a+.05),.55,r*.93*cos(a+.05),.07],[r*.74*sin(a+.08),1.05,r*.74*cos(a+.08),.05]],dye(bark,.8+.3*chance(i)),7,6)}
 m.loft([[h-.28,.34],[h-.02,.36],[h+.1,.3],[h-.06,.2]],12,'3a2a26',-17);m.loft([[h-.1,.2],[h-.02,.05]],9,'ff7a26',-2);m.light(0,h+.3,0,4.6,.8,'ff7a30',.1)
 for(let i=0;i<5;i++)m.at(chain(Y(i*TAU/5+.4),T(0,.16,r*1.0)),()=>{m.loft([[-.13,.12],[.13,.12]],8,'33211e',-17);m.loft([[-.08,.08],[.1,.08]].map(([y,q])=>[y,q,q,0,.05]),8,'ff6a20',-2)})
 m.at(chain(T(r+.2,0,.9),Y(-.6)),()=>logpile(m,1.3,.8,.7,{seed:4,r:.12}));tool(m,'spade',-r-.05,.7,.1,-.12,1.4);sack(m,-r+.1,0,r*.86,1,'5a5048',2);sack(m,-r+.55,0,r*.98,.95,'65594e',3)
}
// The well that gives the town its name still needs an engine to drink from.
function pumphouse(m,p,{w,d}){
 const W=w-1.5,D=d-1.7,h=3.5,z=-.3,rock=p.rock
 for(let i=0;i<4;i++)m.at(chain(T(0,0,z),Y(i*PI/2)),()=>{
  const a=(i%2?D:W)/2,b=(i%2?W:D)/2
  panel(m,-a,a,-.3,h,b,p.plaster,4,{ground:0,sky:h+.4});masonry(m,-a-.14,a+.14,-.4,.95,b,.18,rock,{seed:i,high:.42,wide:.82});stone(m,-a-.2,a+.2,.95,1.12,b-.05,.3,dye(rock,1.15),i)
  for(const s of sides)quoins(m,s*a,1.14,h,b,s,.14,dye(rock,1.12),{seed:s+i});masonry(m,-a-.2,a+.2,h,h+.34,b,.28,dye(rock,1.15),{high:.34,wide:1,seed:i+5});for(let k=0,n=round(a*2/.95);k<n;k++)masonry(m,(k+.5-n/2)*a*2/n-.26,(k+.5-n/2)*a*2/n+.26,h+.34,h+.82,b-.02,.22,rock,{high:.24,wide:.6,seed:k})
  if(i%2)casement(m,0,1.55,b+.02,.46,.9,p.style,p.light)
 })
 m.timber(0,h+.12,z,W,.3,D,dye(p.plaster,.8),4,.02);m.at(T(0,0,z),()=>portal(m,.74,1.72,D/2+.08,dye(rock,1.1),p.plank))
 // Copper boiler half sunk in the roof, with a safety valve nobody trusts.
 m.at(T(W*.2,h+.3,z-D*.12),()=>{m.loft([[-.1,1.02],[.5,1.04],[1,.88],[1.38,.52],[1.52,.12]],20,copper,12,{u:4,v:2,shade:(c,j)=>dye(c,.72+.1*j)});for(const y of [.1,.62])m.loft([[y-.06,1.06],[y+.06,1.06]],20,gilt,12,{cap:false});m.loft([[1.45,.16],[1.62,.17],[1.66,.26],[1.74,.24],[1.95,.05]],10,gilt,12);m.tube([[.6,1.1,.3,.13],[.75,1.7,.35,.12],[.7,2.9,.3,.11]],iron,13,9);m.loft([[2.75,.2],[2.95,.21],[3.02,.17]].map(([y,r])=>[y,r,r,.7,.3]),10,iron,13)})
 // Walking beam on its trunnion, rod to the well on one side, crank on the other.
 m.at(T(-W/2-.02,0,z),()=>{
  for(const s of sides)hewn(m,[[-.35+s*.02,-.2,s*.62-.1],[-.35,h+.35,s*.16-.1]],.24,.24,walnut)
  m.at(chain(T(-.35,h+.5,-.1),Y(PI/2),Z(.16)),()=>{for(const f of [.09,-.09])m.at(T(0,0,f),()=>m.relief([[-2,-.1],[0,-.32],[2,-.1],[2.1,.08],[0,.32],[-2.1,.08]],.07,'d0913a',12));for(const x of [-1.95,-1,0,1,1.95])m.at(X(PI/2),()=>m.loft([[-.2,.11],[.2,.11]].map(([y,r])=>[y,r,r,x,0]),8,iron,13));m.loop(0,0,.18,.2,.04,copper,12,14)})
  m.tube([[-.35,h+.78,-2,.045],[-.35,.6,-2,.045]],iron,13,7);m.tube([[-.35,h+.2,1.85,.05],[-.35,1.5,1.55,.05]],iron,13,7)
 })
 m.at(T(-W/2-.38,0,z-2.05),()=>{m.loft([[-.3,.56],[.7,.52],[.72,.34]],14,dye(rock,.6),4);drum(m,()=>.52,-.3,.62,rock,{high:.3,wide:.42,proud:.12});m.loft([[.62,.62],[.74,.62]],14,'c39a5a',12,{cap:false});m.loft([[.5,.36],[.52,.36]],12,'3f93a8',11)})
 for(const s of sides)m.at(chain(T(s*(W/2-.05),1.6,z+D/2+.1)),()=>lamp(m,s*.12,.5,.34,.85))
 m.tube([[W/2+.05,1.3,z,.12],[W/2+.42,1.3,z,.12],[W/2+.46,1.2,z+.4,.12],[W/2+.46,1.05,z+1.5,.12],[W/2+.46,.82,z+1.72,.11]],copper,12,9);for(const q of [.3,1.1])m.at(chain(T(W/2+.46,1.17-.1*q,z+q),X(PI/2)),()=>m.loft([[-.05,.17],[.05,.17]],10,gilt,12));m.at(chain(T(W/2+.46,0,z+2),Y(PI/2)),()=>trough(m,1.4,.7,rock));m.tube([[W/2+.46,.82,z+1.74,.07],[W/2+.46,.6,z+1.8,.075],[W/2+.46,.44,z+1.82,.09]],'9fdcea',-1,7)
}
// The engine's flywheel, turned by the client about its own axle.
export function flywheel(m){
 {const n=20;for(let i=0;i<n;i++){const a=i*TAU/n,b=(i+1)*TAU/n,q=(t,r,z)=>[r*cos(t),r*sin(t),z];for(const s of sides)sheet(m,[q(a,1.12,s*.1),q(b,1.12,s*.1),q(b,1.4,s*.1),q(a,1.4,s*.1)],[0,0,s],i%5?dye(iron,1.15):'b5432c',13,.6);sheet(m,[q(a,1.4,-.1),q(b,1.4,-.1),q(b,1.4,.1),q(a,1.4,.1)],[cos(a),sin(a),0],gilt,12);sheet(m,[q(a,1.12,-.1),q(b,1.12,-.1),q(b,1.12,.1),q(a,1.12,.1)],[-cos(a),-sin(a),0],dye(iron,.8),13)}
 for(let i=0;i<6;i++)m.at(Z(i*TAU/6),()=>m.tube([[0,.12,0,.075],[.08,.6,0,.05],[0,1.14,0,.07]],dye(iron,1.2),13,7));m.at(X(PI/2),()=>m.loft([[-.34,.09],[-.18,.22],[.18,.22],[.34,.1]],12,gilt,12));m.at(X(PI/2),()=>m.loft([[.1,.07],[.34,.07]].map(([y,r])=>[y,r,r,.62,0]),8,copper,12))}
}
export const craft={bottlekiln,glassrack,salthouse,saltpan,kettlehouse,sawmill,clamp,pumphouse}
