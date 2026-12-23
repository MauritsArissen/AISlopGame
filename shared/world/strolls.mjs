// A neighbour in every village walks the high street with something under
// one arm. They keep to the side of the roads that meet in the square, so
// the post can pass and a road that moves takes its walker along.
import {solid} from './footprints.mjs'
import {towns} from './atlas.mjs'
import {npcs} from './sites.mjs'
import {walkers as rounds} from './bellhaven/walkers.mjs'
import {ground,water,roads} from './terrain.mjs'
import {newcomers} from './newcomers.mjs'
const {hypot,atan2,ceil,round}=Math
const span=trail=>trail.slice(1).reduce((n,p,i)=>n+hypot(p[0]-trail[i][0],p[1]-trail[i][1]),0)
const clear=(x,z)=>!solid(x,z,.55)&&ground(x,z)>water+.2&&!npcs.some(n=>hypot(n.x-x,n.z-z)<1.75)

// Every way through the square, from one end of the village to the other.
function crossings(town){
 const t=towns[town],r=t.r*.86,arms=[]
 for(const road of roads)for(const way of [road,[...road].reverse()]){
  if(hypot(way[0][0]-t.x,way[0][1]-t.z)>9)continue
  const arm=[way[0]]
  for(let i=1;i<way.length;i++){
   const [a,b]=[way[i-1],way[i]],out=hypot(b[0]-t.x,b[1]-t.z)
   if(out<=r){arm.push(b);continue}
   const inside=hypot(a[0]-t.x,a[1]-t.z),k=(r-inside)/(out-inside)
   arm.push([a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]);break
  }
  arms.push(arm)
 }
 const ways=[...arms]
 for(const [i,a] of arms.entries())for(const b of arms.slice(i+1))ways.push([...[...a].reverse(),...b.slice(1)])
 return ways.flatMap(way=>[1.15,-1.15].map(side=>aside(way,side)))
}
function aside(way,side){
 return way.map((p,i)=>{
  const a=way[Math.max(0,i-1)],b=way[Math.min(way.length-1,i+1)],l=hypot(b[0]-a[0],b[1]-a[1])||1
  return [p[0]+(b[1]-a[1])/l*side,p[1]-(b[0]-a[0])/l*side]
 })
}
// The longest stretch of a trail that a person can walk without a detour.
function stretch(trail,most=46){
 const steps=[]
 for(let i=1;i<trail.length;i++){
  const [a,b]=[trail[i-1],trail[i]],n=ceil(hypot(b[0]-a[0],b[1]-a[1])/.4)
  for(let k=i===1?0:1;k<=n;k++)steps.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n,k===n||i===1&&!k])
 }
 let best=[],run=[]
 for(const p of steps){
  if(clear(p[0],p[1])&&span([...run,p])<most)run.push(p)
  else run=clear(p[0],p[1])&&run.length&&span(run)>=most?run:[]
  if(run.length>best.length)best=[...run]
 }
 return best.filter((p,i)=>!i||i===best.length-1||p[2]).map(([x,z])=>[round(x*1000)/1000,round(z*1000)/1000])
}
export const strolls=[]
function stroll(town,id,name,role,c,pace,say,directions){
 const paths=crossings(town).map(way=>stretch(way)).filter(p=>p.length>1).sort((a,b)=>span(b)-span(a))
 if(!paths.length||span(paths[0])<9)throw Error('Nowhere to walk in '+town)
 const path=paths[0],end=path.at(-1),turn=(a,b)=>atan2(b[0]-a[0],b[1]-a[1])
 const stops=path.map(p=>[...p])
 // Stop at both ends and look back over the street.
 stops[0]=[...path[0],9,turn(path[0],path[1])]
 stops[stops.length-1]=[...end,12,turn(end,path.at(-2))]
 strolls.push({id,name,role,c,face:126+newcomers.length+strolls.length,pace,say,directions,x:path[0][0],z:path[0][1],stops})
}
stroll('cross','nettie','Nettie Crust','Baker’s daughter',0,1.4,
 'Two loaves for the mill and one for the scarecrow. Do not ask me who eats it. I only know the plate comes back clean.',['wyn','haywain'])
stroll('marsh','odd','Odd Tarn','Net mender',3,1.25,
 'I caught a boot, a bucket and a bailiff. I let the bailiff go. He was undersized.',['rook','keel'])
stroll('frost','ansel','Ansel Rimewright','Copyist',1,1.45,
 'The ink froze again. I have been writing with an icicle and a great deal of hope.',['isol','halvard'])
stroll('kiln','jem','Coaly Jem','Lamp runner',0,1.5,
 'Cato needs his lamp back, the stoker needs a lamp, and I need a shorter street.',['cato','cinna'])
stroll('lantern','pia','Pia Wickham','Oil seller',3,1.35,
 'The last lamp on the wall belongs to nobody. It burns all the same. I fill it and I do not ask.',['rell','larsen'])
stroll('tide','saul','Saul Netherby','Shrimper',3,1.2,
 'At low tide the beach belongs to me. At high tide we renegotiate.',['bea','shuck'])
stroll('veil','lunet','Lunet Dewfall','Mint gatherer',2,1.4,
 'Pick it before the moon is up. After that it picks you.',['linn','selene'])
stroll('crown','hodge','Hodge Barrelby','Provisioner',0,1.15,
 'Salted bread, salted butter, salted fish. For my birthday I would like a pear.',['hart','corwin'])
stroll('penny','prudence','Prudence Clause','Petitioner',1,1.55,
 'This is my ninth petition. The geese ate the first eight, which I am told counts as a reading.',['mott','usher'])
stroll('rookery','finch','Finch Ribbon','Ribbon seller',3,1.45,
 'The ravens take the red ones. I put them on the bill of whoever feeds the ravens.',['flint','tansy'])
stroll('rose','laurent','Laurent Glim','Lantern bearer',1,1.3,
 'By order of the Duchess, nobody at court may trip in the dark. By day I practise.',['celandine','fetlock'])
stroll('arbor','wilona','Wilona Greenrow','Herb seller',2,1.4,
 'Fresh mint, cut this morning. The bush has already asked for it back.',['elowen','hoot'])
stroll('silk','samira','Samira Weft','Silk carrier',1,1.45,
 'Eleven yards and not one crease. Please do not sneeze.',['zahra','idris'])
stroll('fox','clover','Clover Bright','Simpler',2,1.55,
 'Good morning! Unless you are here about the jury. In that case I was never here.',['juniper','digby'])
stroll('lion','rashid','Rashid Vellum','Script runner',1,1.4,
 'The new play has four lions and one line. The lions are holding out for more.',['nila','amal'])
stroll('reed','tobit','Tobit Marsh','Eel catcher',3,1.25,
 'If the net hums, it is an eel. If it sings, put it down and walk away.',['heron','rook'])
export const walkers=[...rounds,...strolls]
