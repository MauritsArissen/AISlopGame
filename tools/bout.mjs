// Set one to five heroes against a named beast of the open country, at its own
// home and at its own level. `node tools/bout.mjs [sizes] [grade] [skill] [runs]`
// prints how long each fight lasts, how it ends and what it takes.
import {Realm} from '../server/simulation/realm.mjs'
import {spawn,leash} from '../server/simulation/combat.mjs'
import {add} from '../server/simulation/inventory.mjs'
import {hero,press,rotations,mending,saving,hands} from './balance.mjs'
import {threatened,lineups} from './delve.mjs'
import {beasts,bosses,spawns,dist,lineOfSight,solid} from '../shared/world.mjs'

export function bout(lineup,type,{level=beasts[type][2],skill='usual',grade='quests',seconds=240}={}){
 const realm=new Realm(),home=spawns.find(s=>s.type===type),{slips,late}=hands[skill]
 const boss=spawn(home,0);realm.mobs=[boss]
 let from=null
 for(let k=0;k<32&&!from;k++)for(const r of [14,10,7]){
  const at={x:home.x+r*Math.sin(k*Math.PI/16),z:home.z+r*Math.cos(k*Math.PI/16)}
  if(!solid(at.x,at.z,.6)&&lineOfSight(at,home)){from=at;break}
 }
 if(!from)return null
 const people=lineup.map(([c,s],i)=>hero(realm,'Bout'+'abcde'[i],c,s,level,{x:from.x+i*.4,z:from.z},undefined,grade))
 const group=new Set(people);for(const p of people){if(people.length>1)p.group=group;add(p,'potion',5)}
 const bots=people.map((p,i)=>{
  const [c,s]=lineup[i],k=''+c+s,seen=new Map()
  return {p,k,near:c===0||c===4||c===2&&s===0,seq:0,known(id,at){
   if(!seen.has(id))seen.set(id,Math.max(realm.time,at-1)+(Math.random()<slips?2.6:late*(.6+Math.random()*.8)))
   return realm.time>=seen.get(id)
  }}
 })
 let start=0,drunk=0
 while(realm.time<seconds&&boss.hp&&people.some(p=>p.hp)){
  if(!start&&boss.hp<boss.maxHp)start=realm.time
  const alive=people.filter(p=>p.hp)
  for(const o of bots){
   const {p,k}=o;if(!p.hp)continue
   const first=o===bots[0],held=!first&&bots[0].p.hp&&(!start||realm.time-start<1.5)
   if(p.hp<p.maxHp*.4&&!p.tonic&&p.inventory.potion){realm.command(p,{t:'use',id:'potion'});drunk++}
   const reach=o.near||first&&people.length>1?Math.max(1.9,boss.reach-.2):16
   const lost=dist(boss,home)>leash.angry+leash.named-leash.notice-6,want=held?null:lost?home:dist(p,boss)>reach||!lineOfSight(p,boss)?boss:null
   const speed=5.7*(p.pace||1),wx=want?want.x-p.x:0,wz=want?want.z-p.z:0,wl=Math.hypot(wx,wz)||1
   let move=[0,0],best=Infinity
   for(let n=-1;n<16;n++){
    const ux=n<0?0:Math.sin(n*Math.PI/8),uz=n<0?0:Math.cos(n*Math.PI/8)
    let score=want?-(ux*wx+uz*wz)/wl:n<0?0:.35
    for(let t=.1;t<=1.7;t+=.2){
     const x=p.x+ux*speed*t,z=p.z+uz*speed*t
     if(n>=0&&t<.9&&solid(x,z,.4))score+=.9
     score+=threatened(realm,o,x,z,t)*(2.2-t)*4
    }
    if(score<best-1e-6){best=score;move=[ux,uz]}
   }
   realm.command(p,{t:'move',x:move[0],z:move[1],angle:Math.atan2(boss.x-p.x,boss.z-p.z),seq:++o.seq})
   if(held)continue
   const friend=alive.toSorted((x,y)=>x.hp/x.maxHp-y.hp/y.maxHp)[0],scene={p,a:boss,foes:1,friend,low:friend.hp/friend.maxHp}
   if(k==='20'&&!p.buffs.bear)press(realm,p,[['bearform']],scene)
   const c=boss.cast
   if(c&&!o.sung?.has(c)&&c.left<c.duration-late){
    (o.sung??=new WeakSet()).add(c)
    if(Math.random()<hands[skill].kick/2)press(realm,p,p.kit.filter(s=>s.v.lock&&s.reflex).map(s=>[s.key]),scene)
   }
   press(realm,p,[...saving[k],...(mending[k]||[]),...rotations[k]],scene,hands[skill])
  }
  realm.tick(.05)
 }
 return {won:!boss.hp,left:people.reduce((n,p)=>n+p.hp/p.maxHp,0)/people.length,down:people.filter(p=>!p.hp).length,time:realm.time-start,drunk}
}
const paths=[[0,0],[0,1],[1,0],[1,1],[2,0],[2,1],[2,2],[3,0],[3,1],[4,0],[4,1]]
if(process.argv[1]?.endsWith('bout.mjs')){
 const [,,sizes='1,2,3',grade='quests',skill='usual',runs='2',only='']=process.argv
 const who=only?only.split(','):bosses.toSorted((a,b)=>beasts[a][2]-beasts[b][2])
 for(const size of sizes.split(','))for(const type of who){
  const all=(size==='1'?paths.map(v=>[v]):lineups[size]).flatMap(l=>Array.from({length:+runs},()=>bout(l,type,{grade,skill}))).filter(Boolean)
  if(!all.length){console.log(size,type,'no room');continue}
  const mean=k=>all.reduce((n,l)=>n+l[k],0)/all.length
  console.log(size,type.padEnd(12),'L'+String(beasts[type][2]).padEnd(2),'won',String(Math.round(mean('won')*100)).padStart(3)+'%','fight',mean('time').toFixed(0).padStart(3)+'s','left',Math.round(mean('left')*100)+'%','down',mean('down').toFixed(1),'potions',mean('drunk').toFixed(1))
 }
}
