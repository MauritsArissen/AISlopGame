// What the company below was buried with. Every warden keeps one piece for
// each of the three gifts: strength, agility and intellect.
export const relics={
 tallow:['founderanvil','seventhlink','obituary'],
 sexton:['foundersbull','toothpick','humstone'],
 unrung:['bellanchor','drownedstar','choircrown']
}
export const keepsakes=Object.values(relics).flat()
export const gifts=['strength','agility','intellect']
// Which of the three a hero has the most use for.
export const calling=c=>c===0?0:c===1||c===2?2:1
export function vaultItems(item){
 const add=(id,name,icon,q,price,details,sheet='callings')=>item(id,name,icon,q,price,{sheet,...details})
 add('founderanvil','Founder’s Anvil',28,3,186,{slot:'charm',level:7,power:14,hp:46,armor:7,note:'Still warm. Two hundred years of apprentices never let it cool.'})
 add('seventhlink','The Seventh Link',26,3,172,{slot:'ring',level:7,power:11,hp:26,note:'Six links held the bell. This one was only there to be sure.'})
 add('obituary','Unposted Obituary',23,3,178,{slot:'charm',level:7,power:14,hp:30,note:'Sealed with Old Tallow’s own wax. It is addressed to you.'},'items')
 add('foundersbull','Bull of the Founders',27,3,204,{slot:'charm',level:8,power:15,hp:54,armor:9,note:'They melted down the first bell for it. It never forgave them.'})
 add('toothpick','Grimble’s Toothpick',33,3,199,{slot:'charm',level:8,power:16,hp:34,note:'Small, as pickaxes go. Sexton Grimble had very large teeth.'},'items')
 add('humstone','Stone That Hums',31,3,201,{slot:'ring',level:8,power:13,hp:28,note:'Hold it to your ear. It knows the tune but not the words.'},'items')
 add('bellanchor','What Held It Down',15,4,410,{slot:'charm',level:9,power:19,hp:70,armor:14,note:'An anchor so deep under the Choir that nobody dared to ask why.'})
 add('drownedstar','Star from the Bell’s Mouth',23,4,402,{slot:'charm',level:9,power:21,hp:44,armor:5,note:'The clapper struck it every night. It grew a sixth sense for timing.'})
 add('choircrown','Crown of the First Choir',16,4,406,{slot:'charm',level:9,power:21,hp:42,armor:5,note:'Made for a very small king with a very large voice.'})
 add('undertowring','Fish That Heard Everything',14,4,390,{slot:'ring',level:8,power:16,hp:44,armor:5,note:'It leapt out of the well under the Choir and would not go back.'})
 add('brambow','Bram’s Blue Bow',3,3,0,{quest:true,note:'Dipped in wax up to the string. Quest find.'},'items')
 add('weathervane','The Choir’s Weathervane',14,3,0,{quest:true,note:'A silver fish that always swam against the wind. Quest find.'},'items')
 add('gravemoney','Grave Money',35,2,68,{note:'The dead of Bellhaven pay in advance. Any merchant will take it.'},'items')
}
// Two of the wardens took something that was not theirs.
export const questDrops={brambow:'tallow',weathervane:'sexton'}
// Everything after the first can be picked up at the gate and finished in a
// single run, whichever way the party goes.
export function vaultStories(quest){
 const chain='The Company Below'
 quest('lychdoor','A Door Nobody Dug',chain,'fenn','sabeth',null,
  'The Choir was built to keep one voice quiet. I always took that for poetry. Last week a farmer found a door in the cliff under it, beside the road to the Broken Choir. Two stone giants stand in front of it, and somebody keeps their lanterns lit. Look for the lych gate, read what it says over the arch and speak to whoever trims those wicks.',
  [['visit','lychdoor',1]],160,30,'potion','“Seven were buried so that one would sleep.” You read it too, then. Look up. Six hoods over the arch and one bare stone. I have counted them every evening for thirty years.',5)
 quest('snuffed','Lights Out',chain,'sabeth','sabeth','lychdoor',
  'I light the lamps out here every evening, and every evening something below lights far more of them than I do. Those are not candles. They are what is left of the chandler’s apprentices. Blow them out, and see to the mourners who carry them about.',
  [['kill','wick',4],['kill','mourner',2]],430,70,'briarchest','Thirty years of candle ends on these steps, and I only ever bought half of them. Thank you. It is good to see it properly dark.')
 quest('goodboys','Who Buried the Dogs?',chain,'corbin','corbin','lychdoor',
  'I dig a hole and I go home. In the morning there is a dog in it. Bronze, with a clapper where the bark ought to be. Somebody down there whistles, and they come back up through my good soil. Put three of them down, and do it properly this time.',
  [['kill','tollhound',3]],390,64,'briarhands','First quiet night since Candlemas. I slept so well that I buried the wrong man. He was very decent about it.')
 quest('bramsbow','The Night Watchman',chain,'ida','ida','lychdoor',
  'My brother Bram kept the night watch at this gate. A month ago he followed a light up the valley. The light came back without him. If the chandler in that vault collects lost lanterns, he may have what Bram was carrying. A blue bow. You cannot miss it. He painted it himself, and he was no painter.',
  [['collect','brambow',1]],520,86,'guardband','There are notches on the grip, one for every quiet night. He stopped at three hundred and six. I will hang it by the gate, strung. Take his seal. You have earned a watch of your own.')
 quest('weathervane','Which Way the Wind Blows',chain,'corbin','corbin','lychdoor',
  'There was a silver fish on the roof of the Choir. It swam against the wind, and I could plan a week of funerals by it. Then one night it was gone, and so was my best spade. Old Grimble never could walk past anything shiny. He can keep the spade. Bring me the fish.',
  [['collect','weathervane',1]],560,92,'leafbag','There he is! Pointing straight down. That will be rain, I expect. Have a bag. It belonged to somebody who no longer needs to carry anything.')
 quest('nosong','A Choir Without a Song',chain,'sabeth','sabeth','lychdoor',
  'The ringers took a vow of silence, and then somebody put them in charge of a bell. They have been rehearsing for two hundred years with nothing to sing. Send the acolytes to bed, and the bronze vergers who beat time for them. See to a pallbearer as well, or he will simply carry everybody back to their places.',
  [['kill','acolyte',3],['kill','verger',2],['kill','bearer',1]],610,98,'owl','I could hear them stop, one after the other. You do not notice a sound like that until it is gone. Like a mill, or a marriage.')
 quest('seventh','The Seventh Name',chain,'sabeth','sabeth','lychdoor',
  'Seven names went into the ground here. The stone by the door lists six, and then there is an empty line. Read the lids in the Hall of Names, look at the mould on the Casting Floor and count the mourners around the bell. Somebody down there must have written it down.',
  [['visit','blanktomb',1],['visit','sevenbells',1],['visit','lastweeper',1]],640,104,'twins','“S. Crane, who stayed outside.” She shut the door on all of them and signed for seven. My grandmother’s grandmother’s grandmother. I always thought we had this job for the fresh air.',8)
 quest('company','The Company Below',chain,'sabeth','fenn','lychdoor',
  'The founders cast a bell that woke the dead, so they buried it with everyone who had worked on it: the chandler, the sexton and the ringers. They have been at work ever since. Take two to four friends you trust, or go alone if you must. The bell takes the measure of everyone who comes down the stair, and it rings accordingly. Put out Old Tallow, lay Sexton Grimble to rest and let the bell finish its one note. Then tell Fenn. He has waited longer for this than I have.',
  [['kill','tallow',1],['kill','sexton',1],['kill','unrung',1]],1150,240,'undertowring','I heard it. The whole town did. One note, and then the birds started again. This was in the font this morning. I think it wants to go with you.',9)
}
