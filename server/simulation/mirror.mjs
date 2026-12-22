import {styles,readAppearance} from '../../shared/appearance.mjs'
import {npcs,indoors,dist,lineOfSight} from '../../shared/world.mjs'

// A hero may lower a visor anywhere. Changing the underlying face and hair
// requires the inn mirror and one payment for the entire sitting.
export function mirror(p,m){
 if(m.t==='helm'){
  if(typeof m.hide==='boolean')p.appearance.hide=m.hide
  return
 }
 const npc=npcs.find(n=>n.id===m.npc&&n.mirror)
 if(!npc||indoors(p.x,p.z)?.id!==npc.room||dist(p,npc)>=4.8||!lineOfSight(p,npc))return p.fail('Stand by the innkeeper to use the mirror.')
 if(p.combat||p.gather||p.mounted)return p.fail('Finish what you’re doing and dismount first.')
 const next=readAppearance(m.appearance)
 if(!next)return p.fail('Select a valid appearance.')
 if(Object.keys(next).every(k=>k==='hide'||next[k]===p.appearance[k]))return p.fail('Your reflection is unchanged.')
 if(p.coins<styles.fee)return p.fail('You need '+styles.fee+' copper.')
 p.coins-=styles.fee
 p.appearance=next
 p.tell('A new look for '+p.name+'  •  '+styles.fee+' copper paid.','info','coin')
}
