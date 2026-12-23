// Cartographic pass of the native art compiler. Coordinates come from the
// collision heightfield. All marks use world space even on the close radar.
import {facing} from '../../../shared/world/plan.mjs'
import {platforms,buildings,monuments,siege,outbuildings,roomAt,bridges,trees,rocks,coastDistance,indexOf,bounds,width as across,depth,roads,smooth,settlements,rng,water} from '../../../shared/world.mjs'
import {inVault} from '../../../shared/world/tollgrave.mjs'
const {abs,min,max,hypot,floor,ceil,round,sin,cos,sqrt}=Math
export const width=4000
const scale=width/across,rows=depth*scale
const east=x=>(x-bounds.west)*scale,south=z=>(z-bounds.north)*scale
const ink=hex=>[hex>>16,(hex>>8)&255,hex&255]
const shade=(c,f)=>[c[0]*f,c[1]*f,c[2]*f]
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
const colors=[0xbba35d,0x849a51,0xa69850,0x9cac59,0x8c9a67,0x9caf61,0xafac5a,0x8a9b50,0xc0d7d9,0xa1b6c0,0xabb76c,0x8fb163,0x508061,0xb4a34c,0x93a954,0x427856,0xe7bd62,0xbedadf,0x5b5d70,0x77788a].map(ink)
const path=ink(0xe8c789),rim=ink(0x926238),brine=ink(0x214962),surf=ink(0x87c9b9)
const rock=ink(0x8b7257),umber=ink(0x503320),parchment=ink(0xdeb675)
const noise=(x,y)=>{
 let v=Math.imul(x,1263671)^Math.imul(y,813271)
 v=Math.imul(v^(v>>>15),44089)
 return ((v^(v>>>13))&0xffff)/65536
}
function wash(x,y,size){
 x/=size;y/=size
 const a=floor(x),b=floor(y),u=x-a,v=y-b
 return (noise(a,b)*(1-u)+noise(a+1,b)*u)*(1-v)+(noise(a,b+1)*(1-u)+noise(a+1,b+1)*u)*v
}
export function cartography(grid){
 const output=Buffer.alloc(width*rows*4)
 const stride=across+1
 const height=new Float32Array(stride*(depth+1))
 for(let i=0;i<height.length;i++)height[i]=grid.readInt16LE(i*6)/128
 // Nobody has charted Tollgrave. The map shows the sea it was hidden under.
 for(let z=0;z<=depth;z++)for(let x=0;x<=across;x++)if(inVault(x+bounds.west,z+bounds.north))height[x+z*stride]=water-9
 const sample=(x,y)=>{
  const a=floor(x),b=floor(y),u=x-a,v=y-b,k=a+b*stride
  return (height[k]*(1-u)+height[k+1]*u)*(1-v)+(height[k+stride]*(1-u)+height[k+1+stride]*u)*v
 }
 const density=(x,y,j)=>{
  // Interpolate the road wash at chart resolution. Nearest-cell sampling
  // would turn a winding lane into square steps on the minimap.
  const a=floor(x),b=floor(y),u=x-a,v=y-b,k=(a+b*stride)*6+j,m=k+stride*6
  return ((grid[k]*(1-u)+grid[k+6]*u)*(1-v)+(grid[m]*(1-u)+grid[m+6]*u)*v)/255
 }
 const cap=v=>max(0,min(255,round(v)))
 function dot(x,y,c,f=1){
  if(x<0||y<0||x>=width||y>=rows)return
  const p=(y*width+x)*4
  output[p]=cap(c[0]*f+output[p]*(1-f));output[p+1]=cap(c[1]*f+output[p+1]*(1-f));output[p+2]=cap(c[2]*f+output[p+2]*(1-f));output[p+3]=255
 }
 function oval(x,y,w,h,tint,alpha=1){
  for(let j=floor(y-h);j<=ceil(y+h);j++)for(let i=floor(x-w);i<=ceil(x+w);i++){
   const k=((i-x)/w)**2+((j-y)/h)**2
   if(k<=1.09)dot(i,j,tint,alpha*min(1,(1.09-k)*6.5))
  }
 }
 function line(x,y,a,b,w,c,alpha=1){
  const n=max(1,ceil(hypot(a-x,b-y)*1.71))
  for(let i=0;i<=n;i++)oval(x+(a-x)*i/n,y+(b-y)*i/n,w,w,c,alpha)
 }
 function fill(points,c,alpha=1){
  const range=points.map(p=>p[1])
  for(let j=floor(min(...range));j<=ceil(max(...range));j++){
   let l=Infinity,r=-Infinity
   for(let i=0;i<points.length;i++){
    const [x0,y0]=points[i],[x1,y1]=points[(i+1)%points.length]
    if((j<y0)===(j<y1))continue
    const u=x0+(x1-x0)*((j-y0)/(y1-y0))
    l=min(l,u);r=max(r,u)
   }
   for(let i=ceil(l);i<=floor(r);i++)dot(i,j,c,alpha)
  }
 }
 for(let y=0;y<rows;y++)for(let x=0;x<width;x++){
  const u=x/scale,v=y/scale
  const grain=wash(x,y,13)-.5
  const fleck=noise(x,y)-.5
  const fog=wash(x,y,56)-.5
  const rough=grain*.21+fleck*.052
  const h=sample(u,v)+rough
  const offset=(round(u)+round(v)*stride)*6
  const cell=grid[offset+5]&63
  const hill=h<water?0:(sample(u+1,v+1)-sample(u-1,v-1))*.145
  let c
  if(h<water){
   const depth=-coastDistance(u+bounds.west,v+bounds.north)
   const shine=cos(y*.93+1.23*sin(x*.073)+grain)
   const pale=1-smooth(-.4,49,depth+grain*6)
   c=mix(brine,ink(0x379796),max(.04,pale*.73+fog*.21))
   if(depth<0)c=mix(c,surf,.07+.22*shine)
   if(shine>.76&&noise(floor(x/31),y)>.57)c=shade(c,1.15)
   if(depth>0&&depth<32&&abs(sin(depth*.244+grain*.58))>.981)c=mix(c,surf,.47-depth*.011)
   if(h>water-.132||abs(depth-.7)<1.02)c=shade(surf,1.25)
  }else if(h<water+.147)c=umber
  else{
   const a=round(u+fog*33),b=round(v+grain*35)
   const pigment=colors[grid[(a+b*stride)*6+5]&63]||colors[cell]
   c=mix(colors[cell],pigment,.42)
   if(h<water+.32)c=mix(c,parchment,.86)
   const contour=h+60
   const hatch=(contour%1.6<.086&&abs(hill)>.026)?.84:1
   const slope=max(.54,min(1.34,.99+hill+.11*sin((x+y*.6)*.23)*abs(hill)))
   c=shade(c,slope*hatch)
   const d=density(u,v,2)+rough*.61
   if(d>.04){
    const road=mix(path,parchment,density(u,v,3))
    c=mix(c,rim,min(.7,(d-.04)*2.1))
    c=mix(c,road,max(0,min(1,(d-.24)*2.24)))
    if(d>.69)c=shade(c,.97+fog*.062+grain*.16)
   }
  }
  c=shade(c,1+grain*.14+fog*.19+fleck*.112)
  const border=min(u,v,across-u,depth-v)
  if(border<86)c=mix(c,ink(0x172b3b),.52*(1-border/86))
  dot(x,y,c)
 }
 const rand=rng(391)
 const which=t=>grid[indexOf(round(t.x),round(t.z))*6+5]&63
 function mound(t){
  const x=east(t.x),y=south(t.z),r=1.36*t.s
  const snow=[8,9,17].includes(which(t))
  const color=snow?ink(0xdbe4dd):rock
  oval(x,y,r,.49*r,umber,.57)
  fill([[x-r,y],[x-r*.17,y-r*1.22],[x+r,y]],shade(color,.61))
  fill([[x-r,y],[x-r*.17,y-r*1.22],[x+r*.04,y-.54*r],[x+.28*r,y]],shade(color,1.42))
  line(x-r,y,x-.19*r,y-r*1.22,.84,umber,.66)
 }
 // Individual landmark ridges are inked like the faceted stone and small
 // painted trees. Leave both the path wash and settlements unobstructed.
 const summits=[]
 for(let z=bounds.north+18;z<=bounds.south-18;z+=2)for(let x=bounds.west+18;x<=bounds.east-18;x+=2){
  const k=indexOf(x,z),h=height[k]
  if(h<25||height[k-2]>h||height[k+2]>h||height[k-2*stride]>h||height[k+2*stride]>h)continue
  if(settlements.some(s=>hypot(s.x-x,s.z-z)<s.r+6))continue
  summits.push({x,z,h})
 }
 const peaks=[]
 for(const t of summits.sort((a,b)=>b.h-a.h)){
  const s=min(29,2.1+t.h*.31)
  if(peaks.some(p=>hypot(p.x-t.x,p.z-t.z)<(p.s+s)*.81))continue
  peaks.push({...t,s})
 }
 for(const t of rocks)mound(t)
 for(const t of peaks.sort((a,b)=>a.z-b.z)){
  const x=east(t.x),y=south(t.z),r=t.s
  const rise=.68+rand()*.57,slant=rand()*.55-.28
  const p=(u,v)=>[x+r*(u+v*slant),y+r*v*rise]
  const top=p(-.14,-1.23),a=p(-1.04,.34),b=p(.98,.34)
  const tint=mix(colors[which(t)],rock,.36+rand()*.34)
  oval(x,y+.28*r,r,.27*r,umber,.39)
  fill([a,p(-.49,-.41),top,p(.21,-.91),p(.36,-.56),b],umber)
  fill([p(-.89,.29),p(-.39,-.406),p(-.133,-1.104),p(.22,-.23),p(.27,.29)],shade(tint,1.42))
  fill([p(.19,.317),p(.023,-.241),p(-.115,-1.072),p(.16,-.81),p(.899,.312)],shade(tint,.79))
  if(t.h>71&&which(t)!==16||[8,9,17].includes(which(t))){
   fill([p(-.42,-.467),top,p(.229,-.8),p(.373,-.49),p(.059,-.611),p(.002,-.383),p(-.178,-.676)],ink(0xece5ce),.89)
  }
  for(let i=0;i<5;i++){
   const h=.143*i
   line(...p(.017+h,.193),...p(.219+h*.498,.091-h*.733),.82,umber,.63)
   line(...p(-.681+h*.684,.186),...p(-.233+h*.387,-.337-h*.185),.71,shade(parchment,1.36),.58)
  }
 }
 for(const t of trees.slice().sort((a,b)=>a.z-b.z)){
  const x=east(t.x),y=south(t.z),w=(t.pine?2.54:2.99)*t.s
  let color=shade(colors[which(t)],.61+rand()*.16)
  if([0,1,3,5,6,10,11,14].includes(which(t)))color=mix(color,ink(0x417035),t.variant===1?.26:.74)
  oval(x+w*.43,y+w*.16,w*1.09,w*.54,umber,.34)
  line(x,y,x,y-w*1.4,w*.19,umber)
  if(t.pine){
   for(let i=0;i<3;i++){
    const f=w*(1-.18*i),b=y-(.34+i*.74)*w
    fill([[x-f,b],[x,b-f*1.85],[x+f,b],[x,b-.18*f]],umber)
    fill([[x-f*.87,b-1],[x,b-f*1.66],[x+f*.79,b-1]],shade(color,.93+i*.16))
    line(x-.71*f,b-.27*f,x,b-f*1.47,.65,shade(color,1.9),.67)
   }
  }else{
   for(let i=0;i<5;i++){
    const a=1.256*i,x1=x+cos(a)*w*.467,y1=y-w*1.31+sin(a)*w*.427
    oval(x1,y1,w*.69,w*.73,umber,.82)
    oval(x1-.19,y1-.54,w*.617,w*.611,shade(color,.94-.16*sin(a)))
    oval(x1-.19*w,y1-.27*w,w*.34,w*.267,shade(color,1.46),.74)
   }
  }
 }
 // A second narrow stroke keeps the road readable beneath the painted
 // crowns and ridge hatching when the whole continent is in view.
 for(const [w,c,f] of [[2.19,umber,.24],[1.14,ink(0xffda8c),.76]]){
  for(const path of roads)for(let j=1;j<path.length;j++){
   const [x,z]=path[j-1],[u,v]=path[j]
   line(east(x),south(z),east(u),south(v),w,c,f)
  }
 }
 for(const b of bridges){
  const x=east(b.x),y=south(b.z),w=b.halfWidth*scale,h=b.half*scale
  const p=(u,v)=>[x+u*b.dx-v*b.dz,y+u*b.dz+v*b.dx]
  const ray=(a,k,c,l,s,color)=>line(...p(k,a),...p(l,c),s,color)
  for(let i=-h;i<h;i+=1.24)ray(-w,i,w,i,1.24,i%4<1.26?rim:parchment)
  for(const d of [-w,w]){
   ray(d,-h,d,h,1.51,umber)
   if(b.stone){
    ray(d,-h,d,h,.78,parchment)
    const n=round(h/12)
    for(let i=0;i<=n;i++){
     oval(...p(-h+i*2*h/n,d),3.7,3.7,umber)
     oval(...p(-h+i*2*h/n,d),2.6,2.6,parchment)
    }
   }
  }
 }
 for(const o of platforms){
  const u=east(o.x),v=south(o.z),a=o.w*.5*scale,b=o.d*.5*scale
  const p=(s,t)=>[u+a*s,v+b*t]
  const color=o.t.town==='rose'?ink(0xbb9180):o.t.town==='arbor'?ink(0x8f6840):ink(0xe4b458)
  fill([p(-1,-1),p(1,-1),p(1,1),p(-1,1)],umber)
  fill([p(-.92,-.88),p(.93,-.88),p(.93,.88),p(-.92,.88)],color)
  if(o.stairs)for(let k=-.85;k<.9;k+=.2){
   const f=s=>o.t.dx?p(k,s):p(s,k)
   line(...f(-.8),...f(.8),.9,parchment,.84)
  }
 }
 const center=ink(0x8c4931)
 for(const [kind,u,v,q,w,d,r] of buildings){
  const x=east(u),y=south(v),a=w*scale*.54,b=d*scale*.54
  const [cosine,sine]=facing(q)
  const corner=(du,dv)=>[x+cosine*du+sine*dv,y-sine*du+cosine*dv]
  const town=roomAt(u,v)?.town
  const paint={rose:0x9b2b42,arbor:0x34615b,fox:0xa65327,silk:0x1d7b8b,lion:0x695a8a,reed:0x4a8983}
  const roof=ink(paint[town]??(r===8?0x466776:0xae5133))
  if(kind==='tower'||kind==='mill'||kind==='ruin'||kind==='gate'||kind==='well'||kind==='belfry'){
   const twin=kind==='ruin'||kind==='gate'||kind==='belfry'
   for(let i of twin?[-1,1]:[0]){
    const [x1,y1]=corner(i*a*.737,0),s=twin?min(6,a*.39):a
    oval(x1+1.6,y1+2.7,s*1.06,s*1.1,umber,.51)
    oval(x1,y1,s,s,umber)
    oval(x1,y1,s-1.6,s-1.6,roof)
    if(kind==='well'){
     oval(x1,y1,s*.61,s*.61,brine)
     oval(x1-1,y1-1,s*.38,s*.38,surf)
    }else{
     const point=t=>[x1+cos(t)*(s-1.2),y1+sin(t)*(s-1.2)]
     const tip=[x1-s*.216,y1-s*.243]
     for(let k=0;k<8;k++){
      const t=k*Math.PI/4
      fill([tip,point(t),point(t+Math.PI/4)],shade(roof,1.15-.48*cos(t-.26)))
     }
     if(kind==='mill'){
      for(let k=0;k<4;k++){
       const t=k*Math.PI/2+.63
       line(...tip,tip[0]+s*cos(t)*1.23,tip[1]+s*sin(t)*1.23,1.73,umber)
       line(...tip,tip[0]+s*cos(t)*1.23,tip[1]+s*sin(t)*1.23,1.17,parchment)
      }
     }
     oval(...tip,1.55,1.55,parchment)
    }
   }
   continue
  }
  const box=(l,t)=>[corner(-l,-t),corner(l,-t),corner(l,t),corner(-l,t)]
  fill(box(a,b).map(([x,y])=>[x+1,y+1.6]),umber,.55)
  fill(box(a,b),umber)
  fill(box(a-.65,b-.65),roof)
  const gable=(h,k)=>corner(a*k,b*h)
  fill([gable(-.865,-.888),gable(.87,-.894),gable(.61,-.11),gable(-.512,-.11)],shade(roof,1.37))
  fill([gable(-.836,.841),gable(.848,.84),gable(.58,-.06),gable(-.534,-.06)],shade(roof,.79))
  if(kind==='stall'){
   for(let i=-1;i<=1;i++)line(...gable(i*.49,-.715),...gable(i*.49,.723),1.04,parchment,.83)
   continue
  }
  for(const s of [-1,1]){
   line(...gable(s*.567,-.096),...gable(s*.855,.767),.85,parchment,.88)
   for(let i=0;i<2;i++)line(...gable(-.58,s*(.291+.216*i)),...gable(.56,s*(.291+.216*i)),.53,umber,.29)
  }
  line(...gable(-.582,-.07),...gable(.592,-.07),1.04,parchment)
  const flue=gable(-.39,-.379)
  oval(...flue,2.1,2.4,center)
  oval(flue[0]-.7,flue[1]-1.2,1.65,1.04,parchment)
 }
 // Sheds, kilns and gardens are drawn smaller, in the colours of the yard.
 const rounds=new Set(['dovecote','rick','wellhouse','aviary','bottlekiln','salthouse','kettlehouse','clamp','cell','moonwell','owlpost','skep','goosepalace','burrow','capcottage','rootlodge','iceden','roost'])
 for(const {kind,x,z,q,w,d} of outbuildings){
  const [c,s]=facing(q),a=w*scale*.45,b=d*scale*.45
  const at=(u,v)=>[east(x)+c*u*a+s*v*b,south(z)-s*u*a+c*v*b]
  const box=k=>[at(-k,-k),at(k,-k),at(k,k),at(-k,k)]
  if(kind==='plot'){
   fill(box(1),umber,.8);fill(box(.84),ink(0x8a6a3c))
   for(let i=-1.5;i<2;i++)line(...at(i*.44,-.7),...at(i*.44,.7),1.3,ink(0x5f8a3f),.95)
   continue
  }
  if(rounds.has(kind)){
   const [u,v]=at(0,0),r=min(a,b),hue=ink(kind==='moonwell'?0x8b84c6:kind==='iceden'||kind==='roost'?0xa9d3e6:kind==='rick'||kind==='skep'?0xd9a441:0x8f5a36)
   oval(u+1.1,v+1.4,r,r,umber,.55);oval(u,v,r,r,umber);oval(u,v,max(.6,r-1),max(.6,r-1),hue);oval(u-r*.2,v-r*.22,r*.42,r*.38,shade(hue,1.35))
   continue
  }
  const roof=ink(0x9a5a34)
  fill(box(1).map(([u,v])=>[u+1,v+1.4]),umber,.5);fill(box(1),umber)
  fill([at(-.86,-.86),at(.86,-.86),at(.86,-.04),at(-.86,-.04)],shade(roof,1.28));fill([at(-.86,.04),at(.86,.04),at(.86,.86),at(-.86,.86)],shade(roof,.84))
 }
 // Trace the keep ramparts from the same stone courses the player walks
 // past. Keep the three road gaps legible even at valley scale.
 for(const {kind,x,z,q,w} of siege){
  if(kind!=='curtain')continue
  const a=east(x),b=south(z),u=q%2?0:w*.5*scale,v=q%2?w*.5*scale:0
  for(const [r,c] of [[4,umber],[2.65,rim],[1.41,parchment]])line(a-u,b-v,a+u,b+v,r,c)
 }
 for(const {kind,x,z,w,d} of [...siege,...monuments]){
  if(kind==='curtain'||kind==='portal')continue
  const hue=kind==='mother'||kind==='canopy'?0x2b6854:
    kind==='baths'||kind==='rosewell'?0x389295:kind==='obelisk'?0xdb942e:0x972d44
  const a=east(x),b=south(z),r=w*scale*.67,s=d*scale*.67
  oval(a+1.6,b+1.94,r+.47,s+.18,umber,.69)
  oval(a,b,r,s,umber)
  oval(a,b,r-1.11,s-1.08,ink(hue))
  oval(a-r*.218,b-s*.22,r*.48,s*.42,shade(ink(hue),1.43))
  oval(a-r*.216,b-s*.182,1.28,1.47,parchment)
 }
 // Eight-point pilot's rose in the open water south of the west sound.
 const rose=(x,y,r)=>{
  const at=(d,t)=>[x+sin(t)*r*d,y-cos(t)*r*d]
  for(let i=0;i<180;i++){
   const a=i*Math.PI/90,b=(i+1)*Math.PI/90
   for(const d of [.44,.73,.789])line(...at(d,a),...at(d,b),i%3?.87:1.04,parchment,.62)
   if(i%3===0)line(...at(.79,a),...at(i%15?.765:.682,a),1.01,parchment,.74)
  }
  for(let i=0;i<8;i++){
   const a=i*Math.PI*.25,k=i===0?1.18:i%2?.61:.996
   const apex=at(k,a),u=at(.241,a-.47),v=at(.241,a+.47)
   fill([[x,y],u,apex],parchment,.94)
   fill([[x,y],v,apex],ink(0x17374d),.96)
   line(...apex,...v,1.17,parchment)
  }
  oval(x,y,11,11,umber);oval(x,y,8,8,parchment);oval(x,y,4,4,ink(0xbd6335))
 }
 rose(width*.368,rows*.88,96)
 return output
}
