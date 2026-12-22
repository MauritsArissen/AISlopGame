import {items} from '../../shared/content.mjs'

// The reagent roll holds one stack per material, including processed
// components. Its set of pockets is bounded by the shipped item catalog.
// A material never displaces quest rewards or equipment from the main bag.
export const slotsUsed=bag=>Object.keys(bag).reduce((n,id)=>n+(!items[id]?.material?1:0),0)
export const canAdd=(p,id)=>!!p.inventory[id]||items[id]?.material||slotsUsed(p.inventory)<p.capacity
export function add(p,id,n=1,overflow=false){
 if(!canAdd(p,id)){
  if(overflow){
   p.bank[id]=(p.bank[id]||0)+n
   p.tell(items[id].name+' sent to Nesta’s vault.','loot')
  }
  return false
 }
 p.inventory[id]=(p.inventory[id]||0)+n
 return true
}
export function take(p,id,n=1){
 if(!(p.inventory[id]>=n))return false
 if(!(p.inventory[id]-=n))delete p.inventory[id]
 return true
}

// Evaluate the final stacks before mutating anything. A full bag can accept a
// replacement if consuming the old stack creates room for what comes back.
export function exchange(inventory,outgoing,incoming,capacity){
 const result={...inventory}
 for(const [id,n] of Object.entries(outgoing)){
  if(!Object.hasOwn(items,id)||!Number.isSafeInteger(n)||n<1||!(result[id]>=n))return null
  result[id]-=n
  if(result[id]===0)delete result[id]
 }
 for(const [id,n] of Object.entries(incoming)){
  if(!Object.hasOwn(items,id)||!Number.isSafeInteger(n)||n<1)return null
  result[id]=(result[id]||0)+n
  if(!Number.isSafeInteger(result[id]))return null
 }
 return slotsUsed(result)>capacity?null:result
}
