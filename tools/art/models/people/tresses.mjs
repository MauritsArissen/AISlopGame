// The same section changes width, thickness, tilt and colour along its spine.
// A pair of smaller flutes sweeps through the highlight to catch the light
// without painting a bright outline or building lots of individual strands.
import {TAU,PI,T,X,Y,Z,S,chain,add,times,norm,sub,cross,dot} from '../../render/math.mjs'
import {surface,spline,hair,shade,gold,ring,band,metal,stud} from './sculpt.mjs'

const {cos,sin,abs,max,min}=Math
export function tress(m,path,c,front=[0,0,1],low=false){
 const rows=spline(path.map(([x,y,z,w,h=w*.58,twist=0])=>[x,y,z,w,h,twist]),low?1:3)
 let normal=norm(front)
 const axes=rows.map((p,i)=>{
  const t=norm(sub(rows[min(i+1,rows.length-1)].slice(0,3),rows[max(i-1,0)].slice(0,3)))
  if(abs(dot(t,normal))>.985)normal=abs(t[2])<.85?[0,0,1]:[0,1,0]
  const x=norm(cross(t,normal))
  normal=norm(cross(x,t))
  return [x,normal]
 })
 surface(m,low?7:13,rows.length-1,(u,v,i,j)=>{
  const [x,n]=axes[j],p=rows[j]
  const a=u*TAU+p[5],ridge=1+.082*cos(u*TAU*5+v*1.5)*sin(v*PI)
  return add(p.slice(0,3),add(times(x,sin(a)*max(.0003,p[3])*ridge),times(n,cos(a)*max(.0003,p[4])*ridge)))
 },(u,v)=>{
  const a=u*TAU
  return shade(c,(.79+.18*cos(a)+.11*sin(v*PI)+.094*cos(5*a+v*1.5)+.055*cos(2*a-1.6*v))*(.83+.24*sin(PI*v)))
 },hair,{closed:true})
}

export function bun(m,x,y,z,w,c,low=false){
 m.at(chain(T(x,y,z),Y(.45),X(-.32),S(w)),()=>{
  // Follow the whorl around the pin in the centre of the bun.
  surface(m,low?17:36,low?7:14,(u,v)=>{
   const a=TAU*u,t=(v-.5)*PI
   const r=(.97+.052*cos(7*a-4*t))*cos(t)
   return [sin(a+t*.31)*r+.127*sin(t),.951*sin(t)+.031*sin(4*a)*cos(t),r*cos(a+t*.31)]
  },(u,v)=>shade(c,.91+.139*cos(u*TAU*7-v*4*PI)+.08*sin(u*TAU*2)),hair,{closed:true})
  const steps=low?3:6
  for(let i=0;i<steps;i++)m.at(Y(i*TAU/steps),()=>tress(m,[
   [-.416,-.75,.41,.035],[.034,-.41,.84,.35],[.188,.02,.978,.39],[.018,.572,.759,.37],
   [-.14,.962,.198,.176],[-.07,.938,-.135,.015]
  ],shade(c,1+i%3*.061),[0,0,1],true))
 })
}

export function plait(m,a,from,c,n=5,scale=1,s=1,back=false){
 const [x,y,z]=from
 m.at(chain(T(x,y,z),Z(-s*.083),S(scale)),()=>{
  // Two woven woolly ridges run over and under a third. The centre moves
  // forward at the collar so the hanging braids clear the tunic.
  const path=(v,i)=>{
   const phase=v*PI*1.16+i*TAU/3,q=1-v/(n*1.91)
   const arc=back?-.104*sin(v*2.7/n):.075*sin(v*1.88/n)
   return [.032*q*sin(phase)+s*v*.001,-v*.073,arc+(back?-1:1)*.025*q*sin(phase*2),.034*q,.029*q]
  }
  for(let i=0;i<3;i++){
   const k=n*3
   tress(m,Array.from({length:k+1},(_,j)=>path(j/3,i)),shade(c,1+.12*sin(i*4)),[0,0,back?-1:1],a.low)
  }
  const cap=(v,l)=>{
   const [,y]=path(v,0),x=s*v*.001,z=back?-.104*sin(v*2.7/n):.075*sin(v*1.88/n)
   const w=.074*(1-v/(n*1.91))
   ring(m,[[y-l,w*.89,w*.86,x,z],[y-l*.73,w,w*.98,x,z],
    [y+l*.76,w*1.04,w,x,z],[y+l,w*.97,w*.93,x,z]],gold,metal,{sides:10})
   if(!a.low)stud(m,x,y,z+(back?-w:w),.008,'ffcc67')
   return [x,y,z]
  }
  cap(.57,.017)
  const [xx,b,zz]=cap(n-.21,.014)
  tress(m,[[xx,b+.006,zz,.023],[xx+.012*s,b-.064,zz,.046],[xx-.017*s,b-.13,zz+.012,.021],[xx+.003*s,b-.154,zz+.012,.001]],shade(c,1.05),[0,0,1],a.low)
 })
}

export function crownBraid(m,c,low){
 for(const s of [-1,1]){
  const steps=low?15:27
  for(let j=0;j<3;j++){
   const path=Array.from({length:steps},(_,i)=>{
    const u=i/(steps-1),yaw=s*(u*PI-.023),spin=u*TAU*3.2+j*TAU/3
    const radius=.19+.015*sin(spin)+.015*sin(yaw)**2
    return [sin(yaw)*radius,.309+.035*cos(yaw)+.016*sin(spin*2),-.006+cos(yaw)*(radius+.018),.019,.014]
   })
   tress(m,path,shade(c,1.05+j*.084),[0,.21,1],true)
  }
 }
 if(!low)band(m,Array.from({length:29},(_,i)=>{
  const t=(i/28-.5)*PI
  return [sin(t)*.204,.348+.036*cos(t),cos(t)*.204-.005]
 }),.0045,gold,metal,5)
}
