import {dist,move,inside,solid} from '../../../shared/world.mjs'
import {teleport} from '../movement.mjs'
import {hit,stun,root,pull,shove,grant,shed,cool,interrupt,hush,curse,afflict,smoulder,close,members,around,power,lesson} from '../arts.mjs'
import {lull} from '../marks.mjs'
import {soothe} from '../threat.mjs'
import {summon} from '../helpers.mjs'

const cracks=(a,p)=>curse(a,p,'fracture')?.n||0
const most=p=>p.buffs.opensky?10:5+(p.gifts.sixsides?.n||0)
// Place Fractures. What no longer fits breaks open on the spot.
export function fracture(c,a,n=1){
 const {r,p}=c
 if(!a?.hp)return
 if(p.buffs.opensky)n++
 const time=20+(p.gifts.longcracks?.s||0),old=cracks(a,p),room=Math.max(0,most(p)-old)
 const wound=afflict(r,p,a,{key:'fracture',time,fall:leap})
 if(!wound)return
 wound.n=Math.min(Math.max(old,most(p)),old+n)
 const loud=p.gifts.loudbreach
 for(let over=n-room;over>0;over--){
  r.fx('echo',p,a,{k:c.s.k})
  const mult=.5*(1+(loud?.p||0)/100)
  hit(r,p,a,mult,{quiet:true,key:'breach'})
  if(loud)for(const foe of c.near(4,9,a))hit(r,p,foe,mult,{quiet:true,key:'breach'})
 }
 if(p.buffs.pocketrift&&a.hp){
  const rift=lesson(p,'pocketrift')
  r.fx('echo',p,a,{k:rift.k})
  for(let i=0;i<Math.min(n,room);i++)hit(r,p,a,rift.v.hit,{quiet:true,key:'pocketrift'})
 }
 // A mirror shows cracks as well as pain.
 if(p.gifts.houseofmirrors&&curse(a,p,'mirror')&&!c.mirrored){
  c.mirrored=true
  for(const foe of c.near(12,9,a))if(cracks(foe,p))fracture(c,foe,n)
  c.mirrored=false
 }
}
// A foe that falls hands its cracks to the next one.
function leap(a,wound,r){
 const {p}=wound,next=p.gifts.faultfinder&&around(r,a,p.gifts.faultfinder.m).filter(b=>b!==a).sort((x,y)=>dist(a,x)-dist(a,y))[0]
 if(!next)return
 r.fx('arc',a,next,{k:lesson(p,'shatter').k})
 const old=cracks(next,p),got=afflict(r,p,next,{key:'fracture',time:20,fall:leap})
 if(got)got.n=Math.min(most(p),old+wound.n)
}
const use=(a,p,n)=>{
 const wound=curse(a,p,'fracture')
 if(!wound)return 0
 const taken=Math.min(n,wound.n)
 if((wound.n-=taken)<=0)close(a,wound)
 return taken
}

const fires=new Set(['cinderbolt','flashburn','pyre','scorchedearth','backdraft','livingember','fallingstar','detonate','firemoth'])
const span=p=>6+(p.gifts.slowmatch?.s||0)
export function kindle(r,p,a,amount){
 const eternal=p.gifts.eternalflame
 smoulder(r,p,a,{key:'burn',time:6,lasts:span(p),amount,
  shown:h=>Math.round(h.mult*100),
  keep:eternal?foe=>foe.hp<foe.maxHp*eternal.p/100:undefined})
 ablaze(r,p,a)
}
const heat=(a,p)=>curse(a,p,'burn')?.mult||0
function ablaze(r,p,a){
 if(!p.kit.some(s=>s.key==='pyre')||heat(a,p)<=.8||p.buffs.ablaze||r.time<(p.ablazeAt||0))return
 p.ablazeAt=r.time+(p.gifts.chainreaction?.s||8)
 p.blazing=a
 grant(r,p,'ablaze',10)
}
export const acts={
 loosethread(c){c.hit(c.v.hit)},
 blinkstep(c){
  const {p,v}=c
  // Step the way the hero is running, or straight ahead when standing still.
  const angle=p.dx||p.dz?Math.atan2(p.dx,p.dz):p.angle,casting=p.casting
  move(p,Math.sin(angle)*v.far,Math.cos(angle)*v.far);teleport(p)
  p.casting=casting
  shed(p,'chill')
 },
 sharedthread(c){
  const force=1+c.v.rise/100
  for(const friend of members(c.p))if(friend.hp&&dist(c.p,friend)<=c.s.radius)c.buff('sharedthread',3600,friend,{dealt:force,healing:force})
 },
 snip(c){
  if(interrupt(c,c.a,c.v.lock)){if(c.p.gifts.sharpscissors)c.p.cd[c.s.id]=Math.max(.1,c.p.cd[c.s.id]-c.p.gifts.sharpscissors.s)}
  else hush(c.a,c.v.lock)
 },
 foldedlight(c){c.ward(c.v.ward,c.v.time)},
 snag(c){
  const {p,v}=c,barbs=p.gifts.barbedthreads
  for(const foe of c.foes()){
   root(foe,v.root)
   if(barbs)c.mark(foe,'caught',v.root+barbs.s,{slow:barbs.p})
  }
 },
 papercrane(c){
  const {p}=c,confetti=p.gifts.confetti
  lull(c.r,p,c.a,'crane',c.v.time,{room:1+(p.gifts.origami?.n||0),wake:confetti&&(foe=>stun(foe,confetti.s))})
 },
 unpick(c){
  const {a}=c
  if(a.marks){
   const boon=[...a.marks].find(([,m])=>m.boon)
   if(boon)a.marks.delete(boon[0])
   if(a.cast?.mend)a.cast=null
  }else for(const id of ['silence','chill','bleed'])if(a.buffs[id])return shed(a,id)
 },
 threeofyou(c){
  const {r,p,v}=c
  const angry=r.mobs.filter(a=>a.threat.has(p.id)).map(a=>[a,a.threat.get(p.id)])
  soothe(r,p)
  c.buff('threeofyou',v.time)
  for(let i=0;i<2;i++){
   const h=summon(r,p,'copy',{time:v.time,hp:p.maxHp*.5,bite:(p.gifts.companyofthree?.v||0)/100,limit:2,spread:2.2})
   for(const [a,n] of angry)if(!a.boss)a.threat.set(h.id,n*1.4+1)
  }
 },
 waygate(c){
  const {r,p,a,v}=c,doors=[{x:p.x,z:p.z},{x:a.x,z:a.z}],passed=new Map([[p,r.time+3]])
  r.pulses=r.pulses.filter(t=>!(t.p===p&&t.key==='waygate'))
  const step=()=>{
   for(const friend of members(p)){
    if(!friend.hp||r.time<(passed.get(friend)||0)||!r.players.has(friend.id))continue
    const i=doors.findIndex(d=>dist(d,friend)<1.15)
    if(i<0)continue
    const to=doors[1-i]
    passed.set(friend,r.time+4)
    r.fx('blink',friend,friend,{k:c.s.k,from:doors[i]})
    Object.assign(friend,{x:to.x,z:to.z,casting:null,gather:null});teleport(friend)
   }
  }
  c.field(v.time,doors[0],step,{every:.2,radius:1.3})
  c.field(v.time,doors[1],()=>{},{every:1,radius:1.3})
 },
 nowhere(c){
  const {p,v}=c
  c.buff('nowhere',v.time)
  if(p.gifts.somewhere)c.restore(p.gifts.somewhere.p)
  const here=p.gifts.here
  if(here)for(const foe of c.foes(here.m))c.hit(here.v/100,foe)
 },
 borrowedtime(c){
  const {p,v}=c
  for(const friend of members(p)){
   if(!friend.hp||dist(p,friend)>c.s.radius||friend.buffs.spent)continue
   c.buff('borrowedtime',v.time,friend,{haste:v.haste/100,rush:v.haste/100})
   c.buff('spent',300,friend)
  }
  if(p.gifts.interest)c.buff('interest',v.time,p,{dealt:1+p.gifts.interest.p/100})
 },
 afterimage(c){
  const {p,from}=c
  p.anchor={...from,hp:p.hp}
  c.buff('afterimage',c.v.time)
 },

 riftbolt(c){c.hit(c.v.hit)},
 shatter(c){
  const {p,a,v}=c,n=use(a,p,99)
  c.hit(v.hit+v.each*n)
  const stay=p.gifts.unmaking
  if(stay&&n>=5&&a.hp){const w=afflict(c.r,p,a,{key:'fracture',time:20,fall:leap});if(w)w.n=stay.n}
 },
 splinter(c){
  const {a,v,s}=c,others=c.near(s.radius,v.count-1)
  if(!others.length){
   for(let i=0;i<v.count;i++){c.hit(v.hit*.5);fracture(c,a)}
   return
  }
  for(const foe of [a,...others]){if(foe!==a)c.arc(a,foe);c.hit(v.hit,foe);fracture(c,foe)}
 },
 rendspace(c){c.hit(c.v.hit);c.every(.18,1,()=>{c.hit(c.v.hit)})},
 seam(c){tear(c,c.a,c.p.angle)},
 voidneedle(c,task){
  const {p,a,v}=c,free=(p.gifts.deepneedle?.n||0)>=Math.round(c.s.channel/c.s.every)-task.times+1
  c.fx('tick',a)
  const deep=cracks(a,p)>0
  if(deep&&!free)use(a,p,1)
  c.hit(v.tick*(deep?2:1))
 },
 slip(c){
  const {p,a,v,s}=c,n=Math.min(v.most,cracks(a,p))
  if(!n)return
  for(const foe of c.near(s.radius,v.count)){c.arc(a,foe);fracture(c,foe,n)}
  if(p.gifts.bothways)fracture(c,a,n)
 },
 mirrorwound(c){afflict(c.r,c.p,c.a,{key:'mirror',time:c.v.time,share:c.v.share/100,reach:c.s.radius})},
 eventhorizon(c){
  const {p,a,v,s}=c
  c.every(.25,Math.round(v.wait/.25),task=>{
   for(const foe of c.foes(s.radius,a))pull(foe,a,Math.max(.8,dist(foe,a)*.78))
   if(task.times>1)return
   c.fx('field',a,{radius:s.radius})
   for(const foe of c.foes(s.radius,a)){
    c.hit(v.hit,foe);fracture(c,foe)
    if(p.gifts.undertow)root(foe,p.gifts.undertow.s)
   }
  },{center:{x:a.x,z:a.z},radius:s.radius,span:v.wait,until:c.r.time+v.wait})
 },
 worldsplitter(c){
  const {p,a,v}=c,n=v.hit+v.each*cracks(a,p)
  c.hit(n)
  for(const foe of c.near())c.hit(n,foe)
  if(p.gifts.foldthemap&&p.buffs.opensky)tear(c,a,p.angle)
 },
 opensky(c){c.buff('opensky',c.v.time)},
 pocketrift(c){c.buff('pocketrift',c.v.time)},

 cinderbolt(c){c.hit(c.v.hit)},
 flashburn(c){c.hit(c.v.hit,c.a,{certain:true})},
 pyre(c){c.hit(c.v.hit)},
 scorchedearth(c){
  c.field(c.v.time,c.a,at=>{
   c.fx('field',at,{radius:c.s.radius})
   for(const foe of c.foes(c.s.radius,at))c.hit(c.v.tick,foe)
  })
 },
 backdraft(c){
  const {p,v}=c
  for(const foe of c.front(c.s.radius,.1)){
   c.hit(v.hit,foe);shove(foe,p,4.5);c.mark(foe,'scorched',v.time,{slow:v.slow})
  }
  if(p.gifts.hotwind)c.buff('hotwind',p.gifts.hotwind.s,p,{speed:p.gifts.hotwind.p/100})
 },
 detonate(c){
  const {p,a,v}=c,burn=curse(a,p,'burn')
  if(!burn)return
  const rest=burn.mult*burn.left*v.more/100,keep=p.gifts.secondbang
  if(keep)burn.mult*=keep.p/100
  else close(a,burn)
  c.hit(rest)
  const share=(p.gifts.biggerbang?.p||v.share)/100
  for(const foe of c.near())c.hit(rest*share,foe,{quiet:true})
 },
 wildfire(c){
  const {r,p,a}=c,burn=curse(a,p,'burn'),more=1+(p.gifts.fuel?.p||0)/100
  if(!burn)return
  for(const foe of c.near()){
   c.arc(a,foe)
   const rest=heat(foe,p),want=burn.mult*more
   if(rest<want)kindle(r,p,foe,(want-rest)*6)
  }
 },
 livingember(c){ember(c,c.a)},
 hearthskin(c){c.buff('hearthskin',c.v.time,c.p,{taken:1-c.v.cut/100,burn:c.v.burn})},
 fallingstar(c){
  const {p,a,v,s}=c
  const land=(at,mult,radius,wait)=>c.every(wait,1,()=>{
   c.fx('comet',at,{radius})
   const foes=c.foes(radius,at)
   for(const foe of foes)c.hit(mult/foes.length,foe)
   // Everybody it hits burns as if they had been alone.
   for(const foe of foes)if(foe.hp&&foes.length>1)kindle(c.r,p,foe,mult*(1-1/foes.length)*.3)
  },{center:{x:at.x,z:at.z},radius,span:wait,until:c.r.time+wait})
  land(a,v.hit,s.radius,v.wait)
  const more=p.gifts.showerofstars
  if(more)for(let i=0;i<more.n;i++){
   const turn=i*Math.PI+p.angle+1.2,at={x:a.x+Math.sin(turn)*4,z:a.z+Math.cos(turn)*4}
   if(inside(at.x,at.z)&&!solid(at.x,at.z,.1))land(at,more.v/100,3.5,v.wait+.5*(i+1))
  }
 },
 furnaceheart(c){c.buff('furnaceheart',c.v.time)},
 firemoth(c){c.dot(c.a,c.v.time,c.v.tick)}
}
// A line of torn ground, along the way the hero is looking.
function tear(c,at,angle){
 const s=lesson(c.p,'seam')||c.s,{length,width}=s,u=Math.sin(angle),v=Math.cos(angle)
 const from={x:at.x-u*length/2,z:at.z-v*length/2}
 let beat=0
 c.field(s.v.time,at,()=>{
  beat++
  for(const foe of c.line(length,width,from,angle)){
   hit(c.r,c.p,foe,s.v.tick,{key:'seam'})
   if(beat%2===0)fracture(c,foe)
  }
 },{radius:length/2,line:[u,v,length,width],k:s.k})
}
function ember(c,a){
 const {r,p,v,s}=c
 afflict(r,p,a,{key:'ember',time:v.time,drunk:0,
  end(foe,h){
   r.fx('bloom',p,foe,{k:s.k,radius:s.radius})
   const mult=v.hit+h.drunk*v.share/100/power(p)
   for(const b of [foe,...c.near(s.radius,9,foe)])c.hit(mult,b)
  },
  fall(foe,h){
   const next=p.gifts.petsalamander&&c.near(12,1,foe)[0]
   if(!next)return
   c.arc(foe,next);ember(c,next)
   const mine=curse(next,p,'ember')
   if(mine)Object.assign(mine,{drunk:h.drunk,left:Math.max(1.5,h.left)})
  }})
}
export const innate={

 0:[
  ['luck',({p,a})=>p.gifts.hairline&&cracks(a,p)>=5?p.gifts.hairline.p/100:0],
  ['hit',({r,p,a,n,key})=>{
   const glass=key!=='mirror'&&curse(a,p,'mirror')
   if(!glass)return
   for(const foe of around(r,a,glass.reach))if(foe!==a&&cracks(foe,p)){
    r.fx('arc',a,foe,{k:lesson(p,'mirrorwound').k})
    hit(r,p,foe,Math.max(1,n*glass.share),{quiet:true,raw:true,sure:true,key:'mirror'})
   }
  }]
 ],
 1:[
  ['hit',({r,p,a,n,crit,key})=>{
   if(!fires.has(key)||key==='detonate'||!a.hp)return
   const drunk=curse(a,p,'ember')
   if(drunk&&key!=='livingember')drunk.drunk+=n
   const share=(30+(p.gifts.kindling?.p||0))/100*(crit&&p.gifts.drytinder?2:1)
   kindle(r,p,a,n*share/power(p))
  }],
  ['tear',({r,p,a,n,key})=>{if(key==='firemoth'&&a.hp)kindle(r,p,a,n*.3/power(p))}],
  ['struck',({r,p,a})=>{if(p.buffs.hearthskin&&a?.hp&&a.hexes)kindle(r,p,a,p.force.hearthskin?.burn||.6)}]
 ]
}
export const gifts={
 ashtoash:{edge({p,v,a}){return heat(a,p)>.8?1+v.p/100:1}}
}
export const inline=['sharpscissors','origami','confetti','barbedthreads','somewhere','here','companyofthree','interest','longcracks','loudbreach','faultfinder','deepneedle','sixsides','bothways','undertow','unmaking','foldthemap','houseofmirrors','slowmatch','kindling','hotwind','biggerbang','secondbang','fuel','petsalamander','chainreaction','showerofstars','eternalflame']
const burning=[(p,t)=>{if(p.buffs.furnaceheart)t.certain=true}]
export const rules={
 worldsplitter:[(p,t)=>{if(p.gifts.foldthemap&&p.buffs.opensky)t.quick=true}],
 pyre:[(p,t,s,a)=>{if(p.buffs.ablaze&&(!a||a===p.blazing)){t.quick=true;t.uses.push('ablaze')}},...burning],
 cinderbolt:burning,scorchedearth:burning,backdraft:burning,fallingstar:burning,livingember:burning,detonate:burning
}
export const checks={
 worldsplitter:({p,s,a})=>cracks(a,p)<s.v.need?'Needs '+s.v.need+' Fractures.':'',
 papercrane:({a})=>a.boss?a.name+' cannot be folded.':'',
 slip:({p,a})=>cracks(a,p)?'':'There are no Fractures to copy.',
 detonate:({p,a})=>curse(a,p,'burn')?'':'Nothing burns there.',
 wildfire:({p,a})=>curse(a,p,'burn')?'':'Nothing burns there.',
 borrowedtime:({p})=>p.buffs.spent?'You still have to repay the last time.':''
}
export const plants={fracture,burn:()=>{}}
export const habits={
 1:(r,p,dt)=>{if(p.buffs.furnaceheart)cool(p,'flashburn',dt)}
}
