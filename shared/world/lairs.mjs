import {local} from './atlas.mjs'
import {localPoint} from './plan.mjs'

// What stands alone out in the country: an old barn, a mine, a pyramid and
// the places where the Chimevale's larger residents sleep. A part is
// [u,v,w,d,h,see-through,turn], seen from the front, like every other shed.
const post=(u,v,w=.36,h=3)=>[u,v,w,w,h,true]
const round=(r,h,{u=0,v=0,k=1,low=false}={})=>[[.98,.44],[.76,.76],[.44,.98]].map(([a,b])=>[u,v,a*2*r,b*2*r*k,h,low])
const ring=(n,r,at,w,d,h,skip=[])=>Array.from({length:n},(_,i)=>{
 const a=i*Math.PI*2/n+at
 return skip.includes(i)?null:[r*Math.sin(a),r*Math.cos(a),w,d,h,true,a/(Math.PI/2)]
}).filter(Boolean)
// Terraces of the pyramid. A good jumper reaches the shrine on top.
export const terrace={count:10,rise:1.3,half:12.6,inset:1.13}
export const terraceAt=i=>terrace.half-terrace.inset*i
export const lairWorks={
 pyramid:{w:27,d:30,height:19.4,parts:[
  ...Array.from({length:terrace.count},(_,i)=>[0,-1.4,terraceAt(i)*2,terraceAt(i)*2,terrace.rise*(i+1)]),
  ...Array.from({length:terrace.count},(_,i)=>[0,-1.4+terraceAt(i)+terrace.inset*.5,3.1,terrace.inset,terrace.rise*i+.65]),
  [0,-1.9,3,2.4,16.4],[-1.15,-.2,.7,1,16.4],[1.15,-.2,.7,1,16.4],...[-1,1].map(s=>[s*2.5,12.4,1.1,1.7,2.5])]},
 titan:{w:12,d:11,height:8,parts:[...round(2.9,7,{u:-1.4,v:-1.2}),[3.7,2.2,2.6,2.7,2.7],[-4.4,-2.6,1.8,2.6,2.5]]},
 needle:{w:4,d:4,height:14.6,parts:[[0,0,2.9,2.9,1.2],[0,0,1.9,1.9,14]]},
 nave:{w:14,d:24,height:12.6,parts:[
  ...[-1,1].flatMap(s=>[-9,-5.4,-1.8,1.8,5.4,9].map((v,i)=>[s*5.4,v,1.1,1.3,[7,8.4,4.4,6.2,3.1,8.2][i]-(s>0?.9:0)])),
  ...[[-1,-7.2,5],[-1,3.6,1.5],[-1,7.2,4],[1,-7.2,4.6],[1,-3.6,2.6],[1,7.2,2.2]].map(([s,v,h])=>[s*5.4,v,.7,2.3,h]),
  [-3.45,10.3,3.4,1,9.2],[3.45,10.3,3.4,1,6.4],[0,-10.6,5.6,.9,9.6],[-3.6,-10,2.2,.9,6.4,false,.4],[3.6,-10,2.2,.9,5.6,false,-.4],
  [0,-7.3,2.4,1.1,1.15,true]]},
 mausoleum:{w:5.6,d:6.6,height:6.6,parts:[[0,-.3,4.4,4.9,4.6],...[-1,1].map(s=>post(s*1.5,2.55,.5,3))]},
 graves:{w:10,d:8,height:4,parts:[[-3.6,-2.4],[-1.2,-2.6],[1.3,-2.3],[3.7,-2.5],[-3.5,.4],[-1.1,.6],[1.2,.3],[-2.2,3],[2.4,2.9]].map(([u,v])=>[u,v,.9,.34,1.1,true]).concat([[3.7,.6,.7,.7,3.4,true]])},
 henge:{w:20,d:20,height:7,parts:[...ring(10,8,.314,1.7,.95,4.7),...round(1.3,.95,{k:.7,low:true})]},
 dolmen:{w:7,d:8,height:4.4,parts:[[-1.7,.2,.9,4.6,2.6],[1.7,.2,.9,4.6,2.6],[0,-2.6,3.4,.8,2.6]]},
 aqueduct:{w:46,d:5,height:15.4,parts:[[-19,0,2.5,3.1,12.4],[-11.4,0,2.5,3.1,12.4],[-3.8,0,2.5,3.1,12.4],[3.8,0,2.5,3.1,9.4],[11.4,0,2.5,3.1,5.2],[19,0,2.5,3.1,11],[7.4,2,2.3,1.6,1.1,true],[9,-1.9,1.6,1.4,.9,true]]},
 galleon:{w:12,d:32,height:15.4,parts:[[0,-9.4,6.4,5.4,6.4],[-.3,-4.6,6.6,4.2,4.4],...[-1,1].flatMap(s=>[-1.2,.9,3,5.1,7.2].map((v,i)=>[s*(3.1-.24*i),v,.5,.7,3.4-.25*i,true])),[0,7.6,3.6,2.4,4.6],[0,10.6,1.9,3.4,5],[.2,2,.8,.8,9.4],[4.6,6.4,1.3,1.6,1,true]]},
 ribs:{w:12,d:28,height:7.4,parts:[[0,11,3,4.6,2.5],...[7,4.2,1.4,-1.4,-4.2].flatMap((v,i)=>[-1,1].map(s=>[s*[2.6,3.5,3.8,3.4,2.6][i],v,.7,.7,2.6,true])),[0,-7.6,1.5,3.6,1.4],[1.3,-11.2,1,3.4,.8,true]]},
 watchruin:{w:10,d:10,height:14,parts:[...round(3.7,11),[4.5,2.2,1.4,1.2,.9,true],[-3.4,4,1.3,1.2,.8,true]]},
 lightruin:{w:8,d:8,height:15.4,parts:[...round(2.9,13),[2.7,2.9,1.2,1,.8,true]]},
 mine:{w:14,d:13,height:8.4,parts:[...round(5.2,6,{v:-1.6,k:.86}),...[-1,1].map(s=>[s*1.7,3.3,.6,1.5,3.2]),[4.6,3.7,1.5,2.4,1.5,true],[-4.7,4.1,2,1.5,1.1,true]]},
 hollowoak:{w:13,d:13,height:19,parts:[...round(3.5,16),...ring(6,4.7,.52,1.1,2.2,.9)]},
 logdeck:{w:8,d:5,height:3.6,parts:[[0,0,7,3.5,2.5]]},
 hoist:{w:6,d:7,height:8.6,parts:[...[-1,1].flatMap(s=>[post(s*1.6,-1.5,.44,5),post(s*1.6,1.2,.44,5)]),[0,-1.8,2.3,1.1,1.3,true]]},
 ashnest:{w:28,d:28,height:12.4,parts:[...ring(11,11.4,.2856,3,2.1,6,[0,10]),...round(4.7,1.45,{v:-5.4,k:.75})]},
 webgrove:{w:17,d:15,height:11,parts:[post(-6,-3.8,1.2,9),post(5.9,-4.4,1.2,9),post(.4,-6,1.2,9),post(-6.8,3.6,.9,6),post(6.7,3,.9,6),[1.9,-1.8,2.3,1.9,2.1]]},
 ogrehall:{w:10,d:14,height:9.4,parts:[[0,-1,8,10.6,5.6],...[-1,1].map(s=>[s*2.3,5.5,.9,1.2,4.6,true])]},
 cauldron:{w:4,d:4,height:4.2,parts:round(1.05,1.7,{low:true})},
 gillhut:{w:6.4,d:6.4,height:6,parts:[...round(2.05,5)]},
 shelltotem:{w:2.6,d:2.6,height:5.4,parts:round(.62,4.6)},
 hidetent:{w:6.6,d:6.6,height:6,parts:round(2.45,3.6)},
 palisade:{w:8,d:1.6,height:3.8,parts:[[0,0,7.5,.6,2.7]]},
 burntmill:{w:9,d:9,height:14,parts:[...round(3.1,10.4),[3.9,2.9,1.4,1.2,.9,true]]},
 icespire:{w:14,d:13,height:17,parts:[...round(2.5,13,{v:-1.8}),[-4.2,.3,1.9,1.8,6.4],[4,-.6,2,1.8,8],[2.6,3.5,1.2,1.2,3],[-2.3,3.7,1.1,1.1,2.6]]},
 icegate:{w:13,d:5,height:10.6,parts:[...[-1,1].map(s=>[s*4.1,0,2.9,2.7,8.4]),[-5.8,1.7,1.2,1.2,1.6,true]]},
 scarecrow:{w:2.4,d:1.6,height:3.2,parts:[[0,0,.3,.3,2.5,true]]},
 vines:{w:10,d:8,height:2.4,parts:[-3,-1,1,3].map(v=>[0,v,9.2,.4,1.75,true])},
 winepress:{w:5,d:5,height:5.4,parts:[...round(1,1.7,{low:true}),post(-1.6,0,.44,4),post(1.6,0,.44,4),[1.9,1.7,.95,.95,1.1,true]]},
 fold:{w:9,d:8,height:2,parts:[[0,-3.6,8.4,.3,1.2,true],...[-1,1].map(s=>[s*4.1,0,.3,7.4,1.2,true]),[-2.5,3.6,3.5,.3,1.2,true],[2.5,3.6,3.5,.3,1.2,true],[1.9,-2.4,2,.7,.7,true]]},
 lostwagon:{w:4,d:6,height:2.6,parts:[[0,-.5,1.9,3.6,1.6,true]]},
 wayshrine:{w:2.6,d:2.6,height:4.2,parts:[[0,-.2,1.3,1.1,3.4]]},
 // The door to Tollgrave, and what stands in its yard. You walk in under the
 // bowed heads of two founders.
 lychgate:{w:19,d:22,height:13.6,parts:[[0,-7.7,15.4,8.2,9],...[-1,1].map(s=>[s*3.05,-2.6,2.3,2.2,6.4]),[-3.5,3.1,1.3,.7,1.5,true]]},
 colossus:{w:4.6,d:4.6,height:7.6,parts:round(1.6,6.6,{v:-.2})},
 faceless:{w:4.6,d:4.6,height:7.6,parts:round(1.6,6.6,{v:-.2})},
 firstbell:{w:5.2,d:5.2,height:3.6,parts:round(1.75,2.9)},
 deadoak:{w:11,d:11,height:9.4,parts:round(.8,8)},
 lychlamp:{w:1.5,d:1.5,height:3.9,parts:[[0,0,.75,.75,3.4,true]]},
 lycharch:{w:8.4,d:1.6,height:5.4,parts:[...[-1,1].map(s=>[s*3.3,0,1,1,4.2]),...[-1,1].map(s=>[s*4,0,.5,.7,2.2,true])]},
 railing:{w:5.4,d:.9,height:1.9,parts:[[0,0,5.1,.3,1.6,true]]},
 headstones:{w:5,d:3.4,height:1.7,parts:[[-1.7,-.6],[-.1,-.8],[1.6,-.5]].map(([u,v])=>[u,v,.95,.36,1.3,true])},
 crosses:{w:4.4,d:3.4,height:2.3,parts:[[-1.2,-.6],[1.1,-.8]].map(([u,v])=>[u,v,.9,.36,1.7,true])},
 hearse:{w:2.6,d:4.8,height:2.6,parts:[[0,-.3,1.7,3.2,1.9,true]]}
}
// The settlement whose carpenter, quarry or bad example each place followed.
export const lairManner={
 candlemine:'cross',oldyard:'rose',farmstead:'penny',burntmill:'cross',bellwether:'frost',brambleden:'marsh',tattercamp:'kiln',
 spoolgrove:'veil',gillcove:'crown',galleon:'crown',saltlight:'tide',grinpool:'chord',ogrehall:'kettle',aqueduct:'rose',vineyard:'rose',
 dolmen:'chord',hollowoak:'arbor',lumbercamp:'wren',regentshrine:'arbor',pyramid:'silk',buriedtitan:'lion',bonefield:'brass',
 ashenroost:'brass',frozenspire:'sleet',frostgate:'firn',lychgate:'chord'
}
// Laid out as seen from the road: right, towards the road, turn.
const plots={
 candlemine:[2.5,['mine',0,-2],['shed',-8.8,1.4,.25],['lostwagon',8,4.4,.5]],
 oldyard:[.5,['nave',-6,-2],['mausoleum',9,-8.2],['graves',9.6,.4],['graves',9.4,10.6]],
 farmstead:[2,['barn',-9,-6,.25],['fold',5.6,-10],['scarecrow',9.6,9],['plot',10,3.4],['rick',-2,-15],['coop',-4,9,.25],['wellhouse',1.6,2]],
 burntmill:[1.5,['burntmill',0,-3],['hidetent',8,4.4,3.5],['lostwagon',-7.6,3.6,.5]],
 bellwether:[.25,['henge',0,-1]],
 brambleden:[2.25,['watchruin',0,-3],['lostwagon',7.4,4.6,3.5]],
 tattercamp:[3.5,['hidetent',0,-9],['hidetent',-10,-3,.75],['hidetent',10,-3,3.25],['cauldron',0,0],['palisade',-8,9.6,.25],['palisade',8,9.6,3.75]],
 spoolgrove:[1,['webgrove',0,-2]],
 gillcove:[.25,['gillhut',0,-9],['gillhut',-9.6,-2,.5],['gillhut',9.4,-3.4,3.5],['shelltotem',-4.4,7.4],['shelltotem',4.6,7.6]],
 galleon:[.75,['galleon',0,-1]],
 saltlight:[2.5,['lightruin',0,-1.6]],
 grinpool:[.5],
 ogrehall:[.25,['ogrehall',0,-5.6],['cauldron',7.6,5.4],['palisade',-9.4,5,.75]],
 aqueduct:[1.25,['aqueduct',0,-1]],
 vineyard:[.75,['vines',-8,-8],['vines',4.4,-8],['vines',-8,3.4],['winepress',4.8,3.6],['cartshed',13.6,.6,3.25]],
 dolmen:[.75,['dolmen',0,-1],['wayshrine',6.4,5,3.5]],
 hollowoak:[3,['hollowoak',0,-2]],
 lumbercamp:[1.75,['logdeck',-7,-7],['hoist',2,-3],['logdeck',9.6,-7.6],['woodshed',10.4,3.4,3.25],['lodge',-9.6,4.4,.75]],
 regentshrine:[.5,['nave',0,-1]],
 pyramid:[2.25,['pyramid',0,-3]],
 buriedtitan:[1.5,['titan',0,-1.4],['needle',10,3.6]],
 bonefield:[3.25,['ribs',0,-1]],
 ashenroost:[3.75,['ashnest',0,-1]],
 frozenspire:[2.5,['icespire',0,-2.4]],
 frostgate:[2.5,['icegate',0,-1]],
 lychgate:[0,['lychgate',0,0],['colossus',-6.4,-1.2,.12],['faceless',6.4,-1.2,3.88],['firstbell',11.4,3.7,3.7],
  ['deadoak',-12.2,3.4,.4],['deadoak',12.6,11.6,1.4],['lychlamp',-3.3,8.2,.1],['lychlamp',2.9,8,3.9],['lychlamp',-4.3,14.2,.2],['lychlamp',2.1,14.4,3.8],
  ['lycharch',-1.75,18.4,3.88],['railing',-9.2,17.4,3.96],['railing',5.9,18.7,3.82],['headstones',-7.6,6.6,.1],['headstones',-8.8,12.6,.2],
  ['crosses',7,11.6,3.8],['headstones',6.7,13.9,3.9],['crosses',-13.2,8.2,.2],['hearse',7,5.3,3.2]]
}
export const lairs=Object.entries(plots).flatMap(([spot,[q,...rows]])=>rows.map(([kind,u,v,turn=0])=>{
 const [x,z]=local(spot),p=localPoint({x,z,q},u,v)
 return {kind,town:spot,x:Math.round(p.x*1e4)/1e4,z:Math.round(p.z*1e4)/1e4,q:(q+turn)%4}
}))
// The way each clearing looks at its road.
export const lairFacing=Object.fromEntries(Object.entries(plots).map(([spot,[q]])=>[spot,q]))

// Who is at home. The named resident comes first, seen from the road, then
// the company it keeps. A place without either is somebody's livelihood.
const residents={
 candlemine:[['foreman',1.6,8.4],['tunnelrat',17,7],['tunnelrat',-17,10],['tunnelrat',6,24]],
 oldyard:[['halfgone',1.6,13.4],['squire',-19,8],['squire',25,-3],['squire',6,28]],
 burntmill:[['cutpurse',2,12],['cutpurse',-17,-7],['cutpurse',18,-9]],
 bellwether:[['thunder',0,3.6],['ram',21,8],['ram',-20,-10]],
 brambleden:[['matriarch',-1,8.4],['bramble',-19,2],['grizzle',17,-13],['bramble',2,26]],
 tattercamp:[['tatterqueen',3.8,3.8],['howler',-15,13],['howler',17,10],['howler',0,-22]],
 spoolgrove:[['thimble',-1.6,4],['gloam',21,4],['spinner',-20,8],['spinner',3,24]],
 gillcove:[['brinejaw',0,1.4],['deepgill',-20,9],['deepgill',19,10],['deepgill',1,-23]],
 galleon:[['oarsman',14,8],['oarsman',-15,-4],['oarsman',2,25]],
 saltlight:[['gill',12,6],['gill',-13,7],['ridge',-4,-17]],
 grinpool:[['grin',0,0],['deepgill',19,6]],
 ogrehall:[['ogrelord',.6,9],['mireogre',-19,-7],['mireogre',20,-4],['mireogre',3,27]],
 aqueduct:[['mireogre',-14,12],['cairn',15,-13]],
 dolmen:[['cairn',-14,4],['cairn',12,-13]],
 hollowoak:[['grandfather',0,10.4],['rootkin',-20,8],['rootkin',21,-2],['goldspinner',1,27]],
 regentshrine:[['regent',0,2.6],['jungle',-18,9],['jungle',19,-6],['jungle',4,27]],
 pyramid:[['colossus',0,18.4],['basker',-25,9],['basker',26,-3],['sabre',9,36]],
 buriedtitan:[['sabre',-15,10],['basker',16,-13],['sabre',4,24]],
 bonefield:[['slatewing',14,9],['emberwing',-16,-6],['slatewing',2,27]],
 ashenroost:[['valdrenoth',0,2.6],['emberwing',-25,5],['emberwing',26,-6],['emberwing',3,35]],
 frozenspire:[['thaw',0,8.6],['floe',-19,2],['floe',20,-7],['hoarspinner',2,26]],
 frostgate:[['frostogre',0,12],['frostwing',-18,-9],['frostogre',19,-11]]
}
export const haunts=Object.entries(residents).flatMap(([spot,rows])=>{
 const [x,z]=local(spot)
 return rows.map(([type,u,v])=>{const p=localPoint({x,z,q:lairFacing[spot]},u,v);return [type,p.x,p.z]})
})
export const homesteads=Object.keys(plots).filter(spot=>!residents[spot]&&spot!=='lychgate').map(spot=>{const [x,z]=local(spot);return {id:spot,x,z}})
