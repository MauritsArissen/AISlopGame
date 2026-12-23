// Author an activity for each community and habitat. Search a small ring
// around that site for solid, level, dry ground beside the trails.
import {spatial,inside} from './geography.mjs'
import {platformAt,settlements,ground,foothold,pathDistance,bridgeAt,shoreline,dist,zone} from './terrain.mjs'
import {isPool} from '../catalog/harvest.mjs'
import {rooms,indoors} from './rooms.mjs'
import {npcs,waystones,landmarks} from './sites.mjs'
import {occupied,block,streetEdge} from './footprints.mjs'

import {inArena} from './highroads.mjs'
const footprints={
 hiveyard:[2.78,1.9], washing:[3.8,2.38], cookpot:[1.65,2.06], mailbox:[1.33,2.3],
 net:[3.04,2.32], tent:[3.93,3.8], pavise:[2.33,2.65], memorial:[1.79,4.78],
 jaws:[2.56,2.7], glass:[2.91,4.4], drums:[1.87,1.53], starcap:[2.44,2.47],
 rub:[2.56,3.71],earth:[3.46,1.8],bower:[3.06,3.74],hatch:[2.65,2.13],molt:[2.6,3.1],holt:[3.55,2.34],
 banner:[.42,5.64], hutch:[2.38,1.68], orchard:[2.68,1.54], cairn:[2.05,2.15]
}
const villages={
 sleet:['net','banner','cairn'],firn:['cairn','cookpot','mailbox'],
 chord:['memorial','pavise','banner'],wren:['starcap','washing','hutch'],brass:['glass','banner','cookpot'],
 rose:['banner','pavise','memorial'],arbor:['starcap','orchard','hiveyard'],
 silk:['mailbox','cookpot','drums'],fox:['hutch','orchard'],lion:['glass','banner'],reed:['net','net','mailbox'],
 cross:['hiveyard','orchard','hiveyard'],marsh:['drums','tent','pavise'],
 frost:['cairn','banner','memorial'],kiln:['glass','cookpot','drums'],
 lantern:['net','mailbox','banner'],tide:['net','cookpot','net'],
 veil:['starcap','memorial','starcap'],crown:['pavise','banner','cairn'],
 penny:['hutch','orchard'],rookery:['mailbox','net'],kettle:['cookpot','cairn'],moss:['washing','starcap']
}
const habitats={
 ermine:['earth'],boreal:['rub'],brash:['holt'],petrel:['bower'],
 highking:['rub','cairn','pavise'],whiteout:['bower','cairn','memorial'],sungold:['glass','banner','bower'],
 chough:['bower'],lanternhart:['rub','banner'],vespers:['memorial','bower','banner'],
 whisk:['earth'],widow:['hatch','starcap'],rootsong:['rub','starcap','memorial'],
 emberasp:['molt'],bronzeax:['hatch','glass'],hourglass:['glass','molt','pavise'],
 wolf:['jaws'],boar:['drums'],dire:['jaws'],alpha:['jaws','cairn'],
 guard:['tent','pavise'],king:['memorial','banner'],shade:['memorial'],cantor:['banner'],
 warden:['pavise','drums'],fenwolf:['jaws'],redmast:['tent','banner'],
 honey:['hiveyard'],tusker:['orchard'],orchard:['hiveyard','hutch'],
 echo:['memorial'],rime:['cairn'],index:['cairn','memorial'],
 slag:['glass'],glass:['tent'],crucible:['glass','pavise'],
 raider:['tent','cookpot'],castaway:['net'],wickless:['banner','tent'],
 dune:['jaws'],tide:['net'],surf:['net','memorial'],
 dusk:['starcap'],weaver:['starcap'],thorn:['memorial','starcap'],
 ivory:['pavise','tent'],choir:['memorial'],queen:['banner','pavise'],
 gander:['hutch'],reeve:['hutch','banner'],crab:['net'],hermit:['mailbox','net'],
 fiddler:['net'],ram:['cairn'],flue:['cookpot'],copperhorn:['glass'],
 doe:['rub'],stag:['rub'],vixen:['earth'],plume:['bower'],lancer:['bower','banner'],
 roe:['rub','orchard'],pretender:['bower','memorial'],
 marten:['earth'],silverfox:['earth'],hart:['rub'],silkback:['hatch'],vine:['molt'],
 mayor:['earth','mailbox'],memoria:['rub','starcap'],
 sunbird:['bower'],dung:['hatch'],lapis:['hatch'],krait:['molt'],mirage:['molt'],
 bailiff:['hatch','glass'],ouro:['molt','memorial'],fisher:['holt'],lutra:['holt','net'],
 moth:['starcap'],couture:['washing'],lanternfly:['memorial'],
 bramble:['hiveyard'],grizzle:['holt'],ashbear:['earth','rub'],floe:['holt'],ridge:['jaws'],gloam:['earth'],snowlynx:['earth'],jungle:['bower'],sabre:['jaws'],
 bison:['rub'],muskox:['rub'],snapper:['jaws'],basker:['jaws'],spinner:['hatch'],hoarspinner:['hatch'],goldspinner:['hatch','starcap'],
 tunnelrat:['cookpot'],cutpurse:['tent','cookpot'],howler:['tent','drums'],gill:['net'],deepgill:['net','drums'],
 ogre:['cookpot','drums'],mireogre:['cookpot','drums'],frostogre:['cookpot','tent'],squire:['memorial'],oarsman:['net','memorial'],
 cairn:['cairn'],clinker:['glass'],rootkin:['starcap'],frostbark:['cairn'],slatewing:['bower'],frostwing:['bower'],emberwing:['bower','glass'],
 // These residents already have a roof, or have fallen through one.
 matriarch:[],thaw:[],regent:[],thunder:[],grin:['jaws'],thimble:[],foreman:[],tatterqueen:[],brinejaw:[],ogrelord:[],halfgone:[],colossus:[],grandfather:[],valdrenoth:[]
}
const {sin,cos,abs}=Math
export function encampments(camps,spawns,nodes){
 const props=[]
 const nearNode=spatial(nodes,11),nearSpawn=spatial(spawns,7),nearProp=spatial([],10)
 const safe=[...waystones,...npcs,...landmarks,...rooms.map(r=>r.approach)]
 function build(origin,kinds,range,settled=false){
  for(const [j,kind] of kinds.entries()){
   const [w,h]=footprints[kind]
   const radius=w*.59
   for(let i=0;i<80;i++){
    const angle=(origin.x+3*origin.z)*.17+j*1.98+i*2.399963
    // A crowded village pushes its camps out past the last garden.
    const d=range*(.85+.049*(i%9)+(i>44?.32:0)),x=origin.x+d*sin(angle),z=origin.z+d*cos(angle)
    if(inArena(x,z,12+radius))continue
    const p={x,z}
    if(!inside(x,z,9)||Math.hypot(x,z)<32)continue
    if(!foothold(x,z)||ground(x,z)<.06||pathDistance(x,z)<radius+2.99||shoreline(x,z)<radius+8.8||bridgeAt(x,z,4.5))continue
    if(streetEdge(x,z)<radius+1||indoors(x,z)||platformAt(x,z,radius+2)||occupied(x,z,radius+1.28)||safe.some(v=>dist(v,p)<radius+3.1))continue
    if(nearNode(x,z).some(v=>dist(v,p)<radius+(isPool(v.kind)?7.31:2.68)))continue
    if(nearSpawn(x,z).some(v=>dist(v,p)<radius+3.02)||nearProp(x,z).some(v=>dist(v,p)<5.4+radius))continue
    if(!settled&&settlements.some(v=>dist(v,p)<v.r+2.1))continue
    if([[1,1],[-1,-1],[-1,1],[1,-1]].some(([u,v])=>abs(ground(x+u*w*.44,z+v*w*.44)-ground(x,z))>.43))continue
    props.push({kind,x,z,w,h,region:zone(x,z),yaw:Math.atan2(origin.x-x,origin.z-z),site:origin.id||origin.type})
    nearProp.insert(props.at(-1))
    block(x,z,w,w,h,true)
    break
   }
  }
 }
 for(const s of settlements)if(villages[s.id])build(s,villages[s.id],s.r*.56,true)
 for(const id of ['dell','tess','gull'])build(npcs.find(n=>n.id===id),['banner','tent','cookpot'],7.42)
 for(const camp of camps){
  if(!habitats[camp.type])throw Error('Missing habitat for '+camp.type)
  build(camp,habitats[camp.type],inArena(camp.x,camp.z)?16:camp.count===1?8:9.58)
 }
 return props
}
