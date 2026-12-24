// Deterministic reference scenes. They are produced entirely off-line from a
// disposable Realm and are never registered as commands on the public server.
import {newcomers} from '../shared/world/newcomers.mjs'
import {temper} from '../shared/world/tempers.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fixture,master,field} from '../tests/fixture.mjs'
import {pathsByClass,starter} from '../shared/spellbook.mjs'
import {dist,rooms,indoors,nodes,solid,lineOfSight,npcs,couriers,walkers,spawns,beasts,bosses,scenery,landmarks,outbuildings,paddock} from '../shared/world.mjs'
import {items,recipes} from '../shared/content.mjs'
import {guilds,barding} from '../shared/catalog/guilds.mjs'
import {local,place,towns,anchors} from '../shared/world/atlas.mjs'
import {breeds,flock} from '../shared/world/livestock.mjs'
import {haunts,lairFacing} from '../shared/world/lairs.mjs'
import {bridgePoint,stoneSpan,sunSpan,snow as snowBridge} from '../shared/world/waterways.mjs'
import {chart} from '../shared/world/geography.mjs'
import {localPoint} from '../shared/world/plan.mjs'
import {grant} from '../server/simulation/buffs.mjs'
import {summon} from '../server/simulation/helpers.mjs'
import {place as danger} from '../server/simulation/hazards.mjs'
import {door as lychdoor} from '../shared/world/lychgate.mjs'
import {below as vaulted} from '../shared/world/tollgrave.mjs'

const targets=process.argv.slice(2).filter(s=>!s.startsWith('--'))
const scenes=[]
const add=(name,settings={})=>{
 if(targets.length&&!targets.includes(name))return
 const {c=0,style=0,point=[0,13],gear={},world=true,hero=['Calder','Liora','Ysra','Varen','Kit'][c]}=settings
 const novice=settings.novice??(settings.heroState?.level===1)
 const f=fixture({population:world,mastered:!novice}),p=f.add(hero,c,style)
 Object.assign(p,{level:8,coins:843,xp:318,horse:true,...settings.heroState})
 if(!novice){
  const {talents,bar}=settings.heroState||{}
  master(p,p.level,p.spec,talents)
  // The pouch gets the keys that no ability wants.
  if(!bar)for(const id of ['potion','focus','bread']){const i=p.bar.findIndex((k,i)=>!k&&i<36);if(i>=0)p.bar[i]='i:'+id}
 }
 if(!settings.heroState?.inventory)Object.assign(p.inventory,{tide:1,mail:1,visor:1,grips:1,boots:1,feast:2,hood:1,sap:1,ore:9,fish:2,shard:8,bud:1,pack:1})
 Object.assign(p.gear,gear)
 f.place(p,{x:point[0],z:point[1]})
 p.refresh();p.hp=p.maxHp
 f.realm.time=settings.time??93
 if(settings.npc){
  const n=npcs.find(n=>n.id===settings.npc)||f.realm.post.get(settings.npc)||f.realm.rounds.get(settings.npc)
  const door=n.room?rooms[n.room-1]:null
  f.place(p,door?localPoint(door,0,.92):{x:n.x+Math.sin(n.angle??0)*1.7,z:n.z+Math.cos(n.angle??0)*1.7})
 }
 const events=f.messages(p)
 let target=null
 let cast=()=>{}
 if(settings.setup)({target=null,cast=()=>{}}=settings.setup(f,p)||{})
 f.realm.broadcast()
 const first=events.find(m=>m.t==='state')
 events.length=0
 cast()
 f.realm.broadcast()
 const last=events.find(m=>m.t==='state')
 // A picture keeps its hour. `hour` is a time in Greenwich; `time` counts a
 // day in twelve hundred steps from noon.
 settings.noon=settings.hour===undefined?(settings.time??93)*72:(settings.hour+12)%24*3600
 scenes.push({name,settings,first,last,effects:events.filter(m=>m.t==='fx'),target:target?.id||settings.npc||null})
}
const kit={head:'visor',hands:'fists',feet:'wing',shirt:'tide',pants:'chausses',chest:'mail',bag:'pack',weapon:'star0'}
const {briefing}=await import('../server/simulation/moderation.mjs')
for(const [name,line] of Object.entries({commands:'/',goods:'/give Marin dawn',place:'/tp sa',sentence:'/ban Marin '}))add('staff-'+name,{line,staff:briefing,c:4})
add('staff-word',{c:4,messages:[{t:'notice',kind:'announce',text:'The realm restarts in ten minutes for Everchime 0.14.0. Finish your fights and find an inn before the bell rings twice.'}]})
add('staff-bag',{c:4,staff:briefing,messages:[{t:'dossier',name:'Marin',account:'Marin_88',online:true,level:8,c:3,spec:0,coins:1432,capacity:20,
 inventory:{potion:6,bread:4,amber:7,silk:3,horn:2,fang:9,claw:5,bow:1,star3:1,letter:1},gear:{weapon:'bow',shirt:'homespun',pants:'trousers',feet:'shoes',ring:'quillband',charm:'pendant'},bank:{lance:1,frost:4,cake:2,scale:12}}]})
add('postorder',{panel:'Talk',npc:'wax',c:3,world:false,heroState:{inventory:{fang:6,claw:3,potion:4}},setup:({send,tick},p)=>{send(p,'talk',{npc:'wax'});tick(.8)}})
add('offer',{panel:'Shop',npc:'wax',c:3,world:false,sell:true,item:'fang',heroState:{inventory:{fang:6,claw:3,potion:4}}})
for(const [i,name] of ['wax','lash','oak','snowcap','leaf','slagmail','saltmail','rosette','bogletter','sundrop','sockbag','playbill','seapost'].entries()){
 add('contract'+i,{npc:name,panel:'Talk',world:false,c:2,heroState:{inventory:{claw:3,fang:4,hide:1,amber:7,silk:2,horn:1,fish:2,plume:2,glowcap:3,sunpetal:4,brush:2,carapace:2,craw:3}}})
 add('courier'+i,{world:false,c:2,yaw:i%3===0?-.92:i%3===1?.37:1.75,pitch:.106,distance:5.7,setup:({realm,place},p)=>{
  const t=realm.post.get(name)
  p.angle=Math.PI
  const side=i%3===0?1:0
  place(p,{x:t.x+(side?2.36:-1.6),z:t.z+(side?.17:1.11)})
  t.angle=i%3===1?Math.PI:-.143
  return {target:t}
 }})
}
add('postwalk',{world:false,c:2,yaw:1.24,pitch:.16,distance:5.61,setup:({realm,place,tick},p)=>{
 const t=realm.post.get('wax')
 tick(18)
 place(p,{x:t.x+.95,z:t.z+1.57})
 return {target:t,cast:()=>tick(.19)}
},age:.172})
add('directions',{panel:'Talk',world:false,npc:'proof',c:3,novice:true,setup:({send,tick},p)=>{
 send(p,'talk',{npc:'proof'});tick(.2)
}})
add('trainer',{panel:'Talk',npc:'auden',novice:true,heroState:{level:2,coins:31}})
for(const path of pathsByClass.flat()){
 const {c,spec}=path
 const study={c,spec,style:c%2,world:false,heroState:{spec,level:15,talents:starter(path,12)}}
 add('path'+c+spec,{...study,panel:'Book',page:1})
 add('guide'+c+spec,{...study,panel:'Book'})
 add('school'+c+spec,{...study,panel:'Book',page:2})
 add('choice'+c+spec,{...study,creation:c})
 add('tree'+c+spec,{...study,panel:'Book',page:1,heroState:{spec,level:18}})
 add('fork'+c+spec,{...study,panel:'Book',page:1,fork:path.tree.find(n=>n.kind==='choice'&&n.side===1).id,cursor:[60,60]})
}
// The trainer sells what is new, and starts somebody over whose class is gone.
for(let c=0;c<5;c++){
 const npc=npcs.find(n=>n.trainer===c).id,taught={c,panel:'Talk',npc,world:false,novice:true}
 add('lessons'+c,{...taught,heroState:{level:9,coins:160}})
 add('crossing'+c,{...taught,c:(c+2)%5,heroState:{level:14,crossroads:true}})
}
// Whatever an ability wants before it can be used.
const ready=(realm,p,spell,foe)=>{
 p.charge=p.maxCharge;p.energy=p.maxMana;p.crit=-9
 if(spell?.form==='bear')grant(realm,p,'bear')
 if(spell?.needs==='fade')grant(realm,p,'fade')
 const on=pathsByClass[p.c][p.spec].resource?.on
 if(on&&foe)foe.hexes.push({p,key:on,left:18,next:9,mult:on==='burn'?.5:0,n:5})
 if(spell?.key==='queenssting')foe.marks.set('feverish',{n:1,left:9,taken:6})
 p.refresh()
}
// Every path in the middle of a fight, with its bars, its gauge and its marks.
const busy={dawnguard:'aegis zeal',highnoon:'zenith',riftbreaker:'opensky pocketrift',cinderheart:'hearthskin ablaze',barkhide:'bear thickfur elderbark',briarcaller:'',wildheart:'ripe',hornet:'tempo hornetseason',deadeye:'hawkeye followthrough',redhand:'redmist',apothecary:'tonic shakewell'}
for(const path of pathsByClass.flat()){
 const {c,spec}=path,id=path.name.toLowerCase().replace(/\W/g,'')
 add('fight-'+id,{c,style:c%2,world:false,point:[0,-28],age:.4,distance:6.4,pitch:.26,yaw:.2,gear:{weapon:'star'+c,chest:'mail'},heroState:{level:18,spec},setup:({realm,mob,add,join,place,tick,send},p)=>{
  const foe=Object.assign(mob('guard',1.1,-33),{hp:64000,maxHp:1e5,cd:1e3,next:1e3,angle:0}),ally=add('Marin',c===2?0:2,1,2*(c!==2))
  place(ally,{x:-2,z:-31.5});ally.level=18;ally.refresh();ally.angle=2.8;join(p,ally);ally.hp=ally.maxHp*.6
  ready(realm,p,null,foe)
  for(const name of (busy[id]||'').split(' ').filter(Boolean))grant(realm,p,name,name==='bear'?undefined:9)
  p.charge=Math.ceil(p.maxCharge*.6);p.energy=p.maxMana*.7
  if(id==='briarcaller')for(const [kind,n] of [['wolf',1],['sprout',3],['oak',1]])for(let i=0;i<n;i++)summon(realm,p,kind,{at:{x:p.x-1+i,z:p.z-2.6},time:kind==='wolf'?0:19,hp:90,bite:.1,quarry:foe})
  p.hp=p.maxHp*.74
  const main=path.spells.find(s=>'s:'+s.id===p.bar[id==='barkhide'?36:0])
  return {target:foe,cast:()=>{send(p,'cast',{slot:main.id,target:foe.id,x:foe.x,z:foe.z})}}
 }})
}
// The other bodies: two shapes, everybody who answers a call, and the hidden.
for(const [view,yaw] of [['front',.45],['side',1.57],['back',2.9]]){
 const wild={c:2,world:false,point:[0,-28],hidden:true,pitch:.14,yaw,distance:5.4,age:.3,heroState:{level:18,spec:0,angle:0}}
 for(const shape of ['bear','stag'])for(const [move,run] of [['',0],['-run',1]])add('shape-'+shape+move+'-'+view,{...wild,...(run?{run,phase:1.1}:{}),setup:({realm},p)=>{grant(realm,p,shape);p.refresh()}})
 for(const kind of ['wolf','hunter','kin','sprout','oak','elder'])add('helper-'+kind+'-'+view,{...wild,distance:kind==='elder'?9:5.4,heroState:{...wild.heroState,spec:1},setup:({realm},p)=>{
  const h=summon(realm,p,kind,{hp:90,bite:.1});Object.assign(h,view==='side'?{x:p.x,z:p.z-(kind==='elder'?3:2),angle:0}:{x:p.x+(kind==='elder'?2.6:1.7),z:p.z-.3,angle:0})
 }})
}
add('helpers',{c:2,world:false,point:[0,-28],pitch:.2,yaw:.3,distance:8,age:.3,heroState:{level:18,spec:1},setup:({realm,mob},p)=>{
 const foe=Object.assign(mob('guard',.6,-35),{hp:64000,maxHp:1e5,cd:1e3,next:1e3,angle:0})
 for(const [kind,x,z] of [['wolf',-1.6,-31],['sprout',1.8,-29.6],['sprout',2.8,-30.4],['sprout',-2.7,-29.4],['oak',2.2,-32.6],['elder',-3.6,-33.6]])Object.assign(summon(realm,p,kind,{time:kind==='wolf'?0:19,hp:90,bite:.1,quarry:foe}),{x,z,angle:Math.PI})
 return {target:foe}
}})
add('copies',{c:1,world:false,point:[0,-28],pitch:.2,yaw:.3,distance:6,age:.3,heroState:{level:18,spec:0},setup:({realm},p)=>{for(const x of [-2,2])Object.assign(summon(realm,p,'copy',{time:12,hp:90,bite:.1}),{x,z:-29.4,angle:0})}})
add('faded',{c:4,world:false,point:[0,-28],pitch:.2,yaw:.6,distance:5,age:.3,heroState:{level:18,spec:0},setup:({realm},p)=>{grant(realm,p,'fade')}})
// Every ability of the game, seen by the hero who casts it. The realm resolves
// it for real and the client draws the packets it receives.
const arts=new Map()
for(const path of pathsByClass.flat())for(const spell of path.spells)if(!arts.has(spell.key))arts.set(spell.key,{path,spell})
for(const [key,{path,spell}] of arts){
 if(spell.passive)continue
 const {c,spec}=path,near=spell.range&&spell.range<6,friendly=spell.aim==='ally'||spell.aim==='fallen'
 const slow=spell.cast||spell.channel
 // The frames of the move itself, seen from the side.
 const frames=Array.from({length:8},(_,i)=>['-move'+i,.06+i*.088,true])
 for(const [suffix,age,done] of [['',.5,true],['-early',.27,true],['-late',.8,true],...frames,...(slow?[['-begin',.3,false]]:[])]){
  const side=suffix.startsWith('-move')
  add('art-'+key+suffix,{c,style:c%2,world:false,point:[0,-28],age,gear:{weapon:'star'+c},distance:side?4.6:near?5.3:6.6,pitch:side?.16:.3,yaw:side?1.12:.27,
   heroState:{level:18,spec},setup:({realm,add,mob,join,place,send,tick},p)=>{
    const talents=[...p.talents];if(spell.talent!==undefined)talents[spell.talent]=1
    p.talents=talents
    const sturdy=(kind,x,z)=>Object.assign(mob(kind,x,z),{hp:1e5,maxHp:1e5,cd:1e3,next:1e3,angle:0})
    const foe=near?sturdy('guard',.75,-30.1):sturdy('guard',1.3,-34.4)
    if(!near){sturdy('wolf',3.7,-33.4);sturdy('boar',-1.4,-35.3)}
    if(spell.below)foe.hp=foe.maxHp*spell.below/140
    ready(realm,p,spell,foe)
    const ally=add('Marin',2,1);place(ally,{x:-1.7,z:-32.4});ally.level=18;ally.refresh();ally.angle=.3;join(p,ally)
    if(friendly)ally.hp=spell.aim==='fallen'?0:ally.maxHp*.25
    if(key==='bottomsup')grant(realm,ally,'tonic',9,{stacks:2})
    if(key==='redharvest')for(const x of [-1.5,1.4])Object.assign(summon(realm,p,'sprout',{time:19,hp:90,bite:.1,quarry:foe}),{x,z:-30.2,angle:Math.PI})
    const target=friendly?ally:foe
    const at=friendly?ally:near?foe:{x:.6,z:-33.6}
    const cast=()=>{
     send(p,'cast',{slot:spell.id,target:spell.aim==='self'?undefined:target.id,x:at.x,z:at.z})
     if(!p.casting&&!p.gcd&&!spell.reflex)throw Error('The realm refused '+key)
    }
    if(!slow||!done)return {target,cast}
    // Show the release of a slow spell rather than its first moment.
    cast();tick(spell.channel?spell.channel*.5:spell.cast-.05)
    return {target,cast:()=>tick(.1)}
   }})
 }
}
// A party of three in its own copy of Tollgrave, or one hero with `alone`. `at` is measured from the
// middle of the vault, like the plan itself.
const delve=(name,at,settings={})=>add(name,{c:0,world:false,gear:{weapon:'star0',chest:'mail'},pitch:.2,distance:7,age:.5,...settings,heroState:{level:7,spec:1,...settings.heroState},setup:(f,p)=>{
 const {add,place,join,tick,realm}=f
 const crew=(settings.alone?[]:[['Marin',2,0],['Kit',4,0]]).map(([name,c,spec])=>{
  const q=add(name,c,c%2);master(q,7,spec);q.gear.weapon='star'+c;q.refresh();q.hp=q.maxHp
  return q
 })
 for(const [i,q] of [p,...crew].entries())place(q,{x:lychdoor.x+2*i,z:lychdoor.z+9})
 for(const q of crew){p.inviteCd=0;join(p,q)}
 tick(6)
 for(const q of [p,...crew]){place(q,lychdoor);tick(.1)}
 if(!p.delve)throw Error('The party stands outside')
 const stand=(q,[u,v],angle=Math.PI)=>{place(q,vaulted(u,v));q.angle=angle}
 stand(p,at,settings.angle);crew.forEach((q,i)=>stand(q,[at[0]+(i?1.7:-1.8),at[1]+(settings.behind??1.3)],settings.angle))
 return settings.act?.({...f,delve:p.delve,crew,stand},p)
}})
const deserted=({delve})=>{for(const a of delve.mobs)Object.assign(a,{hp:0,gone:true})}
delve('vault-porch',[0,99],{yaw:0})
delve('vault-nave',[0,80],{yaw:.05})
delve('vault-names',[0,75.5],{yaw:.35,pitch:.26})
delve('vault-chandlery',[0,24],{yaw:.1,distance:9})
delve('vault-foundry',[-31,3],{yaw:1.35,distance:9,angle:-Math.PI/2})
delve('vault-garth',[-52,-30],{yaw:0,distance:9})
delve('vault-gallery',[-21,-48],{yaw:-1.4,distance:8,angle:Math.PI/2})
delve('vault-silence',[12,-71],{yaw:0,distance:10})
// The halls by themselves: no party, no residents, nothing on the screen.
const quiet=(name,at,yaw,rest={})=>delve('hall-'+name,at,{hidden:true,yaw,pitch:.1,distance:6,angle:yaw+Math.PI,...rest,act:({delve,crew,stand})=>{deserted({delve});crew.forEach((q,i)=>stand(q,[(i-.5)*2,at[1]>85?60:99]))}})
quiet('porch',[-1.5,97],1.25);quiet('porch-back',[1,94],Math.PI-.3)
quiet('nave',[1.5,79],.12,{pitch:.02});quiet('nave-wall',[-2.5,59.5],1.35);quiet('nave-moon',[-1.5,71.5],-.25,{pitch:-.12,distance:7});quiet('nave-graves',[-6.7,53.3],1.45,{distance:4.6})
quiet('chandlery',[2,19],.25,{pitch:.0,distance:8});quiet('chandlery-wall',[-9,4],1.2,{distance:7});quiet('chandlery-up',[3,16],-.2,{pitch:-.25,distance:7})
quiet('foundry',[-35,5],1.1,{pitch:.06,distance:8});quiet('foundry-fire',[-45,-4],.0,{distance:8});quiet('foundry-pour',[-39,-4],-.9,{distance:7})
quiet('garth',[-50,-34],.2,{pitch:.02,distance:9});quiet('garth-up',[-52,-32],0,{pitch:-.3,distance:8});quiet('garth-wall',[-62,-44],1.4,{distance:7})
quiet('gallery',[-20,-47],-1.5,{pitch:.0,distance:7});quiet('gallery-wall',[-8,-49],.25,{distance:7})
quiet('silence',[12,-72],0,{pitch:.0,distance:10});quiet('silence-up',[14,-78],.1,{pitch:-.28,distance:9});quiet('silence-wall',[24,-90],-1.7,{distance:7})
// One danger at a time, a set number of seconds after its warning began.
const duel=(name,type,at,run,after,settings={})=>delve(name,at,{pitch:.42,distance:12,age:.1,behind:1.6,...settings,act:({delve,crew,stand,tick},p)=>{
 const a=delve.mobs.find(m=>m.type===type)
 for(const b of delve.mobs)if(b!==a)Object.assign(b,{hp:0,gone:true})
 for(const q of [p,...crew])Object.assign(q,{immune:true,maxHp:900,hp:900})
 if(settings.apart)crew.forEach((q,i)=>stand(q,[at[0]+settings.apart[i][0],at[1]+settings.apart[i][1]]))
 delve.engaged=a;a.duel={t:0,drip:1e3,boil:1e3,clock:-1e3,dusk:0};delve.since=delve.time-9;a.threat.set(p.id,9);a.victim=p.id;a.cd=1e3
 run({delve,a,p,crew,place:(kind,rest)=>danger(delve,a,kind,rest)})
 return {target:a,cast:()=>tick(after)}
}})
const [wax,dig,ring]=[[0,16],[-52,-40],[12,-79]]
duel('peril-pool','tallow',wax,({p,place})=>{place('blast',{x:p.x+1.2,z:p.z-2.6,radius:2.5,time:1.8,title:'Hot drip'});place('pool',{x:p.x-3.6,z:p.z-3,radius:2.5,time:28})},1.4)
duel('peril-share','sexton',dig,({crew,place})=>place('share',{target:crew[0].id,radius:3.7,time:5.5,title:'Shared grave'}),2,{apart:[[-3.5,-3],[1.8,1]]})
duel('peril-alone','sexton',dig,({p,place})=>place('blast',{x:p.x,z:p.z,radius:3.7,time:2.4,title:'Open grave'}),1,{alone:true,messages:[{t:'notice',kind:'warden',text:'A grave, and nobody to share it with. Step out of it!'}]})
duel('peril-spread','sexton',dig,({p,crew,place})=>{for(const q of [p,...crew])place('spread',{target:q.id,radius:4.2,time:4.6,title:'Your own plot'})},2,{apart:[[-5.4,-2],[5,-1]]})
duel('peril-mound','sexton',dig,({a,place})=>{for(let i=0;i<3;i++)place('mound',{x:-52+843+9.4*Math.sin(i*2.1),z:-44+599+9.4*Math.cos(i*2.1),radius:2.1,time:7,title:'Hold it down'})},3)
duel('peril-toll','unrung',ring,({a,place})=>place('ring',{radius:.6,speed:7.2,time:3.9,title:'Toll'}),1.2)
duel('peril-bells','unrung',ring,({p,crew,place})=>{for(const [x,z] of [[-3.4,-3],[3,-2.4],[0,-7]])place('blast',{x:p.x+x,z:p.z+z,radius:2.8,time:1.8,title:'Falling bell'})},1.62)
duel('peril-discord','unrung',ring,({p,crew,place})=>place('tether',{target:p.id,other:crew[0].id,reach:15,time:7,title:'Discord'}),1,{apart:[[-5.5,-5],[4,1]]})
duel('peril-peal','unrung',ring,({a,place})=>{a.immune=true;place('arms',{x:12+843,z:-88+599,arms:3,spin:-.44,turn:.55,radius:.95,reach:[0,21.6],time:12,title:'The Long Peal'})},.8,{distance:15,pitch:.5})
duel('peril-swing','unrung',ring,({a,p,delve})=>{const l=Math.hypot(p.x-a.x,p.z-a.z);a.cast={x:a.x,z:a.z,left:2.3,duration:2.3,radius:12.5,force:1,fan:[(p.x-a.x)/l,(p.z-a.z)/l],title:'Clapper swing',steady:true};delve.say('A bell as tall as a house takes a step. It has waited a long time to be heard.')},1.2,{messages:[{t:'notice',kind:'warden',text:'A bell as tall as a house takes a step. It has waited a long time to be heard.'}]})
duel('peril-roll','unrung',ring,({a,place})=>{a.immune=true;for(let i=-3;i<=3;i++){const off=i*6.6,l=Math.sqrt(Math.max(0,20.4**2-off*off));if(l>6)place('roll',{x:855-l,z:511+off,dx:1,dz:0,speed:8.6,radius:1.5,time:2*l/8.6,title:'Rolling bells'})}},1.5,{distance:14,pitch:.5})
// Each warden alone in its own hall, from every side and in every act.
const portraits={tallow:[0,4,1.1],sexton:[-52,-49,.9],unrung:[12,-92,1.6]}
const angles={front:0,quarter:.7,side:1.57,back:3.14,left:-.8}
for(const [type,[u,v,raise]] of Object.entries(portraits)){
 const pose=(view,study,rest)=>duel(`boss-${type}-${view}`,type,[u,v],()=>{},.1,{hidden:true,yaw:0,pitch:.04,distance:6.2+raise*1.5,...rest,study:{raise,...study}})
 for(const [view,angle] of Object.entries(angles))pose(view,{angle})
 pose('face',{angle:.35,raise:raise*2+.35},{pitch:-.04,distance:3.4+raise*.5})
 // Eight moments of every deed. The number is hundredths of the way to the blow.
 const deeds={rest:1,blow:.34,back:.34,rouse:.95,sweep:2.2,toll:1.7,answer:1.7,beckon:1.9,crush:3,fling:.95,rite:1.1,thump:1.1,point:1,peal:1.6}
 for(const [deed,lands] of Object.entries(deeds))for(const u of [0,20,40,60,80,100,110,125,150,180])pose(`${deed}-${u}`,{angle:.55,deed,lands,since:u<=100?lands*u/100:lands+(u-100)/100*1.2})
 for(const u of [0,20,40,60,80,100])pose(`fall-${u}`,{angle:.55,deed:'rest',lands:1,since:.1,fall:u/100})
 for(let i=0;i<8;i++)pose('walk-'+i,{angle:1.2,deed:'rest',run:1,phase:i*Math.PI/4})
}
// One real day over Bellhaven, by the clock in Greenwich.
for(const hour of ['0000','0400','0524','0800','1200','1600','1836','2000'])
 add('day-'+hour,{c:2,point:[0,30],yaw:0,hour:hour.slice(0,2)/1+hour.slice(2)/60,pitch:.04,distance:8.4,hidden:true})
add('lychgate',{c:0,point:[lychdoor.x+1.5,lychdoor.z+9],yaw:.25,pitch:.13,distance:7.4,hidden:true})
add('lychgate-way',{c:0,point:[lychdoor.x-1,lychdoor.z+19],yaw:.04,pitch:-.02,distance:8,hidden:true})
add('lychgate-far',{c:0,point:[lychdoor.x+9,lychdoor.z+24],yaw:.4,pitch:.2,distance:9,hidden:true})
add('lychgate-night',{c:0,time:520,point:[lychdoor.x+1.5,lychdoor.z+9],yaw:.25,pitch:.13,distance:7.4,hidden:true})
add('lychgate-sabeth',{c:0,npc:'sabeth',yaw:-.42,pitch:.1,distance:3.4,heroState:{done:['lychdoor'],level:6},hidden:true})
add('lychgate-corbin',{c:0,npc:'corbin',yaw:-.75,pitch:.1,distance:3.4,heroState:{done:['lychdoor'],level:6},hidden:true})
add('lychgate-giant',{c:0,point:[lychdoor.x-6,lychdoor.z+7.6],yaw:.12,pitch:-.12,distance:4.6,hidden:true})
add('lychgate-quests',{c:0,npc:'sabeth',panel:'Talk',yaw:2.7,pitch:.12,distance:6,heroState:{done:['lychdoor'],level:6},hidden:true})
add('lychgate-company',{c:0,npc:'sabeth',panel:'Talk',info:'company',yaw:2.7,pitch:.12,distance:6,heroState:{done:['lychdoor'],level:7},hidden:true})
add('lychgate-journal',{c:0,panel:'Journal',info:'seventh',point:[lychdoor.x+1.5,lychdoor.z+9],yaw:.25,pitch:.13,distance:7.4,heroState:{done:['lychdoor'],level:7,active:{snuffed:[2,1],goodboys:[1],nosong:[1,0,0],seventh:[1,0,0]}},hidden:true})
delve('vault-tomb',[6.4,72.6],{yaw:.9,pitch:.2,distance:5,hidden:true})
delve('vault-mould',[-36.6,-7.4],{yaw:1.1,pitch:.2,distance:5,hidden:true})
delve('vault-seventh',[.6,-75.6],{yaw:-1.0,pitch:.12,distance:5,hidden:true})
delve('vault-map',[0,24],{panel:'Map'})
delve('vault-alone',[0,99],{yaw:0,alone:true,messages:[{t:'notice',kind:'quest',sound:'accepted',text:'Tollgrave  •  1 hero below  •  Three to five suggested'}]})
delve('vault-empty',[0,61],{yaw:.3,act:deserted})
add('partyroles',{c:3,world:false,point:[0,-28],distance:6.1,pitch:.16,age:.645,gear:{weapon:'star3'},heroState:{spec:1},setup:({add,place,join,send,realm},p)=>{
 const friends=[['Marin',0,0,-1.85,-32],['Liora',1,0,1.9,-31],['Kit',4,1,.2,-33]]
 const crew=friends.map(([name,c,spec,x,z])=>{
  const q=add(name,c,c%2);q.spec=spec;q.level=12;q.gear.weapon='star'+q.c;place(q,{x,z});q.refresh()
  q.hp=q.maxHp*.55;q.angle=Math.PI*.94;p.inviteCd=0;join(p,q)
  return q
 })
 return {target:crew[0],cast:()=>send(p,'cast',{slot:1,target:crew[0].id})}
}})
add('firstbook',{panel:'Book',novice:true,heroState:{level:1,coins:24}})
add('postal',{c:3,panel:'Talk',npc:'flint'})
add('quill',{panel:'Talk',npc:'nibs',heroState:{done:['vote']}})
function interior(plot,angle=0,v=1.4){
 const r=rooms.find(n=>n.plot===plot)
 const {x,z}=localPoint(r,0,v)
 return [x,z,r.q*Math.PI/2+angle]
}
for(const {plot} of rooms.filter(n=>n.plot)){
 const [x,z,yaw]=interior(plot,.05,1.22)
 add('room-'+plot,{world:false,c:2,point:[x,z],yaw,pitch:.193,distance:5.76})
}
// Bellhaven street walk. These are native realm views using real player
// positions, room cutaways and camera collision at ordinary play distances.
for(const [name,x,z,yaw,pitch,distance] of [
 ['arrive',0,13,0,.244,7.08],['meetorrin',-1.92,9.3,.77,.15,4.21],
 ['eastbank',-31.21,-4.852,1.039,.213,6.011],['wherry',-38.125,-11.75,-1.852,.121,5.83],
 ['thimble',26.95,57.287,-1.484,.162,5.328],['oats',32.785,56.871,1.134,.064,3.54],
 ['chiming',.3,15.2,-.01,-.16,7.98],['marketday',5.3,4,-1.47,.172,7.32],
 ['clocksquare',1,4.5,-.05,-.135,7.65],['firstcup',-3,3,.999,-.056,6.53],
 ['innlane',-6,1.34,.77,.048,7.25],['taproom',-13.89,-7.3,1.09,.29,5.81],
 ['crownlane',.72,-25.5,.21,.03,8.6],['watchroad',-2,-44,1.47,.126,7.65],
 ['windward',-.25,-53,-1.46,.11,7.36],['alarum',1.73,-37.4,-3.07,-.066,7.93],
 ['eastfire',36,-9.41,-1.235,.096,7.45],['glass',29,12,1.12,.105,6.76],
 ['tailors',11.9,17.1,-3.12,.18,7.26],['brook',-25.6,2.4,-1.19,.023,7.91],
 ['crook',-9.17,10.45,1.982,.075,6.4],['quayside',-21.5,-12.37,.38,.04,5.4],
 ['orchardway',-23.73,44.01,-2.16,.071,7.89],['milltrack',1.31,37.5,-2.52,.045,7.21],
 ['saddlers',28.63,39.14,-2.5,.052,6.76],['copper',45.4,9.91,-2.81,.035,6.62],
 ['highlane',27.44,-39,-.63,.02,8.25],['briarhouse',-4.1,50,1.72,.079,7.28],
 ['lenshall',12.46,-6.14,-.47,.061,6.53],['hillside',-26.37,19.5,-.22,.056,8.75],
 ['townhill',-2.85,-31.25,-3.1,-.06,9.21],['clocktower',.12,23.54,-.01,-.159,7.85],
 ['zenith',0,0,.18,1.372,83]
])add(name,{c:2,point:[x,z],yaw,pitch,distance,world:false})
for(const [i,pitch] of [.026,.089,.129,.15].entries())add('visit'+i,{novice:true,pitch,distance:8.25,heroState:{level:1,coins:24,xp:0,horse:false}})
for(const [i,name] of ['townmap','schools','artisans'].entries())add(name,{c:2,point:[0,13],panel:'Map',town:true,directory:i,pin:i===1?[npcs.find(n=>n.id==='rowan').x,npcs.find(n=>n.id==='rowan').z]:null})
add('here',{panel:'Talk',c:2,npc:'mira',info:'here',novice:true,heroState:{level:1,coins:24}})
add('rounds',{c:4,novice:true,heroState:{level:1,coins:24,active:{here:[1,0]}}})
add('dayone',{novice:true,heroState:{level:1,coins:24,xp:0,horse:false}})
add('harbor',{novice:true,heroState:{level:1,coins:24,xp:0,horse:false,active:{toll:[0]}},point:[0,12]})
add('leap',{c:3,style:1,point:[0,-28],gear:{weapon:'starter3'},distance:6.7,pitch:.31,yaw:1.75,
 setup:({send,tick,mob},p)=>{
  const wave=mob('wolf',1.8,p.z-1)
  wave.threat.set(p.id,1)
  wave.cast={x:p.x,z:p.z,left:.5,duration:1.65,radius:3.2,jumpable:true,title:'Raking rush',debuff:'bleed'}
  send(p,'move',{seq:1,x:0,z:0,angle:Math.PI,jump:true})
  tick(.35)
  return {target:wave}
 }
})
add('barrel',{c:0,point:[-18.18,2],distance:5.7,pitch:.19,yaw:2.79,setup:({send,tick},p)=>{
 send(p,'move',{seq:1,x:0,z:0,angle:1.57,jump:true});tick(.35)
 send(p,'move',{seq:2,x:1,z:0,angle:1.57});tick(.2)
 send(p,'move',{seq:3,x:0,z:0,angle:1.57});tick(.5)
}})
add('twilight',{c:2,style:1,point:[0,15],time:622,gear:{weapon:'star2'},distance:6.7})
add('outfitter',{panel:'Shop',npc:'tor',item:'mail',trying:true,gear:{shirt:'tide',pants:'breeches',feet:'boots',hands:'grips'}})
add('armor',{panel:'Hero',bag:true,gear:kit,item:'hood'})
for(let c=0;c<4;c++){
 add('novice'+c,{c,gear:{weapon:'starter'+c},point:[0,9],yaw:3.37,pitch:.16,distance:4.7})
 for(const [tier,weapon] of [['dawn',['lance','wand','bough','bow'][c]],['star','star'+c]]){
  add('old-'+tier+c,{c,style:c%2,gear:{weapon},point:[0,-28],world:false,yaw:3.58,pitch:.115,distance:4.331})
 }
 add('book'+c,{c,panel:'Book'})
}
add('starter',{point:[0,9],yaw:3.37,pitch:.16,distance:4.7})
add('plain',{c:1,point:[0,9],yaw:3.37,pitch:.16,distance:4.7,heroState:{gear:{}}})
add('weaver',{c:1,point:[0,9],yaw:3.37,pitch:.16,distance:4.7})
add('hunter',{c:3,style:1,point:[0,9],yaw:3.37,pitch:.16,distance:4.7})
add('keeper',{c:2,point:[0,9],yaw:3.37,pitch:.16,distance:4.7})
add('gear',{gear:kit,point:[0,9],yaw:3.37,pitch:.16,distance:4.7})
for(let c=0;c<4;c++){
 for(const [suffix,yaw] of [['',.236],['side',1.51],['front',2.76]])for(const [kind,setup] of [
  ['stow',{weapon:'starter'+c}],['road',{...kit,weapon:'star'+c}],['cape',{weapon:'star'+c,chest:'robe'}],['light',{bag:'satchel',weapon:['lance','wand','bough','bow'][c]}]
 ])add(kind+c+suffix,{c,style:c%2,gear:setup,point:[0,-28],yaw,distance:4.29,pitch:.176,world:false,heroState:{mounted:true}})
}
add('ride',{gear:{...kit,weapon:'star0'},point:[0,4],yaw:-2.15,pitch:.17,distance:5.4,heroState:{mounted:true}})
for(const [i,charm] of ['pendant','sun','voice','eclipse','mariner','tackle'].entries()){
 add('charm'+i,{c:i%4,world:false,style:i%2,point:[0,-28],gear:{charm,ring:['jade','glacier','quillband','braid','signet'][i%5],...(i===3?{chest:'mail'}:i===4?{chest:'robe'}:{})},yaw:3.231,distance:2.73,pitch:.055})
}
for(let i=0;i<8;i++)add('jewel'+i,{c:i%4,style:i>>2,world:false,point:[0,-28],gear:{head:'regent',ring:'quillband',charm:'pendant',bag:'buckle',...(i%2?{chest:'robe'}:{})},yaw:3.406+(i>>2)*.755,distance:3.12,pitch:.048})
for(const [i,bag] of ['buckle','satchel','pack'].entries()){
 for(const [j,yaw] of [2.67,1.375,.1].entries())add(bag+j,{
   c:i===2?3:0,style:i===1?1:0,gear:{bag,...(i===2?{weapon:'star3',chest:'mail'}:{})},point:[0,-28],yaw,distance:3.37,pitch:.083
 })
}
add('recipes',{panel:'Trades',npc:'tor',info:'Smithing'})
for(const [name,npc,info,offset,item] of [
 ['brew','ama','Alchemy',0,'frost'],['stitch','tor','Smithing',1,'buckle'],['powers','ama','Alchemy',2,'pendant'],['mining','tor','Mining',0,''],['meals','pim','Cooking',0,'stew']
])add(name,{panel:'Trades',npc,info,offset,item,setup:(_,p)=>{
 Object.assign(p.inventory,{amber:2,bud:2,hide:5,horn:1,ingot:3,claw:3,lily:2,scale:3})
 p.skills[info]=4
}})
add('spells',{c:1,panel:'Book'})
add('talents',{c:1,panel:'Book',page:1,heroState:{level:12,talents:starter(pathsByClass[1][0],9)}})
add('kit',{panel:'Bags',heroState:{level:1,coins:24,xp:0,horse:false,inventory:{potion:3,bread:2,focus:1,linen:1,breeches:1,starter0:1}}})
for(const [i,[c,spec,id]] of [[2,1,5],[1,0,5],[0,1,12],[3,0,5],[4,0,7]].entries())add('aim'+(i||''),{c,point:[0,-28],pitch:.45,distance:8.7,aim:id,gear:{weapon:'starter'+c},cursor:[870,330],heroState:{spec,level:18}})
add('available',{novice:true,heroState:{level:1,coins:24},panel:'Journal',page:1})
add('fieldwork',{heroState:{active:{petition:[1],fire:[4,1],post:[1,0],tea:[1,1]},done:['vote']},panel:'Journal',info:'petition'})
add('journal',{heroState:{active:{wood:[2,0],boars:[1],bud:[0,0]},done:['toll']},panel:'Journal',info:'wood'})
add('atlas',{panel:'Map'})
add('compass',{panel:'Map',pin:local('moss',0,0)})
add('switchbacks',{panel:'Map',pin:local('penny',0,0),zoom:10.4,mapx:-144,mapz:-43})
add('byway',{point:local('ferry',-23,-12),pin:local('penny',0,0),time:123,gear:{bag:'pack'},yaw:1.923})
add('trails',{panel:'Map',zoom:2.86,mapx:-181,mapz:-9,point:local('penny',1,-7),heroState:{active:{petition:[1]}}})
add('marketmap',{panel:'Map',zoom:24})
add('ways',{panel:'Paths',point:[3.5,-4.5],yaw:-.34,station:'way_haven',heroState:{attuned:['way_haven','way_cross','way_frost','way_lantern']}})
add('square',{c:3,style:1,point:[0,18],distance:9.6,pitch:.4})
add('market',{c:2,point:[-1,8.5],yaw:-1.19,distance:5.7,pitch:.19})
add('ice',{c:1,point:local('frost',0,6),yaw:0,distance:9.1,pitch:.22})
add('spires',{c:0,point:local('index',1,10),yaw:.1,distance:10.1,pitch:.29})
add('glass',{c:0,point:local('crucible',-9,18),yaw:-.43,distance:6.7,pitch:.25})
add('grove',{c:3,point:local('thorn',8,-22),yaw:2.88,distance:8.7,pitch:.28})
add('field',{c:2,point:local('orchard',19,-7),yaw:1.75,distance:6.7,pitch:.26})
add('lamp',{c:3,point:local('wickless',-12,16),yaw:-.57,distance:8.2,pitch:.13})
add('brine',{c:1,point:local('queen',-4,-11),yaw:3.64,distance:8.4,pitch:.19})
add('moor',{c:2,point:local('marsh',-31,-4),yaw:.77,distance:6.3,pitch:.13})
add('tide',{c:3,point:local('mill',-11,49),yaw:3.24,distance:6.3,pitch:.21})
add('ferry',{c:0,point:local('orchard',61,37),yaw:-2.1,distance:8,pitch:.26})
add('bestiary',{point:[-1,-31],yaw:1.23,distance:5.1,pitch:.23,world:false,setup:({mob})=>{
 let wolf=mob('wolf',-5,-34);wolf.angle=.55
 let boar=mob('boar',-6,-30);boar.angle=1.6
 let white=mob('rime',-4,-28);white.angle=2.3
 return {target:wolf}
}})
for(const [name,x,z,yaw,dist] of [['penny',...local('penny',0,5),0,9],['rookery',...local('rookery',0,3),.34,9],['moss',...local('moss',0,2),.44,10],['kettle',...local('kettle',0,4),0,10],['pass',...local('grave',-10,-13),1.3,9],['saddle',0,-27,1.61,6.35],['outpost',...local('westwatch',1,1),.45,10],['cairn',...local('cinderpost',0,3),.3,10]])add(name,{c:2,point:[x,z],yaw,distance:dist,pitch:.225,heroState:{mounted:name==='saddle'}})
// Street approaches to the civic landmarks. Use the same camera limits as play.
for(const [name,x,z,yaw,range,pitch,dist] of [
 ['perch',...local('rookery',10,5),4.68,14.4,-.14,9.3],['lanternspire',...local('lantern',8,-20),3.63,17,-.147,9.21],
 ['redwatch',...local('westwatch',-4,7),2.23,11.31,-.129,9.12],['mothspire',...local('veil',7,-14),5.79,12,-.118,8.95],
 ['timepiece',...local('frost',-12,-14),.564,20,-.163,9.8],['crucible',...local('kiln',-9,9),2.37,13.27,-.11,9.12],
 ['watchlantern',...local('cinderpost',0,0),.42,13.79,-.117,9.7],['marsh',...local('marsh',-9,9),2.37,11,-.108,8.9],
 ['belfry',...local('penny',0,0),.42,12.18,.08,9.1],
 ['greensign',...local('rookery',-9,-6),.473,6.51,-.092,6.76],['snowline',...local('kettle',-12,3),1.731,8,-.139,9.3],
 ['branches',...local('moss',3,-11),.02,10,-.04,7],['gosling',...local('penny',10,-4),-1.18,7.2,-.073,7.4],
 ['bellfield',...local('penny',-12,6),1.79,11,-.16,8.7],['highpass',...local('grave',-10,-13),2.601,0,.09,7.3]
])add(name,{c:2,point:[x+Math.sin(yaw)*range,z+Math.cos(yaw)*range],yaw,pitch,distance:dist,age:1.04})
add('options',{panel:'Menu'})
const stock=n=>Object.fromEntries(Object.keys(items).filter(id=>!items[id].quest).slice(0,n).map(id=>[id,1]))
add('pouchfull',{panel:'Bags',gear:{bag:'buckle'},heroState:{inventory:stock(35)},item:'bread'})
add('vaultfull',{panel:'Vault',heroState:{bank:stock(57),inventory:stock(14)},npc:'ness',offset:1,item:'potion'})
add('bank',{panel:'Vault',heroState:{bank:{visor:1,wing:1,star0:1,robe:1,sun:1,fish:3,ore:28,voice:1}},npc:'ness',item:'wing'})
add('wade',{c:1,point:[-43,-3.6],yaw:.537,distance:5.7,pitch:.164,phase:1.04,run:1})
add('fireflies',{c:1,point:local('moss',1,0),time:602,distance:6.283,pitch:.216})
add('twinkle',{c:3,point:local('veil',5,-3),time:624,yaw:-.592,distance:7,pitch:.077})
add('bridge',{c:3,point:[-32,3],yaw:1.55,distance:7.6,pitch:.24})
for(const [name,index,point,yaw,distance,stages] of [
 ['angler',6,[-29,-5],-.3,6.45,[.15,.42,1.43,2.24]],
 ['dig',2,[16,-20.47],-.916,4.22,[.069,.316,.578,1.631]],
 ['herb',0,[6,-20.82],.95,4.64,[.103,.492,.816,1.636]]
]){
 for(const [i,age] of stages.entries())add(name+i,{c:i%2,world:false,point,yaw,distance,pitch:.208,age,gear:{weapon:'star'+i%2},setup:({send},p)=>send(p,'gather',{index})})
}
for(const [i,id] of ['ingot','sap','feast','board','leather','wire','thread'].entries()){
 const [skill,rank,cost]=recipes[id],n=npcs.find(n=>n.station===skill)
 for(const [j,age] of [.122,.64,1.138,1.431].entries()){
  add('bench-'+id+j,{c:i%4,world:false,pitch:.16,distance:3.584,age,gear:{bag:'postbag',weapon:'starter'+i%4},setup:({send,place},p)=>{
   for(let j=0;j<20;j++){
    const a=2.4*j
    const origin={x:n.x+Math.sin(a)*3.4,z:n.z+Math.cos(a)*3.4}
    if(!solid(origin.x,origin.z)&&lineOfSight(origin,n)){place(p,origin);break}
   }
   for(const [key,q] of Object.entries(cost))p.inventory[key]=q*5
   p.skills[skill]=rank
   send(p,'craft',{npc:n.id,id,count:3})
   if(!p.gather)throw Error('Missing bench '+id)
   p.angle=Math.PI*.156
  }})
 }
}
for(const [i,id] of ['oaklog','tablet','rose','sapphire','puffer','heartwood','glowcap','palm','venom','shell','turquoise','craw'].entries()){
 const index=nodes.findIndex(n=>n.kind===id)
 if(index<0)continue
 const n=nodes[index]
 const point=n.bank||[n.x,n.z+1.293]
 add('field-'+id,{c:i%4,world:false,point,yaw:n.bank?Math.atan2(point[0]-n.x,point[1]-n.z)+.49:-.897,distance:n.bank?7.46:3.83,pitch:n.bank?.33:.319,age:.729,setup:({send},p)=>send(p,'gather',{index})})
}
for(const [id,it] of Object.entries(items))if(it.sheet==='armory'){
 add('arm-'+id,{c:it.c,gear:{weapon:id},world:false,point:[0,-28],distance:4.331,yaw:3.58,pitch:.115})
 add('haul-'+id,{c:it.c,gear:{weapon:id,bag:'creel'},world:false,heroState:{mounted:true},point:[0,-28],distance:4.73,yaw:-.52,pitch:.144})
}
for(const [i,set] of ['vale','briar','rosen','silken','night','cinder'].entries()){
 const gear=Object.fromEntries(['head','shirt','chest','pants','hands','feet'].map(slot=>[slot,set+slot]))
 const base={c:i%4,style:i%2,world:false,point:[0,-28],distance:4.331,yaw:3.58,pitch:.115,heroState:{level:18}}
 const {head,chest,...light}=gear
 add('set-'+set,{...base,gear})
 add('shirt-'+set,{...base,gear:light})
 add('back-'+set,{...base,gear,yaw:.61})
 add('rider-'+set,{...base,gear,distance:5.72,yaw:2.24,heroState:{level:18,mounted:true}})
 add('dress-'+set,{...base,gear,panel:'Hero',bag:true,item:chest})
}
// One full stride of a creature that is after somebody, seen from the side.
for(const [kind,[,family]] of Object.entries(beasts))if(!bosses.includes(kind)){
 const {run}=temper(kind,family)
 for(let j=0;j<6;j++)add('chase-'+kind+j,{world:false,hidden:true,point:[0,-28],pitch:.08,yaw:0,distance:4.6,age:.14,
  study:{angle:1.45,run:1,pursuit:run,phase:Math.PI*j/3},setup:({mob},p)=>({target:mob(kind,p.x,p.z)})})
}
const patronage=(n=12)=>Object.fromEntries(guilds.slice(0,n).map(o=>[o.product,1]))
for(const [i,b] of barding.entries()){
 const dress=['briar','silken','rosen','night'][i]
 const gear=Object.fromEntries(['head','shirt','chest','pants','hands','feet'].map(slot=>[slot,dress+slot]))
 const base={c:[2,1,0,3][i],style:i%2,world:false,point:[0,-28],gear,distance:5.71,pitch:.116,heroState:{level:18,mounted:true,barding:b.id,deliveries:patronage()}}
 for(let j=0;j<8;j++){
  add(b.id+j,{...base,yaw:Math.PI*j/4})
  add(b.id+'-gait'+j,{...base,yaw:j%2?1.18:1.961,distance:6.11,run:1,phase:Math.PI*j/4})
 }
}
for(const [i,o] of guilds.entries()){
 const base={c:i%4,world:false,point:[0,-28],distance:4.7,pitch:.23,heroState:{companion:o.friend,deliveries:patronage()}}
 add('friend'+i,{...base,yaw:3.47})
 add('trail'+i,{...base,yaw:.71,distance:5.11,heroState:{...base.heroState,mounted:true,barding:barding[i%4].id}})
}
add('company',{c:3,world:false,point:[0,-28],pitch:.158,yaw:3.34,distance:6.14,heroState:{companion:'pebble',deliveries:patronage()},setup:({add,place,join},p)=>{
 for(const [name,c,x,companion] of [['Liora',1,-2.16,'velvetwing'],['Calder',0,2.14,'dapple']]){
  const q=add(name,c);place(q,{x,z:-28.4});join(p,q)
  q.companion=companion;q.deliveries=patronage()
 }
}})
const fieldKit=Object.fromEntries(guilds.map(o=>[o.trade,o.tool]))
add('orders',{panel:'Guild',world:false})
add('bookclub',{panel:'Guild',world:false,info:'peacock',npc:'opal',heroState:{inventory:{peacock:1,prism:2},tools:fieldKit,deliveries:patronage(11)}})
add('commissions',{panel:'Guild',world:false,info:'treksaddle',heroState:{tools:fieldKit,deliveries:patronage(4),workMarks:{Leatherworking:2}}})
add('collection',{panel:'Guild',world:false,page:1,heroState:{deliveries:patronage(),companion:'pebble',barding:'rosesteed'}})
add('seals',{panel:'Guild',world:false,page:1,heroState:{horse:false,deliveries:patronage(5),companion:'azure'}})
add('wrapping',{panel:'Bags',world:false,item:'flowerpress',heroState:{inventory:{flowerpress:1,clover:2,garland:1}}})
add('notion',{panel:'Bags',world:false,item:'garland',heroState:{inventory:{flowerpress:1,clover:2,garland:1}}})
add('stallside',{panel:'Talk',world:false,npc:'tanna'})
for(const [i,o] of guilds.entries())add('patron'+i,{panel:'Talk',npc:o.npc,world:false})
add('gathering',{panel:'Trades',info:'Herbalism'})
add('workshop',{panel:'Trades',info:'Jewelcrafting',offset:1})
add('crossref',{panel:'Trades',info:'wire'})
add('materials',{panel:'Bags',pocket:1,heroState:{inventory:Object.fromEntries(Object.keys(items).filter(id=>items[id].material).map((id,i)=>[id,i+1]))}})
for(const [i,id] of ['postbag','rollpack','leafbag','creel','brocade','vaultcase'].entries()){
 add('porter'+i,{c:i%4,world:false,point:[0,-28],distance:3.861,yaw:.29,pitch:.19,gear:{bag:id}})
}
const pool=nodes.findIndex(n=>n.bank&&n.z===-5&&n.kind==='fish')
const bank=nodes[pool].bank
add('fishers',{c:3,world:false,point:bank,pitch:.266,age:1.074,distance:7.43,yaw:1.24,setup:({add,place,join,send},p)=>{
 const ally=add('Ysra',2);place(ally,{x:bank[0],z:bank[1]-1.56});join(p,ally)
 send(p,'gather',{index:pool});send(ally,'gather',{index:pool})
}})
add('fishing',{c:3,point:bank,yaw:1.7,distance:7.6,pitch:.29,setup:({send},p)=>({cast:()=>send(p,'gather',{index:pool})})})
add('smith',{npc:'tor',point:[2,8],distance:4.9})
for(const [i,boss] of bosses.entries()){
 for(const [suffix,wait] of [['',1.17],['-late',.37],['-hit',-.05]]){
  add('call-'+boss+suffix,{c:i%4,gear:{weapon:'star'+i%4},world:false,point:[0,-29],age:.07,distance:11.2,pitch:.572,yaw:.262,
   setup:({mob,tick},p)=>{
    const target=mob(boss,0,-36)
    target.threat.set(p.id,1)
    target.next=0
    target.angle=0
    tick(.05)
    if(!target.cast)throw Error('Missing attack '+boss)
    tick(target.cast.duration-wait-.10)
    return {target,cast:()=>tick(.1)}
   }
  })
 }
}
// Two that mind their own business, two that do not, and a guardian who has
// the attention of one of them.
for(const [suffix,share] of [['',0],['-lost',4]]){
 add('threat'+suffix,{c:1,level:9,point:[field.x,field.z],yaw:.24,distance:8.4,pitch:.25,setup:({add,mob,place,join,tick},p)=>{
  const wall=add('Sorin',0);wall.level=9;wall.gear={...kit};wall.refresh();wall.maxHp=wall.hp=900
  join(p,wall)
  const at=(type,x,z,angle)=>{const a=mob(type,field.x+x,field.z+z);a.leisure={wait:1e9};a.level=9;a.angle=angle;return a}
  const boar=at('wolf',-4.5,-6,1.1),stag=at('stag',5.4,-10,-1.9),rat=at('cutpurse',.4,-7.4,0),other=at('cutpurse',1.7,-6.1,-.9)
  place(wall,{x:field.x-.3,z:field.z-5.7})
  for(const a of [rat,other]){a.hp=a.maxHp*.7;a.run=.01;a.cd=99;a.threat.set(wall.id,100);a.threat.set(p.id,82);a.fled=true}
  if(share)rat.threat.set(p.id,100*share)
  tick(.1);boar.threat.clear();stag.threat.clear()
  return {target:rat}
 }})
}
// It ran too far, gave up and cannot be hurt until it is back.
add('evade',{c:3,level:9,point:[field.x,field.z],yaw:.35,distance:9,pitch:.32,age:.35,setup:({mob,realm},p)=>{
 const a=mob('dire',field.x+1,field.z-7);a.level=9;a.x-=4;a.anchor={x:a.x+30,z:a.z};a.trail=[];a.returning=true;a.angle=1.5
 return {target:a,cast:()=>realm.fx('immune',p,a,{evades:true})}
}})
add('battle',{c:2,style:1,gear:{weapon:'star2',pants:'breeches',hands:'grips'},world:false,point:[13,-84],age:.32,distance:8.7,pitch:.29,
 setup:({realm,add,mob,send,join,place},p)=>{
  const t=mob('king',14,-91)
  t.angle=0;t.victim=p.id;t.threat.set(p.id,1)
  t.cast={x:14,z:-86,left:.82,duration:1.65,radius:4.7,title:'Winter toll'}
  const ally=add('Sorin',0),ally2=add('Liora',1)
  join(p,ally);p.inviteCd=0;join(p,ally2)
  place(ally,{x:15.5,z:-89.2});place(ally2,{x:10,z:-85.9})
  ally.level=9;ally2.level=9
  ally.gear={...kit};ally.refresh();ally2.gear.weapon='star1'
  ally.hp=230
  return {target:t,cast:()=>{
   send(ally,'cast',{slot:1,target:t.id})
   send(ally2,'cast',{slot:0,target:t.id})
   send(p,'cast',{slot:0,target:t.id})
   grant(realm,p,'elderbark',6)
  }}
 }
})
for(const kind of new Set(scenery.map(s=>s.kind))){
 const {x,z,yaw}=scenery.find(s=>s.kind===kind)
 const radius=kind==='banner'||kind==='tent'?4:2.94
 add('camp-'+kind,{c:2,point:[x+Math.sin(yaw)*radius-Math.cos(yaw),z+Math.cos(yaw)*radius+Math.sin(yaw)],yaw,distance:5.03,pitch:.182})
}
for(const {x,z,form} of landmarks){
 if(!['washing','ballot','satchel','spring'].includes(form))continue
 const yaw=Math.atan2(-x,-z)
 add('story-'+form,{c:3,point:[x+Math.sin(yaw)*3-Math.cos(yaw),z+Math.cos(yaw)*3+Math.sin(yaw)],yaw,distance:4.331,pitch:.218})
}
for(const [i,kind] of Object.keys(beasts).entries()){
 const big=bosses.includes(kind)
 for(const [suffix,angle,mode] of [['face',-.11,{}],['side',-1.383,{}],['roar',-.252,{cast:.57}],['brace',-.591,{warning:1}],...Array.from({length:8},(_,j)=>['run'+j,-1.469,{run:1,phase:j*Math.PI/4}])]){
  add('study-'+kind+'-'+suffix,{world:false,point:[0,-28],pitch:.158,yaw:0,distance:big?6.96:4.85,age:beasts[kind][1]===13?.541:.14,study:{angle,...mode},setup:({mob},p)=>({target:mob(kind,p.x,p.z)})})
 }
 const huge=['king','queen','redmast','crucible'].includes(kind)
 const standing=beasts[kind][1]===14||beasts[kind][1]===15
 add('mob-'+kind,{c:i%4,world:false,point:[-.8,-28],pitch:huge?.105:standing?.169:.256,distance:huge?6.43:big?4.97:3.97,age:.14,gear:{weapon:'starter'+i%4},setup:({mob},p)=>{
  const t=mob(kind,p.x+(huge?1.9:big?1.62:1.43),p.z-1.88);t.angle=-.493
  return {target:t}
 }})
}
for(const [kind,{family,habit}] of Object.entries(breeds)){
 const bird=family===34,distance=bird?3.1:['ox','cow','fawncow','buck','fallow'].includes(kind)?5.2:3.9
 for(const [suffix,angle,mode] of [['face',-.35,{}],['side',-1.4,{}],['back',2.5,{}],['feed',-1.1,{feed:1}],...habit==='graze'||habit==='sit'?[['rest',-.9,{rest:1}]]:[],...Array.from({length:4},(_,j)=>['run'+j,-1.469,{run:1,phase:j*Math.PI/2}])])
  add('stock-'+kind+'-'+suffix,{world:false,hidden:true,point:[0,-28],pitch:.14,yaw:0,distance,age:.1,study:{stock:kind,angle,...mode}})
}
// A few of them where they live.
for(const [i,[kind,town,yaw=i*1.1+.4]] of [['cow'],['sheep'],['hen','cross',2.6],['rooster','kettle',1.2],['fallow'],['mallard'],['goat','fox'],['pig','cross'],['collie','haven',.6],['tabby','rose'],['hare','fox',2],['fawncow','rose'],['hound','wren'],['ginger','silk'],['buck'],['blackface','chord']].entries()){
 const spot=town&&anchors[town],near=a=>spot?dist(a,spot):Math.hypot(a.x,a.z)
 const home=flock.filter(a=>a.kind===kind&&!a.young&&(!spot||near(a)<spot.r+30)).sort((a,b)=>near(a)-near(b))[0]
 if(!home)continue
 // The hero stands to one side, so the animal has the middle of the frame.
 const far=breeds[kind].shy*1.9+1.1,side=1.5
 add('herd-'+kind,{c:i%5,hidden:true,point:[home.x+Math.sin(yaw)*far+Math.cos(yaw)*side,home.z+Math.cos(yaw)*far-Math.sin(yaw)*side],yaw:yaw+.35,distance:3.6,pitch:.27,gear:{weapon:'starter'+i%5}})
}
for(let i=0;i<8;i++){
 const phase=i*Math.PI/4
 add('walk'+i,{c:2,world:false,point:[0,-28],yaw:1.55,distance:4.83,pitch:.16,phase,run:1,slow:1})
 add('amble'+i,{c:1,world:false,point:[0,-28],yaw:1.34,distance:5.72,pitch:.16,phase,run:1,slow:1,heroState:{mounted:true}})
 for(const [name,yaw,run,air,ride] of [['stride',1.57,1,0,false],['trot',1.94,1,0,true],['air',1.57,1,i*.1,false]]){
  add(name+i,{c:i<4?0:1,gear:{weapon:'starter'+(i<4?0:1)},world:false,point:[0,-28],yaw,distance:4.83,pitch:.16,phase,run,air,heroState:{mounted:ride}})
 }
}
add('goods',{c:2,panel:'Bags',gear:{bag:'buckle'},item:'pendant',heroState:{inventory:{scale:3,amber:6,claw:4,horn:1,silk:2,buckle:1,frost:1,cake:1,quillband:1,pendant:1,stew:1,heart:1,potion:3,hide:1,jade:1,bud:1,bread:1,fish:2,ingot:1}}})
add('questcursor',{point:[0,12],cursor:[628,397]})
add('entering',{point:[0,-60],entering:true})
add('invited',{point:[0,13],invited:'Liora'})
add('fallen',{point:[0,-60],setup:({tick},p)=>{p.hp=0;p.dead=0}})
add('shopcursor',{point:[2,6],cursor:[953,391],age:1.28})
for(const loot of [false,true])add(loot?'lootcursor':'corpse',{cursor:loot?[1009,475]:null,c:0,world:false,point:[0,-28],age:.84,heroState:{active:{petition:[1]}},setup:({mob,send},p)=>{
 const t=mob('gander',2,-30);t.hp=1;t.angle=-.58
 return {target:t,cast:()=>send(p,'cast',{slot:0,target:t.id})}
}})
for (const [name,opts] of [
 ['inspect',{panel:'Inspect'}],['group',{menu:true}],['adjust',{editing:true}],['wide',{width:3440,height:1440}],['fourk',{width:3840,height:2160}],['party',{}],['dense',{}],['ui',{panel:'Menu'}]
]){
 add(name,{c:2,point:[0,-22],time:316,gear:{weapon:'star2',pants:'breeches',chest:'robe',feet:'wing',hands:'grips'},pickup:'cake',heroState:{active:{post:[1,1]}},
  messages:[{t:'chat',ch:'whisper',name:'Sorin',id:'p2',to:'p1',toName:'Ysra',text:'There’s a postbag by the old bridge.'},{t:'chat',ch:'whisper',name:'Ysra',id:'p1',to:'p2',toName:'Sorin',text:'Wait for me!'}],
  ...opts,setup:({add,realm,join,place},p)=>{
   const targets=[]
   for(const [i,n] of ['Sorin','Liora','Varen','Mira'].entries()){
    const ally=add(n,[0,1,3,2][i],i%2);p.inviteCd=0;join(p,ally)
    ally.gear={...kit,weapon:'star'+ally.c,ring:'quillband',charm:'pendant'};ally.level=9;ally.refresh()
    ally.hp=ally.maxHp*.87
    place(ally,{x:[2,-3,4,-1.7][i],z:[-24,-26,-28,-23.5][i]})
    ally.angle=[-.59,.52,-.37,.91][i]
    grant(realm,ally,['standard','honey','followwind','bark'][i],8)
    targets.push(ally)
   }
   grant(realm,p,'brine',125);grant(realm,p,'bark',5)
   if(name==='dense')for(const who of [p,...targets]) for(const buff of ['honey','brine','stew','frost','followwind','standard','bleed','chill','silence','survey','seed'])grant(realm,who,buff,28)
   return {target:targets[0]}
  }
 })
}
import {styles as stylesOfHeroes} from '../shared/appearance.mjs'
const reflection={...stylesOfHeroes.presets[2],cut:12,hair:5,marks:6,iris:2,skin:3}
for(const [name,item,group,tab=0,term=''] of [
 ['guide','sapphire',0],['foundryguide','goldleaf',4],['wearable','rosenchest',2,2],
 ['questguide','fogcall',6],['tamer','clack',7],['salvage','fork',8],
 ['weapontry','polarwand',1,2],['lookup','goldleaf',0,0,'Gold'],
 ['useguide','ingot',0,1],['guideempty','',0,0,'Nothing matches this']
])add(name,{item,group,tab,term,world:false,panel:'Guide',c:0})
add('fullrose',{item:'rosenhead',group:2,tab:2,set:true,panel:'Guide',world:false,c:0})
add('fullnight',{item:'nighthead',group:2,tab:2,set:true,panel:'Guide',world:false,c:1})
add('gearlook',{item:'rosenhead',gear:{chest:'rosenchest'},heroState:{inventory:{rosenhead:1}},panel:'Hero',bag:true,world:false,c:0})
add('reflection',{c:2,npc:'min',panel:'Mirror',world:false,reflection,gear:{weapon:'starter2'}})
add('newlook',{c:2,npc:'min',panel:'Talk',world:false,heroState:{appearance:reflection}})
add('silks',{c:2,npc:'rima',panel:'Mirror',page:1,gear:{weapon:'star2',head:'silkenhead',chest:'silkenchest',feet:'silkenfeet',pants:'silkenpants'},reflection})
for(let i=0;i<stylesOfHeroes.cuts.length;i++){
 const id=i%8,c=id%4,style=id>>2
 const appearance={...stylesOfHeroes.presets[id],cut:i}
 const sample={c,style,world:false,point:[0,-28],pitch:.023,distance:2.214,yaw:3.37,pose:1+i*.851,heroState:{appearance}}
 add('styling'+i,sample)
 add('nape'+i,{...sample,yaw:.33})
 add('fringe'+i,{...sample,yaw:4.405})
 add('dye'+i,{...sample,heroState:{appearance:{cut:i,hair:i*5%12,skin:(i+2)%12,iris:(i*7+1)%12,
   marks:i%9,beard:i%9,hide:false}}})
 add('cover'+i,{...sample,gear:{head:['hood','visor','regent','silkenhead','briarhead','nighthead','valehead','rosenhead'][i%8]}})
}
// A full turn under the same lighting is useful for detecting open seams
// at equipment boundaries. The mounted set includes each footfall phase.
for(let i=0;i<8;i++){
 const c=i%4,style=i>>2,settings={c,style,world:false,point:[0,-28],pitch:.132,yaw:3.37,distance:4.29,pose:1+i*.851}
 add('form'+i,settings)
 add('hand'+i,{...settings,distance:2.368,pitch:.279,yaw:3.32-i*Math.PI/12})
 add('hold'+i,{...settings,distance:2.752,pitch:.238,yaw:3.53-i*.179,gear:{weapon:'starter'+c}})
 add('detail'+i,{...settings,distance:2.213,pitch:0,yaw:3.31+(i%3)*.286})
 add('rein'+i,{...settings,distance:3.482,pitch:.162,yaw:2.38-i*.21,heroState:{mounted:true}})
 add('fit'+i,{...settings,gear:kit,yaw:3.41+i*.145})
 add('turn'+i,{...settings,yaw:Math.PI*i/4,run:1,phase:Math.PI*i/4,distance:4.64})
 add('horse'+i,{...settings,yaw:Math.PI*i/4,distance:5.72,heroState:{mounted:true}})
 add('canter'+i,{...settings,yaw:1.55,distance:6.11,heroState:{mounted:true},run:1,phase:Math.PI*i/4})
 add('bridle'+i,{...settings,yaw:1.55,distance:6.11,heroState:{mounted:true},run:1,slow:1,phase:Math.PI*i/4})
 add('fence'+i,{...settings,yaw:1.55,distance:6.11,heroState:{mounted:true},run:1,air:i*.75/8,phase:Math.PI*i/4})
 add('ambleform'+i,{...settings,yaw:1.52,distance:4.71,run:1,slow:1,phase:Math.PI*i/4})
 add('sprint'+i,{...settings,yaw:1.52,distance:4.71,run:1,phase:Math.PI*i/4})
}
// Photograph furnishings from open floor at normal eye level. Looking
// diagonally past the hero keeps the carved detail in view.
for(const kind of ['mirror','wheel','pantry','washstand','lectern','topiary','clock','harp','bolts']){
 const spots=rooms.filter(r=>r.furnishings.some(o=>o.name===kind))
 outer:for(const room of spots.sort((a,b)=>b.w-a.w)){
  const a=room.furnishings.find(o=>o.name===kind)
  for(const twist of [.27,-.32,.52,-.65,0,1.04,-1.05])for(const side of [1,-1]){
   const yaw=(room.q+a.turn)*Math.PI/2+twist
   const x=a.x+2.42*Math.sin(yaw)-.96*Math.cos(yaw)*side
   const z=a.z+2.42*Math.cos(yaw)+.96*Math.sin(yaw)*side
   if(indoors(x,z)!==room||solid(x,z,.55))continue
   add('craftsman-'+kind,{c:2,point:[x,z],world:false,yaw,pitch:a.h>1.84?.136:.297,distance:3.817,age:.89})
   break outer
  }
 }
}
for(const [name,npc,lodging] of [['register','dorrit',''],['regular','burl','burl']]){
 add(name,{npc,panel:'Talk',world:false,c:2,heroState:{lodging},setup:({place},p)=>{
  const n=npcs.find(a=>a.id===npc)
  place(p,{x:n.x+1.6*Math.sin(n.angle),z:n.z+1.6*Math.cos(n.angle)})
 }})
}
for(const n of npcs.filter(n=>n.room)){
 const yaw=n.angle
 const point=[n.x+1.93*Math.sin(yaw),n.z+1.93*Math.cos(yaw)]
 add('home-'+n.id,{c:2,point,world:false,yaw:yaw-.42,pitch:.257,distance:4.08,setup:(_,p)=>{p.angle=yaw+Math.PI}})
}
// The horses in the field behind the inn, heads up and heads down.
for(const [i,{x,z,q}] of paddock.entries())for(const [suffix,time] of [['',96],['-graze',101],['-late',105]]){
 add('paddock'+i+suffix,{c:0,hidden:true,time,world:false,point:[x+3.9*Math.sin(q*Math.PI/2+1.25),z+3.9*Math.cos(q*Math.PI/2+1.25)],yaw:q*Math.PI/2+1.25,pitch:.1,distance:1.4})
}
// Somebody at work, with the building they look after behind them.
for(const n of newcomers){
 const yaw=n.angle+.42
 add('work-'+n.id,{c:2,hidden:true,time:96,point:[n.x+3.3*Math.sin(yaw),n.z+3.3*Math.cos(yaw)],world:false,yaw:yaw+.16,pitch:.04,distance:1.4})
}
for(const [name,npc,id,done,active,level,panel] of [
 ['jury','velvet','verdict',['witness'],{},14,'Talk'],
 ['tin','min','tablecloth',[],{},1,'Talk'],
 ['cup','min','hungryman',['placemat'],{hungryman:[1,1]},3,'Talk'],
 ['life','fin','downbeat',['lifering'],{},7,'Talk'],
 ['clues','bram','ransom',['footwork'],{ransom:[1,0]},14,'Journal'],
 ['lullaby','marlow','oaksleep',['echoes'],{oaksleep:[1,1]},16,'Talk'],
 ['laststar','jax','starfall',['sleepdrop'],{starfall:[0,0]},18,'Journal']
]){
 add(name,{panel,npc,info:id,c:1,world:false,heroState:{active,done,level},gear:level>10?{head:'nighthead',shirt:'nightshirt',chest:'nightchest'}:{}})
}
// Walk through a gate, over a hearthstone and into the great hall. Cover
// multiple view directions while the same rooms remain in world space.
for(const [name,x,z,yaw,pitch=.24,distance=7.6] of [
 ['crownfast',...local('rose',0,66),.12,.099,9.3],['court',...local('rose',0,4),0,.112,8.35],['rosemarket',...local('rose',5,14),.443,.136,8.6],
 ['rosebooth',...local('rose',11,8),-1.936,.143,4.421],['silktrade',...local('silk',5,-12),-1.842,.237,4.74],
 ['spicebooth',...local('silk',-7.4,19.4),1.187,.284,4.463],['fruitstand',4.56,-1.32,-1.791,.217,4.22],
 ['reedstand',...local('reed',3.66,-8),-1.674,.224,3.713],['inkstand',...local('rose',-8,27.3),1.234,.182,4.318],
 ['teas',...local('arbor',-5,-9),1.203,.143,4.421],['bees',...local('arbor',8.38,8),-1.331,.182,4.051],
 ['stage',...local('lion',2,-13),.117,.081,8.35],['shipwright',...local('reed',-19,3),2.973,.158,7.663],
 ['redcedar',...local('fox',6,-10),.188,.053,6.073],['wherry',...local('reed',21,0),2.8,.184,5.668],
 ['silkroad',...local('silk',0,25),.113,.161,8.17],['reedgate',...local('reed',-1,-23),-3.11,.107,9.79],
 ['eastgate',...local('rose',21,0),1.56,.116,8.181],['wealdgate',...local('arbor',0,-30),-3.065,.096,9.037],
 ['courtwatch',...local('rose',0,-11),.464,.03,4.528],['bee',...local('cross',-2,3),-.393,.179,7.154],
 ['rampart',...local('rose',-17.5,26),-3.02,-.067,8.65],['ramparttop',...local('rose',-17.5,37.75),1.56,.172,8.3],
 ['peals',...local('rose',-26.35,37.05),2.139,.183,4.27],['lookout',...local('rose',17,37.5),.231,.293,8.41],
 ['treesteps',...local('arbor',-33.75,9),-3.097,.01,8.6],['upperwood',...local('arbor',-33.5,23),2.72,.076,5.8],
 ['toy',...local('arbor',-33.5,25.66),2.101,.287,3.8],['nest',...local('arbor',17.81,34.5),-2.088,.124,4.87],
 ['windstair',...local('arbor',8,34.5),-1.58,-.06,9.33],['tea',...local('silk',1,39.9),-1.483,.04,8.8],
 ['teagarden',...local('silk',19.5,38.45),-1.612,.179,7.55],['smallmoon',...local('silk',25.33,38.86),-2.31,.293,4.15],
 ['wallwalk',...local('rose',-40,0),1.56,.126,9],['gardens',...local('rose',21,-30),-1.58,.121,7.8],
 ['arbor',...local('arbor',-1,22),-.391,.1,8.2],['treetown',...local('arbor',0,0),-1.31,.068,8.85],
 ['leafmarket',...local('arbor',-12,-7),1.146,.146,6.5],
 ['sunspun',...local('silk',0,54),.025,.146,8.76],['silk',...local('silk',1,7),-.604,.099,7.7],['bazaar',...local('silk',-9,2),1.191,.191,7.97],
 ['lionglass',...local('lion',0,4),.71],['foxrun',...local('fox',-1,4),-.267],['reedwake',...local('reed',-1,-7),2.597],
 ['inside',...interior('cup',.14),.318,6.41],['loom',...interior('needle',.68),.352,5.78],
 ['tavern',...local('rose',-26,-16),1.07,.229,5.69],['library',...interior('print',.31),.541,6.6],['hall',...local('rose',0,-25),.26,.259,7.08],
 ['baths',...local('silk',-19,-22),1.214,.238,7.1],['cottage',...interior('boat',-.42),.262,6.1],
 ['roomout',...interior('cup',0,6.72),.113,6.8],['streetgate',...local('mill',-11,-3),.12,.187,8.3]
])add(name,{world:false,c:2,point:[x,z],yaw,pitch,distance})
for(const [name,x,z,yaw,pitch=.21,distance=6.75] of [
 ['evening',...local('rose',-26,-16),1.07,.229,5.69],['candle',...interior('boat',-.42),.262,6.1],
 ['inkwell',...interior('print',.31),.35,5.6],['curfew',...local('rose',0,-25),.26,.259,7.08],
 ['gatehouse',...local('rose',0,66),.12,.099,9.3],['duskmarket',...local('rose',5,14),.443,.136,8.6],
 ['lanternroad',...local('silk',0,25),.113,.161,8.17],['afterhours',0,8,-.138,.19,7.2],
 ['reednight',...local('reed',-1,-7),2.597],['moonpier',...local('arbor',0,0),-1.31,.068,8.85]
])add(name,{world:false,c:2,point:[x,z],yaw,pitch,distance,time:599})
// Keep a selection of occupied streets at player height for the release
// guide. F10 hides the same interface players can hide on the live realm.
const outfitFor=(set,weapon)=>({...Object.fromEntries(['head','shirt','chest','pants','hands','feet'].map(slot=>[slot,set+slot])),weapon})
const journeys=[
 ['arrival','rosen',0,'rosepoint',local('rose',0,66),.12,.071,8.48,'rosesteed',96],
 ['parade','rosen',0,'rosepoint',local('rose',5,14),.44,.119,7.37,'rosesteed',108],
 ['watch','rosen',0,'rosepoint',local('rose',17,37.5),.231,.266,7.38,'',82],
 ['oath','rosen',0,'rosepoint',local('rose',0,-25),.203,.239,6.39,'',599],
 ['shrike','briar',2,'capstaff',local('arbor',-33.5,23),2.72,.073,5.4,'',95],
 ['canopy','briar',2,'petalstaff',local('arbor',0,0),-1.31,-.034,8.85,'palfrey',116],
 ['greenwood','briar',2,'petalstaff',local('arbor',0,-30),-3.065,.047,8.66,'palfrey',93],
 ['lanterns','silken',1,'planetwand',local('silk',0,25),.113,.122,7.841,'coursier',115],
 ['daybreak','silken',1,'planetwand',local('silk',0,54),.025,.105,8.76,'coursier',81],
 ['bazaarwalk','silken',1,'planetwand',local('silk',1,7),-.604,.052,6.57,'',97],
 ['spark','night',3,'royalbow',local('lion',2,-13),.117,.067,7.49,'',116],
 ['harp','night',3,'royalbow',local('rose',-26,-16),1.07,.229,5.69,'',599],
 ['marshlight','night',3,'royalbow',local('moss',1,0),.537,.162,6.86,'nightbloom',605],
 ['unicorn','night',3,'royalbow',local('arbor',0,-30),2.13,.089,5.72,'nightbloom',604],
 ['campfire','vale',0,'rookpike',[-11.3,-5.7],1.98,.273,6.39,'',599],
 ['wharf','vale',3,'leafbow',local('reed',-1,-7),2.597,.195,6.31,'',139],
 ['wildflower','rosen',0,'rosepoint',local('rose',0,66),2.25,.126,5.63,'rosesteed',96],
 ['twelve','night',3,'royalbow',[0,-28],2.12,.154,5.42,'nightbloom',126],
]
for(const [name,set,c,weapon,point,yaw,pitch,distance,barding,time] of journeys){
 const gear=outfitFor(set,weapon)
 const angle=Math.PI+(name==='shrike'?-.47:name==='canopy'?-1.49:name==='greenwood'?Math.PI:name==='wharf'?-.5:name==='harp'?1.04:0)
 const appearance={...stylesOfHeroes.presets[c],hide:!['arrival','watch','parade','oath','wildflower'].includes(name)}
 const companion=barding?'':['dapple','cockle','quince','pebble'][c]
 const heroState={level:18,mounted:!!barding,barding,companion,angle,appearance,deliveries:patronage()}
 const sample={gear,heroState,c,world:false,point,yaw,pitch,distance,time,pose:1.324,phase:1.73,run:barding?.77:0,hidden:true}
 add(name,sample)
 if(['arrival','canopy','lanterns','oath','watch'].includes(name)){
  add('wide-'+name,{...sample,width:2560,height:1080})
  add('game-'+name,{...sample,hidden:false})
 }
}
// Face each hunt in its real home, keeping surrounding creatures in view.
const hunts=[
 ['roe',0,'rosen','rosepoint',-.22],['pretender',2,'briar','petalstaff',.64],
 ['mayor',3,'vale','brushbow',1.73],['memoria',2,'night','eggstaff',-.47],
 ['bailiff',1,'silken','planetwand',-.33],['ouro',0,'cinder','lionsun',.97],
 ['lutra',3,'briar','finbow',2.92],
 ['highking',0,'rosen','rosepoint',-.9],['whiteout',3,'briar','finbow',.82],['sungold',2,'briar','petalstaff',-.12]
]
for(const [id,c,set,weapon,yaw] of hunts){
 const home=spawns.find(p=>p.type===id)
 const dx=Math.sin(yaw),dz=Math.cos(yaw)
 const x=home.x+2.42*dx-1.86*dz,z=home.z+2.42*dz+1.86*dx
 const opts={c,point:[x,z],yaw,pitch:.176,distance:4.584,gear:outfitFor(set,weapon),heroState:{level:18,angle:Math.atan2(home.x-x,home.z-z)},
  setup:({realm},p)=>{
   const target=realm.mobs.find(a=>a.type===id)
   target.angle=Math.atan2(p.x-target.x,p.z-target.z)
   return {target}
  }}
 add('hunt-'+id,opts)
 add('range-'+id,{...opts,hidden:true})
}
// A class from each of the four orders, sharing the same party state
// that the online client reads. Face the lens across the town square.
for(const [title,point,yaw] of [
 ['guard',local('rose',0,12),.045],['crossing',local('arbor',0,-25),-3.065],
 ['voyage',local('silk',0,25),.126],['orchard',local('rose',3,65),-2.898],
 ['theatre',local('lion',2,-13),.12],['travelers',[0,-28],3.16]
]){
 const members=[
  ['Calder',0,0,'rosen','rosepoint',0,0,''],
  ['Liora',1,0,'night','planetwand',-1.42,-.19,'velvetwing'],
  ['Ysra',2,0,'briar','eggstaff',1.62,-.139,''],
  ['Varen',3,1,'silken','prismbow',-2.96,-.54,'quince']
 ]
 function party(f,p){
  for(const [name,c,style,set,weapon,u,v,companion] of members){
   const q=p.name===name?p:f.add(name,c,style)
   if(q!==p){p.inviteCd=0;f.join(p,q)}
   q.gear=outfitFor(set,weapon)
   q.appearance={...stylesOfHeroes.presets[c+style*4],hide:true}
   q.level=18;q.refresh();q.hp=q.maxHp
   q.angle=yaw-.15*u
   q.deliveries=patronage()
   q.companion=companion
   f.place(q,{x:point[0]+u*Math.cos(yaw)+v*Math.sin(yaw),z:point[1]-u*Math.sin(yaw)+v*Math.cos(yaw)})
  }
 }
 const opts={c:0,point,yaw,pitch:.086,distance:5.82,world:false,setup:party}
 add(title, {...opts,hidden:true})
 add('party-'+title,opts)
}
// Review the exact release frame from both sides of the bow and the path over the west rail.
for(const [title,point,yaw,pitch,distance,lift=0] of [
 ['bellcarpet',[3.97,.41],-.83,.665,5.7],
 ['runner',local('rose',0,-26),.81,.68,9.5],
 ['southgate',local('rose',-2,60),-.067,-.148,8.8],
 ['westwalk',local('rose',-31,37),2.981,.53,8.05],
 ['cottage-floor',local('rose',-29,29),1.26,.391,6.533]
])add(title,{point,yaw,pitch,distance,world:false,hidden:true,heroState:{lift}})
for(const [name,count,yaw] of [['vault',9,1.31],['eaves',22,1.26],['tiles',28,-.38]]){
 add(name,{point:local('rose',-29,37.15),heroState:{},gear:{weapon:'star3'},c:3,world:false,hidden:true,
  yaw,pitch:.328,distance:6.533,setup:({send,tick},p)=>{
   for(let i=1;i<=count;i++){
    send(p,'move',{seq:i,x:0,z:-1,angle:Math.PI,jump:i===1})
    tick(.05)
   }
  }})
}
for(const [action,c,slot] of [['pin',3,0],['weave',1,0],['pike',0,0],['thorn',2,0],['ward',0,1],['mend',2,1],['latch',4,0],['undo',4,1]]){
 for(const [index,age] of [0,.101,.192,.25,.298,.36,.48,.61].entries()){
  for(const [suffix,yaw] of [['',1.415],['front',2.72],['rear',.578]]){
   add(action+index+suffix,{c,style:1,gear:{weapon:'star'+c,feet:'boots',pants:'chausses',shirt:'tide'},point:[0,-28],world:false,hidden:true,
    yaw,pitch:.091,distance:suffix==='rear'?4.44:3.58,age,heroState:{angle:Math.PI},
    setup:({send,mob},p)=>{
     const target=mob('wolf',0,-31.91)
     return {target,cast:()=>{if(age)send(p,'cast',{slot,target:target.id})}}
    }})
  }
 }
}
// Knives, tideforks and mauls in the hands that carry them now.
for(const [i,[c,weapons]] of [[4,['starter4','knives','star4']],[2,['starter5','trident','star5']],[0,['starter6','maul','star6']]].entries()){
 for(const [tier,weapon] of weapons.entries()){
  add('arms'+(4+i)+tier,{c,style:+(i===1),hidden:true,world:false,point:[0,-28],yaw:2.69,pitch:.08,distance:3.29,gear:{weapon,...(tier?{hands:'fists',feet:'wing',shirt:'tide',pants:'chausses',chest:'mail'}:{})}})
 }
}
for(let c=0;c<5;c++)add('calling'+c,{c,style:c%2,creation:c,world:false})
for(const [name,x,z,yaw] of [
 ['highchord',...local('chord',1,18),.07],['wrenwood',...local('wren',13,0),1.52],['brasswell',...local('brass',-1,18),.03],
 ['crossroads',...local('brass',20,202),.06],['abbeyroad',...local('chord',0,35),.11],['wrenmill',...local('wren',0,0),.88],
 ['forgewell',...local('brass',-1,0),-.54],['heights',...local('abbeyFall',190,65),1.77],['mantle',...local('wren',-7,41),.62]
]){
 add(name,{c:4,gear:{weapon:'star4'},point:[x,z],yaw,pitch:.18,distance:8.33,hidden:true})
}
for(let i=0;i<8;i++){
 const c=[0,3,2,4,0,2,1,4][i],style=Number(i%2===0)
 const design={cut:16+i,beard:i===1?10:i===5?9:0,marks:9+i%3,skin:[5,4,6,3,1,1,1,8][i],hair:[3,4,7,9,5,6,10,7][i],iris:i,hide:false}
 add('hair'+i,{c,style,world:false,creation:c,customizing:true,design})
 add('stridefit'+i,{c,style,point:[0,-28],gear:{weapon:'star'+c,chest:i%3===0?'robe':'mail',feet:'wing',hands:'fists',pants:'chausses'},world:false,
  hidden:true,phase:i*Math.PI/4,run:1,yaw:i%3===0?1.27:2.63,distance:3.71,pitch:.116,heroState:{appearance:design}})
}
add('continent',{panel:'Map'})
add('abbeychart',{panel:'Map',point:local('chord'),zoom:4.7,mapx:towns.chord.x,mapz:towns.chord.z})
for(const [kind,c,x,z,yaw] of [['hourglass',0,...local('thirst'),.36],['vespers',4,...local('abbeyFall'),.23],['rootsong',2,...local('harrow'),.29]]){
 add('danger-'+kind,{c,point:[x,z+6],gear:{weapon:'star'+c,feet:'wing',pants:'chausses',chest:'mail'},world:false,yaw,pitch:.467,distance:10.4,
   heroState:{level:18},setup:({mob,tick},p)=>{
    const target=mob(kind,x,z)
    target.next=0;target.threat.set(p.id,1)
    tick(.96)
    return {target}
   }})
}
// The camera follows the two bridge directions, including at the portals.
for(const [id,b] of [['lionway',sunSpan],['northwind',stoneSpan]]){
 const yaw=Math.atan2(-b.dx,-b.dz)
 for(const [suffix,along,angle,pitch,distance] of [
  ['',-b.half-3.4,.032,.091,8.35],['-crest',5,-.233,.2,9.3],
  ['-bank',-b.half-8,.69,.131,11.8],['-dusk',-b.half+17,.12,.038,7.8],
  ['-return',b.half+6,3.124,.097,9.35]
 ]){
  add(id+suffix,{c:2,point:bridgePoint(b,along),yaw:yaw+angle,pitch,distance,
    world:false,heroState:{level:18,angle:Math.PI+yaw,mounted:true,barding:'rosesteed'},gear:outfitFor('rosen','petalstaff'),hidden:true,
    run:.71,phase:1.04,time:suffix==='-dusk'?598:96})
 }
}
for(const [name,point,yaw,pitch=.114] of [
 ['northlight',local('sleet',0,22),.083],['rookice',local('firn',0,27),.23],
 ['whitepass',chart(355,448),.206],['blackbough',chart(1032,669),-.093],
 ['clifftop',chart(1606,651),2.95,.4],['riseway',local('choir',-6,43),.652],
 ['elder',local('arbor',0,82),.11],['bluewater',chart(1110,394),.42],
 ['plain',chart(523,619),1.688],['oldway',local('rose',117,0),1.622],
 ['sandy',chart(1399,293),-1.6],['oasis',chart(1481,446),1.62],
 ['tidepath',chart(1670,194),-.623],['smallshard',local('islet',-4,9),-1.88],
 ['coldroad',bridgePoint(snowBridge,-20),-1.42],['icegrove',chart(626,149),1.247],
 ['southbank',local('reed',0,-43),3.124],['honeyroad',local('penny',51,0),1.6]
]){
 const heroState={level:18,angle:yaw+Math.PI,mounted:true,barding:'palfrey'}
 add(name,{c:2,point,yaw,pitch,distance:9.33,heroState,gear:outfitFor('briar','petalstaff'),hidden:true,time:102,phase:.81,run:.79})
}
// One realm day. The clock runs from high noon through sunset at 352.
for(const [name,point,yaw,time,pitch=.09] of [
 ['noonbay',chart(1481,446),1.62,0],['goldenroad',chart(1110,394),1.35,292],
 ['sunsetbay',chart(1481,446),1.62,341,.07],['afterglow',chart(1110,394),1.62,384],
 ['moonwood',chart(1032,669),-.093,612],['starfield',chart(1399,293),2.4,560,-.12],
 ['northsky',[-2360,-1280],1.178,600,-.2],['daybreak',local('rose',117,0),4.6,862,.06],
 ['sunrisetown',[0,30],4.5,880,.07],['morningmist',local('arbor',0,82),-1.7,905]
]){
 add(name,{c:2,point,yaw,pitch,distance:8.4,heroState:{level:18,angle:yaw+Math.PI},gear:outfitFor('briar','petalstaff'),hidden:true,time})
}
// The same two views at every graphics setting.
for(let quality=0;quality<4;quality++){
 add('tier'+quality,{c:2,point:chart(1110,394),yaw:1.35,pitch:.12,distance:8.4,heroState:{level:18,angle:1.35+Math.PI},hidden:true,time:292,quality})
 add('lamps'+quality,{c:2,point:[0,30],yaw:4.5,pitch:.1,distance:8.4,hidden:true,time:560,quality})
}
// Every settlement from the air and from its own street, for comparing towns.
for(const [i,t] of Object.values(towns).entries()){
 const lone={c:2,hidden:true,time:96,gear:outfitFor('briar','petalstaff')}
 for(let side=0;side<4;side++){
  const yaw=side*Math.PI/2+.4
  add('sky-'+t.id+(side||''),{...lone,point:[t.x,t.z],yaw,pitch:.52,distance:Math.min(62,t.r*1.32)})
  add('street-'+t.id+(side||''),{...lone,point:[t.x+Math.sin(yaw)*t.r*.45,t.z+Math.cos(yaw)*t.r*.45],yaw:yaw+.12*(i%3-1),pitch:.12,distance:9.2})
 }
}
// The larger residents at home, with a visitor who has not been noticed yet.
for(const [kind,x,z] of haunts)if(bosses.includes(kind)){
 const spot=Object.keys(lairFacing).reduce((a,b)=>dist(place(a),{x,z})<dist(place(b),{x,z})?a:b),q=lairFacing[spot]*Math.PI/2
 for(const [suffix,turn,pitch,far] of [['',.42,.12,1],['-wide',.5,.2,2.2]])
  add('home-'+kind+suffix,{c:2,time:96,hidden:true,point:[x+Math.sin(q-.55)*4.4*far**.4,z+Math.cos(q-.55)*4.4*far**.4],yaw:q+turn,pitch,distance:7.4*far,gear:outfitFor('briar','petalstaff'),
   setup:({realm},p)=>{const a=realm.mobs.find(m=>m.type===kind);a.angle=q-.1;p.angle=q-.55+Math.PI;return {}}})
}
// Every barn, kiln and chapel from its own forecourt.
const visited=new Set()
for(const o of outbuildings){
 const id='work-'+o.kind+(visited.has(o.kind)?'-'+o.town:'')
 if(visited.has(id))continue
 visited.add(o.kind).add(id)
 const p=localPoint(o,0,o.d/2+.7)
 for(const [suffix,turn] of [['',.5],['-side',-1],['-back',2.6]])
  add(id+suffix,{c:2,hidden:true,time:96,point:[p.x,p.z],yaw:o.q*Math.PI/2+turn,pitch:.2,distance:Math.max(7.5,Math.max(o.w,o.height)*1.32),gear:outfitFor('briar','petalstaff')})
}
add('route-north',{panel:'Map',pin:local('firn')})
add('route-west',{panel:'Map',pin:local('crown')})
add('route-east',{panel:'Map',pin:local('lion')})
add('ice-pilot',{panel:'Talk',npc:'orca',info:'leadsound',c:4,world:false,heroState:{level:11,done:['pilot']}})
add('eveningwatch',{c:2,point:local('sleet',0,18),yaw:.083,pitch:.164,distance:7.81,time:599,hidden:true})
for(const b of [sunSpan,stoneSpan]){
 const yaw=Math.atan2(-b.dx,-b.dz)
 for(const [suffix,along,side,delta] of [['-sound',-b.half+2,-17,.92],['-quay',b.half-3,18,3.98],['-shore',-b.half,-24,.66]]){
  add((b.stone&&b===sunSpan?'lionway':'northwind')+suffix,{c:2,point:bridgePoint(b,along,side),
    yaw:yaw-delta,pitch:.1,distance:7.1,world:false,hidden:true,heroState:{level:18,angle:Math.PI+yaw-delta},gear:outfitFor('briar','petalstaff')})
 }
}
// A resident out in the open, at the height of their own eyes.
for(const n of [...npcs,...couriers,...walkers]){
 for(const [suffix,yaw,distance,pitch] of [['',.32,3.5,.06],['-side',1.62,3.5,.06],['-back',3.5,3.5,.06],['-bust',.3,2.15,.02],['-face',.22,1.72,.0],['-profile',1.45,1.72,.0]]){
  add('folk-'+n.id+suffix,{world:false,...suffix==='-face'||suffix==='-profile'?{width:3200,height:1800}:{},point:[0,-28],hidden:true,pitch,yaw,distance,age:.1,study:{npc:n.id,angle:0}})
 }
}
// The player from every side, in the clothes of a first evening, plain armour
// and each crafted set.
const wardrobe={
 new:{},plain:{shirt:'linen',pants:'breeches',feet:'boots',hands:'grips'},
 mail:{...kit,weapon:undefined},robe:{...kit,chest:'robe',head:'hood',weapon:undefined},
 ...Object.fromEntries(['vale','briar','rosen','silken','night','cinder'].map(set=>[set,Object.fromEntries(['head','shirt','chest','pants','hands','feet'].map(slot=>[slot,set+slot]))]))
}
for(let c=0;c<5;c++)for(let style=0;style<2;style++)for(const [name,gear] of Object.entries(wardrobe)){
 for(const [suffix,yaw,distance,pitch] of [['',.32,3.5,.06],['-side',1.62,3.5,.06],['-back',3.5,3.5,.06],['-bust',.3,2.15,.02],['-face',.22,1.72,0],['-profile',1.45,1.72,0]]){
  add('hero-'+c+style+name+suffix,{c,style,world:false,...suffix==='-face'||suffix==='-profile'?{width:3200,height:1800}:{},point:[0,-28],hidden:true,pitch,yaw,distance,age:.1,
   gear:{...gear,weapon:'star'+c},heroState:{level:18,angle:0}})
 }
 const moving={c,style,world:false,point:[0,-28],hidden:true,pitch:.06,distance:3.5,age:.1,gear:{...gear,weapon:'star'+c}}
 for(let j=0;j<4;j++){
  add('hero-'+c+style+name+'-run'+j,{...moving,yaw:1.62,run:1,phase:j*Math.PI/2,heroState:{level:18,angle:0}})
  add('hero-'+c+style+name+'-walk'+j,{...moving,yaw:.6,run:1,slow:1,phase:j*Math.PI/2,heroState:{level:18,angle:0}})
 }
 // One full stride in eight steps, from behind, from the side and from ahead.
 for(const [view,yaw] of [['rear',Math.PI],['flank',1.57],['front',0]])for(let j=0;j<8;j++){
  add('hero-'+c+style+name+'-'+view+j,{...moving,yaw,pitch:.08,run:1,phase:j*Math.PI/4,heroState:{level:18,angle:0}})
 }
 for(const [way,lean,back] of [['left',1.18,0],['right',-1.18,0],['back',0,1],['ahead',.785,0]])for(let j=0;j<4;j++){
  add('hero-'+c+style+name+'-'+way+j,{...moving,yaw:Math.PI+.35,pitch:.12,run:1,slow:back*.74,back,lean,phase:j*Math.PI/2,heroState:{level:18,angle:0}})
 }
 add('hero-'+c+style+name+'-fight',{...moving,yaw:.4,drawn:true,heroState:{level:18,angle:0}})
 add('hero-'+c+style+name+'-ride',{...moving,yaw:1,distance:4.6,heroState:{level:18,angle:0,mounted:true}})
}
const list=scenes
const missing=targets.filter(t=>!scenes.some(s=>s.name===t))
if(!list.length||missing.length)throw Error('Unknown gallery views: '+missing.join(' '))
mkdirSync('tmp',{recursive:true})
writeFileSync('tmp/scenes.json',JSON.stringify(list))
const exe=process.env.EVERCHIME_EXE||'target/debug/Everchime'+(process.platform==='win32'?'.exe':'')
const outcome=spawnSync(exe,['--gallery',...(process.argv.includes('--bench')?['--bench']:[])],{stdio:'inherit',windowsHide:true,env:{...process.env,EVERCHIME_TEST_SILENT:'1'}})
if(outcome.status!==0)throw outcome.error||new Error('Gallery failed '+outcome.status)
