import {workplace} from './bellhaven/residents.mjs'
// Anchors are in the same room space as the furniture, so turning a
// building or relocating a street also moves its occupants and workbenches.
import {rooms,localPoint} from './rooms.mjs'
export const residents=[]
function local(id,name,role,face,c,say,station='',shop=[]){
 const job=workplace(id)
 residents.push({id,name,role,...job,face,c,say,station,shop,mirror:rooms[job.room-1].use==='tavern'})
}
function resident(town,use,u,v,id,name,role,face,c,say,station='',shop=[]){
 const room=rooms.find(r=>r.town===town&&r.use===use)
 if(!room)throw Error('Missing home for '+id)
 const angle=room.q*Math.PI/2+Math.atan2(-u,room.d/2-v)
 residents.push({id,name,role,...localPoint(room,u,v),angle,face,c,say,station,shop,town,room:room.id,mirror:use==='tavern'})
}
resident('sleet','tavern',-1.42,.4,'runa','Runa Flint','The Last Match',114,1,
 'The second blanket is free. The first is mine.','Cooking',['bread','feast','potion','smokeeel'])
resident('firn','tavern',-1.42,.4,'berg','Berg Bright','The Dancing Auk',115,3,
 'I have a fire in every room. In the kitchen I have a pie in every fire.','Cooking',['bread','feast','stew','focus'])
resident('chord','tavern',-1.42,.4,'sopra','Sopra Crane','The Quiet Hour',111,1,
 'The bells here are on a strict diet. No iron after midnight.','Cooking',['bread','feast','potion','rubytart'])
resident('wren','tavern',-1.42,.4,'beech','Beech Rye','The Upright Log',112,2,
 'The tables are still growing. Change seats if a branch comes through.','Cooking',['stew','potion','lily','packet'])
resident('brass','tavern',-1.42,.4,'jarra','Jarra Plum','The Gilded Flask',113,3,
 'Tomorrow’s rain is on the house. Today’s is eight coppers a cup.','Cooking',['feast','potion','hotclaw','bread'])
local('min','Min Nutmeg','The Tin Cup',56,0,
 'If you need to put your feet up, stay a spell. Eight seconds indoors will get your second wind back.','Cooking',['bread','feast','potion','bud','fish'])
local('hollis','Hollis Finch','Keeper of small print',57,1,
 'If the guild puts a notice on my board, I pay the reward. Except the one about the moon. That was a dare.','',['atlas','paper','ink'])
resident('rose','court',-1.66,-4.24,'aurelia','Aurelia Vale','Duchess of the March',58,0,
 'They sit through my speeches with such perfect attention. The knights, too, until I discovered the empty armour.')
resident('rose','tavern',-3.23,.29,'bram','Bram Buttercup','The Rose & Riddle',59,0,
 'My sign used to say Rose and Crown. Then a peacock ran off with half of it.','Cooking',['bread','feast','rubytart','petalmist'])
resident('rose','foundry',-2.85,-.06,'tilly','Tilly Kiln','Armourer to the court',60,3,
 'Test a helmet by tapping the brow with your knuckles. Make sure to ask the other knight first.','Smithing',['ingot','iron','ore','horseshoe','bronzePin'])
resident('rose','library',-1.61,.19,'clovis','Clovis Parch','Master of heralds',61,1,
 'Three roses on a gold field means a cousin. Four roses means the gardener needs a holiday.','',['paper','atlas','board'])
resident('rose','tailor',-2.26,.66,'fray','Magnolia Fray','Court dressmaker',62,2,
 'The long trains are a safety measure. Nobody can sneak up on you and still keep a straight face.','Tailoring',['thread','wool','ribbon','linen'])
resident('arbor','tavern',-3.03,-.21,'cora','Cora Thrush','The Singing Stair',63,2,
 'A tune is worth a bowl of stew. If you play the pipes, the deal is off.','Cooking',['potion','stew','packet','lily'])
resident('arbor','woodshop',-1.83,-.63,'pip','Pip Whittle','Toy maker',64,3,
 'I mend the wooden birds. Real birds keep their own time, and they bite.','Woodworking',['board','oaklog','cog','polish'])
resident('arbor','apothecary',-1.61,.42,'fern','Fern Half-light','Dream tender',65,1,
 'When the old trees sleep, they dream they have feet. Tread softly or you might wake one.','Alchemy',['bud','lily','glowcap','focus','sap'])
resident('arbor','tailor',-1.31,-.34,'holly','Holly Hatch','Feather stitcher',66,2,
 'You can have your cloak drape beautifully, or you can have it fly. On a breezy day you can have both.','Tailoring',['boll','thread','leather','fletch'])
resident('silk','observatory',-1.78,-2.16,'nadim','Nadim Noon','Reader of shadows',67,1,
 'Most days have one noon. Someone has been adding more and collecting a full day’s water tax for each.')
resident('silk','tavern',-2.92,-.34,'rima','Rima Saffron','The Golden Fig',68,0,
 'A cup of cool water for anyone who walks in. Three if you came all the way from Lionglass.','Cooking',['candy','feast','potion','smokeeel'])
resident('silk','lapidary',-1.97,-.21,'adil','Adil Suncoin','Guild assayer',69,3,
 'My scales are very sensitive. The shadow of a rumour will tip them.','Jewelcrafting',['gold','silver','wire','polish'])
resident('silk','tailor',-1.87,.27,'sola','Sola Spindle','Carpet weaver',70,2,
 'The first thing I teach a flying carpet is how to land. Most of them learn.','Tailoring',['thread','silk','wool','hawser'])
resident('fox','tavern',-1.94,.39,'writ','Justice Writ','The Hung Jury',71,1,
 'Court is in session until the first tray of pies comes out. The jury can smell them already.','Cooking',['hotpie','bread','focus'])
resident('fox','woodshop',-1.35,-.28,'tap','Tap McGill','Cabinet maker',72,3,
 'The biggest cupboard I ever made held a whole council. Had to put a long handle on the inside.','Woodworking',['board','stave','oaklog'])
resident('lion','library',-1.4,.4,'nila','Nila Lacquer','Scene painter',73,1,
 'Set a painted sky beside a real one. You can always tell mine. I remember to put in the stars.','Alchemy',['bud','lily','ink','polish'])
resident('lion','tavern',-1.37,-.28,'orrie','Orrie Overtone','The Open Stage',74,3,
 'Stories go on after supper. All parts open. That includes the dragon.','Cooking',['potion','focus','hotclaw','bread'])
resident('reed','tavern',-2.47,.45,'fin','Finn Flotsam','The Brass Buoy',75,0,
 'I built a boat for every member of this band. Should have built one for the instruments as well.','Woodworking',['oaklog','board','hawser','fish','potion'])
resident('reed','kitchen',-1.28,-.38,'brine','Briny May','Soup adjudicator',76,2,
 'Stir clockwise for soup, widdershins for chowder. Never change directions mid-stew.','Cooking',['fish','bread','whiskercut','feast'])
resident('reed','woodshop',-1.32,-.22,'will','Will Wicker','Creel maker',77,3,
 'Pull at the reed and the river comes with it. Shake it well before weaving.','Leatherworking',['hide','leather','thread'])


// Hearths on the old roads. Each buys travellers' wares and carries a
// dish tied to a nearby resource. The coordinates stay on the bar side.
resident('cross','tavern',-1.42,.37,'beck','Beck Mead','The Lost Spoon',96,0,
 'My bees work all summer. Every winter, I put a little dish of honey by the hive. I know they’ve got their own. It’s polite.','Cooking',['bread','toffee','potion','bud'])
resident('marsh','tavern',-1.31,-.34,'etna','Etna Clove','The Crooked Eel',97,3,
 'You can pay me for a dry room or take a free room with a frog. Same room. Costs extra to get him out.','Cooking',['potion','focus','whiskercut','eel'])
resident('frost','tavern',-1.37,.39,'burl','Burl Frostbeard','The Three Mittens',98,1,
 'The third mitten is for whoever has to go out and chip the first two off the door.','Cooking',['potion','focus','icehorn','stew'])
resident('lantern','tavern',-1.53,.39,'mist','Misty Haddock','The Guiding Wick',99,2,
 'The ships use the kitchen window as a lighthouse. If you wonder why the pies are burnt, there was fog on the water.','Cooking',['bread','focus','fish','shorebite'])
resident('tide','tavern',-1.65,-.27,'sloop','Hector Sloop','The Dry Oar',100,3,
 'The menu changes with the tide. So do the table numbers. Sit tight and I’ll bring you a hook.','Cooking',['potion','focus','jellymold','catfish'])
resident('veil','tavern',-1.41,.4,'whit','Whit Willow','The Sleeping Bell',101,1,
 'If you wake up remembering someone else’s childhood, that’s room three. Please leave the memories with me on your way out.','Cooking',['potion','petalmist','packet','glowcap'])
resident('penny','tavern',-1.28,-.38,'dorrit','Dorrit Waddle','The Empty Nest',102,2,
 'The mayor once tried to outlaw roast goose. The bill passed. Then he ate the bill.','Cooking',['bread','focus','toffee','haunch'])
resident('kettle','tavern',-1.53,.32,'moira','Moira Cinder','The Spitting Kettle',103,0,
 'Soup is free if you can carry it to your table without spilling a drop. I’m afraid the bowls are round underneath.','Cooking',['potion','stew','hotclaw','bread'])
resident('moss','tavern',-1.29,-.33,'bobbin','Basil Bobbin','The Unravelling Hem',104,1,
 'I used to hang curtains. The local moths used to have seconds. Now we both have shutters.','Cooking',['focus','potion','rubytart','lily'])
