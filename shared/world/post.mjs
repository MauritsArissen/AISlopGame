import {routes} from './routes.mjs'

// A courier follows every bend of the actual road. A pause at the first
// crossroads gives travellers a chance to trade without chasing the post.
function journey(road,first,stop,last){
 const path=routes[road]
 return path.map(([x,z],i)=>i===0?[x,z,first]:i===path.length-1?[x,z,last]:
  i===(road==='wax'?1:Math.floor(path.length/2))?[x,z,stop]:[x,z])
}
// Stops are [east, south, wait in seconds]. The post walks back down
// each road after the last delivery. These routes never consume a spawn.
export const couriers=[]
function route(id,name,role,face,say,order,shop,stops){
 const [[x,z]]=stops
 couriers.push({id,name,role,face,c:3,say,order,shop,x,z,stops})
}
route('wax','Dot Quicksock','Pennywick post',39,
 'A goose signed for the mail yesterday. Today they want the mail back. Do you know how long a goose takes to digest a pardon?',
 'fang',['bread','focus','potion','atlas'],
 journey('wax',7,12,16))
route('lash','Pip Pike','Rookery post',40,
 'Pier to plaza in under a day, even with a crab on each ankle. Off to the Rookery? Take the little road south of Ember Rise.',
 'claw',['bread','potion','fish','feast'],
 journey('post',5,9,18))
route('oak','Willa Rush','Redfen post',41,
 'Every envelope to the March comes back damp. We’ve gone through eleven stamps and three perfectly good frogs.',
 'hide',['bud','focus','potion','caravan'],
 journey('redfen',16,6,15))
route('snowcap','Crimp Copper','Kettletop post',42,
 'The archivists order soup by mail. By the time I get there I can post it through the letterbox in slices.',
 'horn',['bread','potion','focus','ingot'],
 journey('ink',14,7,22))
route('leaf','Fern Ashtray','Mosswake post',43,
 'At Mosswake they put the return address on the inside. Otherwise the moths eat it before I see where I’m going.',
 'silk',['lily','sap','potion','focus'],
 journey('lowwood',21,8,21))
route('slagmail','Ashby Tongs','Cinder post',44,
 'I carry the letters between the Glassworks and Cinder Post. The glasswrights seal theirs while the wax is still thinking it over.',
 'amber',['focus','potion','ingot','feast'],
 journey('flues',16,9,13))
route('saltmail','Briny Pate','Crown post',45,
 'If a parcel ticks, keep it upright. If it sings, take it straight to Gull Point. If it does both, it’s for me.',
 'fish',['lily','bread','focus','potion'],
 journey('southloop',14,7,16))


// The provincial post trades local cooking for supplies from the road.
// The final stops take the carrier into each settlement and back out.
route('rosette','Lottie Larksong','Rosemarch post',90,
 'Her Grace left a note asking me to return all unsolicited plumes. By Friday. Have you ever tried to find a peacock’s return address?',
 'plume',['potion','focus','rubytart','bread'],
 journey('court',17,8,26))
route('bogletter','Ivo Inkcap','Thornweald post',91,
 'I was promised a shortcut through a tree. Three flights of stairs, one squirrel and a spectacular view later, I’m on the same road.',
 'glowcap',['focus','potion','nectar','packet'],
 journey('trunk',18,9,8))
route('sundrop','Orla Saffron','Sunsilk post',92,
 'The sun is fierce past the gate. If my seal turns to soup, tell the vizier his letter was signed by a very handsome thumb.',
 'sunpetal',['potion','solcake','focus','biteproof'],
 journey('brass',17,9,12))
route('sockbag','Keats Widders','Foxrun post',93,
 'The mayor steals one sock from every delivery. I tried padding the sacks with spare ones. He sent a thank-you note and took the sacks.',
 'brush',['potion','focus','hotpie','cedar'],
 journey('staghorn',14,11,14))
route('playbill','Penny Prompt','Lionglass post',94,
 'The whole town thinks I’m the leading lady. I deliver her lines every morning. She takes them out of the envelope and gets all the clapping.',
 'carapace',['potion','focus','gourd','quartz'],
 journey('sunset',12,8,8))
route('seapost','Old Fin Bracket','Reedwake post',95,
 'I know that otter stole our post horn. Every sunrise there’s a short fanfare and a man drops his tea into the sea.',
 'craw',['potion','focus','smokeeel','floaters'],
 journey('kipper',15,10,13))
