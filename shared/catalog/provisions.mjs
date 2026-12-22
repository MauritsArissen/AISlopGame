// A meal, an elixir and a treatment for the tools can coexist. Each new
// preparation replaces the previous one in its group, even after a relog.
// Numeric modifiers are shared by the authoritative stats and the recipes.
const meals=[
 ['anglerplate','Orchard Bank Trout',2,{trout:1,bud:1},'Gain 7 armor and 20 maximum health.',{armor:7,hp:20}],
 ['floaters','Puffer Dumplings',3,{puffer:2,fish:1},'A perfect catch adds two extra fish.'],
 ['whiskercut','Peppered Whiskerfin',2,{catfish:1,thistle:1},'Gain 5 Strength and Intellect and 5 armor.',{power:5,armor:5}],
 ['smokeeel','Reedwake Smoked Eel',4,{eel:1,oaklog:1},'Killing blows restore 12 mana.'],
 ['jellymold','Midsummer Tremble',4,{jelly:1,lily:1},'Gathering restores 10% of your maximum health.'],
 ['hotclaw','Butter-Poached Claw',5,{craw:2,sunpetal:1},'Gain 10 Strength and Intellect.',{power:10}],
 ['haunch','Rosemary Haunch',4,{venison:1,bud:1},'Gain 90 maximum health.',{hp:90}],
 ['packet','Miller’s Walking Lunch',1,{fish:1,curlfern:1},'Gain 4 Strength and Intellect. Perfect gathering earns 12 more experience.',{power:4}],
 ['rubytart','Thornberry Tart',3,{rose:1,caravan:1},'Spells you cast heal 12% more.'],
 ['icehorn','Frosting Horn',5,{dew:1,lily:1,caravan:1},'Reduce the duration of new silences by half.'],
 ['toffee','Honeycomb Toffee',2,{caravan:1},'Restore 1 more mana each second.'],
 ['hotpie','Travelling Pie',5,{venison:2,curlfern:1,thistle:1},'Gain 11 armor and 55 maximum health.',{armor:11,hp:55}],
 ['solcake','Sunsilk Sunbread',6,{sunpetal:2,caravan:1,roseoil:1},'Gain 10% more experience from enemies.'],
 ['candy','Roseglass Sweet',7,{rose:1,roseoil:1,caravan:1},'Gain 5 Strength and Intellect. Critical chance rises by 3 points.',{power:5}],
 ['shorebite','Shorewalker’s Parcel',2,{trout:1,lily:1},'Gain 6 armor. Complete all gathering 10% faster.',{armor:6}],
 ['links','Two Inns Sausages',6,{venison:2,thistle:2,cedar:1},'Gain 7 Strength and Intellect. Killing blows recover 3% health.',{power:7}],
 ['gourd','Gourd of Plenty',8,{sunpetal:2,venison:1,glowcap:2},'Gain 15 armor and 95 maximum health.',{hp:95,armor:15}],
 ['boil','Kipper’s Grand Boil',9,{craw:1,puffer:1,eel:1,catfish:1},'Gain 12 Strength and Intellect, 7 armor and 60 maximum health.',{power:12,armor:7,hp:60}]
]
const elixirs=[
 ['firecord','Firecord Draught',4,{roseoil:1,venom:1,vessel:1},'Deal 8% more damage to enemies above 75% health.'],
 ['petalmist','Petalmist',2,{lily:2,vessel:1},'Gain 52 maximum health. Receive 8% more healing.',{hp:52}],
 ['biteproof','Adder’s Answer',4,{venom:1,curlfern:1,vessel:1},'Immune to new bleeding wounds.'],
 ['coldiron','Cold-Iron Tincture',6,{iron:2,ink:1,vessel:1},'Gain 18 armor.',{armor:18}],
 ['quicksilver','Quicksilver',4,{silver:1,dew:1,vessel:1},'Gather and craft 16% faster.'],
 ['nectar','Noon Nectar',2,{sunpetal:2,vessel:1},'Each herb patch yields an extra plant.'],
 ['muse','The Maker’s Muse',5,{dew:1,ink:1,vessel:1},'Successful crafts earn an extra profession rank.'],
 ['verdant','Evergreen Bitters',3,{curlfern:2,bud:2,vessel:1},'Recover 1% health each second in combat.'],
 ['paleoil','Friendly Ghost',7,{jelly:1,dew:2,vessel:1},'Generate 25% less threat when attacking enemies.'],
 ['undertow','Bottled Tide',5,{eel:2,shell:1,vessel:1},'Regain 4 mana each time an enemy lands a hit.'],
 ['umbral','Night Watch',6,{thistle:1,ink:1,venom:1,vessel:1},'Deal 12% more damage to stunned or rooted enemies.'],
 ['lionheart','Lionheart Cordial',9,{roseoil:2,heartwood:1,amber:2,vessel:1},'Gain 105 maximum health. Gain 7 Strength and Intellect.',{hp:105,power:7}]
]
const treatments=[
 ['oilstone','Quarry Stone','Smithing',3,{iron:2,quartz:1},'One more ore per vein. Cut timber 15% faster.'],
 ['silkcloth','Lapidary’s Cloth','Tailoring',4,{feltroll:1,ink:1},'A perfect multi-item craft yields another extra item.'],
 ['redfloats','Flotilla of Corks','Woodworking',3,{birch:1,thread:1,roseoil:1},'Reel in 20% faster and find more fish on every other cast.'],
 ['traces','Traces of Indigo','Alchemy',5,{ink:1,bristle:1,fossil:1},'Each excavation yields one more relic.'],
 ['seedbag','Herbarium Sachet','Leatherworking',3,{leather:1,thistle:2,boll:1},'Perfect harvests give one extra rank and reveal nearby resources.'],
 ['gildedwax','Gilder’s Wax','Jewelcrafting',4,{wax:2,goldleaf:1},'The timing window for all trades is wider.']
]
export const sustenance={}
const list=[]
function record(id,name,trade,rank,cost,note,stats,group){
 const icon=list.length
 const seconds=rank>=7?720:rank>=4?480:300
 const q=rank>=8?4:rank>=4?3:2
 const output=group==='Meal'?2:1,price=(group==='Meal'?6:12)+rank*(group==='Tool care'?6:4)
 const description=group+' • '+seconds/60+' min. '+note
 sustenance[id]={name,icon,sheet:'provisions',note:description,group,seconds,...stats}
 list.push([id,name,icon,q,price,trade,rank,cost,output,description])
}
for(const [id,n,r,c,t,s] of meals)record(id,n,'Cooking',r,c,t,s,'Meal')
for(const [id,n,r,c,t,s] of elixirs)record(id,n,'Alchemy',r,c,t,s,'Elixir')
for(const [id,n,g,r,c,t] of treatments)record(id,n,g,r,c,t,{},'Tool care')
export function provisions(item,recipes){
 for(const [id,name,icon,q,price,trade,rank,cost,output,note] of list){
  const food=trade==='Cooking'
  item(id,name,icon,q,price,{sheet:'provisions',buff:id,food,note:note+(food?' Restores 35% health.':'')})
  recipes[id]=[trade,rank,cost,output]
 }
}
