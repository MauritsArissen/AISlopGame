// The art compiler and native client read the same grid definitions.
// A sheet index is never silently interpreted as a tile on another page.
import {readFileSync} from 'node:fs'

export const grids={items:6,outfit:4,supplies:4,passes:4,harvest:6,heirlooms:6,workbench:6,castoffs:6,provisions:6,armory:6,vestments:6,stories:6,guilds:6,company:4,callings:6,implements:4,relics:4}
export const effectGrids={...grids,arts:4,heroics:4,spells:5}
// The first spell sheet has four rows of five. Every other sheet is square.
export const cells=sheet=>sheet==='spells'?20:effectGrids[sheet]**2

export function iconIndex(items){
 const taken=new Map([3,7,11].map(i=>['implements/'+i,'homespun']))
 for(const [id,{icon,sheet='items'}] of Object.entries(items)){
  if(!Object.hasOwn(grids,sheet))throw Error(id+' has unknown sheet '+sheet)
  if(!Number.isInteger(icon)||icon<0||icon>=grids[sheet]**2)throw Error(id+' has invalid icon '+icon)
  const variants=id==='homespun'?4:1
  for(let i=0;i<variants;i++){
   const key=sheet+'/'+(icon+i)
   if(taken.has(key))throw Error('Shared icon '+key+' for '+taken.get(key)+' and '+id)
   if(icon+i>=grids[sheet]**2)throw Error(id+' has missing variant '+i)
   taken.set(key,id)
  }
 }
 return taken
}

export function checkArtwork(items,buffs,abilities=[]){
 iconIndex(items)
 for(const {name,sheet,icon} of abilities){
  if(!Number.isInteger(icon)||icon<0||!(icon<cells(sheet)))throw Error('Invalid ability icon '+name)
 }
 for(const [id,{sheet='heroics',icon}] of Object.entries(buffs)){
  if(!Number.isInteger(icon)||icon<0||!(icon<cells(sheet)))throw Error('Invalid effect icon '+id)
 }
 for(const [name,n] of Object.entries(effectGrids)){
  if(name==='spells')continue
  const png=readFileSync(new URL('../../client/assets/icons/'+name+'.png',import.meta.url))
  const width=png.readUInt32BE(16),height=png.readUInt32BE(20)
  if(width!==height||width/n<64)throw Error('Expected square icon sheet with at least 64px per tile on '+name)
 }
 return grids
}
