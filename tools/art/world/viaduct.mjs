import {Mesh,dye} from '../render/mesh.mjs'
import {T,Y,chain,PI} from '../render/math.mjs'
import {flag,lamp} from './structures.mjs'
import {archCount,deckHeight,bridgePoint} from '../../../shared/world/waterways.mjs'

const {sin,cos,hypot}=Math
const marble={base:'aab5c5',stone:'d4d7da',edge:'eee6d0',dark:'545366',band:'357e99',cloth:'305987'}
const honey={base:'bf8554',stone:'e5bc7b',edge:'ffe6a7',dark:'784442',band:'258883',cloth:'a23837'}

// One arch per renderable section. Local X always follows the road. Deck
// height is evaluated in metres, including on the stones at the crest.
export function viaduct(b,emit){
 const count=archCount(b)
 const half=b.half/count
 const palette=count===11?marble:honey
 for(let i=0;i<count;i++){
  const m=new Mesh()
  const at=(i*2+1-count)*half
  const [x,z]=bridgePoint(b,at)
  const h=d=>deckHeight(at+d,b)
  const w=b.halfWidth
  arcade(m,half,w,h,palette)
  for(const s of [-1,1])parapet(m,s,half,w,h,palette)
  pier(m,-half,h(-half),w,palette,i,count)
  if(i+1===count)pier(m,half,h(half),w,palette,i+1,count)
  emit('bridge/'+count+'/'+i,m,x,z,-Math.atan2(b.dz,b.dx))
 }
}

function arcade(m,r,w,h,c){
 const across=w-.21
 const n=28
 // Regular voussoirs follow a pointed or elliptical opening. The mortar
 // underneath the span is lit separately from the outer wedge faces.
 function arc(i){
  const a=PI*i/n,x=-r*cos(a)
  const y=-1.24+(h(x)-.27)*sin(a)**(c===marble?.89:1.13)
  return [x,y]
 }
 // Keep the courses horizontal even on the two sloping spandrels.
 function face(p,q,r,s,side,tint){
  const points=[p,q,r,s].map(([x,y])=>m.vertex([x,y,side*across],[0,0,side],[x*.33,-y*.31],tint,4))
  const [a,b,d,e]=points
  m.tri(a,b,d);m.tri(a,d,e)
 }
 for(let i=0;i<n;i++){
  const [a,y]=arc(i),[b,v]=arc(i+1)
  const ya=h(a),yb=h(b)
  const len=hypot(a-b,ya-yb)
  const road=(x,y,z)=>m.vertex([x,y,z],[(ya-yb)/len,(b-a)/len,0],[x*.285,z*.285],c.stone,2)
  const l=road(a,ya,-w),u=road(a,ya,w),j=road(b,yb,w),k=road(b,yb,-w)
  m.tri(l,u,j);m.tri(l,j,k)
  m.face([a,y,-across],[b,v,-across],[b,v,across],[a,y,across],c.dark,4,hypot(a-b,y-v)*.32,across*.64)
  for(let side of [-1,1]){
   face([a,y],[b,v],[b,yb-.26],[a,ya-.26],side,c.base)
   const top=side*(w+.052)
   const p=(x,Y)=>[x,Y,top]
   const rise=i===n/2||i===n/2-1?.89:.59
   const color=dye(c.edge,.91+.074*cos(1.37*i))
   m.face(p(a,ya-.36),p(b,yb-.36),p(b,yb),p(a,ya),c.edge,4,len*.3,.26,[0,0,side])
   m.face(p(a,y-.13),p(b,v-.13),p(b,v+rise),p(a,y+rise),color,4,.52,.34,[0,0,side])
   m.face(p(a,y+rise),p(b,v+rise),[b,v+rise,side*across],[a,y+rise,side*across],c.stone,4,len*.33,.18)
   m.face(p(a,y-.13),p(b,v-.13),[b,v,side*across],[a,y,side*across],c.dark,4,len*.33,.18)
   m.face(p(a,ya),p(b,yb),[b,yb,side*w],[a,ya,side*w],c.edge,4,len*.4,.11,[0,1,0])
  }
 }
}
function parapet(m,side,half,width,h,c){
 const z=side*(width-.143)
 const n=10
 for(let i=0;i<n;i++){
  const x=-half+2*half*i/n,u=x+2*half/n
  const a=h(x),b=h(u)
  for(const [lift,depth,thick,color] of [[.147,.367,.293,c.base],[.96,.237,.16,c.dark],[1.113,.401,.154,c.edge]]){
   m.beam([x,a+lift,z],[u,b+lift,z],depth,thick,color,4,.23)
  }
  for(const d of [x+(u-x)*.24,x+(u-x)*.76]){
   m.at(T(d,h(d),z),()=>{
    m.loft([[.219,.205],[.317,.2],[.431,.123],[.724,.086],[.841,.196],[.919,.213]],6,c.stone,4,{smooth:false})
   })
  }
 }
}
function pier(m,x,y,w,c,i,n){
 const anchor=i===0||i===n
 m.at(T(x,0,0),()=>{
  m.loft([[-3,1.31,w-.081],[.13,1.22,w-.126],[.44,.986,w-.286],[y-1.42,.938,w-.24],
   [y-.88,1.35,w-.18],[y-.3,1.43,w-.17]],12,c.base,4,{power:.42,courses:[.33,.32]})
  for(const s of [-1,1])m.at(chain(T(0,0,s*(w+.711)),Y(s===1?0:PI)),()=>{
   const r=anchor?1.363:1
   m.loft([[-3,1.53*r,1.39*r],[.07,1.41*r,1.31*r],[.54,1.19*r,1.05*r],[y-.81,.838*r,.809*r],
    [y-.44,.98*r,.914*r],[y-.2,r,.944*r],[y+.14,.891*r,.72*r],[y+1.23,.634*r,.638*r]],8,c.stone,4,{courses:[.35,.34],phase:PI/8,smooth:false})
   m.loft([[y+.97,.62*r],[y+1.17,.861*r],[y+1.36,.836*r],[y+1.51,.62*r]],8,c.edge,4,{phase:PI/8,smooth:false})
   if(anchor){
    m.loft([[y+1.34,.573],[y+1.88,.838],[y+2,.65],[y+5.33,.47],[y+5.65,.71],[y+5.78,.74]],8,c.base,4,{courses:[.34,.31],smooth:false})
    m.loft([[y+5.66,1.09],[y+5.84,1.076],[y+6.04,.81],[y+6.63,.65],[y+7.61,.043]],8,c.band,8,{smooth:false})
    flag(m,0,y+5.55,-.784,1.81,3.01,c.cloth)
    lamp(m,0,y+7.84,0,1.4)
   }else{
    m.loft([[y+1.4,.37],[y+1.66,.286],[y+2.55,.121],[y+2.74,.35]],8,c.dark,13,{smooth:false})
    lamp(m,0,y+3.146,0,1.83)
    if(i===1||i===n-1||i%3===0)flag(m,0,y-.8,1.14,1.76,3.96,c.cloth)
   }
  })
 })
}
