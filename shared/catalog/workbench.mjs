// Recipes use real sources at each tier. Apprentice work can be done
// around Bellhaven. Journeymen trade materials with the other guilds.
const join='Woodworking',forge='Smithing',jewel='Jewelcrafting',brew='Alchemy',loom='Tailoring',tan='Leatherworking'
const parts=[
 ['board','Honeyleaf Boards',join,1,{oaklog:1},2,1,7],
 ['paper','Birch Vellum',join,1,{birch:1},3,1,6],
 ['stave','Steam-Bent Stave',join,3,{cedar:2,wax:1},2,2,24],
 ['blank','Shadow Ash Blank',join,5,{nightwood:2,ingot:1},1,2,48],
 ['hawser','Braided Hawser',join,2,{palm:1},2,2,18],
 ['twist','Heartwood Spiral',join,7,{heartwood:2,dew:1},1,3,111],
 ['horseshoe','Cold Iron Shoe',forge,2,{iron:2},2,1,14],
 ['wire','Fine Silver Wire',jewel,1,{silver:1},3,2,13],
 ['goldleaf','Beaten Gold Leaf',jewel,2,{gold:1},3,2,16],
 ['drop','Rosecut Drop',jewel,2,{quartz:1},1,2,34],
 ['cabochon','Oasis Cabochon',jewel,3,{turquoise:1,polish:1},2,2,36],
 ['seastar','Midnight Star',jewel,6,{sapphire:2,polish:1},1,3,110],
 ['roseoil','Rose Absolute',brew,2,{rose:2},2,2,23],
 ['polish','Fiddlehead Polish',brew,1,{curlfern:1,bud:1},3,1,8],
 ['thread','Carded Thread',loom,1,{boll:1},3,1,5],
 ['wax','Noon Wax',brew,2,{sunpetal:1},2,2,14],
 ['dew','Dewcap Powder',brew,4,{glowcap:2,lily:1},3,2,26],
 ['ink','Star Thistle Ink',brew,3,{thistle:1,venom:1},3,2,23],
 ['wool','Fulled Wool',loom,2,{fleece:1,thread:2},1,2,28],
 ['leather','Cured Leather',tan,1,{hide:2},2,1,12],
 ['feltroll','Rainproof Felt',loom,3,{wool:1,curlfern:1},2,2,23],
 ['fletch','Peacock Flights',join,4,{plume:1,thread:1},3,2,17],
 ['needle','Bone Needles',tan,2,{horn:1},3,2,14],
 ['skiver','Moon Skiver',tan,4,{antler:1,bronzePin:1},2,2,36],
 ['cog','Clockwork Cog',forge,2,{iron:1,ore:1},2,2,15],
 ['chain','Fine Link Chain',jewel,3,{wire:3},1,2,46],
 ['lionclasp','Lion Clasp',jewel,5,{carapace:1,goldleaf:2},1,3,69],
 ['steel','Wavefold Steel',forge,4,{iron:2,ingot:1},2,2,32],
 ['ribbon','Rosy Ribbon',loom,4,{thread:3,rose:1},2,2,19],
 ['shafts','Bundle of Broadheads',join,3,{board:1,iron:1,hide:1},2,2,21],
 ['vessel','Slipware Bottle',brew,2,{pottery:2},3,1,9],
 ['pearl','Whisper Pearl',jewel,1,{shell:2},1,2,21],
 ['bronzePin','Bell Bronze Chisel',forge,1,{ingot:1,oaklog:1},2,1,16],
 ['bristle','Fur-Edged Brush',tan,3,{brush:1,board:1},2,2,22],
 ['sunstamp','Pressed Seal',jewel,5,{tablet:1,aureus:1},2,3,41],
 ['lens','Riverglass Lens',jewel,7,{cabochon:1,fossil:1,goldleaf:1},1,3,96]
]
export function workbench(item,recipes){
 parts.forEach(([id,name,trade,rank,cost,count,q,price],icon)=>{
  item(id,name,icon,q,price,{sheet:'workbench',material:true,note:trade+' component • Rank '+rank+'. Kept in the reagent roll.'})
  recipes[id]=[trade,rank,cost,count]
 })
}
