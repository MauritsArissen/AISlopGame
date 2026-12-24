import {Mesh,dye} from '../render/mesh.mjs'
import {TAU,PI,add,sub,times,cross,dot,norm} from '../render/math.mjs'
import {rng} from '../../../shared/world.mjs'
const {sin,cos}=Math
// A boulder is a ball with its flanks split off. Every cut stays a clean
// plane, and only the broken edge between two planes is softened.
export function rockModel(a,detail=3){
 const m=new Mesh(),random=rng(146+a)
 const phi=(1+Math.sqrt(5))/2
 let points=[[-1,phi,0],[1,phi,0],[-1,-phi,0],[1,-phi,0],[0,-1,phi],[0,1,phi],[0,-1,-phi],[0,1,-phi],[phi,0,-1],[phi,0,1],[-phi,0,-1],[-phi,0,1]].map(norm)
 let faces=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]]
 for(let step=0;step<detail;step++){
  const mid=new Map(),half=(i,j)=>{
   const key=Math.min(i,j)*1e4+Math.max(i,j)
   if(!mid.has(key))mid.set(key,points.push(norm(add(points[i],points[j])))-1)
   return mid.get(key)
  }
  faces=faces.flatMap(([i,j,k])=>{
   const p=half(i,j),q=half(j,k),r=half(k,i)
   return [[i,p,r],[p,j,q],[r,q,k],[p,q,r]]
  })
 }
 const cuts=Array.from({length:15},(_,i)=>{
  const t=i*2.39996+random()*.7,y=i<2?.9+.1*random():-.32+1.16*((i*.618)%1),w=Math.sqrt(1-Math.min(.99,y*y))
  return [norm([w*sin(t),y,w*cos(t)]),.67+random()*.22]
 })
 points=points.map(p=>{
  let q=p
  for(const [n,d] of cuts){
   const over=dot(q,n)-d
   if(over>0)q=add(q,times(n,-over*.96))
  }
  const [x,y,z]=q,chip=1+.018*sin(x*13+z*9)*cos(y*11+z*4)
  return [(x*1.16-.1*y)*chip,(y+.42)*.98*chip-.08,(z*1.03+.09*y)*chip]
 })
 const normals=faces.map(([i,j,k])=>norm(cross(sub(points[j],points[i]),sub(points[k],points[i]))))
 const around=points.map(()=>[])
 faces.forEach((f,i)=>f.forEach(p=>around[p].push(i)))
 faces.forEach((f,i)=>{
  if(f.every(p=>points[p][1]<-.49))return
  const n=normals[i],axis=[0,1,2].reduce((a,b)=>Math.abs(n[b])>Math.abs(n[a])?b:a)
  const [u,v]=[[2,1],[0,2],[0,1]][axis]
  m.tri(...f.map(p=>{
   const q=points[p]
   const soft=norm(around[p].map(k=>normals[k]).filter(k=>dot(k,n)>.8).reduce(add))
   const tone=.72+.24*Math.min(1,Math.max(0,q[1]+.3))+.1*Math.max(0,n[1])
   return m.vertex(q,soft,[q[u]*.44+a*.31+axis*.37,q[v]*-.44+a*.17],dye('c3ccd6',tone),10)
  }))
 })
 return m
}
export function oak(variant,low){
 const m=new Mesh(),r=rng(135+variant)
 // The orchard tree beside the starting road keeps its full-sized trunk.
 const pruned=variant===4,reach=pruned?.505:1
 const bark='957d6c',trunk=[[0,-.55,0,.68],[-.086,.12,.038,.546],[.024,.68,.055,.393],[.084,1.52,-.168,.351],[-.105,2.72,-.167,.269],[.14,3.8,.031,.202],[.28,5.75,-.231,.043]]
 m.tube(trunk,bark,7,low?6:13)
 if(!low)for(let i=0;i<7;i++){
  const a=i*TAU/7
  m.tube([[.12*sin(a),.75,.12*cos(a),.274],[.565*sin(a),.148,.565*cos(a),.18],[1.29*sin(a+.18),-.16,1.29*cos(a+.18),.018]],bark,7,6)
 }
 const heart=[.06,4.35,-.05]
 const boughs=Array.from({length:12},(_,i)=>{
  if(i===11)return {a:0,l:.16,y:6.72+r()*.2,s:1.62}
  if(i>7)return {a:i*2.1+r()*.5,l:1.12+r()*.24,y:5.93+r()*.45,s:1.55+r()*.18}
  return {a:TAU*i/8+.4*r(),l:2.08+r()*.62,y:3.86+(i%2)*.78+r()*.46,s:1.5+r()*.27}
 })
 for(const [i,{a,l,y,s}] of boughs.entries()){
  const x=l*sin(a)*reach,z=l*cos(a)*reach
  if(!low&&i<11){
   m.tube([[.03,y*.52,-.061,.19],[x*.36,y*.63,z*.36,.151],[x*.8,y*.8,z*.8,.088],[x*.98,y,z*.98,.012]],bark,7,7)
   if(i<8)m.tube([[x*.58,y*.7,z*.58,.079],[x*.85-.4*cos(a),y*.88,z*.85+.52*sin(a),.05],[x-.87*cos(a)*reach,y+.1,z+.8*sin(a)*reach,.004]],bark,7,5)
  }
  const size=s*(pruned?.56:1),tone=dye('f6f9d6',.8+.05*(y-4)+r()*.11)
  m.clump([x,y,z],size,low?6:14,16,tone,low?.46:.7,heart,r,{low,size:low?1.62:1.45})
 }
 return m
}
export function spruce(variant,low){
 const m=new Mesh(),r=rng(846+variant)
 m.tube([[0,-.47,0,.45],[0,.3,0,.313],[.015,2,.08,.23],[0,6.1,0,.09],[0,8.9,0,.02]],'b69484',7,low?6:10)
 if(!low)for(let i=0;i<5;i++){
  const a=i*TAU/5+.3
  m.tube([[.1*sin(a),.42,.1*cos(a),.2],[.4*sin(a),.06,.4*cos(a),.12],[.86*sin(a),-.14,.86*cos(a),.014]],'a58476',7,5)
 }
 // Skirts of boughs overlap like shingles, each tier a little uneven.
 const tiers=low?7:10
 for(let j=0;j<tiers;j++){
  const t=j/(tiers-1),y=1.72+t*6.2,w=(1-t)**.86*2.72+.36
  const count=low?Math.max(3,Math.round(6-3*t)):Math.max(4,Math.round(9.4-5*t))
  const turn=j*1.7+r()
  for(let i=0;i<count;i++){
   const a=turn+(i+r()*.32)*TAU/count,k=.88+r()*.24,s=sin(a),c=cos(a)
   const d=w*.63*k,heart=[0,y-.9,0]
   if(!low&&j<8&&i%2===0)m.tube([[0,y+.24,0,.066],[s*d*.7,y+.06,c*d*.7,.042],[s*d*1.42,y-.02,c*d*1.42,.006]],'806960',7,4)
   const across=Math.min(3.5,TAU*w/count*1.18+.62),long=(low?2.14:1.74)*(1-.36*t)
   const tone=dye(i%2?'b7edee':'a4dcc8',.68+.3*t+r()*.09)
   m.spray([s*d,y-.03,c*d],[s,.94-.3*t,c],across,long+.32*w,(r()-.5)*.3,17,tone,.34+.2*t,heart,{flat:low,bend:.17,soft:.4})
   // Long lower shoots break the outline of every other tier.
   if(!low&&(i+j)%2===0)m.spray([s*w*.8*k,y-.27,c*w*.8*k],[s*.5,1,c*.5],w*.92+.3,w*.7+.4,(r()-.5)*.5,17,dye('92cab7',.72+.3*t),.42,heart,{bend:.12,soft:.3})
  }
 }
 for(const a of [0,PI*.5])m.card(0,8.24,0,1.02,1.9,a,0,0,17,'adcaa7',.48)
 return m
}
// What grows at the foot of trees, along roads and beside water. Each plant
// is one painting on three cards that lean apart, so it looks full from any
// side. Its name says which quarter of which sheet it is.
export const undergrowth=[
 ['fern',1.16],['dock',.98],['daisies',.78],['bellflower',1.02],
 ['mushrooms',.62],['bramble',1.24],['seedgrass',1.18],['sapling',1.52],
 ['cattail',1.86],['marigold',.8],['iris',1.24],['thrift',.72],
 ['heather',.82],['thistle',1.12],['rosette',.96],['wintershrub',1.22]
]
export function plant(i){
 const m=new Mesh(),size=undergrowth[i][1],wind=i===4||i===14?.12:i===15?.3:.85
 for(let j=0;j<3;j++)m.card(0,size*.485,0,size,size,PI*j/3+.2,j*.13-.13,0,20+i,'ffffff',wind)
 return m
}
export function grass(flower){
 const m=new Mesh()
 for(let j=0;j<3;j++)m.card(0,flower?.386:.268,0,1.31,flower?1.1:.88,PI*j/3,j*.16-.17,0,flower?19:18,flower?'ffffff':'c6e7ab',1.18)
 return m
}
