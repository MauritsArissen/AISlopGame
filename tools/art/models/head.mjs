import {visage} from './people/face.mjs'
import {haircut,beard} from './people/hair.mjs'
import {headwear} from './people/headwear.mjs'

export function head(m,a){
 visage(m,a)
 const start=m.v.length
 haircut(m,a)
 // Tuck the crown and swept locks into the helmet. Preserve sideburns,
 // the nape and long hair below the lower rim.
 if(a.gear.head==='visor'||a.hood||a.turban||a.set)for(let k=start;k<m.v.length;k+=14){
  const u=Math.max(0,Math.min(1,(m.v[k+1]-.254)/.105))
  m.v[k]*=1-.19*u;m.v[k+2]*=1-.2*u
  m.v[k+1]=.274+(m.v[k+1]-.274)*(1-.43*u)
 }
 beard(m,a)
 if(a.civil||a.gear.head)headwear(m,a)
}
