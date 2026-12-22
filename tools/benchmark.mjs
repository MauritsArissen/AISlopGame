// Deterministic simulation and serialized game data. This measures a local
// CPU/network budget and does not include sockets, graphics, TLS or SQLite.
import {Realm} from '../server/simulation/realm.mjs'
import {newCharacter} from '../server/simulation/character.mjs'
import {Replicator,RosterChanges} from '../server/transport/replication.mjs'
import {VERSION} from '../shared/classes.mjs'
import {waystones} from '../shared/world.mjs'
const mode=process.argv.includes('--routes')?'routes':process.argv.includes('--hunts')?'hunts':'square'
const count=Number(process.argv[2]||64),frames=Number(process.argv[3]||160)
const run=compressed=>{
 const r=new Realm(),roster=new RosterChanges()
 let size=0,times=[]
 const players=Array.from({length:count},(_,i)=>{
  const writer=new Replicator(roster)
  const p=r.login(newCharacter('Hero'+i,i%4,i%2),msg=>{
   size+=Buffer.byteLength(JSON.stringify(compressed?writer.encode(msg):msg))
  })
  p.z=9+(i%6)*.52;p.x=i%5-2
  if(mode==='routes'){
   const town=waystones[i%waystones.length]
   p.x=town.x+(i%3)*.51;p.z=town.z+(i%4)*.36
  }else if(mode==='hunts'){
   const camp=r.mobs[(i*73+11)%r.mobs.length]
   p.x=camp.x;p.z=camp.z;p.hp=p.maxHp=1e6
  }
  return p
 })
 for(let t=0;t<frames;t++){
  let start=performance.now()
  for(let i=0;i<players.length;i++){
   const angle=i*2.7+t*.18
   r.command(players[i],{t:'move',angle,x:Math.sin(angle),z:Math.cos(angle),seq:t+1})
  }
  r.tick(.05);r.tick(.05);r.broadcast()
  times.push(performance.now()-start)
 }
 times.sort((a,b)=>a-b)
 const pct=n=>Number(times[Math.floor(times.length*n)].toFixed(2))
 return {medianMs:pct(.5),p95Ms:pct(.95),p99Ms:pct(.99),KiBpsPerClient:Number((size*10/frames/count/1024).toFixed(2))}
}
const before=run(false),after=run(true)
console.log(JSON.stringify({version:VERSION,mode,players:count,frames,before,after,trafficReduction:Math.round((1-after.KiBpsPerClient/before.KiBpsPerClient)*100)+'%'},null,2))

