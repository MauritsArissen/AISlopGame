// What clings to a foe. A mark is there for everybody to see and to profit
// from: it slows, weakens, softens or puts to sleep. A wound belongs to one
// hero, and may tick, count and end in its own way.
import {marks as known} from '../../shared/classes.mjs'

const deaf=a=>!a?.hp||a.immune||a.returning
export function mark(a,id,left,force={}){
 if(deaf(a))return
 if(!known[id])throw Error('Nobody described the mark '+id)
 const old=a.marks.get(id),m=old||{n:1}
 Object.assign(m,force,{left:Math.max(old?.left||0,left)})
 if(!old)a.marks.set(id,m)
 return m
}
export const marked=(a,id)=>a.marks.get(id)
const most=(a,trait)=>{
 let n=0
 for(const m of a.marks.values())if(m[trait]>n)n=m[trait]
 return n
}
const each=(a,trait,sign)=>{
 let n=1
 for(const m of a.marks.values())if(m[trait])n*=1+sign*m[trait]/100
 return n
}
// Only the strongest slow counts, and a boss feels half of it. Everything
// else adds up.
export const slowness=a=>a.marks.size?1-most(a,'slow')/100*(a.boss?.5:1):1
export const lag=a=>a.marks.size?1-most(a,'lag')/100*(a.boss?.5:1):1
export const weakness=a=>a.marks.size?Math.max(.4,each(a,'weak',-1)):1
export const frailty=a=>a.marks.size?each(a,'taken',1):1
// Hide and iron turn a fifth of every blow made by hand. What melts them is
// worth something to all who fight that way.
const hide=.2
export function pierced(a,extra=0){
 let left=1-extra
 for(const m of a.marks.values())if(m.melt)left-=m.melt/100
 return (1-hide*Math.max(0,left))/(1-hide)
}

// Asleep, folded or knocked out: harmless until something hurts it.
export const napping=a=>{
 for(const m of a.marks.values())if(m.nap)return true
 return false
}
export function lull(r,p,a,id,time,{room=1,wake,sound=false}={}){
 if(deaf(a)||a.still)return false
 if(a.boss)return void p.fail(a.name+' does not sleep.')
 // A hero can only keep so many of them asleep.
 const others=r.mobs.filter(b=>b!==a&&b.marks.get(id)?.nap===p)
 for(const b of others.slice(0,Math.max(0,others.length+1-room)))b.marks.delete(id)
 a.cast=null;a.flight=null
 mark(a,id,time,{nap:p,wake,sound})
 return true
}
export function rouse(r,a){
 for(const [id,m] of a.marks)if(m.nap){
  if(m.sound){m.sound=false;continue}
  a.marks.delete(id);m.wake?.(a)
 }
}
export function tickMarks(a,dt){
 for(const [id,m] of a.marks)if((m.left-=dt)<=.00001)a.marks.delete(id)
}

// Damage over time belongs to one hero and one ability. Renewing it never
// loses the tick already on its way.
export function afflict(r,p,a,{key,k=-1,time,mult=0,...more}){
 if(deaf(a))return
 const old=a.hexes.find(h=>h.p===p&&h.key===key)
 if(old)return Object.assign(old,more,{left:Math.max(old.left,time),mult:Math.max(mult,old.mult)})
 const wound={p,key,k,left:time,next:1,mult,n:1,...more}
 a.hexes.push(wound)
 return wound
}
// A pool of damage that burns away evenly. What is added starts the time
// again and carries over whatever was left.
export function smoulder(r,p,a,{key,k=-1,time,lasts=time,amount,...more}){
 if(deaf(a)||!(amount>0))return
 const old=wound(a,p,key),rest=old?old.mult*Math.min(old.left,time):0
 const h=afflict(r,p,a,{key,k,time:lasts,...more})
 h.mult=(rest+amount)/time
 h.left=lasts
 return h
}
export const wound=(a,p,key)=>a.hexes?.find(h=>h.p===p&&h.key===key)
export function close(a,h){
 const i=a.hexes.indexOf(h)
 if(i>=0)a.hexes.splice(i,1)
}
export const bleeding=(a,p)=>a.hexes.some(h=>h.bleed&&(!p||h.p===p))
