import {Mesh,stride} from '../render/mesh.mjs'
import {S} from '../render/math.mjs'
import {localSleeve} from './people/finery.mjs'
import {wear} from '../../../shared/catalog/vestments.mjs'
import {outfit} from './people/identity.mjs'
import {head,pigment} from './head.mjs'
import {torso,waist,skirt} from './people/tailoring.mjs'
import {bracer,hand,thigh,greave,shoe,mantle} from './people/limbs.mjs'
import {cloak} from './people/cloak.mjs'
import {fit} from './people/fitting.mjs'
import {body} from './people/body.mjs'
import {sash,trousers,slippers,foldedCuff} from './people/travel.mjs'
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

for(const {slot,id} of Object.values(wear))equipment[slot].push(id)
export function costume(actor,slot){
 const m=new Mesh(),a=outfit(actor),player=!a.civil&&!a.foe
 const plain=player&&!a.gear.chest,bare=player&&!a.gear.hands,simple=player&&(!a.gear.feet||a.gear.feet==='shoes')
 if(slot!=='weapon')body(m,a,slot)
 if(!slot||slot==='chest'){
  if(plain)m.part(0,()=>m.at(S(a.width,1,1),()=>sash(m,a)))
  else fit(m,a,0,()=>m.at(S(a.width,1,1),()=>waist(m,a)))
  fit(m,a,1,()=>m.at(S(a.width,1,1),()=>torso(m,a)))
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

  if(slot==='shirt'&&(a.gear.shirt==='linen'||a.gear.shirt==='homespun'&&a.c===3))fit(m,a,upper,()=>foldedCuff(m))
  if(slot==='shirt'&&a.set)fit(m,a,upper,()=>localSleeve(m,a,side))
  if(!plain&&(!slot||slot==='chest'))fit(m,a,upper,()=>mantle(m,a,side))
  if(!slot||slot==='hands'){
   if(!bare)fit(m,a,upper+1,()=>bracer(m,a,side))
   m.part(upper+2,()=>hand(m,bare?{...a,civil:true}:a,side))
  }
  if(!slot||slot==='weapon')m.part(20+i,()=>arms(m,a,side))
  if(!slot||slot==='pants')fit(m,a,leg,()=>(player&&(!a.gear.pants||a.gear.pants==='trousers')?trousers:thigh)(m,a,side))
  if(!slot||slot==='feet'){
   if(!simple)fit(m,a,leg+1,()=>greave(m,a,side))
   m.part(leg+2,()=>(simple?slippers:shoe)(m,a,side))
  }
 }
 return player&&slot!=='weapon'?pigment(m,a):m
}
