import {dist,move,solid,inside} from '../../../shared/world.mjs'
import {teleport} from '../movement.mjs'
import {hit,heal,stun,pull,taunt,build,focus,grant,shed,cool,ready,interrupt,curse,around,patients} from '../arts.mjs'
import {revive} from '../buffs.mjs'
import {soothe} from '../threat.mjs'

const behind=(p,a)=>(p.x-a.x)*Math.sin(a.angle)+(p.z-a.z)*Math.cos(a.angle)<0
export const acts={
 latchpick(c){
  const {p,a,v}=c,mult=v.hit*(behind(p,a)?1+v.back/100:1)
  c.hit(mult)
  if(p.buffs.masterkey){shed(p,'masterkey');c.fx('echo',a);c.hit(mult)}
  if(p.buffs.skeleton)c.gain()
 },
 undo(c){c.hit(c.v.hit+c.v.each*c.spent,c.a,{edge:(c.p.gifts.twist?.p||0)/100})},
 crossed(c){
  const {p,v,spent}=c
  c.buff('crossed',v.time+v.each*spent,p,{taken:1-v.cut/100})
  if(p.gifts.cityofblades&&spent>=5)c.restore(p.gifts.cityofblades.p)
 },
 openvein(c){c.dot(c.a,c.v.time+c.v.each*c.spent,c.v.tick);c.hit(c.v.tick)},
 lantern(c){c.restore(c.v.mend*c.spent)},
 keyhole(c){
  const {p,a,v}=c
  const x=a.x-Math.sin(a.angle)*1.5,z=a.z-Math.cos(a.angle)*1.5
  if(inside(x,z)&&!solid(x,z,.4)){p.x=x;p.z=z}
  else{const d=dist(p,a)||1;move(p,(a.x-p.x)*(1-1.5/d),(a.z-p.z)*(1-1.5/d))}
  p.angle=Math.atan2(a.x-p.x,a.z-p.z);teleport(p)
  c.hit(v.hit)
 },
 hook(c){pull(c.a,c.p,2);taunt(c.a,c.p,c.v.time);c.hit(c.v.hit)},
 draught(c){interrupt(c);c.hit(c.v.hit)},
 crows(c){
  const foes=c.foes()
  for(const foe of foes)c.hit(c.v.hit,foe)
  if(foes.length)c.gain(c.s.gain+Number(foes.length>2))
  return 'counted'
 },
 cloak(c){soothe(c.r,c.p);shed(c.p,'bleed','chill');c.buff('cloak',c.v.time)},
 alley(c){
  const {p,v,s}=c
  c.field(v.time,c.a,at=>{
   c.fx('field',at,{radius:s.radius})
   for(const foe of c.foes(s.radius,at)){
    foe.slow=1.4
    if(p.gifts.dirty){foe.weak=1.4;foe.weakBy=Math.max(foe.weakBy||0,p.gifts.dirty.p)}
    c.hit(v.tick,foe)
   }
  })
 },
 heartstring(c){heal(c.r,c.p,c.p,c.hit(c.v.hit)*c.v.leech/100,{quiet:true})},
 nightbell(c){
  for(const foe of c.foes()){
   taunt(foe,c.p,c.v.time);foe.weak=c.v.time;foe.weakBy=c.v.weak;c.hit(c.v.hit,foe)
  }
 },
 skeleton(c){c.buff('skeleton',c.v.time,c.p,{crit:c.v.crit/100})},
 wall(c){c.buff('wall',c.v.time,c.p,{taken:1-c.v.cut/100,sting:c.v.sting})},
 smoke(c){
  const {p,v,s}=c
  c.field(v.time,p,at=>{
   c.fx('field',at,{radius:s.radius})
   for(const friend of patients(p,at,s.radius))c.buff('smoke',1.4,friend,{taken:1-v.cut/100})
  })
 },
 flurry(c){c.buff('flurry',c.v.time,c.p,{share:c.v.share/100})},
 masterstroke(c){c.buff('masterstroke',c.v.time)},
 whistle(c){interrupt(c);taunt(c.a,c.p,c.v.time)},
 lastcandle(c){c.restore(c.v.mend)}
}
// Buffs that answer every strike, with or without talents.
export function flurry({r,p,a,n,key}){
 if(!p.buffs.flurry||key==='flurry')return
 const other=around(r,a,5).filter(foe=>foe!==a)[0]
 if(!other)return
 r.fx('arc',a,other)
 hit(r,p,other,n*(p.force.flurry?.share||.45),{quiet:true,sure:true,raw:true,key:'flurry'})
}
export function shadow({r,p,a}){
 if(!p.buffs.wall)return
 build(p,1)
 if(a?.hp&&dist(a,p)<7)hit(r,p,a,p.force.wall?.sting||.4,{quiet:true,key:'wall'})
}
export const gifts={
 sour:{interrupt({p,v,key}){if(key==='draught')build(p,v.g)}},
 loosechange:{kill({p,v}){focus(p,v.n);build(p,1)}},
 coldiron:{spend({r,p,v,n}){heal(r,p,p,p.maxHp*v.p*n/100,{quiet:true})}},
 ninelives:{lethal({r,p,v}){
  if(r.time<(p.livesAt||0))return false
  p.livesAt=r.time+v.s
  p.hp=Math.max(1,p.hp)
  grant(r,p,'cloak',3)
  return revive(r,p,v.p)
 }},
 tumbler:{hit({p,v,crit,key}){if(crit&&key==='latchpick'&&Math.random()<v.p/100)build(p,1)}},
 haemorrhage:{edge({p,v,a}){return curse(a,p,'openvein')?1+v.p/100:1}},
 loadedlock:{spend({p,v,n,free}){if(n>=5&&!free)build(p,v.g)}},
 smash:{spend({p,v,n}){if(n>=5){focus(p,v.n);cool(p,'skeleton',v.s)}}},
 masterkey:{spend({r,p,n}){if(n>=5)grant(r,p,'masterkey',10)}},
 riposte:{struck({r,p,v,a}){if(p.buffs.crossed&&a?.hp&&dist(a,p)<6)hit(r,p,a,v.v/100,{quiet:true,key:'riposte'})}},
 toll:{struck({p,v}){if(Math.random()<v.p/100)build(p,1)}},
 numb:{brace({p,v}){return p.hp<p.maxHp/3?1-v.p/100:1}}
}
export const inline=['twist','cityofblades','dirty']
