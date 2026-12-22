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
 [[-21,3,7],[-59,3,12],[-62,3],[-77,-8],[-121,12],[-143,-9],[-154,-35,16]])
route('lash','Pip Pike','Rookery post',40,
 'Pier to plaza in under a day, even with a crab on each ankle. Off to the Rookery? Take the little road south of Ember Rise.',
 'claw',['bread','potion','fish','feast'],
 [[11,3,5],[29,3],[51,8],[54,25],[51,31,9],[54,59],[82,61],[98,50,18]])
route('oak','Willa Rush','Redfen post',41,
 'Every envelope to the March comes back damp. We’ve gone through eleven stamps and three perfectly good frogs.',
 'hide',['bud','focus','potion','caravan'],
 [[-190,12,16],[-195,-29],[-172,-67,6],[-190,-103],[-190,-148],[-197,-165],[-210,-170,15]])
route('snowcap','Crimp Copper','Kettletop post',42,
 'The archivists order soup by mail. By the time I get there I can post it through the letterbox in slices.',
 'horn',['bread','potion','focus','ingot'],
 [[20,-202,14],[72,-181],[90,-214,7],[80,-252,22]])
route('leaf','Fern Ashtray','Mosswake post',43,
 'At Mosswake they put the return address on the inside. Otherwise the moths eat it before I see where I’m going.',
 'silk',['lily','sap','potion','focus'],
 [[0,175,21],[-21,176],[-95,176],[-129,165,8],[-198,176,15],[-198,150],[-203,143],[-246,139],[-280,147,21]])
route('slagmail','Ashby Tongs','Cinder post',44,
 'I carry the letters between Cinder Scar and Lantern Strand. The glasswrights seal theirs while the wax is still thinking it over.',
 'amber',['focus','potion','ingot','feast'],
 [[219,-203,16],[209,-170],[211,-155],[217,-141],[193,-107],[213,-75,9],[204,-36],[229,-24],[229,12,13]])
route('saltmail','Briny Pate','Crown post',45,
 'If a parcel ticks, keep it upright. If it sings, take it straight to Gull Point. If it does both, it’s for me.',
 'fish',['lily','bread','focus','potion'],
 [[22,265,14],[84,265],[107,268],[126,268],[139,268],[184,268],[198,259,7],[214,260],[230,268],[230,240],[214,210],[230,175,16]])


// The provincial post trades local cooking for supplies from the road.
// The final stops take the carrier into each settlement and back out.
route('rosette','Lottie Larksong','Rosemarch post',90,
 'Her Grace left a note asking me to return all unsolicited plumes. By Friday. Have you ever tried to find a peacock’s return address?',
 'plume',['potion','focus','rubytart','bread'],
 [[67,-298,17],[46,-315],[34,-346],[55,-369,8],[49,-388],[49,-446,13],[49,-458,26]])
route('bogletter','Ivo Inkcap','Thornweald post',91,
 'I was promised a shortcut through a tree. Three flights of stairs, one squirrel and a spectacular view later, I’m on the same road.',
 'glowcap',['focus','potion','nectar','packet'],
 [[-254,-186,18],[-286,-171],[-316,-131],[-365,-131,9],[-394,-112],[-446,-112,23],[-446,-72,8]])
route('sundrop','Orla Saffron','Sunsilk post',92,
 'The sun is fierce past the gate. If my seal turns to soup, tell the vizier his letter was signed by a very handsome thumb.',
 'sunpetal',['potion','solcake','focus','biteproof'],
 [[274,-49,17],[318,-34],[348,-61,9],[386,-23],[405,-6],[445,-6,23],[482,-6,12]])
route('sockbag','Keats Widders','Foxrun post',93,
 'The mayor steals one sock from every delivery. I tried padding the sacks with spare ones. He sent a thank-you note and took the sacks.',
 'brush',['potion','focus','hotpie','cedar'],
 [[-249,265,14],[-288,291],[-332,335,11],[-409,335,27],[-446,335],[-485,371,14]])
route('playbill','Penny Prompt','Lionglass post',94,
 'The whole town thinks I’m the leading lady. I deliver her lines every morning. She takes them out of the envelope and gets all the clapping.',
 'carapace',['potion','focus','gourd','quartz'],
 [[262,276,12],[291,277],[316,260,8],[364,279],[379,326],[399,332],[416,336,19],[416,365,8]])
route('seapost','Old Fin Bracket','Reedwake post',95,
 'I know that otter stole our post horn. Every sunrise there’s a short fanfare and a man drops his tea into the sea.',
 'craw',['potion','focus','smokeeel','floaters'],
 [[22,265,15],[46,301],[30,330],[0,347,10],[-17,394],[16,418],[16,441,19],[66,441,13]])
