import {chart,distances} from './geography.mjs'
import {local} from './atlas.mjs'
import {bridgePoint,stoneSpan,sunSpan,oasis,riverGate,pilgrims,foxFord,roots,western,vineyard,king,hawk,snow,millFord,causeway,fisher} from './waterways.mjs'

// A caravan follows a route in either direction. Square brackets are
// chart marks. Named places and offsets in metres keep tight approaches
// under arches and through stone portals exactly on their centrelines.
export const routes={},roads=[]
const m=(x,z)=>({at:[x,z]})
const by=(id,x,z)=>m(...local(id,x,z))
const span=(b,reverse=false)=>{
 const sign=reverse?-1:1
 return [-1,1].map(s=>m(...bridgePoint(b,s*sign*(b.half+(b.stone?14:12)))))
}
function road(id,...stops){
 const path=stops.map(p=>typeof p==='string'?local(p):p.at instanceof Array?p.at:chart(...p))
 // Soften the bends outside town, without rounding any of the authored
 // straight stretches, branch points, bridge seats or gate approaches.
 const line=[path[0]]
 for(let i=1;i<path.length-1;i++){
  const p=path[i-1],q=path[i],r=path[i+1]
  if(!Array.isArray(stops[i])){line.push(q);continue}
  const trim=a=>Math.min(.19,22/Math.max(1,Math.hypot(a[0]-q[0],a[1]-q[1])))
  const a=trim(p),b=trim(r)
  for(let j=0;j<=4;j++){
   const k=j/4
   line.push(q.map((v,d)=>v+(p[d]-v)*a*(1-k)**2+(r[d]-v)*b*k*k))
  }
 }
 line.push(path.at(-1))
 if(routes[id]||line.length<2)throw Error('Invalid road '+id)
 routes[id]=line
 roads.push(line)
}

// The first view is the bell avenue. Its north loop passes the teacher,
// crosses the old ferry and returns through the west orchard. The beach
// and Rookery fork from a gentler trail along the south mill stream.
road('avenue',m(0,77),m(0,3),m(0,-25),m(-3,-39),m(1,-56),m(14,-78),m(10,-99),m(23,-134))
road('ferry',m(-77,-8),m(-62,3),m(0,3),m(29,3),m(51,8),m(66,0),m(84,-21))
road('meadow',m(-2,-38),m(21,-41),m(46,-36),m(68,-29),m(84,-21))
road('briar',m(-77,-8),m(-98,-22),m(-108,-43),m(-108,-54),m(-93,-62),m(-78,-78),m(14,-78))
road('mill',m(0,32),m(15,39),m(24,56),m(19,87),m(0,77))
road('supper',m(0,77),m(-19,67),m(-28,37),m(-26,3))
road('names',m(-77,-8),m(-84,14),m(-77,42),m(-92,68),m(-86,112),m(-30,112),m(0,77))
road('choir','scholar',m(10,-166),m(-2,-190),m(12,-213),m(12,-232))
road('ember','scholar',m(52,-153),m(110,-132),m(122,-109),m(144,-88))
road('kilnpath',m(84,-21),m(91,-51),m(116,-65),m(144,-88))
road('post',m(51,8),m(54,25),m(95,42),m(118,75),m(155,99),m(164,132),by('rookery',-21,3),by('rookery',-9,3),'rookery')
road('docks','rookery',by('rookery',0,24),[1592,882],[1552,912],by('gullpoint',21,0),'gullpoint')
road('lamp','rookery',by('rookery',0,-24),[1644,801],[1659,789],by('lantern',0,35),'lantern')
road('strand','lantern',by('lantern',0,-36),[1668,726],by('wickless',-14,6),'wickless')
road('redcliff','kilnGate',[1619,733],[1633,759],by('lantern',-36,0),'lantern')
road('shore',m(0,77),m(-4,148),m(-45,190),m(-80,229),m(-133,229),by('tide',32,0),'tide')
road('fisher','tide',by('tide',0,33),[1467,899],...span(fisher),by('gullpoint',-24,0),'gullpoint',by('gullpoint',3,10),by('surf',0,-11),'surf')
road('salt',m(-86,112),[1473,840],by('tide',0,-33),'tide')
road('wax',m(-21,3),m(-59,3),m(-62,3),m(-77,-8),m(-119,-4),[1464,775],[1443,740],by('penny',23,0),'penny')
road('goose','penny',by('penny',0,-23),[1396,718],'goose')
road('flint','penny',by('penny',0,23),[1386,794],...span(millFord,true),[1333,798],by('cross',0,-36),'cross')
road('orchard','cross',by('cross',0,35),[1291,860],[1270,850],'orchard')
road('kipper','orchard',by('orchard',-7,4),[1226,847],by('reed',0,-39),'reed',by('reed',32,0),[1242,891],'beacon')
road('beach','reed',by('reed',-36,0),[1167,866],...span(roots,true),[1063,856],'firsthart')
road('pool','firsthart','dream',[1046,813],[1010,779],by('veil',33,0),'veil')
road('silkroad','dream',[1018,863],'weft','harrow')
road('lowwood','veil',by('veil',-37,0),[919,760],[890,796],by('moss',0,-25),'moss')
road('dye','moss',by('moss',0,25),[893,860],'thorn')
road('moths','moss',by('moss',-24,0),[840,816],[810,854],'laundry',[823,897],[889,896],'thorn')
road('intoWood','cross',by('cross',-34,0),[1281,808],[1244,781],[1191,793],[1159,762],[1107,768],...span(foxFord,true),m(...chart(1027,710)),[985,704],by('veil',0,-37),'veil')

// Morrowwood grows from the slate banks to a high fork between the sounds.
// Tracks swing around the tree platforms before entering the town streets.
road('upstream',m(...chart(1027,710)),[1032,669],by('arbor',0,57),'arbor')
road('trunk','arbor',by('arbor',0,-59),[1041,572],'bark',[1015,542],by('wren',0,36),'wren')
road('pilgrim','arbor',by('arbor',57,0),...span(pilgrims),[1170,571],by('fox',-5,36),by('fox',-5,11),'fox')
road('staghorn','wren',by('wren',36,0),[1043,494],[1072,535],...span(riverGate),[1147,515],by('fox',-35,0),'fox')
road('firstfox','fox',by('fox',36,0),[1250,518],[1279,487],'vixen')
road('northfork','fox',by('fox',0,-36),[1162,479],[1195,442],[1221,415],m(...chart(1220,369)))
road('mossbank','wren',by('wren',0,-36),[1009,473],[1051,458],[1082,411],m(...chart(1110,394)))
road('pilots',m(...chart(1110,394)),[1139,367],[1189,346],m(...chart(1220,369)))
road('steppe',m(...chart(1220,369)),[1261,382],[1284,409],...span(sunSpan),[1413,334],[1433,306],by('silk',-57,0),'silk')
road('northwind',m(...chart(1110,394)),...span(stoneSpan,true),[1017,234],[966,243],by('sleet',41,0),'sleet')

// The western plains have two different ways around the central spur.
// Crownfast takes riders through its east and west gates or out to the bay.
road('rangers','arbor',by('arbor',-57,0),[1006,648],[984,612],[943,619],[893,592],'westwatch')
road('redfen','westwatch',m(...chart(827,537)),[826,499],by('marsh',37,0),'marsh')
road('wrenway','wren',by('wren',-36,0),[947,528],[911,495],[870,514],[827,537])
road('mast','marsh',by('marsh',0,-35),[735,447],[711,450],'redmast')
road('blue','redmast',[658,453],...span(western,true),[584,483],'feathers')
road('vintage','marsh',by('marsh',0,36),[737,557],[702,591],...span(vineyard,true),'garrison')
road('court','garrison',[597,609],[550,636],[523,619],by('rose',72,0),'rose')
road('oriel','rose',by('rose',-74,0),m(...chart(383,603)),[361,565],[314,556],by('chord',0,36),'chord')
road('roses','rose',by('rose',0,71),[467,668],...span(king),m(...chart(463,749)),[535,773],[596,829],'reedbank')
road('westgate',m(...chart(383,603)),m(...chart(353,620)),[324,602],'chapel')
road('bell','chord',by('chord',-37,0),[261,536],[216,552],[197,599],'chapel',[191,639],'choirglass','abbeyFall')
road('lancer','feathers',[515,492],[452,511],[407,488],by('chord',35,0),'chord')
road('stag',m(...chart(353,620)),[348,638],...span(hawk),'oldhart')
road('saltroad','oldhart',[361,761],m(...chart(353,803)),by('crown',38,0),'crown')
road('drowned','crown',by('crown',0,37),[283,867],[255,876],[228,917],'queen')
road('southloop','crown',by('crown',-36,0),[204,829],[150,802],[166,749],[245,738],'oldhart')
road('pasture','oldhart',[376,728],[418,758],[463,749])
road('shepherd',m(...chart(353,803)),[384,852],[454,896],[487,882],'reedbank')

// The mainland glacier and the larger island have separate catchments.
road('whitepass','chord',by('chord',24,0),[321,480],[355,448],[356,406],by('frost',0,36),'frost')
road('grey','frost',by('frost',0,-36),[366,327],'index')
road('ink','frost',by('frost',0,35),[417,408],[469,384],[512,360],by('kettle',0,25),'kettle')
road('spring','kettle',by('kettle',0,25),[555,371],'springs',[576,441],'feathers')
road('ice','sleet',by('sleet',-40,0),[887,211],[861,235],'northBeacon',by('northBeacon',-11,7),by('cinderpost',12,4),'cinderpost')
road('flues','cinderpost',[743,228],[717,202],by('kiln',0,36),'kiln')
road('hearth','kiln',by('kiln',35,0),[716,155],'crucible')
road('slate','kiln',by('kiln',-14,3.3),by('kiln',-36,3.3),[626,149],[578,166],...span(snow,true),[504,182],[478,154],'fort')
road('frost','fort',by('fort',-7,-14),[428,93],[376,102],by('firn',0,-39),'firn')
road('tusk','firn',by('firn',-38,0),[296,177],[259,129],[216,182],by('cradle',15,-3),'cradle')
road('auk','firn',by('firn',0,39),[315,200],[264,211],[228,247],'cradle')

// The Sunspun roads run between the wells and beneath the dunes.
road('brass','silk',by('silk',57,0),[1556,299],[1576,271],by('brass',-38,0),'brass')
road('toll','brass',by('brass',0,-37),[1592,234],[1609,209],'thirst')
road('sundrop','silk',by('silk',0,-57),[1455,249],[1436,207],'dial')
road('kings','dial',[1471,172],'collector',[1531,146],by('diadem',-15,0),'diadem','thirst')
road('sunset','brass',by('brass',0,38),[1601,335],...span(oasis),[1631,406],by('lion',-38,-5),by('lion',-10,-5),'lion')
road('mirage','silk',by('silk',0,56),[1508,367],[1513,412],[1556,451],[1583,482],[1626,483],by('lion',0,37),'lion')
road('play','lion',by('lion',39,0),[1702,417],[1690,445],'dunealtar','serpent')
road('island','brass',by('brass',37,0),[1670,284],[1710,257],...causeway.map(p=>m(...p)),'islet')

export const roadDistance=distances(roads,30)
