import {chart,clamp,smooth,arcs,distances,spatial} from './geography.mjs'
import {coastDistance} from './coasts.mjs'

const {cos,sin,abs,min,max,hypot}=Math
// Anchor both banks in the route data. The road, collision tests, map
// strokes and masonry all evaluate this single deck in local metres.
export const bridges=[]
function crossing(id,from,to,halfWidth,rise,base,stone=false){
 const [a,b]=from,[u,v]=to,length=hypot(u-a,v-b)
 const bridge={id,x:(a+u)*.5,z:(b+v)*.5,dx:(u-a)/length,dz:(v-b)/length,
  half:length*.5,halfWidth,rise,base:Math.round(base*128)/128,stone,alongZ:u===a}
 bridges.push(bridge)
 return bridge
}
export const archCount=b=>b.stone?(b.halfWidth>6?11:7):0
export function bridgePoint(b,along,across=0){
 return [b.x+b.dx*along-b.dz*across,b.z+b.dz*along+b.dx*across]
}
function plank(id,x,z,vertical=false){
 const a=vertical?0:10,b=vertical?10:0
 return crossing(id,[x-a,z-b],[x+a,z+b],2.59,1.28,.21)
}
export const ferryBridge=plank('The Ferry',-42,3)
export const birch=plank('Birch Steps',-49,-78)
export const millrace=plank('Millrace',-60,112)
export const ford=plank('Gooseford',-107,229)
export const fisher=plank('The Kipper',-134,294)
export const stoneSpan=crossing('The Northwind Viaduct',chart(1055,273),chart(1095,365),6.2,12.7,4.2,true)
export const sunSpan=crossing('The Lionway',chart(1313,383),chart(1369,348),5.6,8.35,3.8,true)
export const millFord=plank('The Flint',...chart(1361,787))
export const riverGate=plank('Staghorn',...chart(1100,524))
export const pilgrims=plank('The Pilgrim',...chart(1130,600))
export const foxFord=plank('Fox Crossing',...chart(1052,726))
export const roots=plank('The Low Bough',...chart(1089,850))
export const western=plank('Blue Mill',...chart(625,474))
export const vineyard=plank('The Vintage',...chart(661,579))
export const king=plank('Kingsroad',...chart(482,697),true)
export const hawk=plank('Hawk’s Rest',...chart(335,680),true)
export const snow=plank('The Blue Stair',...chart(560,163))
export const oasis=plank('The Cistern',...chart(1617,370),true)

const spans=spatial(bridges,b=>b.half+52)
export const nearbyBridges=spans
export function coordinates(b,x,z){
 return [(x-b.x)*b.dx+(z-b.z)*b.dz,(z-b.z)*b.dx-(x-b.x)*b.dz]
}
export function bridgeAt(x,z,extra=0){
 for(const b of spans(x,z)){
  if(abs((x-b.x)*b.dx+(z-b.z)*b.dz)<b.half+extra&&
     abs((z-b.z)*b.dx-(x-b.x)*b.dz)<b.halfWidth+extra)return b
 }
 return null
}
export const bridge=(x,z)=>!!bridgeAt(x,z)
export function deckHeight(d,b=ferryBridge){
 const t=clamp(d/b.half,-1,1)*Math.PI*.5
 return b.base+b.rise*cos(t)**(b.stone?2:1)
}

// The names in the walking atlas refer to these same water courses.
// Channels are straight underneath the piers and curve along the banks.
const reach=[[-111,-301],[-97,-239],[-58,-173],[-75,-134],[-49,-92],[-49,-65],[-39,-49],[-42,-13],[-42,16],[-59,53],[-46,78],[-60,100],[-60,124],[-76,166],[-106,209],[-107,242],[-134,269],[-134,321],[-170,382]]
export function river(z){
 for(let i=1;i<reach.length;i++){
  const [a,b]=reach[i-1],[u,v]=reach[i]
  if(z<=v)return a+(u-a)*smooth(b,v,z)
 }
 return reach.at(-1)[0]
}
function flow(points){
 const line=arcs(points.map(p=>chart(...p)),false,7)
 for(const p of line)for(const b of spans(p[0],p[1])){
  if(b.stone)continue
  const [along,across]=coordinates(b,...p)
  const k=1-smooth(5,19,abs(across))
  if(abs(along)>14||k===0)continue
  p[0]-=b.dx*along*k;p[1]-=b.dz*along*k
 }
 return line
}
export const streams=[
 Array.from({length:344},(_,i)=>[river(i*2-301),i*2-301]),
 flow([[1331,729],[1344,748],[1366,759],[1361,780],[1361,795],[1352,808],[1362,825],[1342,842],[1366,857],[1362,892],[1312,935]]),
 flow([[1176,389],[1141,423],[1125,449],[1086,477],[1100,515],[1100,533],[1110,558],[1130,591],[1130,609],[1143,619],[1138,655],[1098,676],[1068,690],[1052,717],[1052,735],[1072,759],[1112,788],[1108,816],[1089,840],[1089,862],[1094,891],[1085,924]]),
 flow([[633,388],[633,433],[612,450],[625,466],[625,485],[642,505],[636,546],[661,570],[661,590],[684,614],[654,647],[674,675],[688,709],[696,804]]),
 flow([[128,667],[208,681],[246,699],[290,688],[327,680],[343,680],[378,665],[409,675],[432,707],[473,697],[492,697],[524,711],[548,703],[604,731],[649,723],[687,741]]),
 flow([[519,138],[552,129],[560,153],[560,174],[542,186],[522,208],[510,239]]),
 flow([[1543,396],[1576,366],[1598,370],[1632,370],[1669,344],[1694,312]])
]
const stream=distances(streams,48)
export const lakes=[
 // Horizontal and vertical radii are in metres.
 [1490,669,51,43],[1331,729,56,36],[1556,832,35,23],[1418,812,37,48],
 [1274,754,53,70],[1176,389,45,51],[1008,740,51,43],[1180,595,42,38],
 [1213,483,46,43],[863,871,38,53],[778,595,60,74],[721,473,49,32],
 [545,582,57,79],[411,525,59,48],[270,640,44,67],[535,829,68,52],
 [231,787,52,36],[467,333,51,64],[521,137,37,41],[259,173,43,29],
 [828,181,48,38],[917,261,53,35],[1543,396,46,43],[1658,255,42,53],
 [1394,206,64,48],[1462,442,56,30],[1610,449,46,41],[1700,309,62,43],
 [1758,361,57,48]
].map(([u,v,w,d])=>[...chart(u,v),w,d])
// Windward bays and narrow spits break up the shore. The same radial
// profile places fishing banks and cuts the waterline in the terrain.
export function lakeRadius(i,a){
 const lobe=i%4
 const u=a+i*2.39
 return .826+(.11+.064*lobe)*cos(2*u)+.163*sin(3*a-i*.27)+.102*cos(5*u+.46*i)+.052*sin(7*a+.7*i)
}
const pools=spatial(lakes.map(([x,z,w,d],i)=>({x,z,w,d,i})),a=>max(a.w,a.d)*1.5+43)

// The causeway to the eastern shard lies just above the tide. It can be
// followed on foot. The two broad sounds retain clear open water.
export const causeway=flow([[1670,194],[1684,179],[1705,166],[1710,149]])
const spit=distances([causeway],28)
export function shoreline(x,z){
 let coast=coastDistance(x,z)
 if(x>282&&x<511&&z< -1420&&z> -1650)coast=max(coast,7.8-spit(x,z))
 if(coast< -10)return coast+7
 let bank=min(coast+7,stream(x,z))
 for(const a of pools(x,z)){
  const s=min(a.w,a.d)
  const u=(x-a.x)/a.w,v=(z-a.z)/a.d
  const d=(hypot(u,v)-lakeRadius(a.i,Math.atan2(u,v)))*s+7
  if(d<bank+5)bank=min(bank,d+1.84*sin(x*.13+z*.176)+1.28*cos(z*.31-x*.132)+.72*sin(z*.44+x*.16))
 }
 return bank
}
