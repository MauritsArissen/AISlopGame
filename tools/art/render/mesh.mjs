import {I,T,X,Y,Z,S,chain,mul,point,norm,cross,sub,add,times,rgb,PI,TAU} from './math.mjs'
export const stride=14
const white=[1,1,1]
export const dye=(c,t)=>times(rgb(c),t)
export class Mesh{
 constructor(){this.v=[];this.idx=[];this.m=I();this.bone=0;this.wind=0;this.tint=white}
 // Record the wick in mesh coordinates alongside the geometry. The packer
 // then instances both with the very same transform.
 light(x,y,z,reach,gain,color='ff9042',pulse=.05){
  const pos=point(this.m,[x,y,z])
  const tone=rgb(color).map(c=>c*gain)
  if(![...pos,...tone,reach,pulse].every(Number.isFinite)||reach<=0)throw Error('Invalid lamp')
  ;(this.lamps??=[]).push({pos,reach,tone,pulse})
 }
 at(mat,fn){
  const before=this.m
  this.m=mul(before,mat)
  fn(this)
  this.m=before
 }
 part(i,fn){const b=this.bone;this.bone=i;fn();this.bone=b}
 vertex(p,n,uv,c,tex,wind=this.wind){
  let i=this.v.length/stride
  let [x,y,z]=point(this.m,p),[a,b,d]=norm(point(this.m,n,0))
  const [r,g,h]=rgb(c)
  this.v.push(x,y,z,a,b,d,uv[0],uv[1],r*this.tint[0],g*this.tint[1],h*this.tint[2],tex,this.bone,wind)
  return i
 }
 tri(i,j,k){this.idx.push(i,j,k)}
 face(a,b,c,d,col,tex=-1,u=1,v=1,normal=null,wind=this.wind){
  let n=normal||norm(cross(sub(b,a),sub(c,a)))
  let i=this.vertex(a,n,[0,v],col,tex),j=this.vertex(b,n,[u,v],col,tex),k=this.vertex(c,n,[u,0],col,tex,wind)
  this.tri(i,j,k)
  if(d)this.tri(i,k,this.vertex(d,n,[0,0],col,tex,wind))
 }
 // Horizontal contour loft. A ring holds y, radii, centre offset and twist.
 loft(rows,sides,col,tex=-1,{power=1,phase=0,smooth=true,u=1,v=1,cap=true,warp,shade,courses}={}){
  const rings=rows.map(([y,w,d=w,x=0,z=0,a=0],j)=>{
   let result=[]
   const curve=t=>Math.sign(t)*Math.pow(Math.abs(t),power)
   for(let i=0;i<sides;i++){
    let t=i*TAU/sides+phase+a
    let pt=[x+w*curve(Math.sin(t)),y,z+d*curve(Math.cos(t))]
    result.push(warp?warp(pt,t,j,i):pt)
   }
   return result
  })
  let last=rows.length-1,base=this.v.length/stride
  if(courses){
   // Cut stone on a battered wall. Match the mortar across the seam,
   // keeping a common course height even over short projecting bands.
   const [across,up]=courses
   const widths=rings.map(line=>line.map((p,i)=>Math.hypot(...sub(line[(i+1)%sides],p))))
   const longest=widths[rows.slice(1).reduce((j,row,i)=>Math.abs(row[0]-rows[i][0])>Math.abs(rows[j+1][0]-rows[j][0])?i:j,0)]
   function sum(a,b){return a+b}
   const repeat=2*Math.max(1,Math.round(longest.reduce(sum)*across/2))
   const seam=[0],scale=repeat/longest.reduce(sum)
   for(const width of longest)seam.push(seam.at(-1)+width*scale)
   let y=0
   for(let j=0;j<last;j++){
    const next=y-Math.hypot(...sub(rings[j+1][0],rings[j][0]))*up
    for(let i=0;i<sides;i++){
     const k=(i+1)%sides,a=rings[j][i],b=rings[j][k],c=rings[j+1][k],d=rings[j+1][i]
     const n=norm(cross(sub(b,a),sub(c,a))),tone=shade?shade(col,j,i):col
     const p=this.vertex(a,n,[seam[i],y],tone,tex)
     this.vertex(b,n,[seam[i+1],y],tone,tex)
     this.vertex(c,n,[seam[i+1],next],tone,tex)
     this.vertex(d,n,[seam[i],next],tone,tex)
     this.tri(p,p+1,p+2);this.tri(p,p+2,p+3)
    }
    y=next
   }
  }else if(smooth){
   for(let j=0;j<=last;j++)for(let i=0;i<=sides;i++){
    const line=rings[j],k=i%sides
    let across=sub(line[(i+1)%sides],line[(i+sides-1)%sides])
    let up=sub(rings[Math.min(last,j+1)][k],rings[Math.max(0,j-1)][k])
    let n=norm(cross(across,up))
    if(rows[last][0]<rows[0][0])n=times(n,-1)
    let id=this.vertex(line[k],n,[u*i/sides,(1-j/last)*v],shade?shade(col,j,i):col,tex)
    if(i>0&&j>0){let a=id-sides-2;this.tri(a,a+1,id);this.tri(a,id,id-1)}
   }
  }else{
   for(let j=0;j<last;j++)for(let i=0;i<sides;i++){
    let k=(i+1)%sides
    this.face(rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i],shade?shade(col,j,i):col,tex,u,v)
   }
  }
  if(cap)for(let j of [0,last]){
   let n=[0,(j===0?-1:1)*Math.sign(rows[last][0]-rows[0][0]),0]
   const row=rings[j].map((p,i)=>this.vertex(p,n,[.5+Math.sin(i*TAU/sides)*.5,.5+Math.cos(i*TAU/sides)*.5],col,tex))
   for(let i=2;i<sides;i++)this.tri(row[0],row[i-1],row[i])
  }
 }
 // Curved rods, swept horns, roots and trim. Each point includes the local radius.
 tube(path,col,tex=-1,sides=7,ratio=1){
  let prev=null,guide=null
  for(let j=0;j<path.length;j++){
   let center=path[j].slice(0,3),rad=path[j][3]
   let axis=norm(sub(path[Math.min(j+1,path.length-1)].slice(0,3),path[Math.max(0,j-1)].slice(0,3)))
   if(!guide)guide=Math.abs(axis[2])<.9?[0,0,1]:[1,0,0]
   let x=norm(cross(axis,guide)),z=cross(x,axis);guide=z
   let row=[]
   for(let i=0;i<=sides;i++){
    let a=TAU*i/sides,n=add(times(x,Math.sin(a)),times(z,Math.cos(a)))
    let p=add(center,add(times(x,rad*Math.sin(a)),times(z,rad*ratio*Math.cos(a))))
    let k=this.vertex(p,n,[i/sides,j/(path.length-1)],col,tex);row.push(k)
    if(prev&&i){this.tri(prev[i-1],prev[i],k);this.tri(prev[i-1],k,k-1)}
   }
   if(!j||j===path.length-1)for(let i=2;i<sides;i++)this.tri(row[0],row[i-1],row[i])
   prev=row
  }
 }
 beam(a,b,w,d,col,tex=6,bevel=.12){
  let [x,y,z]=sub(b,a),l=Math.hypot(x,y,z)
  this.at(chain(T(...a),Y(Math.atan2(x,z)),X(Math.atan2(Math.hypot(x,z),y))),()=>this.timber(0,l*.5,0,w,l,d,col,tex,bevel))
 }
 timber(x,y,z,width,height,depth,col,tex=6,bevel=.14){
  let w=width/2,d=depth/2,h=height/2,c=Math.min(w,d)*bevel
  const xy=c?[[w-c,d],[w,d-c],[w,-d+c],[w-c,-d],[-w+c,-d],[-w,-d+c],[-w,d-c],[-w+c,d]]:[[w,d],[w,-d],[-w,-d],[-w,d]]
  let bottom=[],top=[]
  for(let i=0;i<xy.length;i++){
   let [a,b]=xy[i],[u,v]=xy[(i+1)%xy.length],p=[x+a,y-h,z+b],q=[x+u,y-h,z+v],r=[x+u,y+h,z+v],s=[x+a,y+h,z+b]
   const wide=Math.max(.22,Math.hypot(u-a,v-b)*.42),tall=Math.max(.33,height*.34)
   if(tex<0||!c)this.face(p,q,r,s,col,tex,wide,tall)
   else{
    // Chamfers are rubbed pale. Dirt gathers towards the foot.
    const n=norm(cross(sub(q,p),sub(r,p))),tone=i%2?.97:1.3,ids=[p,q,r,s].map((v,k)=>
     this.vertex(v,n,[k===1||k===2?wide:0,k<2?tall:0],dye(col,tone*(k<2?.8:1.06)),tex))
    this.tri(ids[0],ids[1],ids[2]);this.tri(ids[0],ids[2],ids[3])
   }
   bottom.push(this.vertex(p,[0,-1,0],[a*.4,b*.4],col,tex));top.push(this.vertex(s,[0,1,0],[a*.4,b*.4],col,tex))
  }
  for(let i=2;i<xy.length;i++){this.tri(bottom[0],bottom[i-1],bottom[i]);this.tri(top[0],top[i],top[i-1])}
 }
 relief(points,depth,col,tex=-1){
  const front=points.map(([x,y,z=0])=>[x,y,z]),back=front.map(([x,y,z])=>[x,y,z-depth])
  const center=times(front.reduce(add),1/front.length)
  for(let i=0;i<front.length;i++){
   let k=(i+1)%front.length
   this.face(front[i],front[k],center,null,col,tex,1,1,[0,0,1])
   if(depth){
    this.face(back[i],back[k],front[k],front[i],col,tex)
    this.face(back[i],back[k],add(center,[0,0,-depth]),null,col,tex,1,1,[0,0,-1])
   }
  }
 }
 loop(x,y,z,r,w,col,tex=-1,n=18,ratio=1){
  const ps=[]
  for(let i=0;i<=n;i++)ps.push([x+r*Math.cos(i*TAU/n),y+r*ratio*Math.sin(i*TAU/n),z,w])
  this.tube(ps,col,tex,5)
 }
 card(x,y,z,w,h,yaw,lean,tilt,tex,col,wind=1){
  this.at(chain(T(x,y,z),Y(yaw),Z(tilt),X(lean)),()=>this.face([-w/2,-h/2,0],[w/2,-h/2,0],[w/2,h/2,0],[-w/2,h/2,0],col,tex,1,1,[0,.9,.3],wind))
 }
 // A spray of leaves, domed like a cupped hand and facing `out`. Its normals
 // fan away from `heart`, so light wraps a whole crown instead of one card.
 spray([x,y,z],out,w,h,roll,tex,col,wind,heart,{bend=.2,flat=false,soft=.55}={}){
  const f=norm(out),guide=Math.abs(f[1])>.93?[Math.sin(roll*7),0,Math.cos(roll*7)]:[0,1,0]
  const side=norm(cross(guide,f)),rise=cross(f,side),c=Math.cos(roll),s=Math.sin(roll)
  const u=add(times(side,c),times(rise,s)),v=add(times(rise,c),times(side,-s))
  const n=flat?1:2,grid=[]
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
   const a=i/n*2-1,b=j/n*2-1
   const p=add(add([x,y,z],times(f,(.5-(a*a+b*b)*.5)*bend*w)),add(times(u,a*w*.5),times(v,b*h*.5)))
   const away=norm(sub(p,heart))
   const normal=norm(add(add(times(away,1-soft*.5),times(f,soft*.5)),[0,.16,0]))
   // The lower inside of a crown receives less of the sky.
   const shade=.9+.13*b+.07*away[1]
   grid.push(this.vertex(p,normal,[i/n,1-j/n],dye(col,shade),tex,wind*(.72+.28*b)))
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const k=j*(n+1)+i
   this.tri(grid[k],grid[k+1],grid[k+n+2]);this.tri(grid[k],grid[k+n+2],grid[k+n+1])
  }
 }
 // Leaves around one bough end, spread evenly over a slightly flattened ball.
 clump([x,y,z],r,count,tex,col,wind,heart,random,{low=false,size=1.42,squash=.8}={}){
  const start=random()*TAU
  for(let i=0;i<count;i++){
   const up=1-(i+.5)/count*1.62,ring=Math.sqrt(Math.max(0,1-up*up)),a=start+i*2.39996
   const out=[ring*Math.sin(a),up,ring*Math.cos(a)]
   const at=[x+out[0]*r*.66,y+out[1]*r*.66*squash,z+out[2]*r*.66]
   // Nobody sees the side that faces the trunk.
   const inner=norm(sub(heart,[x,y,z]))
   if(out[0]*inner[0]+out[1]*inner[1]+out[2]*inner[2]>.72)continue
   const wide=r*size*(.88+random()*.27)
   this.spray(at,add(out,[0,.12,0]),wide,wide*.88,(random()-.5)*1.1,tex,dye(col,.83+.2*(up*.5+.5)+random()*.11),wind,heart,{flat:low})
  }
 }
 blob(x,y,z,w,d,c=[.45,.45,.45]){
  this.face([x-w,y,z+d],[x+w,y,z+d],[x+w,y,z-d],[x-w,y,z-d],c,-5)
 }
}

