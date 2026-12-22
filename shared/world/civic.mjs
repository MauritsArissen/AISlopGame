import {local} from './atlas.mjs'
// Street furnishings. Give each neighbourhood a few memorable groups of
// objects and leave the centre of every lane open, including by doorways.
import {settlements,ground,platformAt,pathDistance,dist} from './terrain.mjs'
import {rooms,indoors} from './rooms.mjs'
import {waystones,npcs,landmarks} from './sites.mjs'

const sizes={
 regatta:[7.11,2.38,4.81],playhouse:[9.86,3.376,7.77],woodcarver:[3.1,2.56,6.94],
 parterre:[4.82,1.21,1.247],jasmine:[1.37,1.34,2.07],palm:[1.58,1.49,6.82],
 mosslamp:[1.29,1.17,3.692],pennon:[.629,.582,5.17],courtlight:[.58,.58,4.12],
 bench:[2.64,.751,1.127],hanging:[10.35,.431,5.76],
 planter:[1.37,1.22,1.367],armour:[1.458,1.11,2.516],netrack:[3.168,1.331,2.107]
}
const {sin,cos,abs,round,ceil}=Math
const safe=[...waystones,...npcs,...landmarks,...rooms.map(r=>r.approach)]

export function dressStreets({solid,block,streetEdge}){
 const civic=[]
 function attempt(town,kind,x,z,q=0,shift=0){
  const [a,b,h]=sizes[kind],side=q%2!==0,w=side?b:a,d=side?a:b
  const p={town,kind,x,z,q,w,d,h}
  const grade=ground(x,z)
  function clear(x,z,w,d){
   const radius=kind==='palm'?1.68:.44
   for(let i=0;i<=ceil(w);i++)for(let j=0;j<=ceil(d);j++){
    const u=x+w*(i/ceil(w)-.5),v=z+d*(j/ceil(d)-.5)
    if(solid(u,v,.676)||indoors(u,v)||platformAt(u,v,1.16)||abs(ground(u,v)-grade)>.043)return false
    if(streetEdge(u,v)<radius||pathDistance(u,v)<2.887+radius)return false
    if(safe.some(o=>(o.x-u)**2+(o.z-v)**2<4.579))return false
   }
   return true
  }
  const spans=kind==='hanging'?[-4.948,4.948].map(s=>[x+(side?0:s),z+(side?s:0),.43,.43]):[[x,z,w,d]]
  if(spans.every(span=>clear(...span))){
   civic.push(p)
   for(const span of spans)block(...span,h,h<1.6||kind==='pennon'||kind==='hanging'||kind==='courtlight')
   return true
  }
  for(let i=0;i<shift;i++){
   const k=i*2.39996,a=.691+.145*i
   const u=round((x+a*sin(k))*4)/4,v=round((z+a*cos(k))*4)/4
   if(attempt(town,kind,u,v,q))return true
  }
  return false
 }
 function row(town,kind,coords,shift=7){
  for(const [x,z,q=0] of coords)attempt(town,kind,...local(town,x,z),q,shift)
 }

 row('sleet','armour',[[-12,23],[9,9,3],[16,-6,2]])
 row('sleet','mosslamp',[[-13,-7],[-5,12],[12,-24],[8,-13],[-29,11]])
 row('firn','hanging',[[0,21],[-25,0,1]])
 row('firn','netrack',[[-16,23],[-9,-16],[7,10,1]])
 row('chord','courtlight',[[-9,4],[9,4],[7,-5],[-7,-5]])
 row('chord','pennon',[[-19,-3],[19,-3]])
 row('wren','mosslamp',[[-7,6],[7,-6],[10,7],[-10,-8]])
 row('wren','planter',[[-16,7],[7,-12],[-7,12]])
 row('brass','palm',[[-11,4],[11,-4],[-6,-17],[7,16]])
 row('brass','jasmine',[[9,7],[-9,-3],[-20,9]])
 // In the March the Duke taxes the width of a garden. Every hedge is
 // five paces long and a good deal wider above the retaining wall.
 row('rose','hanging',[[0,29],[0,11],[-34,0,1],[32,0,1]],0)
 row('rose','parterre',[[-6,-11,1],[6,-11,1],[-13,-13],[-14,-6],[14,-5],[-12,6,2],
  [-13,14,2],[24,8,2],[32,9,2],[-7,32,1],[7,32,3],[-37,-30,1],
  [-31,-33,2],[-23,-31,2],[23,-31,2],[34,-30,2]])
 row('rose','armour',[[-3,-16],[3,-16],[-39,5,1],[39,5,3],[26,-10,2],[-9,-35],
  [9,-35]])
 row('rose','bench',[[-7,-7,1],[10,-6,2],[16,-10,3],[-15,-11,1],[-12,12],[25,10,2],
  [28,-30,2]])
 row('rose','courtlight',[[-9,-16],[9,-16],[-21,-6],[19,-5],[-28,5],[-6,7],
  [7,12],[20,5],[29,-5],[-16,19],[5,25],[-7,23],
  [-18,-31],[20,-31],[35,-27]])
 row('rose','pennon',[[-36,31,1],[36,31,3],[-11,-8,1],[15,-16,3],[-9,16],[8,15]])
 row('rose','planter',[[-11,-17],[11,-17],[-17,-19],[20,-22],[29,14],[-38,-6],
  [-23,16],[29,33],[-24,22]])
 row('arbor','hanging',[[0,-25],[0,15],[-24,0,1],[34,0,1]],0)
 row('arbor','mosslamp',[[-7,-27],[7,-28],[-5,-13],[-15,-10],[-29,-7],[-37,-2],
  [-7,-6],[29,-7],[21,-4],[-6,13],[6,12],[-11,7],
  [-8,29],[8,28],[34,19],[-29,18],[-4,36]])
 row('arbor','bench',[[-8,9,1],[7,18,3],[-12,-6],[21,-10,1],[33,-6,2],[-7,-23,1],
  [3,27,3]])
 row('arbor','planter',[[-12,12],[-20,14],[10,23],[5,-6],[-6,-17],[-18,-7],
  [23,7],[9,11],[8,-17],[24,-15]])
 row('arbor','jasmine',[[-18,-27],[11,-21],[-13,-13],[-8,16],[8,15],[-14,31],
  [33,24],[30,4]])
 row('silk','hanging',[[0,-32],[0,7],[0,28],[-31,0,1],[34,0,1]],0)
 row('silk','palm',[[-7,-36],[8,-35],[-7,-27],[8,-24],[-6,-16],[6,-16],
  [-8,-6],[-26,-8],[-23,7],[-8,15],[8,12],[-7,29],
  [6,25],[-10,38],[9,45],[34,10],[34,-10],[35,21],
  [19,23],[13,-7],[-35,19]],11)
 row('silk','bench',[[-7,-9,3],[-23,-13],[-14,-13],[5,16,3],[-8,7,1],[6,30,1],
  [16,-16],[23,-16]])
 row('silk','jasmine',[[13,-17],[16,-11],[6,-22],[-6,2],[-3,-17],[8,20],
  [-7,25],[17,33],[-17,13],[-31,10]])
 row('silk','planter',[[7,-11],[-12,-19],[-11,-25],[-34,15],[-26,28],[16,-19],
  [25,-19],[10,20],[24,8],[23,22]])

 row('lion','playhouse',[[2,-23]],5)
 row('lion','bench',[[0,-18,2],[4,-18,2],[-2,-15,2],[2,-15,2],[15,6,2]])
 row('lion','palm',[[-4,-20],[11,-21],[-5,5],[9,7],[9,21],[-11,19]])
 row('lion','hanging',[[0,21]],0)
 row('reed','regatta',[[-19,10],[20,5,2]],6)
 row('reed','netrack',[[-8,-6,1],[5,-21],[17,18,1],[-4,16,1]])
 row('reed','bench',[[9,5,2],[5,13,1],[-15,-4],[8,-13,2]])
 row('reed','hanging',[[0,-20],[18,0,1]],0)
 row('fox','woodcarver',[[7,-17],[-8,15,1]],9)
 row('fox','planter',[[-8,-12],[7,-5],[15,-3],[-7,8],[-6,-23]])
 row('fox','hanging',[[0,-12],[17,0,1]],0)
 row('fox','bench',[[-6,-6,1],[10,5,2],[-7,5,1],[7,-20,2]])

 // Cluster a light, a bench and a local plant beside a few occupied
 // workshops in the older districts. Keep the starter plaza spacious.
 for(const t of settlements){
  if(t.name)continue
  const sea=['tide','rookery','lantern'].includes(t.id)
  const woods=['veil','marsh','moss'].includes(t.id)
  const metal=['crown','kiln','frost','kettle'].includes(t.id)
  const kind=sea?'netrack':woods?'mosslamp':metal?'armour':'planter'
  const candidates=rooms.filter(r=>r.town===t.id&&dist(r,t)<t.r)
  for(const [j,r] of candidates.entries()){
   if(t.id==='haven'&&j<7)continue
   const s=(j%2?1:-1)*r.w*.416,q=r.q*1.570796327
   const nx=round(sin(q)),nz=round(cos(q))
   attempt(t.id,j%2?'bench':kind,r.approach.x+s*nz,r.approach.z-s*nx,r.q,6)
   if(t.id!=='haven')attempt(t.id,woods?'planter':j%3?'courtlight':'pennon',r.approach.x-s*nz+nx,r.approach.z+s*nx+nz,r.q,8)
  }
 }
 return civic
}
