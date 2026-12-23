import {workplace,counter} from './bellhaven/residents.mjs'
import {furniture,barrels,fences,bellLamps} from './bellhaven/grounds.mjs'
export {furniture,barrels,fences}
export {buildings} from './buildings.mjs'
import {overlooks} from './terraces.mjs'
import {merchants} from './merchants.mjs'
import {residents} from './residents.mjs'
import {newcomers} from './newcomers.mjs'
import {frontiers} from './provinces.mjs'
import {settlements,place,local} from './atlas.mjs'

export const npcs=[
 {id:'orrin',name:'Keeper Orrin',role:'Bell keeper',x:-4.21,z:7.32,angle:.61,face:8,c:0,say:'When the great bell split, every shadow in the valley heard it. Listen.'},
 {id:'ness',name:'Nesta Reed',role:'Provisioner',...counter('fruit'),face:9,c:3,shop:['potion','focus','bread','linen','breeches','tide','satchel','saddle'],say:'Bread for the road, or a bigger bag to carry it in?'},
 {id:'tor',name:'Tor Copperhand',role:'Smith & outfitter',...workplace('tor'),face:10,c:0,station:'Smithing',shop:['grips','boots','mail','chausses','visor','jade','pack','lance','wand','bough','bow','knives','starter5','trident','starter6','maul'],say:'My forge is yours, if you bring your own copper.'},
 {id:'ama',name:'Mother Ama',role:'Apothecary',...workplace('ama'),face:11,c:2,station:'Alchemy',shop:['potion','focus','bud','lily'],say:'A leaf knows how to close a wound. We only have to ask.'},
 {id:'ida',name:'Ida Venn',role:'Hunt captain',x:2.41,z:-45.54,angle:-.81,face:16,c:3,say:'Wolves near the north road. Boars in the south. Mind your footing.'},
 {id:'lark',name:'Lark of the Ferry',role:'River warden',x:-60,z:6.17,angle:2.17,face:17,c:2,say:'We used to count our crossings by the sound of the bells.'},
 {id:'pim',name:'Pim Barley',role:'Miller & cook',...workplace('pim'),face:18,c:0,station:'Cooking',shop:['bread','fish','feast'],say:'Listen to the sails. Same creak as my knees.'},
 {id:'fenn',name:'Scholar Fenn',role:'Historian',...place('scholar'),face:19,c:1,say:'The Choir was built to keep one voice quiet. We have been singing the wrong song.'}
]
export const landmarks=[
 {id:'stone',name:'Cracked mile bell',x:9,z:-80.9},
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
npcs.push({id:'mira',name:'Mira Wren',role:'Cartographer',...counter('paper'),face:20,c:1,
 say:
 'The roads are marked in gold. Walk up to a waystone and listen to its note. After that it can always call you back.',shop:['tide','pack','atlas','focus'],station:''})
npcs.push({id:'sol',name:'Sol Merrin',role:'Stable master',...workplace('sol'),face:21,c:3,
 say:'A good horse can hear rain four valleys off. Mine can hear the lid come off the apple barrel.',shop:['saddle','bread','boots'],station:''})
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
for(const [id,name,c,face,say] of [
 ['auden','Sir Auden',0,30,'Sunwardens learn to take a blow. Our second lesson is how to give it back.'],
 ['sable','Sable Starling',1,31,'Time is easily folded. Getting the creases out takes practice.'],
 ['rowan','Rowan Softstep',2,32,'A good healer knows a hundred roots. A great one knows who needs them.'],
 ['linnet','Linnet Gale',3,33,'Loose an arrow into the wind. When it comes back, be somewhere else.'],
 ['pick','Pip Softlock',4,105,'The key to any lock is timing. And a tiny, tiny crowbar.'],
 ['foam','Ora Seawick',2,106,'I taught the tide for twenty years. Reeds turned out to be better listeners.'],
 ['rusk','Rusk Kilnborn',0,107,'A kiln and a sunrise want the same thing from you. Stand close and do not flinch.']
]){
 npcs.push({id,name,role:['Sunwarden','Weaver','Thornkeeper','Fletcher','Shadehand'][c]+' trainer',...workplace(id),face,c:[0,1,2,3,3][c],say,shop:[],station:'',trainer:c})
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
npcs.push({id:'hester',name:'Hester Hem',role:'Guild tailor',...workplace('hester'),face:52,c:1,
 say:'A stitch at dawn saves a very cold afternoon.',shop:['linen','homespun','trousers'],station:'Tailoring'})
npcs.push({id:'edwin',name:'Edwin Elm',role:'Joiner',...workplace('edwin'),face:53,c:3,
 say:'Follow the grain when you cut. It knows the way home.',shop:['bread','shoes'],station:'Woodworking'})
npcs.push({id:'beauregard',name:'Beau Brass',role:'Jewel setter',...workplace('beauregard'),face:54,c:0,
 say:'Bring me a stone and I can make the light stay in it.',shop:['jade','ingot'],station:'Jewelcrafting'})
npcs.push({id:'laurel',name:'Laurel Lace',role:'Tanner',...workplace('laurel'),face:55,c:2,
 say:'Strong leather, soft leather. I can even make you shoes that agree which way to go.',shop:['hide','grips'],station:'Leatherworking'})
keeper('orca','Captain Oriel','Ice pilot',...local('sleet',-5,6),116,0,
 'When the great whales sing, the ice answers. Last night it answered in my voice.', ['potion','feast','saddle'],'',1.8)
keeper('melt','Pella Wick','Lamplighter of the rookery',...local('firn',6,-5),117,2,
 'The light in the tower has no wick. Someone has to tell it a story every night.', ['potion','focus','thistle'],'',-.2)
npcs.push(...residents,...merchants,...newcomers)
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
landmarks.push(...overlooks,
 {id:'lychdoor',embedded:true,name:'The Lych Gate',...place('lychgate',-3.5,4.35),
  clue:'Over the arch: “Seven were buried so that one would sleep.” Tollgrave. Best with three to five heroes of level 5 and above. One may go alone.'},
 {id:'passage',embedded:true,name:'Punched ferry ticket',x:-38.125,z:-11.75,
  clue:'Twelve trips east. One passenger. The name is Thimble and the signature is a horseshoe.'},
 {id:'slippers',embedded:true,name:'Thimble’s hay rack',x:32.785,z:56.871,
  clue:'No fish scales in the hay. Just four enormous felt slippers, each neatly stamped LEFT.'}
)
landmarks.push(...frontiers.map(([id,name,x,z,form])=>({id,name,x,z,form})))
export const waystones=settlements.map(({id,x,z,name,stone})=>({
 id:'way_'+id,name,kind:id,x:x+stone[0],z:z+stone[1]
}))
export const lamps=[...bellLamps,[...local('penny',-6,6),1],[...local('penny',7,3),-1],[...local('rookery',-4,-7),1],[...local('rookery',7,1),-1],[...local('kettle',-6,5),1],[...local('kettle',7,-2),-1],[...local('moss',-5,-6),1],[...local('moss',6,6),-1]]
export const railSpacing=2.38
export function barrelShape(x,z){
 const scale=.9+.2*Math.sin(x*z)
 return {scale,h:.941*scale,w:.838*scale}
}
