import {waterfowl} from './waterfowl.mjs'
import {silkmoth} from './silkmoth.mjs'
import {crustacean} from './crustacean.mjs'
import {beast} from './beast.mjs'
import {peafowl} from './peafowl.mjs'
import {scarab} from './scarab.mjs'
import {cobra} from './cobra.mjs'
import {pack} from './pack.mjs'

// These family numbers are shared with the native foot and wing solvers.
// Humanoid enemies (14 and 15) are dressed by people/orders.mjs.
const builders={
 12:pack,13:pack,16:waterfowl,17:crustacean,18:pack,19:silkmoth,
 20:beast,21:beast,22:peafowl,23:scarab,24:cobra,25:beast
}
export function wildlife(id,family,young=false){
 const make=builders[family]
 if(!make)throw Error('Missing wildlife rig for '+id+' in family '+family)
 return make(id,young)
}
