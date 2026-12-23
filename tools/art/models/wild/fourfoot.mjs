// Heavy and long-bodied animals on four feet. A species brings its own
// dorsal and ventral line, limbs, ears and skull. The skin stays one closed
// surface, while the lower jaw is a separate bone with a mouth behind it.
import {TAU,PI,T,X,Y,Z,S,chain} from '../../render/math.mjs'
import {surface,profile,spline,hue,shade,lock,band,hair,leather,ink,cream} from '../people/sculpt.mjs'
import {arc,mix,sat,fall,socket,Creature,trunk,tuft,muzzle,pelt} from './sculpt.mjs'
import {ease} from '../../render/weights.mjs'
export {arc,mix,sat,fall,socket,Creature,trunk,tuft,muzzle,pelt,ease}
const {cos,sin,abs,max,min,hypot}=Math
export const sides=[-1,1]

// One leg from its opening in the flank to the sole. `legs` holds the
// width, hip, thigh, joint heights and where the ankle meets the ground.
function limb(a,cfg,rows,i){
 const s=i%2?1:-1,rear=i>=2,foot=cfg.foot
 const [width,hip,base,knee,hock,ankle]=cfg.legs[+rear],bone=2+3*i,x=s*width
 const start=cfg.tail.length+(rear?1:8)
 let prev=socket(a.c,rows,start,start+3,s>0?1:12,3,rows[start+3][s>0?2:14],-1)
 const rim=prev.map(j=>a.c.v[j].pos),pad=foot.pad
 const [splayKnee,splayFoot]=cfg.splay||[0,0]
 a.joint(bone,x,hip,base)
 a.joint(bone+1,x+s*splayKnee,knee,hock)
 a.joint(bone+2,x+s*splayFoot,pad,ankle)
 const {thigh:[w0,d0],shin,top}=cfg.limb,high=top[+rear],bulk=rear?1.09:1
 const stride=k=>k<1?base+(hock-base)*k:hock+(ankle-hock)*(k-1)
 const spread=k=>s*(k<1?splayKnee*max(0,k):splayKnee+(splayFoot-splayKnee)*min(1,k-1))
 const {length,wide}=foot,hoof=foot.kind==='hoof'
 const outline=[
  // Height, lateral and fore-aft radii, z, position on the skeleton
  [high,w0,d0*bulk,base,-.489],
  [knee+(high-knee)*.66,w0*.95,d0*.93*bulk,base+(rear?.017:-.006),-.803],
  [knee+(high-knee)*.4,w0*.8,d0*.8*bulk,stride(.37)+(rear?.022:-.008),.107],
  [knee+(high-knee)*.14,shin*1.3,shin*1.52,stride(.808),.323],
  [knee,shin*1.13,shin*1.32,hock,.602],
  [knee+(pad-knee)*.2,shin,shin*1.1,stride(1.09),.806],
  [knee+(pad-knee)*.52,shin*.92,shin*.97,stride(1.398),1.],
  [pad*1.36,shin*1.06,shin*1.14,ankle-.02,1.237],
  [pad,wide*.92,hoof?shin*1.16:length*.6,ankle+(hoof?.004:length*.12),1.603],
  [pad*.72,wide,length*(hoof?.93:.84),ankle+length*(hoof?.13:.4),1.879],
  [.032,wide*1.03,length,ankle+length*(hoof?.2:.48),2.],
  [.006,wide*.99,length*.99,ankle+length*(hoof?.22:.52),2.],
  [.002,wide*.5,length*.62,ankle+length*(hoof?.2:.5),2.]
 ]
 for(const [k,[y,w,d,z,q]] of outline.entries()){
  const ring=arc(12,t=>{
   const l=sin(t),u=cos(t),outer=s*l
   const weights=q<0?mix(0,bone,-q):q<1?mix(bone,bone+1,q):mix(bone+1,bone+2,q-1)
   const cleft=hoof&&k>7?.4*length*max(0,u)**10:0
   const fur=k<4?.009*sin(k*2)*outer:0
   const tilt=k<4?(cfg.limb.tilt||[.15,.1,.06,.02])[k]*outer:0
   const xx=x+spread(q)+w*l+s*(k<4?max(0,.032-k*.011):0)
   const [rx,ry,rz]=rim[j2(t)],blend=k<3?[.56,.3,.12][k]:0
   const goalY=y+tilt+(rear?.006:-.006)*u*fall(q-.27,.34),goalZ=z+(d+fur)*u-cleft
   const yy=k<4?max(knee+.011*(4-k),min(ry-.012*(k+1),goalY+blend*(ry-goalY))):goalY
   return a.c.vertex([xx+blend*(rx-xx),yy,goalZ+blend*(rz-goalZ)],weights,.83+.14*outer+.05*u)
  })
  a.c.join(prev,ring,k>=9?'paw':k>=6?'cuff':'leg')
  prev=ring
 }
 a.c.face(prev,'paw')
 if(hoof)return
 const {toes,claw,horn}=foot
 a.attach(bone+2,m=>{
  for(let j=0;j<toes;j++){
   const k=toes>1?j/(toes-1)*2-1:0,h=x+s*splayFoot+k*wide*.82
   const front=ankle+length*(1.36-.24*k*k),r=wide*(toes>4?.31:.4)
   m.tube([[h,pad*.5,front-r*1.9,r*.93],[h,pad*.56,front-r*.5,r],[h+k*.006,pad*.34,front+r*.42,r*.56]],cfg.toe,hair,8,.86)
   if(claw)m.tube([[h,pad*.44,front,r*.4],[h+k*.01,pad*.4,front+claw*.55,r*.36],[h+k*.014,.012,front+claw,.004]],horn,leather,7)
  }
 })
 function j2(t){return Math.round(t/TAU*12)%rim.length}
}
function ear(a,cfg,rows,side){
 const c=a.c,start=cfg.tail.length+cfg.torso.length+1,first=side>0?5:9
 let prev=socket(c,rows,start,start+2,first,2,rows[start+2][first+1],1)
 const b=side>0?18:19,{at:[x,y,z],axis,shape}=cfg.ear,last=shape.length-1
 a.joint(b,side*x,y,z)
 for(const [k,[dx,dy,dz,w,h]] of shape.entries()){
  const ring=arc(10,t=>{
   const l=sin(t)*w,fold=.036*max(0,cos(t))**4*fall(k-last*.5,1.2)
   return c.vertex([side*(x+dx)+l*cos(axis),y+dy-l*sin(axis)*side,z+dz+cos(t)*h-fold],mix(1,b,min(1,.27+k*.425)),.973+cos(t)*.066-6*fold)
  })
  c.join(prev,ring,j=>k&&k<last&&(j===0||j===9)?'ear':k>=last?'tuft':k?'rim':'cheek')
  prev=ring
 }
 c.face(prev,'tuft')
}
// The lower jaw. Rows run from the hinge to the chin and hold the depth,
// the half width and the height of the lip and the throat. The skin folds
// over the lip, so an open mouth shows a gum, a tongue and a row of teeth.
export function mandible(a,{joint=20,parent=1,rows,skin,gum='7c2734',tongue='c2505a',teeth=[],upper=[],fang=cream,mat=hair}){
 const line=spline(rows,3),at=v=>{
  const i=min(line.length-2,Math.floor(v*(line.length-1))),k=v*(line.length-1)-i
  return line[i].map((p,j)=>p+(line[i+1][j]-p)*k)
 }
 a.attach(joint,m=>{
  surface(m,22,22,(u,v)=>{
   const [z,w,top,low]=at(v),t=u*TAU,up=cos(t),l=sin(t)
   const close=v>.93?Math.sqrt(max(0,1-((v-.93)/.07)**2)):1
   const lip=.016*fall(abs(l)-.93,.13)*max(0,up+.3)
   const y=up>0?top-(top-low)*.2*(1-abs(l)**6)+lip:top-(top-low)*(-up)**.82
   return [w*Math.sign(l)*abs(l)**.72*close,(y-top)*(.35+.65*close)+top,z]
  },(u,v,p)=>{
   const up=cos(u*TAU),inner=sat((up-.12)*5)*sat((.97-v)*30)
   const tone=typeof skin==='function'?skin(...p):skin
   return shade(hue(tone,gum,inner),.9+.13*(1-inner)*(1-max(0,-up)*.7)+.05*sin(p[2]*40))
  },mat,{closed:true,flip:-1})
  if(tongue){
   const pick=v=>at(v),lick=[.2,.42,.66,.84].map((v,i)=>{const [z,w,top,low]=pick(v);return [0,top-(top-low)*(i>2?.02:.1)+.012,z,w*[.5,.58,.52,.2][i],.02]})
   lock(m,lick,tongue,[0,1,0],leather)
  }
  spikes(m,teeth,fang)
 })
 a.attach(parent,m=>spikes(m,upper,fang))
}
// Teeth: x, y, z, length and radius. A positive length stands upwards.
export function spikes(m,list,c=cream){
 for(const [x,y,z,l,r,lean=0] of list)for(const s of x?sides:[1])
  m.tube([[s*x,y-l*.14,z,r],[s*x,y+l*.3,z+lean*.3,r*.94],[s*(x-.1*r),y+l*.74,z+lean*.8,r*.5],[s*(x-.2*r),y+l,z+lean,.0015]],c,leather,7)
}
// A closed loop over the skin of the trunk at a depth z, for belts,
// harness and shells. `grow` lifts it off the coat.
export function girth(cfg,z,grow=0){
 const [,w,y,lo]=profile(cfg.torso.map(([w,y,z,lo])=>[z,w,y,lo]),z),h=(y-lo)*.5
 return t=>[(w+grow)*sin(t),lo+h-(h+grow)*cos(t),z]
}
export function fourfoot(kind,cfg){
 const a=new Creature(kind),b=cfg.tail.length,u=b+cfg.torso.length+1,holes=[]
 for(const k of [1,8])for(const i of [1,12])holes.push([b+k,b+k+3,i,3])
 for(const i of [5,9])holes.push([u,u+2,i,2])
 const from=cfg.scruff||11
 const skin=cfg.torso.map(([w,y,z,f,h,wt],j)=>[j>=from?'scruff':'flank',w,y,z,f,h,
  wt??(j>=from?mix(0,17,min(1,.2+.42*(j-from))):0)])
 const rows=trunk(a.c,[...cfg.tail,...skin,...cfg.face],16,holes,(p,i,t)=>{
  if(cfg.shape)p=cfg.shape(p,i-b,t)
  const [x,y,z]=p,[f0,f1]=[cfg.legs[0][2],cfg.legs[1][2]]
  const muscle=i>=b&&i<=b+11?fall(z-f0+.02,.17)+fall(z-f1-.03,.17):0
  return [x*(1+(cfg.muscle??.12)*muscle*fall(cos(t),.66)),y,z]
 })
 a.joint(0,0,cfg.root,0);a.joint(1,0,...cfg.head)
 for(const i of [0,1,2,3])limb(a,cfg,rows,i)
 for(let i=0;i<3;i++){
  const [,w,y,z,f]=cfg.tail[max(0,b-1-Math.round((b-1)*i/2.4))]
  a.joint(14+i,0,(y+f)*.5,z)
 }
 a.joint(17,0,...cfg.neck)
 if(cfg.jaw)a.joint(20,0,...cfg.jaw)
 for(const [id,...p] of cfg.joints||[])a.joint(id,...p)
 if(cfg.ear)for(const s of sides)ear(a,cfg,rows,s)
 else for(const [i,s] of sides.entries()){
  // An unopened ear still needs its patch of skull and a resting joint.
  const start=u,first=s>0?5:9
  for(let j=0;j<2;j++)for(let k=0;k<2;k++)a.c.face([rows[start+j][first+k],rows[start+j][first+k+1],rows[start+j+1][first+k+1],rows[start+j+1][first+k]],'cheek')
  a.joint(19-i,0,...cfg.head)
 }
 a.survey(cfg.levels||1,cfg.sculpt)
 if(cfg.eye)a.eyes(typeof cfg.eye==='function'?cfg.eye(a):cfg.eye,cfg.iris,cfg.soft,cfg.brow)
 cfg.dress?.(a,cfg,rows)
 const [reach,floor,ears]=cfg.blend||[.24,.045,9]
 a.soft=(x,y)=>{
  const ear=cfg.ear?ease((y-ears)*5)*ease((abs(x)-cfg.ear.at[0]-.05)*6):0
  return reach*(1-ear)*ease((y-floor)*4.9)
 }
 return a.finish((group,v)=>{
  const {pos:[x,y,z],normal:[nx,ny,nz],light}=v
  const fur=cfg.bald?.03*sin(31*z+9*y):.044*cos(41*y+12*x-13*z)+.039*sin(48*x+22*z+17*y)
  const [c,mat=hair,lum=1]=pick(cfg.paint(group,{x,y,z,nx,ny,nz}))
  return [shade(c,mat===-2?lum:(light+.076+fur)*lum),mat]
 },cfg.levels||1,cfg.sculpt)
}
// Paint rules return a colour, or a colour with a material and brightness.
const pick=p=>Array.isArray(p)&&(typeof p[0]==='string'||Array.isArray(p[0]))?p:[p]
export const coatline=(back,mantle,ny)=>hue(back,mantle,sat(ny*.592-.23))
export {TAU,PI,T,X,Y,Z,S,chain,hue,shade,band,lock,surface,cream,ink,leather,hair,hypot,profile}
