// Clay. A body is modelled as one volume: lumps are pressed together, holes
// are cut out of it and the skin is taken off at the end. Wax can run, muscle
// can swell under a coat and nothing ever shows a seam.
//
// A shape is a function that gives the distance to its surface, negative
// inside, together with the box it fits in. The skin finds every place where
// the distance changes sign and keeps the sharp edges it meets on the way.
import {encode} from './cage.mjs'
import {mul} from './math.mjs'
const {abs,min,max,sqrt,hypot,floor,ceil,exp,sin,cos,atan2}=Math

// Noise ---------------------------------------------------------------------
const lattice=(i,j,k)=>{
 let h=Math.imul(i,374761393)^Math.imul(j,668265263)^Math.imul(k,1274126177)
 h=Math.imul(h^h>>>13,1103515245)
 return ((h^h>>>16)>>>0)/4294967296
}
export function noise(x,y,z){
 const i=floor(x),j=floor(y),k=floor(z),u=x-i,v=y-j,w=z-k
 const a=u*u*(3-2*u),b=v*v*(3-2*v),c=w*w*(3-2*w)
 const row=(j,k)=>{const p=lattice(i,j,k);return p+(lattice(i+1,j,k)-p)*a}
 const side=k=>{const p=row(j,k);return p+(row(j+1,k)-p)*b}
 const p=side(k)
 return p+(side(k+1)-p)*c
}
// Three sizes of the same noise, around one half.
export const cloud=(x,y,z)=>noise(x,y,z)*.57+noise(x*2.03+9.1,y*2.03,z*2.03)*.29+noise(x*4.1,y*4.1+3.7,z*4.1)*.14

// Shapes ----------------------------------------------------------------------
const shape=(d,box)=>({d,box})
export const ball=(x,y,z,r)=>shape((a,b,c)=>sqrt((a-x)**2+(b-y)**2+(c-z)**2)-r,[x-r,y-r,z-r,x+r,y+r,z+r])
export const egg=(x,y,z,a,b,c)=>shape((u,v,w)=>{
 u-=x;v-=y;w-=z
 const k=sqrt((u/a)**2+(v/b)**2+(w/c)**2),l=sqrt((u/(a*a))**2+(v/(b*b))**2+(w/(c*c))**2)
 return l<1e-6?-min(a,b,c):k*(k-1)/l
},[x-a,y-b,z-c,x+a,y+b,z+c])
// A round bar that gets thinner along the way.
export function cone([x,y,z],[u,v,w],r,s){
 const a=u-x,b=v-y,c=w-z,l2=a*a+b*b+c*c,g=r-s,a2=l2-g*g,il=1/(l2||1)
 const box=[min(x-r,u-s),min(y-r,v-s),min(z-r,w-s),max(x+r,u+s),max(y+r,v+s),max(z+r,w+s)]
 if(a2<=0){const o=r>s?ball(x,y,z,r):ball(u,v,w,s);return shape(o.d,box)}
 return shape((p,q,t)=>{
  p-=x;q-=y;t-=z
  const h=p*a+q*b+t*c,e=h-l2,m=(p*l2-a*h)**2+(q*l2-b*h)**2+(t*l2-c*h)**2
  const y2=h*h*l2,z2=e*e*l2,k=Math.sign(g)*g*g*m
  if(Math.sign(e)*a2*z2>k)return sqrt(m+z2)*il-s
  if(Math.sign(h)*a2*y2<k)return sqrt(m+y2)*il-r
  return (sqrt(m*a2*il)+h*g)*il-r
 },box)
}
const around=list=>list.reduce((a,{box:b})=>[min(a[0],b[0]),min(a[1],b[1]),min(a[2],b[2]),max(a[3],b[3]),max(a[4],b[4]),max(a[5],b[5])],[9e9,9e9,9e9,-9e9,-9e9,-9e9])
// Everything in the list at once, joined without a crease.
export function join(list,k=0){
 if(list.length===1)return list[0]
 return shape((x,y,z)=>{
  let d=1e9
  for(const s of list){
   const b=s.box
   if(max(b[0]-x,x-b[3],b[1]-y,y-b[4],b[2]-z,z-b[5])>d+k)continue
   d=k?smin(d,s.d(x,y,z),k):min(d,s.d(x,y,z))
  }
  return d
 },around(list))
}
// A rope through points that each bring their own thickness.
export function rope(path,k=0){
 return join(path.slice(1).map((q,i)=>cone(path[i],q,path[i][3],q[3])),k)
}
export const brick=(a,b,c,r=0)=>shape((x,y,z)=>{
 const u=abs(x)-a+r,v=abs(y)-b+r,w=abs(z)-c+r
 return sqrt(max(u,0)**2+max(v,0)**2+max(w,0)**2)+min(max(u,v,w),0)-r
},[-a,-b,-c,a,b,c])
export const torus=(R,r)=>shape((x,y,z)=>sqrt((sqrt(x*x+z*z)-R)**2+y*y)-r,[-R-r,-r,-R-r,R+r,r,R+r])
function polygon(points){
 const n=points.length
 return (x,y)=>{
  let d=1e9,s=1
  for(let i=0,j=n-1;i<n;j=i++){
   const [ax,ay]=points[i],[bx,by]=points[j],ex=bx-ax,ey=by-ay,wx=x-ax,wy=y-ay
   const t=min(1,max(0,(wx*ex+wy*ey)/(ex*ex+ey*ey))),u=wx-ex*t,v=wy-ey*t
   d=min(d,u*u+v*v)
   const a=y>=ay,b=y<by,c=ex*wy>ey*wx
   if(a&&b&&c||!a&&!b&&!c)s=-s
  }
  return s*sqrt(d)
 }
}
// An outline of [radius, height] turned about the upright axis.
export function spun(points,r=0){
 const f=polygon(points),R=max(...points.map(p=>p[0])),ys=points.map(p=>p[1])
 return shape((x,y,z)=>f(sqrt(x*x+z*z),y)-r,[-R-r,min(...ys)-r,-R-r,R+r,max(...ys)+r,R+r])
}
// A flat outline of [x, y] with a thickness along z.
export function plate(points,half,r=0){
 const f=polygon(points),xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
 return shape((x,y,z)=>{
  const u=f(x,y)+r,w=abs(z)-half+r
  return min(max(u,w),0)+sqrt(max(u,0)**2+max(w,0)**2)-r
 },[min(...xs),min(...ys),-half,max(...xs),max(...ys),half])
}
// Sections from bottom to top: [y, half width, front, back, x, z]. Depths are
// measured from z. Good for a trunk, a skirt or a sleeve that hangs down.
export function sections(rows,power=2){
 const last=rows.length-1,row=new Float64Array(6)
 const at=y=>{
  let i=0
  while(i<last-1&&y>rows[i+1][0])i++
  const a=rows[max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[min(last,i+2)],t=min(1,max(0,(y-b[0])/(c[0]-b[0])))
  for(let k=1;k<6;k++){
   const p=b[k]||0,q=c[k]||0,m=(q-(a[k]||0))/((c[0]-a[0])||1),n=((d[k]||0)-p)/((d[0]-b[0])||1),l=c[0]-b[0]
   // Hermite through uneven heights.
   const t2=t*t,t3=t2*t
   row[k]=(2*t3-3*t2+1)*p+(t3-2*t2+t)*m*l+(3*t2-2*t3)*q+(t3-t2)*n*l
  }
 }
 const R=max(...rows.map(r=>r[1]+abs(r[4]||0))),front=max(...rows.map(r=>r[2]+(r[5]||0))),back=max(...rows.map(r=>r[3]-(r[5]||0)))
 return shape((x,y,z)=>{
  at(y)
  const u=x-row[4],w=z-row[5],a=max(row[1],.004),b=max(w>0?row[2]:row[3],.004)
  const k=(abs(u/a)**power+abs(w/b)**power)**(1/power),l=sqrt((u/(a*a))**2+(w/(b*b))**2)
  const d=k<1e-5?-min(a,b):k*(k-1)/max(l,1e-6)*.92,o=max(rows[0][0]-y,y-rows[last][0])
  return o<=0?max(d,o):sqrt(max(d,0)**2+o*o)
 },[-R,rows[0][0],-back,R,rows[last][0],front])
}
// Set a shape down somewhere, turned and stretched by a matrix.
export function set(mat,s){
 const m=Float64Array.from(mat),k=[0,1,2].map(i=>hypot(m[4*i],m[4*i+1],m[4*i+2])),least=min(...k)
 const inv=[0,1,2].map(i=>[m[4*i]/k[i]**2,m[4*i+1]/k[i]**2,m[4*i+2]/k[i]**2])
 const [A,B,C]=inv,[a0,b0,c0,a1,b1,c1]=s.box,box=[9e9,9e9,9e9,-9e9,-9e9,-9e9]
 for(let i=0;i<8;i++){
  const x=i&1?a1:a0,y=i&2?b1:b0,z=i&4?c1:c0
  for(let j=0;j<3;j++){const v=m[j]*x+m[4+j]*y+m[8+j]*z+m[12+j];box[j]=min(box[j],v);box[3+j]=max(box[3+j],v)}
 }
 return shape((x,y,z)=>{
  x-=m[12];y-=m[13];z-=m[14]
  return s.d(A[0]*x+A[1]*y+A[2]*z,B[0]*x+B[1]*y+B[2]*z,C[0]*x+C[1]*y+C[2]*z)*least
 },box)
}
// Push the surface in or out by a few centimetres.
export const rough=(s,fn,reach=.05)=>shape((x,y,z)=>{const d=s.d(x,y,z);return d>reach*4||d<-reach*4?d:d-fn(x,y,z)},s.box.map((v,i)=>i<3?v-reach:v+reach))
export const twin=s=>[s,shape((x,y,z)=>s.d(-x,y,z),[-s.box[3],s.box[1],s.box[2],-s.box[0],s.box[4],s.box[5]])]
export const both=s=>join(twin(s))
export const cut=(a,b,k=0)=>shape((x,y,z)=>-smin(-a.d(x,y,z),b.d(x,y,z),k),a.box)
export const shared=(a,b,k=0)=>shape((x,y,z)=>-smin(-a.d(x,y,z),-b.d(x,y,z),k),a.box)

export function smin(a,b,k){
 if(k<=0)return min(a,b)
 const h=max(k-abs(a-b),0)/k
 return min(a,b)-h*h*h*k/6
}

// The lump ------------------------------------------------------------------
export class Clay{
 constructor(){this.parts=[]}
 // `bone` moves the part: a joint, weights by joint or a function of a point.
 // `tone` names its paint. `k` is how far it runs into its neighbours.
 add(s,{bone=0,tone='',k=.03,soft=.03,cut:hole=false}={}){
  for(const one of Array.isArray(s)?s:[s])this.parts.push({d:one.d,box:one.box,bone,tone,k,soft,hole})
  return this
 }
 carve(s,o={}){return this.add(s,{...o,cut:true})}
 near(x0,y0,z0,x1,y1,z1){
  return this.parts.filter(({box:b,k})=>b[0]-k<=x1&&b[3]+k>=x0&&b[1]-k<=y1&&b[4]+k>=y0&&b[2]-k<=z1&&b[5]+k>=z0)
 }
 value(x,y,z,parts=this.parts){
  let d=1e9
  for(const p of parts){
   const {box:b,k}=p
   if(p.hole){
    // Outside its box a hole changes nothing.
    const far=hypot(max(b[0]-x,0,x-b[3]),max(b[1]-y,0,y-b[4]),max(b[2]-z,0,z-b[5]))
    if(far>k-d&&far>0)continue
    d=-smin(-d,p.d(x,y,z),k)
    continue
   }
   const far=max(b[0]-x,0,x-b[3],b[1]-y,y-b[4],b[2]-z,z-b[5])
   if(far>d+k)continue
   d=smin(d,p.d(x,y,z),k)
  }
  return d
 }
 // Take off the skin. `cell` is the size of one patch. Everything around it
 // that throws shade goes in `among`.
 skin(cell,{among=[],paint,clip}={}){
  const parts=this.parts,solid=parts.filter(p=>!p.hole),all=around(solid)
  const pad=cell*2.5,b=clip||[all[0]-pad,all[1]-pad,all[2]-pad,all[3]+pad,all[4]+pad,all[5]+pad]
  const [nx,ny,nz]=[0,1,2].map(i=>ceil((b[i+3]-b[i])/cell)+1)
  if(nx*ny*nz>4e7)throw Error('Too much clay')
  const grid=new Float32Array(nx*ny*nz).fill(1),id=(i,j,k)=>i+nx*(j+ny*k),B=4
  const live=[]
  for(let k=0;k<nz-1;k+=B)for(let j=0;j<ny-1;j+=B)for(let i=0;i<nx-1;i+=B){
   const x=b[0]+i*cell,y=b[1]+j*cell,z=b[2]+k*cell,s=B*cell,near=this.near(x-s,y-s,z-s,x+2*s,y+2*s,z+2*s)
   if(!near.length)continue
   const d=this.value(x+s/2,y+s/2,z+s/2,near)
   if(abs(d)>s*1.3){
    if(d<0)for(let w=k;w<=min(k+B,nz-1);w++)for(let v=j;v<=min(j+B,ny-1);v++)for(let u=i;u<=min(i+B,nx-1);u++){const a=id(u,v,w);if(grid[a]===1)grid[a]=-1}
    continue
   }
   live.push([i,j,k,near])
  }
  const done=new Uint8Array(grid.length)
  for(const [i,j,k,near] of live)for(let w=k;w<=min(k+B,nz-1);w++)for(let v=j;v<=min(j+B,ny-1);v++)for(let u=i;u<=min(i+B,nx-1);u++){
   const a=id(u,v,w)
   if(done[a])continue
   done[a]=1;grid[a]=this.value(b[0]+u*cell,b[1]+v*cell,b[2]+w*cell,near)
  }
  const verts=[],home=new Map(),met=new Map(),e=cell*.3
  const slope=(x,y,z,near,h=e)=>{
   // Four corners of a tetrahedron give the direction of the steepest way out.
   const a=this.value(x+h,y-h,z-h,near),b=this.value(x-h,y-h,z+h,near),c=this.value(x-h,y+h,z-h,near),d=this.value(x+h,y+h,z+h,near)
   const u=a-b-c+d,v=-a-b+c+d,w=-a+b-c+d,l=hypot(u,v,w)||1
   return [u/l,v/l,w/l]
  }
  for(const [bi,bj,bk,near] of live)for(let k=bk;k<min(bk+B,nz-1);k++)for(let j=bj;j<min(bj+B,ny-1);j++)for(let i=bi;i<min(bi+B,nx-1);i++){
   let mask=0
   for(let c=0;c<8;c++)if(grid[id(i+(c&1),j+(c>>1&1),k+(c>>2))]<0)mask|=1<<c
   if(!mask||mask===255)continue
   const hits=[]
   let mx=0,my=0,mz=0
   for(const [p,q] of EDGES){
    if((mask>>p&1)===(mask>>q&1))continue
    const f=grid[id(i+(p&1),j+(p>>1&1),k+(p>>2))],g=grid[id(i+(q&1),j+(q>>1&1),k+(q>>2))],t=f/(f-g)
    const x=b[0]+(i+(p&1)+((q&1)-(p&1))*t)*cell,y=b[1]+(j+(p>>1&1)+((q>>1&1)-(p>>1&1))*t)*cell,z=b[2]+(k+(p>>2)+((q>>2)-(p>>2))*t)*cell
    // Four patches meet on every edge and share its tangent plane.
    const key=id(i+(p&1),j+(p>>1&1),k+(p>>2))*3+(q-p>>1)
    let hit=met.get(key)
    if(!hit)met.set(key,hit=[x,y,z,...slope(x,y,z,near)])
    hits.push(hit);mx+=x;my+=y;mz+=z
   }
   const n=hits.length
   mx/=n;my/=n;mz/=n
   // Lean towards the place where all the tangent planes meet.
   const planes=hits
   let x=mx,y=my,z=mz
   for(let step=0;step<9;step++){
    let u=0,v=0,w=0
    for(const [a,b,c,nx,ny,nz] of planes){const d=nx*(a-x)+ny*(b-y)+nz*(c-z);u+=nx*d;v+=ny*d;w+=nz*d}
    x+=u*1.3/n;y+=v*1.3/n;z+=w*1.3/n
   }
   const lim=cell*.62
   x=min(mx+lim,max(mx-lim,x));y=min(my+lim,max(my-lim,y));z=min(mz+lim,max(mz-lim,z))
   home.set(id(i,j,k),verts.length)
   verts.push({pos:[x,y,z],near})
  }
  const faces=[]
  const step=[1,nx,nx*ny]
  for(const [bi,bj,bk] of live)for(let k=bk;k<min(bk+B,nz-1);k++)for(let j=bj;j<min(bj+B,ny-1);j++)for(let i=bi;i<min(bi+B,nx-1);i++){
   const at=[i,j,k],a=id(i,j,k)
   for(let axis=0;axis<3;axis++){
    const inside=grid[a]<0
    if(inside===grid[a+step[axis]]<0)continue
    const u=(axis+1)%3,v=(axis+2)%3
    if(!at[u]||!at[v])continue
    const f=[a,a-step[u],a-step[u]-step[v],a-step[v]].map(q=>home.get(q))
    if(f.some(q=>q===undefined))continue
    if(new Set(f).size===4)faces.push({vertices:inside?f:f.reverse(),group:'clay'})
   }
  }
  // Only what is within reach can throw shade. Neighbours share one list.
  const shade=[this,...among],around_=new Map(),room=.4,far=SHADE.at(-1)[0]
  const shading=(x,y,z)=>{
   const i=floor(x/room),j=floor(y/room),k=floor(z/room),key=(i+64)*16384+(j+64)*128+k+64
   let list=around_.get(key)
   if(!list){
    const box=[i,j,k].map(v=>v*room-far),end=[i,j,k].map(v=>(v+1)*room+far)
    around_.set(key,list=shade.map(o=>[o,o.near(...box.map(v=>v-far),...end.map(v=>v+far))]).filter(q=>q[1].length))
   }
   return list
  }
  for(const p of verts){
   const [x,y,z]=p.pos,near=p.near,casts=shading(x,y,z)
   p.normal=slope(x,y,z,near,cell*.55)
   const [a,c,d]=p.normal
   // How closed in this spot is, and whether it is an edge or a crease.
   let hidden=0
   for(const [t,w] of SHADE){
    let v=t
    for(const [o,list] of casts)v=min(v,o.value(x+a*t,y+c*t,z+d*t,list))
    hidden+=max(0,t-v)/t*w
   }
   p.open=max(0,1-hidden)
   const h=cell*1.5,mid=this.value(x,y,z,near)
   p.edge=(this.value(x+h,y,z,near)+this.value(x-h,y,z,near)+this.value(x,y+h,z,near)+this.value(x,y-h,z,near)+this.value(x,y,z+h,near)+this.value(x,y,z-h,near)-6*mid)/h
   // Whoever is nearest lends its paint. Bones mix wherever parts meet.
   let least=1e9,cutBy=null,deep=-1e9
   const list=near.filter(q=>!q.hole).map(q=>{const d=q.d(x,y,z);if(d<least)least=d;return [q,d]})
   for(const q of near)if(q.hole&&q.tone){const d=-q.d(x,y,z);if(d>deep){deep=d;cutBy=q}}
   p.tones={};p.weights={}
   let sum=0,best=null
   for(const [q,d] of list){
    const t=exp(-(d-least)/.011)
    if(t>.004){p.tones[q.tone]=(p.tones[q.tone]||0)+t;sum+=t}
    if(!best||d<best[1])best=[q,d]
    const w=exp(-(d-least)/q.soft)
    if(w<.02)continue
    const bone=typeof q.bone==='function'?q.bone(x,y,z):q.bone
    if(typeof bone==='number')p.weights[bone]=(p.weights[bone]||0)+w
    else for(const j in bone)if(bone[j]>0)p.weights[j]=(p.weights[j]||0)+w*bone[j]
   }
   for(const t in p.tones)p.tones[t]/=sum
   p.tone=best[0].tone
   if(cutBy&&deep>-cell*.8&&deep>least-cell*.6){p.tone=cutBy.tone;p.tones={[cutBy.tone]:1}}
   let total=0
   for(const j in p.weights)total+=p.weights[j]
   for(const j in p.weights)p.weights[j]/=total
   p.light=1;p.near=null
   p.binding=encode(p.weights)
  }
  return {v:verts,faces,paint}
 }
}
const EDGES=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]]
const SHADE=[[.025,.2],[.06,.24],[.13,.26],[.26,.24],[.5,.2]]

// Lay a finished skin into a mesh. `paint` returns a colour and a material.
export function lay(m,{v,faces},paint){
 const ids=v.map(p=>{
  const [c,mat,uv]=paint(p),[x,y,z]=p.pos
  const id=m.vertex(p.pos,p.normal,uv||[x+z*.31,y+z*.15],c,mat)
  m.v[id*14+12]=p.binding[0];m.v[id*14+13]=p.binding[1]
  return id
 })
 for(const {vertices:[a,b,c,d]} of faces){
  // Split the patch along its shorter diagonal.
  const l=(i,j)=>(v[i].pos[0]-v[j].pos[0])**2+(v[i].pos[1]-v[j].pos[1])**2+(v[i].pos[2]-v[j].pos[2])**2
  if(l(a,c)<=l(b,d)){m.tri(ids[a],ids[b],ids[c]);m.tri(ids[a],ids[c],ids[d])}
  else{m.tri(ids[b],ids[c],ids[d]);m.tri(ids[b],ids[d],ids[a])}
 }
 return ids.length
}
export const turned=(...all)=>all.reduce(mul)
export {hypot,atan2,sin,cos}
