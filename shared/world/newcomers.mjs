// The people who run what stands between the houses: barns, kilns, chapels,
// mines and vineyards. Everyone works beside their own building, so moving
// a barn also moves its farmer.
import {outbuildings,works} from './outbuildings.mjs'
import {localPoint,footprint,overlaps} from './plan.mjs'
export const newcomers=[]
// The first of the numbered faces in tools/art/models/people/newcomers.mjs.
const first=126
function worker(town,kind,u,v,id,name,role,c,say,shop=[],turn=0,nth=0){
 const home=outbuildings.filter(b=>b.kind===kind&&b.spot===town)[nth]
 if(!home)throw Error('No '+kind+' in '+town+' for '+id)
 const walls=works[kind].parts.map(([x,z,w,d,,,q=0])=>{const p=localPoint(home,x,z);return footprint(p.x,p.z,home.q+q,w,d)})
 // One step further from the wall until there is room for the elbows.
 let at
 for(let step=0;step<12;step++){
  at=localPoint(home,u,home.d/2+v+step*.15)
  if(!walls.some(p=>overlaps(p,at.x,at.z,.88)))break
 }
 newcomers.push({id,name,role,x:Math.round(at.x*100)/100,z:Math.round(at.z*100)/100,angle:home.q*Math.PI/2+turn,face:first+newcomers.length,c,say,shop,station:''})
}
// Bellhaven's back yards.
worker('haven','barn',-3.4,1.1,'harrow','Dell Harrow','Cowherd',0,
 'The brown one is called Duchess. The Duchess is called Aurelia. Mix them up at your own risk.',[],.3)
worker('haven','coop',1.5,1.2,'posy','Posy Quill','Hen keeper',2,
 'That rooster has crowed at the wrong hour every day for a year. I have started to suspect the sun.',[],-.3)
worker('haven','cartshed',-2.6,1.4,'spoke','Otto Spoke','Wheelwright',3,
 'A round wheel is easy. A wheel that stays round is a career.',[],.2)
worker('haven','dovecote',-1.6,1.1,'dovery','Wim Dovery','Pigeon fancier',1,
 'The post has geese and crabs to deal with. My pigeons have only ever lost one letter, and it was a bill.',[],-.2)
// Honeycross to the Strand.
worker('cross','barn',-3.6,1.2,'haywain','Marta Haywain','Farmer',0,
 'If you hear humming in the hay, back out slowly. The bees think it is a very large flower.',['bread','feast'],.3)
worker('cross','granary',1.5,1.3,'sheaf','Tully Sheaf','Grain counter',1,
 'Nine hundred and four thousand, two hundred and… oh, for pity’s sake.',[],-.2)
worker('marsh','hull',-2.4,1.2,'keel','Greta Keel','Shipwright',0,
 'Everybody asks why I build ships in a bog. Nobody asks where the bog will be in ten years.',[],.3)
worker('marsh','smokehouse',1.4,.9,'smolt','Gert Smolt','Eel smoker',2,
 'You get used to the smell. Then the smell gets used to you, and the cats start following.',['smokeeel','fish'],-.2)
worker('frost','stave',-2.7,1.1,'halvard','Brother Halvard','Bell ringer',1,
 'We ring at dawn to wake the living. We ring at dusk to make sure everybody else is still asleep.',[],.2)
worker('frost','guardpost',1.2,1,'sigrid','Sigrid Palewatch','Gate guard',3,
 'Bears to the north, ogres past the gate. If it is taller than the lamp post, do not wave at it.',[],-.2)
worker('kiln','bottlekiln',-1.4,1.3,'cinna','Cinna Rook','Kiln stoker',0,
 'Never let the fire go out. The last stoker did, and the sulk lasted until spring. The fire’s sulk, I mean.',[],.2)
worker('kiln','glassrack',1.2,1.1,'prism','Lio Prism','Glass painter',1,
 'Red is gold, blue is cobalt, and green is what happens when the apprentice cleans the pot.',[],-.2)
worker('lantern','boathouse',-1.9,1.2,'tiller','Nan Tiller','Boat mender',3,
 'I patch them, I tar them, I tell them to stay off the rocks. Do boats listen? They do not.',['hawser','board'],.2)
worker('lantern','lampwall',2.4,1,'larsen','Wick Larsen','Lamp trimmer',2,
 'Forty lamps and one ladder. By the time I have lit the last, the first wants its breakfast.',[],-.2)
worker('tide','oysterhouse',-2,1.1,'shuck','Shuck Marlow','Oysterer',0,
 'Three pearls this year. Two of them were buttons.',['fish','feast'],.3)
worker('tide','windpump',1.6,1.1,'pennant','Gale Pennant','Pump keeper',3,
 'She drinks when the wind blows from the east. On still days I climb up and flap a blanket.',[],-.2)
// Woods and marches.
worker('veil','moonwell',-2.4,1,'selene','Selene Drift','Well tender',2,
 'Do not drop a coin in it. Last week it dropped one back.',[],.2)
worker('veil','burrow',1.7,1,'bracken','Bracken Lowdoor','Mushroomer',2,
 'Red cap, white spots, do not eat. White cap, red spots, do not argue with it.',['glowcap','sap'],-.3)
worker('crown','salthouse',-1.8,1.1,'corwin','Corwin Brine','Salt boiler',0,
 'Boil a bucket of sea and you get a spoon of salt. Boil the whole sea and you get a letter from the harbour master.',[],.2)
worker('crown','saltpan',1.3,1,'rakewell','Dilly Rakewell','Salt raker',3,
 'The gulls bring me shells and I bring them crusts. It is the only honest trade on this coast.',[],-.2)
worker('penny','goosepalace',-1.9,1.2,'down','Sir Percival Down','Steward to the geese',1,
 'Their worships receive petitioners between grain and nap. You have missed grain.',[],.2)
worker('penny','moothall',2.1,1.1,'usher','Agnes Ledger','Council usher',1,
 'The motion to replace the mayor with the other goose failed by a single feather.',[],-.2)
worker('rookery','aviary',-1.7,1.1,'tansy','Tansy Perch','Bird doctor',2,
 'I set a wing on Monday. On Tuesday he brought me a silver spoon. It has my neighbour’s initials on it.',[],.2)
worker('rookery','flightdeck',1.6,1.1,'kestrel','Kestrel Moor','Launch master',3,
 'Lean into the wind, count to three and jump. The bird does the jumping, mind. Come away from the edge.',[],-.2)
worker('kettle','kettlehouse',-1.9,1.2,'cauldwell','Gorm Cauldwell','Soup marshal',0,
 'The pot has not been empty since my grandfather’s day. There is a boot in there somewhere, and we are proud of it.',['stew','feast'],.2)
worker('moss','capcottage',-1.9,1.1,'morel','Morel Damp','Spore sitter',2,
 'Hush. They grow better if you gossip about the other mushrooms.',[],.2)
worker('moss','silkrack',1.4,1,'ivy','Ivy Threadgill','Moth wrangler',1,
 'They eat wool, they spin silk and they land on anybody holding a lamp. You will want to put that out.',['thread','silk'],-.2)
// Crownfast, Thornweald and Sunsilk.
worker('rose','chapel',-2.5,1.1,'celandine','Mother Celandine','Chaplain',2,
 'Light a candle for whomever you miss. The ones who miss you have already lit theirs.',[],.2)
worker('rose','stables',2.6,1.1,'fetlock','Hobb Fetlock','Groom',3,
 'I talk to the horses because they never repeat it. The peacocks repeat everything.',['saddle','horseshoe'],-.2)
worker('rose','guardpost',-.6,2,'odile','Ser Odile Thorne','Rose guard',0,
 'The empty armour takes the night watch. It has never once fallen asleep.',[],.2)
worker('arbor','rootlodge',-1.5,1.1,'elowen','Elowen Barkley','Root listener',2,
 'Put your ear to the floor. That is the forest, turning over in bed.',[],.2)
worker('arbor','owlpost',1.3,1,'hoot','Barnabas Hoot','Night postman',3,
 'The day post has roads. We have owls. Ask yourself which of us arrives with dry letters.',[],-.2)
worker('silk','caravanserai',-2.4,1.2,'zahra','Zahra Longroad','Caravan master',1,
 'Forty days across the sand and the goats have voted me out twice. I still have the water, so we carry on.',['caravan','candy','wool'],.2)
worker('silk','windtower',1.5,1.1,'idris','Idris Hallam','Wind catcher',0,
 'I catch it at the top and let it go at the bottom. By then it has forgotten how hot it was.',[],-.2)
// Foxrun to Northlight.
worker('fox','lodge',1.9,1.3,'juniper','Juniper Swift','Trail guide',3,
 'Every path here goes somewhere. Some of them just take their time deciding where.',['atlas'],.2)
worker('fox','burrow',1.6,1,'digby','Digby Clay','Well digger',0,
 'Four wells, one cellar and a fox’s front hall. I apologised. She kept the shovel.',[],-.2)
worker('lion','sunshrine',-1.8,1.1,'amal','Amal Firstlight','Reader of mornings',1,
 'The glass lions face east for a reason. At sunrise you will hear them purr.',[],.2)
worker('reed','pilehouse',-1.9,1,'heron','Heron Shallow','Reed cutter',2,
 'The water comes up, we raise the floor. One day we shall meet the ceiling, and then we shall have a boat.',[],.2)
worker('chord','cloister',-1.9,1.2,'quaver','Sister Quaver','Novice mistress',2,
 'Our novices take a vow of silence. It lasts until the first cold bath.',[],.2)
worker('chord','cell',1.2,1,'rest','Brother Rest','Hermit',1,
 'I came here to be alone with my thoughts. We are no longer on speaking terms.',[],-.2)
worker('wren','sawmill',1.6,1.3,'rowe','Axel Rowe','Sawyer',0,
 'Measure twice, cut once, count your fingers. In that order.',['board','stave'],.2)
worker('wren','clamp',-1.5,1.2,'moll','Sooty Moll','Charcoal burner',3,
 'It has to smoulder for a week without a single flame. So do I, most weeks.',[],-.2)
worker('brass','pumphouse',-2.2,1.1,'valve','Tessa Valve','Pump engineer',0,
 'Clockwise to open. Anticlockwise to explain to the whole village why there is a fountain in the bakery.',['cog'],.2)
worker('sleet','whalehall',-2.4,1.2,'harpe','Ingrid Harpe','Storyteller',2,
 'Sit down, take a fur. This one begins with a whale and ends with a wedding. Same guest of honour.',[],.2)
worker('sleet','iceden',1.7,1,'tuk','Tuk Longline','Ice fisher',3,
 'The trick is patience. The other trick is a second pair of trousers.',['fish','smokeeel'],-.2)
worker('firn','roost',-1.5,1,'pell','Pell Downing','Auk counter',1,
 'They all look the same to you? Good. Then you can explain it to number forty-one.',[],.2)
// Out in the country.
worker('farmstead','barn',-3.4,1.2,'fallowes','Rufus Fallowes','Farmer',0,
 'The scarecrow and I take turns. He does the mornings. He is better at mornings.',['bread','feast','wool'],.3)
worker('vineyard','winepress',-1.5,1.2,'must','Vittoria Must','Vintner',1,
 'The best year was the one with the hailstorm. We drank the windows, too.',['rubytart','potion'],.2)
worker('lumbercamp','logdeck',1.9,1.3,'sten','Big Sten','Forester',3,
 'I ask each tree before I start. So far they have all said nothing, and I take that as a yes.',['oaklog','board'],-.2)
// A small camp in front of a very old door.
worker('lychgate','lychgate',3.5,-8.7,'sabeth','Sabeth Crane','Lychwarden',1,
 'My family keeps the lamps at this door. Nobody ever told us what happens when one goes out.',[],-.42)
worker('lychgate','lychgate',4.7,-2.5,'corbin','Corbin Tull','Gravedigger',0,
 'Two coffins for today. The third one is a spare. How tall did you say you were?',['potion','focus','feast'],-.75)
