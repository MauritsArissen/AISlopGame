import {actorFields} from '../shared/protocol.mjs'

export class Snapshots{
 apply(m){
  if(m.t==='state'){
   this.users=new Map(m.users.map(u=>[u.id,u]))
   this.monsters=new Map(m.monsters.map(a=>[a[0],a]))
   this.state=m
   return m
  }
  for(const id of m.drop||[]){
   this.users.delete(id)
   this.monsters.delete(id)
  }
  for(const change of m.users||[]){
   if(!Array.isArray(change)){this.users.set(change.id,change);continue}
   const [id,mask]=change
   const user={...this.users.get(id)}
   let k=2
   for(let i=0;i<actorFields.length;i++)if(mask&(1<<i))user[actorFields[i]]=change[k++]
   this.users.set(id,user)
  }
  for(const enemy of m.monsters||[])this.monsters.set(enemy[0],enemy)
  const old=this.state
  return this.state={
   t:'state',time:m.time,me:m.me?{...old.me,...m.me}:old.me,
   users:m.users||m.drop?[...this.users.values()]:old.users,
   monsters:m.monsters||m.drop?[...this.monsters.values()]:old.monsters,
   post:m.post||old.post,
   depleted:m.depleted||old.depleted,party:m.party||old.party,fields:m.fields||old.fields
  }
 }
}

