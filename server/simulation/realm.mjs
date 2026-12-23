import {Visibility} from './visibility.mjs'
import {Stage} from './stage.mjs'
import {knock} from './delve.mjs'
import {input,simulate,teleport} from './movement.mjs'
import {dist,spawns,pace} from '../../shared/world.mjs'
import {flow} from '../../shared/attributes.mjs'
import {pathFor} from '../../shared/spellbook.mjs'
import {peerFields} from '../../shared/protocol.mjs'
import {attach,saveFields} from './character.mjs'
import {train,bind,learn,specialize,enroll} from './loadout.mjs'
import {claim} from './loot.mjs'
import {economy} from './economy.mjs'
import {visitInn,hearth,hospitality} from './inns.mjs'
import {guildCommand} from './guilds.mjs'
import {gather,finishGather,craft,technique} from './professions.mjs'
import {questCommand} from './quests.mjs'
import {startPost,startRounds,tickPost,hail,nearbyPost} from './post.mjs'
import {party,leave,social} from './social.mjs'
import {think,spawn} from './combat.mjs'
import {tickHelpers,publicHelper} from './helpers.mjs'
import {cast,offers,pulses,tickCasting,tickCooldowns} from './arts.mjs'
import {emit,build,bonus,tempo,tickWards} from './impact.mjs'
import {habits} from './kits/index.mjs'
import {waystone} from './waystones.mjs'
import {tickBuffs,become,surface} from './buffs.mjs'

const decimals=n=>Math.round(n*100)/100
const select=(o,keys)=>Object.fromEntries(keys.map(k=>[k,o[k]]))
const privateKeys=[...saveFields,'id','seq','warp','dx','dz','maxHp','strength','agility','intellect','physical','spellPower','healingPower','crit','maxMana','maxCharge','armor','capacity','mounted','gcd','cd','used','book','pace','jump','lift','vy','guard','charge','barrier','tonic','food','home','combat','gather','dead','rescue','buffs','anchor','waypoint','loot']
// Ability, seconds from start to finish, realm time at the start, channel.
// Boons that hold several uses, so the hero can see how many are left.
const stacked=p=>Object.fromEntries(Object.keys(p.buffs).filter(id=>p.force[id]?.stacks>1).map(id=>[id,p.force[id].stacks]))
const castBar=({casting:c})=>c&&[c.k,decimals(c.total),decimals(c.start),c.channel]
function publicState(p){
 const state=select(p,peerFields)
 for(let field of ['x','z','angle','hp','energy','barrier','jump','lift','vy'])state[field]=decimals(p[field])
 state.buffs=Object.fromEntries(Object.entries(p.buffs).map(([id,left])=>[id,Math.ceil(left)]))
 state.fed=Math.ceil(p.fed);state.guard=Math.ceil(p.guard)
 // A single start/stop change is enough to animate the whole job for peers.
 state.work=p.gather?[p.gather.index,p.gather.duration,p.gather.start]:null
 state.casting=castBar(p)
 state.walk=!!(p.dx||p.dz)
 state.combat=!!p.combat
 // Heroes in another vault are somewhere else, whatever the map says.
 state.delve=p.delve?.id||0
 state.helpers=p.helpers.map(h=>publicHelper(h,decimals))
 return state
}
// What a hero has gathered stays lit for twenty seconds after a fight. Then
// it goes out one by one. A temper cools a little sooner.
function settle(p,dt){
 const {resource}=pathFor(p)
 if(!resource||resource.on||resource.own)return
 if(p.combat||!p.charge){p.idle=0;return}
 p.idle+=dt
 if(resource.style==='bar'){if(p.idle>5)p.charge=Math.max(0,p.charge-4*dt)}
 else if(p.idle>=20){const {idle}=p;build(p,-1);p.idle=idle-1}
}
function home(p){
 Object.assign(p,hearth(p),{dx:0,dz:0,hp:p.maxHp,energy:p.maxMana,mounted:false,combat:0,gather:null,restTime:0})
 p.anchor=null;p.casting=null;p.jump=0;delete p.buffs.afterimage
 for(const h of p.helpers)Object.assign(h,{x:p.x+1.2,z:p.z,target:null})
 teleport(p)
}
export class Realm extends Stage{
 constructor(){
  super()
  this.vision=new Visibility()
  this.post=startPost()
  this.rounds=startRounds()
  this.time=0;this.mobs=spawns.map(spawn);this.delves=new Set()
  this.depleted=new Map();this.serial=0
 }
 login(saved,send){
  const p=attach(saved,'p'+(++this.serial),send)
  p.warp=0
  this.players.set(p.id,p)
  return p
 }
 logout(p){
  leave(p);p.delve?.leave(p);this.players.delete(p.id)
  this.forget(p)
 }
 command(p,m){
  if(!m||typeof m.t!=='string')return
  switch(m.t){
   case 'ping':return p.send({t:'pong',at:Number(m.at)})
   case 'move':return input(p,m)
   case 'bind':return bind(p,m)
   case 'invite':case 'join':case 'decline':case 'leave':case 'kick':case 'chat':return social(this,p,m)
   case 'revive':if(!p.hp&&!p.dead)p.delve?p.delve.raise(p):home(p);return
  }
  if(!p.hp)return
  // Blows and loot stay on the hero's own stage.
  const here=p.delve||this
  switch(m.t){
   case 'discover':case 'travel':return waystone(this,p,m)
   case 'mount':
    if(!p.horse)return p.fail('Buy Chestnut Reins from Nesta or help Lark in Briarwood.')
    if(p.combat)return p.fail('Leave combat first.')
    p.gather=null;become(here,p,'');surface(here,p);p.mounted=!p.mounted;return
   case 'hearth':
    if(p.combat||p.home)return p.fail('Cannot return yet.')
    home(p);p.home=p.gear.charm==='mariner'?45:p.gear.charm==='hour'?30:90;this.fx('home',p,p);return
   case 'loot':return claim(here,p,m)
   case 'specialize':return specialize(here,p,m)
   case 'learn':return learn(p,m)
   case 'enroll':return enroll(here,p,m)
   case 'talent':case 'untalent':case 'starter':case 'respec':return train(p,m)
   case 'cast':return cast(here,p,m)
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
   case 'stopCast':if(p.casting){if(!p.casting.channel)p.gcd=0;p.casting=null}return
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
   const here=p.delve||this
   if(p.invitation&&(p.invitation.left-=dt)<=0)p.invitation=null
   for(let key of ['gcd','combat','tonic','food','chatCd','inviteCd','home','dead','rescue','waypoint','thornHeal','settle'])if(p[key])p[key]=Math.max(0,p[key]-dt)
   tickBuffs(here,p,dt)
   if(p.fed&&(p.fed=Math.max(0,p.fed-dt))===0)p.refresh()
   tickCooldowns(p,dt)
   tickWards(here,p,dt)
   if(!p.hp)continue
   p.pace=pace(p)
   simulate(p,dt)
   tickCasting(here,p,dt)
   settle(p,dt)
   for(const habit of habits(p))habit(here,p,dt)
   hospitality(p,this,dt)
   // Quick hands draw breath quickly, but nobody hurries the morning.
   p.energy=Math.min(p.maxMana,p.energy+dt*flow(p,p.pool)*(1+bonus(p,'flow'))*(p.pool==='focus'?tempo(p):1))
   if(!p.combat)p.hp=Math.min(p.maxHp,p.hp+dt*p.maxHp*.055)
   else if(p.buffs.verdant)p.hp=Math.min(p.maxHp,p.hp+dt*p.maxHp*.01)
   if(p.gather&&(p.gather.left-=dt)<=0)finishGather(p,this)
   tickHelpers(here,p,dt)
   if(!p.delve)knock(this,p,dt)
  }
  pulses(this,dt)
  this.vision.prepare(this.players)
  this.muster()
  for(let a of this.mobs)think(this,a,dt)
  for(const d of this.delves){
   d.tick(dt)
   if(d.over)this.delves.delete(d)
  }
 }
 broadcast(){
  let users=Array.from(this.players.values(),publicState)
  const depleted=[...this.depleted.keys()]
  this.show(this,new Map([...this.players].filter(([,p])=>!p.delve)),users,depleted)
  for(const d of this.delves)this.show(d,d.players,users,depleted)
 }
 show(stage,players,users,depleted){
  const fields=stage.pulses.filter(s=>s.until&&s.center&&s.p.hp&&stage.players.has(s.p.id)).map(s=>({
   x:decimals(s.center.x),z:decimals(s.center.z),kind:s.k,owner:s.p.id,
   radius:s.radius||0,span:s.span,until:decimals(s.until),...(s.line?{line:s.line.map(decimals)}:{})
  }))
  for(const [p,nearby] of this.vision.collect(players,stage.mobs,decimals,stage)){
   p.send({t:'state',time:decimals(this.time),me:{...select(p,privateKeys),casting:castBar(p),offers:offers(p),stacks:stacked(p),delve:p.delve?.brief()??null,hazards:p.delve?.marksFor(p)??[]},users,party:party(p),post:nearbyPost(this,p),monsters:nearby,depleted,fields:fields.filter(a=>dist(a,p)<43)})
  }
 }
}
