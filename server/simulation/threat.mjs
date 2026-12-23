// Every creature keeps a list of who has hurt it and how much. It goes for
// the name at the top, but it takes a clear lead to make it turn around.
import {dist} from '../../shared/world.mjs'
import {pathFor} from '../../shared/spellbook.mjs'

export const tank=p=>pathFor(p).role==='Tank'
// Guardians draw attention with every blow. A helper does the same for a
// hero who hunts alone, and holds back when there is a party.
export const grip=3
const zeal=(p,by)=>by?p.group?.size>1?1:grip:(tank(p)?grip:1)*(p.buffs.paleoil?.75:1)
export function rile(a,p,n,by){
 if(a.returning)return
 // Somebody else can get the blame for a while.
 if(p.buffs.framejob&&p.scapegoat?.hp&&!by)p=p.scapegoat
 const id=by?.id||p.id
 a.threat.set(id,(a.threat.get(id)||0)+n*zeal(p,by))
 if(by&&!a.threat.has(p.id))a.threat.set(p.id,0)
}
// Whoever slips out of sight for a moment is hated half as much.
export function soothe(r,p,share=.5){
 if(tank(p))return
 for(const a of r.mobs)if(a.threat.has(p.id)&&!a.taunt)a.threat.set(p.id,a.threat.get(p.id)*share)
}
// Struck off every list. A creature with nobody left on it goes home.
export function forget(r,p){
 const all=[p.id,...(p.helpers||[]).map(h=>h.id)]
 for(const a of r.mobs)for(const id of all)a.threat.delete(id)
 p.combat=0
}
// A helper's name ends in that of its hero: w12.p3.
export function being(r,id){
 if(id[0]!=='w')return r.players.get(id)
 return r.players.get(id.slice(id.indexOf('.')+1))?.helpers.find(h=>h.id===id)
}
export const master=(r,t)=>t.owner?r.players.get(t.owner):t
// Up close it takes a tenth more threat than the present target has. From a
// distance it takes three tenths.
export const margin=(a,t)=>dist(a,t)<=a.reach+3?1.1:1.3

// Strike everyone off who has fallen or got away, then pick the target.
export function choose(r,a){
 const present=[]
 let held=null
 for(const [id,n] of a.threat){
  const t=being(r,id)
  // Nobody down below ever loses interest because you ran far enough.
  const lost=!t||!a.below&&dist(t,a)>48
  if(!t?.hp||lost){a.threat.delete(id);if(lost)a.contributors.delete(id);continue}
  if(id===a.victim)held=t
  present.push([t,n])
 }
 if(held&&a.taunt)return held
 const mine=held?a.threat.get(a.victim):0
 let best=held,most=held?mine:-1
 for(const [t,n] of present)if(t!==held&&n>most&&(!held||n>mine*margin(a,t))){best=t;most=n}
 return best
}
// How close a hero is to the top, for the people who need to know. Below a
// hundred it is the share of what would turn the creature around. From a
// hundred up it is their fight, and the rest is how safe their lead is.
export function standing(r,a,p){
 const mine=a.threat.get(p.id)
 if(mine===undefined||!a.victim)return null
 const step=n=>Math.round(n*20)*5
 if(a.victim!==p.id){
  const held=a.threat.get(a.victim)||0
  return held?Math.min(95,step(mine/(held*margin(a,p)))):mine?95:0
 }
 let rival=0
 for(const [id,n] of a.threat){
  const t=id!==p.id&&being(r,id)
  if(t)rival=Math.max(rival,n/margin(a,t))
 }
 return 100+(rival?Math.max(0,step(1-rival/Math.max(1,mine))):100)
}
