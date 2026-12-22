import {Mesh,stride} from '../render/mesh.mjs'
import {S} from '../render/math.mjs'
import {outfit} from './people/identity.mjs'
import {head} from './head.mjs'
import {torso,waist,skirt} from './people/tailoring.mjs'
import {arm,bracer,hand,thigh,greave,shoe,mantle} from './people/limbs.mjs'
import {cloak} from './people/cloak.mjs'
import {sash,sleeve,forearm,trousers,gaiter,slippers} from './people/travel.mjs'
import {mailbag,cap} from './people/post.mjs'
import {arms,mask} from './people/equipment.mjs'

// A slot always occupies the same bind space. Exchanging a chest piece
// keeps the head, held objects, boots and other independent parts intact.
export const equipment={
 head:['base','hood','visor','regent'],
 shirt:['base','homespun','linen','tide'],
 chest:['base','mail','robe'],
 pants:['base','trousers','breeches','chausses'],
 feet:['base','shoes','boots','wing'],
 hands:['base','grips','fists'],
 weapon:['starter','dawn','star']
}

export function costume(actor,slot){
 const m=new Mesh(),a=outfit(actor),player=!a.civil&&!a.foe
 const plain=player&&!a.gear.chest,bare=player&&!a.gear.hands,simple=player&&(!a.gear.feet||a.gear.feet==='shoes')
 if(!slot||slot==='chest'){
  m.part(0,()=>m.at(S(a.width,1,1),()=>(plain?sash:waist)(m,a)))
  m.part(1,()=>m.at(S(a.width,1,1),()=>torso(m,a)))
  if(!plain)m.part(15,()=>{
   // Pin the fabric beneath the shoulder straps. Joined vertices on the
   // same cross-section share a bone, including the braid and gold trim.
   const start=m.v.length
   cloak(m,a)
   for(let j=start;j<m.v.length;j+=stride)if(m.v[j+1]>-.399)m.v[j+12]=23
  })
  if(!plain)m.part(16,()=>skirt(m,a))
 }
 if(a.job==='courier'){
  m.part(1,()=>mailbag(m,a))
  m.part(2,()=>cap(m,a))
 }
 if(!slot||slot==='head')m.part(2,()=>a.foe?mask(m,a):head(m,a))
 for(let i=0;i<2;i++){
  const side=i*2-1,upper=3+i*3,leg=9+i*3
  if(!slot||slot==='shirt')m.part(upper,()=>(player?sleeve:arm)(m,a,side))
  if(!plain&&(!slot||slot==='chest'))m.part(upper,()=>mantle(m,a,side))
  if(!slot||slot==='hands'){
   m.part(upper+1,()=>(bare?forearm:bracer)(m,a,side))
   m.part(upper+2,()=>hand(m,bare?{...a,civil:true}:a,side))
  }
  if(!slot||slot==='weapon')m.part(20+i,()=>arms(m,a,side))
  if(!slot||slot==='pants')m.part(leg,()=>(player&&(!a.gear.pants||a.gear.pants==='trousers')?trousers:thigh)(m,a,side))
  if(!slot||slot==='feet'){
   m.part(leg+1,()=>(simple?gaiter:greave)(m,a,side))
   m.part(leg+2,()=>(simple?slippers:shoe)(m,a,side))
  }
 }
 return m
}
