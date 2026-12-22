import {zone,ground,foothold,bridgeAt,water,river,channel,shoreline,rng,limit,pathDistance,dist,settlements} from './terrain.mjs'
import {npcs,waystones,landmarks} from './sites.mjs'
import {encampments} from './encampments.mjs'
import {occupied} from './footprints.mjs'

export const beasts={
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
 queen:['Ione, Queen of Salt',15,12,3260,56,1000,'core']
}
export const skins={
 tusker:'boar',honey:'wolf',warden:'guard',fenwolf:'dire',rime:'dire',echo:'shade',slag:'boar',glass:'guard',
 raider:'guard',castaway:'shade',dune:'wolf',tide:'boar',dusk:'dire',weaver:'shade',ivory:'guard',choir:'cantor',
 orchard:'alpha',redmast:'king',index:'cantor',crucible:'king',wickless:'cantor',surf:'alpha',thorn:'dire',queen:'king'
}
export const bosses=['reeve','hermit','flue','couture','alpha','cantor','king','orchard','redmast','index','crucible','wickless','surf','thorn','queen']
export const spawns=[],camps=[]
const {sin,cos,hypot,abs,max}=Math
const safe=[...waystones,...npcs]
function encounter(type,x,z,n,r){
 const boss=bosses.includes(type)
 let count=0
 for(let i=0;i<n*30&&count<n;i++){
  const a=i*2.39996,d=i<n?r*Math.sqrt(i/n):r*(.58+(i%13)*.067)+.78+(i/n)*.16
  const p={type,x:x+sin(a)*d,z:z+cos(a)*d}
  if(!foothold(p.x,p.z)||settlements.some(q=>q.id!=='haven'&&dist(q,p)<q.r+2)||occupied(p.x,p.z,boss?2.45:1.55)||ground(p.x,p.z)<-.15||bridgeAt(p.x,p.z,2))continue
  if(safe.some(v=>dist(p,v)<11)||landmarks.some(v=>dist(p,v)<2.5))continue
  if(spawns.some(v=>dist(p,v)<(boss||bosses.includes(v.type)?5.45:3.72)))continue
  if(!boss&&beasts[type][2]>=3&&pathDistance(p.x,p.z)<3.05)continue
  spawns.push(p);count++
 }
 if(!count)throw Error('Empty camp at '+x+', '+z)
 camps.push({type,x,z,count})
}
const camp=encounter
camp('wolf',-6,-30,6,10);camp('wolf',16,-35,5,11);camp('wolf',-25,-46,5,14)
camp('boar',-10,39,7,13);camp('boar',32,16,5,9);camp('boar',-22,62,5,9)
camp('dire',-74,-14,7,14);camp('dire',-79,30,7,11);camp('alpha',-90,44,1,0)
camp('shade',45,-18,6,13);camp('shade',64,10,5,11);camp('shade',-12,-70,5,12)
camp('guard',68,-26,5,10);camp('guard',33,-79,6,14);camp('guard',-3,-82,4,9)
camp('cantor',72,-27,1,0);camp('king',14,-90,1,0)

// Each district has two ordinary populations and a named encounter. Their
// positions are hand-authored. The deterministic scatter only opens spacing.
const districts=[
 ['orchard',-266,53,'tusker',[[-143,26],[-175,48],[-215,-14],[-278,-26]],'honey',[[-139,-22],[-231,31],[-256,68],[-287,34]]],
 ['redmast',-285,-235,'warden',[[-144,-98],[-172,-151],[-258,-200],[-268,-254]],'fenwolf',[[-270,-129],[-140,-211],[-199,-236],[-234,-279]]],
 ['index',21,-291,'rime',[[-12,-126],[-23,-194],[58,-157],[-29,-251]],'echo',[[37,-225],[58,-270],[89,-206],[-15,-292]]],
 ['crucible',278,-263,'slag',[[129,-167],[183,-198],[238,-166],[287,-210]],'glass',[[209,-251],[258,-242],[270,-294],[181,-276]]],
 ['wickless',274,-49,'raider',[[204,34],[247,55],[272,-15],[303,21]],'castaway',[[196,-67],[224,-27],[250,-81],[278,-72]]],
 ['surf',92,260,'dune',[[45,143],[-40,142],[-19,218],[46,209]],'tide',[[24,240],[80,284],[112,249],[101,165]]],
 ['thorn',-249,265,'dusk',[[-153,152],[-222,136],[-258,187],[-179,205]],'weaver',[[-230,221],[-207,282],[-262,243],[-286,286]]],
 ['queen',262,276,'ivory',[[203,157],[269,169],[214,222],[184,287]],'choir',[[249,224],[293,254],[247,296],[198,248]]]
]
for(const [boss,x,z,a,first,b,second] of districts){
 camp(boss,x,z,1,1)
 for(const [type,spots] of [[a,first],[b,second]])for(const [sx,sz] of spots)camp(type,sx,sz,7,14)
}
for(const [type,x,z] of [['honey',-126,59],['dire',-84,65],['warden',-94,-195],['echo',-86,-281],['guard',100,-46],
 ['shade',114,31],['dune',111,127],['slag',73,-135],['rime',92,-305],['ivory',276,128],['dusk',-100,145],['fenwolf',-294,-92]]){
 camp(type,x,z,5,12)
}

// The new hamlets have a short loop through an ordinary camp and a
// separate named encounter, so a walk to the boss needn't pull the camp.
camp('gander',-185,-23,6,12);camp('gander',-193,-49,5,11);camp('reeve',-223,-36,1,1)
camp('crab',53,34,6,12);camp('crab',70,63,5,11);camp('hermit',90,83,1,1)
camp('fiddler',41,286,6,13);camp('fiddler',-9,261,5,11)
camp('ram',57,-232,5,13);camp('ram',114,-263,5,11);camp('flue',99,-157,1,1)
camp('copperhorn',186,-126,6,12);camp('copperhorn',255,-198,5,12)
camp('moth',-251,159,5,10);camp('moth',-297,178,5,11);camp('couture',-257,211,1,1)
camp('lanternfly',198,-76,5,10);camp('lanternfly',-142,-132,5,10)

export const nodes=[
 {kind:'bud',x:6,z:-20},{kind:'bud',x:-7,z:-21},{kind:'ore',x:16,z:-19},{kind:'ore',x:24,z:6},
 {kind:'bud',x:-8,z:28},{kind:'lily',x:-21,z:5},{kind:'fish',x:river(-5)+5.16,z:-5}
]

const rand=rng(7842)
const gatheringClearance=[...safe,...landmarks]
for(let i=0;i<1640;i++){
 const x=(rand()-.5)*(2*limit-40),z=(rand()-.5)*(2*limit-40)
 if(!foothold(x,z)||pathDistance(x,z)<3.15||ground(x,z)<-.04||occupied(x,z,2.4)||shoreline(x,z)<7.8)continue
 if(settlements.some(s=>hypot(s.x-x,s.z-z)<s.r+1))continue
 if(gatheringClearance.some(v=>hypot(x-v.x,z-v.z)<4)||nodes.some(v=>(v.x-x)**2+(v.z-z)**2<6.2**2))continue
 if(spawns.some(v=>(v.x-x)**2+(v.z-z)**2<3.6**2))continue
 const id=zone(x,z),rock=[2,4,8,9,13].includes(id)
 nodes.push({kind:rand()<(rock?.61:.18)?'ore':rand()<([7,12].includes(id)?.6:.28)?'lily':'bud',x,z})
}
// Both rivers support bank fishing. Leave a generous exclusion at every
// bridge so the school, its rings and the angler all fit outside the deck.
for(const course of [river,channel])for(let z=-313;z<312;z+=13)for(let side of [-1,1]){
 const x=course(z)+side*5.16,bank=x+side*4.05
 const n={kind:'fish',x,z}
 if(bridgeAt(x,z,4.2)||ground(x,z)>water-.22||ground(bank,z)<=water+.1||occupied(bank,z,1.3))continue
 if(!nodes.some(v=>dist(v,n)<3.9))nodes.push(n)
}

export const scenery=encampments(camps,spawns,nodes)
