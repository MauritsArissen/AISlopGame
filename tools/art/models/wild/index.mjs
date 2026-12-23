import {vaultfolk,vaultKinds} from './vaultfolk.mjs'
import {waterfowl} from './waterfowl.mjs'
import {silkmoth} from './silkmoth.mjs'
import {crustacean} from './crustacean.mjs'
import {beast} from './beast.mjs'
import {peafowl} from './peafowl.mjs'
import {scarab} from './scarab.mjs'
import {cobra} from './cobra.mjs'
import {pack} from './pack.mjs'
import {bear} from './bear.mjs'
import {lynx} from './lynx.mjs'
import {cattle} from './cattle.mjs'
import {snapper} from './snapper.mjs'
import {drake} from './drake.mjs'
import {spinner} from './spinner.mjs'
import {ogre} from './ogre.mjs'
import {packfolk} from './packfolk.mjs'
import {gillfolk} from './gillfolk.mjs'
import {stoneborn} from './stoneborn.mjs'
import {rootkin} from './rootkin.mjs'
import {restless} from './restless.mjs'
import {farmyard} from './farmyard.mjs'
import {poultry} from './poultry.mjs'

// Brutes share a skeleton but not a body. Each people has its own sculptor.
const peoples={
 tunnelrat:packfolk,foreman:packfolk,cutpurse:packfolk,howler:packfolk,tatterqueen:packfolk,
 gill:gillfolk,deepgill:gillfolk,brinejaw:gillfolk,
 ogre,mireogre:ogre,frostogre:ogre,ogrelord:ogre,
 cairn:stoneborn,clinker:stoneborn,colossus:stoneborn,
 rootkin,frostbark:rootkin,grandfather:rootkin,wokenoak:rootkin,oldman:rootkin,sprig:rootkin,
 squire:restless,oarsman:restless,halfgone:restless,
 ...Object.fromEntries(vaultKinds.map(id=>[id,vaultfolk]))
}
const brute=(id,...rest)=>{
 if(!peoples[id])throw Error('No sculptor for '+id)
 return peoples[id](id,...rest)
}
// These family numbers are shared with the native foot and wing solvers.
// Humanoid enemies (14 and 15) are dressed by people/orders.mjs.
const builders={
 12:pack,13:pack,16:waterfowl,17:crustacean,18:pack,19:silkmoth,
 20:beast,21:beast,22:peafowl,23:scarab,24:cobra,25:beast,
 26:brute,27:spinner,28:bear,29:lynx,30:cattle,31:snapper,32:drake,
 // Nobody fights these: livestock, pets, deer and yard birds.
 33:farmyard,34:poultry
}
export function wildlife(id,family,young=false){
 const make=builders[family]
 if(!make)throw Error('Missing wildlife rig for '+id+' in family '+family)
 return make(id,young)
}
