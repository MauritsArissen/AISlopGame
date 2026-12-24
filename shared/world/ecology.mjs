import {resources} from './foraging.mjs'
import {zone,ground,approachable,bridgeAt,inside,pathDistance,dist,settlements} from './terrain.mjs'
import {npcs,waystones,landmarks} from './sites.mjs'
import {encampments} from './encampments.mjs'
import {wilds,namedHunts} from './wilds.mjs'
import {indoors} from './rooms.mjs'
import {occupied} from './footprints.mjs'

import {highlandBeasts,highlandHunts,reachBeasts,reachHunts,inArena} from './highroads.mjs'
import {roamers,roamerBosses} from './roamers.mjs'
import {vaultBeasts,wardenTypes} from './mourners.mjs'
import {haunts,homesteads} from './lairs.mjs'
import {local} from './atlas.mjs'
import {chart,ink,rng,spatial,bounds,width,depth} from './geography.mjs'
export const beasts={
 ...roamers,
 ...reachBeasts,
 ...highlandBeasts,
 gander:['Tollgatherer goose',16,3,155,15,62,'hide'],
 reeve:['His Worship, Honk III',16,4,451,21,188,'hide'],
 crab:['Postbag snipper',17,2,91,11,45,'claw'],
 hermit:['Return to Sender',17,3,310,17,134,'claw'],
 fiddler:['Foamcrest fiddler',17,6,386,28,125,'claw'],
 ram:['Frostcurl ram',18,8,563,32,158,'horn'],
 flue:['Old Whistle',18,9,1190,38,371,'horn'],
 copperhorn:['Kiln ibex',18,8,570,34,153,'horn'],
 moth:['Sleeve moth',19,7,441,30,138,'scale'],
 couture:['Violet the Tailor',19,9,1225,38,398,'scale'],
 lanternfly:['Wickwing',19,6,372,26,118,'scale'],
 wolf:['Briar wolf',12,1,64,8,32,'fang'],boar:['Bristleback',13,2,98,11,45,'hide'],
 dire:['Duskfang',12,3,149,14,62,'hide'],shade:['Hollow chorister',14,4,205,18,80,'shard'],
 guard:['Ash sentinel',15,5,266,23,105,'shard'],alpha:['Old Copperjaw',13,4,380,21,175,'hide'],
 cantor:['The Voiceless',14,6,630,27,250,'shard'],king:['The Last Bellringer',15,8,1510,36,560,'core'],
 tusker:['Orchard tusker',13,3,155,15,62,'hide'],
 honey:['Honey thief',12,4,213,18,77,'fang'],
 warden:['Reedbound watch',15,6,364,27,118,'shard'],
 fenwolf:['Redfen hound',12,7,440,29,133,'hide'],
 rime:['Rime stalker',12,8,568,32,151,'hide'],
 echo:['Unquiet archivist',14,9,655,35,176,'shard'],
 slag:['Obsidian tusker',13,8,554,34,152,'hide'],
 glass:['Glass sentinel',15,10,768,39,190,'shard'],
 raider:['Lantern thief',15,5,275,22,96,'shard'],
 castaway:['Saltbound sailor',14,6,333,26,118,'shard'],
 dune:['Dune runner',12,5,268,22,98,'hide'],
 tide:['Tideback',13,6,374,27,121,'hide'],
 dusk:['Nightbloom prowler',12,8,521,31,151,'hide'],
 weaver:['Veil weaver',14,9,653,36,167,'shard'],
 ivory:['Ivory guard',15,10,816,42,198,'shard'],
 choir:['Drowned herald',14,11,931,45,210,'shard'],
 orchard:['Thornback the Bold',13,5,560,26,225,'hide'],
 redmast:['The Red Mast',15,8,1370,35,495,'shard'],
 index:['The Blind Index',14,10,1950,44,682,'shard'],
 crucible:['Hearth of Glass',15,11,2320,48,759,'core'],
 wickless:['The Wickless',14,7,965,31,376,'shard'],
 surf:['Keeper of the Shoal',13,7,1010,31,390,'hide'],
 thorn:['Star Eater',12,10,1790,43,650,'shard'],
 queen:['Ione, Queen of Salt',15,12,3260,56,1000,'core'],
 ...wilds
}
// Fights last long enough to build and spend a full charge. The youngest
// creatures gain the most, since a new hero already knows four abilities.
for(const beast of Object.values(beasts))beast[3]=Math.round(beast[3]*(1.42+.65*Math.max(0,5-beast[2])/4))
// The dead of Tollgrave are meant for a whole party. See mourners.mjs.
Object.assign(beasts,vaultBeasts)
export {wardenTypes}
export const skins={
 tusker:'boar',honey:'wolf',warden:'guard',fenwolf:'dire',rime:'dire',echo:'shade',slag:'boar',glass:'guard',
 raider:'guard',castaway:'shade',dune:'wolf',tide:'boar',dusk:'dire',weaver:'shade',ivory:'guard',choir:'cantor',
 orchard:'alpha',redmast:'king',index:'cantor',crucible:'king',wickless:'cantor',surf:'alpha',thorn:'dire',queen:'king'
}
export const bosses=['reeve','hermit','flue','couture','alpha','cantor','king','orchard','redmast','index','crucible','wickless','surf','thorn','queen',...namedHunts.map(a=>a[0]),...highlandHunts.map(a=>a[0]),...reachHunts.map(a=>a[0]),...roamerBosses]
// A named beast is an event. Alone it takes about half a minute early on and one
// to two minutes later, and a party of three needs a third of that.
// `node tools/bout.mjs` measures it.
for(const type of bosses){
 const beast=beasts[type],young=Math.max(0,8-beast[2])
 beast[3]=Math.round(beast[3]*(2.2-.09*young))
 beast[4]=Math.round(beast[4]*(1.6-.08*young))
}
export const spawns=[],camps=[]
const {sin,cos,hypot,floor}=Math
const safe=spatial([...waystones,...npcs],14)
const squares=spatial(settlements,t=>t.r+4)
const pins=spatial(landmarks,4)
const near=spatial([],18),dens=spatial([],66)
const rand=rng(126431)
function encounter(type,x,z,n,r,scatter=false){
 const boss=bosses.includes(type)
 const first=spawns.length
 const district=zone(x,z)
 let centre
 for(let i=0;i<n*(scatter?5:30)&&spawns.length<first+n;i++){
  const a=i*2.39996,d=i<n?r*Math.sqrt(i/n):r*(.58+(i%13)*.067)+.78+(i/n)*.16
  const p={type,x:x+sin(a)*d,z:z+cos(a)*d}
  if(!inside(p.x,p.z,7)||ground(p.x,p.z)<-.15||bridgeAt(p.x,p.z,2))continue
  if(!boss&&(inArena(p.x,p.z,20)||pathDistance(p.x,p.z)<(hypot(p.x,p.z)<102?5.3:10.1)))continue
  if(scatter&&zone(p.x,p.z)!==district)continue
  if(squares(p.x,p.z).some(q=>dist(q,p)<q.r+2)||indoors(p.x,p.z)||occupied(p.x,p.z,boss?2.45:1.55))continue
  if(safe(p.x,p.z).some(v=>dist(p,v)<12)||pins(p.x,p.z).some(v=>dist(p,v)<2.5))continue
  if(near(p.x,p.z).some(v=>dist(p,v)<(boss||bosses.includes(v.type)?16:5.2)))continue
  if(!approachable(p.x,p.z))continue
  spawns.push(p)
  near.insert(p)
  centre??=p
 }
 const count=spawns.length-first
 if(!count){
  if(!scatter)throw Error('Empty camp of '+type+' at '+x+', '+z)
  return false
 }
 const camp={type,x:centre.x,z:centre.z,count}
 camps.push(camp)
 dens.insert(camp)
 return true
}
// The northern hunt and the mill field introduce a single family each.
// A detour west leads to Copperjaw. The kiln and abbey form the longer loop.
encounter('wolf',-6,-90,5,10)
encounter('boar',-9,90,5,10)
for(const [type,spot,x=0,z=0] of [
 ['alpha','grave',-9,9],['cantor','kilnGate'],['king','choir'],
 ['reeve','goose'],['hermit','letterbox',9,-5],['flue','springs',-8,6],['couture','laundry',4,8],
 ...['orchard','redmast','index','crucible','wickless','surf','thorn','queen'].map(id=>[id,id])
])encounter(type,...local(spot,x,z),1,6)
for(const [type,x,z] of [...namedHunts,...highlandHunts,...reachHunts])encounter(type,x,z,1,7)

for(const [type,x,z] of haunts)if(bosses.includes(type))encounter(type,x,z,1,6)

// These dens are the first sights on each quest circuit. Reserve them
// before filling remote country so the objectives stay close together.
for(const [type,spot,x,z] of [
 ['wolf','haven',26,-83],['wolf','haven',-26,-85],['boar','mill',26,37],['boar','mill',-38,58],
 ['dire','grave',20,27],['dire','grave',-25,5],['dire','ferry',-20,24],
 ['shade','haven',82,-36],['shade','kilnGate',-32,14],['shade','scholar',-24,20],
 ['guard','kilnGate',-18,24],['guard','scholar',42,-7],['guard','choir',24,27],
 ['gander','penny',-34,-39],['gander','goose',29,28],['crab','letterbox',-35,-7],['crab','rookery',-37,-30],
 ['ram','kettle',-26,33],['ram','springs',24,23],['moth','laundry',-28,8],['moth','moss',-38,29],
 ['tusker','cross',-38,27],['honey','orchard',46,-14],['warden','marsh',44,-29],['fenwolf','redmast',31,23],
 ['rime','frost',-34,-39],['echo','index',-22,27],['slag','kiln',44,-18],['glass','crucible',-34,20],
 ['raider','lantern',26,-42],['castaway','wickless',31,23],['dune','tide',-36,23],['tide','surf',31,-24],
 ['dusk','veil',-36,38],['weaver','thorn',-4,-35],['ivory','crown',-34,39],['choir','queen',27,-28],
 ['fisher','reed',39,28],['doe','rose',-76,24],['stag','rose',52,62],['vixen','rose',-32,-79],
 ['plume','feathers',41,13],['lancer','garrison',-29,-31],['marten','arbor',-49,-53],['silverfox','fox',48,-27],
 ['hart','bark',42,-16],['silkback','dream',-25,39],['vine','dream',49,24],['sunbird','silk',-57,39],
 ['dung','silk',42,51],['lapis','brass',-39,25],['krait','dial',-37,34],['mirage','dunealtar',-28,-23],
 ['chough','chord',-37,34],['lanternhart','chapel',32,20],['whisk','wren',-35,28],['widow','bark',-28,17],
 ['emberasp','brass',-32,-43],['bronzeax','diadem',-39,22],['ermine','sleet',-44,32],
 ['brash','northBeacon',28,23],['boreal','fort',35,-15],['petrel','firn',-31,31]
])encounter(type,...local(spot,x,z),5,15,true)
// The larger residents keep company. So does whoever moved into the ruins.
for(const [type,x,z] of haunts)if(!bosses.includes(type))encounter(type,x,z,4,11,true)

// The landscape dictates the long arcs. A change of prey hints when a
// traveller has crossed a saddle into more dangerous country. Each group
// has a home, a patch of open land between neighbours and a safe bypass.
function population(x,z,id){
 const [u,v]=ink(x,z)
 switch(id){
  case 1:return ['dire','wolf','dire','tunnelrat','wolf']
  case 2:return ['shade','guard','squire','bramble']
  case 3:return ['wolf','boar','spinner','tunnelrat','wolf']
  case 4:return v>675?['shade','guard','dire','squire']:['guard','raider','cutpurse','bramble']
  case 5:return v>813?['boar','crab','crab','spinner']:['wolf','boar','tunnelrat','spinner']
  case 6:return u>1340?['gander','tusker','honey','spinner','bison']:['honey','tusker','bison','cutpurse','bramble']
  case 7:return ['fenwolf','warden','lanternfly','gill','snapper','howler','snapper']
  case 8:return u>459?['ram','echo','rime','ogre','grizzle']:['echo','rime','grizzle','ogre']
  case 9:return ['slag','glass','copperhorn','ashbear','clinker']
  case 10:return ['raider','castaway','lanternfly','cutpurse','gill']
  case 11:return u>1380?['tide','fiddler','dune','ridge','gill']:['fisher','gill','fisher','fiddler','ridge']
  case 12:return ['weaver','dusk','moth','gloam','ogre','gloam']
  case 13:return ['choir','ivory','oarsman','deepgill','choir']
  case 14:
   if(u<372&&v<670)return ['chough','lanternhart','cairn','chough','doe','mireogre']
   return v>665?['doe','stag','vixen','lanternhart','cairn','mireogre']:['lancer','vixen','plume','stag','doe','jungle']
  case 15:
   if(v>727&&u>1112)return ['moth','dusk','fisher','gloam']
   if(v>654&&u<1112)return ['hart','vine','silkback','widow','rootkin','goldspinner']
   if(v<438)return ['silverfox','whisk','marten','hart','jungle']
   if(u<1075)return ['whisk','widow','marten','hart','vixen','jungle','rootkin']
   return ['silverfox','marten','vine','silkback','hart','goldspinner','rootkin']
  case 16:
   if(v<244)return ['lapis','bronzeax','krait','mirage','emberwing','sabre']
   return v>357?['dung','emberasp','krait','sunbird','mirage','sabre','basker']:['sunbird','dung','emberasp','bronzeax','basker','slatewing','sabre']
  case 17:
   if(u>785)return ['brash','ermine','boreal','muskox','snowlynx','hoarspinner']
   return u<377?['petrel','ermine','petrel','frostbark','floe','frostwing','frostogre']:['petrel','boreal','brash','muskox','floe','snowlynx','cairn','frostbark']
 }
}
for(let i=0;i<23500;i++){
 const x=bounds.west+rand()*width,z=bounds.north+rand()*depth
 if(hypot(x,z)<121||ground(x,z)<.06||pathDistance(x,z)<15||!approachable(x,z))continue
 if(dens(x,z).some(p=>hypot(p.x-x,p.z-z)<47)||homesteads.some(p=>hypot(p.x-x,p.z-z)<44))continue
 const id=zone(x,z),list=population(x,z,id)
 if(!list)continue
 encounter(list[floor(rand()*list.length)],x,z,3+floor(rand()*4),14+rand()*7,true)
}
export const nodes=resources(spawns)
export const scenery=encampments(camps,spawns,nodes)
