// Yaw is a quarter turn from the front door facing south. A street
// beside a workshop is wide enough for a mounted visitor to turn.
import {newTowns} from './provinces.mjs'
const quarters={
 rose:[
  ['hall',0,-27,0,26,17,8,'court'],['inn',-26,-16,1,13,10,9,'tavern'],
  ['forge',28,-20,-1,14,10,8,'foundry'],['house',-21,13,0,11,9,8,'library'],
  ['house',-29,29,1,10,8,9,'home'],['house',25,24,-1,12,10,9,'tailor'],
  ['stall',15,8.75,3,5,3,9],['stall',16,16.5,3,5,3,9],
  ['stall',-12,26,1,5,3,8]
 ],
 arbor:[
  ['inn',-24,-15,1,13,10,8,'tavern'],['house',17,-17,0,11,9,8,'woodshop'],
  ['house',33,11,-1,10,8,8,'home'],['house',-15,21,2,11,9,9,'apothecary'],
  ['house',18,24,3,10,8,9,'tailor'],['house',-26,8,1,9,7,9,'home'],
  ['stall',-9,-10,1,5,3,8],['stall',12,7,-1,5,3,8]
 ],
 silk:[
  ['hall',20,-26,0,19,14,9,'observatory'],['inn',-24,20,1,13,10,9,'tavern'],
  ['forge',-19,-22,1,12,9,9,'lapidary'],['house',17,12,0,11,9,9,'tailor'],
  ['house',-33,-10,0,9,8,9,'home'],['house',27,28,2,11,8,9,'home'],
  ['stall',-12,10,1,5,3,8],['stall',-12,19,1,5,3,8],['stall',11,-12,3,5,3,9]
 ],
 fox:[
  ['inn',-13,-15,0,11,9,9,'tavern'],['house',15,-11,-1,11,8,9,'home'],
  ['house',-18,11,1,10,8,9,'woodshop'],['mill',11,18,2,8,8,9],['stall',8,8,2,5,3,8]
 ],
 lion:[
  ['house',-16,4,1,10,8,8,'library'],['inn',14,14,3,10,8,8,'tavern'],
  ['forge',-10,-17,0,10,8,9,'lapidary'],['house',18,-12,3,9,7,9,'home'],
  ['stall',7,-11,3,5,3,9]
 ],
 reed:[
  ['inn',-16,-11,1,12,9,8,'tavern'],['house',12,12,3,10,8,8,'home'],
  ['house',-12,16,2,10,8,8,'kitchen'],['house',18,-15,3,10,9,8,'woodshop'],
  ['stall',8,-7,3,5,3,8]
 ]
}
export const townBuildings=newTowns.flatMap(town=>quarters[town.id]
 .map(([kind,x,z,q,w,d,r,room])=>[kind,town.x+x,town.z+z,q,w,d,r,room]))

// Thirteen districts have grown around the first waystones. Keep the
// recognizable market, move the second row of houses back off the green
// and rotate each porch to face a lane.
const moves=[
 [12,11,13.4,10.6,2],
 [-19,13,-22.3,12.4,1],[-21,-5,-23.6,-6.8,1],[9.9,23,10.8,22.9,2],[-10,23.5,-10.7,22.7,2],
 [-18,23,-20.2,21,2],[20,16,22.8,16.9,3],[17,25,19.7,24.8,3],[18,-3,20,-4,3],
 [-181,0,-177,-1,-1],[-203,24,-208,27,1],[-181,23,-176,26,2],[-173,4,-168,8,3],
 [-218,-184,-223,-188,0],[-205,-181,-204,-189,0],[-218,-160,-222,-154,2],[-226,-164,-231,-165,1],
 [8,-203,3,-207,1],[31,-212,35,-218,3],[27,-190,31,-185,2],[38,-204,41,-202,3],
 [230,-196,236,-190,3],[210,-194,202,-189,1],[214,-215,207,-220,0],[206,-203,199,-205,1],
 [215,0,211,-4,1],[242,18,247,22,3],[237,-8,239,-10,0],[219,24,214,29,2],[247,7,250,6,3],
 [-12,166,-17,161,1],[-9,189,-14,195,1],[12,162,16,158,0],[16,185,20,189,3],
 [-211,163,-214,160,1],[-191,162,-185,157,0],[-189,187,-182,191,2],[-216,183,-219,188,1],
 [221,164,215,158,0],[237,165,242,157,0],[217,185,212,190,1],[239,187,245,191,2],
 [-165,-39,-166,-43,1],[-144,-39,-141,-42,3],[-166,-29,-166,-26,1],
 [89,44,86,47,1],[108,55,111,56,3],[89,36,90,35,0],
 [92,-253,95,-254,3],[68,-249,66,-248,1],[-277,136,-275,133,0],[-294,149,-294,154,2]
]
export function expandStreets(buildings){
 for(const [x,z,u,v,q] of moves){
  const b=buildings.find(a=>a[1]===x&&a[2]===z)
  b[1]=u;b[2]=v;b[3]=q
 }
 buildings.push(...townBuildings)
}

// The same wall, gate and tower dimensions feed the fortress mesh,
// movement and sight checks. Gaps are measured between the jambs.
export const siege=[]
const stone=(kind,x,z,q,w,d,height)=>siege.push({kind,x:49+x,z:-446+z,q,w,d,height})
for(const s of [-1,1]){
 stone('curtain',s*26.75,41,0,38.5,2.52,10)
 for(const k of [-1,1]){
  stone('curtain',s*46,k*24.25,s,33.5,2.52,10)
  stone('bastion',s*46,k*41,s,9.24,9.24,17)
  stone('gatepost',s*46,k*6.92,s,6,6,14)
 }
 stone('gatepost',s*7.08,41,0,6.42,6.42,16)
 stone('spire',s*18.1,-33,0,7.3,7.3,23)
 stone('portal',s*46,0,s,9.1,3.8,12)
}
stone('portal',0,41,0,9.1,4.1,14)
stone('curtain',0,-41,2,92,2.52,11.5)

// Purpose-built landmarks. The parent shape reserves its full footprint.
export const monuments=[
 {kind:'belfry',x:32,z:-658,w:7.4,d:7.4,height:21,yaw:0},
 {kind:'canopy',x:-658,z:-164,w:7,d:7,height:28,yaw:1.55},
 {kind:'springhouse',x:646,z:-46,w:6.4,d:6.4,height:9,yaw:-.77},
 {kind:'mother',x:-433,z:-118,w:9.1,d:8.6,height:27,yaw:-1.6},
 {kind:'canopy',x:-473,z:-86,w:7,d:6.7,height:21,yaw:.9},
 {kind:'canopy',x:-418,z:-78,w:6.7,d:6.7,height:23,yaw:.26},
 {kind:'canopy',x:-480,z:-138,w:6.7,d:6.7,height:22,yaw:.7},
 {kind:'baths',x:427,z:-13,w:12,d:6,height:1.04,yaw:0},
 {kind:'obelisk',x:471,z:-14,w:4,d:4,height:14,yaw:0},
 {kind:'obelisk',x:434,z:26,w:4,d:4,height:14,yaw:0},
 {kind:'obelisk',x:456,z:26,w:4,d:4,height:14,yaw:0},
 {kind:'obelisk',x:392,z:341,w:4,d:4,height:11,yaw:0},
 {kind:'mother',x:-406,z:351,w:8,d:8,height:26,yaw:1.47},
 {kind:'beacon',x:22,z:463,w:5.8,d:5.8,height:16,yaw:0},
 {kind:'rosewell',x:60,z:-457,w:6,d:6,height:1.1,yaw:0}
]
