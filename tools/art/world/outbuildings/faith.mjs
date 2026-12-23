// Quiet places: a stave church, a chapel, monks' cells and older stones.
import {local,sheet,boards,cover,gable,hipped,planked,log,sack,jar,tool,cone,mouth,strawTone,turf,
 hewn,stone,masonry,shingles,snow,verge,chance,mix,crown,dye,lamp,flag,casement,sides,oak,walnut,honey,gilt,iron,linen,cut,bark,moss,
 T,X,Y,Z,S,chain,TAU,PI} from './kit.mjs'
import {brace,drum,portal,quoins,panel} from '../masonry.mjs'
import {bell} from '../structures.mjs'
import {arcade,rose} from '../joinery.mjs'
import {gem} from '../../models/regalia.mjs'
import {dove} from './farm.mjs'
const {sin,cos,abs,min,max,round,hypot,pow}=Math

// A carved ridge beast. It looks outward so that nothing looks in.
function dragon(m,k,c){
 m.at(S(k),()=>{
  m.tube([[0,-.2,-.6,.13],[0,.12,-.1,.13],[0,.55,.18,.115],[0,.98,.3,.1],[0,1.22,.5,.12],[0,1.2,.78,.1],[0,1.06,1.02,.05]],c,6,8,1.25)
  m.tube([[0,1.12,.62,.05],[0,.98,.82,.045],[0,.92,1,.014]],dye(c,.8),6,6);m.tube([[0,1.02,1,.03],[0,.92,1.16,.02],[.05,1.02,1.28,.004]],'a93a2c',15,4)
  for(const s of sides){m.tube([[s*.07,1.28,.5,.04],[s*.12,1.5,.3,.03],[s*.09,1.58,.08,.004]],gilt,12,5);m.loft([[1.22,.02],[1.26,.035],[1.3,.012]].map(([y,r])=>[y,r,r,s*.09,.66]),6,gilt,12)}
  for(let i=0;i<5;i++){const t=i/4;m.at(chain(T(0,.2+.95*t,-.18+.42*t),X(.5+.5*t)),()=>m.relief([[-.02,0],[.02,0],[0,.26]],.05,gilt,12))}
 })
}
function stave(m,p,{w,d}){
 const W=w-2.6,D=d-3.6,c=dye(p.post,1.7),skin=dye(p.plank,1.55)
 // Ambulatory: a low gallery all the way round, open between the posts.
 const gw=w-1.1,gd=d-1.9
 for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{
  const a=(i%2?gd:gw)/2,b=(i%2?gw:gd)/2,n=i%2?6:4
  masonry(m,-a-.1,a+.1,-.5,.32,b,.2,p.rock,{seed:i,high:.36})
  for(const [x0,x1] of i===0?[[-a,-.72],[.72,a]]:[[-a,a]])boards(m,x0,x1,.3,1.12,b,c,{seed:i,wide:.24})
  for(let j=0;j<=n;j++){const x=(j/n*2-1)*a;if(i===0&&abs(x)<.6)continue;hewn(m,[[x,.2,b],[x,2.2,b]],.2,.2,c,{seed:j});if(j<n){const x1=((j+1)/n*2-1)*a;if(i||abs((x+x1)/2)>.7)m.tube(Array.from({length:7},(_,k)=>[mix(x,x1,k/6),1.7+.42*sin(PI*k/6),b+.02,.055]),p.post,6,5)}}
  hewn(m,[[-a-.1,2.22,b],[a+.1,2.22,b]],.22,.22,c)
  const inner=(i%2?W:D)/2,hi=3.25,lo=2.2
  cover(m,(t,u)=>[u*mix((i%2?D:W)/2,a+.36,t),mix(hi,lo-.12,t)-.05*sin(PI*t),mix(inner,b+.4,t)],p,{seed:i+3,scale:.7,rows:3})
 })
 for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{const a=(i%2?D:W)/2,b=(i%2?W:D)/2;boards(m,-a,a,0,5.1,b,skin,{seed:i+8,wide:.3});for(const s of sides)hewn(m,[[s*a,0,b],[s*a,5.2,b]],.32,.32,c);for(const y of [3.35,5.05])hewn(m,[[-a,y,b+.05],[a,y,b+.05]],.2,.16,c);for(let j=0;j<(i%2?3:1);j++)casement(m,i%2?(j-1)*a*.6:0,3.75,b+.06,.27,.55,p.style,p.light)})
 m.at(T(0,.3,gd/2+.02),()=>{for(const s of sides)hewn(m,[[s*.72,-.3,0],[s*.66,1.4,0],[s*.72,2.3,0]],.26,.3,walnut,{seed:s});for(const s of sides){m.tube([[s*.72,.1,.18,.05],[s*.86,.6,.2,.045],[s*.62,1,.2,.04],[s*.84,1.45,.2,.035],[s*.62,1.85,.2,.02]],gilt,12,5)}})
 m.at(T(0,.05,D/2+.06),()=>planked(m,1.1,2.1,'7d3a30',{arch:.3,seed:2}))
 // Porch gable, nave, choir and turret, each a step further up.
 m.at(T(0,2.5,gd/2-.2),()=>{gable(m,{w:1.7,d:1.5,y:0,rise:1.75,over:.35,end:.3,p,seed:2,scale:.6,curl:0});sheet(m,[[-.8,0,.76],[.8,0,.76],[0,1.55,.76]],[0,0,1],c,6);m.at(T(0,1.62,.95),()=>dragon(m,.62,walnut))})
 const roof=gable(m,{w:W,d:D,y:5.1,rise:3.25,over:.5,end:.42,p,seed:5,scale:.85,curl:0,kick:.18})
 for(const s of sides)m.at(chain(T(0,0,s*D/2),Y(s>0?0:PI)),()=>{boards(m,-W/2,W/2,5.1,x=>roof.peak(x)-.05,0,skin,{seed:s+20,wide:.28});casement(m,0,5.65,.08,.34,.6,p.style,p.light);m.at(T(0,8.2,.5),()=>dragon(m,1,walnut))})
 m.at(T(0,7.55,-.1),()=>{
  const q=1.5;for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{boards(m,-q/2,q/2,0,1.75,q/2,skin,{seed:i+30,wide:.25});for(const s of sides)hewn(m,[[s*q/2,-.2,q/2],[s*q/2,1.8,q/2]],.18,.18,c);m.at(T(0,.95,q/2+.06),()=>{for(let j=0;j<4;j++)hewn(m,[[-.36,.02+.16*j,.03],[.36,.02+.16*j,.03]],.13,.06,p.post,{facing:[0,.6,1],ends:false})})})
  hipped(m,{w:q,d:q,y:1.75,rise:1.25,over:.38,top:.44,p,seed:3,scale:.6,finial:false})
  m.at(T(0,2.95,0),()=>{for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>boards(m,-.4,.4,0,.7,.4,skin,{seed:i+40,wide:.2}));hipped(m,{w:.8,d:.8,y:.7,rise:2.7,over:.26,top:.05,p,seed:6,scale:.5,kick:.5})})
 })
 for(const s of sides)lamp(m,s*1.05,1.9,gd/2+.18,.85)
}
function chapel(m,p,{w,d}){
 const W=w-1.9,D=d-3,h=4.7,z=-.75,ash=dye(p.plaster,.96)
 const roof=(m.at(T(0,0,z),()=>{
  const roof=gable(m,{w:W,d:D,y:h,rise:4.1,over:.42,end:.05,p,seed:6,scale:.95,trim:false,kick:.12})
  for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{
   const a=(i%2?D:W)/2,b=(i%2?W:D)/2
   panel(m,-a,a,-.4,h,b,ash,4,{ground:0,sky:h+.6});masonry(m,-a-.15,a+.15,-.5,.75,b,.22,p.rock,{high:.42,wide:.84,seed:i});stone(m,-a-.22,a+.22,.75,.94,b-.02,.32,dye(p.rock,1.15),i)
   for(let k=0;k<a*2.2;k++){const x=(chance(k,i)-.5)*a*1.7,y=1.3+chance(k,i,2)*(h-2.2);if(i%2===0&&abs(x)<1.3)continue;stone(m,x-.34,x+.3,y,y+.36,b,.06,dye(ash,.92+.14*chance(k,i,3)),k)}
   if(i%2)for(let j=0;j<4;j++){
    // Stepped buttresses with weathered slopes between the lancets.
    const x=(j/3*2-1)*a*.94;m.at(T(x,0,b),()=>{for(const [y0,y1,o] of [[-.4,1.9,.78],[1.9,3.6,.5]]){masonry(m,-.31,.31,y0,y1,o-.12,.14,p.rock,{high:.4,wide:.62,seed:j+y0});for(const s of sides)m.at(chain(T(s*.3,0,o/2),Y(s*PI/2)),()=>masonry(m,-o/2,o/2,y0,y1,0,.05,p.rock,{high:.4,wide:.5,seed:j+s}));sheet(m,[[-.36,y1,o+.06],[.36,y1,o+.06],[.36,y1+.34,o-.42],[-.36,y1+.34,o-.42]],[0,1,.6],dye(p.rock,1.2),4)}})
    if(j<3)casement(m,x+a*.94/3,1.75,b+.02,.4,1.35,'fort',['ffb75a','ff8f7a','8fd0ff'][j])
   }else{
    sheet(m,[[-a,h,b],[a,h,b],...Array.from({length:9},(_,k)=>{const x=a*(1-k/4);return [x,roof.peak(x)-.03,b]})],[0,0,1],dye(ash,.9),4)
    // Coped gable: stones climb to the cross.
    for(const s of sides)for(let k=0;k<9;k++){const x0=a*(1-k/9)+.12,x1=a*(1-(k+1)/9)+.05;m.at(T(0,0,b-.1),()=>{const y0=roof.peak(x0)+.02,y1=roof.peak(x1)+.02;sheet(m,[[s*x0,y0,.36],[s*x1,y1,.36],[s*x1,y1+.36,.36],[s*x0,y0+.36,.36]],[0,0,1],dye(p.rock,1.05+.2*chance(k,s)),4);sheet(m,[[s*x0,y0+.36,.36],[s*x1,y1+.36,.36],[s*x1,y1+.36,-.12],[s*x0,y0+.36,-.12]],[s*.6,1,0],dye(p.rock,1.25),4)})}
   }
   for(const s of sides)quoins(m,s*a,.96,h,b,s,.15,dye(p.rock,1.1),{seed:s+i})
  })
  return roof
 }),null)
 const f=z+D/2
 // The rose: twelve panes around the town's own flower.
 m.at(T(0,5.05,f+.02),()=>{
  for(let i=0;i<12;i++)m.at(Z(i*TAU/12),()=>{sheet(m,[[0,.3,.05],[.24,.62,.05],[.2,1.06,.05],[0,1.14,.05],[-.2,1.06,.05],[-.24,.62,.05]],[0,0,1],['e8404a','ffc35c','4a7fd0'][i%3],-24,1);m.tube([[.14,.3,.09,.03],[.3,.64,.09,.03],[.29,1.14,.09,.03]],'d8cbb8',4,5)})
  m.at(T(0,0,.06),()=>rose(m,0,0,0,.32,'e23b52',gilt,6))
  for(let i=0;i<18;i++){const a=i*TAU/18;m.at(Z(a),()=>stone(m,-.21,.21,1.14,1.42+.05*(i%2),.0,.2,dye(p.rock,1.18),i))}
 })
 m.at(T(0,0,f),()=>{for(const [q,o] of [[.25,.5],[0,.24]]){m.at(T(0,0,o-.1),()=>arcade(m,.78+q,0+1.7,.95+q*.8,.1,.3,.3,dye(p.rock,1.1+q),4,11,.35));for(const s of sides)for(let i=0;i<4;i++)stone(m,min(s*(.78+q),s*(1.12+q)),max(s*(.78+q),s*(1.12+q)),.42*i,.42*(i+1),o-.12,.22,dye(p.rock,1.05),i+s)}
  m.at(T(0,-.02,.12),()=>planked(m,1.52,1.72,'7c2f2e',{arch:.9,seed:3}));for(let i=0;i<3;i++)hewn(m,[[-1.55+.18*i,-.06+.12*i,1.5-.34*i],[1.55-.18*i,-.06+.12*i,1.5-.34*i]],.38,.14,dye(p.rock,1.15),{tex:4,facing:[0,1,0]})
  for(const s of sides){lamp(m,s*1.6,2.35,.5,1);flag(m,s*(W/2-.62),4.45,.32,.8,2.3,p.cloth)}
 })
 // Bell-cote over the west gable.
 m.at(T(0,h+3.75,f-.35),()=>{for(const s of sides)masonry(m,s>0?.42:-.86,s>0?.86:-.42,0,1.75,.32,.14,p.rock,{high:.36,wide:.44,seed:s});for(const s of sides)m.at(Y(PI),()=>masonry(m,s>0?.42:-.86,s>0?.86:-.42,0,1.75,.32,.14,p.rock,{high:.36,wide:.44,seed:s+5}));for(const s of sides)m.timber(s*.64,.88,0,.42,1.75,.62,dye(p.rock,.7),4,.02);m.at(T(0,1.62,.3),()=>arcade(m,.42,0,.42,.1,.68,.3,dye(p.rock,1.2),4,7));bell(m,0,1.02,0,.46)
  m.at(T(0,1.95,0),()=>{gable(m,{w:1.5,d:.95,y:.25,rise:.95,over:.2,end:.16,p,seed:2,scale:.45,curl:0});m.tube([[0,1.1,0,.05],[0,2.35,0,.035]],gilt,12,7);m.tube([[-.32,1.85,0,.035],[.32,1.85,0,.035]],gilt,12,7);m.loop(0,1.85,0,.2,.03,gilt,12,14)})})
}
// Walk in through any side. The garden belongs to whoever is silent in it.
function cloister(m,p,{w}){
 const a=w/2-.75,b=a-2.15,h=2.7,rock=dye(p.rock,1.06)
 for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{
  // Outer wall, with a gate in the middle.
  for(const s of sides){const x0=s>0?1.15:-a-.2,x1=s>0?a+.2:-1.15;masonry(m,x0,x1,-.4,h,a,.2,rock,{high:.42,wide:.84,seed:i*3+s});m.at(chain(T(0,0,a),Y(PI)),()=>masonry(m,-x1,-x0,0,h,-.02,.16,dye(rock,.86),{high:.42,wide:.84,seed:i*3+s+1}));m.timber(s*(a+1.35)/2,h/2-.2,a,a-1.35+.35,h+.4,.12,dye(rock,.5),4,0);m.at(T(s*(a*.62),1.15,a+.18),()=>casement(m,0,0,0,.34,.7,'fort',p.light))}
  m.at(T(0,2.05,a+.02),()=>arcade(m,1.15,0,.78,.24,.5,.36,dye(rock,1.18),4,9,.3));for(const s of sides)for(let k=0;k<5;k++)stone(m,min(s*1.13,s*(1.5+.1*(k%2))),max(s*1.13,s*(1.5+.1*(k%2))),.41*k,.41*(k+1),a+.1,.2,dye(rock,1.12),k)
  masonry(m,-1.5,1.5,2.95,3.4,a+.04,.2,rock,{seed:i,high:.42})
  // Inner arcade on twin columns.
  const n=5,step=b*2/n
  for(let j=0;j<=n;j++){const x=-b+j*step;for(const o of j===0||j===n?[0]:[-.16,.16])m.loft([[-.1,.17],[.12,.17],[.2,.11],[1.5,.095],[1.62,.18],[1.78,.21]].map(([y,r])=>[y,r,r,x,b+o]),9,'e3d2b6',4,{shade:(c,k)=>dye(c,.8+.05*k)})}
  for(let j=0;j<n;j++){const x=-b+(j+.5)*step;m.at(T(x,1.8,b-.2),()=>arcade(m,step/2-.14,0,step/2-.2,.1,.36,.24,dye(rock,1.15),4,7,.25));m.at(chain(T(x,1.8,b+.2),Y(PI)),()=>arcade(m,step/2-.14,0,step/2-.2,.1,.05,.24,dye(rock,1.05),4,7,.25))}
  hewn(m,[[-b-.2,h-.05,b],[b+.2,h-.05,b]],.26,.4,p.post)
  cover(m,(t,u)=>[u*mix(a+.5,b-.42,t),mix(3.9,h-.1,t)-.06*sin(PI*t),mix(a+.42,b-.4,t)],p,{seed:i+2,scale:.8,rows:4})
  sheet(m,[[-a-.4,h,a+.3],[a+.4,h,a+.3],[a+.4,3.85,a+.36],[-a-.4,3.85,a+.36]],[0,0,1],dye(rock,.8),4)
  m.tube([[-a-.5,3.98,a+.42,.13],[a+.5,3.98,a+.42,.13]],dye(p.tile,.9),9,7)
  lamp(m,0,2.42,(a+b)/2+.2,.8,i%2===0)
 })
 // Garth: a stone basin, four beds of herbs and an old pear tree.
 m.loft([[-.2,.86],[.42,.84],[.5,.94],[.6,.92],[.58,.72],[.36,.68]],12,rock,4,{smooth:false});m.loft([[.42,.68],[.46,.7]],14,'4c9db0',11);m.loft([[.4,.12],[1.05,.1],[1.12,.3],[1.2,.34],[1.24,.1],[1.5,.05]],10,rock,4);for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>m.tube([[0,1.2,.26,.03],[0,1.24,.42,.035],[0,.86,.56,.03],[0,.46,.6,.024]],'a9dfe8',-1,5))
 for(let i=0;i<4;i++)m.at(Y(i*PI/2+PI/4),()=>{m.at(T(0,0,b*.86),()=>{for(let k=0;k<13;k++){const x=(chance(k,i)-.5)*1.9,z=(chance(k,i,2)-.5)*1.1;m.card(x,.24,z,.58,.52,k*1.3,0,0,k%4===0?19:18,k%4===0?['f0c8ff','ffffff','ffd985','ffb0a4'][i]:dye('8dbb5c',.85+.3*chance(k)),.5)}for(const s of sides)hewn(m,[[-1.05,.02,s*.66],[1.05,.02,s*.66]],.14,.2,rock,{tex:4})})})
}
function cell(m,p,{w}){
 const r=w/2-.35,rows=[[0,r],[.8,r*.98],[1.6,r*.86],[2.4,r*.62],[3,r*.36],[3.25,r*.16]],rad=y=>{for(let i=1;i<rows.length;i++)if(y<=rows[i][0])return mix(rows[i-1][1],rows[i][1],(y-rows[i-1][0])/(rows[i][0]-rows[i-1][0]));return .1}
 m.loft([[-.4,r],...rows,[3.32,.05]],16,dye(p.rock,.45),4);drum(m,rad,-.35,3.1,dye(p.rock,1.04),{high:.24,wide:.56,proud:.13,seed:round(w*7)})
 m.loft([[3.08,.34],[3.2,.36],[3.28,.2],[3.42,.16],[3.5,.03]],9,dye(p.rock,1.2),4)
 m.at(T(0,-.02,r-.12),()=>{for(const s of sides)hewn(m,[[s*.52,0,.12],[s*.46,1.42,.0]],.3,.5,dye(p.rock,1.15),{tex:4});hewn(m,[[-.8,1.52,.02],[.8,1.55,.02]],.3,.56,dye(p.rock,1.2),{tex:4,facing:[0,1,0]});m.at(T(0,0,-.02),()=>planked(m,.8,1.42,p.plank,{seed:3}));m.tube([[0,1.98,.12,.03],[0,2.42,-.05,.03]],gilt,12,6);m.tube([[-.13,2.26,.03,.025],[.13,2.26,.03,.025]],gilt,12,6)})
 m.at(chain(Y(1.4),T(0,1.35,rad(1.35)+.02),X(-.12)),()=>casement(m,0,0,0,.18,.26,'fort',p.light))
 for(let i=0;i<9;i++){const a=2+i*.45,y=.3+1.8*chance(i);m.at(chain(Y(a),T(0,y,rad(y)+.09)),()=>m.loft([[-.03,.26,.05],[.04,.2,.05]].map(([q,b,c])=>[q,b,c]),7,moss,3))}
 hewn(m,[[-r-.05,.36,r*.7],[-r+.9,.36,r*.98]],.34,.1,oak,{facing:[0,1,0]});for(const [x,z] of [[-r+.1,r*.74],[-r+.72,r*.94]])stone(m,x-.12,x+.12,-.05,.32,z-.1,.2,p.rock,3);jar(m,r*.72,0,r*.86,.42,'9b6a48',{lid:true})
}
// Seven stones, one moon. It is always full in the water.
function moonwell(m,p,{w}){
 const r=w/2-.72,stoneC='8b84a6',glow='b99bff'
 for(let i=0;i<7;i++)m.at(chain(Y(i*TAU/7+.22),T(0,0,r),X(-.05-.06*chance(i)),Z((chance(i,2)-.5)*.16)),()=>{
  const h=2.5+1.35*chance(i,4)
  m.loft([[-.5,.52,.3],[.3,.5,.3],[h*.55,.42,.26],[h*.88,.34,.22],[h,.2,.12]],7,stoneC,10,{smooth:false,u:1.6,v:h*.5,warp:([x,y,z],a,j)=>[x*(1+.13*sin(a*3+i)),y+(j===4?.22*sin(a+i):0),z*(1+.1*cos(a*2+i))],shade:(c,j)=>dye(c,.72+.14*j)})
  m.at(T(0,h*.42,-.31),()=>{m.at(Y(PI),()=>{const q=[[[0,-.5],[0,.5]],[[-.16,.2],[0,.5]],[[.16,.2],[0,.5]],[[-.16,-.12],[.16,.12]]],k=[[[-.14,-.4],[.14,0]],[[.14,0],[-.14,.4]],[[-.14,-.4],[-.14,.4]]];for(const [a,b] of i%2?q:k)m.tube([[...a,.0,.026],[...b,.0,.026]],glow,-2,5)})})
  for(let k=0;k<3;k++)m.loft([[0,.2],[.08,.15],[.12,.03]].map(([y,q])=>[y,q,q*.7,.3*sin(k*2.3),.28]),7,moss,3)
 })
 m.loft([[-.3,1.52],[.3,1.5],[.4,1.62],[.52,1.6],[.5,1.3],[.2,1.24]],20,dye(stoneC,1.15),4,{cap:false});for(let i=0;i<12;i++)m.at(Y(i*TAU/12),()=>stone(m,-.36,.36,.36,.56,1.2,.42,dye(stoneC,1.25),i))
 m.loft([[.36,1.3],[.4,1.3]],24,'5a49b8',11);m.loft([[.405,.62],[.412,.6]],24,'efe6ff',-2);m.light(0,.9,0,7,1.1,'b59bff',.03)
 for(let i=0;i<5;i++){const a=i*2.4,q=.55+.5*chance(i);m.tube([[q*cos(a),.5+.5*chance(i,2),q*sin(a),.012],[q*cos(a+.2),.62+.5*chance(i,2),q*sin(a+.2),.035],[q*cos(a+.3),.74+.5*chance(i,2),q*sin(a+.3),.004]],'dccbff',-2,5)}
 for(let i=0;i<14;i++){const a=i*2.4,q=1.95+.9*chance(i,3);m.card(q*cos(a),.24,q*sin(a),.55,.48,i,0,0,i%3?18:19,i%3?'8f86c2':'e6c8ff',.5)}
}
// Lion on a stepped plinth. The brass sun behind it catches noon exactly.
function sunshrine(m,p,{w}){
 const a=w/2-.4,rock=dye(p.rock,1.1),tiers=[[a,1.05],[a*.76,2.05],[a*.52,3]]
 for(const [j,[r,y]] of tiers.entries()){
  const y0=j?tiers[j-1][1]:-.4
  for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{
   masonry(m,-r-.08,r+.08,y0,y-.22,r-.08,.16,rock,{high:.42,wide:.95,seed:i+j*5});stone(m,-r-.14,-.02,y-.22,y,r-.1,.3,dye(rock,1.18),i);stone(m,.02,r+.14,y-.22,y,r-.1,.3,dye(rock,1.18),i+1)
   for(let k=0;k<3-j;k++)if(i||j)m.at(T((k-(2-j)/2)*r*.62,(y0+y)/2-.1,r+.08),()=>{m.relief([[-.26,-.26],[.26,-.26],[.26,.26],[-.26,.26]].map(([x,q])=>[x,q,.02]),.05,p.cloth,15);for(let q=0;q<8;q++)m.at(Z(q*TAU/8),()=>m.relief([[-.045,.08,.05],[.045,.08,.05],[0,.22,.05]],.03,gilt,12))})
  })
  m.timber(0,y-.06,0,r*2,.12,r*2,dye(rock,1.08),4,.02)
 }
 for(let i=0;i<9;i++){const t=i/9;hewn(m,[[-.95,t*3+.1,a+1.0-t*(a*.48+1.0)],[.95,t*3+.1,a+1.0-t*(a*.48+1.0)]],.5,.36,dye(rock,1.12+.1*(i%2)),{tex:4,facing:[0,1,0],seed:i})}
 for(const s of sides){m.at(T(s*1.2,0,0),()=>{for(let i=0;i<5;i++){const t=(i+.5)/5;stone(m,-.2,.2,t*3-.42,t*3+.42,a+.86-t*(a*.48+1),.36,rock,i)}});m.at(T(s*1.22,.55,a+.78),()=>{m.loft([[0,.2],[.12,.3],[.24,.34],[.22,.24]],10,gilt,12);m.loft([[.16,.22],[.3,.12],[.62,.01]],9,'ffa033',-2)})}
 // The sun disc and its four carriers.
 m.at(T(0,3,-.75),()=>{hewn(m,[[0,0,0],[0,.6,0]],.6,.4,rock,{tex:4});m.at(T(0,2,0),()=>{for(const f of [0,PI])m.at(Y(f),()=>{sheet(m,Array.from({length:24},(_,i)=>[1.05*cos(i*TAU/24),1.05*sin(i*TAU/24),.07]),[0,0,1],gilt,12,.6);for(let i=0;i<16;i++)m.at(Z(i*TAU/16),()=>m.relief([[-.14,1.08,.06],[.14,1.08,.06],[.03*(i%2),i%2?1.48:1.72,.04]],.06,i%2?'d08a2c':gilt,12));for(let i=0;i<8;i++)m.at(Z(i*TAU/8+.2),()=>m.tube([[0,.34,.1,.03],[.12,.62,.11,.03],[0,.9,.1,.02]],'b8561f',12,5))});gem(m,0,0,.1,.27,'ff9a3a',1.05)});m.light(0,2,1,6.5,.8,'ffbb5c',.02)})
 m.at(T(0,3,.2),()=>lion(m))
 for(const s of sides)for(const k of sides)m.at(T(s*a*.86,1.05,k*a*.86),()=>{m.loft([[0,.26],[.1,.22],[.2,.14],[1.05,.11],[1.15,.2],[1.25,.22]],8,rock,4);gem(m,0,1.46,0,.17,k>0?'4fc3c9':'ffb648',1.5)})
}
function lion(m){
 const c='dba049'
 m.loft([[0,.62,.98],[.12,.66,1.02],[.2,.6,.95]],4,'c8a06c',4,{phase:PI/4,power:1,smooth:false})
 m.at(T(0,.16,0),()=>{
  m.tube([[0,.34,-.62,.27],[0,.4,-.25,.27],[0,.44,.12,.3],[0,.58,.34,.27]],c,12,12,1.1);for(const s of sides){m.tube([[s*.24,.32,-.58,.2],[s*.36,.2,-.28,.17],[s*.36,.08,-.02,.09],[s*.36,.06,.18,.08]],c,12,8);m.tube([[s*.2,.4,.2,.14],[s*.24,.14,.38,.1],[s*.24,.08,.78,.085],[s*.24,.08,.92,.1]],c,12,8)}
  for(let i=0;i<14;i++){const a=i*TAU/14;m.tube([[.12*cos(a),.86+.12*sin(a),.42,.1],[.3*cos(a),.86+.3*sin(a),.36,.1],[.44*cos(a),.82+.42*sin(a),.18,.02]],dye(c,i%2?.78:.92),12,6)}
  m.loft([[.62,.1,.12,0,.5],[.72,.17,.2,0,.5],[.88,.2,.2,0,.48],[1.02,.17,.17,0,.44],[1.1,.06,.06,0,.42]],10,c,12);m.loft([[.68,.07,.07,0,.68],[.76,.1,.1,0,.68],[.85,.08,.07,0,.66]],8,dye(c,1.12),12);m.loft([[.82,.045,.03,0,.76],[.86,.05,.03,0,.76]],6,'5a3420',-17)
  for(const s of sides){m.loft([[.9,.022],[.94,.03],[.97,.012]].map(([y,r])=>[y,r,r,s*.085,.655]),6,'7fe8e2',-2);m.loft([[1.02,.05,.03],[1.12,.06,.03],[1.17,.02,.01]].map(([y,a,b])=>[y,a,b,s*.14,.42]),6,c,12)}
  m.tube([[0,.36,-.84,.05],[.25,.2,-.95,.045],[.5,.1,-.7,.04],[.55,.12,-.4,.04],[.52,.14,-.24,.08],[.5,.12,-.12,.01]],c,12,7)
 })
}
// Carved by someone who could not sleep. The owls approve.
function owlpost(m,p,{w}){
 const c='8a5b3a';m.loft([[-.4,.62],[.1,.56],[.3,.45],[4.9,.38],[5.1,.4]],14,c,7,{u:2,v:3})
 for(let i=0;i<6;i++)m.tube([[.5*cos(i*1.05),.35,.5*sin(i*1.05),.13],[.72*cos(i*1.05+.1),.08,.72*sin(i*1.05+.1),.1],[1.02*cos(i*1.05+.2),-.08,1.02*sin(i*1.05+.2),.03]],dye(c,.85),7,6)
 for(const [j,y] of [.55,2.1,3.6].entries()){const k=1-.09*j;m.at(chain(T(0,y,0),Y([.12,-.2,.1][j]),S(k)),()=>{
  for(let r=0;r<4;r++)for(let i=-2;i<=2;i++)m.at(chain(Y(i*.32+(r%2)*.16),T(0,.12+.19*r,.47-.01*r)),()=>m.relief([[-.1,.1],[-.1,0],[0,-.1],[.1,0],[.1,.1]].map(([a,b])=>[a,b,.04]),.05,dye(r%2?'c79a62':'a9774a',.9+.05*r),6))
  for(const s of sides){m.at(chain(T(s*.2,1.02,.42),Y(s*.3),X(PI/2)),()=>{m.loft([[0,.2],[.06,.21],[.09,.15]],14,'e8c890',6);m.loft([[.08,.12],[.13,.1]],12,['ffd257','7fe0d8','ffb14a'][j],-2);m.loft([[.12,.05],[.15,.04]],8,'221a1c',-17)});m.tube([[s*.3,1.2,.3,.07],[s*.42,1.45,.22,.055],[s*.46,1.68,.16,.006]],dye(c,1.2),6,6);m.at(chain(T(s*.44,.5,.1),Y(s*1.1),Z(-s*.08)),()=>{for(let q=0;q<4;q++)m.relief([[-.14,.35-.12*q,.02*q],[.14,.35-.12*q,.02*q],[.1,.05-.16*q,.02*q],[0,-.12-.16*q,.02*q],[-.1,.05-.16*q,.02*q]],.05,dye(['5b7f58','c9a25d','4a6f73','c9a25d'][q],.95),6)})}
  m.relief([[-.07,.96,.5],[.07,.96,.5],[0,.76,.6]],.1,gilt,12);hewn(m,[[-.42,1.26,.36],[0,1.12,.5],[.42,1.26,.36]],.12,.16,dye(c,1.2))})}
 cone(m,[[5,.95],[5.3,.62],[5.9,.26],[6.35,.05]],p,{wide:.38,high:.3});lamp(m,.72,4.55,.35,.7)
}
export const faith={stave,chapel,cloister,cell,moonwell,sunshrine,owlpost}
