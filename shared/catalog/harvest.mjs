// One ordered entry per painting on harvest.png. Mineral seams, fish
// schools and timber stands are rendered from the same trade metadata.
const rows=[
 ['Woodcutting',
  ['oaklog','Honeyleaf Oak',1,5],['birch','Paper Birch',1,6],['cedar','Red Cedar',1,8],
  ['nightwood','Shadow Ash',2,14],['palm','Spun Palm',2,15],['heartwood','Dreaming Heartwood',3,29]],
 ['Mining',
  ['iron','Ironstone',1,8],['silver','Frost Silver',2,15],['gold','King’s Ore',2,19],
  ['quartz','Rose Quartz',2,21],['turquoise','Oasis Turquoise',2,23],['sapphire','Midnight Sapphire',3,32]],
 ['Herbalism',
  ['rose','Courtyard Rose',2,14],['curlfern','Fiddlehead',1,7],['boll','Cotton Boll',1,6],
  ['sunpetal','Noonbloom',2,16],['glowcap','Dewcap',2,17],['thistle','Star Thistle',2,16]],
 ['Fishing',
  ['trout','Redfin Trout',1,7],['puffer','Spotted Puffer',1,9],['catfish','Whiskerfin',1,9],
  ['eel','Storm Eel',2,13],['jelly','Moon Jelly',2,17],['craw','Sunset Crayfish',2,16]],
 ['Excavation',
  ['pottery','Painted Potsherd',1,7],['shell','Ivory Whelk',1,8],['tablet','Singing Slate',2,14],
  ['fossil','Fern Fossil',2,19],['carapace','Sun Scarab',2,27],['aureus','Sundial Coin',3,34]],
 [null,
  ['fleece','Silver Fleece',1,9,'Shorn from rams and ibex.'],
  ['brush','Fox Pelt',2,18,'A soft rainproof hide from the foxes of the outer roads.'],
  ['venison','Rosewood Venison',1,10,'From the hinds of Rosemarch.'],
  ['plume','Herald Plume',2,23,'A court peacock’s finest feather.'],
  ['venom','Adder Venom',2,24,'Take care when handling a fallen adder.'],
  ['antler','Hart Antler',2,24,'Stags shed one each winter. Good for clasps and arrow nocks.']]
]
export const harvest=rows.flatMap(([trade,...row])=>row.map(([id,name,q,price,note])=>({id,name,trade,q,price,note})))
export const trades={bud:'Herbalism',lily:'Herbalism',ore:'Mining',fish:'Fishing',
 ...Object.fromEntries(harvest.filter(a=>a.trade).map(a=>[a.id,a.trade]))}
export const isPool=kind=>trades[kind]==='Fishing'
export const stations=['Smithing','Cooking','Alchemy','Tailoring','Leatherworking','Woodworking','Jewelcrafting']
export const disciplines=[...new Set(Object.values(trades)),...stations]
export const defaultSkills=()=>Object.fromEntries(disciplines.map(k=>[k,1]))
export function materials(item){
 for(const [icon,{id,name,trade,q,price,note}] of harvest.entries()){
  item(id,name,icon,q,price,{sheet:'harvest',material:true,note:note||trade+' material. See Professions for sources and recipes.'})
 }
}
