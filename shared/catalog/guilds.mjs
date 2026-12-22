// The index ties each commission to three guilds.png paintings (tool,
// finding and finished article) and a single companion on company.png.
// A customer pays for repeat orders. Only the first earns their seal.
const orders=[
 ['Herbalism','trill',182,
  ['flowerpress','Pocket Flower Press','Woodworking',2,{board:2,bronzePin:1}],
  ['clover','Fourfold Clover'],['garland','Lady’s Day Garland','Tailoring',4,{clover:1,rose:2,ribbon:1}],
  ['velvetwing','Velvetwing','moth','She sleeps in the carnations and eats the price labels.']],
 ['Mining','chanter',205,
  ['sieve','Iron Riddle','Smithing',2,{iron:2,ore:1}],
  ['geode','Violet Geode'],['canary','Clockwork Canary','Jewelcrafting',4,{geode:1,cog:1,wire:2,goldleaf:1}],
  ['pebble','Pebble','ram','A woolly prospector with a nose for rock salt.']],
 ['Fishing','nettle',194,
  ['bobber','Cork & Quill','Woodworking',2,{board:1,thread:2,bud:1}],
  ['coral','Singer’s Coral'],['musicbox','Tidepool Music Box','Jewelcrafting',3,{coral:1,pearl:1,cog:1}],
  ['cockle','Cockle','fisher','He keeps one polished stone in his pocket for emergencies.']],
 ['Woodcutting','sage',199,
  ['handsaw','Heartwood Saw','Smithing',2,{iron:1,oaklog:1,ingot:1}],
  ['pitch','Golden Pitch'],['lute','Rainwood Lute','Woodworking',4,{pitch:1,stave:1,board:1,wire:2}],
  ['quince','Quince','vixen','A faithful little fox. Has a poor grasp of personal property.']],
 ['Excavation','azra',220,
  ['trowel','Slipstream Trowel','Smithing',3,{ingot:1,bronzePin:1,leather:1}],
  ['sunchild','Little Sun Effigy'],['amphora','Starfall Amphora','Alchemy',4,{sunchild:1,pottery:3,dew:1,cabochon:1}],
  ['azure','Azure','lapis','A spotless little beetle who insists on rolling up dust.']],
 ['Smithing','nim',154,
  ['firetongs','Coalheart Tongs','Smithing',2,{ingot:1,iron:2}],
  ['spring','Bluesteel Spring'],['weathercock','Northerly Ned','Smithing',3,{spring:1,ingot:2,board:1}],
  ['admiral','The Admiral','gander','He once sank a ferry. He has never spoken of it.']],
 ['Cooking','piers',143,
  ['whisk','Balloon Whisk','Jewelcrafting',2,{wire:2,board:1}],
  ['cassia','Winter Spice'],['jubilee','Jubilee Cake','Cooking',3,{cassia:1,bread:2,rose:1,bud:1}],
  ['biscuit','Biscuit','boar','Third prize at the Honeycross fair. First prize was a ham.']],
 ['Alchemy','rill',215,
  ['alembic','Loopneck Alembic','Smithing',3,{ingot:2,vessel:1,wire:1}],
  ['carmine','Carmine Breath'],['moonlamp','Gentle Moon','Alchemy',5,{carmine:1,glowcap:2,chain:1,vessel:1}],
  ['tangle','Tangle','vine','She knots herself around a warm teapot every winter.']],
 ['Tailoring','ray',168,
  ['shuttle','Cherry Shuttle','Woodworking',3,{cedar:1,thread:3,polish:1}],
  ['tassel','Court Tassel'],['kite','Kestrel Kite','Tailoring',3,{tassel:1,paper:2,thread:3,board:1}],
  ['prince','Prince Pomp','plume','Every puddle is a mirror. Every mirror has a rival.']],
 ['Leatherworking','tanna',208,
  ['awl','Maple Awl','Leatherworking',2,{needle:1,board:1,leather:1}],
  ['trim','Winter Fur Trim'],['treksaddle','Waypost Saddle','Leatherworking',4,{trim:1,leather:3,wool:1,ingot:1}],
  ['dapple','Dapple','doe','She learned to walk in a stable and still expects oats.']],
 ['Woodworking','wren',136,
  ['plane','Little Bench Plane','Woodworking',2,{board:2,ingot:1}],
  ['curl','Silken Shaving'],['rocker','Galloping Gert','Woodworking',3,{curl:1,board:2,hide:1,polish:1}],
  ['thimble','Thimble','wolf','A very brave cub when you have his back.']],
 ['Jewelcrafting','opal',252,
  ['calipers','Assayer’s Calipers','Jewelcrafting',3,{goldleaf:2,bronzePin:1}],
  ['prism','Dawn Prism'],['peacock','Seven-Eye Brooch','Jewelcrafting',5,{prism:1,plume:1,cabochon:1,goldleaf:2}],
  ['clack','Clack','crab','He dances sideways to any tune in three parts.']]
]
export const guilds=orders.map(([trade,npc,fee,[tool],[find],[product],[friend,,species]])=>
 ({trade,npc,fee,tool,find,product,friend,species}))
export const guildFor=Object.fromEntries(guilds.map(g=>[g.trade,g]))
export const barding=[
 {id:'palfrey',seals:3,name:'Briar Stirrup Leathers',note:'A cream palfrey in ivy green, dressed for the spring hunt.'},
 {id:'coursier',seals:6,name:'Sunrunner’s Blanket',note:'The long-distance riders of Sunsilk favour this golden horse.'},
 {id:'rosesteed',seals:9,name:'Crimson Chamfron',note:'A silver charger in the ceremonial harness of Crownfast.'},
 {id:'nightbloom',seals:12,name:'Horn of Nightbloom',note:'Under all twelve seals, call the starry unicorn of Morrowwood.'}
]
export function guildItems(item,recipes){
 orders.forEach(([trade,npc,,[tool,title,station,rank,cost],[find,raw],[product,name,work,level,parts],[friend,pet,,note]],i)=>{
  item(tool,title,i,2,35,{sheet:'guilds',tool:trade,note:'Use once to keep in your '+trade+' kit. Finds '+raw+' on perfect work or after three regular jobs.'})
  recipes[tool]=[station,rank,cost,1]
  item(find,raw,i+12,3,28,{sheet:'guilds',material:true,note:'Found with '+title+' while practising '+trade+'. Used in '+name+'.'})
  item(product,name,i+24,level>3?4:3,85,{sheet:'guilds',commission:npc,note:'Guild commission • Open Orders to find the buyer and claim your fee.'})
  recipes[product]=[work,level,parts,1]
  item(friend,pet,i,3,0,{sheet:'company',note})
 })
 barding.forEach(({id,name,note},i)=>item(id,name,i+12,[3,4,4,5][i],0,{sheet:'company',note}))
}
