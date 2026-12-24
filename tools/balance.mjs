// Play every specialization against a training dummy and a wounded party.
// `node tools/balance.mjs` prints the table. Tests use the same rotations.
import {Realm} from '../server/simulation/realm.mjs'
import {newCharacter} from '../server/simulation/character.mjs'
import {spawn} from '../server/simulation/combat.mjs'
import {stock,terms,lesson} from '../server/simulation/arts.mjs'
import {pathsByClass,starter,knows} from '../shared/spellbook.mjs'
import {items,quests} from '../shared/content.mjs'
import {fieldOutfits} from '../shared/catalog/vestments.mjs'
import {fieldArm} from '../shared/catalog/armory.mjs'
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
// What a hero of this level has really come by. `quests` is somebody who did
// the errands on the way and bought one weapon, `finds` had an ordinary share
// of luck on top of that, and `best` owns the finest piece for every slot.
export const wardrobes=['quests','finds','best']
export function wardrobe(c,level,grade='best'){
 if(grade==='best')return outfit(c,level)
 const gear={shirt:'homespun',pants:'trousers',feet:'shoes',weapon:'starter'+c}
 const offer=id=>{
  const i=items[id]
  if(!i?.slot||i.slot==='bag'||(i.level||1)>level||i.c!==undefined&&i.c!==c)return
  const old=items[gear[i.slot]]
  if(!old||worth(c,i)+(i.armor||0)*.12>worth(c,old)+(old.armor||0)*.12)gear[i.slot]=id
 }
 // A quest is finished about when its hero outgrows it.
 for(const q of Object.values(quests))if(q.suggested<level&&!q.party)offer(q.gift==='class'?'star'+c:q.gift)
 if(level>1)for(const id of ['lance','wand','bough','bow','knives'])offer(id)
 for(const id of ['linen','breeches','boots'])offer(id)
 if(grade==='finds'&&level>3){
  offer(fieldArm(c,level-1,false))
  // Every other slot of the clothes that creatures of this level carry.
  fieldOutfits(level-1,false).forEach((id,i)=>{if(i%2===0)offer(id)})
 }
 return gear
}
// How people play. `late` is the time to notice a danger, `slips` the share
// that goes unnoticed, `idle` the pause before the next key, `muddle` how often
// the best key is overlooked and `kick` how often a hymn is broken off.
export const hands={
 new:{late:.95,slips:.35,idle:[.25,1],muddle:.3,kick:.3},
 usual:{late:.65,slips:.2,idle:[.1,.5],muddle:.15,kick:.6},
 practised:{late:.45,slips:.1,idle:[0,.15],muddle:0,kick:.95}
}
const own=(key,left=2)=>({p,a})=>(a.hexes.find(h=>h.p===p&&h.key===key)?.left||0)<=left
const on=(key,n=1)=>({p,a})=>(a.hexes.find(h=>h.p===p&&h.key===key)?.n||0)>=n
const off=id=>({p})=>!p.buffs[id]
const up=id=>({p})=>!!p.buffs[id]
const charge=n=>({p})=>p.charge>=n
const below=n=>({p})=>p.charge<n
const pool=n=>({p})=>p.energy>=n
const crowd=n=>({foes})=>foes>=n
const both=(...fs)=>s=>fs.every(f=>f(s))
const any=(...fs)=>s=>fs.some(f=>f(s))
const low=n=>s=>s.low<n
const helpers=(kind,n)=>({p})=>p.helpers.filter(h=>h.kind===kind).length<n
const always=()=>true
const hot=({p,a})=>(a.hexes.find(h=>h.p===p&&h.key==='burn')?.mult||0)
// What a hero does before the first blow falls.
export const opening={
 '00':['bannerofiron','hallowedground'],'01':['bannerofzeal'],'10':['sharedthread'],'11':['sharedthread'],
 '20':['giftofthegrove','bearform'],'21':['giftofthegrove','kindredwolf'],'22':['giftofthegrove'],
 '30':['broadhead','cinderhead'],'31':['broadhead','cinderhead'],'40':['widowskiss','slowroot'],'41':['honeyglaze','widowskiss']
}
// Highest priority first. A rotation is what a practised player would press.
export const rotations={
 '00':[['aegis',s=>s.p.barrier<=0||s.p.charge>=5],['clarionbell'],['bastionstandard'],['hallowedground'],['risingdisc'],['hammeringlight'],['sentence'],['chainofoaths'],['sunrush'],['dawnstrike']],
 '01':[['zenith'],['brandofnoon'],['ashfall'],['eclipse',charge(5)],['noonfall',both(charge(3),s=>s.foes<3)],['noonfall',up('endlessnoon')],['rollingfire',both(charge(3),crowd(3))],['sunwheel',both(charge(3),crowd(3))],['finalhour'],['solarlance',below(4)],['sentence',below(5)],['morningedge',below(5)],['buttofthelance',below(5)],['sunrush',below(5)],['dawnstrike']],
 '10':[['opensky'],['borrowedtime'],['pocketrift'],['eventhorizon'],['mirrorwound',both(crowd(2),on('fracture',1))],['worldsplitter',on('fracture',3)],['slip',both(crowd(2),on('fracture',3))],['shatter',on('fracture',5)],['seam'],['rendspace'],['splinter'],['voidneedle',on('fracture',2)],['riftbolt']],
 '11':[['furnaceheart'],['borrowedtime'],['livingember'],['firemoth'],['fallingstar'],['flashburn'],['wildfire',both(crowd(2),s=>hot(s)>.4)],['pyre',up('ablaze')],['detonate',s=>hot(s)>.75],['scorchedearth'],['backdraft',crowd(3)],['pyre',up('furnaceheart')],['cinderbolt']],
 '20':[['greatbear'],['foxfire'],['kinoftheden'],['thickfur',both(charge(75),s=>(s.p.force.thickfur?.stacks||0)<2||s.p.buffs.thickfur<2)],['maul',any(charge(60),up('motherbear'))],['bite'],['rendingclaws'],['lumber'],['bearhug'],['oldroar',crowd(3)],['swipe']],
 '21':[['foxfire'],['wildhunt'],['beekeeper'],['rendingthorns',own('rendingthorns',1.5)],['stingingswarm',own('stingingswarm',1)],['oldmanofthewood'],['wakeoak',both(charge(3),helpers('oak',1))],['redharvest',s=>s.p.helpers.filter(h=>h.kind==='sprout').length>=4],['savageblossom'],['sprout',charge(1)],['leafstorm',crowd(3)],['thornfield',crowd(2)],['thornlash']],
 '22':[['thornlash']],
 '30':[['chalkmark',s=>!s.a.marks.has('chalkmark')],['hornetseason'],['nettlearrow',own('nettlearrow',1.5)],['queenssting'],['acidquill'],['lancetheboil',both(on('sting',10),s=>!s.p.gifts.cleancut||true)],['spreadthenest',both(crowd(2),on('sting',5))],['twinquills'],['dancingfeet'],['swarmvolley',crowd(2)],['sendthehawk'],['quickshot',pool(10)],['loose']],
 '31':[['chalkmark',s=>!s.a.marks.has('chalkmark')],['hawkeye'],['findthegap'],['theonearrow',up('theotherarrow')],['breatheout',both(below(2),pool(35))],['theonearrow',charge(3)],['lastword'],['longshot',any(charge(2),up('bullseye'))],['splittingarrow',up('followthrough')],['throughandthrough',both(crowd(2),charge(1))],['arrowfall',crowd(2)],['rapiddraw',pool(60)],['sendthehawk'],['splittingarrow',any(pool(75),both(pool(45),charge(3)))],['loose']],
 '40':[['lightsdown',pool(60)],['athousandcuts'],['thenextname',below(1)],['redribbon',own('redribbon',2)],['openwide',on('openvein')],['openvein',both(charge(5),own('openvein',3))],['redmist',both(charge(4),off('redmist'))],['bitterend',both(charge(5),on('venom',5))],['twisttheknife',charge(5)],['sawtooth'],['keyhole'],['ringofknives',crowd(3)],['backstab']],
 '41':[['spitdart',pool(75)],['acidflask',charge(4)],['quickcut']]
}
export const mending={
 '22':[['evergreen',low(.6)],['mercyrain',low(.35)],['twinflower',low(.8)],['heartseed',low(.5)],['nurselog',low(.85)],['bramblebed',low(.85)],['mossblanket',both(charge(1),low(.6))],['burstintobloom',both(charge(3),low(.85),s=>!!s.friend.buffs.ripe)],['burstintobloom',both(charge(3),low(.6))],['lily',both(low(.97),s=>!['lily','flower','ripe'].some(id=>s.friend.buffs[id]>1))],['softrain',low(.7)],['thistledown',low(.75)],['bouquet',low(.5)],['sapsong',low(.8)],['thornlash']],
 '41':[['openbar',both(charge(4),low(.8))],['smellingsalts',both(charge(1),low(.35))],['thegoodstuff',charge(6)],['bottomsup',both(charge(1),low(.55),s=>(s.friend.force.tonic?.stacks||0)>=2)],['splashflask',both(charge(3),low(.75))],['redflask',both(charge(1),low(.85))],['bandageroll',both(below(1),low(.7))],['elixirfury',both(charge(6),low(1.1))],['spitdart',pool(35)],['quickcut']]
}
// What keeps a hero alive when the bar runs low.
const hurt=n=>({p})=>p.hp<p.maxHp*n
export const saving={
 '00':[['moltenbulwark',hurt(.55)],['wordofdawn',both(charge(3),hurt(.5))],['sanctuary',hurt(.2)],['candlelight',hurt(.3)]],
 '01':[['embershell',hurt(.6)],['wordofdawn',both(charge(3),hurt(.5))],['sanctuary',hurt(.2)],['candlelight',hurt(.35)]],
 '10':[['foldedlight',hurt(.8)],['nowhere',hurt(.3)]],'11':[['foldedlight',hurt(.8)],['nowhere',hurt(.3)]],
 '20':[['lickwounds',hurt(.7)],['elderbark',hurt(.55)],['wintersleep',hurt(.35)],['thickfur',both(charge(40),hurt(.75))]],
 '21':[['elderbark',hurt(.6)],['lily',both(hurt(.85),off('lily'))],['mendingmoss',hurt(.45)]],'22':[['elderbark',hurt(.5)]],
 '30':[['fielddressing',hurt(.6)],['ghostfeather',hurt(.35)]],'31':[['fielddressing',hurt(.6)],['ghostfeather',hurt(.35)]],
 '40':[['violetcloak',hurt(.5)],['openvein',both(charge(3),hurt(.65))]],'41':[['violetcloak',hurt(.5)]]
}
export function hero(realm,name,c,spec,level=18,at={x:0,z:9},talents,grade){
 const p=realm.login(newCharacter(name,c,0,spec),()=>{})
 p.level=level
 const path=pathsByClass[c][spec]
 p.learned=path.spells.filter(s=>s.id<path.lessons&&s.level<=level).map(s=>s.id)
 p.talents=talents||starter(path,level)
 p.gear=wardrobe(c,level,grade)
 p.refresh();p.hp=p.maxHp;p.energy=p.maxMana
 Object.assign(p,at)
 return p
}
export function press(realm,p,list,scene,skill){
 const free=!p.casting&&!p.gcd
 if(skill){
  // A pause between two keys, as fingers have it.
  if(!free)p.pause=realm.time+skill.idle[0]+Math.random()*(skill.idle[1]-skill.idle[0])
  else if(realm.time<p.pause)return
 }
 for(const [key,when=always] of list){
  const s=p.kit.find(s=>s.key===key)
  if(!s||!knows(p,s.id)||!s.reflex&&!free||!when(scene))continue
  if(stock(p,s)<1&&!terms(p,s,scene.a).ready)continue
  if(skill&&Math.random()<skill.muddle)continue
  const to=s.aim==='ally'?scene.friend:scene.a
  const before=p.gcd,casts=p.casts=0
  realm.command(p,s.aim==='ground'?{t:'cast',slot:s.id,x:to.x,z:to.z}:{t:'cast',slot:s.id,target:to.id})
  if(!s.reflex&&(p.gcd>before||p.casting))return key
 }
}
function prepare(realm,p,c,spec,a){
 for(const key of opening[''+c+spec]){
  const s=lesson(p,key)
  if(!s||!knows(p,s.id))continue
  p.combat=p.gcd=0;p.energy=p.maxMana
  realm.command(p,{t:'cast',slot:s.id,target:p.id,x:a.x,z:a.z})
  for(let i=0;i<60&&p.casting;i++){p.combat=0;realm.tick(.05)}
 }
 p.gcd=0;p.energy=p.maxMana
}
export function damageTrial(c,spec,{level=18,seconds=150,foes=1,list=rotations[''+c+spec],talents,trace}={}){
 const realm=new Realm();realm.mobs=[]
 const p=hero(realm,'Trial',c,spec,level,{x:0,z:6},talents)
 const near=c===0||c===4||c===2&&spec===0
 const dummies=Array.from({length:foes},(_,i)=>{
  const a=spawn({type:'wolf',x:i*1.6-.8*(foes-1),z:near?8.2:22},i)
  // A dummy keeps its place and never swings.
  Object.assign(a,{maxHp:1e7,hp:1e7,level,damage:0,range:0,angle:0,home:{x:a.x,z:a.z}})
  realm.mobs.push(a);return a
 })
 let total=0,first=0
 const by={},share={}
 let last=''
 const spy={v:{},run:({key})=>{last=key;return 1}}
 const send=realm.fx.bind(realm)
 realm.fx=(type,source,target,extra={})=>{
  if(type==='hit')share[last]=(share[last]||0)+extra.n
  if(type==='hit'&&(source===p||source.owner===p.id)){total+=extra.n;if(target===dummies[0])first+=extra.n}
  return send(type,source,target,extra)
 }
 prepare(realm,p,c,spec,dummies[0])
 for(let t=0;t<seconds;t+=.05){
  const late=t>seconds*.7
  for(const [i,a] of dummies.entries()){
   Object.assign(a,{hp:late?3e6:9e6,x:i*1.6-.8*(foes-1),z:near?8.2:22,angle:0,cd:9,stun:0,root:0,victim:null})
   if(!a.threat.size)a.threat.set(p.id,1)
   if(near)a.angle=Math.PI*(spec===0&&c===4?0:1)
  }
  p.x=0;p.z=6;p.combat=6;p.hp=p.maxHp;p.stride=0
  if(!p.hooks.edge?.includes(spy))(p.hooks.edge??=[]).push(spy)
  const key=press(realm,p,list,{p,a:dummies[0],foes,friend:p})
  if(key)by[key]=(by[key]||0)+1
  realm.tick(.05)
 }
 if(trace)console.log(Object.entries(by).map(([k,n])=>k+' '+n).join(', '),'pool',Math.round(p.energy)+'/'+p.maxMana+'\n  '+Object.entries(share).sort((a,b)=>b[1]-a[1]).map(([k,n])=>k+' '+Math.round(100*n/total)+'%').join(', '))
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
 prepare(realm,p,c,spec,a)
 for(let i=0;i<seconds*20;i++){
  Object.assign(a,{maxHp:1e7,hp:9e6,x:0,z:20,cd:9,damage:0,victim:null})
  for(const [n,q] of party.entries()){
   q.combat=6;q.x=n*1.5-3;q.z=n?9:6
   // The tank takes four shares, everyone else one.
   if(i%20===n*3&&q.hp){
    let hurt=Math.round(q.maxHp*harm*(n===1?2.2:.8))
    for(const w of q.wards){const guard=Math.min(w.n,hurt);w.n-=guard;hurt-=guard;if(w.by===p)absorbed+=guard}
    q.wards=q.wards.filter(w=>w.n>0);lost+=hurt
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
// How long somebody stands against one strong foe with nobody to help. The foe
// strikes like a warden of the same level. Potions stay in the bag.
export function siegeTrial(c,spec,{level=7,grade='finds',skill='usual',force=1,runs=6,seconds=240}={}){
 let stood=0,dealt=0
 for(let i=0;i<runs;i++){
  const realm=new Realm();realm.mobs=[]
  const p=hero(realm,'Trial',c,spec,level,{x:0,z:6},undefined,grade)
  const a=spawn({type:'wolf',x:0,z:7.6},0);realm.mobs.push(a)
  prepare(realm,p,c,spec,a)
  Object.assign(a,{maxHp:1e7,hp:9e6,level,damage:18*level*force,run:0})
  let t=0
  for(;t<seconds&&p.hp;t+=.05){
   Object.assign(a,{hp:9e6,x:0,z:7.6,stun:0,root:0,next:9,cast:null,level,raged:true})
   if(a.cd>1.65)a.cd=1.65
   p.x=0;p.z=6;a.threat.set(p.id,1);a.anchor={x:0,z:7.6}
   const scene={p,a,foes:1,friend:p,low:p.hp/p.maxHp}
   if(c===2&&spec===0&&!p.buffs.bear)press(realm,p,[['bearform']],scene)
   press(realm,p,saving[''+c+spec],scene,hands[skill])
   if(mending[''+c+spec])press(realm,p,mending[''+c+spec],scene,hands[skill])
   press(realm,p,rotations[''+c+spec],scene,hands[skill])
   realm.tick(.05)
  }
  stood+=t/runs;dealt+=(9e6-a.hp)/runs
 }
 return stood
}
if(process.argv[1]?.endsWith('balance.mjs')&&process.argv[2]==='siege'){
 for(const level of (process.argv[3]||'5,7,10,18').split(',').map(Number))console.log('level',level,pathsByClass.flat().filter(({c,spec})=>!process.argv[4]||process.argv[4].split(',').includes(''+c+spec)).map(({c,spec,name})=>name+' '+siegeTrial(c,spec,{level,force:Number(process.argv[5]||1)}).toFixed(0)+'s').join('  '))
}else if(process.argv[1]?.endsWith('balance.mjs')){
 const level=Number(process.argv[2])||18
 for(let c=0;c<CLASSES.length;c++)for(const path of pathsByClass[c]){
  const {spec}=path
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
