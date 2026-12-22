import {styles,readAppearance} from '../../shared/appearance.mjs'
import {npcs,rooms,indoors,dist,lineOfSight,start,solid} from '../../shared/world.mjs'
import {grant} from './buffs.mjs'

// A save refers to a host, never to client-supplied coordinates. Keep the
// arrival on the clear strip between the bar and the common table.
const hosts=new Map(npcs.filter(n=>n.mirror).map(n=>[n.id,n]))
export const validLodging=id=>hosts.has(id)
export function hearth(p){
 const host=hosts.get(p.lodging),room=host&&rooms[host.room-1]
 if(!room||room.use!=='tavern'||solid(room.x,room.z,.54))return {...start,angle:Math.PI}
 return {x:room.x,z:room.z,angle:room.q*Math.PI/2}
}


// A hero may lower a visor anywhere. Changing the underlying face and hair
// requires the inn mirror and one payment for the entire sitting.
export function visitInn(p,m){
 if(m.t==='helm'){
  if(typeof m.hide==='boolean')p.appearance.hide=m.hide
  return
 }
 const npc=hosts.get(m.npc)
 if(!npc||indoors(p.x,p.z,p.lift)?.id!==npc.room||dist(p,npc)>=4.8||!lineOfSight(p,npc))return p.fail('Stand by the innkeeper inside the inn.')
 if(p.combat||p.gather||p.mounted)return p.fail('Finish what you’re doing and dismount first.')
 if(m.t==='lodging'){
  if(typeof m.bind!=='boolean'||(!m.bind&&p.lodging!==npc.id))return
  const destination=m.bind?npc.id:''
  if(p.lodging===destination)return
  p.lodging=destination
  p.tell('Hearthstone bound to '+(m.bind?npc.role:'Bellhaven')+'.','quest','accepted')
  return
 }
 const next=readAppearance(m.appearance)
 if(!next)return p.fail('Select a valid appearance.')
 if(Object.keys(next).every(k=>k==='hide'||next[k]===p.appearance[k]))return p.fail('Your reflection is unchanged.')
 if(p.coins<styles.fee)return p.fail('You need '+styles.fee+' copper.')
 p.coins-=styles.fee
 p.appearance=next
 p.tell('A new look for '+p.name+'  •  '+styles.fee+' copper paid.','info','coin')
}

export function hospitality(p,realm,dt){
 if(p.combat||p.dx||p.dz||!p.hp||p.buffs.rested||indoors(p.x,p.z,p.lift)?.use!=='tavern'){
  p.restTime=0;return
 }
 p.restTime=(p.restTime||0)+dt
 if(p.restTime>=8){
  grant(realm,p,'rested',900)
  p.tell('Well rested • 25% more experience from enemies for 15 minutes.','level')
  p.restTime=0
 }
}
