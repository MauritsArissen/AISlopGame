import {lodges,highlandHunts} from './highroads.mjs'
import {platforms} from './terraces.mjs'
import {provinces,newTowns,newRoads,newRidges,lakes,frontiers} from './provinces.mjs'
export const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n))
export const mix=(a,b,t)=>a+(b-a)*t
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
export function rng(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)

// The landscape and its roads are compiled once for the Rust client. The
// server evaluates the same functions directly wherever an action needs them.
export const limit=744, start={x:0,z:13}, water=-.48
const {abs,min,max,sin,cos,hypot,round,floor}=Math
// The floodplain meanders between the stone piers. Each bend has a flat
// tangent at both ends, keeping the channel centred under the crossing.
const bend=(t,a,b,d)=>t<=a||t>=b?0:d*sin(Math.PI*(t-a)/(b-a))**2
export const river=z=>-42-6*sin((z-3)*.06)-2*sin(z*.12)-42*smooth(102,292,z)
 +bend(z,-365,-270,-28)+bend(z,-270,-173,14)+bend(z,-173,-78,-17)
 +bend(z,3,118,-19)+bend(z,118,176,7)+bend(z,176,265,-12)+bend(z,265,366,24)
export const inlet=x=>99+7*cos(x*.08)+bend(x,-378,-198,21)+bend(x,-198,-104,-23)
 +bend(x,-104,0,26)+bend(x,0,153,29)+bend(x,153,230,-15)+bend(x,230,372,-26)
export const channel=z=>153+9*sin(z*.046)-6*cos(z*.021)
 +bend(z,-390,-236,30)+bend(z,-236,-92,24)+bend(z,-92,12,-16)
 +bend(z,12,175,29)+bend(z,175,268,16)+bend(z,268,371,-23)
export const zones=[
 ['Bellhaven',0,0,'#e6c982'],['Briarwood',-76,-20,'#9ddd69'],['Ember Rise',74,4,'#ff9947'],
 ['Hushmead',-10,-44,'#a9d05d'],['The Broken Choir',28,-87,'#c7abff'],['Gullwater',-5,66,'#79d9ff'],
 ['Amberfields',-205,19,'#ebc354'],['Redfen March',-217,-153,'#f99364'],
 ['Rimewatch',8,-229,'#b3d6fd'],['Cinder Scar',221,-183,'#f29577'],
 ['Lantern Strand',235,14,'#f9d27f'],['Tidecross Coast',18,178,'#5de3cf'],
 ['Veilgrove',-215,221,'#a9acfa'],['Crown of Salt',229,222,'#f7b19c'],
 ...provinces
]
export const grades=['Sanctuary','3–4','4–6','1–2','5–8','1–2','3–5','6–8','8–10','8–11','5–7','5–7','7–10','10–12','11–14','12–16','14–18']
// Follow the estuary, watersheds and saddles. A warped contour separates
// the orchard from the fen and the snow line from the dry volcanic slopes.
export function zone(x,z){
 if(z< -323+12*sin(x*.034)+9*cos(x*.068)-.34*max(0,abs(x)-274)-126*smooth(530,636,abs(x)))return 14
 if(x< -318+15*sin(z*.039)+8*cos(z*.083)||z>328+18*cos(x*.046)&&x<river(z))return 15
 if(x>316+14*cos(z*.043)+9*sin(z*.093)||z>316-14*sin(x*.035)&&x>channel(z))return 16
 const north=-111+17*sin(x*.034)+8*cos(x*.073)-11*sin((x+z)*.017)
 const west=-116+19*sin(z*.039)+8*cos(z*.083)
 const divide=113+19*cos(z*.043)+8*cos(z*.091)
 if(z>inlet(x))return x<river(z)?12:x>channel(z)+8*sin(z*.064)?13:11
 if(z<north)return x<west?7:x>divide?9:8
 if(x>channel(z)-15+12*sin(z*.071))return 10
 if(x<west)return z< -63+19*sin(x*.042)+9*cos(x*.093)?7:6
 if((x/27)**2+((z-3)/26)**2<1)return 0
 if(x<river(z)+3)return 1
 if(z< -60+9*sin(x*.061)-5*cos(x*.094))return 4
 if(x>39+9*sin(z*.057)+4*cos(z*.137)&&z<45+17*sin(x*.046))return 2
 return z>25+6*sin(x*.083)?5:3
}

// A bridge is a flat approach, an arched deck and two clear banks. x-axis
// crossings are east/west. Coordinates are integral for terrain sampling.
const eastWest=(at,z)=>({x:round(at(z)),z,alongZ:false})
const northSouth=x=>({x,z:round(inlet(x)),alongZ:true})
export const bridges=[
 ...[3,-78,-173,-270,176,265].map(z=>eastWest(river,z)),
 ...[12,-92,-236,175,268].map(z=>eastWest(channel,z)),
 ...[0,-198,230].map(northSouth),
 ...[-446,447].flatMap(z=>[eastWest(river,z),eastWest(channel,z)]),
 ...[-444,444,-628,649].map(northSouth),eastWest(river,-642),eastWest(channel,-642)
]
function localIndex(entries,extent){
 const map=new Map()
 for(const a of entries){
  const reach=extent(a)
  for(let i=floor((a.x-reach)/32);i<=floor((a.x+reach)/32);i++){
   for(let j=floor((a.z-reach)/32);j<=floor((a.z+reach)/32);j++){
    const k=i*1024+j
    if(!map.has(k))map.set(k,[])
    map.get(k).push(a)
   }
  }
 }
 const none=[]
 return (x,z)=>map.get(floor(x/32)*1024+floor(z/32))||none
}
const spans=localIndex(bridges,()=>45)
export function bridgeAt(x,z,extra=0){
 for(const b of spans(x,z)){
  if(abs(x-b.x)<(b.alongZ?2.59:10)+extra&&abs(z-b.z)<(b.alongZ?10:2.59)+extra)return b
 }
 return null
}
export const bridge=(x,z)=>!!bridgeAt(x,z)
export function deckHeight(d){
 return .21+1.28*cos(clamp(d,-10,10)*Math.PI/20)
}
const galleries=localIndex(platforms,a=>max(a.w,a.d)*.5+8)
export function platformAt(x,z,extra=0){
 for(const a of galleries(x,z)){
  if(abs(x-a.x)<=a.w*.5+extra&&abs(z-a.z)<=a.d*.5+extra)return a
 }
 return null
}
export function height(x,z){
 const b=bridgeAt(x,z)
 if(b)return deckHeight(b.alongZ?z-b.z:x-b.x)
 const a=platformAt(x,z)
 if(!a)return ground(x,z)
 const t=a.t
 return t.base+t.rise*(a.stairs?((x-t.ax)*t.dx+(z-t.az)*t.dz)/t.run:1)
}

// Places with a shared grade. A broad apron around each village blends it
// into the adjoining hills. Road junctions meet the edge of the square.
export const settlements=[
 {id:'haven',x:0,z:3,r:34,h:0},
 {id:'cross',x:-190,z:12,r:30,h:1.55},
 {id:'marsh',x:-210,z:-170,r:32,h:3.2},
 {id:'frost',x:20,z:-202,r:32,h:11.5},
 {id:'kiln',x:219,z:-203,r:32,h:9.6},
 {id:'lantern',x:229,z:12,r:32,h:1.55},
 {id:'tide',x:0,z:175,r:32,h:1.42},
 {id:'veil',x:-198,z:176,r:32,h:2.9},
 {id:'crown',x:230,z:175,r:32,h:3.7},
 {id:'penny',x:-154,z:-35,r:21,h:3.1},
 {id:'rookery',x:98,z:50,r:21,h:2.5},
 {id:'kettle',x:80,z:-252,r:21,h:13},
 {id:'moss',x:-280,z:147,r:23,h:3.8},
 ...newTowns,...lodges
]
export const landmarksGrades=[
 ...highlandHunts.map(([,x,z,h])=>({x,z,r:14,h,apron:24})),
 ...frontiers.filter(([id])=>!['garden','thimble','urn'].includes(id)).map(([,name,x,z,h])=>({x,z,r:10,h})),
 {x:-23,z:-21,r:5,h:0},{x:11,z:47,r:6,h:1.39},{x:0,z:29.9,r:8,h:0,apron:6},{x:-69,z:13,r:6,h:1},
 {x:14,z:-94,r:13,h:5.72},{x:79,z:-28,r:7,h:4.79},{x:-86,z:-40,r:6,h:2.4},
 {x:-285,z:-235,r:13,h:5},{x:21,z:-291,r:15,h:13},
 {x:278,z:-263,r:13,h:12},{x:274,z:-49,r:11,h:3},
 {x:92,z:260,r:13,h:2},{x:-249,z:265,r:14,h:5.7},
 {x:262,z:276,r:32,h:6.5},{x:-266,z:53,r:12,h:2}
]
// Outposts and hunting grounds use a level apron without town paving.
landmarksGrades.push({x:-126,z:-136,r:16,h:6},{x:193,z:-99,r:20,h:7},
 {x:23,z:265,r:14,h:3.2},{x:51,z:31,r:9,h:2.6},{x:-226,z:-30,r:11,h:2.6},
 {x:95,z:-155,r:12,h:9.6},{x:-260,z:214,r:10,h:5})
const apron=a=>a.apron??(a.id==='frost'||a.r>34?26:16)
const pads=localIndex([...settlements,...landmarksGrades],a=>a.r+apron(a))
export function paving(x,z){
 let p=0
 for(const town of pads(x,z))if(town.id)p=max(p,1-smooth(town.r-6,town.r,hypot(x-town.x,z-town.z)))
 return p
}
export function crag(x,z){
 const lava=smooth(35,68,x)*(1-smooth(88,135,x))*(1-smooth(11,60,z))
 const frost=smooth(-55,-95,z)*(1-smooth(65,153,abs(x)))
 const scar=smooth(100,205,x)*smooth(-56,-128,z)
 const border=smooth(limit-39,limit+14,max(abs(x),abs(z)))
 if(max(abs(x),abs(z))>300){
  const cell=zone(x,z)
  if(cell>=14)return max(border,cell===16?.235:.035)
 }
 return max(lava*.73,frost*.9,scar*.88,smooth(148,264,x)*smooth(153,260,z)*.56,border)
}
const pools=localIndex(lakes.map(([x,z,w,d])=>({x,z,w,d})),a=>max(a.w,a.d)+24)
export function shoreline(x,z){
 const mouth=abs(z-inlet(x))-smooth(260,331,abs(x))*(1-smooth(350,411,abs(x)))*14
 const wrinkle=sin(x*.25+z*.176)+.69*cos(z*.3-x*.232)
 const loch=min(hypot((x+247)*.71,(z+87)*1.17)-22,hypot(x+221,(z+79)*1.42)-10)+wrinkle
 const lagoon=min(hypot((x-76)*.8,z-220)-17,hypot((x-43)*.74,z-214)-7)+wrinkle*1.52
 const tarn=min(hypot(x+146,(z-248)*.64)-14,hypot((x+163)*.71,z-257)-7)+wrinkle
 const tidalPool=hypot(x-309,(z-132)*.841)-12+wrinkle*1.55
 const estuary=mouth+1.6*(1-smooth(4,17,min(abs(x+628),abs(x-649))))-min(9,abs(wrinkle*2.39))*smooth(13,49,min(abs(x+198),abs(x),abs(x-230),abs(abs(x)-444),abs(x+628),abs(x-649)))
 const west=abs(x-river(z))-bend(z,12,104,4.14)-bend(z,-262,-193,3.54)
 const east=abs(x-channel(z))-bend(z,-219,-114,7.11)-bend(z,22,148,5.56)
 let bank=min(west,east,estuary,loch,lagoon,tarn,tidalPool)
 for(const a of pools(x,z)){
  const s=min(a.w,a.d)
  bank=min(bank,(hypot((a.x-x)/a.w,(a.z-z)/a.d)-1)*s+5+wrinkle*1.41)
 }
 // Break the southern edge into a string of coves.
 if(z>460)bank=min(bank,508+9*sin(x*.047)+6*cos(x*.117)+5*cos(x*.022)-z+wrinkle)
 return bank
}
// Interlocking mountain spines leave gaps at named passes and river fords.
// Different widths and shoulder peaks keep the silhouettes asymmetric.
const spines=[
 [[-310,-59],[-273,-67],[-239,-59],[-205,-80],[-157,-76],[-119,-91]],
 [[-105,71],[-122,42],[-101,9],[-118,-34],[-108,-78],[-128,-109],[-101,-152],[-113,-202],[-87,-241],[-124,-317]],
 [[-89,-100],[-64,-112],[-6,-113],[29,-99],[58,-124],[95,-117],[134,-141]],
 [[105,-319],[111,-285],[137,-242],[110,-209],[125,-154],[115,-119],[132,-63],[118,-23]],
 [[28,-66],[36,-40],[33,-15],[47,6],[32,34]],
 [[183,-115],[214,-101],[247,-128],[289,-95],[320,-104]],
 [[-316,207],[-282,198],[-217,218],[-172,237],[-122,209],[-89,238]],
 [[-41,314],[-36,262],[-5,228],[-16,198]],
 [[132,327],[119,282],[141,219],[119,171],[91,145]],
 [[311,207],[285,220],[249,208],[221,242],[187,213]],
 ...newRidges
]
const ridges=[]
for(const [i,points] of spines.entries())for(let j=1;j<points.length;j++){
 const [a,b]=points[j-1],[u,v]=points[j],dx=u-a,dz=v-b
 const w=i===4?15:23+6*sin(j*3.1+i)
 ridges.push({a,b,dx,dz,x:(a+u)/2,z:(b+v)/2,r:max(abs(dx),abs(dz))/2+w+6,w,amplitude:i===4?14:i===7?16:27+7*cos(i+j),inv:1/(dx*dx+dz*dz)})
}
const ranges=localIndex(ridges,o=>o.r)
function relief(x,z){
 const group=ranges(x,z)
 if(!group.length)return 0
 const u=x+2.9*sin(z*.124+x*.052),v=z+2.6*cos(x*.144-z*.069)
 let y=0
 for(const a of group){
  const k=clamp(((u-a.a)*a.dx+(v-a.b)*a.dz)*a.inv,0,1)
  const d=hypot(u-a.a-k*a.dx,v-a.b-k*a.dz)
  if(d<a.w)y=max(y,a.amplitude*(1-smooth(0,a.w,d)))
 }
 if(!y)return 0
 return y*(.84+.16*cos(.169*x-.083*z)+.115*sin(.201*z+.123*x)+.064*cos(.474*x+.313*z))*smooth(5,16,pathDistance(x,z))
}
// Sample exactly the two triangles drawn by the client. A cached vertex
// avoids evaluating the ridge and road network on every movement step.
export function foothold(x,z){
 if(relief(x,z)>5.2&&!pads(x,z).some(a=>hypot(a.x-x,a.z-z)<a.r-1))return false
 const h=ground(x,z)
 for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])if(abs(ground(x+a,z+b)-h)>.74)return false
 return true
}
// A level triangle alone could be the top of an isolated rock. Require
// two paths several metres away on different headings before placing a
// resource or a creature. The route tests also check the entire graph.
export function approachable(x,z){
 if(!foothold(x,z))return false
 let routes=0
 for(let i=0;i<8;i++){
  const u=cos(i*Math.PI/4),v=sin(i*Math.PI/4)
  let k=1
  for(;k<=14;k++){
   const a=x+k*u,b=z+k*v
   if(steep(a,b)||ground(a,b)<=water||abs(ground(a,b)-ground(a-u,b-v))>.83)break
  }
  if(k===15&&++routes===2)return true
 }
 return false
}
const margin=limit+60,span=margin*2+1,cache=new Float32Array(span*span).fill(NaN)
function vertex(x,z){
 const k=(z+margin)*span+x+margin
 if(abs(x)>margin||abs(z)>margin)return rawHeight(x,z)
 if(Number.isNaN(cache[k]))cache[k]=rawHeight(x,z)
 return cache[k]
}
export function ground(x,z){
 const a=floor(x),b=floor(z),u=x-a,v=z-b
 const low=vertex(a,b)
 if(!u&&!v)return low
 return low*(1-max(u,v))+vertex(a+1,b+1)*min(u,v)+(u>v?vertex(a+1,b)*(u-v):vertex(a,b+1)*(v-u))
}
// Gradient of the exact triangle under the feet. A component-wise
// speed limit alone would allow climbing a steep diagonal by zigzagging.
export const maxGrade=.94
export function steep(x,z){
 if(bridgeAt(x,z)||platformAt(x,z))return false
 const a=floor(x),b=floor(z),low=vertex(a,b),high=vertex(a+1,b+1)
 const side=x-a>z-b?vertex(a+1,b):vertex(a,b+1)
 return (side-low)**2+(high-side)**2>maxGrade**2
}
function rawHeight(x,z){
 const r=hypot(x,z),edge=max(abs(x),abs(z))
 const hills=smooth(18,50,r)*(.7+.9*cos(x*.115)+1.2*sin(z*.127)+.65*sin(z*.17+x*.096))
 const border=12*smooth(limit-36,limit+12,edge)+21*smooth(limit+2,limit+39,edge)
 const ridge=4*smooth(25,65,x)*(1-smooth(90,145,x))+4*smooth(-47,-86,z)
 const highland=smooth(-96,-196,z)*(2+(1-smooth(87,160,abs(x)))*5+smooth(148,222,x)*3)
 const wild=smooth(86,144,r)*(1.2+1.6*cos(x*.046+z*.018)+1.73*sin(z*.048-x*.026)+.51*sin(x*.19+z*.15))
 const bluffs=3*smooth(188,241,z)+4*smooth(204,292,-z)*(1+sin(x*.037))
 const bank=shoreline(x,z)
 let base=hills+ridge+border+highland+wild+bluffs
 if(edge>296){
  const belt=smooth(296,372,edge)
  const folded=1.94*sin(x*.042+z*.014)+2.23*cos(z*.059-x*.022)+.58*sin(x*.13+z*.119)
  const north=5.1*smooth(294,401,-z)
  const desert=smooth(304,392,x)
  const wave=2.34*sin(x*.094+z*.053+sin(z*.054))*desert
  const mesa=smooth(.52,.92,sin(z*.035)*cos(x*.039))*smooth(6,23,pathDistance(x,z))*desert
  base=mix(base,4.7+border+folded+north+wave+mesa*14+hills*.47,belt)
 }
 let levels=0,total=1
 let dry=min(max(-.15,base+relief(x,z)),.22+max(0,bank-7)*.64)
 for(const a of pads(x,z)){
  const d=hypot(x-a.x,z-a.z)
  if(d<a.r+apron(a)){
   if(d<=a.r){dry=a.h;total=1;break}
   const strength=smooth(a.r,a.r+apron(a),d)
   const weight=(1-strength)/strength
   levels+=weight*a.h
   total+=weight
  }
 }
 if(total>1)dry=(dry+levels)/total
 for(const b of spans(x,z)){
  const d=hypot(x-b.x,z-b.z)
  if(d<45){
   const approach=min(dry,.16+max(0,d-11)*.49)
   dry=mix(mix(.16,approach,smooth(11,14,d)),dry,smooth(31,45,d))
  }
 }
 return mix(-1.35,dry,smooth(4.5,9,bank))
}

export const roads=[
 [[0,77],[0,30],[0,3],[0,-25],[-3,-39],[1,-56],[14,-70],[14,-94]],
 [[-90,-20],[-77,-8],[-62,3],[0,3],[29,3],[51,8],[66,0],[84,-21]],
 [[-2,-38],[21,-41],[46,-36],[68,-29],[72,-19],[84,-21]],
 [[-76,-6],[-84,14],[-77,42],[-79,52],[-75,63]],
 [[0,33],[15,39],[19,49],[28,69]],
 // The three coastal crossings and roads along each bank.
 [[0,77],[0,125],[-6,137],[-7,148],[0,175],[18,203],[7,236],[22,265],[84,265],[107,268],[126,268],[139,268],[184,268],[198,259],[214,260],[230,268],[262,276]],
 [[-190,12],[-185,33],[-176,46],[-198,70],[-198,118],[-204,132],[-205,142],[-198,152],[-198,176],[-218,196],[-222,210],[-231,244],[-249,265]],
 [[229,12],[220,46],[230,73],[230,120],[238,137],[235,145],[229,155],[230,175],[214,210],[230,240],[230,268]],
 [[-249,265],[-184,289],[-137,293],[-109,265],[-72,265],[-59,271],[-44,274],[-26,272],[5,265],[22,265]],
 [[-198,176],[-129,165],[-95,176],[-21,176],[0,175],[33,163],[52,164],[70,174],[87,179],[102,175],[126,175],[174,175],[189,180],[205,179],[230,175],[258,175],[271,191],[288,237],[262,276]],
 [[0,77],[-19,67],[-28,37],[-26,3]],
 [[0,77],[54,59],[82,61],[121,33],[126,12]],
 // The old ferry road, Amberfields and the marsh.
 [[-77,-8],[-121,12],[-132,18],[-146,21],[-166,17],[-190,12],[-215,15],[-245,27],[-266,53],[-287,66],[-300,50]],
 [[-190,12],[-195,-29],[-172,-67],[-190,-103],[-190,-148],[-197,-165],[-210,-170],[-235,-174],[-254,-186],[-285,-235]],
 [[-90,-20],[-97,-53],[-78,-78],[14,-78]],
 [[-78,-78],[-83,-113],[-121,-136],[-190,-148]],
 [[-210,-170],[-169,-173],[-148,-181],[-128,-184],[-108,-179],[-88,-173],[-21,-173],[-9,-169],[5,-173],[20,-202],[20,-228],[8,-241],[21,-273],[21,-291]],
 [[-254,-186],[-234,-237],[-170,-270],[-120,-264],[-70,-270],[21,-270]],
 // The high road to Rimewatch and the foundry passes.
 [[14,-94],[21,-124],[5,-148],[5,-173]],
 [[14,-78],[79,-92],[101,-85],[112,-85],[130,-92],[173,-92],[191,-92],[213,-75],[248,-60],[274,-49]],
 [[84,-21],[95,-56],[79,-92]],
 [[66,0],[98,12],[112,15],[133,12],[180,12],[194,7],[205,7],[229,12],[242,-1],[253,-24],[274,-49],[294,-10],[290,52]],
 [[229,12],[229,-24],[204,-36],[213,-75],[193,-107],[217,-141],[211,-155],[209,-170],[219,-203],[249,-235],[278,-263]],
 [[20,-202],[72,-181],[90,-214],[114,-236],[131,-236],[183,-236],[199,-225],[230,-225],[230,-211],[219,-203]],
 [[21,-273],[67,-298],[114,-278],[114,-236]],
 [[-190,12],[-192,27],[-209,47],[-251,70],[-266,53]],
 [[-198,176],[-222,175],[-251,151],[-294,169],[-284,220],[-275,270],[-249,268]],
 [[0,175],[-21,177],[-35,217],[-24,244],[22,265]],
 // Village byways branch off the high roads, pass the square and rejoin.
 [[-121,12],[-143,-9],[-154,-35],[-172,-67]],
 [[82,61],[98,50],[106,28],[98,12]],
 [[67,-298],[84,-289],[85,-277],[80,-252],[90,-214]],
 [[-294,169],[-280,147],[-246,139],[-203,143],[-198,150]],
 [[51,8],[54,25],[51,31],[54,59]],
 [[-215,15],[-224,-9],[-226,-30],[-204,-41],[-195,-29]],
 ...newRoads
]
const segments=[]
for(const line of roads)for(let i=1;i<line.length;i++){
 const [a,b]=line[i-1],[c,d]=line[i],dx=c-a,dz=d-b
 segments.push({a,b,x:(a+c)*.5,z:(b+d)*.5,dx,dz,inv:1/(dx*dx+dz*dz)})
}
const lanes=localIndex(segments,s=>max(abs(s.dx),abs(s.dz))*.5+14)
export function pathDistance(x,z){
 let d=256
 for(const s of lanes(x,z)){
  const u=x-s.a,v=z-s.b
  const f=clamp((u*s.dx+v*s.dz)*s.inv,0,1)
  d=min(d,(u-s.dx*f)**2+(v-s.dz*f)**2)
 }
 d=Math.sqrt(d)
 for(const t of pads(x,z))if(t.id)d=min(d,hypot(x-t.x,z-t.z)-(t.id==='haven'?4.7:4))
 return d
}
