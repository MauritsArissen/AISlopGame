import {Visibility} from './visibility.mjs'
import {input,simulate,teleport} from './movement.mjs'
import {dist,spawns} from '../../shared/world.mjs'
import {manaRate} from '../../shared/attributes.mjs'
import {peerFields} from '../../shared/protocol.mjs'
import {attach,saveFields} from './character.mjs'
import {train,bind,learn,specialize} from './loadout.mjs'
import {claim} from './loot.mjs'
import {economy} from './economy.mjs'
import {visitInn,hearth,hospitality} from './inns.mjs'
import {guildCommand} from './guilds.mjs'
import {gather,finishGather,craft,technique} from './professions.mjs'
import {questCommand} from './quests.mjs'
import {startPost,startRounds,tickPost,hail,nearbyPost} from './post.mjs'
import {party,leave,social} from './social.mjs'
import {pulses,think,cast,spawn,petTick} from './combat.mjs'
import {waystone} from './waystones.mjs'
import {tickBuffs} from './buffs.mjs'

const decimals=n=>Math.round(n*100)/100
const select=(o,keys)=>Object.fromEntries(keys.map(k=>[k,o[k]]))
const privateKeys=[...saveFields,'id','seq','warp','dx','dz','maxHp','strength','agility','intellect','physical','spellPower','healingPower','crit','maxMana','armor','capacity','mounted','gcd','cd','jump','lift','vy','haste','guard','charge','echoes','barrier','tonic','food','home','combat','gather','dead','rescue','special','buffs','anchor','waypoint','loot']
function publicState(p){
 const state=select(p,peerFields)
 for(let field of ['x','z','angle','hp','energy','barrier','jump','lift','vy'])state[field]=decimals(p[field])
 state.buffs=Object.fromEntries(Object.entries(p.buffs).map(([id,left])=>[id,Math.ceil(left)]))
 state.fed=Math.ceil(p.fed);state.haste=Math.ceil(p.haste);state.guard=Math.ceil(p.guard)
 // A single start/stop change is enough to animate the whole job for peers.
 state.work=p.gather?[p.gather.index,p.gather.duration,p.gather.start]:null
 state.walk=!!(p.dx||p.dz)
 state.combat=!!p.combat
 if(p.pet){
  const {id,walk,x,z,angle,hp}=p.pet
  state.pet={id,walk,x:decimals(x),z:decimals(z),angle:decimals(angle),hp}
 }
 return state
}
function home(p){
 Object.assign(p,hearth(p),{dx:0,dz:0,hp:p.maxHp,energy:p.maxMana,mounted:false,combat:0,gather:null,restTime:0})
 p.anchor=null;p.pet=null;p.jump=0;delete p.buffs.borrowed
 teleport(p)
}
export class Realm{
 constructor(){
  this.vision=new Visibility()
  this.post=startPost()
  this.rounds=startRounds()
  this.time=0;this.players=new Map();this.mobs=spawns.map(spawn)
  this.depleted=new Map();this.pulses=[];this.serial=0
 }
 login(saved,send){
  const p=attach(saved,'p'+(++this.serial),send)
  p.warp=0
  this.players.set(p.id,p)
  return p
 }
 logout(p){
  leave(p);this.players.delete(p.id)
  for(const a of this.mobs){a.threat.delete(p.id);a.contributors.delete(p.id);a.marks.delete(p.id)}
 }
 fx(type,source,target,extra={}){
  const packet={t:'fx',type,a:source.id,b:target.id,x:target.x,z:target.z,
   ...(source.lift?{sourceLift:source.lift}:{}),...(target.lift?{targetLift:target.lift}:{}),...extra}
  for(let p of this.players.values())if(dist(p,target)<47||p===source)p.send(packet)
 }
 command(p,m){
  if(!m||typeof m.t!=='string')return
  switch(m.t){
   case 'ping':return p.send({t:'pong',at:Number(m.at)})
   case 'move':return input(p,m)
   case 'bind':return bind(p,m)
   case 'invite':case 'join':case 'decline':case 'leave':case 'kick':case 'chat':return social(this,p,m)
   case 'revive':if(!p.hp&&!p.dead)home(p);return
  }
  if(!p.hp)return
  switch(m.t){
   case 'discover':case 'travel':return waystone(this,p,m)
   case 'mount':
    if(!p.horse)return p.fail('Buy Chestnut Reins from Nesta or help Lark in Briarwood.')
    if(p.combat)return p.fail('Leave combat first.')
    p.gather=null;p.mounted=!p.mounted;return
   case 'hearth':
    if(p.combat||p.home)return p.fail('Cannot return yet.')
    home(p);p.home=p.gear.charm==='mariner'?45:p.gear.charm==='hour'?30:90;this.fx('home',p,p);return
   case 'loot':return claim(this,p,m)
   case 'specialize':return specialize(this,p,m)
   case 'learn':return learn(p,m)
   case 'talent':case 'respec':return train(p,m)
   case 'cast':return cast(this,p,m)
   case 'talk':
    if(this.post.has(m.npc)||this.rounds.has(m.npc)){
     if(!hail(this,p,m.npc))p.fail('Step closer and keep them in sight.')
     return
    }
    return questCommand(p,m)
   case 'visit':case 'accept':case 'turnin':case 'abandon':return questCommand(p,m)
   case 'craft':return craft(p,m,this)
   case 'technique':return technique(p)
   case 'stopWork':p.gather=null;return
   case 'lodging':case 'mirror':case 'helm':return visitInn(p,m)
   case 'deliver':case 'companion':case 'barding':return guildCommand(p,m)
   case 'gather':return gather(p,m,this)
   default:return economy(p,m,this)
  }
 }
 tick(dt){
  this.time+=dt
  tickPost(this,dt)
  for(let [i,t] of this.depleted)if(t<=dt)this.depleted.delete(i);else this.depleted.set(i,t-dt)
  for(let p of this.players.values()){
   if(p.invitation&&(p.invitation.left-=dt)<=0)p.invitation=null
   for(let key of ['gcd','combat','tonic','food','chatCd','inviteCd','guard','haste','home','dead','rescue', 'special','waypoint','thornHeal'])if(p[key])p[key]=Math.max(0,p[key]-dt)
   tickBuffs(this,p,dt)
   if(p.fed&&(p.fed=Math.max(0,p.fed-dt))===0)p.refresh()
   p.cd.forEach((v,i)=>{if(v)p.cd[i]=Math.max(0,v-dt)})
   if(!p.guard)p.barrier=0
   if(!p.hp)continue
   simulate(p,dt)
   hospitality(p,this,dt)
   p.energy=Math.min(p.maxMana,p.energy+dt*manaRate(p))
   if(!p.combat)p.hp=Math.min(p.maxHp,p.hp+dt*p.maxHp*.055)
   else if(p.buffs.verdant)p.hp=Math.min(p.maxHp,p.hp+dt*p.maxHp*.01)
   if(p.gather&&(p.gather.left-=dt)<=0)finishGather(p,this)
   petTick(this,p,dt)
  }
  pulses(this,dt)
  this.vision.prepare(this.players)
  for(let a of this.mobs)think(this,a,dt)
 }
 broadcast(){
  let users=Array.from(this.players.values(),publicState)
  const depleted=[...this.depleted.keys()]
  const fields=this.pulses.filter(s=>s.until&&s.p.hp&&this.players.has(s.p.id)).map(s=>({
   x:decimals((s.center||s.target).x),z:decimals((s.center||s.target).z),kind:s.kind,owner:s.p.id,
   radius:s.radius||0,until:decimals(s.until)
  }))
  const observers=this.vision.collect(this.players,this.mobs,decimals)
  for(const [p,nearby] of observers){
   p.send({t:'state',time:decimals(this.time),me:select(p,privateKeys),users,party:party(p),post:nearbyPost(this,p),monsters:nearby,depleted,fields:fields.filter(a=>dist(a,p)<43)})
  }
 }
}
