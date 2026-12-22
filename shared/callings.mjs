// The first five lessons, heroic and four advanced arts share the same
// order as the book. Each row declares its own targeting rule.
export const callings=[
 {name:'Shadehand',role:'Melee rogue',weapon:'Hooked Knives',color:'#f49aba',maxHp:144,armor:6,strength:5,agility:12,intellect:5,
  intro:'Pick three locks on a foe with your knives. Spend the keys in a single ambush, or keep them for a killing blow.',
  lessons:[
   ['Latchpick',1.04,4,4,'enemy','Strike for 105% physical and cut a key on the target. Striking from behind cuts two. Limit three.'],
   ['Fox Mask',5,11,4,'enemy','Cash in your keys for 115% physical plus 75% per key. Three keys stagger the foe and return 10 mana.'],
   ['Smoke Vial',17,12,0,'self','Become elusive for 4s. The next strike against you misses and primes your knives.',4],
   ['Return Address',10,9,18,'enemy','Throw a hooked blade for 110% physical. Pull the foe close and cut a key.'],
   ['Borrowed Keys',21,10,0,'self','For 7s Latchpick cuts an extra key. Recover 16 mana immediately.'],
   ['Parliament of Crows',44,25,19,'enemy','Mark enemies near your target with three keys and strike each for 155% physical.',6],
   ['Glass Alley',16,18,19,'ground','Scatter caltrops for four pulses. They pin enemies and deal 38% physical each second.',4],
   ['Bitter Draught',11,9,15,'enemy','Stop a cast, poison the target for 135% physical and gain two keys if interrupted.'],
   ['Violet Cloak',23,13,0,'self','Remove bleed and chill. Deflect the next hit within 6s.'],
   ['Heart on a String',16,19,4,'enemy','Spend keys to strike for 140% physical plus 88% per key. Heal for half the damage.']
  ],talents:[['Pocket Sand','Smoke Vial immediately grants 8 mana.'],['Second Cut','Fox Mask leaves a key on surviving targets.'],['Quick Return','Return Address interrupts the target for 1s.']]
 },
 {name:'Tidecaller',role:'Healing and tides',weapon:'Tidefork',color:'#63ded4',maxHp:135,armor:4,strength:3,agility:5,intellect:9,
  intro:'Build a tide with each wave. Spend it to mend a friend or let it break against the whole shoreline.',
  lessons:[
   ['Bluewater',1.3,4,23,'enemy','Send a wave for 110% spell damage and gather one tide. Limit three.'],
   ['Pearl Diver',4,12,20,'ally','Heal for 145% healing power plus 55% per tide. A full tide also washes off bleed.'],
   ['Silver Run',10,9,18,'enemy','A silver fish leaps between up to three enemies for 85% spell damage each. Gain a tide per hit.',6],
   ['Deep Anchor',14,14,18,'enemy','Interrupt, root for 4s and deal 95% spell damage.'],
   ['Reef Crown',23,17,20,'ally','Crown a friend for 8s. They take 22% less damage and gain 16 mana.'],
   ['Whalesong',54,28,0,'self','Heal allies within 14m for 240% healing power. Fill your tide and cleanse chill.',14],
   ['Turning Basin',16,22,22,'ground','Four pulses heal allies for 50% healing power and strike enemies for 33% spell damage.',5],
   ['Sounding Horn',13,10,20,'ally','Clear bleed and silence. Restore 125% healing power and a tide.'],
   ['Mother of Pearl',23,16,20,'ally','A shell absorbs 230% healing power for 7s.'],
   ['Winter Breaker',19,21,22,'enemy','Shatter your tide for 145% spell damage plus 70% per tide. Freeze nearby foes for 2s.',4]
  ],talents:[['Safe Harbour','Pearl Diver restores 6 mana to the recipient.'],['Undercurrent','Silver Run reaches a fourth enemy.'],['Low Water','Winter Breaker retains one tide.']]
 },
 {name:'Forgeheart',role:'Heat and defence',weapon:'Kiln Maul',color:'#ff9755',maxHp:195,armor:13,strength:8,agility:4,intellect:5,
  intro:'Meet blows with hot iron. Stock the furnace, then turn its heat into protection or a devastating impact.',
  lessons:[
   ['Rivet Driver',1.41,4,4,'enemy','Drive a rivet for 125% physical. Build one heat, up to three, and generate extra threat.'],
   ['Bank the Fire',8,9,0,'self','Spend heat to absorb 140% physical plus 95% per heat for 7s. Each absorbed hit returns one heat.'],
   ['Tow Chain',11,10,16,'enemy','Pull the target, deal 110% physical and force it to attack you for 5s.'],
   ['Bull Bell',16,14,0,'self','Taunt nearby enemies for 6s and interrupt their casts. Gain one heat per foe.',7],
   ['Anvil Choir',22,15,0,'self','The party within 10m takes 22% less damage for 6s.',10],
   ['Last Foundry',50,29,0,'self','Fill your heat, gain a barrier of 350% physical and stun nearby enemies for 2s.',7],
   ['Fault Line',15,18,16,'ground','Open a seam of molten rock for four pulses of 48% physical. Each pulse renews your taunt.',4],
   ['Cracked Bell',12,10,5,'enemy','Deal 120% physical and interrupt. A successful interrupt fills your heat.'],
   ['Blacksteel',24,18,0,'self','Take 35% less damage for 7s. Hits build heat.'],
   ['Falling Forge',17,23,5,'enemy','Release your heat for 150% physical plus 85% per heat. Nearby foes take half.',4]
  ],talents:[['Ash Guard','Bank the Fire restores 5% maximum health.'],['Chain Gang','Tow Chain also roots the foe for 2s.'],['Smelter','Falling Forge immediately resets Rivet Driver.']]
 }
]
export const newBuffs={
 smoke:[2,'Smoke Vial','Evade one attack and prime your knives.'],
 keys:[10,'Borrowed Keys','Latchpick cuts another key.'],
 reef:[16,'Reef Crown','Damage taken reduced by 22%.'],
 ironhide:[32,'Blacksteel','Damage taken reduced by 35%. Hits grant heat.']
}
export const tools=['knives','trident','maul']
