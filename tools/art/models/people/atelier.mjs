// The tailor's table. Clothes for the people of the towns are cut from a
// block, a calm copy of the body without its muscles. A pattern is a set of
// rules that say which side of a line the cloth is on. Every piece keeps the
// influences of the skin beneath it, so a coat bends exactly as its wearer.
import {TAU,T,chain,add,sub,cross,dot,norm,times,point,rgb} from '../../render/math.mjs'
import {inverseBind,encode} from '../../render/cage.mjs'
import {ease} from '../../render/weights.mjs'
import {stride} from '../../render/mesh.mjs'
import {figure,reach,person} from './body.mjs'
import {skinOf} from './fitting.mjs'
import {fabric,shade,spline} from './sculpt.mjs'

const {sin,cos,abs,min,max,hypot,PI,atan2,floor,round}=Math
const lerp=(a,b,t)=>a+(b-a)*t
export {ease,lerp}

const blocks=new WeakMap()
// Relax the sculpture until the furrows are gone, but never inside the body.
function block(sculpture){
 if(blocks.has(sculpture))return blocks.get(sculpture)
 const {v,faces}=sculpture,near=v.map(()=>new Set()),calm=new Uint8Array(v.length)
 for(const {vertices:f,group} of faces){
  const still=/^head|finger|thumb|palm/.test(group)
  for(let j=0;j<f.length;j++){
   if(still)calm[f[j]]=1
   near[f[j]].add(f[(j+1)%f.length]);near[f[j]].add(f.at(j-1))
  }
 }
 let p=v.map(a=>a.pos)
 for(let k=0;k<7;k++)p=p.map((q,i)=>{
  if(calm[i])return q
  const c=[0,0,0]
  for(const n of near[i])for(let d=0;d<3;d++)c[d]+=p[n][d]/near[i].size
  const out=[0,1,2].map(d=>lerp(q[d],c[d],.6)),{pos,normal:n}=v[i]
  const h=n[0]*(out[0]-pos[0])+n[1]*(out[1]-pos[1])+n[2]*(out[2]-pos[2])
  return h<0?out.map((x,d)=>x-n[d]*h):out
 })
 const normals=v.map(()=>[0,0,0])
 for(const {vertices:f} of faces){
  const n=cross(sub(p[f[2]],p[f[0]]),sub(p[f[3]??f[0]],p[f[1]]))
  for(const i of f)for(let d=0;d<3;d++)normals[i][d]+=n[d]
 }
 const out=v.map((a,i)=>({q:a.pos,b:p[i],n:norm(normals[i]),w:a.weights,light:a.light}))
 blocks.set(sculpture,out)
 return out
}
const mixed=(a,b,t)=>{
 const w={}
 for(const [k,x] of Object.entries(a.w))w[k]=x*(1-t)
 for(const [k,x] of Object.entries(b.w))w[k]=(w[k]||0)+x*t
 const v=(x,y)=>x.map((p,i)=>lerp(p,y[i],t))
 return {q:v(a.q,b.q),b:v(a.b,b.b),n:norm(v(a.n,b.n)),w,light:lerp(a.light,b.light,t)}
}
function stitch(m,p,n,uv,c,mat,w){
 const id=m.vertex(p,n,uv,c,mat),[ids,packed]=encode(w)
 m.v[id*stride+12]=ids;m.v[id*stride+13]=packed
 return id
}
export const garment=(...names)=>(cut,name)=>names.some(k=>k===cut||k===cut+':'+name)
export const trunk=garment('chest:tunic','shirt:yoke','pants:seat')

// Cut one piece. `on` picks the parts of the body it lies over, `keep` holds
// distances to its edges, positive on the cloth. `lift` is the space between
// skin and cloth. Open edges are folded under so the cloth has a thickness.
export function cut(m,a,{on,keep=[],lift=.01,color='ffffff',mat=fabric,lip=.012,side=0,loose=1}){
 const sculpture=figure(a),base=block(sculpture),pool=[],ids=new Map(),seams=new Map()
 const height=typeof lift==='function'?lift:()=>lift
 const paint=typeof color==='function'?color:()=>color
 const own=i=>{
  if(!ids.has(i)){ids.set(i,pool.length);pool.push(base[i])}
  return ids.get(i)
 }
 let polys=[]
 for(const {group,vertices} of sculpture.faces){
  const [part,name]=group.split(':')
  if(!on(part,name))continue
  if(side&&vertices.reduce((s,i)=>s+base[i].q[0],0)*side<0)continue
  polys.push(vertices.map(own))
 }
 for(const [k,f] of keep.entries()){
  const d=new Map(),far=i=>{if(!d.has(i))d.set(i,f(pool[i].q,pool[i]));return d.get(i)}
  const next=[]
  for(const poly of polys){
   const inside=poly.map(i=>far(i)>0)
   if(inside.every(Boolean)){next.push(poly);continue}
   if(!inside.some(Boolean))continue
   const out=[]
   poly.forEach((i,j)=>{
    const o=poly[(j+1)%poly.length]
    if(inside[j])out.push(i)
    if(inside[j]!==inside[(j+1)%poly.length]){
     const key=k+'/'+min(i,o)+'/'+max(i,o)
     if(!seams.has(key)){
      const [x,y]=i<o?[i,o]:[o,i],u=far(x),v=far(y)
      seams.set(key,pool.length);pool.push(mixed(pool[x],pool[y],u/(u-v)))
     }
     out.push(seams.get(key))
    }
   })
   if(out.length>2)next.push(out)
  }
  polys=next
 }
 if(!polys.length)return
 const at=pool.map(()=>null),normals=pool.map(()=>[0,0,0]),edges=new Map()
 for(const i of new Set(polys.flat())){
  const p=pool[i],from=loose===1?p.b:p.q.map((x,d)=>lerp(x,p.b[d],loose))
  at[i]=add(from,times(p.n,height(p.q,p)))
 }
 for(const f of polys){
  let n=[0,0,0]
  for(let j=2;j<f.length;j++)n=add(n,cross(sub(at[f[j-1]],at[f[0]]),sub(at[f[j]],at[f[0]])))
  for(let j=0;j<f.length;j++){
   for(let d=0;d<3;d++)normals[f[j]][d]+=n[d]
   const x=f[j],y=f[(j+1)%f.length],key=min(x,y)+'/'+max(x,y)
   edges.set(key,edges.has(key)?null:[x,y])
  }
 }
 const verts=new Map(),vertex=i=>{
  if(!verts.has(i)){
   const p=pool[i],n=hypot(...normals[i])>1e-9?norm(normals[i]):p.n
   normals[i]=n
   const c=paint(p.q,p)
   verts.set(i,stitch(m,at[i],n,[at[i][0]+at[i][2]*.31,at[i][1]+at[i][2]*.15],c,mat,p.w))
  }
  return verts.get(i)
 }
 for(const f of polys)for(let j=2;j<f.length;j++)m.tri(vertex(f[0]),vertex(f[j-1]),vertex(f[j]))
 // Hems roll over a rounded edge and disappear towards the skin.
 const rims=new Map()
 for(const e of edges.values())if(e&&lip){
  const [x,y]=e,along=sub(at[y],at[x])
  const out=norm(cross(along,add(normals[x],normals[y])))
  for(const i of e){
   const s=rims.get(i)||[0,0,0]
   rims.set(i,add(s,out))
  }
 }
 const lips=new Map(),fold=i=>{
  if(!lips.has(i)){
   const p=pool[i],n=normals[i],o=norm(rims.get(i)),deep=min(lip,height(p.q,p)+.004),c=shade(paint(p.q,p),1.06)
   const row=[[0,0,n],[.3,.3,norm(add(n,o))],[.75,.34,norm(add(times(n,-.3),o))],[1.1,-.12,norm(sub(o,n))]]
   lips.set(i,row.map(([u,v,normal])=>{
    const q=add(at[i],add(times(n,-deep*u),times(o,deep*v)))
    return stitch(m,q,normal,[q[0]+q[2]*.31,q[1]+q[2]*.15],u>1?shade(c,.62):c,mat,p.w)
   }))
  }
  return lips.get(i)
 }
 for(const e of edges.values())if(e&&lip){
  const u=fold(e[0]),v=fold(e[1])
  for(let j=1;j<u.length;j++){m.tri(u[j-1],v[j-1],v[j]);m.tri(u[j-1],v[j],u[j])}
 }
}
// The same pattern with a border of its own along one of its edges.
export function bordered(m,a,{edge,width=.02,trim,trimMat,raise=.0035,...rest}){
 const keep=rest.keep||[],lift=rest.lift??.01,h=typeof lift==='function'?lift:()=>lift
 cut(m,a,{...rest,keep:[...keep,(q,p)=>edge(q,p)-width*.6]})
 cut(m,a,{...rest,keep:[...keep,edge,(q,p)=>width-edge(q,p)],lift:(q,p)=>h(q,p)+raise,color:trim,mat:trimMat??rest.mat})
}
// Where a point lies along an arm: .419 at the shoulder, .115 at the elbow
// and -.18 at the wrist.
export function arm(a,i){
 const to=inverseBind(reach(person(a),i))
 return q=>point(to,q)
}

const zones={}
// The nearest cloth or skin beneath a point, and which way is out.
export function onto(a,p,zone='trunk'){
 const skin=skinOf(figure(a),zone)
 let q=p,s
 for(let k=0;k<3;k++){
  s=skin.above(q)
  q=sub(q,times(s.n,s.h))
 }
 const w={}
 for(const [i,t] of s.near)for(const [k,x] of Object.entries(skin.v[i].weights))w[k]=(w[k]||0)+x*t
 return {p:q,n:s.n,w}
}
// A strap, sash or ribbon that lies on the body along a path.
export function strap(m,a,path,{width=.03,lift=.012,thick=.007,color='6b3a22',mat=fabric,zone='trunk',steps=4,taper,edge,free}={}){
 const line=spline(path,steps),n=line.length-1,ws=typeof width==='function'?width:()=>width
 const rows=line.map((p,j)=>{
  const s=onto(a,p,zone),up=typeof lift==='function'?lift(j/n):lift
  // A loose end leaves the body and hangs by itself.
  const loose=free?free(j/n):0
  return {...s,p:lerp3(add(s.p,times(s.n,up)),p.slice(0,3),loose),t:j/n}
 })
 const tone=typeof color==='function'?color:()=>color
 const shape=[[-1,-.9],[-.93,.35],[-.72,1],[0,1.12],[.72,1],[.93,.35],[1,-.9]]
 let prev
 for(const [j,r] of rows.entries()){
  const along=norm(sub(rows[min(n,j+1)].p,rows[max(0,j-1)].p)),x=norm(cross(r.n,along)),k=ws(r.t)*.5*(taper?taper(r.t):1)
  const line=shape.map(([u,h],i)=>{
   const p=add(r.p,add(times(x,u*k),times(r.n,h*thick)))
   const normal=norm(add(times(r.n,i===0||i===6?.1:1),times(x,u*(abs(u)>.8?1.2:.12))))
   const c=edge&&abs(u)>.8?edge:tone(r.t,u)
   return stitch(m,p,normal,[u*k*4,r.t*3],shade(c,(abs(u)>.95?.72:1)*(.97+.06*cos(j*2.1))),mat,r.w)
  })
  if(prev)for(let i=1;i<line.length;i++){m.tri(prev[i-1],prev[i],line[i]);m.tri(prev[i-1],line[i],line[i-1])}
  prev=line
 }
}
const lerp3=(a,b,t)=>t?a.map((x,i)=>lerp(x,b[i],t)):a

// A solid thing pinned to the body: a buckle, a pouch, a ring of keys. +Z
// points away from the wearer and +Y up along the cloth.
export function pin(m,a,p,draw,{lift=.01,zone='trunk',turn}={}){
 const s=onto(a,p,zone),z=s.n,x=norm(cross([0,1,0],z)),y=cross(z,x),q=add(s.p,times(z,lift)),start=m.v.length
 m.at([...x,0,...y,0,...z,0,...q,1],()=>turn?m.at(turn,draw):draw())
 const [ids,w]=encode(s.w)
 for(let i=start;i<m.v.length;i+=stride){m.v[i+12]=ids;m.v[i+13]=w}
}

// How far the body reaches from its middle, for every height and direction.
const outlines=new WeakMap()
const bins=48,tall=48,low=-1.02,high=.32
function outline(a){
 const f=figure(a)
 if(outlines.has(f))return outlines.get(f)
 const rows=Array.from({length:tall+1},()=>new Float64Array(bins))
 const seen=new Set()
 for(const {group,vertices} of f.faces)if(/^(pants|feet|chest)/.test(group))for(const i of vertices){
  if(seen.has(i))continue
  seen.add(i)
  const [x,y,z]=f.v[i].pos
  // The boot reaches past any hem. Cloth hangs from the calf upwards.
  if(y<low||y>high||y<-.8&&hypot(abs(x)-.2,z)>.1)continue
  const j=(y-low)/(high-low)*tall,t=(atan2(x,z)/TAU+1)%1*bins,r=hypot(x,z)
  for(let u=-2;u<=2;u++)for(let v=-1;v<=1;v++){
   const row=rows[round(j)+v]
   // A flat sheet touches a round body at one place only.
   if(row){const k=(round(t)+u+bins)%bins;row[k]=max(row[k],r*cos((round(t)+u-t)*TAU/bins))}
  }
 }
 for(let k=0;k<2;k++)for(const row of rows){
  const old=[...row]
  for(let i=0;i<bins;i++)row[i]=(old[i]*2+old[(i+1)%bins]+old[(i+bins-1)%bins])/4
 }
 outlines.set(f,rows)
 return rows
}
const girth=(rows,t,y)=>{
 const j=min(tall,max(0,(y-low)/(high-low)*tall)),u=((t/TAU)%1+1)%1*bins,i=floor(u),k=min(tall-1,floor(j))
 const at=n=>lerp(rows[n][i%bins],rows[n][(i+1)%bins],u-i)
 return lerp(at(k),at(k+1),j-k)
}
// Who carries hanging cloth: the ribs at the waist, both thighs below the
// hip and a little of the shins near the ground.
export function hung(t,y,spread=1){
 const across=ease(.5+.62*sin(t)*spread),leg=ease((-.02-y)/.34),shin=.5*ease((-.44-y)/.36),ribs=.75*ease((y+.03)/.13)
 const w={0:(1-leg)*(1-ribs),1:(1-leg)*ribs}
 for(const [j,s] of [[9,1-across],[12,across]]){w[j]=leg*(1-shin)*s;w[j+1]=leg*shin*s}
 return w
}
// Rounded ridges and narrow valleys, unevenly spaced.
const wave=(t,seed)=>{
 const q=10*t+.55*sin(3*t+seed)+seed,r=17*t+.4*sin(2*t-seed)+seed*2.3
 return 1.25*abs(cos(q*.5))**.7-.75+.22*cos(r)
}
// Cloth that falls from the waist: a skirt, the tails of a coat or an apron.
// `open` limits it to an arc around the body, measured from the front.
export function falls(m,a,{top=.09,length=.8,lift=.012,flare=.12,fold=.05,hem=.035,open,color,trim,mat=fabric,trimMat=mat,seed=1,cut:edge,sway=1,pleat=1,side=.012,cols=60}){
 const rows=outline(a),from=open?open[0]:0,to=open?open[1]:TAU,n=open?max(10,round(cols*(to-from)/TAU)):cols
 const steps=max(7,round(length/.062)),end=top-length
 const below=(t,k)=>{
  const bottom=end+(edge?edge(t):0),y=lerp(top,bottom,k)
  let r=0
  for(let j=0;j<=6;j++)r=max(r,girth(rows,t,lerp(min(top,.1),max(y,-.82),j/6)))
  // At the waist cloth is drawn in, over the hip it falls straight down.
  const snug=girth(rows,t,y),free=ease((top-y)/.16),u=max(0,(top-y))
  const q=wave(t*pleat,seed),deep=fold*ease((top-y+.02)/.5)
  const R=lerp(snug,max(r,snug),free)+lift+flare*u*(1+.25*cos(2*t))+(deep*q+.004*q*(1-free))*(.6+.4*sway)
  return {p:[R*sin(t),y,R*cos(t)],q,u}
 }
 const line=(k0,k1,count,extra,paint,mat)=>{
  let prev
  const grid=Array.from({length:count+1},(_,j)=>Array.from({length:n+1},(_,i)=>below(lerp(from,to,i/n),lerp(k0,k1,j/count))))
  for(let j=0;j<=count;j++){
   const ids=grid[j].map(({p,q,u},i)=>{
    const l=grid[j][i?i-1:open?0:n-1].p,r=grid[j][i<n?i+1:open?n:1].p,up=grid[max(0,j-1)][i].p,dn=grid[min(count,j+1)][i].p
    const out=norm(cross(sub(r,l),sub(up,dn))),t=lerp(from,to,i/n),k=lerp(k0,k1,j/count)
    // Valleys are dark, ridges have seen the sun.
    const tone=(1.03+.24*q*ease(u/.35)-.14*ease((u-.1)/.8))*(j===0&&k0===0?.8:1)
    const at=add(p,times(out,extra))
    return stitch(m,at,out,[t*1.7,p[1]*2],shade(typeof paint==='function'?paint(t,k,p):paint,tone),mat,hung(t,p[1]))
   })
   if(prev)for(let i=1;i<=n;i++){m.tri(prev[i-1],ids[i-1],ids[i]);m.tri(prev[i-1],ids[i],prev[i])}
   prev=ids
  }
  return prev
 }
 const seam=trim?1-hem/length:1
 line(0,seam,steps,0,color,mat)
 if(trim)line(seam-.004,1,1,.0035,trim,trimMat)
 // Turn the bottom edge under and close the sides of an open panel.
 const under=Array.from({length:n+1},(_,i)=>{
  const t=lerp(from,to,i/n),{p}=below(t,1),w=hung(t,p[1]),d=norm([-p[0],0,-p[2]]),c=trim||color,tone=typeof c==='function'?c(t,1,p):c
  return [[.0035,0,-.4],[-.006,-.007,-1],[-.02,.012,-.6]].map(([o,y,ny])=>stitch(m,[p[0]-d[0]*o,p[1]+y,p[2]-d[2]*o],norm([-d[0]*(o>0?1:.2),ny,-d[2]*(o>0?1:.2)]),[t,y],shade(tone,o>0?.95:.6),trim?trimMat:mat,w))
 })
 for(let i=1;i<=n;i++)for(let j=1;j<3;j++){
  m.tri(under[i-1][j-1],under[i-1][j],under[i][j]);m.tri(under[i-1][j-1],under[i][j],under[i][j-1])
 }
 if(open)for(const t of [from,to]){
  const s=t===from?-1:1,edgeAt=k=>{const {p}=below(t,k);return {p,w:hung(t,p[1])}}
  const path=Array.from({length:steps+1},(_,j)=>edgeAt(j/steps)),x=[cos(t)*s,0,-sin(t)*s],o=[sin(t),0,cos(t)]
  const tone=trim||(typeof color==='function'?color(t,.5,[0,0,0]):color)
  const strip=path.map(({p,w},j)=>[[.0045,-.012,.9,0],[.005,side*.3,.8,.6],[-.004,side*.6,0,1],[-.012,-.004,-.6,.6]].map(([u,v,a1,b1])=>
   stitch(m,add(p,add(times(o,u),times(x,v))),norm(add(times(o,a1),times(x,b1))),[u,p[1]*2],shade(tone,1),trim?trimMat:mat,w)))
  for(let j=1;j<strip.length;j++)for(let k=1;k<4;k++){
   m.tri(strip[j-1][k-1],strip[j][k-1],strip[j][k]);m.tri(strip[j-1][k-1],strip[j][k],strip[j-1][k])
  }
 }
}

// A closed roll of cloth around the neck: a scarf, a cowl or a fur collar.
export function roll(m,a,{y=.532,wide=.142,deep=.128,size=.036,slope=.05,twist=2,color,mat=fabric,fold=.007,z=.01,flat=1.15,seed=0,lay=0}){
 const k=(a.fine?.93:1.02)*(.55+.45*a.width/.86),n=30,sides=10
 const at=(u,v)=>{
  const t=u*TAU,s=v*TAU,c=cos(s),h=sin(s),r=size*(1+.12*cos(3*t+seed))+fold*cos(3*s+twist*t+seed*2)
  const X=wide*k+r*c*(1-lay*.4),Z=deep*k+r*c
  return [X*sin(t),y-slope*cos(t)-.012*cos(2*t)+r*h*flat+.008*sin(2*t+seed)-lay*r*max(0,c),Z*cos(t)+z]
 }
 const rows=[]
 for(let i=0;i<=n;i++){
  const u=i/n,row=[]
  for(let j=0;j<=sides;j++){
   const v=j/sides,p=at(u,v),nrm=norm(cross(sub(at(u,v+.01),at(u,v-.01)),sub(at(u+.005,v),at(u-.005,v))))
   const tone=.94+.16*cos(3*v*TAU+twist*u*TAU+seed*2)+.1*sin(v*TAU)-.12*max(0,-cos(v*TAU))
   row.push(stitch(m,p,nrm,[u*3,v],shade(color,tone),mat,{1:.72,2:.28}))
  }
  if(i)for(let j=1;j<=sides;j++){m.tri(rows[i-1][j-1],row[j-1],row[j]);m.tri(rows[i-1][j-1],row[j],rows[i-1][j])}
  rows.push(row)
 }
}

// A cloak rests on both shoulders and falls behind the arms.
export function cape(m,a,{length=1.2,wide=.34,color,trim,lining,hem=.04,fold=.03,mat=fabric,trimMat=mat,seed=0,notch=0,arc=1.22,over=0,back=0}){
 const k=.45+.55*a.width/.86,cols=34,rows=18
 const at=(u,v)=>{
  // u runs from the left collarbone around the back to the right one.
  const s=u*2-1,t=PI+s*arc*(1-.12*v),fall=ease((v-.07)/.16),y=v*length
  const neck=[sin(t)*.137*k,.528-.026*abs(s)**2*(1-fall),cos(t)*.121*k-.004-back*ease(v/.07)]
  const w=lerp(.262*k,wide*k+.012,ease(v*1.1)),bend=abs(s)**2.2
  const wave_=fold*ease((v-.12)/.6)*(cos(s*12.5+seed)+.4*cos(s*21+seed*2))*(1-.35*bend)
  const body=[s*w*(1-.06*bend),.512-y+.03*(1-abs(s))*0-.05*abs(s)*(1-fall)-notch*(1-abs(s))*v,-.186-back-.03*v-over*ease((v-.2)/.35)+(.128+over*.6+back*1.3)*bend*(1-.35*v)+wave_-.02*sin(PI*min(1,v*1.6))]
  return neck.map((x,i)=>lerp(x,body[i],fall))
 }
 const weights=(u,v)=>{const low=ease((v*length-.1)/.42),top=1-ease(v/.09);return {1:.3*top,23:(1-low)*(1-.3*top),15:low}}
 const sheet=(v0,v1,n,out,paint,mat)=>{
  let prev
  for(let j=0;j<=n;j++){
   const v=lerp(v0,v1,j/n),row=[]
   for(let i=0;i<=cols;i++){
    const u=i/cols,p=at(u,v),d=.004
    const nrm=norm(cross(sub(at(min(1,u+d),v),at(max(0,u-d),v)),sub(at(u,min(1,v+d)),at(u,max(0,v-d)))))
    const s=u*2-1,fold_=cos(s*12.5+seed)+.4*cos(s*21+seed*2)
    row.push(stitch(m,add(p,times(nrm,out)),nrm,[u*2.2,v*length*1.6],shade(paint,(1.03-.13*fold_*ease((v-.12)/.6)-.14*v)),mat,weights(u,v)))
   }
   if(prev)for(let i=1;i<=cols;i++){m.tri(prev[i-1],row[i-1],row[i]);m.tri(prev[i-1],row[i],prev[i])}
   prev=row
  }
 }
 sheet(0,1-hem/length,rows,0,color,mat)
 sheet(1-hem/length,1,1,.003,trim||color,trim?trimMat:mat)
 if(lining)sheet(.12,1,8,-.007,lining,mat)
 // A cord along both free edges.
 for(const u of [0,1])hang(m,Array.from({length:15},(_,j)=>({p:at(u,j/14),w:weights(u,j/14)})),.0085,trim||shade(color,.8),trim?trimMat:mat)
}
// A round cord whose points each keep their own influences.
export function hang(m,points,r,color,mat=fabric,sides=6){
 let prev
 const rad=typeof r==='function'?r:()=>r
 points.forEach(({p,w},j)=>{
  const d=norm(sub(points[min(points.length-1,j+1)].p,points[max(0,j-1)].p)),x=norm(cross(d,abs(d[2])<.9?[0,0,1]:[1,0,0])),z=cross(x,d)
  const row=Array.from({length:sides+1},(_,i)=>{
   const t=i*TAU/sides,n=add(times(x,sin(t)),times(z,cos(t)))
   return stitch(m,add(p,times(n,rad(j/(points.length-1)))),n,[i/sides,j*.3],shade(color,.94+.1*cos(t)),mat,w)
  })
  if(prev)for(let i=1;i<=sides;i++){m.tri(prev[i-1],row[i-1],row[i]);m.tri(prev[i-1],row[i],prev[i])}
  prev=row
 })
}
