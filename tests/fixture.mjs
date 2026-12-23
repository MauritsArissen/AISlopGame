import {pathsByClass,lessons,starter} from '../shared/spellbook.mjs'
import {Realm} from '../server/simulation/realm.mjs'
import {newCharacter} from '../server/simulation/character.mjs'
import {npcs,spawns,trees} from '../shared/world.mjs'
import {spawn} from '../server/simulation/combat.mjs'

// Both sides of the pollarded orchard tree are level and open. Use this
// same trunk for friendly, hostile, area, loot and pursuit visibility.
const orchard=trees.find(t=>t.x===-6&&t.z===57)
export function byTree(dx,dz=0){
 return {x:orchard.x+dx,z:orchard.z+dz}
}

// Open country, far from towns, fires and roads. Nobody is safe here.
export const field={x:-294,z:-36}

// Teach every lesson of a specialization. Ranks and talents follow the level.
export function master(p,level=18,spec=p.spec,talents){
 const path=pathsByClass[p.c][spec]
 p.level=level;p.spec=spec
 p.learned=[...Array(lessons).keys()]
 p.ranks=p.learned.map(id=>Math.max(1,path.spells[id].ranks.filter(r=>r.level<=level).length))
 p.talents=talents||starter(path,level)
 p.refresh();p.hp=p.maxHp;p.energy=p.maxMana
 return p
}
// Name talents by their letters in the kit: first the class side, then the
// specialization. A capital letter takes the second option of a choice.
export function talented(c,spec,...sides){
 const {tree}=pathsByClass[c][spec],ranks=tree.map(()=>0)
 for(const [side,letters] of sides.entries())for(const l of letters)ranks[tree.find(n=>n.side===side&&n.letter===l.toLowerCase()).id]+=l===l.toLowerCase()?1:2
 return ranks
}
export function fixture({population=false,mastered=false}={}){
 const realm=new Realm()
 if(!population)realm.mobs=[]
 const players=new Map()
 function add(name='Eira',c=0,style=0){
  const queue=[]
  const p=realm.login(newCharacter(name,c,style),m=>queue.push(structuredClone(m)))
  if(mastered)master(p,typeof mastered==='number'?mastered:1)
  players.set(p.id,queue)
  return p
 }
 function mob(type='wolf',x=0,z=10){
  const a=spawn({type,x,z},realm.mobs.length)
  realm.mobs.push(a)
  return a
 }
 const send=(p,t,args={})=>realm.command(p,{t,...args})
 const place=(p,at)=>{
  const {x,z}=typeof at==='string'?npcs.find(o=>o.id===at):at
  p.x=x;p.z=z;p.dx=p.dz=0
 }
 const tick=seconds=>{for(let i=0;i<Math.round(seconds*20);i++)realm.tick(.05)}
 const messages=p=>players.get(p.id)
 const join=(p,q)=>{send(p,'invite',{id:q.id});send(q,'join',{id:p.id})}
 return {realm,add,mob,send,place,tick,messages,join}
}
