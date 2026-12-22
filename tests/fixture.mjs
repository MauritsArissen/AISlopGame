import {spellbooks} from '../shared/spellbook.mjs'
import {Realm} from '../server/simulation/realm.mjs'
import {newCharacter} from '../server/simulation/character.mjs'
import {npcs,spawns} from '../shared/world.mjs'
import {spawn} from '../server/simulation/combat.mjs'

export function fixture({population=false,mastered=false}={}){
 const realm=new Realm()
 if(!population)realm.mobs=[]
 const players=new Map()
 function add(name='Eira',c=0,style=0){
  const queue=[]
  const p=realm.login(newCharacter(name,c,style),m=>queue.push(structuredClone(m)))
  if(mastered)p.learned=spellbooks[c].map(s=>s.id)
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

