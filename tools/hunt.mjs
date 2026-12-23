// Send one hero of every path to hunt alone and weigh the open country.
// `node tools/hunt.mjs [level …]` prints how the fights end. The hero walks up,
// stands its ground and presses what a practised player would.
import {Realm} from '../server/simulation/realm.mjs'
import {spawn} from '../server/simulation/combat.mjs'
import {hero,press,rotations,mending} from './balance.mjs'
import {beasts,bosses,spawns,dist,lineOfSight,solid} from '../shared/world.mjs'

const open=spawns.filter(s=>!bosses.includes(s.type))
// A real camp of the right level, with all of its neighbours.
export function camps(level,n){
 const fit=open.filter(s=>beasts[s.type][2]===level)
 return Array.from({length:n},(_,i)=>fit[Math.floor((i+.5)*fit.length/n)]).filter(Boolean)
}
export function hunt(c,spec,level,prey,{seconds=90}={}){
 const realm=new Realm()
 realm.mobs=open.filter(s=>dist(s,prey)<60).map((s,i)=>spawn(s,i))
 const mark=realm.mobs.find(a=>a.home.x===prey.x&&a.home.z===prey.z)
 const near=c===0||c===4,list=[...(mending[''+c+spec]||[]),...rotations[''+c+spec]]
 // Come from the side with the most room.
 let from=null
 for(let k=0;k<32;k++){
  const x=prey.x+24*Math.sin(k*Math.PI/16),z=prey.z+24*Math.cos(k*Math.PI/16),at={x,z}
  if(solid(x,z,.5)||!lineOfSight(at,prey))continue
  const room=Math.min(...realm.mobs.filter(a=>a!==mark).map(a=>dist(a,at)),40)
  if(!from||room>from.room)from={x,z,room}
 }
 if(!from)return null
 const p=hero(realm,'Hunter',c,spec,level,{x:from.x,z:from.z})
 let most=0,seq=0,start=0
 for(;realm.time<seconds&&p.hp;){
  const foes=realm.mobs.filter(a=>a.hp&&a.threat.has(p.id))
  most=Math.max(most,foes.length)
  if(!mark.hp&&!foes.length)break
  const a=foes.sort((x,y)=>dist(p,x)-dist(p,y))[0]||mark
  if(foes.length&&!start)start=realm.time
  const d=dist(p,a),reach=near?2:19,walk=d>reach||!lineOfSight(p,a)
  realm.command(p,{t:'move',x:walk?(a.x-p.x)/d:0,z:walk?(a.z-p.z)/d:0,angle:Math.atan2(a.x-p.x,a.z-p.z),seq:++seq})
  if(lineOfSight(p,a)&&d<30)press(realm,p,list,{p,a,foes:foes.filter(b=>dist(a,b)<5).length||1,friend:p,low:p.hp/p.maxHp})
  realm.tick(.05)
 }
 return {won:p.hp>0&&!mark.hp,left:p.hp/p.maxHp,most,time:realm.time-start}
}
if(process.argv[1]?.endsWith('hunt.mjs')){
 const levels=process.argv.slice(2).map(Number)
 for(const level of levels.length?levels:[2,5,8,12,16])for(let c=0;c<5;c++)for(let spec=0;spec<2;spec++){
  const all=camps(level,24).map(s=>hunt(c,spec,level,s)).filter(Boolean),mean=k=>all.reduce((n,l)=>n+l[k],0)/all.length
  console.log('level',String(level).padStart(2),''+c+spec,'won',Math.round(mean('won')*100)+'%','health left',Math.round(mean('left')*100)+'%','fight',mean('time').toFixed(0)+'s','foes',mean('most').toFixed(1),'three or more',Math.round(all.filter(l=>l.most>2).length/all.length*100)+'%')
 }
}
