// Deterministic reference scenes. They are produced entirely off-line from a
// disposable Realm and are never registered as commands on the public server.
import {mkdirSync,writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fixture} from '../tests/fixture.mjs'
import {rooms,indoors,nodes,solid,lineOfSight,npcs,spawns,beasts,bosses,scenery,landmarks} from '../shared/world.mjs'
import {items,recipes} from '../shared/content.mjs'
import {guilds,barding} from '../shared/catalog/guilds.mjs'
import {grant} from '../server/simulation/buffs.mjs'

const targets=process.argv.slice(2).filter(s=>!s.startsWith('--'))
const scenes=[]
const add=(name,settings={})=>{
 if(targets.length&&!targets.includes(name))return
 const {c=0,style=0,point=[0,13],gear={},world=true,hero=['Calder','Liora','Ysra','Varen','Kit','Neris','Orlan'][c]}=settings
 const novice=settings.novice??(settings.heroState?.level===1)
 const f=fixture({population:world,mastered:!novice}),p=f.add(hero,c,style)
 if(!novice)p.bar=['s:0','s:1','s:2','s:6','s:3','s:4','i:potion','i:focus','s:5']
 Object.assign(p,{level:8,coins:843,xp:318,horse:true,talents:[2,2,1,0,2,0,0,0,0],...settings.heroState})
 if(!settings.heroState?.inventory)Object.assign(p.inventory,{tide:1,mail:1,visor:1,grips:1,boots:1,feast:2,hood:1,sap:1,ore:9,fish:2,shard:8,bud:1,pack:1})
 Object.assign(p.gear,gear)
 f.place(p,{x:point[0],z:point[1]})
 p.refresh();p.hp=p.maxHp
 f.realm.time=settings.time??93
 if(settings.npc){
  const n=npcs.find(n=>n.id===settings.npc)||f.realm.post.get(settings.npc)
  f.place(p,{x:n.x-1.6,z:n.z+.8})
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
 scenes.push({name,settings,first,last,effects:events.filter(m=>m.t==='fx'),target:target?.id||settings.npc||null})
}
const kit={head:'visor',hands:'fists',feet:'wing',shirt:'tide',pants:'chausses',chest:'mail',bag:'pack',weapon:'star0'}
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
add('trainer',{panel:'Talk',npc:'auden',novice:true,heroState:{level:2,coins:31}})
add('firstbook',{panel:'Book',novice:true,heroState:{level:1,coins:24}})
add('postal',{c:3,panel:'Talk',npc:'flint'})
add('quill',{panel:'Talk',npc:'nibs',heroState:{done:['vote']}})
add('harbor',{novice:true,heroState:{level:1,coins:24,talents:Array(9).fill(0),xp:0,horse:false,active:{toll:[0]}},point:[0,12]})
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
add('outfitter',{panel:'Shop',npc:'tor',item:'mail',gear:{shirt:'tide',pants:'breeches',feet:'boots',hands:'grips'}})
add('armor',{panel:'Bags',gear:kit,item:'hood'})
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
add('talents',{c:1,panel:'Book',page:1,heroState:{level:9,talents:[2,2,0,0,2,0,0,1,0]}})
add('kit',{panel:'Bags',heroState:{level:1,coins:24,xp:0,horse:false,talents:Array(9).fill(0),inventory:{potion:3,bread:2,focus:1,linen:1,breeches:1,starter0:1}}})
add('aim',{c:2,point:[0,-28],pitch:.45,distance:8.7,aim:true,gear:{weapon:'starter2'}})
for(const [c,name] of ['kiln','well','garden','mine'].entries())add(name,{
 c,point:[0,-28],pitch:.39,distance:9.6,world:false,gear:{weapon:'starter'+c},age:.33,
 setup:({mob,send,tick},p)=>{
  const t=mob('wolf',-.72,-34)
  mob('wolf',1.72,-35);mob('boar',-2.6,-34.5)
  return {target:t,cast:()=>{send(p,'cast',{slot:6,x:0,z:-34});tick(.1)}}
 }
})
add('available',{novice:true,heroState:{level:1,coins:24},panel:'Journal',page:1})
add('fieldwork',{heroState:{active:{petition:[1],fire:[4,1],post:[1,0],tea:[1,1]},done:['vote']},panel:'Journal',info:'petition'})
add('journal',{heroState:{active:{wood:[2,0],boars:[1],bud:[0,0]},done:['toll']},panel:'Journal',info:'wood'})
add('atlas',{panel:'Map'})
add('compass',{panel:'Map',pin:[-280,147]})
add('switchbacks',{panel:'Map',pin:[-154,-35],zoom:3.47,mapx:-80,mapz:-19})
add('byway',{point:[-92,1],pin:[-154,-35],time:123,gear:{bag:'pack'},yaw:1.923})
add('trails',{panel:'Map',zoom:2.86,mapx:-181,mapz:-9,point:[-153,-42],heroState:{active:{petition:[1]}}})
add('marketmap',{panel:'Map',zoom:7.6})
add('ways',{panel:'Paths',point:[3.5,-4.5],yaw:-.34,station:'way_haven',heroState:{attuned:['way_haven','way_cross','way_frost','way_lantern']}})
add('square',{c:3,style:1,point:[0,18],distance:9.6,pitch:.4})
add('market',{c:2,point:[-1,8.5],yaw:-1.19,distance:5.7,pitch:.19})
add('ice',{c:1,point:[20,-196],yaw:0,distance:9.1,pitch:.22})
add('spires',{c:0,point:[22,-281],yaw:.1,distance:10.1,pitch:.29})
add('glass',{c:0,point:[269,-245],yaw:-.43,distance:6.7,pitch:.25})
add('grove',{c:3,point:[-241,243],yaw:2.88,distance:8.7,pitch:.28})
add('field',{c:2,point:[-247,46],yaw:1.75,distance:6.7,pitch:.26})
add('lamp',{c:3,point:[262,-33],yaw:-.57,distance:8.2,pitch:.13})
add('brine',{c:1,point:[258,265],yaw:3.64,distance:8.4,pitch:.19})
add('moor',{c:2,point:[-241,-174],yaw:.77,distance:6.3,pitch:.13})
add('tide',{c:3,point:[0,96],yaw:3.24,distance:6.3,pitch:.21})
add('ferry',{c:0,point:[-205,90],yaw:-2.1,distance:8,pitch:.26})
add('bestiary',{point:[-1,-31],yaw:1.23,distance:5.1,pitch:.23,world:false,setup:({mob})=>{
 let wolf=mob('wolf',-5,-34);wolf.angle=.55
 let boar=mob('boar',-6,-30);boar.angle=1.6
 let white=mob('rime',-4,-28);white.angle=2.3
 return {target:wolf}
}})
for(const [name,x,z,yaw,dist] of [['penny',-154,-30,0,9],['rookery',98,53,.34,9],['moss',-280,149,.44,10],['kettle',80,-248,0,10],['pass',-96,-53,1.3,9],['saddle',0,-27,1.61,6.35],['outpost',-125,-135,.45,10],['cairn',193,-96,.3,10]])add(name,{c:2,point:[x,z],yaw,distance:dist,pitch:.225,heroState:{mounted:name==='saddle'}})
// Street approaches to the civic landmarks. Use the same camera limits as play.
for(const [name,x,z,yaw,range,pitch,dist] of [
 ['perch',108,55,4.68,14.4,-.14,9.3],['lanternspire',237,-8,3.63,17,-.147,9.21],
 ['redwatch',-130,-129,2.23,11.31,-.129,9.12],['mothspire',-191,162,5.79,12,-.118,8.95],
 ['timepiece',8,-216,.564,20,-.163,9.8],['crucible',210,-194,2.37,13.27,-.11,9.12],
 ['watchlantern',193,-99,.42,13.79,-.117,9.7],['marsh',-219,-161,2.37,11,-.108,8.9],
 ['belfry',-154,-35,.42,12.18,.08,9.1],
 ['greensign',89,44,.473,6.51,-.092,6.76],['snowline',68,-249,1.731,8,-.139,9.3],
 ['branches',-277,136,.02,10,-.04,7],['gosling',-144,-39,-1.18,7.2,-.073,7.4],
 ['bellfield',-166,-29,1.79,11,-.16,8.7],['highpass',-96,-53,2.601,0,.09,7.3]
])add(name,{c:2,point:[x+Math.sin(yaw)*range,z+Math.cos(yaw)*range],yaw,pitch,distance:dist,age:1.04})
add('options',{panel:'Menu'})
const stock=n=>Object.fromEntries(Object.keys(items).filter(id=>!items[id].quest).slice(0,n).map(id=>[id,1]))
add('pouchfull',{panel:'Bags',gear:{bag:'buckle'},heroState:{inventory:stock(35)},item:'bread'})
add('vaultfull',{panel:'Vault',heroState:{bank:stock(57)},npc:'ness',offset:1,item:'potion'})
add('bank',{panel:'Vault',heroState:{bank:{visor:1,wing:1,star0:1,robe:1,sun:1,fish:3,ore:28,voice:1}},npc:'ness',item:'wing'})
add('wade',{c:1,point:[-43,-3.6],yaw:.537,distance:5.7,pitch:.164,phase:1.04,run:1})
add('fireflies',{c:1,point:[-279,147],time:602,distance:6.283,pitch:.216})
add('twinkle',{c:3,point:[-193,173],time:624,yaw:-.592,distance:7,pitch:.077})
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
 add('dress-'+set,{...base,gear,panel:'Bags',item:chest})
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
add('materials',{panel:'Bags',page:2,item:'wax',heroState:{inventory:Object.fromEntries(Object.keys(items).filter(id=>items[id].material).map((id,i)=>[id,i+1]))}})
for(const [i,id] of ['postbag','rollpack','leafbag','creel','brocade','vaultcase'].entries()){
 add('porter'+i,{c:i%4,world:false,point:[0,-28],distance:3.861,yaw:.29,pitch:.19,gear:{bag:id}})
}
add('fishers',{c:3,world:false,point:[-29,-5],pitch:.266,age:1.074,distance:7.43,yaw:1.24,setup:({add,place,join,send},p)=>{
 const ally=add('Ysra',2);place(ally,{x:-29.3,z:-7.68});join(p,ally)
 send(p,'gather',{index:6});send(ally,'gather',{index:6})
}})
add('fishing',{c:3,point:[-29,-5],yaw:1.7,distance:7.6,pitch:.29,setup:({send},p)=>({cast:()=>send(p,'gather',{index:6})})})
add('smith',{npc:'tor',point:[2,8],distance:4.9})
for(const [name,c,slot,age] of [
 ['oathchain',0,2,.217],['sunrise',0,4,.48],['prism',1,1,.33],['horizon',1,3,.46],
 ['lily',2,1,.29],['roots',2,3,.37],['fork',3,1,.16],['storm',3,4,.18],['hawk',3,5,.25]
]){
 add(name,{c,style:c===3?1:0,world:false,point:[0,-28],age,gear:{weapon:'star'+c},distance:6.1,pitch:.27,
  setup:({realm,mob,send},p)=>{
   const target=mob('guard',1.45,-35.2)
   mob('wolf',4.2,-34.2);mob('boar',-1.5,-35.9)
   target.marks.set(p.id,{count:3,time:6})
   return {target,cast:()=>{
    send(p,'cast',{slot,target:target.id})
    if(slot===4||slot===5)realm.tick(.05)
   }}
  }
 })
}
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
   grant(realm,p,'petals',6);grant(realm,p,'corona',5)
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
    grant(realm,ally,'petals',6);grant(realm,ally,['corona','honey','tailwind','bark'][i],8)
    targets.push(ally)
   }
   grant(realm,p,'brine',125);grant(realm,p,'corona',5)
   if(name==='dense')for(const who of [p,...targets]) for(const buff of ['honey','brine','stew','frost','tailwind','corona','bleed','chill','silence','survey','seed'])grant(realm,who,buff,28)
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
add('gearlook',{item:'rosenhead',gear:{chest:'rosenchest'},heroState:{inventory:{rosenhead:1}},panel:'Bags',world:false,c:0})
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
 ['crownfast',49,-380,.12,.099,9.3],['court',49,-442,0,.112,8.35],['rosemarket',54,-432,.443,.136,8.6],
 ['rosebooth',60,-438,-1.936,.143,4.421],['silktrade',450,-18,-1.842,.237,4.74],
 ['spicebooth',437.6,13.4,1.187,.284,4.463],['fruitstand',4.56,-1.32,-1.791,.217,4.22],
 ['reedstand',19.66,433,-1.674,.224,3.713],['inkstand',41,-418.7,1.234,.182,4.318],
 ['teas',-451,-121,1.203,.143,4.421],['bees',-437.62,-104,-1.331,.182,4.051],
 ['stage',418,323,.117,.081,8.35],['shipwright',-3,444,2.973,.158,7.663],
 ['redcedar',-403,325,.188,.053,6.073],['wherry',37,441,2.8,.184,5.668],
 ['silkroad',445,19,.113,.161,8.17],['reedgate',15,418,-3.11,.107,9.79],
 ['eastgate',70,-446,1.56,.116,8.181],['wealdgate',-446,-142,-3.065,.096,9.037],
 ['courtwatch',49,-457,.464,.03,4.528],['bee',-192,15,-.393,.179,7.154],
 ['rampart',31.5,-420,-3.02,-.067,8.65],['ramparttop',31.5,-408.25,1.56,.172,8.3],
 ['peals',22.65,-408.95,2.139,.183,4.27],['lookout',66,-408.5,.231,.293,8.41],
 ['treesteps',-479.75,-103,-3.097,.01,8.6],['upperwood',-479.5,-89,2.72,.076,5.8],
 ['toy',-479.5,-86.34,2.101,.287,3.8],['nest',-428.19,-77.5,-2.088,.124,4.87],
 ['windstair',-438,-77.5,-1.58,-.06,9.33],['tea',446,33.9,-1.483,.04,8.8],
 ['teagarden',464.5,32.45,-1.612,.179,7.55],['smallmoon',470.33,32.86,-2.31,.293,4.15],
 ['wallwalk',9,-446,1.56,.126,9],['gardens',70,-476,-1.58,.121,7.8],
 ['arbor',-447,-90,-.391,.1,8.2],['treetown',-446,-112,-1.31,.068,8.85],
 ['leafmarket',-458,-119,1.146,.146,6.5],
 ['sunspun',445,48,.025,.146,8.76],['silk',446,1,-.604,.099,7.7],['bazaar',436,-4,1.191,.191,7.97],
 ['lionglass',416,340,.71],['foxrun',-410,339,-.267],['reedwake',15,434,2.597],
 ['inside',-11.3,-5.7,1.98,.318,6.41],['loom',10.8,22.9,1.16,.428,5.78],
 ['tavern',23,-462,1.07,.229,5.69],['library',-15.94,-16.23,-.771,.541,6.6],['hall',49,-471,.26,.259,7.08],
 ['baths',426,-28,1.214,.238,7.1],['cottage',-12.5,11,1.235,.262,6.1],
 ['roomout',-6.1,-5.7,1.418,.113,6.8],['streetgate',0,44,.12,.187,8.3]
])add(name,{world:false,c:2,point:[x,z],yaw,pitch,distance})
for(const [name,x,z,yaw,pitch=.21,distance=6.75] of [
 ['evening',23,-462,1.07,.229,5.69],['candle',-12.5,11,1.235,.262,6.1],
 ['inkwell',-15.94,-16.23,-.771,.35,5.6],['curfew',49,-471,.26,.259,7.08],
 ['gatehouse',49,-380,.12,.099,9.3],['duskmarket',54,-432,.443,.136,8.6],
 ['lanternroad',445,19,.113,.161,8.17],['afterhours',0,8,-.138,.19,7.2],
 ['reednight',15,434,2.597],['moonpier',-446,-112,-1.31,.068,8.85]
])add(name,{world:false,c:2,point:[x,z],yaw,pitch,distance,time:599})
// Keep a selection of occupied streets at player height for the release
// guide. F10 hides the same interface players can hide on the live realm.
const outfitFor=(set,weapon)=>({...Object.fromEntries(['head','shirt','chest','pants','hands','feet'].map(slot=>[slot,set+slot])),weapon})
const journeys=[
 ['arrival','rosen',0,'rosepoint',[49,-380],.12,.071,8.48,'rosesteed',96],
 ['parade','rosen',0,'rosepoint',[54,-432],.44,.119,7.37,'rosesteed',108],
 ['watch','rosen',0,'rosepoint',[66,-408.5],.231,.266,7.38,'',82],
 ['oath','rosen',0,'rosepoint',[49,-471],.203,.239,6.39,'',599],
 ['shrike','briar',2,'capstaff',[-479.5,-89],2.72,.073,5.4,'',95],
 ['canopy','briar',2,'petalstaff',[-446,-112],-1.31,-.034,8.85,'palfrey',116],
 ['greenwood','briar',2,'petalstaff',[-446,-142],-3.065,.047,8.66,'palfrey',93],
 ['lanterns','silken',1,'planetwand',[445,19],.113,.122,7.841,'coursier',115],
 ['daybreak','silken',1,'planetwand',[445,48],.025,.105,8.76,'coursier',81],
 ['bazaarwalk','silken',1,'planetwand',[446,1],-.604,.052,6.57,'',97],
 ['spark','night',3,'royalbow',[418,323],.117,.067,7.49,'',116],
 ['harp','night',3,'royalbow',[23,-462],1.07,.229,5.69,'',599],
 ['marshlight','night',3,'royalbow',[-279,147],.537,.162,6.86,'nightbloom',605],
 ['unicorn','night',3,'royalbow',[-446,-142],2.13,.089,5.72,'nightbloom',604],
 ['campfire','vale',0,'rookpike',[-11.3,-5.7],1.98,.273,6.39,'',599],
 ['wharf','vale',3,'leafbow',[15,434],2.597,.195,6.31,'',139],
 ['wildflower','rosen',0,'rosepoint',[49,-380],2.25,.126,5.63,'rosesteed',96],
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
 ['lutra',3,'briar','finbow',2.92]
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
 ['guard',[49,-434],.045],['crossing',[-446,-137],-3.065],
 ['voyage',[445,19],.126],['orchard',[52,-381],-2.898],
 ['theatre',[418,323],.12],['travelers',[0,-28],3.16]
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
 ['runner',[49,-472],.81,.68,9.5],
 ['southgate',[47,-386],-.067,-.148,8.8],
 ['westwalk',[18,-409],2.981,.53,8.05],
 ['cottage-floor',[20,-417],1.26,.391,6.533]
])add(title,{point,yaw,pitch,distance,world:false,hidden:true,heroState:{lift}})
for(const [name,count,yaw] of [['vault',9,1.31],['eaves',22,1.26],['tiles',28,-.38]]){
 add(name,{point:[20,-408.85],heroState:{talents:Array(9).fill(0)},gear:{weapon:'star3'},c:3,world:false,hidden:true,
  yaw,pitch:.328,distance:6.533,setup:({send,tick},p)=>{
   for(let i=1;i<=count;i++){
    send(p,'move',{seq:i,x:0,z:-1,angle:Math.PI,jump:i===1})
    tick(.05)
   }
  }})
}
for(const [action,c,slot] of [['pin',3,0],['weave',1,0],['pike',0,0],['thorn',2,0],['ward',0,1],['mend',2,1],['latch',4,0],['foamshot',5,0],['heat',6,0],['pearl',5,1]]){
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
for(let c=4;c<=6;c++){
 for(const [tier,key] of ['starter','dawn','star'].entries()){
  add('arms'+c+tier,{c,style:+(c===5),hidden:true,world:false,point:[0,-28],yaw:2.69,pitch:.08,distance:3.29,gear:tier?{hands:'fists',feet:'wing',shirt:'tide',pants:'chausses',chest:'mail',weapon:tier===1?['knives','trident','maul'][c-4]:key+c}:{weapon:tier===1?['knives','trident','maul'][c-4]:key+c}})
 }
 add('calling'+c,{c,style:+(c===5),creation:c,world:false})
 add('lessons'+c,{c,world:false,panel:'Book',gear:{weapon:'star'+c}})
}
for(const [name,x,z,yaw] of [
 ['highchord',33,-624,.07],['wrenwood',-625,-158,1.52],['brasswell',633,-50,.03],
 ['crossroads',654,134,.06],['abbeyroad',32,-607,.11],['wrenmill',-638,-158,.88],
 ['forgewell',633,-68,-.54],['heights',-194,-594,1.77],['mantle',-645,-117,.62]
]){
 add(name,{c:4,gear:{weapon:'star4'},point:[x,z],yaw,pitch:.18,distance:8.33,hidden:true})
}
for(let i=0;i<8;i++){
 const c=[6,6,5,4,0,2,5,4][i],style=Number(i%2===0)
 const design={cut:16+i,beard:i===1?10:i===5?9:0,marks:9+i%3,skin:[5,4,6,3,1,1,1,8][i],hair:[3,4,7,9,5,6,10,7][i],iris:i,hide:false}
 add('hair'+i,{c,style,world:false,creation:c,customizing:true,design})
 add('stridefit'+i,{c,style,point:[0,-28],gear:{weapon:'star'+c,chest:i%3===0?'robe':'mail',feet:'wing',hands:'fists',pants:'chausses'},world:false,
  hidden:true,phase:i*Math.PI/4,run:1,yaw:i%3===0?1.27:2.63,distance:3.71,pitch:.116,heroState:{appearance:design}})
}
add('continent',{panel:'Map'})
add('abbeychart',{panel:'Map',point:[32,-642],zoom:3.1,mapx:-122,mapz:-586})
for(const [kind,c,x,z,yaw] of [['hourglass',6,646,-509,.36],['vespers',4,-384,-659,.23],['rootsong',5,-673,404,.29]]){
 add('danger-'+kind,{c,point:[x,z+6],gear:{weapon:'star'+c,feet:'wing',pants:'chausses',chest:'mail'},world:false,yaw,pitch:.467,distance:10.4,
   heroState:{level:18},setup:({mob,tick},p)=>{
    const target=mob(kind,x,z)
    target.next=0;target.threat.set(p.id,1)
    tick(.96)
    return {target}
   }})
}
const list=scenes
const missing=targets.filter(t=>!scenes.some(s=>s.name===t))
if(!list.length||missing.length)throw Error('Unknown gallery views: '+missing.join(' '))
mkdirSync('tmp',{recursive:true})
writeFileSync('tmp/scenes.json',JSON.stringify(list))
const exe=process.env.EVERCHIME_EXE||'target/debug/Everchime'+(process.platform==='win32'?'.exe':'')
const outcome=spawnSync(exe,['--gallery',...(process.argv.includes('--bench')?['--bench']:[])],{stdio:'inherit',windowsHide:true,env:{...process.env,EVERCHIME_TEST_SILENT:'1'}})
if(outcome.status!==0)throw outcome.error||new Error('Gallery failed '+outcome.status)
