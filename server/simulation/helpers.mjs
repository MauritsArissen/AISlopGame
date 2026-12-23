// Everything that fights at a hero's side: wolves, thorns that learned to
// walk, trees, bears made of moonlight and the odd paper double.
import {dist,lineOfSight,solid,inside} from '../../shared/world.mjs'
import {creature} from './visibility.mjs'
import {approach} from './navigation.mjs'
import {hit,taunt,around} from './impact.mjs'
import {inform} from './hooks.mjs'

// How it moves, how close it wants to be, how often it strikes, and whether
// a creature can turn on it.
const kinds={
 wolf:{pace:10,reach:1.45,every:1.5,sound:'fang',solid:true,follows:true},
 hunter:{pace:10,reach:1.45,every:1.5,sound:'fang',follows:true},
 kin:{pace:7,reach:2,every:1.5,sound:'fang',solid:true,follows:true},
 sprout:{pace:2.6,reach:7,every:1,sound:'whip'},
 oak:{pace:3,reach:2.6,every:2,sound:'stomp',round:3.4,solid:true,follows:true},
 elder:{pace:2.4,reach:4,every:1.5,sound:'stomp',round:6,solid:true,follows:true},
 copy:{pace:0,reach:28,every:1.5,sound:'thread',solid:true}
}
export const count=(p,...names)=>p.helpers.filter(h=>names.includes(h.kind)).length
export function summon(r,p,kind,{at=p,time=0,hp=1,bite,quarry=null,limit=0,spread=1.3}={}){
 // The oldest makes room for the newest.
 const same=p.helpers.filter(h=>h.kind===kind)
 while(limit&&same.length>=limit){const old=same.shift();dismiss(r,p,old)}
 let x=at.x,z=at.z
 for(let i=0;i<8;i++){
  const turn=(p.summons=(p.summons||0)+1)*2.4,d=spread*(1+i*.12)
  const u=at.x+Math.sin(turn)*d,v=at.z+Math.cos(turn)*d
  if(inside(u,v)&&!solid(u,v,.4)&&lineOfSight(at,{x:u,z:v})){x=u;z=v;break}
 }
 const h={id:'w'+(r.serials=(r.serials||0)+1)+'.'+p.id,owner:p.id,kind,x,z,angle:p.angle,cd:.4+Math.random()*.3,target:quarry?.id||null,walk:false,route:null,
  hp:Math.ceil(hp),maxHp:Math.ceil(hp),bite,left:time||Infinity,lasts:time}
 p.helpers.push(h)
 r.fx('summon',p,h,{kind})
 return h
}
export function dismiss(r,p,h){
 const i=p.helpers.indexOf(h)
 if(i<0)return
 p.helpers.splice(i,1)
 for(const a of r.mobs)a.threat.delete(h.id)
 r.fx('dismiss',p,h,{kind:h.kind})
}
// Point everybody at the same foe.
export function command(p,a,...names){
 for(const h of p.helpers)if(!names.length||names.includes(h.kind))h.target=a.id
}
// Alone, the wolf or the tree in front draws the anger of the whole garden.
const blame=(p,h)=>kinds[h.kind].solid?h:p.group?.size>1?undefined:p.helpers.find(o=>kinds[o.kind].solid&&o.kind!=='copy')
export function strike(r,p,h,a){
 const kind=kinds[h.kind],by=blame(p,h)
 h.angle=Math.atan2(a.x-h.x,a.z-h.z)
 r.fx(kind.sound,h,a,{helper:h.kind})
 const foes=kind.round?around(r,h,kind.round):[a]
 let n=0
 for(const foe of foes){
  n+=hit(r,p,foe,h.bite,{quiet:true,key:h.kind,by:by||h})
  // Lesser creatures look up when a tree stamps its foot.
  if(kind.round&&foe.hp&&!foe.boss&&!foe.taunt&&!(p.group?.size>1&&foe.level>p.level+1))taunt(foe,h,1.2)
 }
 inform(r,p,'helper',{h,a,n,foes})
 return n
}
export function tickHelpers(r,p,dt){
 for(const h of [...p.helpers]){
  const kind=kinds[h.kind]
  if(h.hp<=0||(h.left-=dt)<=0){
   dismiss(r,p,h)
   if(h.kind==='wolf')p.tell('Your wolf returns to the wood. Call it again when you are ready.','info')
   continue
  }
  // A companion left far behind finds its own way back. The rest of the
  // garden stays where it grew.
  if(dist(h,p)>34){
   if(!kind.follows){dismiss(r,p,h);continue}
   h.x=p.x-Math.sin(p.angle)*1.5;h.z=p.z-Math.cos(p.angle)*1.5;h.target=null
  }
  // They wander off once the fight is over.
  if(!p.combat&&h.lasts&&h.kind!=='copy'&&(h.idle=(h.idle||0)+dt)>6){dismiss(r,p,h);continue}
  if(p.combat)h.idle=0
  let a=h.target&&creature(r,h.target)
  if(!a?.hp||a.immune||a.returning||dist(a,p)>32)a=h.target=null
  // With nothing to do it picks whatever is after its hero.
  if(!a&&p.combat){
   a=r.fray.filter(b=>b.hp&&b.threat.has(p.id)&&dist(b,h)<24).sort((x,y)=>dist(x,h)-dist(y,h))[0]||null
   h.target=a?.id||null
  }
  h.cd-=dt;h.walk=false
  if(a){
   const d=dist(h,a)
   if(kind.pace&&(d>kind.reach||!lineOfSight(h,a)))approach(h,a,kind.pace*dt,r.time,Math.max(1.35,kind.reach-.4))
   else if(h.cd<=0){h.cd=kind.every/(p.buffs.wildhunt?1+(p.force.wildhunt?.rush||0):1);strike(r,p,h,a)}
   else h.angle=Math.atan2(a.x-h.x,a.z-h.z)
  }else if(kind.follows){
   const place=p.helpers.indexOf(h),side=p.angle+(place%2?2.3:-2.3)-place*.25
   const to={x:p.x+Math.sin(side)*(1.7+place*.25),z:p.z+Math.cos(side)*(1.7+place*.25)}
   if(dist(h,p)>2.6+place*.3)approach(h,dist(h,p)>6||solid(to.x,to.z,.4)?p:to,kind.pace*dt,r.time)
  }
 }
}
export const publicHelper=(h,tidy)=>[h.id,h.kind,tidy(h.x),tidy(h.z),tidy(h.angle),h.hp,h.maxHp,+h.walk,h.lasts?Math.ceil(h.left):0]
