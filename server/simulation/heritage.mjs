// Bring a saved hero up to date with the present schools. This runs on the
// stored record, so the hero list and the world agree on who returns.
import {readAppearance} from '../../shared/appearance.mjs'
import {retired} from '../../shared/classes.mjs'
import {barSlots,pathsByClass} from '../../shared/spellbook.mjs'

export const school=3
// Faces of the two closed schools, for heroes older than the mirror.
const former={5:[[18,1,11,6,10,1],[22,0,11,1,8,2]],6:[[17,9,9,3,4,8],[16,0,9,5,3,8]]}
const face=({c,style})=>{
 const [cut,beard,marks,skin,hair,iris]=former[c][style===1?1:0]
 return {cut,beard,marks,skin,hair,iris,hide:false}
}
// Which path carries on for each of the two that a class used to have.
const paths=[[0,1],[0,0],[2,1],[0,0],[0,0]]
// The healer of the Weavers, the one of the archers and the tank among the
// Shadehands have no successor in their own class. They may choose another.
const orphaned=[[],[1],[],[1],[1]]
export function modernize(saved){
 const move=retired[saved.c]
 if(!move&&saved.school>=school)return saved
 const p={...saved,school},old=saved.spec===1?1:0
 if(move){
  // Keep the face they have worn all along, then change the robe.
  p.appearance=readAppearance(saved.appearance)||face(saved)
  p.c=move.c
 }
 const before=move?move.spec[old]:old
 p.spec=paths[p.c][before]
 p.crossroads=orphaned[p.c].includes(before)
 // Every book is new. Whoever comes back knows all that a hero of their age
 // can know, on each path of the class.
 const level=Number.isInteger(saved.level)?saved.level:1
 p.learned=[...new Set(pathsByClass[p.c].flatMap(path=>path.spells.filter(s=>s.talent===undefined&&s.level<=level).map(s=>s.id)))]
 // Potions and tools stay close at hand. Every other key is laid out anew.
 const bar=Array(barSlots).fill(''),items=(Array.isArray(saved.bar)?saved.bar:[]).filter(key=>typeof key==='string'&&key.startsWith('i:'))
 for(const [i,key] of pathsByClass[p.c][p.spec].bar.entries()){
  const spell=key&&pathsByClass[p.c][p.spec].spells[Number(key.slice(2))]
  if(spell&&spell.talent===undefined&&spell.level<=level)bar[i]=key
 }
 for(const key of items){
  const i=[23,35].map(end=>bar.lastIndexOf('',end)).find(i=>i>=0)
  if(i!==undefined)bar[i]=key
 }
 p.bar=bar
 p.talents=[];p.builds={}
 delete p.ranks;delete p.reserveTalents
 p.renewed=!!(move||level>1)
 return p
}
