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
  for(const [x,z,q=0] of coords)attempt(town,kind,x,z,q,shift)
 }

 row('chord','courtlight',[[23,-638],[41,-638],[39,-647],[25,-647]])
 row('chord','pennon',[[13,-645],[51,-645]])
 row('wren','mosslamp',[[-645,-152],[-631,-164],[-628,-151],[-648,-166]])
 row('wren','planter',[[-654,-151],[-631,-170],[-645,-146]])
 row('brass','palm',[[623,-64],[645,-72],[628,-85],[641,-52]])
 row('brass','jasmine',[[643,-61],[625,-71],[614,-59]])
 // In the March the Duke taxes the width of a garden. Every hedge is
 // five paces long and a good deal wider above the retaining wall.
 row('rose','hanging',[[49,-417],[49,-435],[15,-446,1],[81,-446,1]],0)
 row('rose','parterre',[
  [43,-457,1],[55,-457,1],[36,-459],[35,-452],[63,-451],[37,-440,2],[36,-432,2],
  [73,-438,2],[81,-437,2],[42,-414,1],[56,-414,3],
  [12,-476,1],[18,-479,2],[26,-477,2],[72,-477,2],[83,-476,2]
 ])
 row('rose','armour',[[46,-462],[52,-462],[10,-441,1],[88,-441,3],[75,-456,2],[40,-481],[58,-481]])
 row('rose','bench',[[42,-453,1],[59,-452,2],[65,-456,3],[34,-457,1],[37,-434],[74,-436,2],[77,-476,2]])
 row('rose','courtlight',[
  [40,-462],[58,-462],[28,-452],[68,-451],[21,-441],[43,-439],[56,-434],[69,-441],[78,-451],
  [33,-427],[54,-421],[42,-423],[31,-477],[69,-477],[84,-473]
 ])
 row('rose','pennon',[[13,-415,1],[85,-415,3],[38,-454,1],[64,-462,3],[40,-430],[57,-431]])
 row('rose','planter',[[38,-463],[60,-463],[32,-465],[69,-468],[78,-432],[11,-452],[26,-430],[78,-413],[25,-424]])
 row('arbor','hanging',[[-446,-137],[-446,-97],[-470,-112,1],[-412,-112,1]],0)
 row('arbor','mosslamp',[
  [-453,-139],[-439,-140],[-451,-125],[-461,-122],[-475,-119],[-483,-114],
  [-453,-118],[-417,-119],[-425,-116],[-452,-99],[-440,-100],[-457,-105],
  [-454,-83],[-438,-84],[-412,-93],[-475,-94],[-450,-76]
 ])
 row('arbor','bench',[[-454,-103,1],[-439,-94,3],[-458,-118],[-425,-122,1],[-413,-118,2],[-453,-135,1],[-443,-85,3]])
 row('arbor','planter',[[-458,-100],[-466,-98],[-436,-89],[-441,-118],[-452,-129],[-464,-119],[-423,-105],[-437,-101],[-438,-129],[-422,-127]])
 row('arbor','jasmine',[[-464,-139],[-435,-133],[-459,-125],[-454,-96],[-438,-97],[-460,-81],[-413,-88],[-416,-108]])
 row('silk','hanging',[[445,-38],[445,1],[445,22],[414,-6,1],[479,-6,1]],0)
 row('silk','palm',[
  [438,-42],[453,-41],[438,-33],[453,-30],[439,-22],[451,-22],[437,-12],[419,-14],
  [422,1],[437,9],[453,6],[438,23],[451,19],[435,32],[454,39],
  [479,4],[479,-16],[480,15],[464,17],[458,-13],[410,13]
 ],11)
 row('silk','bench',[[438,-15,3],[422,-19],[431,-19],[450,10,3],[437,1,1],[451,24,1],[461,-22],[468,-22]])
 row('silk','jasmine',[[458,-23],[461,-17],[451,-28],[439,-4],[442,-23],[453,14],[438,19],[462,27],[428,7],[414,4]])
 row('silk','planter',[[452,-17],[433,-25],[434,-31],[411,9],[419,22],[461,-25],[470,-25],[455,14],[469,2],[468,16]])

 row('lion','playhouse',[[418,313]],5)
 row('lion','bench',[[416,318,2],[420,318,2],[414,321,2],[418,321,2],[431,342,2]])
 row('lion','palm',[[412,316],[427,315],[411,341],[425,343],[425,357],[405,355]])
 row('lion','hanging',[[416,357]],0)
 row('reed','regatta',[[-3,451],[36,446,2]],6)
 row('reed','netrack',[[8,435,1],[21,420],[33,459,1],[12,457,1]])
 row('reed','bench',[[25,446,2],[21,454,1],[1,437],[24,428,2]])
 row('reed','hanging',[[16,421],[34,441,1]],0)
 row('fox','woodcarver',[[-402,318],[-417,350,1]],9)
 row('fox','planter',[[-417,323],[-402,330],[-394,332],[-416,343],[-415,312]])
 row('fox','hanging',[[-409,323],[-392,335,1]],0)
 row('fox','bench',[[-415,329,1],[-399,340,2],[-416,340,1],[-402,315,2]])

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
