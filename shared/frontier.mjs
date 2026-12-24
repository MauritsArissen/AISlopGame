// Additional story and trade routes across the outer Chimevale.
export function frontier(item,recipes,quest){
 item('amethyst','Nightglass',14,3,44,{sheet:'outfit',note:'A shard that catches the starlight. Used in high smithing.'})
 item('mariner','Light of the Lost',15,3,150,{sheet:'outfit',slot:'charm',power:6,hp:20,level:4,note:'Shaves 45 seconds off your Bellhaven recall.'})
 item('braid','Thornweave Band',1,4,270,{sheet:'heirlooms',slot:'ring',power:10,hp:33,armor:4,level:7,note:'At full focus, dealing damage restores 4% health. 8s recovery.'})
 item('glacier','Rimeglass Signet',2,4,293,{sheet:'heirlooms',slot:'ring',power:13,hp:25,level:8,note:'Rooted and stunned enemies take 12% more damage from you.'})
 item('eclipse','Starmoth Lantern',4,4,380,{sheet:'heirlooms',slot:'charm',power:17,armor:8,hp:25,level:8,note:'Critical hits restore 5 focus.'})
 item('regent','Diadem of Salt',0,5,1180,{sheet:'heirlooms',slot:'head',power:14,armor:16,hp:45,level:11,note:'The lost crown of Ione, with sea glass set in its crest.'})
 item('atlas','Wayfarer’s Chart',32,2,37,{buff:'survey',note:'Reveal nearby resources on the world map for five minutes.'})
 item('caravan','Orchard Honey',5,2,23,{sheet:'heirlooms',buff:'honey',note:'Restore an extra 2 focus per second for five minutes.'})
 item('tackle','Silverline Charm',3,2,89,{sheet:'heirlooms',slot:'charm',level:4,hp:17,power:4,note:'Fish 35% faster.'})
 Object.assign(recipes,{
  tackle:['Smithing',2,{ingot:1,fish:2,fang:2},1],
  caravan:['Cooking',2,{bud:3,lily:1},2],
  atlas:['Alchemy',2,{lily:2,hide:1},2],
  braid:['Smithing',4,{amethyst:2,hide:4,ingot:3},1],
  eclipse:['Alchemy',5,{amethyst:3,lily:3,shard:5},1],
 })
 const survey='A Map in Wax',bay='The Lamplighter',marsh='Where Ships Take Root'
 const winter='Letters under Ice',grove='Midnight Orchard',salt='The Salt Inheritance'
 quest('chart','The Unfinished Map',survey,'mira','wyn',null,
  'I lost the west edge of my map to a hungry mare. Cross the ferry bridge and follow the road past the briars to Honeycross. Ask Wyn why she draws beehives where the watchtowers used to stand.',
  [['talk','wyn',1]],120,24,'atlas','Good. The mare has done us a kindness. Those towers fell before I was born.')
 quest('nectar','The Gilded Hive',survey,'wyn','wyn','chart',
  'Every spring the workers build the old towers again, out of wax. Look in the gilded hive southwest of the village. Keep an eye out for the thieves picking their teeth with my bees.',
  [['visit','hive',1],['kill','honey',4]],208,42,'caravan','A brass key, wrapped up in wax. It still smells of the sea.')
 quest('orchard','A Nose for Trouble',survey,'wyn','mira','nectar',
  'Thornback tears down a hive every time he smells brass. Drive him from the west arch and give Mira the key. It opens her mother’s chart case.',
  [['kill','tusker',3],['kill','orchard',1]],295,72,'tide','Inside the case is a ship’s log. The last entry was written two hundred miles inland.')
 quest('trail','A Horse Remembers',marsh,'sol','rook','river',
  'My mare came home with a reed in her bridle and red clay up to her knees. She was sold to Rook last spring. Take the Honeycross road into Morrowwood. Rook watches the marsh west of Thornweald.',
  [['talk','rook',1]],162,31,'feast','I set her loose when the reeds began marching.')
 quest('red','March of the Reeds',marsh,'rook','rook','trail',
  'A ship is growing through the fen. Its crew have taken root. Find the red figurehead west of the watch, and make sure the crew leave the road open.',
  [['visit','figure',1],['kill','warden',4]],322,67,'amethyst','The figurehead has my face. I was five when that ship went down.')
 quest('mast','Nobody at the Helm',marsh,'rook','sol','red',
  'The Red Mast waits at the drowned arch to the northwest. Cut it down before the hull reaches us. Let Sol know I could use that mare again.',
  [['kill','fenwolf',3],['kill','redmast',1]],456,110,'braid','Then you had better take a fresh saddle. And this little loop of thorns from the bridle.')
 quest('letter','A Wick for the Window',bay,'pim','bea','wreck',
  'Follow the mill road southwest over Gooseford. Carry my sister a loaf to Tidecross and tell her the light in my kitchen is for her.',
  [['talk','bea',1]],160,32,'tackle','All this time I thought that lamp was for the miller’s wife.')
 quest('flour','A Measure of Salt',bay,'bea','bea','letter',
  'Find my chalk marks southeast of here. The highest mark was yesterday’s tide. Clear away the tidebacks and tell me whether the water has risen again.',
  [['visit','chalk',1],['kill','tide',4]],240,51,'mariner','The marks are upside down. Someone has been turning the shore over in the night.')
 quest('shoal','Under the White Arch',bay,'bea','rell','flour',
  'Dune runners are carrying shells up from the old shoal. Follow them southeast, put its keeper to rest and take this shell to Captain Rell on the Strand.',
  [['kill','dune',3],['kill','surf',1]],322,72,'amethyst','Hold it to your ear. That knocking is a man trapped behind glass.')
 quest('light','A Lamp Without a Flame',bay,'rell','rell',null,
  'Our lamp has gone dark. Look to the northeast, on the point where I first set it. Drive off the lantern thieves before they strip it for copper.',
  [['visit','wick',1],['kill','raider',4]],262,65,'sap','A dry wick in a drowned lantern. Now I know which wreck this came from.')
 quest('wickless','All Hands Accounted For',bay,'rell','bea','light',
  'One sailor walked ashore without his shadow. The Wickless keeps it in the broken arch behind the lamp. Free him. Bea has been keeping his supper warm.',
  [['kill','castaway',4],['kill','wickless',1]],332,76,'wing','Sit down. There is always room for one more.')
 quest('snow','A Letter from Tomorrow',winter,'fenn','isol','silent',
  'This letter is in my hand. It asks me to burn a book that has yet to be written. Find Isolde at Greycliff, up the pass north of Highchord Abbey.',
  [['talk','isol',1]],195,39,'atlas','Tomorrow is a long time in the library. You may have arrived just in time.')
 quest('ledger','The Book of Frost',winter,'isol','isol','snow',
  'Follow the stalkers north through the snow gate. Their tracks stop where the book begins. Tell me the name on the first page.',
  [['kill','rime',4],['visit','ledger',1]],349,87,'amethyst','Fenn. It was always going to be Fenn.')
 quest('index','A Name Between Lines',winter,'isol','cato','ledger',
  'The Blind Index guards the far northern shelves. Strike his name from the book. Bring the page to Cato in the Glassworks. The ice island is reached by the viaduct from northern Morrowwood.',
  [['kill','echo',4],['kill','index',1]],442,109,'glacier','See how it shines? What you brought me is a pane of glass.')
 quest('mirror','The Back of the Mirror',winter,'cato','cato','index',
  'Take the pane to the Mirror of Cinders in the northeast. Brush away the ash the obsidian tuskers kick up. Hold the page to the light.',
  [['kill','slag',4],['visit','lens',1]],380,102,'amethyst','A map of the library, with every unwritten book marked in blue.')
 quest('glass','A Different Ending',winter,'cato','fenn','mirror',
  'Shatter the Hearth of Glass behind the mirror. Then give the fragments to Fenn. Ask him what he would like to write instead.',
  [['kill','glass',3],['kill','crucible',1]],541,122,'eclipse','A recipe book, I think. I have always wanted to learn how to bake.')
 quest('grove','One for the Stars',grove,'ama','linn','forge',
  'Follow the road west of Honeycross through the trees to Veilgrove. My old teacher Linn can show you how to catch starlight in a cup.',
  [['talk','linn',1]],177,38,'sap','Set the cup down gently. The stars are asleep.')
 quest('moth','The Midnight Cup',grove,'linn','linn','grove',
  'Nightbloom prowlers stalk the path to the cup southwest of here. Leave a dusk lily where the starlight gathers. Watch the moths drink.',
  [['kill','dusk',3],['visit','moth',1]],326,81,'amethyst','Their wings are turning black. Something is swallowing the light.')
 quest('thorn','A Mouthful of Night',grove,'linn','ama','moth',
  'The Star Eater has found the grove. Break the veil weavers’ spell and send him back into the night. Bring the last clear drop to Ama.',
  [['kill','weaver',4],['kill','thorn',1]],479,114,'eclipse','One drop is enough. Here, hold the lantern up and see the world turn.')
 quest('mandate','The Queen’s Invitation',salt,'orrin','hart','last',
  'A crown washed up the morning the bells went quiet. Cross the forest to Crownfast. Ride southwest to Salt Keep. Ask Hart what became of its queen.',
  [['talk','hart',1]],218,42,'feast','She gave her kingdom to the sea. The sea has come to collect.')
 quest('throne','The Drowned Throne',salt,'hart','hart','mandate',
  'The ivory guard still walk the south road. Pass them and read the writing on the drowned throne among the arches. Read it twice.',
  [['kill','ivory',5],['visit','crown',1]],430,98,'amethyst','“I give my kingdom.” On the second reading, “I forgive my kingdom.”')
 quest('queen','What the Water Keeps',salt,'hart','orrin','throne',
  'Silence the drowned heralds and face Ione in the court beyond the throne. Bring a party. Watch the tide beneath your feet. Take the empty crown home to Orrin.',
  [['kill','choir',4],['kill','queen',1]],880,215,'regent','I set the crown upon the bell. Now, when the wind blows, the sea can hear us singing.')
}

