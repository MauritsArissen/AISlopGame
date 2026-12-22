export {buildings} from './buildings.mjs'
import {overlooks} from './terraces.mjs'
import {merchants} from './merchants.mjs'
import {residents} from './residents.mjs'
import {frontiers} from './provinces.mjs'
import {settlements,place,local} from './atlas.mjs'

export const npcs=[
 {id:'orrin',name:'Keeper Orrin',role:'Bell keeper',x:-2.3,z:7,face:8,c:0,say:'When the great bell split, every shadow in the valley heard it. Listen.'},
 {id:'ness',name:'Nesta Reed',role:'Provisioner',x:3.78,z:2.22,face:9,c:3,shop:['potion','focus','bread','linen','breeches','tide','satchel','saddle'],say:'Bread for the road, or a bigger bag to carry it in?'},
 {id:'tor',name:'Tor Copperhand',role:'Smith & outfitter',x:5.74,z:7.81,face:10,c:0,station:'Smithing',shop:['grips','boots','mail','chausses','visor','jade','pack','lance','wand','bough','bow','knives','trident','maul'],say:'My forge is yours, if you bring your own copper.'},
 {id:'ama',name:'Mother Ama',role:'Apothecary',x:-5,z:-3,face:11,c:2,station:'Alchemy',shop:['potion','focus','bud','lily'],say:'A leaf knows how to close a wound. We only have to ask.'},
 {id:'ida',name:'Ida Venn',role:'Hunt captain',x:3,z:-13,face:16,c:3,say:'Wolves near the north road. Boars in the south. Mind your footing.'},
 {id:'lark',name:'Lark of the Ferry',role:'River warden',x:-60,z:4.7,face:17,c:2,say:'We used to count our crossings by the sound of the bells.'},
 {id:'pim',name:'Pim Barley',role:'Miller & cook',x:5,z:46,face:18,c:0,station:'Cooking',shop:['bread','fish','feast'],say:'Listen to the sails. Same creak as my knees.'},
 {id:'fenn',name:'Scholar Fenn',role:'Historian',...place('scholar'),face:19,c:1,say:'The Choir was built to keep one voice quiet. We have been singing the wrong song.'}
]
export const landmarks=[
 {id:'stone',name:'Cracked mile bell',x:3,z:-33},
 {id:'grave',name:'Ferryman’s marker',...place('grave',7,14)},
 {id:'ember',name:'Kiln of echoes',...place('kilnGate',-11,11)},
 {id:'seal',name:'Seal of the Choir',...place('choir',0,20)},
 {id:'wreck',name:'Driftwood coffer',x:19,z:87}
]

// Bell keepers are the anchors of each new settlement. Their orientation and
// occupations are independent of their clothing, class and conversation.
function keeper(id,name,role,x,z,face,c,say,shop=[],station='',angle=0){
 npcs.push({id,name,role,x,z,face,c,say,shop,station,angle})
}
keeper('mira','Mira Wren','Cartographer',-26.75,.53,20,1,
 'The roads are marked in gold. Walk up to a waystone and listen to its note. After that it can always call you back.', ['tide','pack','atlas','focus'])
keeper('sol','Sol Merrin','Stable master',14.7,18.75,21,3,
 'A good horse can hear rain four valleys off. Mine can hear the lid come off the apple barrel.', ['saddle','bread','boots'],'',-1.6)
keeper('wyn','Wyn Thistle','Apiarist',...local('cross',3.3,4.3),22,2,
 'The golden hives sleep through winter. When the keepers sound the warning bell, the whole orchard wakes.', ['bud','lily','potion','sap','caravan'],'Alchemy',-2.5)
keeper('rook','Rook Fenner','Marsh watch',...local('marsh',-3.3,-4.4),23,3,
 'Those red trees were ships once. Run your fingers over the bark. You can still feel the rivets.', ['potion','focus','wing','signet'],'',.82)
keeper('isol','Isolde Greycliff','Rime archivist',...local('frost',-4.2,2.6),24,1,
 'In a hard frost the library reads itself aloud. This morning the dead were asking for their names.', ['focus','sap','feast','robe'],'',2.2)
keeper('cato','Cato Voss','Glasswright',...local('kiln',3.8,3.8),25,0,
 'There is a thin line between a window and a mirror. A little silver, a little fire, and you are looking back at yourself.', ['ingot','chausses','potion','fists'],'Smithing',-2.2)
keeper('rell','Captain Rell','Lamplighter',...local('lantern',3.2,-3.5),26,3,
 'Every house along the Strand puts out a lamp when a ship is lost. Count the lights before you offer to sail.', ['fish','bread','focus','saddle','tide'],'Cooking',-.8)
keeper('bea','Bea Saltfin','Coast cook',...local('tide',-4.1,-3.5),27,0,
 'When the sea ran backward the fishermen filled their boots with pearls. I filled my cellar with salt.', ['feast','bread','fish','potion','boots'],'Cooking',.76)
keeper('linn','Linn Moss','Grove tender',...local('veil',3.6,3.6),28,2,
 'The trees drink the starlight here. Leave a cup outside overnight and see what swims in it.', ['lily','bud','focus','sap','sun'],'Alchemy',-2.36)
keeper('hart','Marshal Hart','Salt guard',...local('crown',-3.8,-3.7),29,0,
 'The sea gave us a crown. We have spent three generations looking for a way to give it back.', ['potion','feast','sap','fists','visor'],'Smithing',.85)
// Trainers keep their own discipline on both sides of the network.
for(const [id,name,c,x,z,face,angle,say] of [
 ['auden','Sir Auden',0,-3.45,-11.96,30,.81,'Sunwardens learn to take a blow. Our second lesson is how to give it back.'],
 ['sable','Sable Starling',1,5.8,-7.2,31,-1.1,'Time is easily folded. Getting the creases out takes practice.'],
 ['rowan','Rowan Softstep',2,-7.3,17.1,32,1.9,'A good healer knows a hundred roots. A great one knows who needs them.'],
 ['linnet','Linnet Gale',3,6.34,15.3,33,-1.64,'Loose an arrow into the wind. When it comes back, be somewhere else.'],
 ['pick','Pip Softlock',4,-7,4,105,1.57,'The key to any lock is timing. And a tiny, tiny crowbar.'],
 ['foam','Ora Seawick',5,4,18,106,-1.7,'Watch the tide between spells. The wave you hold back can save a life.'],
 ['rusk','Rusk Kilnborn',6,7,-12,107,-1.28,'Keep the hammer cold and the furnace hot. I used to teach it backwards.']
]){
 keeper(id,name,['Sunwarden','Riftweaver','Thornkeeper','Stormstrider','Shadehand','Tidecaller','Forgeheart'][c]+' trainer',x,z,face,[0,1,2,3,3,2,0][c],say,[],'',angle)
 npcs.at(-1).trainer=c
}
keeper('mott','Mott Halfpenny','Acting mayor',...local('penny',-5,2),34,0,
 'The council elected a goose. I stood for treasurer and lost to a button.', ['bread','focus'],'Cooking',1.8)
keeper('nibs','Deputy Nibs','Toll clerk',...local('penny',5,-3),35,3,
 'All petitions must be legible. Webbed signatures are acceptable.',[],'',-1)
keeper('flint','Piper Flint','Postmistress',...local('rookery',-4,-2),36,3,
 'If it pecks you, that counts as a signature.', ['potion','atlas','bread'],'',1.1)
keeper('brass','Brass Tallow','Weather cook',...local('kettle',-5,-2),37,0,
 'Breakfast at dawn. Second breakfast when we can see the first one.', ['bread','feast','focus'],'Cooking',1.4)
keeper('rush','Rush Fen','Night gardener',...local('moss',-4,-3),38,2,
 'The moths ate the washing. They left a note asking for more purple.', ['sap','lily'],'Alchemy',.8)
keeper('dell','Corporal Dell','Watch post',...local('westwatch',2,-4),23,3,'I can see the whole valley from here. I wish it could see me waving.', ['potion','focus'])
keeper('tess','Tess Cindertin','Field smith',...local('cinderpost',-4,-4),25,0,'I charge double for cursed kettles.', ['ingot','potion'],'Smithing',1.4)
keeper('gull','Gulliver Salt','Beach patrol',...local('gullpoint',2,-4),17,2,'If you hear a shell shouting for help, keep walking.', ['fish','bread','focus'])
keeper('rosamund','Rosamund Vale','Rose marshal',...local('rose',-4,-5),46,0,
 'The roses are blooming inside the armour. The last three pairs of greaves we sent out came back full of bees.', ['potion','feast','saddle'],'',.7)
keeper('marlow','Marlow Stave','Master of timber',...local('arbor',6,4),47,2,
 'A tree this old remembers every chair. Sit down politely.', ['silk','bread','focus'],'Woodworking',-2)
keeper('zuri','Zuri Sunchaser','Keeper of wells',...local('silk',-4,-5),48,1,
 'The sun is a poor accountant. Every evening it leaves us a little more gold.', ['caravan','potion','atlas'],'',.64)
keeper('velvet','Velvet Paws','Ranger for hire',...local('fox',5,4),49,3,
 'The foxes have appointed a solicitor. I would like to see his papers.', ['hide','lily'],'Leatherworking',-2.23)
keeper('jax','Jax Copperpin','Jewel setter',...local('lion',3,-5),50,0,
 'I set stones all day. They keep trying to get back into the dunes.', ['amber','shard','heart'],'Jewelcrafting',-.56)
keeper('kit','Kit Kipper','Smokehouse cook',...local('reed',-5,-4),51,2,
 'The tides bring whole banquets. I just keep the gulls out of the soup.', ['fish','bread','feast'],'Cooking',.76)
keeper('hester','Hester Hem','Guild tailor',-3,21,52,1,
 'A stitch at dawn saves a very cold afternoon.', ['linen','homespun','trousers'],'Tailoring',2.6)
keeper('edwin','Edwin Elm','Joiner',-17,7,53,3,
 'Follow the grain when you cut. It knows the way home.', ['bread','shoes'],'Woodworking',.72)
keeper('beauregard','Beau Brass','Jewel setter',15,1,54,0,
 'Bring me a stone and I can make the light stay in it.', ['jade','ingot'],'Jewelcrafting',-.85)
keeper('laurel','Laurel Lace','Tanner',-10.6,-12.76,55,2,
 'Strong leather, soft leather. I can even make you shoes that agree which way to go.', ['hide','grips'],'Leatherworking',1.31)
keeper('orca','Captain Oriel','Ice pilot',...local('sleet',-5,6),116,0,
 'When the great whales sing, the ice answers. Last night it answered in my voice.', ['potion','feast','saddle'],'',1.8)
keeper('melt','Pella Wick','Lamplighter of the rookery',...local('firn',6,-5),117,2,
 'The light in the tower has no wick. Someone has to tell it a story every night.', ['potion','focus','thistle'],'',-.2)
npcs.push(...residents,...merchants)
for(const [id,name,role,c,x,z,face,say] of [
 ['alto','Sister Alto','Keeper of the rests',1,...local('chord',-5,-5),108,'Please keep the noise down. The bells are nesting.'],
 ['mossbell','Nella Mossbell','Root doctor',2,...local('wren',5,5),109,'When the forest has a toothache it sends for me.'],
 ['attar','Attar Brass','Well inspector',3,...local('brass',-5,-5),110,'If it casts a shadow, it owes us water. Those are the rules.']
])npcs.push({id,name,role,c,x,z,face,say,shop:[],station:'',angle:2.66})
for(const n of npcs)if(['dell','tess','gull'].includes(n.id)){
 n.outpost={dell:'Westwatch',tess:'Cinder Post',gull:'Gull Point'}[n.id]
}
landmarks.push(
 {id:'podium',name:'The mayor’s soapbox',...place('penny',2,9),form:'ballot'},
 {id:'nest',name:'Mislaid postbag',...place('letterbox',2,3),form:'satchel'},
 {id:'pot',name:'The boiling spring',...place('springs',1,0),form:'spring'},
 {id:'laundry',name:'Moonlit washing line',...place('laundry',-3,1),form:'washing'},
 {id:'hive',name:'The gilded hive',...place('orchard',16,1),form:'hive'},
 {id:'figure',name:'The red figurehead',...place('marsh',-35,-9),form:'wreck'},
 {id:'ledger',name:'The Book of Frost',...place('index',-11,20),form:'book'},
 {id:'lens',name:'Mirror of Cinders',...place('crucible',-5,14),form:'glass'},
 {id:'wick',name:'The last lamp',...place('wickless',-9,11),form:'beacon'},
 {id:'chalk',name:'Chalk tide marks',...place('surf',-16,-4),form:'wreck'},
 {id:'moth',name:'The midnight cup',...place('thorn',6,-15),form:'flower'},
 {id:'crown',name:'The drowned throne',...place('queen',-7,-15),form:'bell'}
)
landmarks.push(...overlooks)
landmarks.push(...frontiers.map(([id,name,x,z,form])=>({id,name,x,z,form})))
export const waystones=settlements.map(({id,x,z,name,stone})=>({
 id:'way_'+id,name,kind:id,x:x+stone[0],z:z+stone[1]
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
export const lamps=[[-3.63,10,1],[3.67,7,-1],[-3.43,-9,1],[3.7,-9,-1],[4.32,25,-1],[-4.158,26,1],[-20,6.1,1],[-20,-.35,1],[18,6.51,-1],[16,-.368,-1],[-3.8,43,1],[5.01,33,-1],[...local('penny',-6,6),1],[...local('penny',7,3),-1],[...local('rookery',-4,-7),1],[...local('rookery',7,1),-1],[...local('kettle',-6,5),1],[...local('kettle',7,-2),-1],[...local('moss',-5,-6),1],[...local('moss',6,6),-1]]
// Each run starts at its first post, then steps along a cardinal axis.
export const railSpacing=2.38
export const fences=[
 [-5,-17,3,-1,0],[5,-17,5,1,0],[-29,6,2,-1,0],[24,-1.2,4,1,0],
 [-5,34,4,0,1],[3.4,40,3,0,1],[8,-26,4,0,1],[-13,-26,6,-1,0]
]
export function barrelShape(x,z){
 const scale=.9+.2*Math.sin(x*z)
 return {scale,h:.941*scale,w:.838*scale}
}
export const barrels=[[-5.66,-1.89],[10.49,5.3],[21.5,12.3],[11.68,5.35],[-6.57,7.23],[-6.778,8.059],[-17,2],[4.87,-7.76]]
