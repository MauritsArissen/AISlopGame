import {visage} from './people/face.mjs'
import {haircut,beard} from './people/hair.mjs'
import {headwear} from './people/headwear.mjs'

export function head(m,a){
 visage(m,a)
 haircut(m,a)
 beard(m,a)
 if(a.civil||a.gear.head)headwear(m,a)
}

