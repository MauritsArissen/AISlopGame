// Send parties of three, four and five through Tollgrave to weigh it, and the
// brave who go with fewer.
// `node tools/delve.mjs [level] [runs] [new|usual|practised] [quests|finds|best]`
// prints one line per party.
// The heroes react late and overlook a share of the dangers, as people do.
import {Realm} from '../server/simulation/realm.mjs'
import {Delve,descend} from '../server/simulation/delve.mjs'
import {touches} from '../server/simulation/hazards.mjs'
import {add} from '../server/simulation/inventory.mjs'
import {hero,press,opening,rotations,mending,saving,hands} from './balance.mjs'
import {buffs} from '../shared/classes.mjs'
import {dist,lineOfSight,solid} from '../shared/world.mjs'
import {arrival,watch,residents,halls,vault,edge,floorOf} from '../shared/world/tollgrave.mjs'
import {passageTo} from '../server/simulation/passages.mjs'

// Tank, healer and then one more fighter for every extra place.
export const lineups={
 1:[[[0,0]],[[2,0]],[[1,0]],[[3,1]]],
 2:[[[0,0],[2,2]],[[2,0],[4,1]],[[0,0],[3,1]]],
 3:[[[0,0],[2,2],[3,0]],[[2,0],[4,1],[1,0]],[[0,0],[3,1],[4,0]]],
 4:[[[0,0],[2,2],[3,0],[1,1]],[[2,0],[4,1],[0,1],[2,1]]],
 5:[[[0,0],[2,2],[3,0],[1,0],[4,0]],[[2,0],[4,1],[0,1],[2,1],[3,1]]],
 // Every path on its own.
 alone:[[0,0],[0,1],[1,0],[1,1],[2,0],[2,1],[2,2],[3,0],[3,1],[4,0],[4,1]].map(v=>[v])
}
// What stays on a hero for as long as it is not taken off: banners, coatings,
// arrowheads, gifts and the shape of a bear.
const attire=Object.fromEntries(Object.entries(opening).map(([path,keys])=>[path,keys.flatMap(key=>{
 const id=key==='bearform'?'bear':key
 if(key==='kindredwolf')return [[key,({p})=>!p.helpers.some(h=>h.kind==='wolf')]]
 return buffs[id]?[[key,({p})=>!p.buffs[id]]]:[]
})]))
const order=[...new Set(watch.map(s=>s.pack))]
const schedule=['names','hymn','tallow','forge','cortege','sexton','ropes','peal','unrung']
if(order.some(id=>!schedule.includes(id)))throw Error('A pack is missing from the walk')

export function threatened(r,b,x,z,t){
 const {p}=b,now=r.time+t,here={x,z,lift:0,id:p.id}
 for(const h of r.hazards||[]){
  if(!b.known(h.id,h.from))continue
  if(h.kind==='ring'){continue}
  if(['pool','roll','arms'].includes(h.kind)){
   if(now>=h.from-.15&&now<h.until&&touches({...h,radius:h.radius+.45},here,now))return h.kind==='pool'?.7:1
  }else if(h.kind==='blast'&&now>=h.until-.35&&now<=h.until+.2&&Math.hypot(x-h.x,z-h.z)<h.radius+.4)return 1
 }
 for(const a of r.mobs){
  const c=a.hp&&a.cast
  if(!c?.radius||!b.known(a.id+c.title,r.time-c.duration+c.left)||Math.abs(t-c.left)>.3)continue
  const dx=x-c.x,dz=z-c.z,d=Math.hypot(dx,dz)
  if(c.fan){if(d<c.radius+.4&&dx*c.fan[0]+dz*c.fan[1]>d*.42)return 1}
  else if(c.axis){const l=Math.hypot(...c.axis),u=(dx*c.axis[0]+dz*c.axis[1])/l;if(u>-.5&&u<l+.5&&Math.abs(dx*c.axis[1]-dz*c.axis[0])/l<c.radius+.4)return 1}
  else for(const [cx,cz] of [[c.x,c.z],...(c.extra||[])]){const e=Math.hypot(x-cx,z-cz);if(e<c.radius+.4&&e>(c.inner||0)-.4)return 1}
 }
 return 0
}
// Where duty calls: into the shared circle, onto a mound, away from friends.
function duty(r,b,bots){
 const {p}=b
 for(const h of r.hazards||[]){
  if(!b.known(h.id,h.from))continue
  const left=h.until-r.time
  if(h.kind==='share'){
   const q=r.players.get(h.target)
   if(q&&q!==p&&left<4.4)return {x:q.x,z:q.z,near:1.6}
  }
  if(h.kind==='spread'&&h.target===p.id){
   const c=halls.find(v=>v.lair&&edge(v.shape,p.x-vault.x,p.z-vault.z)<1)
   if(c){const i=bots.indexOf(b),a=i*2*Math.PI/bots.length;return {x:vault.x+c.at[0]+9*Math.sin(a),z:vault.z+c.at[1]+9*Math.cos(a),near:.8}}
  }
  if(h.kind==='tether'&&(h.target===p.id||h.other===p.id)){
   const q=r.players.get(h.target===p.id?h.other:h.target)
   if(q){const d=dist(p,q)||1;return {x:p.x+(p.x-q.x)/d*4,z:p.z+(p.z-q.z)/d*4,near:.2}}
  }
 }
 const lids=r.hazards.filter(h=>h.kind==='mound'&&b.known(h.id,h.from))
 if(lids.length){
  const free=bots.filter(o=>o.p.hp&&(o!==bots[0]||bots.length<2))
  const mine=lids[free.indexOf(b)]
  if(mine)return {x:mine.x,z:mine.z,near:1.2}
 }
}
export function party(level,lineup,{skill='usual',grade='finds',trace,seconds=2400,patience=4}={}){
 const {slips,late}=hands[skill],touch=(p,list,scene)=>press(realm,p,list,scene,hands[skill])
 const realm=new Realm();realm.mobs=[]
 const people=lineup.map(([c,s],i)=>hero(realm,'Bot'+'abcde'[i],c,s,level,undefined,undefined,grade))
 const group=new Set(people);for(const p of people){p.group=group;add(p,'potion',8)}
 const d=new Delve(realm,people[0]);realm.delves.add(d)
 for(const p of people)descend(realm,p,d,{...arrival,x:arrival.x+Math.random()-.5})
 const bots=people.map((p,i)=>{
  const [c,s]=lineup[i],seen=new Map()
  return {p,i,near:c===0||c===4||c===2&&s===0,dress:attire[''+c+s],list:rotations[''+c+s],heals:mending[''+c+s],saves:saving[''+c+s],seq:0,strafe:i%2?1:-1,
   // A danger that was overlooked is noticed once it has hurt for a while.
   known(id,from){
    if(!seen.has(id))seen.set(id,Math.max(realm.time,from-1)+(Math.random()<slips?2.6:late*(.6+Math.random()*.8)))
    return realm.time>=seen.get(id)
   }}
 })
 const log={level,size:lineup.length,deaths:0,wipes:0,bosses:{},hurt:{}}
 // Remember the last wounds of everybody, to learn what killed them.
 const say=d.fx.bind(d)
 d.fx=(type,source,target,extra={})=>{
  if(type==='hurt'&&people.includes(target)){
   const cause=(source.type||'?')+(extra.n>target.maxHp*.3?' big':'')
   log.hurt[cause]=(log.hurt[cause]||0)+extra.n
   ;(target.wounds??=[]).push(source.type+' '+extra.n)
   if(target.wounds.length>5)target.wounds.shift()
  }
  if(type==='death'&&people.includes(target)){
   log.deaths++
   if(trace)console.log('  ',Math.round(realm.time),target.name,'of',target.maxHp,'fell to',target.wounds.join(', '))
  }
  return say(type,source,target,extra)
 }
 let step=0,pulled=0,rest=0,started=0
 for(;realm.time<seconds&&step<schedule.length;){
  const goal=schedule[step],boss=residents.some(s=>s.type===goal)
  // The procession may walk into a fight that is meant for somebody else.
  const foes=d.mobs.filter(a=>a.hp&&!a.gone&&(boss?a.type===goal||a.master?.type===goal:a.pack===goal||a.victim))
  if(!foes.length){
   if(boss){log.bosses[goal]={time:Math.round(realm.time-started),tries:(log.tries??0)+1};log.tries=0}
   if(trace)console.log(goal,'done at',Math.round(realm.time),'deaths',log.deaths)
   step++;pulled=0;rest=3;continue
  }
  const engaged=d.mobs.some(a=>a.hp&&!a.gone&&a.victim)
  const alive=people.filter(p=>p.hp)
  if(!alive.length){
   log.wipes++;if(boss)log.tries=(log.tries||0)+1
   if(trace)console.log('wipe at',goal,Math.round(realm.time),'left',foes.map(a=>a.type+' '+Math.round(a.hp/a.maxHp*100)).join(', '))
   if(log.wipes>=patience)break
   for(let i=0;i<90;i++)realm.tick(.05)
   for(const p of people){realm.command(p,{t:'revive'});p.cd=p.cd.map(()=>0);p.used=p.used.map(()=>0)}
   pulled=0;rest=4;continue
  }
  if(!engaged)for(const p of people)if(!p.hp&&!p.dead)realm.command(p,{t:'revive'})
  // Rest between pulls, until everybody is whole and nearby.
  const ready=people.every(p=>p.hp>p.maxHp*.92&&p.energy>p.maxMana*.75)
  if(!engaged&&!pulled&&ready&&(rest-=.05)<=0){pulled=realm.time;started=realm.time}
  const lead=bots.find(o=>o.p.hp),mark=foes.filter(a=>!a.immune).sort((x,y)=>
   (y.type==='votive')-(x.type==='votive')||(y.type==='acolyte')-(x.type==='acolyte')||(x.type===goal)-(y.type===goal)||x.hp-y.hp)[0]||foes[0]
  const calm=!engaged&&!pulled
  for(const o of bots){
   const {p}=o
   if(!p.hp)continue
   const tank=o===bots[0]
   let a=tank?foes.filter(a=>!a.still).sort((x,y)=>(x.victim===p.id)-(y.victim===p.id)||dist(p,x)-dist(p,y))[0]||mark:mark
   const friend=[...alive].sort((x,y)=>x.hp/x.maxHp-y.hp/y.maxHp)[0]
   if(p.hp<p.maxHp*.4&&!p.tonic&&p.inventory.potion)realm.command(p,{t:'use',id:'potion'})
   const held=!tank&&bots[0].p.hp&&(calm||realm.time-pulled<2.2||!engaged)
   // Walk.
   let want=null
   const task=engaged&&duty(d,o,bots)
   if(task)want=dist(p,task)>task.near?task:null
   else if(held||calm){if(dist(p,lead.p)>(tank?99:7))want=lead.p}
   else{
    const reach=o.near||tank?Math.max(1.9,(a.reach||2)-.2):16
    if(dist(p,a)>reach||!lineOfSight(p,a))want=a
    else if(!o.near&&!tank&&dist(p,a)<9&&a.boss)want={x:2*p.x-a.x,z:2*p.z-a.z}
   }
   if(want&&!lineOfSight(p,want)&&!task)want=passageTo(p,want)
   const speed=5.7*(p.pace||1)
   let move=[0,0],best=Infinity
   const wx=want?want.x-p.x:0,wz=want?want.z-p.z:0,wl=Math.hypot(wx,wz)||1
   for(let k=-1;k<16;k++){
    const ux=k<0?0:Math.sin(k*Math.PI/8),uz=k<0?0:Math.cos(k*Math.PI/8)
    let score=want?-(ux*wx+uz*wz)/wl:k<0?0:.35
    for(let t=.1;t<=1.7;t+=.2){
     const x=p.x+ux*speed*t,z=p.z+uz*speed*t
     if(k>=0&&t<.9&&(solid(x,z,.4)||Math.abs(floorOf(x,z)-floorOf(p.x,p.z))>t*6))score+=.9
     score+=threatened(d,o,x,z,t)*(2.2-t)*4
    }
    if(score<best-1e-6){best=score;move=[ux,uz]}
   }
   // Jump over a toll as it arrives.
   const wave=d.hazards.find(h=>h.kind==='ring'&&o.known(h.id,h.from)&&realm.time>=h.from&&(e=>e>-.1&&e<h.speed*.22+h.radius)(dist(p,h)-(realm.time-h.from)*h.speed))
   const angle=Math.atan2(a.x-p.x,a.z-p.z)
   realm.command(p,{t:'move',x:move[0],z:move[1],angle,seq:++o.seq,jump:!!wave&&!p.jump})
   if(calm)touch(p,o.dress,{p,a:p,friend:p})
   if(held||calm)continue
   const crowd=foes.filter(b=>b.hp&&dist(b,a)<6).length
   const scene={p,a,foes:crowd,friend,low:friend.hp/friend.maxHp}
   if(tank&&a.victim!==p.id)touch(p,[['clarionbell'],['chainofoaths'],['growl'],['lumber']],scene)
   if(tank&&p.c===2&&!p.buffs.bear)touch(p,[['bearform']],scene)
   touch(p,o.saves,{...scene,friend:p})
   if(o.heals)touch(p,o.heals,scene)
   // Break off a hymn that mends, if somebody notices in time.
   const singer=foes.find(b=>b.hp&&b.cast?.mend&&b.cast.left<b.cast.duration-late&&dist(p,b)<20)
   if(singer&&!o.sung?.has(singer.cast)){
    (o.sung??=new WeakSet()).add(singer.cast)
    if(Math.random()<hands[skill].kick)press(realm,p,p.kit.filter(s=>s.v.lock&&s.reflex).map(s=>[s.key]),{...scene,a:singer})
   }
   if(o.list&&!a.immune&&lineOfSight(p,a))touch(p,o.list,scene)
  }
  realm.tick(.05)
 }
 log.time=Math.round(realm.time);log.clear=step===schedule.length
 if(!log.clear)log.stuck=schedule[step]
 return log
}
if(process.argv[1]?.endsWith('delve.mjs')){
 const [level=7,runs=1,skill='usual',grade='finds',pick='']=process.argv.slice(2)
 // A fifth word picks one line-up, such as 5.1, so several can run at once.
 const [only,which]=pick.split('.')
 for(const size of [1,2,3,4,5])if(!only||+only===size)for(const [k,lineup] of lineups[size].entries())if(!which||+which===k)for(let i=0;i<runs;i++){
  const l=party(+level,lineup,{skill,grade,trace:+runs===1})
  console.log('level',level,skill,grade,'size',size,lineup.map(v=>v.join('')).join(' '),l.clear?'cleared':'stuck at '+l.stuck,'in',(l.time/60).toFixed(1)+' min','deaths',l.deaths,'wipes',l.wipes,Object.entries(l.bosses).map(([k,v])=>k+' '+v.time+'s/'+v.tries).join(', '))
 }
}
