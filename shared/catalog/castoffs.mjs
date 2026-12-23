// An explicit flag keeps old grey reagents, notably Chipped Fang, safe
// from bulk sale. Each salvage item has one or more ecological sources.
const salvage=[
 ['fork','Bent Salad Fork',6,'Fished out of a picnic basket. Through the bottom.','boar','gander','tunnelrat','ogre'],
 ['oldboot','One Left Boot',5,'The previous owner went right.','wolf','honey','dire','snapper','spinner'],
 ['teacup','Leaky Teacup',13,'Good for short meetings.','shade','lanternfly','echo','thimble','squire'],
 ['applecore','Last of the Harvest',5,'Someone left you the seeds.','boar','tusker','orchard','bramble','bison'],
 ['tallow','Three-Minute Candle',12,'Two of those minutes have already passed.','guard','cantor','king','tunnelrat','foreman'],
 ['sock','Lucky Red Sock',7,'The holes line up beautifully.','wolf','gander','reeve','thimble','cutpurse','snowlynx'],
 ['fishbone','Fishbone Comb',9,'One unfortunate tangle from retirement.','crab','fiddler','fisher','gill','deepgill','grizzle','thaw','floe'],
 ['felt','Formerly Pointed Hat',20,'Magic may settle in transit.','weaver','moth','index','hoarspinner','rootkin'],
 ['nail','Crooked Hobnail',13,'Excellent for hanging a crooked painting.','guard','warden','slag','foreman','cairn','clinker'],
 ['pinecone','Resinous Cone',16,'The pinecone keeps trying to stick to the receipt.','ram','fenwolf','rime','rootkin','frostbark','matriarch','muskox','grandfather'],
 ['eggshell','Half a Blue Egg',18,'The occupant left in a hurry.','plume','gander','reeve','slatewing','emberwing','frostwing'],
 ['anchor','Pocket Anchor',19,'For a very small boat in very calm water.','raider','castaway','wickless','oarsman','grin'],
 ['comb','Snapped Court Comb',27,'Hairstyles have been declared a public hazard.','choir','dusk','lancer','tatterqueen','howler','gloam'],
 ['soot','Lump of Clinker',16,'Leaves a little of itself everywhere it goes.','glass','slag','flue','crucible','ashbear','clinker','emberwing'],
 ['glasses','Shattered Spectacles',23,'Twice as many lenses for the price of one.','shade','echo','index','halfgone','spinner'],
 ['crust','Disputed Pie',11,'A clear bite mark establishes joint ownership.','honey','hermit','fisher','ogre','mireogre','ogrelord','grizzle','ashbear','matriarch'],
 ['pigear','Singed Boar Ear',15,'It heard the fire coming.','alpha','boar','tide','tusker','ogre','frostogre'],
 ['spoon','Gnawed Tasting Spoon',8,'The soup was delicious. This was less so.','dire','wolf','honey','alpha','mireogre','ogrelord'],
 ['shears','Broken Shears',19,'Coincidentally, every sheep in town has an alibi.','moth','ram','couture','goldspinner','thimble','hoarspinner'],
 ['laceleaf','Lace Leaf',12,'The work of several caterpillars in excellent agreement.','lanternfly','moth','doe','spinner','goldspinner'],
 ['cornet','Mute Cornet',34,'The most popular instrument in the dormitory.','ivory','redmast','lancer','pretender','squire','halfgone'],
 ['cheese','Walking Cheese',14,'The vendor may need a net.','warden','reeve','marten','tunnelrat','foreman'],
 ['onion','Twice-Pickled Onion',13,'A month in brine. A week in a boot.','dune','crab','castaway','oarsman','mireogre','frostogre'],
 ['wheel','Spokeless Cartwheel',26,'Wobbles in three directions.','copperhorn','fenwolf','tide','surf','cutpurse','thunder'],
 ['bucket','Dented Pail',17,'One side has a perfect impression of a hoof.','ram','copperhorn','flue','stag','bison','muskox','thunder'],
 ['pennant','Tattered Colours',30,'The retreat seems to have gone well.','ivory','raider','queen','redmast','squire','tatterqueen','halfgone','jungle','frostwing'],
 ['husks','Hollow Elytra',29,'Knock twice before looking inside.','silkback','dung','lapis','goldspinner','basker'],
 ['glassdust','Three-Second Hourglass',39,'The rest of the afternoon is on the floor.','bailiff','mirage','ouro','colossus','sabre','valdrenoth'],
 ['laces','Frayed Bootlaces',22,'Now available in four convenient lengths.','vixen','marten','silverfox','mayor','howler','cutpurse','ridge'],
 ['duster','Moulting Duster',28,'Makes work as fast as it clears it.','plume','sunbird','pretender','slatewing','valdrenoth'],
 ['slough','Outgrown Skin',31,'Carefully unbuttoned from the inside.','vine','krait','mirage','basker','snapper','deepgill'],
 ['jawbone','Smiling Jawbone',24,'It knows something you do not.','dune','krait','dusk','thorn','grin','sabre','brinejaw','regent'],
 ['lock','Unlocked Padlock',30,'It will never lock again, which is reassuring.','dung','bailiff','lapis','cairn','colossus'],
 ['parasol','Storm-Tested Parasol',33,'The storm won.','sunbird','silkback','lancer','ouro','regent','jungle'],
 ['nest','Vacant Nest',25,'Excellent schools. Modest breeze. No stairs.','hart','stag','roe','memoria','grandfather','rootkin','emberwing','frostbark'],
 ['duck','Wind-Up Duck',48,'Squeaks exactly once, at the worst possible time.','lutra','fisher','hermit','mayor','brinejaw','gill','floe']
]
export const junkDrops={}
for(const [id,,,,...sources] of salvage)for(const type of sources)(junkDrops[type]??=[]).push(id)
export function castoffs(item){
 salvage.forEach(([id,name,price,note],icon)=>item(id,name,icon,0,price,{sheet:'castoffs',junk:true,note}))
}
