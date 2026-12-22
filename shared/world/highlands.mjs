import {chart,spatial,lineSegments,distance2,clamp,smooth} from './geography.mjs'

const {sin,cos,abs,min,max,sqrt}=Math
// Mountain chains bend along the watershed. Each has a different shoulder
// width and summit height, with openings for the main valleys. The last
// coordinate in a chain can be a single isolated hill in the lowlands.
export const ranges=[]
function ridge(height,width,...line){
 const points=line.map(p=>chart(...p))
 if(points.length===1)points.push([points[0][0]+.01,points[0][1]])
 ranges.push({height,width,points})
}

// Bellhaven sits in a bowl. The high ridges are well beyond the first
// fields. Lonely hillocks and the two prongs of the Choir frame the view.
ridge(27,57,[1498,755],[1489,739],[1496,711])
ridge(46,81,[1518,678],[1552,643],[1569,611])
ridge(83,126,[1562,684],[1582,675],[1606,651])
ridge(49,87,[1571,703],[1600,713],[1611,692])
ridge(32,66,[1634,704],[1632,682])
ridge(31,60,[1589,786],[1601,796],[1605,813])
ridge(28,85,[1679,848],[1718,873])
ridge(17,58,[1583,883],[1567,871])
ridge(41,81,[1312,747],[1289,719],[1293,694])
ridge(67,105,[1331,712],[1336,685],[1368,655],[1370,623])
ridge(36,67,[1395,669],[1422,646],[1451,657])
ridge(52,88,[1200,838],[1169,817],[1141,818])
ridge(28,56,[1270,889],[1301,896])
ridge(21,46,[1443,821],[1450,799])

// Morrowwood. The ridge breaks twice, with a low saddle in the north.
ridge(49,70,[942,861],[960,843],[984,833])
ridge(80,113,[790,837],[795,801],[824,770],[832,741])
ridge(43,82,[876,712],[900,672],[937,657])
ridge(85,106,[900,632],[897,580],[924,562],[959,565])
ridge(38,59,[1011,596],[1009,576])
ridge(74,114,[997,458],[984,433],[1023,425],[1038,398])
ridge(53,92,[1070,477],[1044,490])
ridge(69,102,[1190,683],[1213,643],[1264,629],[1299,583])
ridge(37,76,[1239,602],[1232,584])
ridge(57,78,[1221,463],[1235,431],[1252,430])
ridge(36,59,[1157,719],[1119,731])

// Rosemarch. Foothills rise out of the plains on both sides of Crownfast.
ridge(61,99,[379,784],[395,795],[408,844],[430,882])
ridge(97,135,[374,955],[412,930],[426,903],[469,919])
ridge(42,72,[507,818],[557,854],[593,888])
ridge(36,65,[263,768],[300,780])
ridge(43,80,[149,862],[182,882],[204,929])
ridge(45,76,[562,662],[601,647],[622,649])
ridge(68,112,[478,551],[502,521],[544,539],[602,547])
ridge(29,66,[241,581],[260,569])
ridge(71,122,[750,738],[753,682],[726,629],[756,594])
ridge(50,82,[773,439],[821,437],[842,468])
ridge(52,68,[885,454],[909,471])
ridge(61,96,[723,390],[763,416])

// Rimewatch and the reach. The snow cap is split by a winding pass.
ridge(100,134,[233,401],[286,408],[302,434])
ridge(79,106,[399,445],[427,444],[464,427])
ridge(54,89,[499,425],[534,399])
ridge(65,92,[269,335],[292,312])
ridge(90,116,[406,319],[452,298],[499,312])
ridge(58,90,[570,321],[598,303])
ridge(76,93,[166,225],[191,173],[225,156])
ridge(126,161,[320,116],[361,92],[397,82])
ridge(55,81,[386,178],[430,165])
ridge(84,101,[469,98],[513,95],[547,109])
ridge(138,162,[599,113],[638,96],[684,107],[704,96])
ridge(65,83,[603,195],[643,185])
ridge(72,104,[682,220],[718,252],[787,259])
ridge(118,138,[798,151],[833,122],[881,157])
ridge(83,122,[889,169],[946,185],[995,178])
ridge(44,63,[969,269],[1030,256])

// The desert has a horseshoe of red cliffs and two islands of bare rock.
ridge(52,81,[1250,156],[1290,197],[1303,244])
ridge(80,122,[1318,184],[1359,118],[1398,118])
ridge(57,89,[1460,117],[1488,137])
ridge(65,116,[1524,215],[1546,251],[1590,248])
ridge(51,80,[1357,299],[1382,272],[1412,283])
ridge(39,77,[1410,411],[1431,384],[1471,371])
ridge(66,98,[1540,400],[1576,429])
ridge(58,98,[1620,171],[1655,205])
ridge(84,135,[1703,372],[1730,322],[1768,299])
ridge(42,89,[1754,422],[1795,467])

const spines=spatial(ranges.flatMap(({points,width,height})=>lineSegments(points)
 .map(e=>({...e,width,height}))),a=>a.width+24,48)

export function relief(x,z){
 const nearby=spines(x,z)
 if(nearby.length===0)return 0
 // Displace the catchments before evaluating them to avoid straight
 // shoulders. A second, finer displacement cuts gullies along the flanks.
 const u=x+9*sin(z*.039+x*.016)+4*cos(z*.062-x*.051)+1.85*sin(z*.154+x*.093)
 const v=z+8*cos(x*.047-z*.023)+4*sin(x*.084+z*.038)+1.2*sin(x*.163-z*.137)
 let h=0
 for(const a of nearby){
  const q=distance2(a,u,v)
  if(q>=a.width*a.width)continue
  const p=1-sqrt(q)/a.width
  h=max(h,a.height*p*p*(1.9-.9*p))
 }
 if(h<=0)return 0
 const face=.82+.135*cos(x*.037+z*.011)*sin(z*.054)+.078*sin(x*.088-z*.031)
 const rock=abs(sin(u*.164+v*.083)+.56*cos(v*.21-u*.062))+.23*cos(z*.47+x*.21)
 return h*face+smooth(0,12,h)*min(h*.12,5)*rock
}

export function foothills(x,z,altitude,duneBelt){
 const opening=smooth(22,166,sqrt(x*x+z*z))
 const drift=3.1*sin(x*.012+z*.017)+2.4*cos(z*.023-x*.012)+1.42*sin(x*.051+z*.014)
 const ripple=.55*sin(x*.12-z*.066)+.25*sin(z*.2+x*.12)
 const dunes=duneBelt?3*sin(x*.087+z*.037+1.4*cos(z*.039))+.64*sin(z*.066+x*.16):0
 return max(.06,altitude*opening+
  drift*(.2+.8*opening)+ripple+clamp(dunes,-2.9,3.8))
}
