import {guildItems} from './catalog/guilds.mjs'
import {vestments,setBonus,fieldOutfits} from './catalog/vestments.mjs'
import {weapons,fieldArm} from './catalog/armory.mjs'
import {provisions,sustenance} from './catalog/provisions.mjs'
import {workbench} from './catalog/workbench.mjs'
import {heirlooms} from './catalog/heirlooms.mjs'
import {castoffs,junkDrops} from './catalog/castoffs.mjs'
import {materials,trades} from './catalog/harvest.mjs'
export {trades}
import {passes,questDrops as passDrops} from './passes.mjs'
import {finds,provinceDrops,searches} from './catalog/finds.mjs'
import {reachStories} from './reach-stories.mjs'
import {provinceStories} from './province-stories.mjs'
export const questDrops={...passDrops,...provinceDrops,...vaultDrops}
// Everything a hero can walk up to and read, above the ground and below it.
export const site=id=>landmarks.find(n=>n.id===id)||inscriptions.find(n=>n.id===id)
export {searches}
import {frontier} from './frontier.mjs'
import {vaultItems,vaultStories,relics,questDrops as vaultDrops} from './catalog/tollgrave.mjs'
import {inscriptions,inVault,vault,exit as wayOut} from './world/tollgrave.mjs'
import {vaultBeasts} from './world/mourners.mjs'
import {CLASSES,buffs} from './classes.mjs'
import {pathFor,muster} from './spellbook.mjs'
import {npcs,landmarks,nodes,spawns,dist,beasts,bosses} from './world.mjs'
// Camp hints and personal loot use the same guaranteed drops. Random
// extras are deliberately excluded from directions in the recipe book.
export const guaranteedPrize=type=>type==='king'?'core':type==='cantor'?'wing':type==='alpha'?'fists':
 beasts[type][2]>=7&&bosses.includes(type)?'amethyst':null
export const guaranteedDrops=Object.fromEntries(Object.entries(beasts).map(([type,stats])=>{
 const material=stats[6],bonus=guaranteedPrize(type)
 const byproducts=stats[1]===18?['fleece']:relics[type]?['gravemoney']:[]
 return [type,[...new Set([material,...byproducts,...(bonus?[bonus]:[])])]]
}))
// Use the very same reward pools for the guide and the actual loot roll.
// A fixed boss prize replaces the extra random prize, never the salvage.
function prizes(type){
 const fixed=guaranteedPrize(type)
 if(fixed)return [[1,fixed]]
 return [...(beasts[type][2]>=7?[[.12,'amethyst']]:[[.025,'signet'],[.075,'jade']]),[.135,'potion'],[1,beasts[type][6]]]
}
const pools=Object.fromEntries(Object.keys(beasts).map(type=>[type,prizes(type)]))
export const bonusPrize=(type,roll)=>pools[type].find(([end])=>roll<end)[1]
export const chanceDrops=Object.fromEntries(Object.keys(beasts).map(type=>{
 const level=beasts[type][2],boss=bosses.includes(type)
 const extras=[...pools[type].map(r=>r[1]),...(junkDrops[type]||[])]
 if(level>=3)extras.push(...fieldOutfits(level,boss),...CLASSES.map((_,c)=>fieldArm(c,level,boss)),...CLASSES.map((_,c)=>fieldArm(c,level,boss,0)))
 extras.push(...relics[type]||[])
 return [type,[...new Set(extras.filter(id=>!guaranteedDrops[type].includes(id)))]]
}))
import {attributes,derived} from './attributes.mjs'
export const items={}
function item(id,name,icon,q,price,details={}){
 if(Object.hasOwn(items,id))throw Error('Duplicate item '+id)
 const {power,...entry}=details
 items[id]={name,icon,q,price,...entry,...attributes(id,details)}
}
for(const [i,key] of ['lance','wand','bough','bow'].entries()){
 item('starter'+i,'Initiate’s '+CLASSES[i].weapon,i+8,1,1,{sheet:'supplies',slot:'weapon',power:2,c:i})
 item(key,'Dawnsteel '+CLASSES[i].weapon,i+4,2,65,{slot:'weapon',sheet:'outfit',power:9,c:i,level:2})
 item('star'+i,'Eclipsed '+CLASSES[i].weapon,i+8,4,270,{slot:'weapon',sheet:'outfit',power:21,c:i,level:5})
}
// Tideforks and kiln mauls outlived their schools. Thornkeepers and
// Sunwardens carry them now. Their item IDs still count from the old rooms.
const implements_=[['knives',4,'Hooked Knives'],['trident',2,'Tidefork'],['maul',0,'Kiln Maul']]
for(const [i,[key,c,kind]] of implements_.entries()){
 for(const [tier,id] of ['starter'+(4+i),key,'star'+(4+i)].entries()){
  item(id,['Apprentice','Dawnsteel','Eclipsed'][tier]+' '+kind,4*i+tier,[1,2,4][tier],[1,65,270][tier],
    {slot:'weapon',sheet:'implements',power:[2,9,21][tier],c,level:[1,2,5][tier]})
 }
}
const everyday={sheet:'supplies',note:'Everyday clothing. No stat bonuses.'}
item('homespun','Homespun Tunic',12,1,1,{...everyday,slot:'shirt'})
item('trousers','Cotton Trousers',6,1,1,{...everyday,slot:'pants'})
item('shoes','Soft Shoes',7,1,1,{...everyday,slot:'feet'})
item('linen','Millhand Linen Shirt',0,1,6,{sheet:'outfit',slot:'shirt',hp:4})
item('tide','Tidewatch Sailcloth',1,2,39,{sheet:'outfit',slot:'shirt',level:4,armor:1,power:2,hp:8})
item('breeches','Wayfarer Breeches',2,1,9,{sheet:'outfit',slot:'pants',armor:2})
item('chausses','Chain Chausses',3,2,56,{sheet:'outfit',slot:'pants',level:3,armor:6,hp:12})
item('grips','Falconer’s Gloves',6,1,16,{slot:'hands',armor:2,power:1})
item('boots','Trail Boots',7,1,20,{slot:'feet',armor:3,hp:8})
item('hood','Huntsman’s Hood',24,2,36,{slot:'head',armor:4,hp:12})
item('mail','Riveted Mail',5,2,52,{slot:'chest',armor:9,hp:19})
item('visor','Vigil Helm',4,3,118,{slot:'head',armor:9,power:4,level:2})
item('jade','Jade Seal',28,2,55,{slot:'ring',hp:15,power:3})
item('signet','Ferryman’s Toll',8,3,112,{slot:'ring',level:3,hp:22,power:6})
item('robe','Vestments of Dusk',25,3,144,{slot:'chest',level:4,armor:12,hp:30,power:5})
item('fists','Furnace Gauntlets',26,3,98,{slot:'hands',level:3,armor:6,power:7})
item('wing','Striders of the West',27,4,220,{slot:'feet',level:7,armor:8,hp:26,power:8})
item('sun','First Light',9,4,250,{slot:'charm',level:8,power:11,hp:32})
item('voice','The Thirteenth Voice',22,5,850,{slot:'charm',level:12,power:19,hp:68,armor:12,note:'Once every 45s, a killing blow restores half your health.'})
item('satchel','Canvas Satchel',10,1,35,{slot:'bag',slots:6})
item('pack','Wayfarer’s Pack',29,3,154,{slot:'bag',slots:14})
item('potion','Crimson Tonic',11,1,8,{heal:.48,note:'Restores 48% health. 14s recovery.'})
item('focus','Stormwater',12,1,9,{focus:65,note:'Restores 65 mana. Shares tonic recovery.'})
item('bread','Warm Loaf',13,1,3,{heal:.35,food:true,note:'Restores 35% health outside combat.'})
item('feast','River Supper',7,2,14,{sheet:'heirlooms',heal:1,food:true,note:'Restores all health outside combat. +6 Strength and Intellect for 5 minutes.'})
item('ore','Sun Copper',15,1,6)
item('bud','Kingsleaf',16,1,5)
item('lily','Dusk Lily',17,2,9)
item('fish','Silverfin',12,1,6,{sheet:'outfit'})
item('sap','King’s Resin',13,2,27,{sheet:'outfit',buff:'sap',note:'Receive 15% more healing from spells for 5 minutes.'})
item('hide','Thick Pelt',18,1,7)
item('fang','Chipped Fang',19,0,4)
item('ingot','Bell Bronze',20,2,21)
item('shard','Echo Crystal',21,2,17)
item('core','Bell Heart',6,4,280,{sheet:'heirlooms'})
item('saddle','Chestnut Reins',30,3,160,{mount:true,note:'Learn to ride a chestnut horse. Use R outside combat.'})
materials(item)
castoffs(item)
export const recipes={
 sap:['Alchemy',2,{lily:2,bud:1},2],
 chausses:['Smithing',2,{ingot:2,hide:1},1],
 potion:['Alchemy',1,{bud:2},3],focus:['Alchemy',1,{lily:1,bud:1},2],
 sun:['Alchemy',4,{lily:4,shard:3,ingot:1},1],
 ingot:['Smithing',1,{ore:2},1],fists:['Smithing',2,{ingot:2,hide:1},1],
 pack:['Smithing',2,{hide:3,ingot:1},1],wing:['Smithing',4,{hide:4,ingot:2,shard:2},1],
 feast:['Cooking',1,{fish:1,bud:1},2],
 voice:['Smithing',5,{ingot:3,shard:4,core:1},1]
}
workbench(item,recipes)
const relicLines=[
 ['Adder and Asp','Low Tide Cutlasses','Knives of the Crimson Briar','Pinions of the Pale Eagle'],
 ['Inkfather’s Reach','Fork of High Noon','Six Fathoms Deep','Moon Over Still Water'],
 ['Malachite Pounder','Thunder in the Geode','Vigil of the Winged Guard','Last Roar of the Pride']
]
for(const [i,row] of relicLines.entries())for(const [tier,name] of row.entries()){
 const c=implements_[i][1],id='relic'+(4+i)+tier
 item(id,name,i*4+tier,[2,3,4,5][tier],128+175*tier,{slot:'weapon',sheet:'relics',power:[26,36,47,61][tier],
   c,hp:(tier+1)*6,armor:i===2?tier+3:0,level:[7,10,14,18][tier]})
 recipes[id]=[i===1?'Woodworking':'Smithing',[4,7,10,13][tier],
  {...(i===1?{stave:tier+1}:{steel:tier+1}),...([{amber:3,wire:2},{amethyst:2,pearl:1},{antler:4,silver:4},{core:2,goldleaf:5}][tier])},1]
}
heirlooms(item,recipes)
provisions(item,recipes)
weapons(item,recipes)
vestments(item,recipes)
guildItems(item,recipes)
vaultItems(item)
export const quests={}
// A suggestion is guidance, never a lock. Let the strongest opponent set
// the floor and account separately for travel through dangerous districts.
const journey={
 toll:1,river:2,fish:2,wreck:3,bud:1,metal:1,forge:2,chart:3,trail:5,letter:4,snow:7,
 grove:7,mandate:9,vote:2,expenses:5,wrongway:5,handle:9,forecast:9,nightshirt:8,
 semaphore:6,chorus:6
}
function quest(id,title,chain,from,to,pre,story,objectives,xp,coin,gift,end,level=1){
 if(Object.hasOwn(quests,id))throw Error('Two quests are called '+id)
 const suggested=Math.max(level,journey[id]||1,...objectives.map(([action,key])=>
  action==='kill'?beasts[key][2]:action==='collect'?beasts[questDrops[key]][2]:1))
 // Whatever waits below the lych gate is better faced together.
 const below=objectives.some(([action,key])=>action==='visit'?inscriptions.some(s=>s.id===key):vaultBeasts[action==='collect'?questDrops[key]:key])
 quests[id]={id,title,chain,from,to,pre,story,objectives,suggested,...(below&&{party:vault.party}),xp,coin,gift,end}
}
const main='The Thirteenth Toll', west='A Debt of Silver', field='The Miller’s Table', craft='Bronze & Bloom'
quest('toll','The Missing Note',main,'orrin','ida',null,
 'At dawn the bell rang thirteen times. The last note had my daughter’s voice. She drowned ten winters ago. Ida heard it too. Find her at the north gate, before she takes the watch into the woods.',
 [['talk','ida',1]],65,12,'grips','I heard more than a voice. Something out there answered.')
quest('wood','A Howl in the Brass',main,'ida','ida','toll',
 'The wolves are chewing the bronze off our mile bells. Drive them off and listen at the cracked bell by the north road. If you hear your name, keep your mouth shut.',
 [['kill','wolf',3],['visit','stone',1]],120,24,'hood','Three little cuts under the rim? That is a ferryman’s mark. Go west.')
quest('river','The Empty Ferry',main,'ida','lark','wood',
 'Cross the western bridge. Lark keeps a ledger for every soul that crosses his river. Ask him when Orrin’s daughter came back.',
 [['talk','lark',1]],100,20,'satchel','She never crossed back. But something paid her fare.')
quest('names','Names in the Bark',main,'lark','fenn','river',
 'The names of the lost are carved on a marker in Briarwood. Find hers among them. Take the rubbing to Fenn at the fork near the Choir. Keep the duskfangs off the stone.',
 [['visit','grave',1],['kill','dire',3]],210,34,'signet','Someone scratched the names away. That black dust comes from the kilns in Ember Rise.')
quest('fire','The Shape of a Voice',main,'fenn','tor','names',
 'They cast the dead into new bells. Silence the choristers, then take a mould from the kiln on Ember Rise. Tor will know the smith’s hand.',
 [['kill','shade',4],['visit','ember',1]],330,50,'robe','I know that hand. It was mine. I did not know what the bells would hold.')
quest('silent','A Choir of One',main,'tor','fenn','fire',
 'The Voiceless carries my first tuning fork. He waits beside the ruined arcade high on Ember Rise. Bring his song to an end. Clear the ash sentinels first.',
 [['kill','guard',2],['kill','cantor',1]],430,85,'class','A single note can split the seal. A second will wake the Bellringer.')
quest('last','When the Bells Fall Still',main,'fenn','orrin','silent',
 'Touch the seal at the Broken Choir and defeat the Last Bellringer. Bring friends or prepare well. Step out of the red circles. Once the tower goes quiet, tell Orrin he can stop listening.',
 [['visit','seal',1],['kill','king',1]],800,165,'sun','For the first time in ten winters I can remember her laugh. Let the bell stay broken.')
quest('boars','Trotters in the Rye',field,'ness','pim',null,
 'Bristlebacks have rooted up Pim’s rye south of town. Thin the herd and check on him at the windmill. He owes me a sack of flour.',
 [['kill','boar',3]],115,18,'boots','Flour? Those tusks took the whole field. We might still manage supper.')
quest('fish','A Pinch of River Salt',field,'pim','pim','boars',
 'Follow the river west. Fish two silverfin from the ripples and pick kingsleaf on the way. We’ll cook here at the mill.',
 [['gather','fish',2],['gather','bud',1]],135,25,'potion','That smell could wake a bear. Try my recipe when you like.')
quest('wreck','The Smuggler’s Recipe',field,'pim','ness','fish',
 'My best recipe is still in a sea chest on the southern shore. Find the driftwood coffer and slip the page to Nesta. Tell her it’s worth a dozen sacks.',
 [['visit','wreck',1],['craft','feast',1]],195,38,'pack','That rascal! This is my grandmother’s handwriting. Here, take her good pack.')
quest('bud','Medicine for Miners',craft,'ama','ama',null,
 'Kingsleaf grows outside the gates. Gather two sprigs, then use my alchemy table to brew crimson tonic for the miners.',
 [['gather','bud',2],['craft','potion',1]],120,20,'jade','Keep the spare tonics. They will do you more good on the road.')
quest('metal','A Hammer for Healing',craft,'ama','tor','bud',
 'Tor needs bronze to mend the splints. Mine copper from the sparkling rocks east of Bellhaven. Smelt an ingot at his forge.',
 [['gather','ore',2],['craft','ingot',1]],170,27,'mail','Strong and light. I’ll have these splints ready before nightfall.')
quest('forge','Old Debts',craft,'tor','ama','metal',
 'Make a pair of furnace gauntlets at my forge. You’ll need bronze and a pelt. Show Ama a smith’s hands can save a life, too.',
 [['craft','fists',1]],240,45,'visor','For all his grumbling, that man has a good heart.')
quest('silver','The Last Tollkeeper',west,'lark','lark',null,
 'I dropped my silver till fleeing a pack of duskfangs. Drive them off the western path. Look for silver in their teeth.',
 [['kill','dire',4]],175,40,'focus','A tusk? That great boar stole my silver again.')
quest('jaw','A Saddle for Silver',west,'lark','lark','silver',
 'Old Copperjaw feeds beyond the bend to the southwest. Get my till back and you can have the horse. I’ll stick to boats.',
 [['kill','alpha',1]],250,54,'saddle','Take care of Chestnut. He likes apples and hates deep water.')
frontier(item,recipes,quest)
passes(item,recipes,quest)
finds(item)
provinceStories(quest)
reachStories(quest)
vaultStories(quest)
// The survey is optional. Its second stop always belongs to the player
// taking it, including when two members of a party have different classes.
const here='A Local Difficulty'
quest('here','You Are Here',here,'mira','min',null,
 'My apprentice painted a red dot on every map. Same spot. Even the ones we sold abroad. Ask Nesta at the fruit stall where she thinks she is, then step inside your class school and ask your teacher. Bring the results to Min at the Tin Cup.',
 [['talk','ness',1],['teacher','class',1]],35,8,'bread',
 'Both in Bellhaven? Wonderful. The last fellow said he was in a pickle. I drew a little jar.')
quest('address','A Moving Address',here,'min','sol','here',
 'We need a moving dot. Hester on the crescent can embroider one. Edwin beside the well can carve a little arrow to go with it. Ask them both, then see Sol at the Dappled Mare, past the mill.',
 [['talk','hester',1],['talk','edwin',1]],40,9,'thread',
 'I put the dot on my mare. Now it tells you exactly where the mare is. Was that the plan?')
quest('eaten','The Vanishing West',here,'sol','mira','address',
 'She ate another map. The whole western bank, neatly along the river. Ask Ora at the blue sail house west of the bell where the ferry used to be. Then ask Hollis uphill at the Penny Press to print a replacement. Best break the news to Mira yourself.',
 [['talk','foam',1],['talk','hollis',1]],50,12,'paper',
 'She left the desert untouched again. Too dry, I suppose. Here, have some paper. Keep it well above nose height.')
const farebook='A Question of Fares'
quest('fare','One Way Only',farebook,'mira','lark','eaten',
 'I found my red dot on a ferry ticket. I pinned it to the mast for safekeeping. Board the little boat at the landing just north of the west bridge and read the name to Lark across the river.',
 [['visit','passage',1]],45,12,'bread',
 'Thimble! Sol’s mare. Twelve trips east, and I’ve never taken her west. No hoofbeats on the bridge at night, either. How does she get back?')
quest('stowaway','A Horse of the Sea',farebook,'lark','sol','fare',
 'My lookout reports two large ears among the silverfin. Catch one of those fish for comparison. Look for its scales in Thimble’s hay rack behind the Dappled Mare, then ask Sol how his horse crosses the river.',
 [['gather','fish',1],['visit','slippers',1]],55,16,'caravan',
 'She walks back in her slippers. We had a complaint about the noise at midnight. From the bridge, mind you. The neighbours sleep like logs.')
for(const id of ['bud','lily','ore','fish','hide','ingot','shard','core','amethyst','amber','scale','claw','horn','silk','heart'])items[id].material=true
export const gift=(q,c)=>q.gift==='class'?'star'+c:q.gift
export const ready=(p,q)=>!!p.active[q.id]&&q.objectives.every((o,i)=>p.active[q.id][i]>=o[2])
export const available=(p,q)=>!p.done.includes(q.id)&&!p.active[q.id]&&(!q.pre||p.done.includes(q.pre))
export function objective([type,key]){
 switch(type){
  case 'search':return 'Find '+items[key].name+' at '+site(searches[key].site).name
  case 'collect':return 'Loot '+items[key].name+' from '+beasts[questDrops[key]][0]
  case 'kill':return 'Defeat '+beasts[key][0]
  case 'gather':return 'Gather '+items[key].name
  case 'craft':return 'Make '+items[key].name
  case 'visit':return 'Inspect '+site(key).name
  case 'teacher':return 'Visit your class trainer'
  case 'talk':return 'Speak to '+npcs.find(n=>n.id===key).name
 }
}
export function canSearch(progress,q,item){
 const key=searches[item].requires
 if(!key)return true
 const i=q.objectives.findIndex(([kind,id])=>kind==='collect'&&id===key)
 return i>=0&&progress[i]>=q.objectives[i][2]
}
export function destinations(p,q,monsters,resources){
 if(ready(p,q))return npcs.filter(n=>n.id===q.to)
 if(!p.active[q.id])return npcs.filter(n=>n.id===q.from)
 let goals=[]
 for(let [i,[t,k,n]] of q.objectives.entries()){
  if(p.active[q.id][i]>=n||t==='search'&&!canSearch(p.active[q.id],q,k))continue
  const prey=t==='collect'?questDrops[k]:k
  let choices=t==='teacher'?npcs.filter(v=>v.trainer===p.c):t==='talk'?npcs.filter(v=>v.id===k):t==='visit'?[site(k)]:
   t==='search'?landmarks.filter(v=>v.id===searches[k].site):
   t==='craft'?npcs.filter(v=>v.station===recipes[k][0]):t==='gather'?nodes.filter((v,j)=>v.kind===k&&!resources?.includes(j)):
   monsters?.filter(v=>v.type===prey&&(v.hp>0||t==='collect'&&p.loot?.[v.id]?.finds.includes(k)))||[]
  if((t==='kill'||t==='collect')&&!choices.length){
   const seen=new Set(monsters?.map(v=>v.id))
   choices=spawns.filter((v,j)=>v.type===prey&&!seen.has('e'+j))
   if(!choices.length)choices=spawns.filter(v=>v.type===prey)
   // Whoever lives in Tollgrave is found through its door.
   if(!choices.length&&vaultBeasts[prey])choices=[site('lychdoor')]
  }
  // One door leads down, and one arch leads out again.
  const deep=inVault(p.x,p.z)
  choices=choices.map(v=>inVault(v.x,v.z)===deep?v:deep?wayOut:site('lychdoor'))
  const near=choices.sort((a,b)=>dist(p,a)-dist(p,b))[0]
  if(near)goals.push(near)
 }
 return goals
}
export function stats(p){
 const cl=CLASSES[p.c],l=p.level-1,bonus=setBonus(p.gear)
 const {role,pool,resource}=pathFor(p),mods=p.mods||muster(p).mods
 let hp=cl.maxHp+l*18+bonus.hp,armor=cl.armor+l+bonus.armor,capacity=16
 if(role==='Tank'){hp+=40+3*l;armor+=9+l}
 else if(p.c===0){hp-=20;armor-=4}
 let strength=cl.strength+l,agility=cl.agility+l,intellect=cl.intellect+2*l
 let training=(p.fed>0?6:0)+bonus.power
 for(const [slot,id] of Object.entries(p.gear)){
  const item=items[id]
  if(!item||item.slot!==slot)continue
  hp+=item.hp||0;armor+=item.armor||0;capacity+=item.slots||0
  strength+=item.strength||0;agility+=item.agility||0;intellect+=item.intellect||0
 }
 for(const effect of Object.keys(p.buffs||{})){
  const buff=sustenance[effect]
  if(buff){hp+=buff.hp||0;training+=buff.power||0;armor+=buff.armor||0}
 }
 // A bear carries more than a hero on two legs.
 let vital=1
 for(const id in p.buffs)vital*=1+(p.force?.[id]?.vital??buffs[id]?.vital??0)*(p.force?.[id]?.stacks||1)
 if(p.buffs?.bear)vital*=1+(p.gifts?.heavybones?.p||0)/100
 return {maxHp:Math.round(hp*(1+mods.hp/100)*vital),armor:Math.round(armor*(1+mods.armor/100)),capacity,
  maxCharge:resource&&!resource.on?resource.max+mods.charge:0,
  ...derived(strength+training,agility,intellect+training,mods,p.c,pool)}
}
