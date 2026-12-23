// What the buried company left in its halls: carved founders, the dead in
// their shelves, wax that ran for two hundred years, banners, chains and
// roots. The figures are modelled in clay and cast in stone. Everything that
// stands in more than one place is made once and set down again.
import {Mesh,dye,stride} from '../render/mesh.mjs'
import {T,X,Y,Z,S,chain,point,TAU,PI,norm,add,sub,times} from '../render/math.mjs'
import {Clay,lay,noise,cloud,ball,egg,cone,rope,spun,plate,sections,brick,torus,set,rough,join} from '../render/clay.mjs'
import {brushed,hue,shade,burn,ramp,sat,wild,wax,bronze,husk} from '../models/wild/wardens/kit.mjs'
import {hewn,stone,chance,mix} from './masonry.mjs'
import {sides,iron,gilt,walnut} from './joinery.mjs'
const {sin,cos,abs,min,max,round,hypot,sqrt,exp,atan2}=Math

// Take the skin off a lump and leave it standing. It never moves.
export function cast(m,build,cell,paint){
 const c=new Clay(),from=m.v.length/stride
 build(c)
 lay(m,c.skin(cell),paint)
 for(let i=from;i<m.v.length/stride;i++)m.v[i*stride+12]=m.v[i*stride+13]=0
}
const kept=new Map()
export function stamp(m,name,make){
 if(!kept.has(name)){const q=new Mesh();make(q);kept.set(name,q)}
 const {v,idx}=kept.get(name),base=m.v.length/stride
 for(let i=0;i<v.length;i+=stride){
  const p=point(m.m,v.slice(i,i+3)),n=norm(point(m.m,v.slice(i+3,i+6),0))
  m.v.push(...p,...n,v[i+6],v[i+7],v[i+8]*m.tint[0],v[i+9]*m.tint[1],v[i+10]*m.tint[2],v[i+11],v[i+12],v[i+13])
 }
 for(const i of idx)m.idx.push(i+base)
}

// Stone that has stood in the damp: moss on what looks up, drips below.
export const carved=(base='7f7f8d',green=.5)=>p=>{
 const [x,y,z]=p.pos,[,ny]=p.normal
 if(p.tone==='shut')return [dye('16141c',1),husk]
 let c=brushed(p,base,'2b2936','b4b2bd',{wear:.7,deep:1.45,grain:.22,size:4.2,top:.2})
 const wet=ramp(.52,.74,cloud(x*2.1+3,y*1.1,z*2.1)*.7+.3*sat(ny)+.12*sat(.5-y))
 c=hue(c,shade('5f7046',.7+.5*p.open),wet*green)
 return [c,husk]
}
// The four founders. They stand in their niches with whatever they worked
// with, and every one of them looks at the floor.
const trades={
 hammer(c,o){
  c.add(rope([[0,.26,.50,.034],[0,1.22,.45,.030]]),o);c.add(set(T(0,.16,.51),brick(.215,.125,.125,.02)),{...o,k:.02})
  for(const s of sides)c.add(set(T(s*.15,.16,.51),brick(.018,.14,.14,.01)),{...o,k:.006})
 },
 spade(c,o){
  c.add(rope([[0,.45,.49,.030],[0,1.28,.44,.028]]),o)
  c.add(set(chain(T(0,.24,.50),X(-.05)),plate([[-.16,.22],[-.17,-.12],[-.10,-.22],[0,-.25],[.10,-.22],[.17,-.12],[.16,.22],[.04,.27],[-.04,.27]],.022,.008)),{...o,k:.015})
  c.add(set(chain(T(0,1.30,.44),Z(PI/2)),cone([0,-.11,0],[0,.11,0],.030,.030)),{...o,k:.02})
 },
 bell(c,o){
  c.add(set(T(0,1.06,.44),spun([[0,.17],[.05,.165],[.075,.12],[.09,.0],[.115,-.08],[.165,-.15],[.165,-.175],[.0,-.175]],.006)),{...o,k:.012})
  c.add(set(T(0,.95,.44),torus(.130,.012)),{...o,k:.006})
 },
 taper(c,o){
  c.add(rope([[0,.94,.44,.055],[0,1.60,.43,.044]]),o);c.add(set(T(0,.95,.44),spun([[0,.03],[.13,.045],[.15,.02],[.07,-.04],[.0,-.07]],.006)),{...o,k:.02})
 }
}
export function founder(m,trade,seed=0){
 stamp(m,'founder/'+trade,q=>cast(q,c=>{
  const o={tone:'',k:.03},fold=(x,y,z)=>{const a=atan2(x,z);return (.040*sat(1.35-y)+.008)*(cos(a*9+1.6*noise(x*2,y*1.3,z*2)+y*.7+seed)-.2)+.010*(noise(x*9,y*9,z*9)-.5)}
  c.add(rough(sections([[0,.45,.41,.36],[.2,.42,.37,.34],[.75,.335,.29,.28],[1.12,.315,.265,.27],[1.42,.385,.25,.27],[1.60,.35,.225,.25],[1.74,.17,.15,.17],[1.84,.12,.12,.13]]),fold,.05),o)
  // A mantle over the shoulders, with a heavy hem.
  c.add(rough(sections([[1.12,.455,.285,.31],[1.16,.45,.29,.31],[1.40,.415,.275,.30],[1.62,.33,.235,.26],[1.76,.18,.17,.19],[1.80,.12,.13,.14]]),(x,y,z)=>.020*(cos(atan2(x,z)*13+y*3)-.3)*sat(1.7-y),.04),{...o,k:.012})
  for(const s of sides){
   c.add(rope([[s*.36,1.46,.02,.115],[s*.44,1.17,.16,.115],[s*.15,1.13,.40,.105]],.03),{...o,k:.02})
   c.add(rough(cone([s*.36,1.12,.20],[s*.24,.84,.30],.115,.030),fold,.04),{...o,k:.05})
   c.add(egg(s*.07,trade==='bell'?.98:1.17,.455,.075,.055,.075),{...o,k:.02})
   for(let i=0;i<3;i++)c.add(cone([s*(.10-.035*i),(trade==='bell'?.99:1.19)-.012*i,.49],[s*(.045-.03*i),(trade==='bell'?.95:1.135)-.012*i,.525],.021,.017),{...o,k:.008})
  }
  // Hood, bowed. There is a face in there, if you go and look.
  c.add(rough(egg(0,1.96,.00,.215,.265,.235),(x,y,z)=>.012*cos(y*26+x*5),.03),{...o,k:.05})
  c.add(cone([0,2.08,-.08],[0,2.16,-.24],.13,.03),{...o,k:.08});c.add(rope([[-.16,1.74,.12,.05],[0,1.68,.20,.055],[.16,1.74,.12,.05]],.02),{...o,k:.05})
  c.carve(egg(0,1.915,.225,.128,.185,.125),{tone:'shut',k:.02})
  c.add(egg(0,1.93,.075,.108,.155,.105),{...o,k:.01});c.add(cone([0,1.955,.165],[0,1.885,.200],.017,.027),{...o,k:.014})
  for(const s of sides){c.carve(egg(s*.043,1.948,.185,.026,.016,.022),{tone:'shut',k:.008});c.add(cone([s*.075,1.975,.160],[s*.015,1.972,.186],.016,.013),{...o,k:.010})}
  if(trade==='hammer'||trade==='bell')c.add(rough(cone([0,1.84,.135],[0,1.50,.265],.085,.020),(x,y,z)=>.012*sin(x*90+y*8),.02),{...o,k:.03})
  else c.add(rope([[-.035,1.862,.166,.010],[0,1.858,.176,.012],[.035,1.862,.166,.010]]),{...o,k:.008})
  trades[trade](c,o)
 },.031,carved()))
}
// Somebody who never got up again after the last service.
export function weeper(m){
 stamp(m,'weeper',q=>cast(q,c=>{
  const o={tone:'',k:.04},fold=(x,y,z)=>(.034*sat(1.1-y)+.006)*(cos(atan2(x,z+.1)*8+1.8*noise(x*2,y*2,z*2)+y)-.25)+.010*(noise(x*9,y*9,z*9)-.5)
  c.add(rough(sections([[0,.50,.62,.62],[.12,.48,.58,.60],[.30,.43,.44,.50],[.55,.37,.30,.38],[.80,.36,.26,.28],[1.0,.35,.27,.22],[1.12,.24,.24,.16],[1.2,.12,.18,.08]]),fold,.05),o)
  for(const s of sides){
   c.add(rope([[s*.33,.98,.06,.115],[s*.38,.66,.24,.11],[s*.13,.78,.46,.085]],.04),o);c.add(rough(cone([s*.34,.62,.25],[s*.24,.30,.36],.12,.035),fold,.04),{...o,k:.06})
   c.add(egg(s*.055,.86,.475,.042,.10,.045),{...o,k:.02})
  }
  c.add(rough(egg(0,1.16,.21,.20,.225,.235),(x,y,z)=>.010*cos(y*26+x*5),.03),{...o,k:.06});c.add(cone([0,1.28,.12],[0,1.37,-.02],.12,.03),{...o,k:.08})
  c.carve(egg(0,1.06,.42,.115,.155,.115),{tone:'shut',k:.03});c.add(egg(0,1.09,.29,.09,.13,.09),{...o,k:.01})
 },.031,carved('7a849c',.35)))
}
// The dead -------------------------------------------------------------------
// Wound in linen and laid along x, with folded arms.
export function sleeper(m,seed=0){
 stamp(m,'sleeper/'+seed%3,q=>cast(q,c=>{
  const o={k:.05},f=seed%3
  c.add(rope([[-.92,.17,.01,.085],[-.80,.12,0,.085],[-.42,.12,.01,.115],[-.02,.155,0,.150],[.34,.17,0,.180],[.52,.15,0,.125]],.05),o)
  c.add(egg(.72,.16,0,.155,.125,.115),o);c.add(rope([[.36,.21,-.19,.055],[.08,.27,-.14,.055],[.18,.32,.08,.045]],.03),o);c.add(rope([[.36,.21,.19,.055],[.04,.27,.13,.055],[.13,.335,-.06,.045]],.03),o)
  if(f)c.add(cone([-.5,.10,.13],[-.44,-.18,.24],.035,.012),{...o,k:.04})
 },.036,p=>{
  const [x,y,z]=p.pos,wrap=sin(x*46+y*13+z*9+3*noise(x*4,y*4,z*4))
  return [hue(brushed(p,shade('9c8c70',.86+.10*wrap),'33281f','d8c8a4',{wear:.7,deep:1.3,grain:.2,size:6}),'4c4a38',.5*ramp(.52,.7,cloud(x*3+seed,y*3,z*3))),husk]
 }))
}
export function skull(m){
 stamp(m,'skull',q=>cast(q,c=>{
  const o={k:.02}
  c.add(egg(0,.112,-.012,.078,.080,.098),o);c.add(egg(0,.062,.052,.050,.046,.046),o);c.add(egg(0,.024,.050,.044,.024,.042),{k:.008})
  for(const s of sides){c.add(egg(s*.052,.076,.046,.022,.016,.026),{k:.014});c.carve(egg(s*.031,.092,.088,.021,.021,.030),{tone:'shut',k:.006})}
  c.carve(cone([0,.066,.098],[0,.052,.105],.006,.012),{tone:'shut',k:.004});c.carve(set(T(0,.036,.09),brick(.034,.0035,.03)),{tone:'shut',k:.003})
 },.0145,p=>p.tone==='shut'?[dye('1a1416',1),husk]:[brushed(p,'b7a583','3f2f22','efe2c2',{wear:.8,deep:1.5,grain:.2,size:14}),husk]))
}
export function bones(m,r,n,seed=0){
 for(let i=0;i<n;i++){
  const a=chance(i,seed)*TAU,q=r*sqrt(chance(i,seed,1)),y=.025+.05*(1-q/r)*(i%3),l=.15+.09*chance(i,seed,2),t=chance(i,seed,3)*PI,c=dye('b3a07e',.7+.45*chance(i,seed,4))
  const at=k=>[q*sin(a)+k*l*cos(t),y+.02*k,q*cos(a)+k*l*sin(t)]
  m.tube([[...at(-1),.012],[...at(-.88),.027],[...at(-.6),.015],[...at(.6),.014],[...at(.88),.026],[...at(1),.012]],c,-20,5)
 }
 for(let i=0;i<max(1,round(n*.28));i++){const a=i*2.4+seed,q=r*.62*sqrt(chance(i,seed,6));m.at(chain(T(q*sin(a),.02+.05*(i%2),q*cos(a)),Y(seed+i*1.9),Z(.5*(chance(i,seed,7)-.5)),X(-.25*chance(i,seed,8))),()=>skull(m))}
}
export function urn(m,x,y,z,s,seed=0){
 const c=['8a5a42','6c6a62','74583c'][seed%3]
 m.loft([[0,.13],[.03,.14],[.10,.11],[.22,.20],[.36,.225],[.48,.17],[.54,.10],[.59,.10],[.62,.14],[.66,.13],[.70,.05],[.74,.045],[.77,.0]].map(([h,r])=>[y+h*s,r*s,r*s,x,z]),12,c,-20,{shade:(c,j,i)=>dye(c,(j===3||j===5?.62:1)*(.86+.22*chance(i,j,seed)))})
}
// What fills a shelf in the wall, `w` wide and `d` deep.
export function rest(m,w,d,seed){
 const k=floor3(seed)
 if(k===0)m.at(chain(T(.04,.02,-d*.5),Y(chance(seed)>.5?PI:0)),()=>sleeper(m,round(seed*7)%3))
 else if(k===1){for(let i=0;i<5;i++)m.at(chain(T((i-2)*w*.17+.05*(chance(i,seed)-.5),0,-d*(.42+.2*(i%2))),Y(.9*(chance(seed,i)-.5))),()=>m.at(S(1.18),()=>skull(m)));m.at(T(0,0,-d*.72),()=>bones(m,w*.36,9,seed))}
 else{for(let i=0;i<3;i++)urn(m,(i-1)*w*.27+.06*(chance(i,seed)-.5),0,-d*.52,.72+.2*chance(i,seed,3),round(seed*5)+i);m.at(T(w*.3,0,-d*.3),()=>bones(m,.24,4,seed))}
}
const floor3=x=>Math.floor(chance(x*1.7,2)*3)

// Wax --------------------------------------------------------------------------
const run=p=>{const [x,y,z]=p.pos;return [brushed(p,'b89c6e','6a4526','e6d3a8',{wear:.5,deep:1.1,grain:.12,size:5}),wax]}
// It ran over an edge for years and set there, one skirt over another.
export function curtain(m,x0,x1,y,z,{long=.6,seed=0,c='d9c08e',step=.024,lip=.05}={}){
 const n=max(4,round((x1-x0)/step)),many=max(2,round((x1-x0)/.12)),peaks=Array.from({length:many},(_,i)=>({x:mix(x0,x1,(i+.15+.7*chance(i,seed))/many),r:.024+.034*chance(i,seed,1),l:.14+.86*chance(i,seed,2)**2.6}))
 const at=x=>{let l=.10,b=.12;for(const p of peaks){const e=((x-p.x)/p.r)**2;l=max(l,p.l*exp(-(e**2)*.9),p.l*.42*exp(-e*.32));b=max(b,exp(-e*.8)*(.55+.45*p.l))}return [l*long,b]}
 const rows=[0,.05,.2,.45,.7,.88,1],grid=[]
 for(let i=0;i<=n;i++){
  const x=mix(x0,x1,i/n),[l,b]=at(x),[l1,b1]=at(x-.012),[l2,b2]=at(x+.012),lean=(b2-b1)/.024*.05
  grid.push(rows.map((t,j)=>{
   const bulge=j===0?-.10:j===6?.004:lip+b*.052*(j===1?.5:t>.8?.95:.8),g=dye(c,(.74+.30*b)*(1-.16*(1-t)*(1-b)))
   return m.vertex([x,j===0?y+.012:y-l*t-(j===6?.012:0),z+bulge],norm([-lean*2.2,j===0?1:j===6?-.6:.12,j===0?.15:1]),[x,y-l*t],g,wax)
  }))
 }
 for(let i=0;i<n;i++)for(let j=0;j<rows.length-1;j++){const a=grid[i][j],b=grid[i+1][j],d=grid[i][j+1],e=grid[i+1][j+1];m.tri(a,d,e);m.tri(a,e,b)}
}
// A pool of it on the floor, thick at the rim.
export function puddle(m,x,z,r,seed=0,{c='a88f62',squash=.7,y=0}={}){
 const edge=t=>1+.17*sin(t*3+seed)+.10*sin(t*5+seed*2.3)+.06*sin(t*9+seed*4)
 m.loft([[y-.02,1.02],[y+.004,1.0],[y+.018,.965],[y+.024,.90],[y+.019,.7],[y+.021,.35],[y+.022,.01]].map(([h,q])=>[h,r*q,r*q*squash,x,z]),26,c,wax,{cap:false,warp:([a,b,d],t)=>[x+(a-x)*edge(t),b,z+(d-z)*edge(t)],shade:(q,j)=>dye(q,[.6,.8,1.04,1.08,.92,.9,.9][j])})
}
// A whole wall of it, from the spring of the vault down to the floor.
export function waxfall(m,seed=0){
 stamp(m,'waxfall/'+seed%2,q=>cast(q,c=>{
  const o={k:.09},f=seed%2
  // It came over the wall in a few places, one winter after another. Every
  // run found its own way down, split where it met an older one and set.
  c.add(egg(-.10+.2*f,1.75,-.08,.62,1.42,.17),{k:.12});c.add(egg(.22-.4*f,.72,.02,.70,.86,.26),{k:.14})
  for(let i=0;i<9;i++){const u=i/8*2-1;c.add(egg(u*.62,2.86-.62*u*u+.10*wild(i,f,1),.02,.17,.15,.13),{k:.08})}
  for(let i=0;i<19;i++){
   const u=wild(i,f,11)*2-1,x=u*.80,top=2.95-.9*u*u-1.3*wild(i,f,2)**2,low=max(.05,top-.5-2.3*wild(i,f,3)),r=.055+.075*wild(i,f,4)
   const lean=.26*(wild(i,f,5)-.5),z=y=>.06+.17*(1-u*u)+.20*(1-y/3)**1.6,n=7,path=[]
   for(let j=0;j<=n;j++){const t=j/n,y=mix(top,low,t);path.push([x*(1+.22*(1-y/3))+lean*t+.05*sin(t*7+i*2),y,z(y)+.03*sin(t*5+i),r*(t<.15?.75+1.6*t:t>.85?.72+3.2*(t-.85):1.02-.34*t)])}
   c.add(rope(path,.03),{k:.05+.05*wild(i,f,6)})
   if(i%3===0){const y=mix(top,low,.55);c.add(egg(x*1.1,y,z(y)+.03,r*2.3,r*1.1,r*1.7),{k:.07});for(const d of [-1,0,1])c.add(cone([x*1.1+d*r*1.3,y-.02,z(y)+.10],[x*1.1+d*r*1.4,y-.16-.22*wild(i,d+3,f),z(y)+.11],.026,.010),{k:.025})}
  }
  for(let i=0;i<11;i++){const a=(i/10-.5)*2.7,q=.8+.35*wild(i,f,8);c.add(egg(1.05*q*sin(a),.02,.14+.58*q*cos(a),.24+.12*wild(i,f,9),.07+.09*wild(i,f,7),.20+.1*wild(i,f,10)),{k:.10})}
  c.add(egg(0,.0,.22,1.02,.20,.46),{k:.12})
 },.037,run))
}
// Racks of dipped candles, hung out of the way to cool.
export function rack(m,y,r,seed=0){
 m.at(chain(T(0,y,0),X(PI/2)),()=>{m.loop(0,0,0,r,.05,walnut,6,20);m.loop(0,0,0,r*.52,.04,walnut,6,16)})
 for(let i=0;i<3;i++)hewn(m,[[-r*cos(i*PI/3),y,-r*sin(i*PI/3)],[r*cos(i*PI/3),y,r*sin(i*PI/3)]],.07,.06,walnut,{facing:[0,1,0]})
 for(const [q,n] of [[r,22],[r*.52,11]])for(let i=0;i<n;i++){
  if(chance(i,seed,q)<.12)continue
  const a=(i+.3*chance(i,seed))*TAU/n,x=q*sin(a),z=q*cos(a),l=.42+.16*chance(i,seed,1)
  m.tube([[x,y,z,.006],[x,y-.16,z,.006]],'d8c8a0',-1,3);m.loft([[y-.16-l,.012],[y-.12-l,.040],[y-.24,.030],[y-.17,.008]].map(([h,k])=>[h,k,k,x,z]),6,i%7===3?'b4553f':'e9d6a6',wax)
 }
}

// Cloth, chain and root --------------------------------------------------------
// A long banner from a rod, torn at the foot, with the bell of the company.
export function banner(m,w,h,c,seed=0,{gold='c99a45'}={}){
 const nx=14,ny=16,bend=(x,y)=>.055*sin(x/w*15+seed+y*.6)*(.25+.75*y/h)+.035*sin(y*2.1+seed*2)*(y/h)
 const foot=x=>h*(1-.10*abs(cos(x/w*PI*1.0))-.13*chance(round(x/w*7+20),seed)*(abs(x)<w*.49?1:.4))
 const ids=[]
 for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++){
  const x=(i/nx-.5)*w,y=foot(x)*j/ny,e=.02,n=norm([-(bend(x+e,y)-bend(x-e,y))/(2*e),(bend(x,y+e)-bend(x,y-e))/(2*e),1]),hem=abs(x)>w*.43||y<.12
  const t=(.84+.20*sin(x/w*15+seed+y*.6))*(1-.38*sat(y/h*1.5-.62))*(.92+.16*chance(i,j,seed))
  ids.push(m.vertex([x,-y,bend(x,y)],n,[x*.6,y*.6],dye(hem?gold:c,t*(hem?.72:1)),15,.42*(y/h)**1.5))
 }
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const a=i*(ny+1)+j,b=a+ny+1;m.tri(ids[a],ids[a+1],ids[b+1]);m.tri(ids[a],ids[b+1],ids[b])}
 const bell=[[0,.30],[.07,.29],[.12,.22],[.145,.05],[.19,-.12],[.28,-.24],[.28,-.29],[.07,-.29],[.05,-.37],[-.05,-.37],[-.07,-.29],[-.28,-.29],[-.28,-.24],[-.19,-.12],[-.145,.05],[-.12,.22],[-.07,.29]].map(([x,y])=>[x*w*1.05,h*.36-y*w*1.05])
 const spot=([x,y])=>m.vertex([x,-y,bend(x,y)+.012],[0,0,1],[x,y],dye(gold,.8+.2*chance(x*9,y*7)),15,.42*(y/h)**1.5),mid=spot([0,h*.36]),rim=bell.map(spot)
 for(let i=0;i<rim.length;i++)m.tri(mid,rim[(i+1)%rim.length],rim[i])
 m.tube([[-w*.60,.02,.0,.030],[w*.60,.02,.0,.030]],iron,13,7);for(const s of sides)m.loft([[-.05,.01],[0,.055],[.06,.01]].map(([y,r])=>[y+.02,r,r,s*w*.62,0]),7,gilt,12)
}
export function links(m,path,r,n=9){
 let i=0
 for(let j=1;j<path.length;j++){
  const a=path[j-1],b=path[j],l=hypot(...sub(b,a)),k=max(1,round(l/(r*2.35))),d=times(sub(b,a),1/l)
  for(let q=0;q<k;q++,i++){
   const p=add(a,times(d,(q+.5)*l/k)),yaw=atan2(d[0],d[2]),pitch=Math.asin(max(-1,min(1,d[1])))
   m.at(chain(T(...p),Y(yaw),X(PI/2-pitch),Y(i%2*PI/2)),()=>m.loop(0,0,0,r,r*.27,iron,13,n,1.42))
  }
 }
}
export const sagging=(a,b,deep,n=9)=>Array.from({length:n+1},(_,i)=>{const t=i/n,p=a.map((v,k)=>mix(v,b[k],t));p[1]-=deep*4*t*(1-t);return p})
// Pale caps that light their own corner.
export function fungus(m,n,seed=0,{c='8ff0d2',stem='b9c4ae'}={}){
 for(let i=0;i<n;i++){
  const a=i*2.4+seed,q=.40*sqrt((i+.3)/n),h=.12+.34*chance(i,seed)*(1-q),r=.05+.11*chance(i,seed,1),x=q*sin(a),z=q*cos(a),lean=.10*(chance(i,seed,2)-.5)
  m.tube([[x,-.03,z,.026+r*.1],[x+lean*.4,h*.5,z,.018+r*.08],[x+lean,h,z,.016+r*.06]],stem,-20,6)
  m.loft([[h-.035,r*.62],[h-.03,r*.98],[h+r*.12,r],[h+r*.42,r*.72],[h+r*.60,r*.2],[h+r*.62,.002]].map(([y,k])=>[y,k,k,x+lean,z]),10,c,-2,{cap:false,shade:(k,j)=>dye(k,[.95,.8,.46,.34,.30,.30][j]*(.7+.3*chance(i,seed,3)))})
 }
}
// Stone that came down, and lies where it fell.
export function rubble(m,x,z,r,n,seed,c){
 for(let i=0;i<n;i++){
  const a=chance(i,seed)*TAU,q=r*chance(i,seed,1)**.7,s=(.07+.20*chance(i,seed,2)**2)*(1.3-.6*q/r)
  m.at(chain(T(x+q*sin(a),s*.3,z+q*cos(a)),Y(a*3),X(.7*(chance(i,seed,3)-.5)),Z(.7*(chance(i,seed,4)-.5))),()=>m.loft([[-.5,.72],[-.2,1],[.3,.92],[.55,.55]].map(([y,k])=>[y*s,k*s,k*s*.78]),6,dye(c,.7+.4*chance(i,seed,5)),4,{smooth:false,u:.4,v:.4,warp:([a,b,d],t,j)=>[a*(1+.25*sin(t*3+i)),b,d*(1+.2*cos(t*2+i+j))]}))
 }
}
