// Play every specialization against a training dummy and a wounded party.
// `node tools/balance.mjs` prints the table. Tests use the same rotations.
import {Realm} from '../server/simulation/realm.mjs'
import {newCharacter} from '../server/simulation/character.mjs'
import {spawn} from '../server/simulation/combat.mjs'
import {stock} from '../server/simulation/arts.mjs'
import {pathsByClass,starter,lessons} from '../shared/spellbook.mjs'
import {items} from '../shared/content.mjs'
import {CLASSES,slots} from '../shared/classes.mjs'

const caster=c=>c===1||c===2
const worth=(c,item)=>{
 const {strength=0,agility=0,intellect=0,hp=0}=item
 const force=caster(c)?intellect:strength+agility/2
 return force*(c===1||c===2?1:1)+agility*.12+hp*.001
}
// The best clothes a hero of this level could own, by the same measure for all.
export function outfit(c,level){
 const gear={}
 for(const slot of slots)if(slot!=='bag'&&slot!=='ring'&&slot!=='charm'){
  const [best]=Object.entries(items).filter(([,i])=>i.slot===slot&&(i.level||1)<=level&&(i.c===undefined||i.c===c))
   .sort((x,y)=>worth(c,y[1])-worth(c,x[1]))
  if(best)gear[slot]=best[0]
 }
 return gear
}
const has=(k,n=1)=>({p})=>p.charge>=n
const marked=(key,left=2)=>({p,a})=>(a.hexes.find(h=>h.p===p&&h.key===key)?.left||0)<=left
const off=id=>({p})=>!p.buffs[id]
const crowd=n=>({foes})=>foes>=n
const both=(...fs)=>s=>fs.every(f=>f(s))
const always=()=>true
// Highest priority first. A rotation is what a practised player would press.
export const rotations={
 '00':[['clarion'],['hallow'],['risingdisc'],['oathchain'],['aegis',both(off('none'),s=>s.p.barrier<=0)],['dawnstrike']],
 '01':[['zenith'],['ashfall'],['finalhour'],['solarlance',s=>s.p.charge<=3],['sunwheel',crowd(3)],['noonfall'],['sunrush',s=>s.p.charge<5],['dawnstrike']],
 '10':[['midnight'],['twinmoons',s=>s.p.charge<=2],['moonbrand',marked('moonbrand',1.5)],['fallingstar'],['starfall',both(crowd(3),has('',3))],['cometlance',s=>s.p.charge>=3],['torrent',s=>s.p.charge<=3],['horizon',both(crowd(2),s=>s.p.charge<=3)],['starbolt']],
 '11':[['starbolt']],
 '20':[['lash']],
 '21':[['wolf',s=>!s.p.pet],['wildhunt'],['thorns',marked('thorns',1.5)],['blightrose'],['harvest',s=>marked('thorns',0)(s)===false],['savage'],['pounce',s=>s.p.charge<5],['thornfield',always],['lash']],
 '30':[['tempest'],['thunderhawk'],['horizonpin',s=>s.p.charge<5],['forked'],['thunderhead',s=>s.p.charge<5||s.p.buffs.stormborn],['arrowstorm',crowd(3)],['snare',crowd(2)],['stormglass'],['skyneedle']],
 '31':[['skyneedle']],
 '40':[['skeleton'],['flurry',crowd(2)],['masterstroke',s=>s.p.charge<=1],['openvein',both(s=>s.p.charge>=4||s.p.buffs.masterstroke,marked('openvein',2))],['undo',s=>s.p.charge>=5||s.p.buffs.masterstroke],['heartstring',s=>s.p.charge<=3],['alley',crowd(2)],['crows',crowd(3)],['keyhole',s=>s.p.charge<=3],['latchpick']],
 '41':[['nightbell'],['hook'],['crossed',s=>s.p.charge>=5&&!(s.p.buffs.crossed>1)],['lantern',s=>s.p.charge>=5&&s.p.hp<s.p.maxHp*.7],['alley'],['crows',crowd(2)],['latchpick']]
}
export const mending={
 '11':[['longnight',s=>s.low<.6],['hourglass',s=>s.friend.buffs.stitch>3&&s.low<.7],['well',s=>s.low<.85],['echo',s=>s.low<.8],['moment',s=>s.low<.75],['chorus',s=>s.p.charge>=3],['stitch',s=>!(s.friend.buffs.stitch>1)&&s.low<.95],['rewind',s=>s.low<.9],['starbolt']],
 '20':[['evergreen',s=>s.low<.7],['heartseed',s=>s.low<.7],['bramblebed',s=>s.low<.85],['bloomburst',s=>s.p.charge>=3],['lily',s=>!(s.friend.buffs.lily>1)&&s.low<.95],['sapsong',s=>s.low<.9],['mothlight',s=>s.low<.6],['lash']],
 '31':[['updraft',s=>s.low<.75],['harbourhawk',s=>s.low<.9],['calmeye',s=>s.low<.85],['cloudbank',s=>s.low<.8],['windrose',s=>s.p.charge>=3],['kite',s=>s.low<.95],['followwind',s=>!(s.friend.buffs.followwind>1)&&s.low<.95],['skyneedle']]
}
export function hero(realm,name,c,spec,level=18,at={x:0,z:9},talents){
 const p=realm.login(newCharacter(name,c,0),()=>{})
 p.level=level;p.spec=spec
 p.learned=[...Array(lessons).keys()].filter(id=>pathsByClass[c][spec].spells[id].level<=level)
 p.ranks=pathsByClass[c][spec].spells.slice(0,lessons).map(s=>p.learned.includes(s.id)?s.ranks.filter(r=>r.level<=level).length:0)
 p.talents=talents||starter(pathsByClass[c][spec],level)
 p.gear=outfit(c,level)
 p.refresh();p.hp=p.maxHp;p.energy=p.maxMana
 Object.assign(p,at)
 return p
}
export function press(realm,p,list,scene){
 const free=!p.casting&&!p.gcd
 for(const [key,when=always] of list){
  const s=p.kit.find(s=>s.key===key)
  if(!s||!(s.talent===undefined?p.learned.includes(s.id):p.talents[s.talent]))continue
  if(!s.reflex&&!free||!when(scene)||stock(p,s)<1&&!p.buffs.stormborn&&!(key==='kite'&&p.buffs.updraft))continue
  const to=s.aim==='ally'?scene.friend:scene.a
  const before=p.gcd,casts=p.casts=0
  realm.command(p,s.aim==='ground'?{t:'cast',slot:s.id,x:to.x,z:to.z}:{t:'cast',slot:s.id,target:to.id})
  if(!s.reflex&&(p.gcd>before||p.casting))return key
 }
}
export function damageTrial(c,spec,{level=18,seconds=150,foes=1,list=rotations[''+c+spec],talents,trace}={}){
 const realm=new Realm();realm.mobs=[]
 const p=hero(realm,'Trial',c,spec,level,{x:0,z:6},talents)
 const near=c===0||c===4
 const dummies=Array.from({length:foes},(_,i)=>{
  const a=spawn({type:'wolf',x:i*1.6-.8*(foes-1),z:near?8.2:22},i)
  // A dummy keeps its place and never swings.
  Object.assign(a,{maxHp:1e7,hp:1e7,level,damage:0,range:0,angle:0,home:{x:a.x,z:a.z}})
  realm.mobs.push(a);return a
 })
 let total=0,first=0
 const by={}
 const send=realm.fx.bind(realm)
 realm.fx=(type,source,target,extra={})=>{
  if(type==='hit'&&source===p){total+=extra.n;if(target===dummies[0])first+=extra.n}
  return send(type,source,target,extra)
 }
 for(let t=0;t<seconds;t+=.05){
  const late=t>seconds*.7
  for(const [i,a] of dummies.entries()){
   Object.assign(a,{hp:late?3e6:9e6,x:i*1.6-.8*(foes-1),z:near?8.2:22,angle:0,cd:9,stun:0,root:0,threat:a.threat,victim:null})
   if(near)a.angle=Math.PI*(spec===0&&c===4?0:1)
  }
  if(c===4&&spec===0){p.x=0;p.z=near?6:6;dummies[0].angle=0}
  p.combat=6;p.hp=p.maxHp
  const key=press(realm,p,list,{p,a:dummies[0],foes,friend:p})
  if(key)by[key]=(by[key]||0)+1
  realm.tick(.05)
 }
 if(trace)console.log(by,'mana',Math.round(p.energy)+'/'+p.maxMana)
 return {dps:total/seconds,first:first/seconds,power:caster(c)?p.spellPower:p.physical,p,by}
}
// Five friends take steady wounds. Report the healing that arrived.
export function healingTrial(c,spec,{level=18,seconds=120,harm=.05,trace}={}){
 const realm=new Realm();realm.mobs=[]
 const p=hero(realm,'Trial',c,spec,level,{x:0,z:6})
 const party=[p,...[1,2,3,4].map(i=>hero(realm,'Friend'+'abcd'[i-1],i===1?0:4,i===1?0:0,level,{x:i*1.5-3,z:9}))]
 const group=new Set(party);for(const q of party)q.group=group
 const a=spawn({type:'wolf',x:0,z:20},0);realm.mobs.push(a)
 let healed=0,absorbed=0,lost=0
 const by={}
 const send=realm.fx.bind(realm)
 realm.fx=(type,source,target,extra={})=>{if(type==='heal'&&source===p)healed+=extra.n;return send(type,source,target,extra)}
 let fallen=0
 for(let i=0;i<seconds*20;i++){
  Object.assign(a,{maxHp:1e7,hp:9e6,x:0,z:20,cd:9,damage:0,victim:null})
  for(const [n,q] of party.entries()){
   q.combat=6;q.x=n*1.5-3;q.z=n?9:6
   // The tank takes four shares, everyone else one.
   if(i%20===n*3&&q.hp){
    let hurt=Math.round(q.maxHp*harm*(n===1?2.2:.8))
    const guard=Math.min(q.barrier,hurt)
    q.barrier-=guard;absorbed+=guard;hurt-=guard;lost+=hurt
    if(q.hp<=hurt){fallen++;q.hp=1}else q.hp-=hurt
   }
  }
  const friend=[...party].sort((x,y)=>x.hp/x.maxHp-y.hp/y.maxHp)[0]
  const key=press(realm,p,mending[''+c+spec],{p,a,friend,foes:1,low:friend.hp/friend.maxHp})
  if(key)by[key]=(by[key]||0)+1
  realm.tick(.05)
 }
 if(trace)console.log(by,'mana',Math.round(p.energy)+'/'+p.maxMana)
 return {hps:(healed+absorbed)/seconds,healed:healed/seconds,fallen,power:p.healingPower,lowest:Math.min(...party.map(q=>q.hp/q.maxHp)),p}
}
if(process.argv[1]?.endsWith('balance.mjs')){
 const level=Number(process.argv[2])||18
 for(let c=0;c<CLASSES.length;c++)for(const spec of [0,1]){
  const path=pathsByClass[c][spec]
  const one=damageTrial(c,spec,{level,trace:true}),many=damageTrial(c,spec,{level,foes:4})
  const line=[path.name.padEnd(12),path.role.padEnd(7),'power',one.power,'hp',one.p.maxHp,'armor',one.p.armor,'crit',one.p.crit.toFixed(2),
   'one',one.dps.toFixed(0),(one.dps/one.power).toFixed(2),'four',many.dps.toFixed(0),(many.dps/many.power).toFixed(2)]
  if(path.role==='Healer'){
   const h=healingTrial(c,spec,{level,trace:true})
   line.push('heal',h.hps.toFixed(0),(h.hps/h.power).toFixed(2),'fallen',h.fallen)
  }
  console.log(line.join(' '))
 }
}
