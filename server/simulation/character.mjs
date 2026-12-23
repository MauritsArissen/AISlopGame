import {appearance,readAppearance} from '../../shared/appearance.mjs'
import {supportAt,solidAtFoot} from '../../shared/world/footprints.mjs'
import {towns} from '../../shared/world/atlas.mjs'
import {inVault} from '../../shared/world/tollgrave.mjs'
import {door} from '../../shared/world/lychgate.mjs'
import {roofAt,start,height,solid,inside,deepWater,water,foothold,steep,bridge,indoors} from '../../shared/world.mjs'
import {CLASSES,buffs,levelCap,xpFor} from '../../shared/classes.mjs'
import {startingBar,pathFor,pathsByClass,muster,summary,allowance,birthright,classTalents,pathTalents} from '../../shared/spellbook.mjs'
import {modernize,school} from './heritage.mjs'
import {hookup} from './kits/index.mjs'
import {validLodging} from './inns.mjs'
import {restoreGuilds} from './guilds.mjs'
import {normalize,seat} from './loadout.mjs'
import {defaultSkills} from '../../shared/catalog/harvest.mjs'
import {persistent,forever} from './buffs.mjs'
import {stats} from '../../shared/content.mjs'

export const talentCount=classTalents+pathTalents
// More than any hero can hold. The first refresh trims it to a full bar.
const full=1e5
export function newCharacter(name,c,style,spec=0){
 return {name,c,style,appearance:appearance(c,style),...start,angle:Math.PI,level:1,xp:0,coins:24,hp:full,energy:full,
  inventory:{potion:3,bread:2,focus:1,linen:1,breeches:1,['starter'+c]:1},gear:{shirt:'homespun',pants:'trousers',feet:'shoes'},skills:defaultSkills(),mapRevision:7,school,
  lodging:'',tools:{},workMarks:{},deliveries:{},companion:'',barding:'',
  active:{},done:[],attuned:['way_haven'],learned:birthright(c),spec,builds:{},bar:startingBar(pathsByClass[c][spec]),talents:Array(talentCount).fill(0),crossroads:false,horse:false,fed:0,bank:{},kills:0}
}
export const saveFields=Object.keys(newCharacter('',0,0))
const timers=['tonic','food','home','combat','rescue','dead','gcd','chatCd','inviteCd','waypoint','thornHeal']
export function serialize(p,now=Date.now()){
 const state=Object.fromEntries(saveFields.map(k=>[k,p[k]]))
 const roof=p.lift>0&&roofAt(p.x,p.z)
 if(roof&&height(p.x,p.z)+p.lift>=roof.top-.015)state.rooftop=roof.room
 if(p.cd){
  // Timers continue to elapse offline. Network connections, targets and
  // groups deliberately never enter a save file.
  state.recovery={at:now,cd:p.cd,used:p.used,buffs:{}}
  for(const id of [...persistent,'bleed','silence','chill','spent'])if(p.buffs[id])state.recovery.buffs[id]=p.buffs[id]
  for(let key of timers)if(p[key])state.recovery[key]=p[key]
 }
 return JSON.stringify(state)
}
// v0.6 coordinates now point to unrelated land or open water. Resolve
// old coordinates in the historical frame before using current collision.
const oldCenters={
 haven:[0,3],cross:[-190,12],marsh:[-210,-170],frost:[20,-202],kiln:[219,-203],
 lantern:[229,12],tide:[0,175],veil:[-198,176],crown:[230,175],penny:[-154,-35],
 rookery:[98,50],kettle:[80,-252],moss:[-280,147],rose:[49,-446],arbor:[-446,-112],
 silk:[445,-6],fox:[-409,335],lion:[416,336],reed:[16,441],chord:[32,-642],
 wren:[-638,-158],brass:[634,-68]
}
function oldArrival(p){
 let best=Infinity,at='haven'
 for(const [id,[x,z]] of Object.entries(oldCenters)){
  const d=Math.hypot(p.x-x,p.z-z)
  if(d<best){best=d;at=id}
 }
 if(at==='haven'&&best<33)return
 const town=at==='haven'?start:towns[at]
 Object.assign(p,{x:town.x,z:town.z,relocated:true})
}
const safe=(x,z)=>height(x,z)>water&&(bridge(x,z)||foothold(x,z)&&!steep(x,z))
// The closest patch of open, level ground around a point.
export function openGround(x,z){
 for(let d=0;d<=32;d++)for(let i=0;i<Math.max(1,8*d);i++){
  const yaw=i*Math.PI/(4*Math.max(1,d))
  const u=x+Math.sin(yaw)*d,v=z+Math.cos(yaw)*d
  if(inside(u,v)&&safe(u,v)&&!solid(u,v,.85))return {x:u,z:v}
 }
}
// Keep valid save positions, including a player standing on a barrel or a
// bridge. Anyone stranded starts on the nearest open ground.
function arrive(p,legacy,rooftop){
 // Nobody wakes up in a vault. The party may have left it long ago.
 if(inVault(p.x,p.z))return void Object.assign(p,door.outside)
 const {x,z}=p
 if(inside(x,z)){
  const floor=height(x,z),roof=roofAt(x,z)
  const support=supportAt(x,z,floor,roof&&roof.room===rooftop?roof.top:floor)
  if(floor>deepWater&&!solidAtFoot(x,z,support)&&(!legacy||safe(x,z))){
   p.lift=support-floor
   return
  }
  const near=openGround(x,z)
  if(near)return void Object.assign(p,near,{relocated:true})
 }
 Object.assign(p,start,{relocated:true})
}
export function attach(record,id,send,now=Date.now()){
 const saved=modernize(record)
 const {recovery,rooftop,renewed,...fields}=saved
 const p={...newCharacter(saved.name,saved.c,saved.style),...fields,id,send,dx:0,dz:0,moveTime:0,seq:0,moveBudget:.12,lift:0,vy:0,group:null,invitation:null,mounted:false,
  guard:0,barrier:0,wards:[],charge:0,idle:0,jump:0,gather:null,casting:null,helpers:[],buffs:{},force:{},anchor:null,loot:{},renewed}
 p.skills={...defaultSkills(),...p.skills}
 p.appearance=readAppearance(p.appearance)||appearance(p.c,p.style)
 if(!validLodging(p.lodging))p.lodging=''
 normalize(p)
 restoreGuilds(p)
 const away=recovery?Math.max(0,(now-recovery.at)/1000):0
 const remaining=value=>Math.max(0,(value||0)-away)
 // Recovery belongs to a spell. Old timers no longer name the same ones.
 const known=record.school===school?recovery:undefined
 p.cd=pathFor(p).spells.map((_,i)=>remaining(known?.cd?.[i]))
 p.used=p.cd.map((left,i)=>left?Math.max(1,known?.used?.[i]||1):0)
 for(let key of timers)p[key]=remaining(recovery?.[key])
 for(const [id,value] of Object.entries(recovery?.buffs||{}))if(buffs[id]&&(buffs[id].hold||remaining(value)))p.buffs[id]=buffs[id].hold?forever:remaining(value)
 p.fed=remaining(p.fed)
 const legacy=(saved.mapRevision??0)<6
 if(legacy)oldArrival(p)
 // The crossing replaced the first twelve floor plans with twenty.
 // Preserve a roof stop anywhere else on the continent. An adventurer
 // on a demolished roof returns to the nearest safe position below.
 const previous=saved.mapRevision===6
 const deck=legacy?undefined:previous?(rooftop>12?rooftop+8:undefined):rooftop
 arrive(p,legacy||!Array.isArray(saved.learned),deck)
 p.mapRevision=7
 if(away>=8&&p.hp&&indoors(p.x,p.z,p.lift)?.use==='tavern')p.buffs.rested=900
 p.tell=(text,kind='info',sound)=>send({t:'notice',text,kind,sound})
 p.fail=text=>{p.tell(text,'error')}
 p.refresh=()=>{
  p.pool=pathFor(p).pool
  Object.assign(p,muster(p));hookup(p);Object.assign(p,stats(p))
  p.charge=Math.min(p.charge,p.maxCharge)
  p.book=p.kit.map(s=>summary(p,s));p.hp=Math.min(p.maxHp,p.hp);p.energy=Math.min(p.maxMana,Math.max(0,p.energy))
 }
 p.refresh()
 return p
}
export function xp(p,n){
 if(p.level>=levelCap)return
 p.xp+=n
 while(p.level<levelCap&&p.xp>=xpFor(p.level)){
  p.xp-=xpFor(p.level)
  p.level++
  if(p.level===levelCap)p.xp=0
  p.refresh();p.hp=p.maxHp;p.energy=p.maxMana
  const lessons=pathFor(p).spells.filter(s=>s.talent===undefined&&!s.hidden&&s.level===p.level)
  // Some lessons were a gift and only waited for this day.
  for(const s of lessons)if(p.learned.includes(s.id))seat(p,s.id)
  const notice=lessons.filter(s=>!p.learned.includes(s.id)).map(s=>s.name).join(', ')
  p.tell('Level '+p.level+(notice?'  •  Trainer offers '+notice:'')+'  •  +1 '+(allowance(p.level)[1]>allowance(p.level-1)[1]?pathFor(p).name:CLASSES[p.c].name)+' talent point (N)','level')
 }
}
