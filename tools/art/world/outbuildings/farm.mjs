// Barns, pens and stores. Each keeps the marks of the work done in it.
import {local,sheet,boards,cover,gable,hipped,leanTo,planked,log,logpile,wheel,sack,crate,jar,hay,tool,ladder,wagon,cone,mouth,strawTone,
 hewn,stone,masonry,verge,chance,mix,crown,dye,fieldstone,lamp,flag,casement,sides,oak,walnut,honey,gilt,iron,linen,straw,cut,bark,moss,ember,tar,
 T,X,Y,Z,S,chain,TAU,PI} from './kit.mjs'
import {brace,drum,portal,quoins,chimney,panel} from '../masonry.mjs'
import {cask} from '../props.mjs'
const {sin,cos,abs,min,max,round,hypot}=Math
const red='9c3a2c',cream='f0dcb4'

// Four corner posts on pad stones, sills and a plate for the roof to sit on.
export function frame(m,w,d,h,c,{studs=2,size=.26,foot=true,bracing=true}={}){
 for(const s of sides)for(const k of sides){
  if(foot)stone(m,s*w/2-.3,s*w/2+.3,-.3,.2,k*d/2+.16,.14,'a9a29c',s+k)
  hewn(m,[[s*w/2,-.2,k*d/2],[s*w/2,h,k*d/2]],size,size,c,{seed:s+k*2})
 }
 for(const k of sides){
  hewn(m,[[-w/2-.18,h-.05,k*d/2],[w/2+.18,h-.05,k*d/2]],size,size,c)
  hewn(m,[[k*w/2,h-.05,-d/2-.18],[k*w/2,h-.05,d/2+.18]],size,size,c)
 }
 for(let i=0;i<4&&bracing;i++)m.at(Y(i*PI/2),()=>{
  const a=(i%2?d:w)/2,b=(i%2?w:d)/2
  for(const s of sides)brace(m,[s*a,h-1.05,b],[s*(a-.8),h-.12,b],size*.6,size*.6,c,.06*s)
  for(let j=1;j<studs;j++)hewn(m,[[a*(j/studs*2-1),0,b],[a*(j/studs*2-1),h,b]],size*.7,size*.7,c,{seed:j})
 })
}
function barn(m,p,{w,d}){
 const h=3.5,rise=4.35,paint=p.straw?red:p.icy?'4c6076':dye(p.cloth,1.06),trim=cream
 const W=w-1,D=d-1.1
 const roof=gable(m,{w:W,d:D,y:h,rise,fold:true,p,seed:4,over:.5,end:.5,scale:1.05,curl:1})
 for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{
  const a=(i%2?D:W)/2,b=(i%2?W:D)/2,front=i%2===0
  for(const [x0,x1] of i===0?[[-a,-1.62],[1.62,a]]:[[-a,a]]){
   masonry(m,x0-.08,x1+.08,-.4,.62,b,.2,p.rock,{high:.36,wide:.7,seed:i+x0})
   boards(m,x0,x1,.62,front?x=>roof.peak(x)-.06:h,b,paint,{seed:i+3,wide:.42})
  }
  if(i===0){
   boards(m,-1.62,1.62,3.12,x=>roof.peak(x)-.06,b,paint,{seed:7,wide:.4})
   sheet(m,[[-1.62,0,b-1.5],[1.62,0,b-1.5],[1.62,3.2,b-1.5],[-1.62,3.2,b-1.5]],[0,0,1],'33241d',6)
   for(const s of sides)sheet(m,[[s*1.62,0,b],[s*1.62,0,b-1.5],[s*1.62,3.2,b-1.5],[s*1.62,3.2,b]],[-s,0,0],'4a3426',6)
   sheet(m,[[-1.62,3.12,b],[1.62,3.12,b],[1.62,3.12,b-1.5],[-1.62,3.12,b-1.5]],[0,-1,0],'33241d',6)
   for(const s of sides)hewn(m,[[s*1.7,-.1,b+.1],[s*1.7,3.2,b+.1]],.24,.24,trim)
   hewn(m,[[-1.95,3.2,b+.1],[1.95,3.2,b+.1]],.28,.26,trim)
   hay(m,-.5,-.03,b-.75,2.1,1.75,1.5,2);hay(m,.95,-.03,b-.4,1.2,.62,1.1,5)
   // One leaf stands open against the wall, the other half way.
   m.at(chain(T(-1.62,0,b+.16),Y(-2.5),T(.8,0,0)),()=>doorLeaf(m,1.58,3.05,paint,trim))
   m.at(chain(T(1.62,0,b+.16),Y(2.83),T(-.8,0,0)),()=>doorLeaf(m,1.58,3.05,paint,trim))
  }else if(!front)for(const x of [-a*.5,a*.1,a*.66]){
   m.at(T(x,1.62,b+.07),()=>{sheet(m,[[-.42,0,.03],[.42,0,.03],[.42,.8,.03],[-.42,.8,.03]],[0,0,1],'3b2b28',-17)
    for(const s of sides){hewn(m,[[s*.45,-.08,.06],[s*.45,.88,.06]],.12,.12,trim);hewn(m,[[s*.42,.05,.08],[-s*.42,.76,.08]],.07,.05,trim)}
    for(const y of [-.03,.83])hewn(m,[[-.56,y,.06],[.56,y,.06]],.12,.14,trim)})
  }
  for(const s of sides)hewn(m,[[s*a,.5,b+.02],[s*a,h+.05,b+.02]],.25,.23,trim,{seed:i+s})
  if(front){
   hewn(m,[[-a,h+.02,b+.1],[a,h+.02,b+.1]],.2,.15,trim)
   for(const s of sides)hewn(m,[[s*a*.98,h+.1,b+.1],[s*a*.58,h+rise*.64,b+.1],[s*.1,h+rise*.93,b+.1]],.17,.12,trim,{facing:[0,0,1]})
  }
 })
 // Hay hood, hoist and the last bale of the day on its way up.
 const b=D/2,y=h+rise
 m.at(T(0,h+1.05,b+.08),()=>{
  sheet(m,[[-.62,0,.05],[.62,0,.05],[.62,1.35,.05],[0,1.85,.05],[-.62,1.35,.05]],[0,0,1],'33241d',-17)
  hay(m,0,.02,.12,1.12,.78,.5,8)
  for(const s of sides)hewn(m,[[s*.68,-.06,.1],[s*.68,1.4,.1],[0,1.98,.1]],.15,.15,trim,{facing:[0,0,1]})
  hewn(m,[[-.85,-.06,.16],[.85,-.06,.16]],.16,.26,trim,{facing:[0,1,0]})
 })
 hewn(m,[[0,y-.32,b-.6],[0,y-.3,b+1.5]],.24,.24,oak)
 m.at(chain(T(0,y-.66,b+1.3),Y(PI/2)),()=>wheel(m,.2,{spokes:4,c:iron,rim:walnut,thick:.09}))
 for(const s of sides)m.tube([[s*.02,y-.7,b+1.3+s*.18,.018],[0,s>0?h+2.1:1.4,b+1.3+s*.18,.018]],'c9a56a',15,5)
 m.at(chain(T(0,h+1.55,b+1.48),Y(.5)),()=>{m.timber(0,0,0,.82,.56,.5,strawTone('ecbb58'),-14,.3);for(const x of [-.22,.22])m.timber(x,0,0,.05,.6,.54,'7a5636',15)})
 // A louvred lantern for the sparrows.
 m.at(T(0,y-.18,-D*.12),()=>{
  m.timber(0,.36,0,1,.86,1,trim,6)
  for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{for(let j=0;j<4;j++)hewn(m,[[-.38,.18+j*.17,.52],[.38,.18+j*.17,.52]],.13,.08,dye(paint,.9),{facing:[0,.6,1],ends:false})})
  hipped(m,{w:1,d:1,y:.78,rise:.86,over:.2,p:{...p,icy:false},scale:.45,finial:false})
  m.tube([[0,1.6,0,.04],[0,2.55,0,.02]],iron,13,6)
  m.relief([[-.6,2.3,0],[-.2,2.24,0],[.32,2.24,0],[.5,2.42,0],[.68,2.72,0],[.5,2.66,0],[.34,2.5,0],[0,2.56,0],[-.3,2.5,0],[-.62,2.62,0]],.05,gilt,12)
 })
 sack(m,2.35,0,b+.62,1.15,'d0b184',1);sack(m,2.82,0,b+.5,1.05,'c3a176',2)
 cask(m,-3.05,0,b+.62,1.05);tool(m,'fork',-2.62,b+.5,.22,-.08,1.55);tool(m,'rake',3.32,b+.55,.24,.06,1.7)
}
function doorLeaf(m,w,h,c,trim){
 boards(m,-w/2,w/2,.06,h,0,c,{wide:.38,seed:w,ragged:.03})
 sheet(m,[[-w/2,.06,0],[w/2,.06,0],[w/2,h,0],[-w/2,h,0]],[0,0,-1],dye(c,.6))
 for(const z of [.12,-.05]){
  for(const y of [.2,h*.52,h-.14])hewn(m,[[-w*.49,y,z],[w*.49,y,z]],.18,.07,trim,{facing:[0,0,1]})
  for(const s of sides)hewn(m,[[s*(w/2-.08),.08,z],[s*(w/2-.08),h,z]],.17,.07,trim,{facing:[0,0,1]})
  hewn(m,[[-w*.42,.3,z],[w*.42,h*.48,z]],.14,.06,trim,{facing:[0,0,1]});hewn(m,[[w*.42,h*.58,z],[-w*.42,h-.26,z]],.14,.06,trim,{facing:[0,0,1]})
 }
}
function shed(m,p,{w,d}){
 const W=w-.5,D=d-.7,h=2.05,seed=p.town.length
 const lean=.06*(seed%2?1:-1)
 m.at(new Float32Array([1,0,0,0,lean,1,0,0,0,0,1,0,0,0,0,1]),()=>{
  frame(m,W,D,h,p.post,{size:.2,bracing:false})
  for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{
   const a=(i%2?D:W)/2,b=(i%2?W:D)/2
   const top=x=>i===0?h:i===2?h+.95:h+.95*(.5+(i===1?1:-1)*x/D)
   if(i===0){boards(m,-a,-.62,0,h,b,p.plank,{seed});boards(m,.36,a,0,h,b,p.plank,{seed:seed+1});boards(m,-.62,.36,1.86,h,b,p.plank,{seed:seed+2})
    sheet(m,[[-.62,0,b-.3],[.36,0,b-.3],[.36,1.9,b-.3],[-.62,1.9,b-.3]],[0,0,1],'2f2320',-17)
    m.at(chain(T(-.62,0,b+.08),Y(-.85),T(.48,0,0)),()=>planked(m,.94,1.82,dye(p.plank,1.15),{seed}))
    casement(m,a-.5,.95,b+.06,.27,.34,p.style,p.light)
   }else{
    boards(m,-a,a,0,top,b,p.plank,{seed:seed+i*3,keep:.97})
    if(i===2)for(const [x,y] of [[-.6,.7],[.5,1.4]])m.at(chain(T(x,y,b+.13),Z(.09)),()=>boards(m,-.4,.4,-.24,.24,0,dye(cut,.8),{wide:.8,seed:x}))
   }
  })
  leanTo(m,{w:W,d:D,y:h+.1,rise:.95,p,seed,kind:p.straw?'straw':p.icy?'tile':'board'})
 })
 const f=D/2+.35
 tool(m,'spade',W/2+.02,f-.25,.16,.05,1.25);tool(m,'rake',W/2-.36,f-.22,.18,-.06,1.55);tool(m,'scythe',W/2-.12,f-.24,.12,.1,1.5)
 cask(m,-W/2+.12,0,f-.02,.88);jar(m,-W/2+.66,0,f+.14,.42,'b06a40');jar(m,-W/2+.92,0,f-.02,.34,'9c5b3b')
 hewn(m,[[W/2+.1,.05,-D/2+.1],[W/2+.16,.05,D/2-.1]],.12,.1,oak)
 for(let i=0;i<3;i++)m.at(chain(T(W/2+.2,.2+.15*i,-.1+.08*i),X(PI/2)),()=>log(m,[0,-.7,0],[0,.6,0],.085,{seed:i,n:7}))
}
function coop(m,p,{w,d}){
 const W=1.9,D=1.5,f=.78,h=1.12
 for(const s of sides)for(const k of sides)hewn(m,[[s*(W/2-.1),-.2,k*(D/2-.1)],[s*(W/2-.14),f+.04,k*(D/2-.14)]],.14,.14,p.post)
 for(let i=-2;i<=2;i++)hewn(m,[[i*W/5,f,-D/2-.1],[i*W/5,f,D/2+.3]],W/5-.02,.1,oak,{facing:[0,1,0]})
 m.at(T(0,f+.05,0),()=>{
  const roof=gable(m,{w:W,d:D,y:h,rise:.72,over:.26,end:.24,p,seed:3,scale:.5,kind:p.straw?'straw':undefined})
  const paint=p.straw?'c9663c':dye(p.cloth,1.1)
  for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{
   const a=(i%2?D:W)/2,b=(i%2?W:D)/2
   boards(m,-a,a,0,i%2?h:x=>roof.peak(x),b,i%2?dye(paint,.93):paint,{wide:.24,proud:.045,seed:i+5,ragged:.02})
   for(const s of sides)hewn(m,[[s*a,0,b+.02],[s*a,h,b+.02]],.11,.1,cream)
  })
  // Pop hole, with a warm heap of straw behind the sill.
  const hole=[[-.24,.04,D/2+.07],[.24,.04,D/2+.07],...Array.from({length:7},(_,i)=>[.24*cos(PI*i/6),.42+.24*sin(PI*i/6),D/2+.07])]
  m.at(T(-.36,0,0),()=>{sheet(m,hole,[0,0,1],'2c1f1d',-17);m.tube([[-.26,.02,D/2+.09,.04],...Array.from({length:9},(_,i)=>[-.26*cos(PI*i/8),.42+.26*sin(PI*i/8),D/2+.09,.045]),[.26,.02,D/2+.09,.04]],cream,6,5);hay(m,0,.02,D/2+.06,.42,.12,.26,4)})
  casement(m,.5,.42,D/2+.05,.2,.24,p.style,p.light)
  for(const s of [1]){
   m.at(chain(T(s*(W/2+.28),.18,0),Y(PI/2)),()=>{
    boards(m,-.62,.62,0,.5,.24,paint,{wide:.3,proud:.04});for(const k of sides)m.at(chain(T(k*.62,0,0),Y(k*PI/2)),()=>boards(m,-.24,.24,0,.56,0,paint,{wide:.24,proud:.04}))
    m.at(chain(T(0,.6,.02),X(.3)),()=>m.timber(0,.03,0,1.42,.07,.72,p.plank,6))
    for(const x of [-.3,.3])hay(m,x,.42,.02,.36,.14,.3,x)
   })
  }
 })
 m.at(T(-.36,0,D/2+.24),()=>{
  hewn(m,[[0,f+.02,0],[0,.02,1.25]],.42,.06,oak,{facing:[0,1,0]})
  for(let i=1;i<7;i++){const t=i/7;hewn(m,[[-.2,mix(f+.02,.02,t)+.05,1.25*t],[.2,mix(f+.02,.02,t)+.05,1.25*t]],.05,.05,cut)}
 })
 hen(m,.72,0,D/2+.8,.7,'e9d9bd');hen(m,-1.05,0,D/2+1.02,-1.9,'9c5530');hen(m,.05,f+.05,D/2+.2,.4,'d8c3a0',.8)
 m.loft([[0,.26,.17],[.12,.3,.2],[.14,.24,.15],[.06,.22,.13]].map(([y,a,b])=>[y,a,b,.98,D/2+.42]),10,oak,6,{power:.5})
}
// Round-breasted, tail up, weight over the front toes.
export function hen(m,x,y,z,turn,c='e9d9bd',k=1){
 m.at(chain(T(x,y,z),Y(turn),S(.92*k)),()=>{
  m.loft([[.11,.04,.05,0,.02],[.16,.1,.14,0,0],[.25,.135,.2,0,0],[.33,.12,.19,0,.01],[.4,.08,.11,0,.09],[.48,.052,.056,0,.14],[.55,.05,.056,0,.16],[.61,.02,.025,0,.155]],10,c,14,{shade:(c,j)=>dye(c,[.62,.72,.95,1.1,1.08,1.1,1.15,1.1][j])})
  for(let i=-2;i<=2;i++)m.tube([[i*.018,.33,-.12,.04],[i*.04,.47,-.25,.036],[i*.055,.5-.03*abs(i),-.34,.006]],dye(c,.72+.1*abs(i)),14,5)
  for(const s of sides){m.loft([[.2,.012,.05],[.25,.03,.12],[.33,.03,.11],[.37,.01,.05]].map(([y,a,b])=>[y,a,b,s*.125,-.02]),7,dye(c,.8),14);m.tube([[s*.05,.14,.02,.014],[s*.05,.02,.03,.011],[s*.055,.008,.1,.007]],'d6963c',-17,5)}
  m.tube([[0,.555,.21,.022],[0,.54,.265,.003]],'e0a040',-17,5)
  for(let i=0;i<3;i++)m.tube([[0,.6,.18-.03*i,.017],[0,.655-.01*i,.175-.035*i,.008]],'c53a30',14,5)
  m.tube([[0,.52,.2,.018],[0,.47,.215,.008]],'c53a30',14,5)
 })
}
function woodshed(m,p,{w,d}){
 const W=w-.5,D=d-.6,h=1.95
 frame(m,W,D,h,p.post,{size:.19,studs:1,bracing:false})
 for(const s of sides)hewn(m,[[s*W/6,-.1,D/2],[s*W/6,h,D/2]],.18,.18,p.post,{seed:s})
 boards(m,-W/2,W/2,0,h+.55,-D/2,p.plank,{seed:3});m.at(chain(T(0,0,-D/2),Y(PI)),()=>boards(m,-W/2,W/2,0,h+.55,.02,p.plank,{seed:6,keep:.96}))
 for(const s of sides)m.at(chain(T(s*W/2,0,0),Y(s*PI/2)),()=>boards(m,-D/2,D/2,0,x=>h+.55*(.5+s*x/D),0,p.plank,{seed:9+s,keep:.8,back:false}))
 leanTo(m,{w:W,d:D,y:h+.08,rise:.62,p,seed:5,kind:p.icy?'tile':'board'})
 for(const [i,x] of [-W/3,0,W/3].entries())m.at(T(x,.08,.02),()=>logpile(m,W/3-.24,[1.55,1.7,1.05][i],D-.16,{seed:i*7,r:.125}))
 for(const s of sides)hewn(m,[[-W/2,.06,s*(D/2-.18)],[W/2,.06,s*(D/2-.18)]],.12,.12,oak)
 log(m,[W/2-.55,0,D/2+.72],[W/2-.55,.52,D/2+.72],.27,{n:10,seed:8})
 m.at(chain(T(W/2-.52,.5,D/2+.72),Z(-.55),Y(.7)),()=>axe(m))
 for(let i=0;i<5;i++){const a=i*2.1;log(m,[W/2-.7+.62*cos(a)-.2,.09,D/2+.75+.4*sin(a)],[W/2-.7+.62*cos(a)+.2,.1,D/2+.86+.4*sin(a)],.085,{n:6,seed:i})}
}
export function axe(m){
 hewn(m,[[0,-.05,0],[.03,.42,0],[0,.86,0]],.05,.065,'a8764c')
 m.relief([[-.05,-.07,.03],[.05,-.07,.03],[.2,-.14,.03],[.24,.02,.03],[.2,.16,.03],[.05,.08,.03],[-.05,.08,.03]],.06,'9a9ca8',13)
}
function cartshed(m,p,{w,d}){
 const W=w-.8,D=d-1,h=2.72
 // The ridge runs across the bays, so build it turned a quarter.
 let roof
 m.at(Y(PI/2),()=>{roof=gable(m,{w:D,d:W,y:h,rise:1.75,p,seed:6,over:.5})})
 for(let i=0;i<4;i++){
  const x=(i/3-.5)*W
  stone(m,x-.3,x+.3,-.3,.3,D/2+.18,.16,p.rock,i)
  hewn(m,[[x,.1,D/2],[x,h,D/2]],.27,.27,p.post,{seed:i})
  for(const s of sides)if(abs(x+s*.8)<W/2+.1)brace(m,[x,h-1.05,D/2],[x+s*.84,h-.1,D/2],.17,.18,p.post,-.1*s)
  hewn(m,[[x,h-.02,-D/2],[x,h-.02,D/2]],.2,.22,p.post)
 }
 hewn(m,[[-W/2-.2,h-.05,D/2],[W/2+.2,h-.05,D/2]],.27,.27,p.post)
 for(const k of [0,PI])m.at(chain(T(0,0,-D/2),Y(k)),()=>boards(m,-W/2,W/2,.4,h,k?.02:0,p.plank,{seed:k+3,keep:k?.98:1,back:!!k}))
 for(const s of sides)m.at(chain(T(s*W/2,0,0),Y(s*PI/2)),()=>{
  masonry(m,-D/2,D/2,-.4,.95,0,.18,p.rock,{seed:s+2})
  boards(m,-D/2,D/2,.95,x=>roof.peak(x)-.05,0,p.plank,{seed:s+5})
  m.at(Y(PI),()=>{boards(m,-D/2,D/2,.95,x=>roof.peak(x)-.1,.02,dye(p.plank,.8),{seed:s+8,back:false});masonry(m,-D/2,D/2,-.4,.95,0,.1,dye(p.rock,.8),{seed:s})})
 })
 m.at(chain(T(-W/3,0,-.35),Y(.06)),()=>wagon(m,{body:p.straw?'38618c':p.cloth,trim:'d99a3a',load:2}))
 m.at(chain(T(W/3-.1,0,-D/2+.62)),()=>{hay(m,0,0,.2,1.7,1.3,1.5,6)})
 m.at(chain(T(.05,.62,-D/2+.42),X(-.18)),()=>wheel(m,.62,{c:'b7512f'}))
 plough(m,W/3+.05,.95);cask(m,.62,0,-D/2+.55);lamp(m,W/6,h-.62,D/2+.12,.8)
}
function plough(m,x,z){
 m.at(chain(T(x,0,z),Y(.5)),()=>{
  hewn(m,[[0,.35,1.15],[0,.5,.2],[0,.42,-.6]],.12,.13,oak)
  for(const s of sides)hewn(m,[[0,.42,-.3],[s*.24,.62,-.95],[s*.3,.92,-1.35]],.07,.07,oak)
  m.relief([[0,.02,.04],[.3,.06,.04],[.38,.3,.04],[.1,.42,.04],[-.06,.34,.04]],.05,'8b8d99',13)
  m.at(chain(T(0,.24,1),Y(PI/2)),()=>wheel(m,.24,{spokes:5,c:oak,rim:walnut,thick:.07}))
 })
}
function granary(m,p,{w,d}){
 const W=w-.9,f=.92,h=2.15
 // Mushroom stones. No rat has ever solved the overhang.
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  if(!i&&!j)continue
  const x=i*(W/2-.2),z=j*(W/2-.2)
  m.loft([[-.2,.27],[.05,.24],[.52,.14],[.55,.33],[.62,.36],[.74,.29],[.8,.14]].map(([y,r])=>[y,r,r,x,z]),9,'b5ada2',4,{shade:(c,k)=>dye(c,(.75+k*.06)*(.9+.2*chance(i,j)))})
 }
 for(let i=0;i<4;i++)hewn(m,[[-W/2-.18,f-.06,(i/3-.5)*W],[W/2+.18,f-.06,(i/3-.5)*W]],.2,.18,p.post)
 m.at(T(0,f,0),()=>{
  for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{
   panel(m,-W/2,W/2,0,h,W/2,p.plaster,5,{ground:-.4,sky:h+.1})
   sheet(m,[[-W/2,0,W/2],[W/2,0,W/2],[W/2,0,0],[-W/2,0,0]],[0,-1,0],dye(p.post,.6))
   for(const y of [.05,h*.52,h-.06])hewn(m,[[-W/2-.08,y,W/2+.04],[W/2+.08,y,W/2+.04]],.2,.18,p.post)
   for(const s of sides){hewn(m,[[s*W/2,0,W/2],[s*W/2,h,W/2]],.24,.24,p.post);if(i)brace(m,[s*W*.44,.12,W/2+.04],[s*W*.08,h*.5,W/2+.04],.15,.14,p.post,s*.1)}
   if(i%2)for(let k=-1;k<=1;k++)m.timber(k*.3,h*.76,W/2+.07,.18,.3,.03,'33241d',-17)
  })
  m.at(T(0,.08,W/2+.07),()=>planked(m,.86,1.72,dye(p.plank,1.15),{seed:3}))
  hipped(m,{w:W,d:W,y:h,rise:2.35,over:.62,p,seed:3,kick:.42})
 })
 for(let i=0;i<4;i++)hewn(m,[[-.46,.22+.21*i,W/2+1.2-.3*i],[.46,.22+.21*i,W/2+1.2-.3*i]],.32,.1,oak,{facing:[0,1,0],seed:i})
 for(const s of sides)hewn(m,[[s*.44,.02,W/2+1.4],[s*.44,f,W/2+.14]],.1,.2,oak)
 sack(m,1.05,0,W/2+.6,1.1,'d0b184',4);sack(m,1.35,0,W/2+.18,1,'bf9d72',5)
}
function dovecote(m,p,{w}){
 const r=w/2-.42,h=5.7
 m.loft([[-.6,r],[.6,r],[.8,r-.14],[h,r-.26],[h+.02,r-.02]],16,dye(p.plaster,.9),p.style==='fort'?4:5,{u:4,v:3,shade:(c,j)=>dye(c,[.7,.72,.96,.82,.7][j])})
 const wall=y=>y<.7?r:mix(r-.14,r-.26,(y-.8)/(h-.8))
 drum(m,wall,-.4,.72,p.rock,{high:.38,wide:.7,proud:.14});drum(m,wall,.95,h-.2,p.rock,{high:.36,wide:.6,proud:.055,keep:.16,seed:4})
 for(let j=0;j<3;j++){
  const y=2.5+j*1.08
  m.loft([[y-.13,wall(y)+.01],[y-.08,wall(y)+.27],[y-.02,wall(y)+.29],[y,wall(y)+.02]],16,'c9b9a4',4)
  for(let i=0;i<9;i++)m.at(chain(Y((i+j*.5)*TAU/9),T(0,y,wall(y+.3)-.03)),()=>{
   sheet(m,[[-.17,.02,.09],[.17,.02,.09],...Array.from({length:7},(_,k)=>[.17*cos(PI*k/6),.34+.17*sin(PI*k/6),.09])],[0,0,1],'2b2433',-17)
   m.tube([[-.2,.02,.1,.04],...Array.from({length:7},(_,k)=>[-.2*cos(PI*k/6),.34+.2*sin(PI*k/6),.1,.045]),[.2,.02,.1,.04]],'e0cfb4',4,5)
   if(chance(i,j,3)>.66)m.at(T(.02,.02,.26),()=>dove(m,chance(i,j)*2-1))
  })
 }
 portal(m,.52,1.35,r-.06,p.rock,p.plank)
 cone(m,[[h,r+.42],[h+.35,r+.05],[h+1.15,r*.62],[h+1.7,r*.42]],p,{wide:.52,high:.42})
 m.at(T(0,h+1.62,0),()=>{
  for(let i=0;i<6;i++)m.at(Y(i*PI/3),()=>hewn(m,[[0,0,.6],[0,.78,.6]],.1,.1,p.post))
  cone(m,[[.72,.92],[.95,.6],[1.5,.2],[1.9,.05]],p,{wide:.36,high:.3})
  m.loft([[1.86,.06],[1.96,.12],[2.06,.05],[2.5,.01]],8,gilt,12)
 })
 dove(m,0);for(const [a,q] of [[.5,.3],[2.9,1.7],[4.4,-1]])m.at(chain(Y(a),T(0,h+.3,r+.2)),()=>dove(m,q))
}
export function dove(m,turn,c='f2eee6'){
 m.at(chain(Y(turn),S(.8)),()=>{
  m.loft([[.05,.03,.05],[.1,.075,.13],[.18,.08,.14],[.25,.05,.08,0,.06],[.32,.038,.042,0,.1],[.37,.036,.042,0,.11],[.4,.012,.014,0,.11]],9,c,14)
  m.relief([[-.05,.16,-.1],[.05,.16,-.1],[.07,.1,-.32],[-.07,.1,-.32]],.02,dye(c,.8),14)
  for(const s of sides)m.tube([[s*.07,.2,.06,.02],[s*.085,.17,-.08,.045],[s*.04,.13,-.24,.006]],dye(c,.85),14,5)
  m.tube([[0,.345,.14,.014],[0,.335,.185,.002]],'d78f45',-17,4)
 })
}
function rick(m,p,{w}){
 const r=w/2-.45,seed=p.town.length
 const warp=([x,y,z],a,j)=>[x*(1+.05*sin(a*3+seed)+.03*sin(a*11+j*2)),y+.05*sin(a*5+j),z*(1+.05*cos(a*2+seed)+.03*cos(a*9+j))]
 m.loft([[0,r*.9],[.35,r*.98],[1.05,r*1.03],[1.3,r*1.16],[1.36,r*1.14]],18,strawTone('e6b454'),-14,{warp,u:5,v:1.6,shade:(c,j)=>dye(c,[.62,.86,1,.72,.7][j])})
 m.loft([[1.24,r*1.12],[1.34,r*1.2],[1.9,r*.86],[2.35,r*.46],[2.62,r*.17],[2.72,.05]],18,strawTone('d6a146'),-14,{warp,u:5,v:1.8,shade:(c,j)=>dye(c,[.7,1.08,1.02,1,1.06,1][j])})
 for(let i=0;i<34;i++){const a=i*2.4,q=.6+.7*chance(i,seed);m.tube([[r*1.04*cos(a),q,r*1.04*sin(a),.03],[r*1.17*cos(a+.05),q-.05,r*1.17*sin(a+.05),.024],[r*1.24*cos(a+.1),q-.22,r*1.24*sin(a+.1),.004]],strawTone('eabb60'),-14,4)}
 m.tube([[0,2.6,0,.05],[.02,3.2,.02,.035]],oak,6,6)
 for(let i=0;i<4;i++)m.at(Y(i*PI/2+.4),()=>{m.tube([[0,2.55,.2,.02],[0,1.95,r*.84,.022],[0,1.38,r*1.21,.02],[0,1.0,r*1.24,.02]],'8a5a34',15,4);stone(m,-.1,.1,.78,1.02,r*1.2,.1,'8f8a86',i)})
 ladder(m,[r*.1,0,r*1.62],[r*.1,2.1,r*.86],.46);tool(m,'fork',-r*.62,r*1.28,.32,.1,1.6)
 hay(m,r*.82,0,r*.98,.9,.3,.7,3)
}
function wellhouse(m,p,{w}){
 const r=.86
 m.loft([[-.3,r],[.75,r*.94],[.78,r*.7],[.2,r*.66]],16,dye(p.rock,.5),4,{cap:false})
 drum(m,()=>r,-.3,.64,p.rock,{high:.31,wide:.52,proud:.13,seed:p.town.length})
 for(let i=0;i<9;i++)m.at(Y(i*TAU/9),()=>stone(m,-.32,.32,.64,.84,r-.12,.32,dye(p.rock,1.14),i))
 m.loft([[.34,r*.66],[.36,r*.66]],16,'2f6d86',11)
 for(const s of sides){
  hewn(m,[[s*(r+.12),-.2,0],[s*(r+.06),2.2,0]],.19,.19,p.post,{seed:s})
  brace(m,[s*(r+.08),1.5,0],[s*(r-.5),2.12,0],.12,.12,p.post,.08*s)
 }
 m.at(chain(T(0,2.18,0),Y(PI/2)),()=>gable(m,{w:1.7,d:2.1,y:0,rise:.95,over:.3,end:.24,p,seed:2,scale:.55}))
 m.tube([[-r-.16,1.52,0,.075],[r+.16,1.52,0,.075]],oak,6,8)
 m.at(chain(T(-.02,1.52,0),Y(PI/2)),()=>{for(let i=-4;i<=4;i++)m.loop(0,0,i*.05,.095,.024,'c9a56a',15,8)})
 m.tube([[r+.16,1.52,0,.026],[r+.32,1.52,0,.026],[r+.32,1.2,.05,.026],[r+.5,1.2,.05,.03]],iron,13,6)
 m.tube([[.05,1.5,.09,.02],[.04,1.02,.08,.02]],'c9a56a',15,5)
 m.at(T(.04,.68,.08),()=>{m.loft([[0,.13],[.27,.17]],10,oak,6);for(const y of [.05,.2])m.loft([[y,.14+y*.13],[y+.04,.145+y*.13]],10,iron,13,{cap:false});m.tube([[-.16,.25,0,.012],[0,.36,0,.012],[.16,.25,0,.012]],iron,13,4)})
 jar(m,-r-.28,0,.62,.56,'a75f3c');m.loft([[0,.16],[.24,.2]].map(([y,q])=>[y,q,q,r+.32,.72]),10,oak,6)
}

const crops={cross:'sunflower',penny:'cabbage',tide:'beans',lantern:'cabbage',rookery:'beans',crown:'wheat',rose:'cabbage',chord:'lavender',veil:'lavender',
 moss:'pumpkin',fox:'pumpkin',wren:'cabbage',arbor:'lavender',reed:'beans',silk:'pepper',lion:'pepper',brass:'pepper',haven:'pumpkin'}
function plot(m,p,{w,d}){
 const W=w-.3,D=d-.3,crop=crops[p.town]||'cabbage'
 // Woven hazel hurdles with a gap where the gate is hooked back.
 for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{
  const a=(i%2?D:W)/2,b=(i%2?W:D)/2
  for(const [x0,x1] of i===0?[[-a,-.55],[.55,a]]:[[-a,a]]){
   const n=max(2,round((x1-x0)/.62))
   for(let j=0;j<=n;j++){const x=mix(x0,x1,j/n);hewn(m,[[x,-.15,b],[x+.02*sin(j*4),.82+.12*chance(j,i,p.town.length),b]],.085,.085,dye(bark,1.15),{seed:j})}
   for(let k=0;k<5;k++)m.tube(Array.from({length:n*2+1},(_,j)=>[mix(x0,x1,j/n/2),.14+k*.125+.02*sin(j*2+k),b+(j%2?0:((j/2+k)%2?.07:-.07)),.034]),dye('9a7148',.8+.09*k),7,5,.8)
  }
 })
 m.at(chain(T(.55,0,D/2),Y(-1.9),T(.5,0,0)),()=>{for(const y of [.2,.62])hewn(m,[[-.5,y,0],[.5,y,0]],.08,.05,oak);for(const x of [-.45,0,.45])hewn(m,[[x,.06,.03],[x,.8,.03]],.08,.05,oak);hewn(m,[[-.44,.22,.05],[.44,.6,.05]],.07,.04,oak)})
 const rows=4
 for(let i=0;i<rows;i++){
  const x=(i-(rows-1)/2)*(W-1)/(rows-1)
  m.tube(Array.from({length:7},(_,j)=>[x+.04*sin(j*2+i),.0,(j/6-.5)*(D-1),j%6?.24:.12]),'6b4427',1,8,.6)
  const n=round((D-1.1)/({cabbage:.62,pumpkin:.95,sunflower:.62,wheat:.3,lavender:.5,beans:1,pepper:.6}[crop]))
  for(let j=0;j<=n;j++)m.at(chain(T(x+.06*sin(j*5+i),.1,(j/n-.5)*(D-1.2)),Y(j*2.4+i)),()=>plant(m,crop,.86+.3*chance(i,j,7),i*9+j))
 }
 if(['cross','penny','crown','moss','fox','haven'].includes(p.town))scarecrow(m,0,-.1,p)
 else{m.loft([[0,.17],[.3,.22]].map(([y,r])=>[y,r,r,.2,D/2-.55]),10,'8d8c96',13);tool(m,'spade',-.32,D/2-.4,.02,.1,1.1)}
}
function plant(m,crop,k,seed){
 const leaf='6f9c3a'
 m.at(S(k),()=>{
  if(crop==='cabbage'){
   for(let i=0;i<9;i++)m.at(chain(Y(i*2.4),X(.2+i*.09)),()=>{const r=.17+.012*(9-i)
    sheet(m,[[-.03,.02,.03],[-r*.8,.16,r*.75],[-r*.5,.27,r*1.1],[r*.5,.27,r*1.1],[r*.8,.16,r*.75],[.03,.02,.03]],[0,.5,1],dye(i%2?'8fb04f':'a9c569',.7+.045*i),15,.8)})
   m.loft([[.03,.08],[.12,.15],[.22,.14],[.28,.05]],8,'bcd483',15)
  }else if(crop==='pumpkin'){
   const r=.2
   m.loft([[0,r*.5],[r*.3,r*.95],[r*.8,r*1.05],[r*1.25,r*.8],[r*1.42,r*.3],[r*1.36,.03]],14,'d97a22',-17,{warp:([x,y,z],a)=>{const g=1-.1*abs(sin(a*3.5));return [x*g,y,z*g]},shade:(c,j,i)=>dye(c,(i%2?.86:1.08)*(.7+j*.08))})
   m.tube([[0,r*1.3,0,.032],[.03,r*1.62,.02,.024],[.09,r*1.75,.03,.02]],'5f6b2c',7,5)
   m.tube([[0,.05,0,.02],[.3,.09,.1,.017],[.5,.05,.32,.008]],leaf,15,4)
   for(let i=0;i<3;i++)m.card(.26*cos(i*2.1),.2,.26*sin(i*2.1),.5,.42,i,.9,0,18,'8fc255',.3)
  }else if(crop==='sunflower'){
   const h=1.25+.3*chance(seed)
   m.tube([[0,0,0,.028],[.02,h*.5,.01,.024],[0,h,.02,.02]],leaf,15,5)
   for(let i=0;i<4;i++)m.at(chain(Y(i*1.7),T(0,.3+.22*i,0)),()=>sheet(m,[[0,0,.02],[-.1,.09,.17],[0,.03,.38],[.1,.09,.17]],[0,1,.2],dye(leaf,.9+.1*i),15))
   m.at(chain(T(0,h,.06),X(.35)),()=>{for(let i=0;i<13;i++)m.at(Z(i*TAU/13),()=>sheet(m,[[-.04,.09,0],[0,.27,.02+.01*(i%2)],[.04,.09,0]],[0,0,1],i%2?'f3b51e':'e79a15',15));m.at(X(PI/2),()=>m.loft([[-.02,.12],[.03,.12],[.05,.05]],10,'5a3218',-17))})
  }else if(crop==='wheat')for(let i=0;i<3;i++)m.at(chain(Y(i*2),Z(.05)),()=>m.card(.05*i,.44,.04*i,.62,.95,i,0,0,18,'f2c65a',.8))
  else if(crop==='lavender'){for(let i=0;i<9;i++){const a=i*2.4,r=.05+.02*i;m.tube([[r*.3*cos(a),0,r*.3*sin(a),.012],[r*cos(a),.36,r*sin(a),.01],[r*1.35*cos(a),.44,r*1.35*sin(a),.032],[r*1.55*cos(a),.6,r*1.55*sin(a),.006]],i%3===0?'7d8f58':i%2?'9a6fd0':'7f58bd',15,4)}
   m.card(0,.16,0,.5,.34,0,0,0,18,'8ea86a',.4)}
  else if(crop==='beans'){
   for(let i=0;i<3;i++)m.at(Y(i*TAU/3),()=>hewn(m,[[0,0,.3],[0,1.5,.02],[0,1.75,-.05]],.035,.035,oak,{ends:false}))
   for(let i=0;i<9;i++){const t=i/9,a=i*2.2,r=.3*(1-t*.8);m.card(r*cos(a),.2+1.25*t,r*sin(a),.42,.38,a,.4,0,16,i%2?'78a83c':'93bd52',.4)}
   for(let i=0;i<4;i++)m.tube([[.2*cos(i*2),.75+.12*i,.2*sin(i*2),.02],[.22*cos(i*2),.55+.12*i,.22*sin(i*2),.014]],'b9402e',15,4)
  }else{
   m.card(0,.3,0,.62,.6,0,0,0,16,'5f9440',.4);m.card(0,.3,0,.6,.58,1.57,0,0,16,'71a64b',.4)
   for(let i=0;i<4;i++)m.tube([[.17*cos(i*1.7),.36+.05*i,.17*sin(i*1.7),.034],[.2*cos(i*1.7),.24+.05*i,.2*sin(i*1.7),.022],[.19*cos(i*1.7),.17+.05*i,.21*sin(i*1.7),.004]],i%2?'d63a26':'f0a31f',-17,5)
  }
 })
}
function scarecrow(m,x,z,p){
 m.at(chain(T(x,0,z),Y(.35),Z(.05)),()=>{
  hewn(m,[[0,0,0],[0,1.95,0]],.08,.08,oak);hewn(m,[[-.72,1.4,0],[.72,1.5,0]],.06,.06,oak)
  m.loft([[.78,.3,.2],[.95,.27,.17],[1.3,.25,.16],[1.52,.21,.13],[1.58,.09,.08]],10,p.cloth,15,{warp:([a,b,c],t)=>[a,b+(b<.9?.07*sin(t*5):0),c]})
  for(const s of sides){m.tube([[s*.18,1.47,0,.1],[s*.45,1.44,0,.085],[s*.62,1.4,.01,.1]],p.cloth,15,7);for(let i=0;i<4;i++)m.tube([[s*.62,1.43,0,.02],[s*.8,1.38-.07*i+.08,.05*(i-1.5),.004]],'d9a94e',-14,4)}
  m.loft([[1.56,.08],[1.64,.14],[1.8,.165],[1.94,.12],[1.99,.04]],10,'d8b888',15)
  for(const s of sides)m.loft([[1.8,.02,.012],[1.84,.02,.012]].map(([y,a,b])=>[y,a,b,s*.06,.16]),6,'2b1e1c',-17)
  m.tube([[-.07,1.72,.15,.01],[0,1.69,.165,.01],[.07,1.72,.15,.01]],'2b1e1c',-17,4)
  m.loft([[1.9,.34,.33],[1.94,.35,.34],[1.96,.18],[2.12,.14],[2.24,.03]],12,strawTone('d8a244'),-14,{warp:([a,b,c],t)=>[a,b+(b<1.95?.05*sin(t*2):0),c]})
 })
}
function smokehouse(m,p,{w}){
 const W=w-1.05,h=3.3,c=dye(tar,1.35)
 masonry(m,-W/2-.1,W/2+.1,-.3,.6,W/2,.16,p.rock,{seed:1});for(const k of [1,2,3])m.at(Y(k*PI/2),()=>masonry(m,-W/2-.1,W/2+.1,-.3,.6,W/2,.16,p.rock,{seed:k*5}))
 for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{
  boards(m,-W/2,W/2,.6,h,W/2,c,{wide:.27,seed:i*3+2})
  for(const s of sides)hewn(m,[[s*W/2,.5,W/2],[s*W/2,h,W/2]],.17,.17,p.post)
  hewn(m,[[-W/2,h-.04,W/2],[W/2,h-.04,W/2]],.18,.18,p.post)
 })
 m.at(T(0,.35,W/2+.09),()=>planked(m,.78,1.62,p.plank,{seed:6}))
 hipped(m,{w:W,d:W,y:h,rise:1.05,over:.36,top:.42,p,seed:1,scale:.6,finial:false})
 // Smoke leaves through the louvres under a second, smaller roof.
 m.at(T(0,h+.98,0),()=>{
  for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{for(const s of sides)hewn(m,[[s*.4,0,.4],[s*.4,.62,.4]],.09,.09,p.post);for(let j=0;j<4;j++)hewn(m,[[-.38,.08+j*.15,.4],[.38,.08+j*.15,.4]],.12,.05,dye(c,1.2),{facing:[0,.7,1],ends:false})})
  hipped(m,{w:.86,d:.86,y:.6,rise:.74,over:.24,p,seed:9,scale:.42,finial:false})
 })
 // Split fish on tenterhooks beside the door.
 for(const s of sides){
  hewn(m,[[s*(W/2+.12),2.35,W/2],[s*(W/2+.12),2.4,W/2+.85]],.1,.1,p.post)
 }
 hewn(m,[[-W/2-.2,2.42,W/2+.72],[W/2+.2,2.42,W/2+.72]],.08,.08,oak)
 for(let i=0;i<7;i++)m.at(chain(T((i-3)*W/7,2.36,W/2+.72),Y(.2*sin(i*3))),()=>fish(m,.46+.08*chance(i),i%2?'c98a4e':'b9784a'))
 m.at(chain(T(W/2+.36,.02,-.1),Y(PI/2)),()=>logpile(m,1.15,.62,.5,{r:.1,seed:4}))
}
// Hangs head down from its tail, one side cut open to the smoke.
export function fish(m,l,c='a9b7c4'){
 m.loft([[-l,.012,.012],[-l*.93,.045,.03],[-l*.72,.09,.04],[-l*.45,.085,.036],[-l*.2,.04,.018],[-l*.1,.022,.012]],8,c,-17,{shade:(c,j,i)=>dye(c,i%8<4?1.12:.8)})
 for(const s of sides)sheet(m,[[0,-l*.13,0],[s*.09,.02,0],[s*.02,-.02,0]],[0,0,1],dye(c,.85),-17)
 for(const s of sides)sheet(m,[[0,-l*.13,0],[s*.09,.02,0],[s*.02,-.02,0]],[0,0,-1],dye(c,.7),-17)
 m.tube([[0,-.05,0,.008],[0,.06,0,.008]],iron,13,4)
}
function guardpost(m,p,{w,d}){
 const W=w-1.1,D=d-1.1,h=2.55
 for(let i=1;i<4;i++)m.at(Y(i*PI/2),()=>{
  const a=(i%2?D:W)/2,b=(i%2?W:D)/2
  masonry(m,-a-.12,a+.12,-.4,1.25,b,.2,p.rock,{seed:i,high:.38,wide:.72});stone(m,-a-.2,a+.2,1.25,1.42,b-.05,.32,dye(p.rock,1.15),i)
  m.at(chain(T(0,0,b),Y(PI)),()=>masonry(m,-a,a,-.2,1.3,-.02,.08,dye(p.rock,.8),{seed:i+7}))
 })
 for(const s of sides)masonry(m,s>0?W/2-.55:-W/2-.12,s>0?W/2+.12:-W/2+.55,-.4,1.35,D/2,.2,p.rock,{seed:s+3})
 frame(m,W,D,h,p.post,{size:.22,foot:false})
 hipped(m,{w:W,d:D,y:h,rise:1.7,over:.62,p,seed:2})
 for(const s of sides)flag(m,s*(W/2-.05),h-.1,D/2+.24,.62,1.5,p.cloth)
 // Spears, a drum and a kettle that never quite comes to the boil.
 hewn(m,[[-W/2+.2,.8,-D/2+.4],[W/2-.2,.8,-D/2+.4]],.09,.09,oak)
 for(let i=0;i<5;i++)m.at(chain(T(-W/2+.45+i*.32,0,-D/2+.55),X(-.09),Z(.03*sin(i*4))),()=>{hewn(m,[[0,0,0],[0,2.2,0]],.045,.045,'a8764c');m.loft([[2.16,.035,.02],[2.3,.075,.024],[2.6,.005,.004]],6,'b6b9c4',13)})
 m.at(T(W/2-.55,0,-.1),()=>{m.loft([[0,.3],[.1,.34],[.6,.34],[.68,.31]],14,p.cloth,15);m.loft([[.68,.33],[.71,.33]],14,'ead6ac',14);for(const y of [.08,.64])m.loft([[y-.03,.36],[y+.03,.36]],14,oak,6,{cap:false});for(let i=0;i<8;i++)m.at(Y(i*TAU/8),()=>m.tube([[-.13,.62,.35,.012],[0,.1,.35,.012],[.13,.62,.35,.012]],linen,15,4))})
 brazier(m,-W/2-.1,D/2+.95);lamp(m,0,h-.35,D/2-.1,.9);crate(m,W/2+.2,0,D/2+.75,.66,.5,.56,oak,.3)
}
export function brazier(m,x,z,k=1){
 m.at(chain(T(x,0,z),S(k)),()=>{
  for(let i=0;i<3;i++)m.at(Y(i*TAU/3),()=>m.tube([[0,.02,.34,.03],[0,.45,.14,.028],[0,.86,.3,.026]],iron,13,5))
  m.loft([[.62,.14],[.68,.28],[.86,.35],[.93,.36],[.9,.3],[.75,.22]],12,iron,13)
  m.loft([[.78,.24],[.88,.28],[.95,.1]],10,'e2571b',-2)
  for(let i=0;i<5;i++)m.tube([[.1*cos(i*2.4),.88,.1*sin(i*2.4),.08],[.13*cos(i*2.4),1.05+.05*i,.12*sin(i*2.4),.05],[.06*cos(i*2.4),1.22+.07*i,.06*sin(i*2.4),.004]],i%2?'ff8a26':'ffc04a',-2,5)
  m.light(0,1.15,0,6.2,1.15,'ff8a3a',.09)
 })
}
export const farm={barn,shed,coop,woodshed,cartshed,granary,dovecote,rick,wellhouse,plot,smokehouse,guardpost}
