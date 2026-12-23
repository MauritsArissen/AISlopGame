// Index the observers for each pass. A creature that steps over a cell edge,
// gets pulled or dies can be discovered at its current position immediately.
// Iterating in login and spawn order preserves aggro ties and target cycling.
import {bounds} from '../../shared/world.mjs'
import {standing} from './threat.mjs'
import {markIds} from '../../shared/classes.mjs'
import {slowness,weakness} from './marks.mjs'

const size=24
const place=new Map(markIds.map((id,i)=>[id,i]))
// An ability by its number in the arsenal, anything else by its place among
// the marks, counted down from minus one.
const wire=h=>[h.k>=0?h.k:-1-(place.get(h.key)??0),Math.ceil(h.left),h.shown?.(h)??h.n??1]
const width=Math.ceil((bounds.east-bounds.west)/size)+10,rows=Math.ceil((bounds.south-bounds.north)/size)+10
const col=x=>Math.floor((x-bounds.west)/size)+5
const line=z=>Math.floor((z-bounds.north)/size)+5
const key=(x,z)=>col(x)+line(z)*width
const sight=58
const awake=sight+7
function visit(p,radius,callback){
 const minX=col(p.x-radius),maxX=col(p.x+radius)
 for(let row=line(p.z-radius);row<=line(p.z+radius);row++){
  const first=minX+row*width,last=maxX+row*width
  for(let i=first;i<=last;i++)callback(i)
 }
}
export class Visibility{
 constructor(){
  this.active=new Uint8Array(width*rows)
  this.targets=new Map()
  this.spectators=new Map()
 }
 prepare(players){
  this.active.fill(0)
  this.targets.clear()
  const wake=i=>{this.active[i]=1}
  for(const p of players.values()){
   visit(p,awake,wake)
   if(p.hp)visit(p,18,i=>{
    const candidates=this.targets.get(i)
    if(candidates)candidates.push(p)
    else this.targets.set(i,[p])
   })
  }
 }
 awake(a){return this.active[key(a.x,a.z)]===1}
 candidates(a){return this.targets.get(key(a.x,a.z))}

 collect(players,mobs,round,stage={players}){
  const out=new Map()
  this.spectators.clear()
  for(const p of players.values()){
   const recipient={p,visible:[]}
   out.set(p,recipient.visible)
   visit(p,sight,i=>{
    const list=this.spectators.get(i)
    if(list)list.push(recipient)
    else this.spectators.set(i,[recipient])
   })
  }
  for(const a of mobs){
   if(a.gone)continue
   const list=this.spectators.get(key(a.x,a.z))
   if(!list)continue
   let data,marks
   for(const {p,visible} of list){
    const dx=p.x-a.x,dz=p.z-a.z
    if(dx*dx+dz*dz>=sight*sight)continue
    data??=[a.id,a.type,round(a.x),round(a.z),round(a.angle),a.hp,+a.walk,a.victim,a.cast,a.root>0,a.stun>0]
    // Only its author sees how long a wound will last.
    const own=a.hexes.filter(h=>h.p===p)
    // And everybody learns only their own place on its list.
    const stand=a.threat.size?standing(stage,a,p):null
    const state=(slowness(a)<1)+2*(weakness(a)<1)+4*!!a.immune+8*!!a.flight+16*!!a.returning
    marks??=[...a.marks].map(([id,m])=>[place.get(id),Math.ceil(m.left),m.n||1])
    visible.push(own.length||state||stand!==null||marks.length?[...data,own.map(wire),state,stand,...(marks.length?[marks]:[])]:data)
   }
  }
  return out
 }
}

// Only exact simulation-issued IDs may address an array element. Spawn
// order stays stable for the whole realm, including through respawns.
export function creature(r,id){
 if(typeof id!=='string'||id[0]!=='e')return
 const index=Number(id.slice(1))-(r.base||0)
 if(Number.isInteger(index)&&index>=0&&index<r.mobs.length){
  const a=r.mobs[index]
  if(a.id===id)return a
 }
}
