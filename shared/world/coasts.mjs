import {chart,arcs,width,depth,bounds,clamp,lineSegments,distance2} from './geography.mjs'
import {vault,inVault} from './tollgrave.mjs'

// Curves run clockwise. Long beaches, deep sounds and narrow headlands
// should be legible from a whole-continent chart. Short breaks in these
// lines turn into shingle coves and promontories at walking distance.
const mainland=[
 [104,730],[134,677],[157,593],[185,534],[222,491],[234,433],
 [204,389],[196,339],[230,309],[292,285],[362,272],[443,259],[525,273],[585,270],[627,286],
 [641,318],[620,354],[592,394],[612,403],[656,390],[707,359],[770,356],[814,362],[865,387],[943,404],[982,422],
 [1028,384],[1090,346],[1147,313],[1182,309],[1251,323],[1282,323],[1322,353],
 [1347,400],[1360,437],[1350,467],[1365,492],[1358,534],[1340,572],
 [1406,566],[1479,572],[1518,586],[1557,595],[1594,593],[1645,625],[1674,668],[1693,703],[1725,752],
 [1751,812],[1760,868],[1749,898],[1716,920],[1663,943],[1620,940],[1586,949],[1512,944],[1431,930],
 [1392,916],[1330,925],[1281,929],[1211,930],[1172,917],[1134,907],[1116,902],
 [1062,908],[1001,910],[914,920],[845,929],[816,925],[778,904],[749,864],[754,810],[783,749],
 [727,772],[678,795],[649,822],[633,874],[611,926],[583,963],[532,995],[483,1000],
 [430,1007],[375,1003],[332,1004],[266,997],[195,974],[145,943],[109,892],[96,843],[93,779]
]
const glacier=[
 [110,256],[116,212],[156,177],[224,117],[273,92],[367,60],[463,64],[538,53],
 [620,67],[682,68],[747,79],[846,97],[906,124],[989,145],[1049,180],[1092,220],
 [1102,256],[1082,276],[1046,291],[984,297],[929,302],[864,297],[818,305],[766,288],[691,273],[640,249],
 [583,241],[510,219],[465,213],[421,207],[384,215],[330,226],[288,246],[236,275],[183,302],[144,288]
]
const desert=[
 [1200,131],[1227,95],[1284,73],[1370,66],[1468,70],[1532,80],[1599,110],
 [1643,136],[1680,186],[1714,218],[1741,239],[1782,264],[1814,301],[1828,345],[1835,394],[1824,456],
 [1793,497],[1742,525],[1689,540],[1644,543],[1586,535],[1515,523],[1472,520],[1434,502],[1401,469],[1368,409],
 [1345,364],[1311,313],[1279,266],[1238,211],[1206,165]
]
const shard=[[1681,95],[1696,59],[1722,77],[1744,120],[1756,157],[1746,184],[1727,173],[1706,148]]
const {sin,cos,min,max,floor,ceil,sqrt,abs}=Math
export const coasts=[mainland,glacier,desert,shard].map(vertices=>arcs(vertices.map(p=>chart(...p)),true,29))

// Build a small signed distance field around the sea. Scanline filling
// gives the sign even in the middle of a large land mass. Refinement is
// restricted to a strip around the edges so a plateau costs very little.
const step=4,n=width/step+1,m=depth/step+1,range=72,count=n*m
const field=new Float32Array(count).fill(range*range),nearest=new Uint8Array(count),land=new Uint8Array(count)
for(const [id,coast] of coasts.entries()){
 const rows=Array.from({length:m},()=>[])
 for(const edge of lineSegments(coast)){
  const {a,b,dx,dz}=edge
  const x=(a-bounds.west)/step,z=(b-bounds.north)/step
  const left=min(x,x+dx/step),right=max(x,x+dx/step)
  const bottom=max(z,z+dz/step),top=min(z,z+dz/step)
  for(let i=ceil(top);i<bottom;i++)rows[i].push(x+(i-z)*dx/dz)
  for(let k=max(0,ceil(top-range/step));k<=min(m-1,bottom+range/step);k++)
   for(let j=max(0,ceil(left-range/step));j<=min(n-1,right+range/step);j++){
    const i=k*n+j
    const d=distance2(edge,j*step+bounds.west,k*step+bounds.north)
    if(d<field[i]){field[i]=d;nearest[i]=id+1}
   }
 }
 for(const [z,xs] of rows.entries()){
  xs.sort((a,b)=>a-b)
  for(let i=0;i<xs.length;i+=2)for(let x=ceil(xs[i]);x<xs[i+1];x++)land[z*n+x]=id+1
 }
}
for(let i=0;i<count;i++)field[i]=sqrt(field[i])*(land[i]?1:-1)

export function coastDistance(x,z){
 const u=clamp((x-bounds.west)/step,0,n-1.001),v=clamp((z-bounds.north)/step,0,m-1.001)
 const i=floor(u)+floor(v)*n
 const a=field[i]
 if(abs(a)>=range&&a===field[i+n+1])return a
 const b=u-floor(u),c=v-floor(v)
 const d=(a*(1-b)+b*field[i+1])*(1-c)+(field[i+n]*(1-b)+b*field[i+n+1])*c
 // Wrinkles taper into the smooth field before the clamp.
 return d+(1-min(1,abs(d)/56))*(7.3*sin(x*.047+z*.035)+4*cos(x*.021-z*.064)
  +2.8*sin(x*.112-z*.073)+1.4*cos(z*.24+x*.13)+.6*sin(z*.49-x*.317))
}

// Use the nearest broad watersheds for the snow and sand even across
// beach shallows. Inland changes of canopy follow two sinuous boundaries.
export function climate(x,z){
 const u=(x-bounds.west)*.4,v=(z-bounds.north)*.4
 const k=Math.round((z-bounds.north)/step)*n+Math.round((x-bounds.west)/step)
 const continent=land[k]||nearest[k]
 if(continent>=3||!continent&&u>1162&&v<553&&u>1151+.505*v)return 4
 if(continent===2||!continent&&v<236&&u<1145||u<652&&v<412+35*cos((u-392)*.012)+7*sin(v*.16+u*.06))return 3
 const drift=16*sin(v*.033)+9*cos(v*.073)+4*sin(.146*v+.055*u)
 const west=1051-.408*(v-297)-.00046*(v-420)**2+drift+22*sin(v*.011)
 const east=1368-226/(1+Math.exp(-(v-635)/22))+16*sin(v*.019)+drift
 if(u>west&&u<east)return 1
 if(u<388-265*clamp((855-v)/177,0,1)**2+8*sin(v*.067)+12*cos(v*.043)&&v>693+7*cos(u*.044))return 2
 return 0
}

export function zone(x,z){
 if(inVault(x,z))return vault.index
 const biome=climate(x,z)
 const u=(x-bounds.west)*.4,v=(z-bounds.north)*.4
 if(biome===4)return 16
 if(biome===3){
  if(v>254+Math.max(0,304-u)*.55&&u<630)return 8
  if(u>583+15*sin(v*.079)&&u<802+28*cos(v*.056))return 9
  return 17
 }
 if(biome===2)return 13
 const w=9*sin(z*.034)+6*cos(z*.019)+5*sin(x*.027-z*.014)
 if(biome===1)return v>674+w&&u<976+27*cos(v*.041)+w?12:15
 if(u<1030)return u>654+19*cos(v*.048)+19*sin(v*.02)+w?7:14
 // A short, sheltered opening before the meadows, kiln and coast roads.
 if(x*x+(z-3)**2<32*32)return 0
 if(v>878+w*.32||u>1370&&u<1497+w&&v>843+w*.53||u<1279&&v>872+w*.25)return 11
 if(u<1430+w*.96||u<1479+w*.43&&v>800)return 6
 if(u>1630+w*.43||u>1605+w*.9&&v<723)return 10
 if(v<718+7*cos(.071*u)+4*sin(.085*v))return 4
 if(x>65+w*1.63&&z<32+11*sin(.03*x))return 2
 if(x< -47+4*sin(z*.049))return 1
 return z>34+8*sin(.055*x)?5:3
}
