import {actorFields} from '../../shared/protocol.mjs'

// Snapshots travel over an ordered reliable channel. Every join and each
// periodic baseline fully replace the previous view, including despawns.
const signature=x=>x!==null&&typeof x==='object'?JSON.stringify(x):x
function changed(cache,key,value){
 const info=signature(value)
 if(cache[key]===info)return false
 cache[key]=info
 return true
}
function removeMissing(cache,seen,drop){
 for(const id of cache.keys())if(!seen.has(id)){
  cache.delete(id)
  drop.push(id)
 }
}

// The realm creates one public roster per tick. Compute its bitmasks once
// for all connections. Private state and visibility remain per player.
export class RosterChanges{
 constructor(){this.users=new Map()}
 encode(roster){
  if(this.frame?.current===roster)return this.frame
  const seen=new Set(),drop=[],users=[]
  for(const user of roster){
   const {id}=user
   seen.add(id)
   let cache=this.users.get(id)
   const joined=!cache
   if(joined)this.users.set(id,cache={})
   let delta=[id,0]
   for(let i=0;i<actorFields.length;i++){
    const field=actorFields[i],value=user[field]
    if(changed(cache,field,value)){
     delta[1]|=1<<i
     delta.push(value)
    }
   }
   if(joined)users.push(user)
   else if(delta[1])users.push(delta)
  }
  removeMissing(this.users,seen,drop)
  this.frame={previous:this.frame?.current,current:roster,users,drop}
  return this.frame
 }
}
export class Replicator{
 constructor(roster=new RosterChanges()){
  this.counter=0
  this.roster=roster
  this.enemies=new Map()
 }
 encode(state){
  if(state.t!=='state')return state
  const roster=this.roster.encode(state.users)
  const full=(this.counter++%300===0)||this.last!==roster.previous
  this.last=state.users
  if(full){
   this.hero={};this.lists={}
   this.enemies.clear()
  }
  const packet={t:'delta',time:state.time}
  for(const key of ['party','depleted','fields','post'])if(changed(this.lists,key,state[key]))packet[key]=state[key]
  const privateChanges={}
  for(const [key,value] of Object.entries(state.me))if(changed(this.hero,key,value))privateChanges[key]=value
  if(Object.keys(privateChanges).length)packet.me=privateChanges
  const {users}=roster
  const seen=new Set(),drop=roster.drop.slice(),monsters=[]
  for(let enemy of state.monsters){
   const id=enemy[0],value=JSON.stringify(enemy)
   seen.add(id)
   if(this.enemies.get(id)===value)continue
   this.enemies.set(id,value);monsters.push(enemy)
  }
  removeMissing(this.enemies,seen,drop)
  if(users.length)packet.users=users
  if(monsters.length)packet.monsters=monsters
  if(drop.length)packet.drop=drop
  return full?state:packet
 }
}
