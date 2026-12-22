// Wearable collectibles. Artwork uses tiles 12–35, following the four
// keys in the second row. Wear bonuses are computed on the realm.
const rings=[
 ['hornband','Curled Copper',2,3,78,3,14,2,2,{horn:1,wire:2}],
 ['guardband','Garrison Seal',3,6,137,6,13,9,3,{steel:1,drop:1}],
 ['sprout','Green Promise',3,7,160,6,38,2,4,{cedar:1,goldleaf:1,roseoil:1}],
 ['twins','Two Sisters',3,9,247,11,45,2,5,{pearl:2,wire:3}],
 ['seer','The Open Eye',4,13,455,19,44,4,8,{amethyst:1,goldleaf:3,lens:1}],
 ['eves','Shuttermoon',4,15,562,16,96,7,10,{seastar:1,needle:2,dew:2}],
 ['knuckle','Ivory Grin',3,10,306,14,49,4,6,{antler:2,wire:2,fossil:1}],
 ['aureole','First Flight',4,16,649,21,81,8,11,{goldleaf:4,plume:2,sunstamp:1}],
 ['ouroband','The Ninth Orbit',5,18,1760,28,105,14,14,{seastar:2,venom:6,sunstamp:2,core:1}]
]
const charms=[
 ['roseheart','Marshal’s Favour',4,13,471,17,68,6,8,{roseoil:3,lionclasp:1,chain:1}],
 ['owl','The Watchful Bough',3,9,238,11,46,3,4,{cedar:1,chain:1,dew:1}],
 ['hour','A Borrowed Minute',4,15,647,21,62,7,10,{sunstamp:1,vessel:2,lens:1}],
 ['seafoam','Tide’s Companion',3,8,211,8,47,5,4,{shell:3,cabochon:1,wire:2}],
 ['moontear','Moon and Her Daughter',4,16,763,19,101,12,11,{seastar:1,chain:1,pearl:2}],
 ['acorn','Spring in Waiting',2,4,96,5,29,1,2,{oaklog:1,wire:1}],
 ['compass','A Farther Shore',4,12,399,17,57,4,7,{lens:1,cog:1,wire:2}],
 ['tear','The Amber Archive',3,11,301,13,44,6,5,{amber:2,leather:1,chain:1}],
 ['shellsong','Lutra’s Lullaby',3,10,286,9,73,4,6,{shell:2,pearl:1,ribbon:1}]
]
const bags=[
 ['postbag','Overland Satchel',2,3,8,69,'Leatherworking',2,{leather:2,thread:2}],
 ['rollpack','Hillwalker’s Bedroll',2,4,11,106,'Tailoring',3,{wool:1,leather:1,thread:2}],
 ['leafbag','Raincatcher',3,8,17,168,'Leatherworking',5,{brush:2,skiver:1,thread:3}],
 ['creel','Lamplighter’s Creel',3,7,16,154,'Woodworking',5,{palm:2,hawser:2,ribbon:1}],
 ['brocade','Sunsilk Reticule',4,13,24,372,'Tailoring',8,{silk:2,ribbon:3,lionclasp:1}],
 ['vaultcase','Travelling Vault',4,16,32,589,'Leatherworking',11,{leather:6,steel:4,cog:2,lionclasp:1}]
]
const benefits={
 hornband:'Gather ore 15% faster.',
 sprout:'Picking herbs also restores 8% health.',
 twins:'Reel in one extra fish on every fourth Fishing rank.',
 seer:'Critical hits are 4 percentage points more likely.',
 eves:'Each killing blow restores 9 focus.',
 ouroband:'Deal 14% more damage to enemies below 30% health.',
 roseheart:'Healing spells cast on you restore 15% more health.',
 owl:'Excavate 25% faster.',
 hour:'Your recall is ready again in 30 seconds.',
 seafoam:'Work a school of fish 20% faster.',
 moontear:'While below half health, take 12% less damage.',
 acorn:'Cut timber 20% faster.',
 compass:'Gain 10% more experience from defeated enemies.',
 tear:'Mining also grants an amber on even ranks.',
 shellsong:'On a personal killing blow, heal 3% of your maximum health.'
}
export function heirlooms(item,recipes){
 for(const [slot,list] of [['ring',rings],['charm',charms]])list.forEach(([id,name,q,level,price,power,hp,armor,rank,cost],i)=>{
  const icon=i<6?(slot==='ring'?12:18)+i:(slot==='ring'?30:33)+i-6
  item(id,name,icon,q,price,{sheet:'heirlooms',slot,level,power,hp,armor,note:benefits[id]||''})
  recipes[id]=['Jewelcrafting',rank,cost,1]
 })
 bags.forEach(([id,name,q,level,slots,price,trade,rank,cost],i)=>{
  item(id,name,24+i,q,price,{sheet:'heirlooms',slot:'bag',level,slots,note:'Adds '+slots+' bag slots. Materials have their own storage.'})
  recipes[id]=[trade,rank,cost,1]
 })
}
