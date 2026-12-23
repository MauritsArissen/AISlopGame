import {Mesh} from '../../render/mesh.mjs'
import {local} from './kit.mjs'
import {farm} from './farm.mjs'
import {harbour,fan} from './harbour.mjs'
import {craft,flywheel} from './craft.mjs'
import {faith} from './faith.mjs'
import {folk} from './folk.mjs'
import {ruins} from './ruins.mjs'
import {lairs} from './lairs.mjs'
import {tolling} from './tolling.mjs'

const shapes={...farm,...harbour,...craft,...faith,...folk,...ruins,...lairs,...tolling}
export function outbuilding({kind,town,w,d}){
 const m=new Mesh()
 shapes[kind](m,local(town),{w,d})
 return m
}
// Wheels that the client keeps turning about their own axle. The hub is
// measured from the building: right, up and towards the front.
const wheels={
 windpump:{hub:[0,8.52,1.34],turn:0,spin:.52,shape:town=>fan(local(town))},
 pumphouse:{hub:[-2.97,1.47,1.2],turn:-Math.PI/2,spin:1.15,shape:()=>flywheel}
}
export function rotor({kind,town}){
 const a=wheels[kind]
 return a&&{...a,build(){const m=new Mesh();a.shape(town)(m);return m}}
}
