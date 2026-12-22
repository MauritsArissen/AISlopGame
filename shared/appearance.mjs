// Persist numeric choices only. Existing indices are part of the save format,
// so add new styles at the end of the lists and keep the labels independent.
export const haircuts={
 crest:'Copper crest',silk:'Silk falls',coils:'Twin ropes',windswept:'Windswept',
 braid:'Crown braid',swept:'Falcon sweep',pony:'High tail',short:'Side part',
 curly:'Cloud curls',bun:'Lantern bun',elder:'Temple wings',bob:'Bell bob',
 cascade:'River waves',ridge:'Briar hawk',cropped:'Cropped',bare:'Shaved',
 buns:'Moon knots',mane:'Lionheart',trails:'Sailor braids',crestfall:'Foxfire',wreath:'Rose wreath',
 brush:'Brush cut',siren:'Seashell roll',rook:'Rook feathers'
}
export const beards={
 none:'Clean',trim:'Trimmed',scruff:'Stubble',goatee:'Anchor',full:'Full beard',
 moustache:'Handlebar',forge:'Brass twin',sage:'Long sage',sideburns:'Sideburns',fork:'Forked chin',walrus:'Walrus'
}
export const markings={
 clear:'Clear',scar:'Duel scar',violet:'Violet streaks',sun:'Amber rays',freckles:'Freckles',
 tide:'Tide lines',stars:'Star chart',laurel:'Ivy leaves',specs:'Spectacles',
 flame:'Embers',quill:'Raven feathers',rain:'Raindrops'
}
const colors=rows=>rows.map(([name,color])=>[name,parseInt(color,16)])
export const styles={
 cuts:Object.values(haircuts),beards:Object.values(beards),marks:Object.values(markings),
 skin:colors([
  ['Ivory','f2bd9e'],['Peach','e7a176'],['Honey','d99262'],['Amber','c17e52'],['Ochre','9b5b39'],
  ['Umber','85462f'],['Chestnut','673328'],['Walnut','4f2c2a'],['Moonlit','a090be'],['Lilac','c2a9ce'],
  ['Mulberry','8c587a'],['Dusk','62557b']
 ]),
 hair:colors([
  ['Snow','d3dfed'],['Pearl','d7cee6'],['Flax','e0b15e'],['Copper','9a4921'],['Rust','973726'],
  ['Auburn','613126'],['Cocoa','42242c'],['Raven','30222e'],['Ink','232334'],['Indigo','48447b'],
  ['Juniper','226462'],['Berry','9d3e61']
 ]),
 iris:colors([
  ['Sea','408795'],['Glacier','68b5ad'],['Sky','529ddd'],['Bluebell','4851a7'],['Iris','896be0'],
  ['Orchid','bd6fdc'],['Fern','61ae73'],['Lime','8ac258'],['Gold','dcaa43'],['Cider','b37538'],
  ['Hazel','81503b'],['Rose','d46a77']
 ]),
 fee:8,shaved:Object.keys(haircuts).indexOf('bare'),
 presets:[
  // cut, beard, markings, complexion, hair, eyes
  [0,1,1,2,3,0],[1,0,2,0,0,4],[2,0,3,5,6,6],[3,2,1,3,7,1],
  [4,0,4,1,4,0],[5,3,2,8,1,5],[2,4,3,4,7,7],[6,0,4,2,7,0],
  [19,0,10,5,7,9],[23,0,10,3,9,10],[18,1,11,6,10,1],[22,0,11,1,8,2],
  [17,9,9,3,4,8],[16,0,9,5,3,8]
 ].map(([cut,beard,marks,skin,hair,iris])=>({cut,beard,marks,skin,hair,iris,hide:false}))
}
export function appearance(c,style){
 return {...styles.presets[c<4?c+4*style:8+(c-4)*2+style]}
}
const limits={cut:styles.cuts,beard:styles.beards,marks:styles.marks,skin:styles.skin,hair:styles.hair,iris:styles.iris}
// Never save arbitrary data sent by a client or use an untrusted mesh path.
export function readAppearance(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||typeof value.hide!=='boolean')return null
 const result={}
 for(const [key,list] of Object.entries(limits)){
  const i=value[key]
  if(!Number.isInteger(i)||i<0||i>=list.length)return null
  result[key]=i
 }
 result.hide=value.hide
 return result
}
