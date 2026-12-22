// A find occupies one journal objective, even when the regular bag is
// full. Mob finds use personal loot. Search finds stay at a landmark
// until the player has recovered the required key for that stage.
const keepsakes=[
 // The drowned orchestra
 ['stormlamp','Green Stormlamp','@beacon','A squid has been turning it on every evening.'],
 ['buoy','Striped Life Ring','fisher','Tooth marks. Someone was practising rescue.'],
 ['squeezebox','Ship’s Concertina','castaway','A tiny crab plays the treble part.'],
 ['ladle','Bent Tasting Spoon','fiddler','The spoon bends back if you look away.'],
 ['flagship','The Unsinkable','lutra','The whole wreck fits inside a bottle.'],
 ['fogcall','Brass Conch','@beacon','The mouthpiece is still warm.','flagship'],
 // The court at Crownfast
 ['standard','Rose Standard','doe','Rose-red cloth, stiff with orchard sap.'],
 ['bugle','Quiet Hunting Horn','stag','Plugged with cherry pits.'],
 ['knight','Ivory Knight','@chapel','A tiny horse with an enormous opinion of itself.'],
 ['redshafts','Scarlet Flights','lancer','Practice tips. Someone wanted a scare.'],
 ['slipper','Left Glass Slipper','vixen','A very narrow heel for a size eleven.'],
 ['pearldowry','Pearl of Office','@garden','A tiny orchard is reflected in the pearl.','rosekey'],
 // Laws of nature
 ['gavel','Travelling Gavel','@thimble','Half mallet, half salt shaker.'],
 ['peruke','Powdered Wig','marten','Curled, scented and remarkably warm.'],
 ['sardines','Exhibit A','silverfox','Still sealed. Smells guilty.'],
 ['redcollar','Collar of Office','mayor','The tag reads “If found, return to court.”'],
 ['pawseal','The First Paw','@thimble','The print of a very small foot.','redcollar'],
 ['ragmouse','Violet Squeaker','marten','Mended with red thread about fifty times.'],
 // Lullaby for an oak
 ['cuckoo','Half-Past Bird','hart','Its little beak opens on the half-hour.'],
 ['reedpipe','Glass Reed','vine','When you breathe in, you hear rain.'],
 ['wings','Dancing Seeds','silkback','They spin in opposite directions.'],
 ['foldboat','A Boat for One','@dream','The name Pip is scratched into the leaf.'],
 ['boneharp','Ivory Lullaby','silverfox','A single string is still humming.'],
 ['sleepmoth','Moth in Amber','@bark','Light pulses at the pace of a sleeping heart.','rootkey'],
 // Daylight robbery
 ['ewer','Metered Ewer','@urn','Eight different stamps and a hole in the bottom.'],
 ['balance','Brass Scales','dung','The left pan is glued to a pebble.'],
 ['sandal','Crooked Sandal','sunbird','A tax receipt is stuck to the sole.'],
 ['levy','Daylight Token','lapis','Legal tender until the next sunset.'],
 ['falseeye','Watching Eye','krait','Looks at the sun even through closed fingers.'],
 ['sundisk','Sun Plate','@dial','Nine sets of mounting holes.','wingkey'],
 // Theatre of the last light
 ['pigments','Dusk Palette','dung','A spot of blue the colour of midnight.'],
 ['carpet','Flying Backdrop','mirage','It shivers at the mention of applause.'],
 ['masque','Mask of Noon','lapis','The audience looks very far away through it.'],
 ['serpentrod','Prompting Staff','@dunealtar','A snake whispers your next line.','masque'],
 ['lastfang','Fang of Sleep','krait','A single green drop runs up the tooth.'],
 ['nightsky','The Very First Star','@dunealtar','The dome is cold as a winter night.','serpkey']
]
const keys=[
 ['rosekey','Key of the Rose','pretender','Petals fold down along the stem.'],
 ['rootkey','Root Key','memoria','It puts out tiny leaves as you walk.'],
 ['serpkey','The Ninth Key','ouro','The head unfolds into a forked key.'],
 ['wingkey','Winged Key','bailiff','It has taken a toll on your pocket.']
]
export const provinceDrops={}
export const searches={}
for(const [id,,source,,requires] of [...keepsakes,...keys]){
 if(source.startsWith('@'))searches[id]={site:source.slice(1),requires}
 else provinceDrops[id]=source
}
export function finds(item){
 for(const [sheet,first,rows] of [['stories',0,keepsakes],['heirlooms',8,keys]]){
  rows.forEach(([id,name,,note,requires],i)=>item(id,name,i+first,requires||first?3:2,0,{quest:true,note,sheet}))
 }
}
