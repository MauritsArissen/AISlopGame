// Across each nine-piece class line, choose an extra effect to complement
// the class. The same key selects the art, equipped mesh and combat bonus.
const line=[
 [
  ['rookpike','Rookery Pike',{iron:2,board:1}],
  ['barbhook','Whaler’s Friend',{wire:2,board:2,ingot:1}],
  ['tidefork','The Three Currents',{ingot:2,stave:1,pearl:1}],
  ['watchaxe','Last Watch',{steel:2,stave:1,horseshoe:1}],
  ['rosepoint','A Point of Honour',{steel:2,roseoil:1,ribbon:2}],
  ['hornspike','Rack and Ruin',{antler:3,blank:1,wire:2}],
  ['jadeguard','Wing of the Wold',{cabochon:2,steel:3,twist:1}],
  ['scythe','The Thin Moon',{silver:6,seastar:1,blank:2}],
  ['lionsun','Daybreak, Lance of the Ninth Noon',{steel:5,sunstamp:3,twist:2,core:1}]
 ],
 [
  ['tilewand','Verdigris Key',{ingot:1,quartz:1}],
  ['timewand','Late for Tomorrow',{cog:1,vessel:2,paper:1}],
  ['spiralrod','The Corkscrew',{silver:3,amethyst:1,wire:2}],
  ['rimespire','Winter Chimes',{silver:3,shard:3,steel:1}],
  ['heartwand','Ravenglass Heart',{drop:3,goldleaf:2,paper:2}],
  ['handwand','Palm Reader',{ink:3,steel:1,cabochon:1}],
  ['thunderrod','Cloudsplitter',{silver:4,shard:4,lens:1}],
  ['planetwand','A Small Blue World',{sapphire:5,goldleaf:5,steel:2}],
  ['polarwand','True North, the Fixed Star',{sunstamp:2,steel:4,seastar:3,core:1}]
 ],
 [
  ['sprigstaff','Green Apprentice',{oaklog:2,curlfern:2}],
  ['beestaff','Queen’s Landing',{cedar:2,caravan:2,wax:1}],
  ['crookstaff','Lamb’s Lullaby',{birch:4,ingot:2,shard:1}],
  ['frogstaff','Duke of the Pond',{oaklog:3,cabochon:1,polish:1}],
  ['capstaff','Mycelial Crown',{glowcap:5,blank:1,ink:1}],
  ['rackstaff','The Twin Hills',{antler:2,stave:2,polish:2}],
  ['petalstaff','Forever Spring',{twist:1,roseoil:3,dew:2}],
  ['teardropstaff','Last Rain of Summer',{blank:2,lens:1,pearl:3}],
  ['eggstaff','Nest of the First Dawn',{twist:3,plume:4,sunstamp:2,core:1}]
 ],
 [
  ['ashbow','Ashfield Longbow',{board:3,thread:2}],
  ['leafbow','Hidden Clearing',{oaklog:3,polish:1,shafts:1}],
  ['curlbow','Ram’s Reach',{stave:1,horn:3,shafts:1}],
  ['skullbow','Cairnkeeper’s Bow',{stave:2,needle:4,fletch:1}],
  ['gearbend','Clockwork Limb',{stave:2,cog:3,wire:2}],
  ['finbow','Twin Tides',{blank:1,scale:3,cabochon:2}],
  ['prismbow','Riftcatcher',{blank:1,amethyst:4,ink:2,shafts:3}],
  ['brushbow','The Chase',{brush:6,twist:2,fletch:3}],
  ['royalbow','Royal Audience',{twist:3,fletch:4,sunstamp:2,core:1}]
 ]
]
const levels=[2,4,6,8,10,12,14,16,18]
const grades=[2,2,3,3,3,4,4,4,5]
const powers=[9,16,22,28,34,39,47,54,61]
const perks=[
 ['Guarding hits grant 2 extra mana.','Receive 12% less damage while shielded.','Guarding hits restore 2% health and grant 4 mana.'],
 ['Critical hits restore 4 mana.','Deal 12% more damage while above 80% mana.','Critical hits restore 7 mana. Hits against stunned foes deal 15% more damage.'],
 ['Cast 7% stronger heals.','Heal allies below half health for 20% more.','Cast 15% stronger heals. Killing blows recover 5% health.'],
 ['Deal 8% more damage to full-health prey.','Gain 5 percentage points of critical chance.','Deal 18% more damage to fresh prey. Critical hits restore 5 mana.']
]
export const armory=Object.fromEntries(line.flatMap((rows,c)=>rows.map(([id,name,cost],tier)=>[id,{name,c,tier,cost}])))
export function weapons(item,recipes){
 for(const [id,{name,c,tier,cost}] of Object.entries(armory)){
  const q=grades[tier]
  const note=tier>=6?perks[c][tier-6]:''
  item(id,name,c*9+tier,q,32+(tier+1)**3*2,{
   sheet:'armory',slot:'weapon',power:powers[tier],hp:(c===0?8:4)*(tier+1),armor:c===0?tier+1:0,c,level:levels[tier],note
  })
  recipes[id]=[c<2?'Smithing':'Woodworking',[1,2,3,4,5,6,8,10,13][tier],cost,1]
 }
}
// A regional hunt may also supply a weapon for the looter's own class.
export const alternates={0:'star6',2:'star5'}
export function fieldArm(c,level,boss,roll=1){
 const tier=Math.min(boss?7:5,Math.max(0,Math.floor(level/2)-1))
 // Mauls and tideforks turn up among the lances and staves.
 if(tier>1&&roll<.28&&alternates[c])return alternates[c]
 if(c===4)return tier<2?'knives':tier<3?'star4':'relic4'+Math.min(3,Math.floor((tier-3)*.74))
 return line[c][tier][0]
}
