// Specialization is a character choice. A skill keeps its lesson ID and
// rank across both trees, even if its second use targets an ally.
export const paths=[
 [
  ['Dawnguard','Tank','Turn blocked blows into radiance. Hold the enemy line and shelter nearby allies.'],
  ['High Noon','DPS','Build radiance with three lance thrusts. Spend it on a searing fourth strike. No forced taunts.']
 ],[
  ['Stargazer','DPS','Thread stars onto enemies. Shatter them in a cascade of echoes.'],
  ['Timekeeper','Healer','Weave stars on foes. Rewind an ally’s wounds with the richest constellation in sight.']
 ],[
  ['Wildheart','Healer','Link allies with lilies. Restore the party while your wolf hunts.'],
  ['Briar Fang','DPS','Pin your prey with thorns. Your wolf bites harder against rooted enemies.']
 ],[
  ['Stormchaser','DPS','Shoot on the move for Tailwind. Ride it to ricochet arrows through a pack.'],
  ['Kitekeeper','Healer','Build Tailwind on the run. Send a rescue kite to carry medicine between allies.']
 ],[
  ['Locksmith','DPS','Cut keys from behind. Cash them in to interrupt and execute a single foe.'],
  ['Nightwatch','Tank','Taunt with a hooked blade. Spend keys to parry blows and hold groups in caltrops.']
 ],[
  ['Pearlweaver','Healer','Store tides to mend wounds. Shelter friends behind a reef.'],
  ['Riptide','DPS','Drown snared foes with breaking waves. Spend full tides to send out a second crest.']
 ],[
  ['Anvil','Tank','Build heat when struck. Forge barriers and keep foes on a burning fault line.'],
  ['Furnace','DPS','Vent heat in a blast. Break enemy casts and light the ground under their feet. No forced taunts.']
 ]
].map(pair=>pair.map(([name,role,note])=>({name,role,note})))

export const alternateCapstones=[
 [
  ['Daybreak','At full radiance, Verdict also heals you for 8% health.'],
  ['Blinding Point','A Verdict at full radiance strikes for 75% more power.'],
  ['Solar Flare','Interrupt with Oathbreaker to ready Noonfall.']
 ],[
  ['Star Chart','Afterimage shields nearby allies for 120% power for 5s.'],
  ['Second Hand','Spend three stars on Reprise to mend another ally.'],
  ['Sundial','Fully fueled Reprise also restores 12 mana.']
 ],[
  ['Den Mother','Summoning your wolf restores 10% health.'],
  ['Blood Scent','Briar Bond against rooted prey calls an extra bite.'],
  ['Briar Trail','Red Harvest on rooted prey readies Kindred Fang.']
 ],[
  ['Featherbed','A kite in Tailwind gives its first patient a 100% shield.'],
  ['Swallowtail','Rescue Kite visits one more patient in Tailwind.'],
  ['Fast Dispatch','Moving Skyneedle shots bring Rescue Kite 1s closer.']
 ],[
  ['Shadow Step','Evading a hit restores 5% health.'],
  ['Night Shift','Parry with three keys to refresh Smoke Vial.'],
  ['Watch Bell','Return Address interrupts for 1s and cuts a second key.']
 ],[
  ['Salt Spray','A full Breaking Wave gives you a 150% shield for 5s.'],
  ['Backwash','Striking rooted foes with Bluewater generates two tides.'],
  ['Neap Tide','Break a full wave to ready Silver Run.']
 ],[
  ['Warm Hands','A full vent restores 9% health.'],
  ['Cinderstorm','Venting three heat deals an extra 70% power.'],
  ['Bellows','A successful Cracked Bell readies your next vent.']
 ]
]

// Only altered lessons are listed. Their original animation, atlas cell,
// cooldown slot and binding all belong to the same underlying lesson.
export const variants=[
 {
  0:{text:'Hit for 145% physical and gain a radiance. At three, spend all three to strike for 355% instead.'},
  1:{name:'Sun Mirror',text:'Raise a barrier for 220% physical for 7s and light two radiance.'},
  2:{text:'Drag an enemy into the light, strike for 160% physical and light a radiance.'},
  3:{name:'Bell of Noon',text:'Deal 225% physical within 8m. Interrupt nearby casts and gain one radiance per foe.'},
  5:{text:'Leap to a friend or stand firm. Both take 40% less damage for 8s. Gain full radiance.'}
 },{
  0:{text:'Deal 85% spell damage and leave a star for 9s. Hold up to three. Each Thread heals the most wounded ally nearby for 55% power.'},
  1:{name:'Reprise',aim:'ally',radius:0,text:'Mend for 150% plus 80% per star. Use the most stars on any foe in sight within 23m. Three stars echo your next Thread.'},
  6:{text:'Three pulses of 40% spell damage and 70% healing power. Each pulse adds a star to enemies inside.'}
 },{
  0:{text:'Deal 135% spell damage. Against rooted enemies deal 175% and direct your wolf to them.'},
  1:{name:'Strangler Lily',aim:'enemy',text:'Root a single enemy for 4s and lash it for 185% spell damage.'},
  2:{text:'Summon a wolf for 16s. Its bites deal 80% spell damage or 135% to rooted prey. Retarget with Briar Bond.'},
  6:{name:'Briar Patch',text:'Four pulses of 80% spell damage. Thorns snag each foe for 1.5s per pulse.'}
 },{
  1:{name:'Rescue Kite',aim:'ally',radius:8,text:'Heal an ally for 170% power. With Tailwind heal for 240% and send half to the most wounded friend within 8m of them.'},
  2:{text:'Pin enemies for 4s and deal 80% physical within 4m. Catch Tailwind for 4s.'},
  3:{text:'Leap back 6m. Haste for 6s. Ready Rescue Kite and cast it for free within 5s.'},
  5:{name:'Harbour Hawk',aim:'ally',text:'A hawk follows a patient for three passes. Each mends them for 140% power and a nearby friend for 70%.'},
  6:{name:'Wind Shelter',text:'A camp for four pulses of 65% healing and 30% physical damage. First pulse grants Tailwind for 4s.'},
  7:{text:'Interrupt for 125% physical. Breaking a wind-up grants Tailwind and resets Rescue Kite.'},
  8:{text:'Evade the next strike within 5s. Gain 20 mana and a free Rescue Kite on a dodge.'}
 },{
  0:{text:'Strike for 95% physical and cut a key, or two from behind. Limit three. All attacks draw extra threat.'},
  1:{name:'Crossed Blades',text:'Spend keys to deal 110% physical. Parry for 6s, absorbing 95% physical plus 100% per key.'},
  3:{text:'Pull the foe to you for 110% physical, cut a key and taunt for 5s.'},
  5:{text:'Cut three keys on nearby foes, strike for 155% physical and taunt for 6s.'},
  6:{text:'Four pulses of 38% physical damage. Each pulse roots and taunts for 2s.'}
 },{
  0:{text:'Build one tide and deal 115% spell damage, or 160% to rooted foes.'},
  1:{name:'Breaking Wave',aim:'enemy',radius:5,text:'Hit for 135% plus 65% per tide. Spend three to strike every foe within 5m for another 85% spell damage.'},
  5:{text:'Strike nearby foes for 275% spell damage. Root for 3s and fill your tide.'},
  6:{name:'Whirlpool',text:'Four pulses of 70% spell damage, or 105% against rooted foes.'}
 },{
  0:{text:'Strike for 145% physical. Gain one heat, up to three.'},
  1:{name:'Vent Heat',radius:6,text:'Spend heat to blast all enemies within 6m for 125% physical plus 78% per heat.'},
  2:{text:'Pull a foe to your side for 135% physical and gain one heat.'},
  3:{text:'Strike nearby enemies for 150% physical and interrupt their casts. Gain one heat per foe.'},
  6:{text:'Scorch the earth for four pulses of 80% physical. Each pulse that hits grants one heat.'}
 }
]
