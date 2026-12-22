import {towns,place} from './atlas.mjs'

// The same wall, gate and tower dimensions feed the fortress mesh,
// movement and sight checks. Gaps are measured between the jambs.
export const siege=[]
const stone=(kind,x,z,q,w,d,height)=>siege.push({kind,x:towns.rose.x+x,z:towns.rose.z+z,q,w,d,height})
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
 {kind:'belfry',...place('chord',0,-16),w:7.4,d:7.4,height:21,yaw:0},
 {kind:'canopy',...place('wren',-20,-6),w:7,d:7,height:28,yaw:1.55},
 {kind:'springhouse',...place('brass',12,22),w:6.4,d:6.4,height:9,yaw:-.77},
 {kind:'mother',...place('arbor',13,-6),w:9.1,d:8.6,height:27,yaw:-1.6},
 {kind:'canopy',...place('arbor',-27,26),w:7,d:6.7,height:21,yaw:.9},
 {kind:'canopy',...place('arbor',28,34),w:6.7,d:6.7,height:23,yaw:.26},
 {kind:'canopy',...place('arbor',-34,-26),w:6.7,d:6.7,height:22,yaw:.7},
 {kind:'baths',...place('silk',-18,-7),w:12,d:6,height:1.04,yaw:0},
 {kind:'obelisk',...place('silk',26,-8),w:4,d:4,height:14,yaw:0},
 {kind:'obelisk',...place('silk',-11,32),w:4,d:4,height:14,yaw:0},
 {kind:'obelisk',...place('silk',11,32),w:4,d:4,height:14,yaw:0},
 {kind:'obelisk',...place('lion',-24,5),w:4,d:4,height:11,yaw:0},
 {kind:'mother',...place('fox',3,16),w:8,d:8,height:26,yaw:1.47},
 {kind:'beacon',...place('reed',6,22),w:5.8,d:5.8,height:16,yaw:0},
 {kind:'rosewell',...place('rose',11,-11),w:6,d:6,height:1.1,yaw:0},
 {kind:'beacon',...place('sleet',15,-26),w:5.8,d:5.8,height:23,yaw:0},
 {kind:'belfry',...place('firn',24,-9),w:7.4,d:7.4,height:21,yaw:0}
]
