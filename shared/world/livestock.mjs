// Animals that nobody fights: herds, yard birds, pets, ducks and deer. They
// are scenery. The realm neither simulates nor sends them, so only the art
// compiler reads this list. Each one keeps to a clear patch of its own and
// the client walks it there by the realm clock.
import {settlements,zone,ground,water,pathDistance,steep,inside,approachable,dist} from './terrain.mjs'
import {occupied} from './footprints.mjs'
import {indoors} from './rooms.mjs'
import {outbuildings} from './outbuildings.mjs'
import {lairs,homesteads} from './lairs.mjs'
import {localPoint} from './plan.mjs'
import {npcs} from './sites.mjs'
import {walkers} from './strolls.mjs'
import {couriers} from './post.mjs'
import {spawns} from './ecology.mjs'
import {trees,rocks} from './flora.mjs'
import {lakes,lakeRadius} from './waterways.mjs'
import {rng,spatial,point} from './geography.mjs'
const {PI,sin,cos,hypot,max,min,round}=Math

// Skeleton family, walking pace, seconds between two walks, how close a
// stranger may come and what the animal does with its day.
const grazer=(size,speed,stay,shy,habit='graze',family=33)=>({family,speed,stay,shy,habit,size})
export const breeds={
 cow:grazer(1,.72,24,1.5,'graze',30),fawncow:grazer(.98,.72,25,1.5,'graze',30),ox:grazer(1.08,.66,28,1.5,'graze',30),
 sheep:grazer(.8,.62,17,2.1),blackface:grazer(.82,.62,18,2.1),goat:grazer(.76,.84,12,1.7,'browse'),
 pig:grazer(.84,.6,14,1.4,'browse'),spotpig:grazer(.88,.58,15,1.4,'browse'),
 hound:grazer(.72,1.15,15,.8,'sit'),collie:grazer(.72,1.3,13,.8,'sit'),
 tabby:grazer(.46,.8,21,1,'sit'),ginger:grazer(.48,.76,24,.9,'sit'),
 hare:grazer(.46,1.25,11,3.6,'browse'),fallow:grazer(.84,.86,13,5.5,'browse'),buck:grazer(.96,.9,15,5.2,'browse'),
 hen:grazer(.46,.48,8,1.3,'peck',34),rooster:grazer(.52,.52,10,1.2,'peck',34),chick:grazer(.24,.4,5,1.2,'peck',34),
 mallard:grazer(.56,.42,7,2.2,'swim',34),duck:grazer(.6,.4,8,2,'swim',34)
}
const roams={cow:1.9,fawncow:1.9,ox:1.8,sheep:1.5,blackface:1.5,goat:1.8,pig:1.4,spotpig:1.4,hound:2,collie:2.4,tabby:1.2,ginger:1.1,
 hare:2.2,fallow:2.6,buck:2.8,hen:1.1,rooster:1.3,chick:.7,mallard:2.2,duck:2.1}
const tame=kind=>!['hare','fallow','buck','mallard','duck'].includes(kind)

export const flock=[]
const taken=spatial([],6,16)
const people=spatial([...npcs,...[...walkers,...couriers].flatMap(a=>a.stops.map(([x,z])=>({x,z})))],3,16)
const dens=spatial(spawns.map(({x,z})=>({x,z})),18,32)
const trunks=spatial([...trees,...rocks].map(({x,z,s=1})=>({x,z,s})),6,16)
const random=rng(81173)

// The whole patch has to be level, dry and free of walls, trunks, traders
// and hunters, because the animal does not look where it is going.
function clear(kind,x,z,r){
 const swims=breeds[kind].habit==='swim',body=breeds[kind].size*(breeds[kind].family===34?.4:.72),edge=r+body
 if(!inside(x,z,20))return false
 if(taken(x,z).some(a=>hypot(a.x-x,a.z-z)<a.edge+edge+.12))return false
 if(!swims){
  if(pathDistance(x,z)<(tame(kind)?1.6:7)+edge)return false
  if(people(x,z).some(a=>hypot(a.x-x,a.z-z)<edge+.9))return false
 }
 if(dens(x,z).some(a=>hypot(a.x-x,a.z-z)<(tame(kind)?17:12)))return false
 if(trunks(x,z).some(a=>hypot(a.x-x,a.z-z)<edge+.55*a.s+.15))return false
 if(occupied(x,z,edge+(swims?.5:.12)))return false
 const base=ground(x,z)
 for(const [k,n] of [[0,1],[.5,6],[1,12]])for(let i=0;i<n;i++){
  const a=i/n*2*PI,u=x+sin(a)*edge*k,v=z+cos(a)*edge*k,h=ground(u,v)
  if(swims?h>water-.42:h<water+.3||steep(u,v)||Math.abs(h-base)>.34*edge)return false
  if(indoors(u,v))return false
 }
 return true
}
// Search outwards from an anchor. `list` holds the kinds, one per animal,
// with a * after the young ones.
function settle([x,z],near,far,list){
 let placed=0
 for(const entry of list){
  const young=entry.endsWith('*'),kind=young?entry.slice(0,-1):entry
  const size=breeds[kind].size*(young?.56:1)*(.94+.12*random()),roam=roams[kind]*(young?.8:1)
  for(let k=0;k<90;k++){
   const a=random()*2*PI,d=near+(far-near)*(k/90)**.8+random()*1.5
   const u=x+sin(a)*d,v=z+cos(a)*d
   if(!clear(kind,u,v,roam))continue
   const edge=roam+breeds[kind].size*(breeds[kind].family===34?.4:.72)
   taken.insert({x:u,z:v,edge})
   flock.push({kind,x:round(u*100)/100,z:round(v*100)/100,roam,size:round(size*1000)/1000,seed:flock.length*7+13,...young?{young}:{}})
   placed++;break
  }
 }
 return placed
}
const herds={
 sheep:['sheep','sheep','blackface','sheep','sheep*','sheep'],
 dark:['blackface','blackface','blackface','sheep','blackface*'],
 cattle:['cow','fawncow','cow','cow*','cow'],
 brown:['fawncow','fawncow','ox','fawncow*'],
 goats:['goat','goat','goat','goat*'],
 pigs:['pig','spotpig','pig*','pig*','spotpig*'],
 yard:['rooster','hen','hen','hen','chick','chick','chick','hen']
}
// What belongs to a building stands in front of it or grazes round it.
const keeps={
 barn:[[7,20,herds.cattle],[6,12,['hen','hen']]],coop:[[1.8,8,herds.yard]],fold:[[5,16,herds.sheep],[5,9,['collie']]],
 rick:[[2.4,10,['goat','goat','goat*']]],cartshed:[[3.5,10,['ox']]],stables:[[7,13,['hound']]],granary:[[2.4,6,['tabby']]],
 plot:[[3.6,8,['hen','hen']]],burrow:[[3.5,11,['hare','hare','hare*']]],smokehouse:[[2,6,['ginger']]],goosepalace:[[4,11,['duck','duck']]],
 lodge:[[4,10,['hound']]],vines:[[5,12,['goat','goat']]],caravanserai:[[7,14,['goat','goat','ox']]],sawmill:[[5,11,['hound']]],
 iceden:[[3.5,9,['hound']]],roost:[[3,8,['hen']]],stave:[[6,12,['tabby']]],cloister:[[7,13,['hare','ginger']]],logdeck:[[4,12,['hound']]]
}
for(const b of outbuildings)for(const [a,z,list] of keeps[b.kind]||[]){
 const front=localPoint(b,0,b.d*.3)
 // Ducks need a pond. On land a duck would only sit and stare.
 settle([front.x,front.z],a,z,list.filter(k=>k!=='duck'))
}
// Snow, sand and cinders feed goats and nothing else.
const temperate=(x,z)=>![8,9,16,17].includes(zone(x,z))
// Every village keeps a dog and a cat about the square, and most keep pigs
// or a small herd just beyond the last house.
const beyond={cross:herds.pigs,haven:herds.dark,kettle:herds.pigs,penny:herds.sheep,rose:herds.brown,arbor:herds.pigs,
 fox:herds.goats,chord:herds.sheep,wren:herds.goats,marsh:herds.brown,lantern:herds.goats,tide:herds.pigs,veil:herds.dark,
 crown:herds.dark,moss:herds.goats,reed:herds.pigs,frost:herds.dark,sleet:herds.dark,firn:herds.goats,silk:herds.goats,
 lion:herds.goats,brass:herds.goats,kiln:herds.goats,rookery:herds.pigs}
for(const [i,t] of settlements.entries()){
 settle([t.x,t.z],t.r*.18,t.r*.8,[i%2?'hound':'collie',i%3?'tabby':'ginger',i%2?'ginger':'tabby'])
 if(t.r>50)settle([t.x,t.z],t.r*.3,t.r*.95,['collie','hound','ginger','tabby','ginger'])
 if(beyond[t.id]){
  // Try a few bearings and keep the herd together on the first good one.
  for(let k=0;k<14;k++){
   const a=(i*1.7+k*.9)%(2*PI),d=t.r+9+k%3*7,x=t.x+sin(a)*d,z=t.z+cos(a)*d
   if(!clear(beyond[t.id][0],x,z,1.6))continue
   if(settle([x,z],0,11,beyond[t.id])>2)break
  }
 }
}
for(const {x,z,id} of homesteads)settle([x,z],8,24,id==='farmstead'?[...herds.pigs,'hound']:['hound','tabby'])

// Pastures along the open road, away from the dens. The first provinces
// are walked the most, so their meadows are the fullest.
function roam(count,gap,pick,{from,to,least,box:[x0,z0,x1,z1]}){
 const near=spatial([],gap,64);let made=0
 for(let i=0;i<count*160&&made<count;i++){
  const x=x0+random()*(x1-x0),z=z0+random()*(z1-z0),d=pathDistance(x,z)
  if(d<from||d>to||near(x,z).some(a=>hypot(a.x-x,a.z-z)<gap)||!approachable(x,z))continue
  if(settlements.some(t=>hypot(t.x-x,t.z-z)<t.r+30)||lairs.some(l=>dist(l,{x,z})<26))continue
  const list=pick(made,temperate(x,z))
  if(!list||!clear(list[0],x,z,1.9))continue
  const before=flock.length
  if(settle([x,z],0,13,list)<least){
   // Half a herd looks lost. Leave this meadow to the flowers.
   flock.length=before;continue
  }
  near.insert({x,z});made++
 }
}
const everywhere=[-3700,-1880,860,620],home=[-760,-520,700,560]
const pasture=(i,mild)=>mild?[herds.sheep,herds.cattle,herds.dark,herds.brown,herds.goats][i%5]:herds.goats
const wild=(i,mild)=>mild&&[['buck','fallow','fallow','fallow*'],['hare','hare'],['fallow','fallow','fallow*'],['hare','hare','hare']][i%4]
roam(22,85,pasture,{from:8,to:27,least:3,box:home})
roam(56,150,pasture,{from:9,to:27,least:3,box:everywhere})
roam(26,60,wild,{from:12,to:40,least:2,box:home})
roam(80,95,wild,{from:13,to:42,least:2,box:everywhere})
// Ducks dabble in the lee of the bank.
for(const [i,[x,z,w,d]] of lakes.entries())for(let k=0;k<3;k++){
 const a=i*1.9+k*2.1,r=lakeRadius(i,a)*.72
 settle([x+sin(a)*w*r,z+cos(a)*d*r],0,9,k%2?['duck','duck','duck*']:['mallard','mallard','duck','mallard*'])
}
for(const t of settlements)settle([t.x,t.z],t.r*.5,t.r+34,['mallard','mallard','duck'])
