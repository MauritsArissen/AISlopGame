// Small-scale construction shared by inns, workrooms and the royal chapel.
// All cut lines are drawn in the local XY plane. +Z is the public face.
import {dye} from '../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI} from '../render/math.mjs'
import {panel,hewn,stone,chance} from './masonry.mjs'
const {cos,sin,abs,min,max,round}=Math
export const sides=[-1,1]
export const oak='ad6b3b',walnut='70402f',heart='4b2830',honey='e2974d'
export const gilt='e3a23f',iron='4e4553',steel='918591',chalk='e8d2b4',linen='e6c691',ashlar='ded8d6'

// Use a single motion weight per cloth corner. Two adjoining pieces
// must deform together along their seam.
export function fabricPatch(m,points,weights,color,normal=[0,0,1]){
 const ids=points.map((p,i)=>m.vertex(p,normal,[[0,0],[1,0],[1,1],[0,1]][i],color,15,weights[i]))
 m.tri(ids[0],ids[1],ids[2])
 if(points.length===4)m.tri(ids[0],ids[2],ids[3])
}

// A burnished top edge and a shadow under the advancing lip. The ends
// slope very slightly differently from the long edges of the board.
export function slab(m,x,y,z,w,h,d,color,tex=6,lip=.08,power=.22){
 const l=min(w*.11,h*lip,d*.11),a=w*.5,b=d*.5
 m.loft([[y,a-l,b-l,x,z],[y+l,a,b,x,z],[y+h-l*.78,a,b,x,z],[y+h,a-l,b-l,x,z]],12,color,tex,
  {power,smooth:false,phase:PI/12,u:(w+d)*.83,v:max(.15,h*.41),
   shade:(c,j,i)=>dye(c,[.67,.96,1.18][j] * (1+.036*sin(i*7)))})
}

// Wrap an arch of stones or carved voussoirs around the actual clear
// opening. Independent horizontal/vertical radii allow low lintels.
export function arcade(m,r,y,h,z,depth,thick,c,tex=4,count=13,point=0){
 const f=(t,u,d)=>[-cos(t)*(r+u),y+(h+u)*sin(t)*(1-point*abs(cos(t))),d]
 for(let i=0;i<count;i++){
  const crown=i*2===count-1,gap=.018
  const a=i*PI/count+gap*.5,b=(i+1)*PI/count-gap*.5
  const forward=z+(crown?.111:.05*chance(i,r,y))
  const top=thick*(crown?1.5:.93+.17*chance(i,r,2)),lip=min(.05,thick*.16),in_=lip*.62
  const tint=dye(c,crown?1.17:.86+.25*chance(i,y,r))
  const swing=(b-a)*.13
  // Dressed face, then a worn chamfer that carries the light round it.
  const face=[f(a+swing,in_,forward),f(b-swing,in_,forward),f(b-swing,top-lip,forward),f(a+swing,top-lip,forward)]
  const rim=[f(a,0,forward-lip),f(b,0,forward-lip),f(b,top,forward-lip),f(a,top,forward-lip)]
  const back=[f(a,0,z-depth),f(b,0,z-depth),f(b,top,z-depth),f(a,top,z-depth)]
  m.face(...face,tint,tex,.41,.37,[0,0,1])
  for(let j=0;j<4;j++){
   const k=(j+1)%4,edge=[.57,.9,1.27,.96][j]
   m.face(rim[j],rim[k],face[k],face[j],dye(tint,edge),tex,.4,.09)
   m.face(back[j],back[k],rim[k],rim[j],dye(tint,[.6,.62,.95,.62][j]),tex,.42,.44)
  }
  m.face(back[1],back[0],back[3],back[2],tint,tex,.52,.52,[0,0,-1])
 }
}

// Stone flanking panels and the haunch over an opening, with fully
// enclosed inner and outer faces. An arch is left open all the way through.
export function span(m,w,height,r,jamb,rise,depth,col,tex=5,point=0){
 function piece(x1,x2,y1,y2){
  const front=[[x1,y1,0],[x2,y2,0],[x2,height,0],[x1,height,0]]
  const back=front.map(([x,y])=>[x,y,-depth])
  if(y1===y2){
   panel(m,x1,x2,y1,height,0,col,tex,{ground:min(0,y1),sky:height})
   panel(m,x1,x2,y1,height,-depth,dye(col,.88),tex,{out:-1,foot:.78,head:.8,sky:height})
  }else for(const [face,n,tint] of [[front,1,col],[back,-1,dye(col,.86)]]){
   const ids=face.map((p,i)=>m.vertex(p,[0,0,n],[p[0]*.37,-p[1]*.37],dye(tint,i>1?.69:.93),tex))
   m.tri(ids[0],ids[1],ids[2]);m.tri(ids[0],ids[2],ids[3])
  }
  m.face(back[0],back[1],front[1],front[0],dye(col,.71),tex,.4,.3)
 }
 if(!r)piece(-w/2,w/2,-.12,-.12)
 else{
  const arch=t=>jamb+rise*sin(t)*(1-point*abs(cos(t)))
  for(let i=0;i<16;i++){
   const a=PI*i/16,b=PI*(i+1)/16
   piece(-r*cos(a),-r*cos(b),arch(a),arch(b))
  }
  for(const s of sides){
   piece(s*r,s*w/2,-.12,-.12)
   m.face([s*r,-.12,0],[s*r,-.12,-depth],[s*r,jamb,-depth],[s*r,jamb,0],dye(col,.76),tex,depth,jamb*.41,[-s,0,0])
  }
 }
 for(const s of sides)m.face([s*w/2,-.1,-depth],[s*w/2,-.1,0],[s*w/2,height,0],[s*w/2,height,-depth],col,tex,.23,height*.41,[s,0,0])
 m.face([-w/2,height,0],[w/2,height,0],[w/2,height,-depth],[-w/2,height,-depth],col,tex,2,.22)
}

// Thumb-cut petals, partly curled back over the neighbouring lobe.
export function rose(m,x,y,z,r,c='b5223b',heartColor=gilt,count=5){
 m.at(chain(T(x,y,z),S(r)),()=>{
  for(let i=0;i<count;i++)m.at(Z(TAU*i/count),()=>{
   const p=[[0,.08,.04],[.26,.33,.13],[.35,.72,.01],[.13,.97,.12],[-.04,.91,.16],[-.18,.98,.18],[-.38,.68,.21],[-.29,.34,.14]]
   for(let j=0;j<p.length;j++)m.face(p[j],p[(j+1)%p.length],[.04,.52,.35],null,dye(c,1+.12*cos(i*4+j*.7)),15)
  })
  m.at(X(PI*.5),()=>m.loft([[.16,.19],[.26,.32],[.41,.23],[.47,.07]],8,heartColor,12,{smooth:false}))
 })
}

// A tall window is one shaped leadlight on the interior too. The carved
// frame and tinted panes use the same arch profile as the door.
export function casement(m,x,y,z,r,h,style,lit,inside=false){
 const sun=style==='dome',plant=style==='bower',fort=style==='fort'
 const rim=sun?gilt:plant?walnut:fort?chalk:heart
 const rise=r*(sun||fort?1.61:plant?1.22:.86),point=sun?.72:fort?.51:0
 m.at(T(x,y,z),()=>{
  const arc=t=>[-r*cos(t),h+rise*sin(t)*(1-point*abs(cos(t))),.026]
  const pts=[[-r,0,.026],[r,0,.026]]
  for(let k=12;k>=0;k--)pts.push(arc(PI*k/12))
  // Parametric glass keeps the painted leading aligned to the outline
  // even where the point of the arch is sharper than the main field.
  const pane=p=>m.vertex(p,[0,0,1],[p[0]/r,p[1]/(h+rise)],lit,-24)
  const center=pane([0,h*.66,.026]),edges=pts.map(pane)
  for(const [i,v] of edges.entries())m.tri(v,edges[(i+1)%edges.length],center)
  const crown=h+rise
  if(inside||r<.27){
   const curve=[[-r,0,.051,.056]]
   for(let i=0;i<=12;i++)curve.push([...arc(i*PI/12).slice(0,2),.051,.077])
   m.tube([...curve,[r,0,.051,.057]],rim,sun?12:fort?4:6,6)
   m.timber(0,-.052,.081,2*r+.29,.133,.237,rim,sun?12:fort?4:6)
  }else if(fort||sun){
   // Dressed jambs, a ring of voussoirs and a sill that throws off rain.
   const t=min(.21,r*.38),c=sun?'e9cda1':ashlar,n=max(2,round(h/.36))
   for(const s of sides)for(let i=0;i<n;i++){
    const w=t*(i%2?1.42:1.03),u=s*(r-.03),v=u+s*w
    stone(m,min(u,v),max(u,v),h*i/n+.008,h*(i+1)/n-.008,0,.17,c,i*3+s)
   }
   arcade(m,r-.03,h,rise-.03,.15,.17,t,c,4,9,point)
   stone(m,-r-t*1.5,r+t*1.5,-.2,.01,0,.29,c,5)
   if(sun)m.tube([[-r+.02,0,.075,.034],...Array.from({length:9},(_,i)=>[arc(i*PI/8)[0]*.96,arc(i*PI/8)[1]*.985,.075,.036]),[r-.02,0,.075,.034]],gilt,12,5)
  }else{
   // Two posts, a bent head and a stout sill on brackets.
   const t=min(.17,r*.33),bend=Array.from({length:7},(_,i)=>{const p=arc(i*PI/6);return [p[0]*(1+t*.42/r),p[1]+t*.42,.05]})
   for(const s of sides){
    hewn(m,[[s*(r+t*.42),-.04,.05],[s*(r+t*.42),h+.03,.05]],t,.23,rim,{seed:s})
    hewn(m,[[s*r*.74,-.36,.03],[s*r*.74,-.11,.17]],.12,.13,rim)
   }
   hewn(m,bend,t*1.12,.25,rim,{ends:false})
   hewn(m,[[-r-t*1.7,-.1,.1],[r+t*1.7,-.1,.1]],.17,.36,dye(rim,1.22),{facing:[0,0,1]})
   if(r>.4)hewn(m,[[-r-t*1.6,crown+t*1.12,.12],[0,crown+t*1.62,.15],[r+t*1.6,crown+t*1.12,.12]],.13,.34,dye(rim,.94),{facing:[0,0,1]})
  }
  const beam=(a,b)=>m.tube([[...a,.073,.035],[...b,.073,.034]],iron,13,5)
  beam([0,.01],[0,crown])
  beam([-r,h*.66],[r,h*.66])
  for(const s of sides){
   const p=arc(s<0?PI*.249:PI*.751)
   beam([s*r,h*.18],[0,h*.66]);beam([0,h*.66],p.slice(0,2))
   if(inside&&r>.41){
    const u=r+.12
    m.tube([[s*(u-.14),h+rise*.62,.127,.225],[s*u,h*.93,.151,.183],[s*u,h*.36,.183,.076],[s*(u-.041),.08,.166,.111],[s*(u-.024),-.221,.199,.176]],sun?'1d8b8b':plant?'517549':'852239',15,6,.46)
   }
  }
 })
}
export function goblet(m,x,y,z,r,c=chalk){
 m.at(chain(T(x,y,z),S(r)),()=>{
  m.loft([[0,.67],[.13,.71],[.26,.31],[.85,.19],[1,.59],[1.27,.87],[1.94,.97],[2,1.04],[2.12,.99],[2.119,.84],[1.74,.81]],10,c,13)
  m.loft([[1.74,.81],[1.9,.85]],10,'8b2038',-1)
 })
}
export function wine(m,x,y,z,k,c='288081'){
 m.at(chain(T(x,y,z),S(k)),()=>{
  m.loft([[0,.097],[.031,.137],[.237,.148],[.289,.12],[.373,.062],[.483,.056],[.517,.079],[.559,.078],[.573,.054]],10,c,13)
  m.loft([[.56,.055],[.604,.063],[.617,.058]],8,oak,6)
  m.loft([[.098,.145],[.214,.151]],10,linen,15)
  m.tube([[-.06,.079,.13,.011],[-.08,.164,.123,.021],[-.046,.266,.129,.012]],'a2daa3',-1,5)
 })
}
