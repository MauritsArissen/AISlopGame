// Each outfit can be mixed. Set bonuses depend on equipped slots alone,
// including a shirt hidden under armor. The server never trusts a preview.
const slots=['head','shirt','chest','pants','hands','feet']
const tailoring='Tailoring',smith='Smithing',tanner='Leatherworking'
const collections=[
 ['vale','Vale Rambler',3,2,2,[20,3,6],[
  ['Feathered Flatcap',tailoring,{thread:2,boll:1}],
  ['Scarf of the Road',tailoring,{thread:3,lily:1}],
  ['Crossbody Jerkin',tanner,{leather:2,ingot:1}],
  ['Reedcutters',tailoring,{thread:2,bud:1}],
  ['Buckle Mitts',tanner,{leather:1,thread:1}],
  ['Halfmoon Boots',tanner,{leather:2,board:1}]
 ]],
 ['briar','Briar Scout',6,3,3,[41,6,9],[
  ['Longleaf Hood',tailoring,{wool:1,curlfern:2}],
  ['Spring Blouse',tailoring,{thread:4,bud:3,polish:1}],
  ['Canopy Scales',tanner,{leather:2,curlfern:5,polish:1}],
  ['Padded Stalkers',tailoring,{wool:1,leather:1}],
  ['Thistle Guards',tanner,{leather:1,needle:2,curlfern:1}],
  ['Rootstep Wraps',tanner,{leather:2,thread:2,lily:3}]
 ]],
 ['rosen','Rose Guard',9,3,5,[65,9,16],[
  ['Ceremonial Sallet',smith,{steel:2,ribbon:2}],
  ['White Stripe',tailoring,{thread:6,rose:3,wire:2}],
  ['Order of the Rose',smith,{steel:4,roseoil:1,goldleaf:1}],
  ['Steel Petals',smith,{steel:2,ribbon:1,leather:1}],
  ['Vowkeeper’s Hands',smith,{ingot:3,wool:1,rose:2}],
  ['Long March',smith,{steel:1,horseshoe:2,goldleaf:1}]
 ]],
 ['silken','Sun Court',12,4,7,[82,12,17],[
  ['Cloud Turban',tailoring,{silk:1,cabochon:1}],
  ['Honey Wrap',tailoring,{silk:1,wax:3,goldleaf:2}],
  ['Sunsilk Regalia',tailoring,{silk:3,cabochon:1,goldleaf:2}],
  ['Oasis Silks',tailoring,{silk:2,ribbon:1,polish:1}],
  ['River Cuffs','Jewelcrafting',{cabochon:2,chain:1,goldleaf:2}],
  ['Sandstriders',tanner,{leather:2,hawser:3,skiver:1}]
 ]],
 ['night','Thirteenth Hour',15,4,9,[99,15,20],[
  ['Hat of Lost Hours',tailoring,{feltroll:2,wire:2,seastar:1}],
  ['Iris Cravat',tailoring,{silk:3,ribbon:2,ink:1}],
  ['Astronomer’s Coat',tailoring,{silk:3,ink:2,amethyst:3,sunstamp:1}],
  ['Midnight Waltz',tailoring,{feltroll:1,ink:2,thread:4,ribbon:3}],
  ['Rune Fingers',tanner,{leather:3,ink:2,tablet:3}],
  ['Crescent Heels',tanner,{skiver:3,ink:2,wire:3}]
 ]],
 ['cinder','Cinder Hart',18,5,12,[125,20,24],[
  ['The Furnace Crown',smith,{steel:3,antler:4,amber:3,core:1}],
  ['Ember Quilt',tailoring,{silk:4,steel:1,venom:3,feltroll:3}],
  ['Wings of the Forge',smith,{steel:6,goldleaf:5,carapace:4,core:1}],
  ['Cinder Plates',smith,{steel:4,ink:2,skiver:2,sunstamp:1}],
  ['Blackclaw Gauntlets',tanner,{skiver:4,antler:4,steel:3,amber:2}],
  ['Firewalkers',smith,{steel:4,horseshoe:3,goldleaf:5,plume:3}]
 ]]
]
export const bonuses={}
export const wear={}
const names=[]
for(const [i,[set,label,level,q,rank,values,parts]] of collections.entries()){
 const [life,force,guard]=values
 bonuses[set]=values
 names.push([])
 const note=label+'  •  2 pieces +'+life+' health, 4 +'+force+' Str and Int, 6 +'+guard+' armor.'
 for(const [j,[name,trade,cost]] of parts.entries()){
  const id=set+slots[j],slot=slots[j]
  names[i].push(id)
  const price=14+(i+1)**2*(j===2?23:12)
  const power=[2,1,3,1,3,2][j]+Math.round(i*[2.1,1.1,2.1,1.4,2.4,1.7][j])
  const armor=[3,1,6,3,2,3][j]+Math.round(i*[1.8,.4,3.8,2.3,1.2,1.1][j])
  const hp=[7,5,18,9,4,7][j]*(i+1)
  wear[id]={set,i,name,q,level,id,slot,price,trade,cost,rank,power,armor,hp,icon:i*6+j,note}
 }
}
export function vestments(item,recipes){
 for(const {id,name,icon,q,price,slot,set,level,power,armor,hp,note,trade,rank,cost} of Object.values(wear)){
  item(id,name,icon,q,price,{sheet:'vestments',slot,set,level,power,armor,hp,note})
  recipes[id]=[trade,rank,cost,1]
 }
}
export function setBonus(gear){
 const counts={},result={hp:0,power:0,armor:0}
 for(const slot of slots){
  const piece=wear[gear[slot]]
  if(!piece||piece.slot!==slot)continue
  const key=piece.set
  counts[key]=(counts[key]||0)+1
 }
 for(const [key,n] of Object.entries(counts)){
  const [hp,power,armor]=bonuses[key]
  if(n>=2)result.hp+=hp
  if(n>=4)result.power+=power
  if(n>=6)result.armor+=armor
 }
 return result
}
export function fieldOutfits(level,boss){
 const tier=Math.min(boss?4:3,Math.max(0,Math.floor(level/3)-1))
 return names[tier]
}
export function fieldWardrobe(level,boss){
 const pool=fieldOutfits(level,boss)
 return pool[Math.floor(Math.random()*pool.length)]
}
