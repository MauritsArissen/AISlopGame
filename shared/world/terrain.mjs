export const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n))
export const mix=(a,b,t)=>a+(b-a)*t
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
export function rng(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)

// The landscape and its roads are compiled once for the Rust client. The
// server evaluates the same functions directly wherever an action needs them.
export const limit=336, start={x:0,z:13}, water=-.48
const {abs,min,max,sin,cos,hypot,round,floor}=Math
export const river=z=>-42-6*sin((z-3)*.06)-2*sin(z*.12)-42*smooth(102,292,z)
export const inlet=x=>99+7*cos(x*.08)
export const channel=z=>153+9*sin(z*.046)-6*cos(z*.021)
export const zones=[
 ['Bellhaven',0,0,'#e6c982'],['Briarwood',-76,-20,'#9ddd69'],['Ember Rise',74,4,'#ff9947'],
 ['Hushmead',-10,-44,'#a9d05d'],['The Broken Choir',28,-87,'#c7abff'],['Gullwater',-5,66,'#79d9ff'],
 ['Amberfields',-205,19,'#ebc354'],['Redfen March',-217,-153,'#f99364'],
 ['Rimewatch',8,-229,'#b3d6fd'],['Cinder Scar',221,-183,'#f29577'],
 ['Lantern Strand',235,14,'#f9d27f'],['Tidecross Coast',18,178,'#5de3cf'],
 ['Veilgrove',-215,221,'#a9acfa'],['Crown of Salt',229,222,'#f7b19c']
]
export const grades=['Sanctuary','3–4','4–6','1–2','5–8','1–2','3–5','6–8','8–10','8–11','5–7','5–7','7–10','10–12']
export function zone(x,z){
 if(z>inlet(x))return x<river(z)?12:x>channel(z)?13:11
 if(z< -109+9*sin(x*.02))return x< -111?7:x>114?9:8
 if(x>channel(z)-19)return 10
 if(x< -112)return z< -60?7:6
 if(x*x+z*z<24*24)return 0
 return x<river(z)+3?1:x>39&&z>-60?2:z< -60?4:z>25?5:3
}

// A bridge is a flat approach, an arched deck and two clear banks. x-axis
// crossings are east/west. Coordinates are integral for terrain sampling.
const eastWest=(at,z)=>({x:round(at(z)),z,alongZ:false})
const northSouth=x=>({x,z:round(inlet(x)),alongZ:true})
export const bridges=[
 ...[3,-78,-173,-270,176,265].map(z=>eastWest(river,z)),
 ...[12,-92,-236,175,268].map(z=>eastWest(channel,z)),
 ...[0,-198,230].map(northSouth)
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
const spans=localIndex(bridges,()=>21)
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
export function height(x,z){
 const b=bridgeAt(x,z)
 return b?deckHeight(b.alongZ?z-b.z:x-b.x):ground(x,z)
}

// Places with a shared grade. A broad apron around each village blends it
// into the adjoining hills. Road junctions meet the edge of the square.
export const settlements=[
 {id:'haven',x:0,z:3,r:30,h:0},
 {id:'cross',x:-190,z:12,r:21,h:1.55},
 {id:'marsh',x:-210,z:-170,r:21,h:3.2},
 {id:'frost',x:20,z:-202,r:20,h:11.5},
 {id:'kiln',x:219,z:-203,r:19,h:9.6},
 {id:'lantern',x:229,z:12,r:23,h:1.55},
 {id:'tide',x:0,z:175,r:24,h:1.42},
 {id:'veil',x:-198,z:176,r:24,h:2.9},
 {id:'crown',x:230,z:175,r:18,h:3.7}
]
export const landmarksGrades=[
 {x:-23,z:-21,r:5,h:0},{x:11,z:47,r:6,h:1.39},{x:-69,z:13,r:6,h:1},
 {x:14,z:-94,r:13,h:5.72},{x:79,z:-28,r:7,h:4.79},{x:-86,z:-40,r:6,h:2.4},
 {x:-285,z:-235,r:13,h:5},{x:21,z:-291,r:15,h:13},
 {x:278,z:-263,r:13,h:12},{x:274,z:-49,r:11,h:3},
 {x:92,z:260,r:13,h:2},{x:-249,z:265,r:14,h:5.7},
 {x:262,z:276,r:18,h:6.5},{x:-266,z:53,r:12,h:2}
]
const pads=localIndex([...settlements,...landmarksGrades],a=>a.r+16)
export function paving(x,z){
 let p=0
 for(const town of pads(x,z))if(town.id)p=max(p,1-smooth(town.r-6,town.r,hypot(x-town.x,z-town.z)))
 return p
}
export function crag(x,z){
 const lava=smooth(35,68,x)*(1-smooth(88,135,x))*(1-smooth(11,60,z))
 const frost=smooth(-55,-95,z)*(1-smooth(65,153,abs(x)))
 const scar=smooth(100,205,x)*smooth(-56,-128,z)
 return max(lava*.73,frost*.9,scar*.88,smooth(148,264,x)*smooth(153,260,z)*.56,smooth(301,350,max(abs(x),abs(z))))
}
export function shoreline(x,z){
 const mouth=abs(z-inlet(x))-smooth(260,331,abs(x))*14
 const loch=hypot((x+247)*.72,(z+87)*1.1)-23+2*sin(x*.15+z*.08)
 const lagoon=hypot((x-76)*.8,z-220)-17+2*sin(z*.19)
 const tarn=hypot(x+146,(z-248)*.64)-14-cos(x*.29)*2
 return min(abs(x-river(z)),abs(x-channel(z)),mouth,loch,lagoon,tarn)
}
export function ground(x,z){
 const r=hypot(x,z),edge=max(abs(x),abs(z))
 const hills=smooth(18,50,r)*(.7+.9*cos(x*.115)+1.2*sin(z*.127)+.65*sin(z*.17+x*.096))
 const border=12*smooth(305,344,edge)+21*smooth(337,377,edge)
 const ridge=4*smooth(25,65,x)*(1-smooth(90,145,x))+4*smooth(-47,-86,z)
 const highland=smooth(-96,-196,z)*(2+(1-smooth(87,160,abs(x)))*5+smooth(148,222,x)*3)
 const wild=smooth(86,144,r)*(1.2+1.6*cos(x*.046+z*.018)+1.73*sin(z*.048-x*.026)+.51*sin(x*.19+z*.15))
 const bluffs=3*smooth(188,241,z)+4*smooth(204,292,-z)*(1+sin(x*.037))
 let dry=max(-.15,hills+ridge+border+highland+wild+bluffs)
 for(const a of pads(x,z)){
  const d=hypot(x-a.x,z-a.z)
  if(d<a.r+16)dry=mix(a.h,dry,smooth(a.r,a.r+16,d))
 }
 for(const b of spans(x,z)){
  const d=hypot(x-b.x,z-b.z)
  if(d<21)dry=mix(.16,dry,smooth(11,21,d))
 }
 return mix(-1.35,dry,smooth(4.5,10,shoreline(x,z)))
}

export const roads=[
 [[0,77],[0,30],[0,3],[0,-25],[-3,-39],[1,-56],[14,-70],[14,-94]],
 [[-90,-20],[-77,-8],[-62,3],[0,3],[29,3],[51,8],[66,0],[84,-21]],
 [[-2,-38],[21,-41],[46,-36],[68,-29],[72,-19],[84,-21]],
 [[-76,-6],[-84,14],[-77,42],[-57,56]],
 [[0,33],[15,39],[19,49],[28,69]],
 // The three coastal crossings and roads along each bank.
 [[0,77],[0,130],[0,175],[18,203],[7,236],[22,265],[84,265],[107,268],[230,268],[262,276]],
 [[-190,12],[-185,33],[-176,46],[-198,70],[-198,176],[-218,196],[-222,210],[-231,244],[-249,265]],
 [[229,12],[220,46],[230,73],[230,175],[214,210],[230,240],[230,268]],
 [[-249,265],[-184,289],[-137,293],[-109,265],[22,265]],
 [[-198,176],[-129,165],[-95,176],[-21,176],[0,175],[79,175],[102,175],[230,175],[258,175],[271,191],[288,237],[262,276]],
 [[0,77],[-19,67],[-28,37],[-26,3]],
 [[0,77],[54,59],[82,61],[121,33],[126,12]],
 // The old ferry road, Amberfields and the marsh.
 [[-77,-8],[-121,12],[-190,12],[-215,15],[-245,27],[-266,53],[-287,66],[-300,50]],
 [[-190,12],[-195,-29],[-172,-67],[-190,-103],[-190,-148],[-197,-165],[-210,-170],[-235,-174],[-254,-186],[-285,-235]],
 [[-90,-20],[-97,-53],[-78,-78],[14,-78]],
 [[-78,-78],[-83,-113],[-121,-136],[-190,-148]],
 [[-210,-170],[-169,-173],[5,-173],[20,-202],[20,-228],[8,-241],[21,-273],[21,-291]],
 [[-254,-186],[-234,-237],[-170,-270],[-120,-264],[-70,-270],[21,-270]],
 // The high road to Rimewatch and the foundry passes.
 [[14,-94],[21,-124],[5,-148],[5,-173]],
 [[14,-78],[79,-92],[191,-92],[213,-75],[248,-60],[274,-49]],
 [[84,-21],[95,-56],[79,-92]],
 [[66,0],[98,12],[229,12],[242,-1],[253,-24],[274,-49],[294,-10],[290,54]],
 [[229,12],[229,-24],[204,-36],[213,-75],[193,-107],[217,-141],[219,-203],[249,-235],[278,-263]],
 [[20,-202],[72,-181],[90,-214],[114,-236],[183,-236],[199,-225],[230,-225],[230,-211],[219,-203]],
 [[21,-273],[67,-298],[114,-278],[114,-236]],
 [[-190,12],[-192,27],[-209,47],[-251,70],[-266,53]],
 [[-198,176],[-222,175],[-251,151],[-294,169],[-284,220],[-275,270],[-249,268]],
 [[0,175],[-21,177],[-35,217],[-24,244],[22,265]]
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

