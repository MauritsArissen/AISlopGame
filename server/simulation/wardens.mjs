// The three who keep Tollgrave. Each follows a score: a list of moments that
// repeats, so a party can learn it. What they do to the floor is a hazard.
import {place} from './hazards.mjs'
import {resolveAttack} from './encounters.mjs'
import {approach} from './navigation.mjs'
import {teleport} from './movement.mjs'
import {grant} from './buffs.mjs'
import {hurt} from './impact.mjs'
import {dist,move} from '../../shared/world.mjs'
import {halls,below,edge,vault} from '../../shared/world/tollgrave.mjs'

const hallOf=a=>halls.find(h=>h.lair===a.type)
const middle=a=>below(...hallOf(a).at)
const heroes=(r,a)=>r.living.filter(p=>p.hp&&edge(hallOf(a).shape,p.x-vault.x,p.z-vault.z)<.6)
function some(list,n){
 const from=[...list],out=[]
 while(from.length&&out.length<n)out.push(...from.splice(Math.floor(Math.random()*from.length),1))
 return out
}
const towards=(a,p)=>{const d=dist(a,p)||1;return [(p.x-a.x)/d,(p.z-a.z)/d]}
// A wind-up nobody can break off.
function chant(a,title,time,done,shape={}){
 a.cast={x:a.x,z:a.z,left:time,duration:time,radius:0,title,steady:true,...shape}
 a.duel.done=done
}
const strike=(a,p,title,time,radius,force,shape)=>chant(a,title,time,null,{radius,force,...(shape||{fan:towards(a,p)})})
const later=(a,seconds,run)=>(a.duel.queue??=[]).push([a.duel.t+seconds,run])
function agenda(a){
 const {duel}=a
 for(const job of [...duel.queue||[]])if(duel.t>=job[0]){
  duel.queue.splice(duel.queue.indexOf(job),1)
  job[1]()
 }
}
function follow(r,a,p,dt,score,length,rate=1){
 const d=a.duel
 d.clock=(d.clock||0)+dt*rate;d.i??=0
 const [at,run]=score[d.i%score.length]
 if(a.cast||d.clock<at+Math.floor(d.i/score.length)*length)return
 d.i++
 run(r,a,p)
}

// First: an armful of candles that learned to walk.
const wicks=[.76,.5,.25]
function vigil(r,a){
 const n=r.size>3?3:2,c=middle(a),turn=Math.random()*6.28
 r.say('Three candles for the dead. Put them out!'.replace('Three',n===3?'Three':'Two'))
 a.duel.vigil=Array.from({length:n},(_,i)=>{
  const at=turn+i*2*Math.PI/n
  const b=r.wake({type:'votive',x:c.x+11*Math.sin(at),z:c.z+11*Math.cos(at)},{master:a,still:true,part:2/n})
  b.cast={x:b.x,z:b.z,left:21,duration:21,radius:0,title:'Burning down',steady:true}
  return b
 })
 a.duel.dusk=r.time+21
}
const tallow={
 start:(r,a)=>r.say('Old Tallow turns his hundred flames. “Shut the door. You are letting in the draught.”'),
 end:'The last wick gutters. Behind the wax, the way west stands open.',
 act(r,a,dt,p){
  const d=a.duel,left=a.hp/a.maxHp
  if(d.vigil){
   const lit=d.vigil.filter(b=>b.hp)
   if(!lit.length)d.vigil=null
   else if(r.time>=d.dusk){
    d.vigil=null
    for(const b of lit){
     r.fx('slam',a,b,{radius:3})
     for(const q of heroes(r,a))hurt(r,a,q,1)
     a.hp=Math.min(a.maxHp,Math.round(a.hp+a.maxHp*.04))
     Object.assign(b,{hp:0,gone:true,cast:null})
    }
   }
  }else if(left<wicks[d.rites||0]){d.rites=(d.rites||0)+1;vigil(r,a)}
  if(d.t>=(d.drip??5)){
   d.drip=d.t+(left<.3?8.5:12.5)
   for(const q of some(heroes(r,a),r.size>3?2:1))place(r,a,'blast',{x:q.x,z:q.z,radius:2.5,time:1.8,force:.9,pool:28,heat:.4,title:'Hot drip'})
  }
  if(!a.cast&&d.t>=(d.boil??9)){d.boil=d.t+14;strike(a,p,'Boiling over',2.1,11,1.5)}
 }
}

// Second: he has dug for everyone in Bellhaven, and he measures by eye.
const sweep=(r,a,p)=>strike(a,p,'Turn the soil',2.2,10.5,1.5,{inner:3.3})
// Nobody can lend a hand to a hero who came alone. Those graves stay where
// they are dug, and a few steps are enough.
const alone=(r,a,text,shape)=>{
 r.say(text)
 for(const q of heroes(r,a))place(r,a,'blast',{x:q.x,z:q.z,time:2.4,...shape})
}
const shared=(r,a)=>{
 if(r.crew<2)return alone(r,a,'A grave, and nobody to share it with. Step out of it!',{radius:3.7,force:2.5,title:'Open grave'})
 const all=heroes(r,a),q=some(all.length>1?all.filter(q=>q.id!==a.victim):all,1)[0]
 if(!q)return
 r.say('A grave for '+q.name+'. Share it, or bury them.')
 place(r,a,'share',{x:q.x,z:q.z,target:q.id,radius:3.7,time:5.5,force:1.25*r.crew,title:'Shared grave'})
}
const knell=(r,a)=>{
 if(r.crew<2)return alone(r,a,'A plot of your very own. Step out of it!',{radius:4.2,force:1.55,title:'Your own plot'})
 r.say('Everyone gets a plot of their own. Spread out!')
 for(const q of heroes(r,a))place(r,a,'spread',{x:q.x,z:q.z,target:q.id,radius:4.2,time:4.6,force:1.55,title:'Your own plot'})
}
const mounds=(r,a)=>{
 const c=middle(a),n=Math.max(1,r.crew-1),turn=Math.random()*6.28
 r.say('Something knocks below. Stand on the '+(n>1?'mounds!':'mound!'))
 for(let i=0;i<n;i++){
  const at=turn+i*2*Math.PI/n
  place(r,a,'mound',{x:c.x+9.4*Math.sin(at),z:c.z+9.4*Math.cos(at),radius:2.1,time:7,force:.8,title:'Hold it down',
   burst(h){
    const b=r.wake({type:'digger',x:h.x,z:h.z},{master:a})
    const near=r.quarry(a)
    if(near)b.threat.set(near.id,1)
   }})
 }
}
const spadework=[[6,sweep],[12.5,shared],[21,sweep],[25,mounds],[35,sweep],[39.5,knell]]
const sexton={
 start:(r,a)=>r.say('“Four feet wide will do for you,” says Sexton Grimble, and spits in his hands.'),
 end:'Grimble lies down in the last plot, and it fits him.',
 act(r,a,dt,p){follow(r,a,p,dt,spadework,47,a.hp<a.maxHp*.4?1.25:1)}
}

// Last: the bell Bellhaven cast and never dared to ring.
const swing=(r,a,p)=>strike(a,p,'Clapper swing',2.3,12.5,1.9)
const wave=(r,a,wait=0)=>place(r,a,'ring',{wait,radius:.6,speed:7.2,time:3.9,force:1.3,title:'Toll'})
const toll=times=>(r,a)=>chant(a,times>1?'Toll and answer':'Toll',1.7,()=>{for(let i=0;i<times;i++)wave(r,a,i*1.4)})
const bells=(r,a)=>{
 for(let i=0;i<3;i++)later(a,i*1.5,()=>{
  for(const q of some(heroes(r,a),Math.ceil(r.size*.6)))place(r,a,'blast',{x:q.x,z:q.z,radius:2.8,time:1.8,force:1.35,title:'Falling bell'})
 })
}
const drag=(r,a)=>chant(a,'Come closer',1.9,()=>{
 for(const q of heroes(r,a)){
  const d=dist(a,q)
  r.fx('snap',a,q)
  // Some stand like a wall behind their shield.
  if(q.gifts.unmoved&&q.buffs.aegis)continue
  if(d>3.6){move(q,(a.x-q.x)*(1-3.6/d),(a.z-q.z)*(1-3.6/d));q.casting=null;teleport(q)}
 }
 r.say('Run!')
 place(r,a,'blast',{radius:10.6,time:3.1,force:2.7,title:'The bell closes'})
})
const discord=(r,a)=>{
 const all=some(heroes(r,a),r.size)
 for(let i=0;i+1<all.length;i+=2){
  const [p,q]=[all[i],all[i+1]]
  for(const s of [p,q])s.tell('You are out of tune with '+(s===p?q:p).name+'. Run apart!','warden')
  place(r,a,'tether',{x:p.x,z:p.z,target:p.id,other:q.id,reach:15,time:7,force:2,title:'Discord'})
 }
}
const first=[[4,swing],[10,toll(1)],[17,bells],[25,swing],[30,drag],[38,toll(1)]]
const second=[[3,toll(2)],[11,swing],[16,discord],[25,bells],[32,drag],[41,toll(2)]]
export const peal={at:.58,length:35}
// The Long Peal. Nobody can touch the bell while it rings itself. All there
// is to do is run, and the sound lends everybody quicker feet.
function longPeal(r,a){
 const d=a.duel,c=middle(a)
 r.hazards=r.hazards.filter(h=>h.by!==a)
 Object.assign(d,{pealing:r.time+peal.length,queue:[],done:null,held:true});a.cast=null
 Object.assign(a,{immune:true,hexes:[],stun:0,root:0});a.marks.clear()
 r.say('The bell rings itself. Nothing can harm it now. Run!')
 for(const q of heroes(r,a))grant(r,q,'quickstep',peal.length)
 const at=(s,run)=>later(a,s,run)
 const arms=(s,n,spin,time)=>at(s,()=>place(r,a,'arms',{...c,arms:n,spin,turn:Math.random()*6.28,radius:.95,reach:[0,21.6],wait:1.9,time,force:1.05,title:'The Long Peal'}))
 const ring=s=>at(s,()=>place(r,a,'ring',{...c,radius:.6,speed:8,time:3.2,force:1.05,wait:.9,title:'Toll'}))
 const fall=s=>at(s,()=>{for(const q of heroes(r,a))place(r,a,'blast',{x:q.x,z:q.z,radius:2.6,time:1.6,force:1.05,title:'Falling bell'})})
 // Rows of bells roll across the floor, each row leaving another gap.
 const row=(s,dx,dz,shift)=>at(s,()=>{
  for(let i=-3;i<=3;i++){
   const off=i*6.6+shift,l=Math.sqrt(Math.max(0,20.4**2-off*off))
   if(l>6)place(r,a,'roll',{x:c.x-dx*l+dz*off,z:c.z-dz*l+dx*off,dx,dz,speed:8.6,radius:1.5,wait:1.3,time:2*l/8.6,force:1.1,title:'Rolling bells'})
  }
 })
 arms(1.6,2,.52,12.4)
 ring(5);fall(7.4);ring(10);fall(12.4)
 row(15.6,1,0,0);row(18.4,0,1,3.3);row(21.2,-1,0,3.3);row(24,0,-1,0)
 fall(17.4);fall(22.8)
 arms(26.4,3,-.44,5.6)
 at(peal.length-3,()=>place(r,a,'blast',{...c,radius:8.5,time:3,force:2.2,title:'The bell comes down'}))
}
const unrung={
 start:(r,a)=>r.say('A bell as tall as a house takes a step. It has waited a long time to be heard.'),
 end:'The Unrung strikes once, softly, and is still. Far above, Bellhaven answers.',
 act(r,a,dt,p){
  const d=a.duel
  if(d.pealing){
   const c=middle(a)
   if(r.time<d.pealing){
    if(dist(a,c)>.2)approach(a,c,9*dt,r.time,0)
    return true
   }
   Object.assign(d,{pealing:0,held:false,clock:0,i:0,late:true});a.immune=false;a.cd=1.5
   r.say('The bell comes down hard. Now it wants an answer.')
   wave(r,a)
  }
  if(!d.late&&a.hp<a.maxHp*peal.at){longPeal(r,a);return true}
  follow(r,a,p,dt,d.late?second:first,d.late?48:45)
  // Nobody may take all night.
  if(d.t>540&&d.t>(d.fury||0)){
   d.fury=d.t+12;a.damage*=1.2
   r.say('The bell grows louder.')
  }
 }
}
export const wardens={tallow,sexton,unrung}
export {agenda,resolveAttack}
