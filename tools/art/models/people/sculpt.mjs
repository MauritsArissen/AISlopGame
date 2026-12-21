import {TAU,PI,add,times,norm,sub,cross,dot,rgb} from '../../render/math.mjs'
import {clamp,mix} from '../../../../shared/world.mjs'

// Dedicated paint materials use soft cel lighting with a cool fill. Keep the
// existing environment atlas for subtle weave and brushed metal variation.
export const skin=-10,fabric=-11,metal=-12,ink=-13,hair=-14,eye=-15,leather=-16,stone=-17
export const hue=(a,b,t)=>rgb(a).map((v,i)=>mix(v,rgb(b)[i],t))
export const shade=(a,v)=>times(rgb(a),v)
export const gold='e5ae56',cream='ffe6ad',boot='502c25',sole='251a22',belt='693721'
const {abs,cos,sin,max,min,pow}=Math

// Cubic spline through arbitrary cross sections. Radii, cuts and offsets
// interpolate together, so a sweeping profile has no seams at the joints.
export function spline(path,subdiv=2){
 if(subdiv===1)return path
 const out=[]
 for(let j=0;j<path.length-1;j++){
  const a=path[Math.max(0,j-1)],b=path[j],c=path[j+1],d=path[Math.min(path.length-1,j+2)]
  for(let k=0;k<subdiv;k++){
   let t=k/subdiv
   out.push(b.map((v,i)=>v+.5*t*(c[i]-a[i]+t*(2*a[i]-5*v+4*c[i]-d[i]+t*(3*(v-c[i])+d[i]-a[i])))))
  }
 }
 out.push(path.at(-1))
 return out
}
export function surface(m,cols,rows,form,color,material,{flip=1,closed=false,normal,uv}={}){
 const positions=[]
 for(let j=0;j<=rows;j++){
  let line=[]
  for(let i=0;i<=cols;i++)line.push(form(i/cols,j/rows,i,j))
  positions.push(line)
 }
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const line=positions[j],v=line[i]
  let dx=sub(line[closed&&i===cols?1:min(cols,i+1)],line[closed&&i===0?cols-1:max(0,i-1)])
  let dy=sub(positions[min(rows,j+1)][i],positions[max(0,j-1)][i])
  let n=normal?normal(i/cols,j/rows,v):times(norm(cross(dx,dy)),flip)
  const c=typeof color==='function'?color(i/cols,j/rows,v,i,j):color
  const idx=m.vertex(v,n,uv?uv(i/cols,j/rows,v):[i/cols,1-j/rows],c,material)
  if(i&&j){const base=idx-cols-2;m.tri(base,base+1,idx);m.tri(base,idx,idx-1)}
 }
}

// Sweep a tapered, ridged cross section along a cubic spine. The fifth
// coordinate is the thickness perpendicular to the painted front surface.
export function lock(m,spine,color,front=[0,0,1],mat=hair,low=false){
 const path=spline(spine.map(([x,y,z,w,h=w*.54])=>[x,y,z,w,h]),low?1:2)
 const corners=low?6:9
 let guide=front
 const axes=path.map((pt,i)=>{
  const t=norm(sub(path[min(path.length-1,i+1)].slice(0,3),path[max(0,i-1)].slice(0,3)))
  if(abs(dot(t,guide))>.97)guide=abs(t[1])<.9?[0,1,0]:[1,0,0]
  const x=norm(cross(t,guide))
  guide=norm(cross(x,t))
  return [x,guide]
 })
 surface(m,corners,path.length-1,(u,v,i,j)=>{
  const [x,n]=axes[j],p=path[j],a=u*TAU
  return add(p.slice(0,3),add(times(x,sin(a)*max(.0003,p[3])),times(n,cos(a)*max(.0003,p[4]))))
 },(u,v)=>shade(color,(.75+.21*cos(u*TAU)+.14*sin(v*PI)+.14*pow(max(0,cos(u*TAU+.8)),6))*(1-.18*v)),mat,{closed:true})
}
export function band(m,path,width,c,mat=metal,sides=7){
 m.tube(path.map(([x,y,z,r=1])=>[x,y,z,width*r]),c,mat,sides)
}
export function stoneCut(m,x,y,z,size,color,long=1.25){
 const h=size*long
 m.loft([[y-h,.001,.001,x,z],[y-h*.18,size,.66*size,x,z],[y+h*.36,size*.84,.65*size,x,z],[y+h,.001,.001,x,z]],6,color,stone,{smooth:false})
}
export function stud(m,x,y,z,r,c=cream){
 m.loft([[y-r,.001,.001,x,z],[y-r*.4,r*.89,r*.57,x,z],[y+r*.4,r*.89,r*.57,x,z],[y+r,.001,.001,x,z]],7,c,metal)
}
export function ring(m,rows,c,mat=metal,options={}){
 const {sides=16,...extra}=options
 m.loft(rows,sides,c,mat,{cap:false,...extra})
}
export function patch(m,points,color,mat=metal,d=.012){m.relief(points,d,color,mat)}
export const signed=(x,pow)=>Math.sign(x)*Math.abs(x)**pow
export function profile(rows,y){
 for(let j=1;j<rows.length;j++)if(rows[j][0]>=y){
  const k=clamp((y-rows[j-1][0])/(rows[j][0]-rows[j-1][0]),0,1)
  return rows[j-1].map((v,i)=>mix(v,rows[j][i],k))
 }
 return rows.at(-1)
}

