// Each line starts in the previous speaker's hands. Branches may be
// picked up independently so friends reaching a new town can start together.
export function provinceStories(quest){
 function line(chain,speaker,level){
  let previous=null
  return (id,title,to,story,objectives,xp,coin,gift,end)=>{
   quest(id,title,chain,speaker,to,previous,story,objectives,xp,coin,gift,end,level)
   previous=id
   speaker=to
  }
 }
 const take=(id,n=1)=>['collect',id,n]
 const search=id=>['search',id,1]
 const make=(id,n=1)=>['craft',id,n]
 const gather=(id,n=1)=>['gather',id,n]
 const talk=id=>['talk',id,1]
 const hunt=(id,n)=>['kill',id,n]

 const rest=line('One Minute of Silence','clovis',11)
 rest('vesperloan','A Borrowed Minute','alto',
  'Every evening the abbey bell swallows one minute. Yesterday my tea went from too hot to cold without ever being tea. Take the west gate of Crownfast and turn north to Highchord.',
  [talk('alto')],421,82,'feast','We are missing sixty seconds. The courser chicks have learned to sing them.')
 rest('vesperchoir','Six O’Clock, Again','sopra',
  'Drive the vesper coursers away from the abbey. When their throats glow, step behind them. They cannot see past the ends of their beaks.',
  [hunt('chough',4)],681,141,'rubytart','I heard the kettle whistle for the first time in a year. Where did the second half of the note go?')
 rest('vesperwax','A Candle With Legs','alto',
  'A stag came in here with a lit candle between its antlers and ordered a room. Worse, it paid with the missing half of my whistle. Track its herd to the southwest, near the Briar Chapel.',
  [hunt('lanternhart',4)],827,177,'knuckle','Each antler is an organ pipe. The choir has taken refuge in the old chapel.')
 rest('vesperend','The Last Rest','clovis',
  'Beyond the western lake lies a bell without a tower. Listen there and put an end to the Unringing. Then tell Clovis that for one minute he may do precisely as he pleases.',
  [['visit','choirglass',1],hunt('vespers',1)],1632,363,'roseheart','I spent it drinking tea with my sister. I had forgotten how long a minute could be.')

 const grove=line('The Forest Has Teeth','fern',12)
 grove('ache','A Very Large Patient','mossbell',
  'A tree walked through the garden last night, moaning. Follow the road northwest of Thornweald into Wrenwood and ask Nella how to check a tree for cavities.',
  [talk('mossbell')],457,113,'stew','First, get it to open its mouth. Then find a ladder.')
 grove('brushes','The Brush Thieves','beech',
  'Thimbletails stole my last four brushes. They hide in the cutbanks outside town. When one kicks up a circle of frost, stay close to its nose.',
  [hunt('whisk',4)],760,148,'focus','A tree just sneezed outside. Three families of squirrels would like an apology.')
 grove('rootcanal','Root Canal','mossbell',
  'It is the velvet widows. They laid their eggs under the bark by the south crossing. Clear out a clutch before another brood hatches.',
  [hunt('widow',5)],976,218,'amethyst','That explains the pain. The largest tree has already torn up its roots and fled to the southern headland.')
 grove('rootcrown','Open Wide','fern',
  'Find the old heart on the far south shore and free Harrow from the infestation. Jump over the shock when his roots burst from the ground.',
  [['visit','weft',1],hunt('rootsong',1)],1967,436,'eves','Harrow is standing still again. I have sent the bill to his woodpecker.')

 const well=line('The Price of Rain','nadim',14)
 well('dryday','Rain on Credit','attar',
  'The Brass Well has been sending rain up into the clouds. Head east out of Sunsilk to the well and ask Attar to check the plumbing.',
  [talk('attar')],541,124,'feast','The plumbing is fine. It appears the clouds have a better credit rating than we do.')
 well('hotheads','The Smoking Sand','jarra',
  'Coalglass asps warm their eggs on the pipes. Clear them away. When they spread their hoods, slip behind the fan of sparks.',
  [hunt('emberasp',5)],931,241,'hotclaw','You can hear the water now, under the sand. It is running north.')
 well('bronzetax','With Interest','attar',
  'The porters carry each drop north on their backs. Stop a few on the road to the heights. Mind the rivets when their shells split open.',
  [hunt('bronzeax',5)],1289,314,'aureole','The king has been gone a thousand years. His debt collector is still thirsty.')
 well('hourhand','The Last Drop','nadim',
  'Follow the toll road north to the footprint in the high desert. Defeat the Thirst of Kings. Its last breath comes twice. Wait for the second before coming back.',
  [['visit','diadem',1],hunt('hourglass',1)],2470,527,'ouroband','It rained for twelve minutes. Small children stood outside with their mouths open. No one sent an invoice.')

 const inn=line('Breakfast for a Giant','min',1)
 inn('tablecloth','Eight Seats for One','hester',
  'A giant has booked breakfast. I put eight tables together. Could you pick some cotton and spin thread with Hester? We need a tablecloth.',
  [gather('boll'),make('thread')],68,12,'bread','Min has sewn the tables together. Good. Saves me the trouble.')
 inn('bigseat','Please Take a Seat','edwin',
  'Nobody thought about the chair. Cut a Honeyleaf log and saw it into boards with Edwin. Ask him what he thinks about the legs.',
  [gather('oaklog'),make('board')],74,14,'ingot','Six legs if he stays for tea. Eight if he likes the cake.')
 inn('chairpin','A Very Long Fork','tor',
  'I can make the fork. I need a new chisel. Take some oak to Tor and use the bronze I gave you for a Bell Bronze Chisel.',
  [make('bronzePin')],87,17,'hide','It took two of us to put the fork down.')
 inn('placemat','The Small Print','hollis',
  'The place mat needs to survive the fork. Hunt a boar for another pelt and cure leather with Laurel. Hollis has the booking details.',
  [hunt('boar',1),make('leather')],90,18,'fish','Under the signature, look. “Giant” is in the box marked Appetite.')
 inn('hungryman','One of Everything','min',
  'He is outside, and he barely reaches the door handle. Pick a bud and use the kitchen at the Tin Cup to cook him a feast.',
  [gather('bud'),make('feast')],107,19,'postbag','Clean plate. Clean table. Come to think of it, where IS the table?')

 const board=line('Odd Jobs','hollis',2)
 board('squint','Dangerous Work','beauregard',
  'The print on my bounty posters keeps getting smaller. Beau says he can help. Find some silver and draw fine wire for him.',
  [gather('silver'),make('wire')],84,16,'bud','These frames will suit him beautifully. Shall we put glass in them?')
 board('muddle','An Honest Reflection','hollis',
  'There. A fine new pair of spectacles. Polish them with a little Fiddlehead Polish from an alchemy bench before you go.',
  [make('polish'),talk('hollis')],106,21,'valehead','Oh. “Reward for removal of a mouse.” We sent that poor knight up a mountain.')

 const tide=line('The Drowned Orchestra','kit',7)
 tide('lifering','Women and Cellos First','fin',
  'Our band went down off Southwatch. Every soul got ashore. Would you fetch the life ring and see if the green light is still on at the beacon?',
  [take('buoy'),search('stormlamp')],291,45,'smokeeel','That ring saved my life. It was around the pudding. I followed it in.')
 tide('downbeat','Three Beats to the Bar','brine',
  'Our drummer is now the soup judge. She was playing spoons the night we sank. A fiddler made off with the one she used for solos.',
  [take('ladle'),hunt('fiddler',2)],304,61,'hotclaw','Listen. Tap, tap, splosh. Brings it all back.')
 tide('airs','Airs and Graces','fin',
  'A saltbound sailor is playing our concertina out on the coast. I know because half the chorus is still under my seat.',
  [take('squeezebox')],316,69,'creel','Both halves, at last. You put your thumbs through here and try to remember what air is.')
 tide('shipwreck','Little Ship, Big Trouble','will',
  'Mother-of-Pearl has been carrying our whole wreck around in her paws. Take it back, stopper and all. Will can get the crew out.',
  [take('flagship'),search('fogcall')],604,109,'shellsong','I blew that conch over the bottle. Twelve little boats came out. We have our harbour back.')
 tide('curtain','The Encore','kit',
  'There is a thin line between a fishing net and a safety curtain. Make a braided hawser for the top edge and get Kit to raise it.',
  [make('hawser'),talk('kit')],227,42,'seafoam','The audience stood up! Mostly to get out of the way. We are counting it.')

 const court=line('The Counterfeit Court','rosamund',11)
 court('banner','A Standard of Dishonour','clovis',
  'Someone led the royal hunt through the queen’s orchard last night. Cut the streamers free of the hinds and show Clovis.',
  [take('standard',3)],478,86,'petalmist','The thread is red on both sides. A real banner is white on the back. Who paid for all that dye?')
 court('horncall','The Hunt in Hush','aurelia',
  'Our bugler swears he made no sound. Fetch his horn from the redstags. Ask the duchess why she called the hunt.',
  [take('bugle'),hunt('vixen',3)],502,94,'rosenhands','I was playing chess with my sister at the chapel. She has been missing since I called check.')
 court('whiteknight','Knight Takes Hart','tilly',
  'Old Twelve-Tines scattered the chessmen at the Briar Chapel. Settle him, then look for my knight. It carries a message beneath the saddle.',
  [hunt('roe',1),search('knight')],716,143,'knuckle','Two words. “Play along.” That is her writing, right down to the little loops.')
 court('forked','Blunt Instruments','fray',
  'The peacocks have been drilling with our lances. Pull a pair of bolts from the favoured ones, then deal with the heralds.',
  [take('redshafts',2),hunt('plume',4)],570,108,'rosenpants','These are stage arrows. The last person to order a full stage wardrobe was the duchess’s sister.')
 court('footwork','If the Shoe Fits','bram',
  'A fox took her left slipper. You might see it glinting under a hedge. Ask Bram who is dancing in its partner.',
  [take('slipper'),gather('rose',2)],425,91,'rubytart','It is a bird. It is six feet tall. It has ordered a bowl of grain and the surrender of the crown.')
 court('ransom','Check in Six','aurelia',
  'The Crimson Pretender holds the rose key. Recover it and search the last rose inside Crownfast. There should be a pearl in the box.',
  [take('rosekey'),search('pearldowry')],891,165,'roseheart','My sister is in the garden, teaching the birds chess. She has taken my knight, my court and most of my afternoon. I resign.')

 const law=line('Paws for Appeal','velvet',12)
 law('subpoena','All Rise, Sit, Stay','writ',
  'The foxes want to sue Foxrun for using their name. Check the stolen sewing basket for the gavel and bring the judge his wig.',
  [search('gavel'),take('peruke')],476,94,'hotpie','You may sit. You may also have a biscuit. The first six rows may stop wagging.')
 law('exhibit','The Case for the Defence','tap',
  'Somebody offered the jury sardines. Find the tins before they eat the evidence. Tap made the jury box. Ask if it can be locked.',
  [take('sardines',2)],548,109,'bristle','It locks. They dug underneath.')
 law('witness','Character Witness','velvet',
  'A little purple mouse was here when it happened. The thieves carried her off into the trees. She will need a few stitches.',
  [take('ragmouse'),make('thread')],491,97,'leafbag','Madam Squeaker has identified the culprit. Squeak once for yes. There, you heard it.')
 law('verdict','In His Own Paw','writ',
  'Get the collar of office off His Worship Socks. Its tag opens the false bottom of the sewing basket. We need the original town seal.',
  [take('redcollar'),search('pawseal')],885,173,'seer','The charter says “Fox may run.” They may. Case dismissed.')
 law('damages','Reasonable Damages','velvet',
  'I award each party costs of one bone. Could you make some bone needles instead? The court wig has given birth to a second wig.',
  [make('needle')],363,79,'tear','They both fit. I suppose that makes me a barrister.')

 const wood=line('A Lullaby for an Oak','marlow',12)
 wood('birdclock','The Half-Past Bird','pip',
  'The big tree has been holding its breath since our clock stopped. Fetch Pip’s cuckoo. It flew into the antlers of a mossmantle hart.',
  [take('cuckoo')],569,95,'owl','The last time it sang, my daughter was learning to whistle. I used to hear them trying to get in tune.')
 wood('reeds','A Note Beneath Water','cora',
  'She made this flute from glass reeds. The vine adders know where she dropped it. Cora at the Singing Stair will remember her song.',
  [take('reedpipe'),gather('glowcap',2)],631,113,'verdant','I can still hear it. The tune went up when the wind blew south.')
 wood('paperboat','Between Two Shores','fern',
  'Take the winged seeds from a nettleback and find the little boat on the Pool of the Dreamer. The name inside will tell you who sent it.',
  [take('wings',3),search('foldboat')],668,115,'eves','Pip. The boat carried her father’s name to the far bank. She was scared he would forget her.')
 wood('echoes','What the Fox Remembers','pip',
  'The old harp was lost to the moonlit foxes. Return the harp and fit it with a fine silver string. Pip will know the first few notes.',
  [take('boneharp'),make('wire')],580,98,'quicksilver','She always played it twice. The second time I forgot to listen. I was too busy watching her hands.')
 wood('oaksleep','One More Time','marlow',
  'The First Hart guards a key under his tongue. Take it to the oldest knot. Our tree keeps the sounds it loves in little beads of amber.',
  [take('rootkey'),search('sleepmoth')],1035,206,'moontear','Hear the high note at the end? That is Pip. His daughter is answering. The oak can breathe out now.')

 const sun=line('Daylight Robbery','zuri',14)
 sun('ration','The Price of Water','rima',
  'One jug per household, says the new law. Dig up a metered ewer by the buried water jar and take it to the Golden Fig. Mind the leak.',
  [search('ewer'),gather('sunpetal',2)],425,78,'boil','I tried to fill it. The man with the scales told me I was using the wrong kind of water.')
 sun('tare','Light Duties','adil',
  'Follow the gilded beetles. They roll the scales home every evening. Bring a set to Adil at the guild and see which way they tip.',
  [take('balance'),hunt('dung',3)],647,124,'silkenhands','One pan weighs more and it is always the tax man’s side. Help me find him.')
 sun('sole','A Man of Means','sola',
  'He paid for his slippers in tokens from the vault. Find a token and a sandal. The dawn coursers have a taste for good leather.',
  [take('levy',2),take('sandal')],725,121,'silkenfeet','Size forty-three. Four hundred and thirty of them, in fact. That is one very large beetle.')
 sun('taxeye','A Second Opinion','nadim',
  'Find the copper krait that swallowed the watchman’s glass eye. You can see what it saw if you hold it up in the observatory.',
  [take('falseeye'),talk('nadim')],672,113,'hour','There. A single beetle turning the dial eight times between breakfast and dinner. Nine noons in one day.')
 sun('overdue','Returns Due at Noon','zuri',
  'The Walking Treasury has the winged key. Bring me the extra sun plate from the Sundial of Rain. The wells will open again at sunset.',
  [take('wingkey'),search('sundisk')],1165,226,'aureole','Listen to that. Running water, all the way to Lionglass. And the beetle has applied for a refund.')

 const visit=id=>['visit',id,1]
 const watch=line('Double Time','clovis',11)
 watch('peals','A Ring of Truth','tilly',
  'The watch billed me for two bells and two bell ringers. Yet the east and west bells strike the very same note at the very same instant. Try them both on the south wall. Take the stairs on either side of the gate.',
  [visit('portwatch'),visit('starwatch')],332,69,'bronzePin','See this fine wire? One end on each clapper. A fellow could sit halfway along that wall and pull once for two wages. Clever.')
 watch('wirepuller','A Third Opinion','aurelia',
  'I made the wire. Clovis made the arrangement. Get his side of it before you speak to Her Grace.',
  [talk('clovis')],245,36,'rubytart','One ringer on duty for two wages? I hope you have been taking notes. We pay four people to open my curtains.')

 const bird=line('The Singing Stair','pip',12)
 bird('nesting','Speech Lessons','cora',
  'A blue shrike can sing thirteen notes and a golden shrike can sing twelve. I left one toy bird in each nest to learn. Climb the stairs in southern Thornweald and listen. Cora can tell you which song is which.',
  [visit('rookloft'),visit('windloft')],397,78,'packet','Oh dear. That was the sound of my shutters. Both families have been teaching the chicks how to squeak until I feed them.')
 bird('hinges','The Silent Treatment','pip',
  'Twelve days of squeaking. A drop of Fiddlehead Polish on these hinges will give us a little peace. Take the rest to Pip.',
  [make('polish')],418,81,'cog','Do you hear that? My toy birds have learned exactly three seconds of perfect silence. I can make a fortune selling them to innkeepers.')

 const sky=line('A Star for Two','rima',14)
 sky('spyglass','The Smallest Moon','nadim',
  'The little yellow moon over my kitchen turns red at breakfast. Nadim says it is the dust. Take the broad steps past the south gate, look through his telescope and tell him it has spots.',
  [visit('morningstar')],428,96,'candy','That is extraordinary. Three spots, a stalk and a tiny bite on the right. Fetch Sola.')
 sky('sidereal','Fruit of the Heavens','rima',
  'Sola flies a carpet over the tea garden every morning. Ask her what she carries in that enormous basket.',
  [talk('sola')],352,77,'smokeeel','Apricots! Well, that explains my missing pie. And last Tuesday’s eclipse.')

 const stage=line('The Last Matinée','jax',15)
 stage('dusk','A Brush with Fame','nila',
  'There has been no night in Lionglass for weeks. Nila thinks she can paint us one. Find her palette in the gilded beetles’ spoils.',
  [take('pigments'),gather('turquoise',2)],615,105,'gildedwax','We have the colours. We need a sky to put them on.')
 stage('scenery','A Change of Scenery','orrie',
  'Our backdrop flew off at rehearsal. Follow the mirages. Glass boas shed their skins on the only carpet for miles.',
  [take('carpet')],732,136,'nightshirt','Good. Get behind it when I shout. I want to try something with the moon.')
 stage('prompt','Enter the Sun','nila',
  'The vault scarabs stole our mask. Wear it to the serpent’s stair and the stone snake will let you take the prompting staff.',
  [take('masque'),search('serpentrod')],759,154,'nighthands','It keeps whispering “exit, pursued by a snake.” We may have to cut that bit.')
 stage('sleepdrop','A Drop of Sleep','jax',
  'The sun is refusing to set. Two krait fangs and some ink ought to make it drowsy. Take them to Jax before they stain your hands.',
  [take('lastfang',2),make('ink')],752,137,'lionheart','There. A painted moon. Look how the serpents turn when I lift it.')
 stage('starfall','After the Ninth Noon','orrie',
  'Sareth guards the last star in a vault beneath the stair. Bring the Ninth Key to the serpent’s stair, and take the star back to the stage.',
  [take('serpkey'),search('nightsky')],1385,274,'ouroband','There it is. One point of light. Now two. Now a thousand. We stayed very quiet until someone in the back started to clap.')
}
