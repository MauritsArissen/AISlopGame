// The southern and northern ends of the forest each lead to a new
// sailing story. The crossings can also be found before accepting them.
export function reachStories(quest){
 const visit=id=>['visit',id,1],talk=id=>['talk',id,1],hunt=(id,n=1)=>['kill',id,n]
 const winter='A Light for the Lost'
 quest('pilot','The Second Captain',winter,'mossbell','orca',null,
  'Two letters from Captain Oriel. Same date, same hand. One says she got home. The other says she is still at sea. Take the northwest fork across Northwind Viaduct and ask the one who got home.',
  [talk('orca')],457,81,'frost','Hold the other page to the light. Those little holes are stars. I used to steer by them.',10)
 quest('leadsound','Eight Bells Down',winter,'orca','runa','pilot',
  'There is a lamp on the road west of Northlight. When the whales call, turn the glass and count the lights below the ice. Tell Runa at the Last Match what you saw. Mind the ice floe otters.',
  [visit('iceglass'),hunt('brash',3)],664,149,'smokeeel','Eight lights, moving in a line. That was the size of her crew. She came home alone.')
 quest('dryink','The Ship in the Stove',winter,'runa','tess','leadsound',
  'Oriel left her log beside my fire. A picture of a ship appeared on the cover. The warmer I got it, the farther west it sailed. Take it down the road to Tess. She has a much bigger fire.',
  [talk('tess')],348,87,'hotclaw','There she goes, right off the edge. Look at these letters in the spine. Westwind Archive.',11)
 quest('nightwatch','The King in the Ice',winter,'tess','melt','dryink',
  'Cross the Blue Stair west of the Glassworks. The stag at the archive guards the names of all who passed into the ice. Stay close when he stamps. Read the log there and find Pella in the rookery further west.',
  [visit('icevault'),hunt('highking')],1530,312,'aureole','The last entry says to leave a light burning. We have been doing that for eleven years.')
 quest('bluewings','A Sky with No Stars',winter,'melt','melt','nightwatch',
  'Those rimewings have every star in the sky caught in their tails. Send them scattering. I need one clear night to bring that ship home.',
  [hunt('petrel',5)],883,211,'feast','Do you see the empty place where the moon ought to be? Something is circling the mast.')
 quest('cradlesong','Leave the Door Unlatched',winter,'melt','orca','bluewings',
  'Take the low road west along the ice. At the Lost Choir, sing the names in the log. When the gale comes for you, spread apart. Tell Oriel to count again.',
  [visit('frostwake'),hunt('whiteout')],2150,449,'eves','Nine lights. Eight going home and a ninth coming back. I remember now. I stayed to light the way.')

 const board='Full Board'
 quest('blankets','The Longest Scarf',board,'runa','runa',null,
  'I knitted a scarf long enough to reach the woodpile in a blizzard. A stoat has taken the far end. Please deal with its friends before I get to the bit where I tied it to the inn.',
  [hunt('ermine',4)],647,118,'stew','Good work. The inn has stopped moving.')
 quest('racks','Rooms with Antlers',board,'berg','berg',null,
  'Four stags have been sleeping in the hayloft. They pay on time, but the staircase is a fright. Send them on their way before anyone asks for a refund.',
  [hunt('boreal',4)],799,176,'rubytart','One of them left his hat. I had thought it was the chandelier.')

 const sand='A Very Long Noon'
 quest('shortday','The Long Way Round',sand,'velvet','zuri',null,
  'A merchant rode west across the Lionway with a whole afternoon to sell. She made a killing here at Foxrun. Take the north road, cross the big stone bridge to the east and see how Sunsilk is getting on.',
  [talk('zuri')],510,127,'gourd','The market has been open for three days. I have eaten lunch six times. The musicians are beginning to cry.',14)
 quest('timekeeper','The Hour Hand',sand,'zuri','attar','shortday',
  'Read the sundial north of town. The scarabs around it make off with anything that casts a shadow. Consult the inspector at the Brass Well to the east.',
  [visit('dial'),hunt('lapis',4)],1063,241,'solcake','My watch still works. It is the sky that has stopped.')
 quest('nightfall','One Bird, Two Shadows',sand,'attar','attar','timekeeper',
  'Follow the road northeast to the sandbar. Cross to the little island and turn the Finger of Noon. The Sun’s Witness will spread its tail. Get behind it before the light breaks.',
  [visit('sunshard'),hunt('sungold')],2070,488,'ouroband','There is your sunset. A woman just came through here with a wagon full of discounted mornings.')
}
