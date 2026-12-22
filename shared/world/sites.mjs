import {settlements} from './terrain.mjs'

export const buildings=[
 // kind, centre, yaw in quarter turns, footprint width, depth, roof
 ['inn',-11.3,-5.7,1,10,7,8],['house',-12.5,11,1,8,7,9],['tower',11.8,-9.6,0,6,6,8],
 ['forge',12,11,-1,9,7,8],['house',-18,-13,0,7,6,9],['house',18,-3,-1,7,6,9],
 ['house',-19,13,2,6,6,8],['house',9.9,23,2,7,6,9],['house',-10,23.5,2,8,6,8],
 ['gate',0,-17,0,14,4,8],['stall',8.55,-1.7,-1,5,3,9],['well',-5,5.44,0,2,2,8],
 ['mill',11,47,-1,7,7,9],['house',-69,13,2,8,6,8],['ruin',14,-98,0,16,6,8],
 ['ruin',79,-28,1,10,5,8],['ruin',-86,-40,1,11,4,8],
 // The town spans a market, a cloister on the high street and two gates.
 ['house',-21,-5,1,6,6,9],['house',20,16,-1,7,6,9],
 ['house',-18,23,2,7,6,8],['house',17,25,2,6,6,9],
 ['tower',-23,-21,0,6,6,8],['gate',0,29,2,14,4,8],
 ['stall',-26.75,-1.7,0,5,3,9],['stall',22.6,8.7,-1,4,2,8],
 // Lantern Strand has an open quay. The north is walled against drifts.
 ['mill',-201,-1,1,7,7,9],['house',-181,0,-1,7,6,8],['inn',-203,24,1,9,7,9],
 ['house',-181,23,2,7,6,9],['stall',-201,6,0,5,3,8],
 ['tower',-218,-184,0,6,6,8],['forge',-205,-181,0,8,7,9],
 ['inn',-218,-160,2,8,7,9],['stall',-204,-159,-1,5,3,9],
 ['gate',20,-218,0,14,4,8],['house',8,-203,1,8,6,8],
 ['inn',31,-212,-1,9,7,8],['tower',8,-216,0,6,6,8],['forge',27,-190,2,8,7,9],
 ['forge',230,-196,-1,9,7,9],['tower',210,-194,0,6,6,8],
 ['house',214,-215,0,7,7,9],['house',206,-203,1,7,6,8],
 ['inn',215,0,1,9,7,8],['mill',242,18,-1,7,7,9],['tower',237,-8,0,6,6,8],
 ['house',219,24,2,7,7,9],['stall',216,-9,0,5,3,9],['stall',223,-9,0,5,3,8],
 ['inn',-12,166,1,10,7,9],['house',-9,189,1,7,6,9],['tower',12,162,0,6,6,8],
 ['mill',16,185,-1,7,7,9],['stall',4,165,0,5,3,8],
 ['inn',-211,163,1,9,7,8],['tower',-191,162,0,6,6,8],
 ['house',-189,187,2,8,7,8],['stall',-196,187,2,5,3,9],
 ['gate',246,175,1,14,4,8],['tower',221,164,0,6,6,8],['forge',237,165,0,8,6,9],
 ['house',217,185,1,7,7,9],
 // Pennywick carries the windmill above its toll road. The Rookery turns
 // toward the inlet. Kettletop and Mosswake have sheltered inner courts.
 ['mill',-166,-29,1,7,7,9],['house',-144,-39,3,7,6,9],['inn',-165,-39,1,8,6,8],['stall',-144,-29,3,5,3,8],
 ['house',89,44,0,7,6,8],['tower',108,55,3,6,6,8],['stall',103,61,2,5,3,8],['house',89,36,0,7,6,9],
 ['tower',69,-260,0,6,6,8],['forge',92,-253,3,9,7,8],['inn',68,-249,1,9,7,9],['house',74,-238,2,7,6,8],
 ['mill',-291,138,0,7,7,8],['house',-277,136,0,7,6,8],['inn',-294,149,2,8,7,9],['stall',-268,151,3,5,3,8],
 // Patrol outposts along the three exposed ridge roads.
 ['tower',-130,-129,0,5,5,9],['stall',-118,-144,2,5,3,8],
 ['tower',202,-105,3,6,6,9],['forge',188,-106,1,7,6,9],
 ['tower',28,257,2,6,6,8],['stall',19,272,2,5,3,9],
 ['house',-173,4,3,6,5,8],['house',-226,-164,1,7,6,9],['house',38,-204,3,7,6,8],
 ['stall',201,-194,1,5,3,9],['house',247,7,3,7,6,8],['stall',-13,181,1,5,3,8],
 ['house',-216,183,1,7,6,9],['house',239,187,2,7,6,8],
 ['ruin',-291,-241,1,12,4,8],['ruin',21,-301,0,17,5,9],['ruin',286,-268,1,14,4,9],
 ['ruin',281,-54,1,11,4,8],['ruin',92,253,0,11,4,8],['ruin',-255,258,1,14,4,9],
 ['ruin',262,289,2,17,6,8],['ruin',276,276,1,12,5,8],['ruin',-271,47,1,11,4,8]
]
export const npcs=[
 {id:'orrin',name:'Keeper Orrin',role:'Bell keeper',x:-2.3,z:7,face:8,c:0,say:'When the great bell split, every shadow in the valley heard it. Listen.'},
 {id:'ness',name:'Nesta Reed',role:'Provisioner',x:3.78,z:2.22,face:9,c:3,shop:['potion','focus','bread','linen','breeches','tide','satchel','saddle'],say:'Bread for the road, or a bigger bag to carry it in?'},
 {id:'tor',name:'Tor Copperhand',role:'Smith & outfitter',x:5.74,z:7.81,face:10,c:0,station:'Smithing',shop:['grips','boots','mail','chausses','visor','jade','pack','lance','wand','bough','bow'],say:'My forge is yours, if you bring your own copper.'},
 {id:'ama',name:'Mother Ama',role:'Apothecary',x:-5,z:-3,face:11,c:2,station:'Alchemy',shop:['potion','focus','bud','lily'],say:'A leaf knows how to close a wound. We only have to ask.'},
 {id:'ida',name:'Ida Venn',role:'Hunt captain',x:3,z:-13,face:16,c:3,say:'Wolves near the north road. Boars in the south. Mind your footing.'},
 {id:'lark',name:'Lark of the Ferry',role:'River warden',x:-60,z:4.7,face:17,c:2,say:'We used to count our crossings by the sound of the bells.'},
 {id:'pim',name:'Pim Barley',role:'Miller & cook',x:5,z:46,face:18,c:0,station:'Cooking',shop:['bread','fish','feast'],say:'Listen to the sails. Same creak as my knees.'},
 {id:'fenn',name:'Scholar Fenn',role:'Historian',x:25,z:-51,face:19,c:1,say:'The Choir was built to keep one voice quiet. We have been singing the wrong song.'}
]
export const landmarks=[
 {id:'stone',name:'Cracked mile bell',x:3,z:-33},
 {id:'grave',name:'Ferryman’s marker',x:-79,z:-26},
 {id:'ember',name:'Kiln of echoes',x:68,z:-17},
 {id:'seal',name:'Seal of the Choir',x:14,z:-74},
 {id:'wreck',name:'Driftwood coffer',x:19,z:70}
]

// Bell keepers are the anchors of each new settlement. Their orientation and
// occupations are independent of their clothing, class and conversation.
function keeper(id,name,role,x,z,face,c,say,shop=[],station='',angle=0){
 npcs.push({id,name,role,x,z,face,c,say,shop,station,angle})
}
keeper('mira','Mira Wren','Cartographer',-26.75,.53,20,1,
 'The roads are marked in gold. Walk up to a waystone and listen to its note. After that it can always call you back.', ['tide','pack','atlas','focus'])
keeper('sol','Sol Merrin','Stable master',14,20,21,3,
 'A good horse can hear rain four valleys off. Mine can hear the lid come off the apple barrel.', ['saddle','bread','boots'],'',-1.6)
keeper('wyn','Wyn Thistle','Apiarist',-186.7,16.3,22,2,
 'The golden hives sleep through winter. When the keepers sound the warning bell, the whole orchard wakes.', ['bud','lily','potion','sap','caravan'],'Alchemy',-2.5)
keeper('rook','Rook Fenner','Marsh watch',-213.3,-174.4,23,3,
 'Those red trees were ships once. Run your fingers over the bark. You can still feel the rivets.', ['potion','focus','wing','signet'],'',.82)
keeper('isol','Isolde Greycliff','Rime archivist',15.8,-199.4,24,1,
 'In a hard frost the library reads itself aloud. This morning the dead were asking for their names.', ['focus','sap','feast','robe'],'',2.2)
keeper('cato','Cato Voss','Glasswright',222.8,-199.2,25,0,
 'There is a thin line between a window and a mirror. A little silver, a little fire, and you are looking back at yourself.', ['ingot','chausses','potion','fists'],'Smithing',-2.2)
keeper('rell','Captain Rell','Lamplighter',232.2,8.5,26,3,
 'Every house along the Strand puts out a lamp when a ship is lost. Count the lights before you offer to sail.', ['fish','bread','focus','saddle','tide'],'Cooking',-.8)
keeper('bea','Bea Saltfin','Coast cook',-4.1,171.5,27,0,
 'When the sea ran backward the fishermen filled their boots with pearls. I filled my cellar with salt.', ['feast','bread','fish','potion','boots'],'Cooking',.76)
keeper('linn','Linn Moss','Grove tender',-194.4,179.6,28,2,
 'The trees drink the starlight here. Leave a cup outside overnight and see what swims in it.', ['lily','bud','focus','sap','sun'],'Alchemy',-2.36)
keeper('hart','Marshal Hart','Salt guard',226.2,171.3,29,0,
 'The sea gave us a crown. We have spent three generations looking for a way to give it back.', ['potion','feast','sap','fists','visor'],'Smithing',.85)
// Trainers keep their own discipline on both sides of the network.
for(const [id,name,c,x,z,face,angle,say] of [
 ['auden','Sir Auden',0,-3.45,-11.96,30,.81,'Sunwardens learn to take a blow. Our second lesson is how to give it back.'],
 ['sable','Sable Starling',1,5.8,-7.2,31,-1.1,'Time is easily folded. Getting the creases out takes practice.'],
 ['rowan','Rowan Softstep',2,-7.3,17.1,32,1.9,'A good healer knows a hundred roots. A great one knows who needs them.'],
 ['linnet','Linnet Gale',3,6.34,15.3,33,-1.64,'Loose an arrow into the wind. When it comes back, be somewhere else.']
]){
 keeper(id,name,['Sunwarden','Riftweaver','Thornkeeper','Stormstrider'][c]+' trainer',x,z,face,c,say,[],'',angle)
 npcs.at(-1).trainer=c
}
keeper('mott','Mott Halfpenny','Acting mayor',-159,-33,34,0,
 'The council elected a goose. I stood for treasurer and lost to a button.', ['bread','focus'],'Cooking',1.8)
keeper('nibs','Deputy Nibs','Toll clerk',-149,-38,35,3,
 'All petitions must be legible. Webbed signatures are acceptable.',[],'',-1)
keeper('flint','Piper Flint','Postmistress',94,48,36,3,
 'If it pecks you, that counts as a signature.', ['potion','atlas','bread'],'',1.1)
keeper('brass','Brass Tallow','Weather cook',75,-254,37,0,
 'Breakfast at dawn. Second breakfast when we can see the first one.', ['bread','feast','focus'],'Cooking',1.4)
keeper('rush','Rush Fen','Night gardener',-284,144,38,2,
 'The moths ate the washing. They left a note asking for more purple.', ['sap','lily'],'Alchemy',.8)
keeper('dell','Corporal Dell','Watch post',-124,-140,23,3,'I can see the whole valley from here. I wish it could see me waving.', ['potion','focus'])
keeper('tess','Tess Cindertin','Field smith',189,-99,25,0,'I charge double for cursed kettles.', ['ingot','potion'],'Smithing',1.4)
keeper('gull','Gulliver Salt','Beach patrol',25,261,17,2,'If you hear a shell shouting for help, keep walking.', ['fish','bread','focus'])
for(const n of npcs)if(['dell','tess','gull'].includes(n.id)){
 n.outpost={dell:'Westwatch',tess:'Cinder Post',gull:'Gull Point'}[n.id]
}
landmarks.push(
 {id:'podium',name:'The mayor’s soapbox',x:-152,z:-26,form:'ballot'},
 {id:'nest',name:'Mislaid postbag',x:53,z:34,form:'satchel'},
 {id:'pot',name:'The boiling spring',x:96,z:-155,form:'spring'},
 {id:'laundry',name:'Moonlit washing line',x:-263,z:215,form:'washing'},
 {id:'hive',name:'The gilded hive',x:-250,z:54,form:'hive'},
 {id:'figure',name:'The red figurehead',x:-245,z:-179,form:'wreck'},
 {id:'ledger',name:'The Book of Frost',x:10,z:-271,form:'book'},
 {id:'lens',name:'Mirror of Cinders',x:273,z:-249,form:'glass'},
 {id:'wick',name:'The last lamp',x:265,z:-38,form:'beacon'},
 {id:'chalk',name:'Chalk tide marks',x:76,z:256,form:'wreck'},
 {id:'moth',name:'The midnight cup',x:-243,z:250,form:'flower'},
 {id:'crown',name:'The drowned throne',x:255,z:261,form:'bell'}
)
const stoneNames=['Bellhaven','Honeycross','Redfen Watch','Greycliff','Glassworks','Lamplight','Tidecross','Veilgrove','Salt Keep','Pennywick','The Rookery','Kettletop','Mosswake']
const offsets=[[4.64,-7.95],[-4,-3.9],[4,4],[4,-4],[-4,-4],[-4,4],[4,4],[-4,-4],[4,4],[-4,-3],[4,4],[4,-4],[-4,4]]
export const waystones=settlements.map(({id,x,z},i)=>({
 id:'way_'+id,name:stoneNames[i],kind:id,x:x+offsets[i][0],z:z+offsets[i][1]
}))
// Static furniture footprints use the same positions as the art compiler.
export const furniture=[
 ['table',-4.53,-8.84,2.1,2.36,1.08],
 ['anvil',4.72,7.764,.72,.72,.92],
 ['hearth',7.9,11,1.44,2.98,2.52],
 ['planter',-5.62,9.33,1.57,.79,.78],['planter',5.42,12.12,1.58,.81,.78],
 ['rack',6.24,9.35,1.4,.51,1.85],['wagon',-3.6,17.92,2.27,3.8,1.94],
 ['board',-4.4,15.36,1.77,.57,2.18],['trough',5.66,17.33,1.5,.87,.9],
 ['braziers',-2.98,-14.04,.66,.68,1.26],['braziers',2.98,-14.04,.66,.68,1.26],
 ['press',-5.45,-.76,1.44,1.55,1.82]
]
export const lamps=[[-3.63,10,1],[3.67,7,-1],[-3.43,-9,1],[3.7,-9,-1],[4.32,25,-1],[-4.158,26,1],[-20,6.1,1],[-20,-.35,1],[18,6.51,-1],[16,-.368,-1],[-3.8,43,1],[5.01,33,-1],[-160,-29,1],[-147,-35,-1],[94,43,1],[105,51,-1],[74,-247,1],[87,-254,-1],[-285,141,1],[-274,153,-1]]
// Each run starts at its first post, then steps along a cardinal axis.
export const railSpacing=2.38
export const fences=[
 [-5,-17,6,-1,0],[5,-17,5,1,0],[-29,6,2,-1,0],[24,-1.2,4,1,0],
 [-5,34,4,0,1],[3.4,40,3,0,1],[8,-26,4,0,1],[-13,-26,6,-1,0]
]
export function barrelShape(x,z){
 const scale=.9+.2*Math.sin(x*z)
 return {scale,h:.941*scale,w:.838*scale}
}
export const barrels=[[-5.66,-1.89],[10.49,5.3],[21.5,12.3],[11.68,5.35],[-6.57,7.23],[-6.778,8.059],[-17,2],[4.87,-7.76]]
