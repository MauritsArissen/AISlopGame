// Quest finds go in the journal. Ordinary materials stay in the reagent roll.
export const questDrops={quill:'gander',tiara:'reeve',letter:'crab',kettle:'flue'}
export function passes(item,recipes,quest){
 const add=(id,name,icon,q,price,note,traits={})=>item(id,name,icon,q,price,{sheet:'passes',note,...traits})
 add('quill','Signed Quill',0,2,0,'A remarkably legible X. Quest find.',{quest:true})
 add('tiara','Dented Mayoral Crown',1,3,0,'One size fits most geese. Quest find.',{quest:true})
 add('letter','Undelivered Letter',2,2,0,'The address has a little bite taken out. Quest find.',{quest:true})
 add('kettle','Whistling Kettle',3,3,0,'Still full of weather. Quest find.',{quest:true})
 add('scale','Moondust Wing',4,2,21,'From moths. Weave into silk or grind into an elixir.')
 add('amber','Sun Amber',5,2,14,'Found in every third copper seam from Mining 3. Used at a forge.')
 add('claw','Sweetclaw Meat',6,1,7,'From crabs. Cooks prize the left claw.')
 add('horn','Curled Horn',7,2,22,'From rams. Smiths shave the inner curl into mounts for amber.')
 add('silk','Mothsilk',8,3,61,'Treated with Kingsleaf at an alchemy table. Used in the Moonloom Pendant.')
 add('buckle','Passkeeper’s Belt Pouch',9,3,186,'Tucks into your belt. Replaces your bag.',{slot:'bag',slots:19,level:5})
 add('frost','Snowmelt Cordial',10,3,39,'For 5 minutes, new chills and bleeds last half as long.',{buff:'frost'})
 add('cake','Piper’s Crab Cakes',11,2,22,'Find an extra material every second harvest for 5 minutes.',{buff:'brine'})
 add('quillband','Seal of Office',12,3,133,'Casting your basic attack restores 3 extra focus.',{slot:'ring',level:3,hp:18,power:5})
 add('pendant','Moonloom Pendant',13,4,375,'Your first hit on a fresh enemy deals 30% more damage.',{slot:'charm',level:8,power:15,hp:34,armor:6})
 add('stew','Second Breakfast',14,3,45,'Recover 6% health on each personal killing blow for 5 minutes.',{buff:'stew'})
 add('heart','Hearthstone Garnet',15,3,80,'An amber and crystal doublet. Used for expedition equipment.')
 Object.assign(recipes,{
  cake:['Cooking',1,{claw:2,bud:1},2],
  stew:['Cooking',3,{claw:2,fish:2,lily:1},2],
  frost:['Alchemy',2,{scale:1,bud:2},2],
  silk:['Alchemy',3,{scale:2,bud:1},1],
  heart:['Smithing',2,{amber:1,shard:2},1],
  buckle:['Smithing',3,{horn:1,hide:2,ingot:1,heart:1},1],
  quillband:['Smithing',3,{amber:2,ingot:1,fang:2},1],
  pendant:['Alchemy',5,{silk:2,heart:1,horn:1},1]
 })

 const ballot='A Bill of Rights',mail='Claws in the Contract',weather='Cloudy with a Chance of Tea',wash='The Night Shift',posts='On Very Good Authority'
 quest('vote','One Goose, One Vote',ballot,'mott','nibs',null,
  'I was mayor for nine lovely minutes. Then they counted the pond. Check the final tally on the soapbox and ask Nibs who paid for all that bread.',
  [['visit','podium',1],['talk','nibs',1]],96,16,'bread','Anonymous donor. Tall. White waistcoat. Put his entire head in the ink.')
 quest('petition','In Their Own Hand',ballot,'nibs','nibs','vote',
  'Three tollgatherers northwest of town signed the roll with the same foot. Take a signed quill from each goose. Check the bodies yourself. They swallow the evidence.',
  [['collect','quill',3]],168,29,'focus','Three different quills. One foot. This is going to be an absolute swine to file.')
 quest('mayor','His Worship Bites',ballot,'nibs','mott','petition',
  'Follow the lanes northwest to His Worship, Honk III. He has eaten the town seal and most of the bylaws. Bring Mott the crown. Leave him the seal.',
  [['collect','tiara',1]],231,46,'quillband','I accept the crown on behalf of the council. The council has just flown south.')
 quest('expenses','Reasonable Expenses',ballot,'mott','dell','mayor',
  'Our lookout has been claiming mileage for every lap around the tower. Cross the forest west of Honeycross to the Redfen watch post and get Corporal Dell to explain himself.',
  [['talk','dell',1]],147,25,'atlas','I asked for a chair. The requisition said to keep walking until it arrived.')

 quest('post','Out for Delivery',mail,'flint','flint',null,
  'My fastest courier always comes in sideways. Check the postbag west of the Rookery and recover three letters from the snippers. Mind your fingers.',
  [['visit','nest',1],['collect','letter',3]],142,24,'cake','All three addressed to me. All three applications for my job.')
 quest('sender','Please Do Not Bend',mail,'flint','flint','post',
  'The largest applicant answers to Return to Sender. He hides by the postbag northwest of here. Give him his rejection in person. Jump when he sweeps those claws.',
  [['kill','hermit',1]],186,34,'satchel','He appealed. In triplicate. On the back of your trousers.')
 quest('wrongway','With Deepest Sympathy',mail,'flint','gull','sender',
  'Deliver my apologies to Gulliver on the far south beach. That dreadful letter saying he died at sea should have gone to the other Gulliver.',
  [['talk','gull',1]],213,33,'tackle','Very kind. Could you tell the tax office a bit later?')
 quest('picnic','Wake Catering',mail,'gull','gull','wrongway',
  'The family came all this way. Bring down three foamcrest fiddlers and catch two Silverfin. I’ll do my best to look surprised at the wake.',
  [['kill','fiddler',3],['gather','fish',2]],313,56,'stew','Aunt Vi burst into tears. She had already let my room.')

 quest('tea','A Low Whistle',weather,'brass','brass',null,
  'The rams are copying my kettle. Thin out three frostcurls and taste the boiling spring to the southeast. If it tastes of tea, I have a theory.',
  [['kill','ram',3],['visit','pot',1]],367,65,'frost','Breakfast blend, two sugars. That is very definitely my weather kettle.')
 quest('steam','A Spot of Rain',weather,'brass','tess','tea',
  'Old Whistle has the kettle stuck on one horn near that spring. Recover it and take it to Tess on the ice island, west of Northlight. Point the spout away from any weddings.',
  [['collect','kettle',1]],445,80,'heart','Two inches of rain on a clear day. My boots are full of trout.')
 quest('handle','Some Assembly Required',weather,'tess','tess','steam',
  'The copperhorns know where sun amber grows. Defeat two and mine three seams. I’ll make a handle from the filings.',
  [['kill','copperhorn',2],['gather','ore',3]],361,78,'amber','Handle attached. I’ve marked the settings for drizzle, downpour and soup.')
 quest('forecast','Soup at Six',weather,'tess','brass','handle',
  'Take my forecast back to Brass. Clear all morning, chance of onions at noon. Do not leave bowls outside overnight.',
  [['talk','brass',1]],281,51,'buckle','Excellent. Tomorrow we’ll try for dumplings.')

 quest('sleeves','One Sleeve Missing',wash,'rush','rush',null,
  'My best shirt has gone sleeveless. Defeat four sleeve moths and check the washing line south of Mosswake. You can keep any wings you find.',
  [['kill','moth',4],['visit','laundry',1]],327,55,'scale','They’ve left me a waistcoat. They’ve even taken it in a bit.')
 quest('tailor','A Fitting End',wash,'rush','rush','sleeves',
  'Violet the Tailor is taking orders by the line. She has started on the curtains. I sleep in there. Please send her packing.',
  [['kill','couture',1]],421,87,'silk','She measured you during the fight. Thirty-two inside leg, apparently.')
 quest('nightshirt','Something in My Size',wash,'rush','rush','tailor',
  'Make a bolt of mothsilk here. You need Alchemy 3, two wings and a sprig of Kingsleaf. If you’re learning, start with tonics.',
  [['craft','silk',1]],348,64,'heart','You made me a nightshirt. It glows. At last I can read in bed.')

 quest('signal','Blink Twice for Help',posts,'dell','dell',null,
  'The next watch post is flashing a distress signal. Or the wickwings have got into the lamps again. Take care of three and we’ll see.',
  [['kill','lanternfly',3]],281,54,'scale','They stopped blinking. Now the next post is asking why we’ve surrendered.')
 quest('semaphore','Send Reinforcements',posts,'dell','tess','signal',
  'Find Tess at the lookout west of Northlight and tell her we are holding fast. If she asks what we need, tell her one chair.',
  [['talk','tess',1]],254,48,'frost','He ordered a chair? The signal very clearly said a choir.')
 quest('chorus','Standing Ovation',posts,'tess','dell','semaphore',
  'Three hollow choristers have already answered the call. Send them home and tell Dell his new chair is on its way.',
  [['kill','shade',3]],303,67,'mariner','A folding chair. I shall stand in its honour.')
}
