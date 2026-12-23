import {move,speed,backpedal,height,maxGrade,steep,roofAt} from '../../shared/world.mjs'
import {supportAt} from '../../shared/world/footprints.mjs'

// A standing jump lasts .75 s on level terrain and peaks at 1.46 m.
// Feet are simulated in world space, including when descending a slope.
const impulse=7.8,gravity=20.8
export function land(p){
 p.lift=p.vy=p.jump=0
}
function jump(p){
 if(p.jump>0||p.vy!==0||(!p.lift&&steep(p.x,p.z)))return
 p.jump=.75;p.vy=impulse;p.gather=null;halt(p)
}
// Taking a step breaks a cast. The step already in flight when the spell
// began does not.
function halt(p){
 const c=p.casting
 if(!c||c.mobile||c.grace>0)return
 p.casting=null
 if(!c.channel)p.gcd=0
}
function advance(p,dx,dz,dt,angle){
 if(!dt||(!dx&&!dz))return
 halt(p)
 let step=dt*speed(p)
 // Nobody runs away faster by looking the other way.
 if(angle!==undefined){
  const n=Math.hypot(dx,dz)
  if(n>backpedal+.004&&dx*Math.sin(angle)+dz*Math.cos(angle)<-.6*n)step*=backpedal/n
 }
 const raised=p.jump>0||p.lift>0
 const x=p.x,z=p.z,altitude=height(x,z)+p.lift
 const feet=raised?altitude:undefined
 const end=move(p,dx*step,dz*step,feet)
 if(Math.hypot(p.x-x,p.z-z)>.002){
  p.stride=.24
  // The dead do not walk.
  if(p.buffs.playdead)delete p.buffs.playdead
 }
 const projected=p.jump?altitude:end??altitude
 const clearance=projected-height(p.x,p.z)
 if(raised||clearance>Math.hypot(p.x-x,p.z-z)*maxGrade+.00001){
  p.lift=Math.max(0,clearance)
  if(p.lift>.001&&!p.jump&&supportAt(p.x,p.z,height(p.x,p.z),projected)<projected-.01)p.jump=.07
 }
}
function valid(sample){
 if(!Array.isArray(sample)||sample.length!==5)return false
 const [seq,dt,x,z,takeoff]=sample
 return Number.isSafeInteger(seq)&&seq>0&&Number.isFinite(dt)&&dt>=0&&dt<=.151&&
   Number.isFinite(x)&&Number.isFinite(z)&&Math.hypot(x,z)<1.001&&typeof takeoff==='boolean'
}
export function input(p,m){
 if(!p.hp||![m.x,m.z,m.angle].every(Number.isFinite)||!Number.isSafeInteger(m.seq)||m.seq<=p.seq||m.seq>p.seq+2048)return
 const n=Math.max(1,Math.hypot(m.x,m.z))
 if(!Number.isFinite(n))return
 // Command batches include a short history. A late datagram can never replay
 // a step already acknowledged or restart motion after a reliable key-up.
 const timed=m.steps!==undefined
 if(p.timed!==undefined&&p.timed!==timed)return
 if(timed){
  if(!Array.isArray(m.steps)||!m.steps.length||m.steps.length>5||m.warp!==p.warp)return
  if(!m.steps.every((s,i)=>valid(s)&&s[0]===m.seq-m.steps.length+i+1))return
  for(const [seq,seconds,x,z,takeoff] of m.steps){
   if(seq<=p.seq)continue
   const dt=Math.min(p.moveBudget,seconds)
   p.moveBudget-=dt
   if(takeoff)jump(p)
   advance(p,x,z,dt,m.angle)
  }
 }else if(m.jump===true)jump(p)
 p.timed=timed
 p.dx=m.x/n;p.dz=m.z/n;p.angle=m.angle%(2*Math.PI);p.seq=m.seq;p.moveTime=timed?.21:.38
 if(p.dx||p.dz)p.gather=null
}

export function simulate(p,dt){
 if(p.stride)p.stride=Math.max(0,p.stride-dt)
 p.moveBudget=Math.min(.25,p.moveBudget+dt)
 if((p.moveTime-=dt)<=0)p.dx=p.dz=0
 // Server-ticked intent is available for the test harness and simple bots.
 // A connection can use only one of these two input models.
 if(!p.timed)advance(p,p.dx,p.dz,dt)
 if(!p.lift&&!p.jump&&!p.vy)return
 const floor=height(p.x,p.z),start=floor+p.lift,support=supportAt(p.x,p.z,floor,start)
 let feet=start+p.vy*dt-gravity*dt*dt*.5
 const roof=roofAt(p.x,p.z)
 if(roof&&start<roof.bottom-.015&&feet>roof.bottom-1.89&&p.vy>0){
  feet=Math.max(start,roof.bottom-1.89);p.vy=0
 }
 p.vy-=gravity*dt
 if(feet<=support+.0001&&p.vy<=0){
  land(p);p.lift=support-floor
 }else{
  p.lift=Math.max(0,feet-floor)
  p.jump=Math.max(.07,p.jump-dt)
 }
}
// Set a hero down somewhere else. Nothing they were doing comes along.
export function relocate(p,{x,z,angle=p.angle,lift=0}){
 Object.assign(p,{x,z,angle,gather:null,casting:null,mounted:false,anchor:null,helpers:[]})
 delete p.buffs.afterimage
 teleport(p)
 p.lift=lift
}
export function teleport(p){
 p.stride=0
 p.warp++;p.dx=p.dz=p.moveTime=0
 land(p)
}
