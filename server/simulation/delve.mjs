// One company's own copy of Tollgrave, from the first step on the stair until
// the last one has left. It takes the measure of whoever comes down: how many
// they are, how old, and whether somebody can stand in front or mend.
import {Stage} from './stage.mjs'
import {spawn,think} from './combat.mjs'
import {emit} from './impact.mjs'
import {company} from './social.mjs'
import {pulses} from './arts.mjs'
import {relocate} from './movement.mjs'
import {tickHazards,visible,place} from './hazards.mjs'
import {wardens} from './wardens.mjs'
import {grant,shed,forever} from './buffs.mjs'
import {pathFor} from '../../shared/spellbook.mjs'
import {dist} from '../../shared/world.mjs'
import {vault,inVault,halls,gates,watch,residents,processions,arrival,exit,hallAt,below,edge,spaces} from '../../shared/world/tollgrave.mjs'
import {door} from '../../shared/world/lychgate.mjs'

const [least,most]=vault.party
// Health and strength of everything below, for one hero to five.
export const growth={1:[.42,.46],2:[.7,.95],3:[1,1.4],4:[1.36,1.46],5:[1.72,1.52]}
// A company without a guardian or without a healer is struck less hard.
export const relief={Tank:.72,Healer:.5}
// What each trade adds to the damage of a company, and how much the numbers
// above expect from one of that size. Less of it makes for shorter work.
const arms={Tank:.5,Healer:.4,DPS:1},expected=[0,1,1.4,1.9,2.9,3.9],shortest=.6
// Full strength is for level 8. Each level below that takes some away.
export const prime=8
const youth={health:.08,harm:.155}
export function strength(heroes){
 const n=Math.min(most,Math.max(1,heroes.length));let [health,harm]=growth[n]
 if(!heroes.length)return {size:n,health,harm}
 const roles=heroes.map(p=>pathFor(p).role)
 for(const [role,part] of Object.entries(relief))if(!roles.includes(role))harm*=part
 health*=Math.min(1,Math.max(shortest,roles.reduce((sum,role)=>sum+arms[role],0)/expected[n]))
 const young=Math.min(3,Math.max(0,prime-heroes.reduce((sum,p)=>sum+p.level,0)/heroes.length))
 return {size:n,health:health*(1-youth.health*young),harm:harm*(1-youth.harm*young)}
}
// Every time the whole company falls it learns something. That can happen five
// times, and it lasts until they leave.
export const lessons={most:5,rise:10,cut:7}
const elders=Object.fromEntries(halls.filter(h=>h.lair).map(h=>[h.lair,h]))
let serial=0

export class Delve extends Stage{
 constructor(realm,p){
  serial++
  super(100000*serial)
  this.id=serial;this.realm=realm
  this.party=company(p)
  this.hazards=[];this.spared=new Map();this.marks=0;this.size=1;this.health=this.harm=1;this.crew=0;this.falls=0;this.fallen=[];this.empty=0;this.living=[]
  this.engaged=null
  // Everyone below is awake, and nobody hides behind a cell of a map.
  this.vision={prepare:()=>{},awake:()=>true,candidates:()=>this.living}
  for(const s of [...watch,...residents])this.wake(s)
  for(const [id,{beat,places}] of Object.entries(processions)){
   const mates=this.mobs.filter(a=>a.pack===id)
   for(const [i,a] of mates.entries())a.column={beat,mates,place:places[i]}
  }
 }
 get time(){return this.realm.time}
 wake(s,rest={}){
  const a=spawn(s,this.base+this.mobs.length)
  Object.assign(a,{below:true,pack:s.pack,sight:a.boss?12:10,base:[a.maxHp,a.damage],...rest})
  if(wardens[a.type])a.warden=wardens[a.type]
  this.fit(a)
  this.mobs.push(a)
  return a
 }
 fit(a){
  const part=a.hp/a.maxHp
  a.maxHp=Math.round(a.base[0]*this.health*(a.part||1))
  if(a.hp)a.hp=Math.max(1,Math.round(a.maxHp*part))
  a.damage=a.base[1]*this.harm
 }
 // More heroes make the vault stronger at once. Everything else, such as
 // somebody who left or learned another trade, waits until nobody is
 // fighting. The crew is how many hands there really are.
 measure(){
  const heroes=[...this.players.values()],n=Math.min(most,heroes.length)
  if(!n||n<=this.crew&&this.mobs.some(a=>a.hp&&a.victim))return
  this.crew=n
  const now=strength(heroes)
  if(now.size===this.size&&now.health===this.health&&now.harm===this.harm)return
  Object.assign(this,now)
  for(const a of this.mobs)this.fit(a)
 }
 // What a company takes along from the last time it fell.
 learn(){
  this.falls=Math.min(lessons.most,this.falls+1)
  this.say(this.falls<lessons.most?'The bell counts you out. You will know the tune better next time.':'You know every note of it by now.')
 }
 embolden(p){
  const n=this.falls
  if(!n||!p.hp||p.buffs.secondpeal&&p.force?.secondpeal?.stacks===n)return
  grant(this,p,'secondpeal',forever,{stacks:n,dealt:1+n*lessons.rise/100,healing:1+n*lessons.rise/100,taken:1-n*lessons.cut/100})
 }
 enter(p){
  this.realm.forget(p)
  this.players.set(p.id,p)
  p.delve=this;p.exile=0;p.barred=this.mask()
  this.empty=0
  this.measure()
 }
 leave(p){
  this.players.delete(p.id);this.forget(p)
  p.delve=null;p.barred=0;p.exile=0
  shed(p,'secondpeal')
  this.measure()
 }
 // Nobody gives up a chase below ground. When one hero falls, the next is
 // whoever is still fighting.
 quarry(a){
  const hall=a.warden&&elders[a.type]
  let best=null
  for(const p of this.living){
   if(hall?!this.within(hall,p):!p.combat)continue
   if(!best||dist(a,p)<dist(a,best))best=p
  }
  return best
 }
 within(hall,p){return edge(hall.shape,p.x-vault.x,p.z-vault.z)<.6}
 // Pull one and all of them come.
 rouse(a,p){
  if(a.warden){
   if(this.engaged!==a){
    this.engaged=a;a.duel={t:0};this.since=this.time
    const hall=elders[a.type]
    for(const q of this.living)if(this.within(hall,q)&&!a.threat.has(q.id))a.threat.set(q.id,1)
    a.warden.start?.(this,a)
   }
   return
  }
  if(!a.pack)return
  for(const b of this.mobs)if(b!==a&&b.pack===a.pack&&b.hp&&!b.threat.size)b.threat.set(p.id,1)
 }
 calm(a){
  if(a.warden){
   if(this.engaged===a)this.engaged=null
   a.duel=null;a.immune=false
   this.sweep(a)
   return
  }
  // The rest of the pack goes home as well, and heals.
  for(const b of this.mobs)if(b!==a&&b.pack===a.pack&&b.hp)b.threat.clear()
 }
 // Everything a warden left behind, on the floor and on its feet.
 sweep(a){
  this.hazards=this.hazards.filter(h=>h.by!==a&&h.by.master!==a)
  for(const b of this.mobs)if(b.master===a)Object.assign(b,{gone:true,hp:0,cast:null})
 }
 died(a){
  if(a.type==='wick')place(this,a,'pool',{radius:2.1,wait:.7,time:7,force:.9})
  if(!a.warden)return
  this.sweep(a);this.engaged=null;this.fallen.push(a.type)
  a.duel=null
  this.say(a.warden.end)
 }
 say(text,kind='warden'){for(const p of this.players.values())p.tell(text,kind)}
 mask(){
  const shut=this.engaged&&this.time-this.since>2.6?this.engaged.type:null
  let n=0
  for(const g of gates)if(g.until&&!this.fallen.includes(g.until)||shut&&g.lair===shut)n|=1<<g.id
  return n
 }
 tick(dt){
  pulses(this,dt)
  const stood=this.living.length
  this.living=[...this.players.values()].filter(p=>p.hp)
  if(stood&&!this.living.length&&this.players.size)this.learn()
  tickHazards(this)
  this.muster()
  for(const a of this.mobs)if(!a.gone)think(this,a,dt)
  const mask=this.mask()
  for(const p of [...this.players.values()]){
   p.barred=mask
   if(!inVault(p.x,p.z)){this.leave(p);continue}
   if(p.hp&&dist(p,exit)<exit.r){this.release(p);continue}
   this.embolden(p)
   this.escort(p,dt)
  }
  if(!this.players.size)this.empty+=dt
  else{this.empty=0;this.measure()}
 }
 // Whoever is no longer in the party has a moment to say goodbye.
 escort(p,dt){
  if(p.master||company(p)===this.party){p.exile=0;return}
  if(!p.exile){p.exile=25;p.tell((p.group?'Your party has a Tollgrave of its own. This one':'You are no longer in this party. Tollgrave')+' lets you go in 25 seconds.','error')}
  if((p.exile-=dt)<=0)this.release(p)
 }
 release(p){
  this.leave(p)
  relocate(p,door.outside)
  this.realm.fx('home',p,p)
 }
 // The fallen wake by the door. The others may still be fighting.
 raise(p){
  Object.assign(p,{hp:p.maxHp,energy:p.maxMana,combat:0,dead:0,restTime:0})
  relocate(p,{...arrival})
  this.fx('home',p,p)
 }
 brief(){
  return {id:this.id,size:this.size,health:Math.round(this.health*1e4)/1e4,gates:this.mask(),fallen:this.fallen,engaged:this.engaged?.type||'',names:this.players.size}
 }
 marksFor(p){return this.hazards.filter(h=>dist(h,p)<60).map(visible)}
 // Everybody it belonged to has found another company.
 get stray(){return ![...this.party].some(p=>company(p)===this.party)}
 get over(){return !this.players.size&&(this.empty>600||this.empty>5&&(this.stray||this.fallen.includes('unrung')))}
}

// The realm takes somebody who signs in again for a new hero, but nobody else
// goes by that name. What they began alone still waits for them.
function runFor(realm,p){
 const own=company(p),runs=[...realm.delves]
 let run=runs.find(d=>d.party===own)
 if(!run&&(run=runs.find(d=>d.party.size===1&&[...d.party][0].name===p.name)))run.party=own
 return run
}
// Walking into the light under the lych gate. A refusal is repeated only
// after a few seconds, however long somebody leans on the door.
export function knock(realm,p,dt){
 p.knocked=Math.max(0,(p.knocked||0)-dt)
 if(Math.abs(p.x-door.x)>2||Math.abs(p.z-door.z)>2||dist(p,door)>door.r||!p.hp)return
 const refuse=text=>{if(!p.knocked){p.knocked=5;p.fail(text)}}
 if(p.combat)return refuse('Finish your fight before you go below.')
 let run=runFor(realm,p)
 if(!p.master){
  if(p.level<vault.level)return refuse('Tollgrave opens for heroes of level '+vault.level+' and above.')
  if(run?.players.size>=most)return refuse('Tollgrave holds five heroes and no more.')
 }
 if(!run)realm.delves.add(run=new Delve(realm,p))
 descend(realm,p,run)
}
export function descend(realm,p,run,at=arrival){
 p.delve?.leave(p)
 relocate(p,{...at})
 run.enter(p)
 run.fx('home',p,p)
 const n=run.players.size,few=Math.max(n,company(p).size)<least
 p.tell('Tollgrave  •  '+n+(n===1?' hero':' heroes')+' below'+(few?'  •  Three to five suggested':''),'quest','accepted')
}
export {emit,hallAt,below,spaces}
