// Finding the way through a vault. A chase that has lost sight of its hero
// walks from door to door, the way anybody would.
import {halls,passages,spaces,below,edge,vault} from '../../shared/world/tollgrave.mjs'

const near=(s,[u,v])=>edge(s.shape,u,v)<.6
// Doors of every hall: the passage, its near end and its far end.
const doors=new Map(halls.map(h=>[h,passages.flatMap(p=>near(h,p.from)?[[p,p.from,p.to]]:near(h,p.to)?[[p,p.to,p.from]]:[])]))
const across=p=>halls.filter(h=>near(h,p.from)||near(h,p.to))
export function spaceAt(o){
 const u=o.x-vault.x,v=o.z-vault.z
 let best=Infinity,at=null
 for(const s of spaces){const d=edge(s.shape,u,v);if(d<best){best=d;at=s}}
 return at
}
const beyond=([a,b],[c,d],m)=>{const l=Math.hypot(c-a,d-b);return below(c+(c-a)/l*m,d+(d-b)/l*m)}
export function passageTo(a,to){
 const from=spaceAt(a),goal=spaceAt(to)
 if(from===goal)return to
 const seen=new Set([from]),line=[[from]]
 while(line.length){
  const path=line.shift(),last=path.at(-1)
  if(last===goal){
   const next=path[1]
   if(!from.from){
    const [,front,back]=doors.get(from).find(([p])=>p===next)
    const at=below(...front)
    return Math.hypot(at.x-a.x,at.z-a.z)>1?at:beyond(front,back,.5)
   }
   const [start,end]=near(next,from.from)?[from.to,from.from]:[from.from,from.to]
   return beyond(start,end,1.6)
  }
  for(const next of last.from?across(last):doors.get(last).map(([p])=>p))if(!seen.has(next)){seen.add(next);line.push([...path,next])}
 }
 return to
}
