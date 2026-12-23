import {pathsByClass,startingBar,starter,knows} from '../shared/spellbook.mjs'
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

// Teach every lesson of a path. Talents follow the level.
export function master(p,level=18,spec=p.spec,talents){
 const path=pathsByClass[p.c][spec]
 p.level=level;p.spec=spec
 p.learned=[...Array(path.lessons).keys()]
 p.talents=talents||starter(path,level)
 p.bar=startingBar(path,s=>knows(p,s.id))
 p.refresh();p.hp=p.maxHp;p.energy=p.maxMana
 p.cd=p.kit.map(()=>0);p.used=p.kit.map(()=>0)
 return p
}
// Two blows can only be compared without lucky ones. New stats, which come with
// every boon, would otherwise bring the luck back.
export const luckless=p=>Object.defineProperty(p,'crit',{get:()=>-9,set(){},enumerable:true,configurable:true})
// Talents by their short names. A name can appear twice for a second point,
// and an option of a choice goes by its own name.
export function talented(c,spec,names=''){
 const {tree}=pathsByClass[c][spec],ranks=tree.map(()=>0)
 for(const name of names.split(/\s+/).filter(Boolean)){
  const node=tree.find(n=>n.key===name||n.options?.some(o=>o.key===name))
  if(!node)throw Error('No such talent: '+name)
  if(node.options)ranks[node.id]=1+node.options.findIndex(o=>o.key===name)
  else ranks[node.id]++
 }
 return ranks
}
export function fixture({population=false,mastered=false}={}){
 const realm=new Realm()
 if(!population)realm.mobs=[]
 const players=new Map()
 function add(name='Eira',c=0,style=0,spec=0){
  const queue=[]
  const p=realm.login(newCharacter(name,c,style,spec),m=>queue.push(structuredClone(m)))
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
