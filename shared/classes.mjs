export const VERSION='0.10.0'
import {callings,newBuffs} from './callings.mjs'
export const CLASSES=[
 {name:'Sunwarden',role:'Tank',weapon:'Sunlance',color:'#ffbe4a',maxHp:185,armor:12,strength:6,agility:4,intellect:5,
  intro:'Bind foes to your shield. Every blow it turns aside becomes fire for your next lance.',
  skills:[
   ['Gilded Verdict',1.25,4,4,'125% power, +40% per charge. Spend charges to mend yourself. Spend 2 or more to ward nearby allies for 6s.'],
   ['Borrowed Dawn',12,20,0,'Absorb 350% power for 7s. Each blocked hit lights a charge of radiance, up to three.'],
   ['Oathchain',9,15,16,'Drag a foe to your side for 90% damage and force its attention for 5s. Gain a charge against immovable foes.'],
   ['Bell of Defiance',16,25,0,'Taunt all within 8m for 6s. Hit for 160% power. Interrupt a wind-up to refresh Borrowed Dawn.'],
   ['Last Sunrise',38,35,0,'Raise phoenix wings for 9s. Heal allies within 13m for 57% power each second. Gain full radiance.']
  ]},
 {name:'Riftweaver',role:'DPS',weapon:'Astral sceptre',color:'#c29bff',maxHp:122,armor:3,strength:2,agility:4,intellect:9,
  intro:'Leave echoes in time. Stack starlight on a target, then break it into a storm of shards.',
  skills:[
   ['Starfall Thread',1.4,4,23,'Strike for 105% power and leave a star on your foe for 9s. Store up to three stars.'],
   ['Prism Break',5,24,23,'Shatter stars for 90% + 110% each. Splash for half. At three stars, refresh Afterimage and echo the next Thread.'],
   ['Afterimage',12,15,0,'Blink back 7m. Stun foes left behind for 2s. Your next Thread within 6s strikes twice.'],
   ['Event Horizon',18,30,21,'Pull enemies within 7m into a singularity. Stamp each with two stars and deal 145% damage.'],
   ['Second Midnight',40,30,0,'Rewind the cooldowns of your other spells, restore 30% health and echo your next three threads.']
  ]},
 {name:'Thornkeeper',role:'Healer',weapon:'Heartwood staff',color:'#75e9ad',maxHp:145,armor:6,strength:3,agility:4,intellect:7,
  intro:'Tend a pack of your own. A spirit wolf fights at your side while your thorns feed the wounded.',
  skills:[
   ['Briar Bond',1.3,4,19,'Lash for 105% power and return 30% of the damage to the most wounded ally within 16m.'],
   ['Lantern Lily',6,23,20,'Mend for 180% power and 45% each second for 4s. For 8s, Briar Bond also heals the bearer.'],
   ['Kindred Fang',24,28,21,'Call a wolf for 16s. It bites for 59% spell damage each second. Retarget with Briar Bond.'],
   ['Deep Roots',13,22,18,'Root nearby enemies for 5s. Deal 125% power and gain 8 mana per foe. Rooted prey empowers your wolf for 6s.'],
   ['Mercy Rain',36,38,0,'Rain petals over nearby allies for 7s. Restore 80% power per second and revive nearby fallen party members.']
  ]},
 {name:'Stormstrider',role:'DPS',weapon:'Gale bow',color:'#72cfff',maxHp:135,armor:5,strength:5,agility:10,intellect:5,
  intro:'Ride the wind. Loose your first shot on the run, then let lightning leap between snared prey.',
  skills:[
   ['Skyneedle',1.15,4,25,'Strike for 100% physical. Shoot on the move to regain 2 mana and catch Tailwind for 4s.'],
   ['Forked Sky',5.5,20,24,'Deal 170% physical. Tailwind or a rooted target doubles the hit and arcs to two nearby foes. Tailwind adds a third arc.'],
   ['Cloudsnare',12,18,17,'Set a snare at your quarry’s feet. Root foes within 4m for 4s and deal 80% physical.'],
   ['Featherstep',15,12,0,'Leap 6m away. Gain 55% speed for 6s. Reset Forked Sky and fire it for free within 5s.'],
   ['Tempest Choir',32,35,24,'Call down five bolts in a 7m circle. Each deals 105% physical. The first bolt snares for 3s.']
  ]}
]
for(const {lessons,talents,...base} of callings){
 CLASSES.push({...base,skills:lessons.slice(0,5).map(([name,cd,cost,range,,text])=>[name,cd,cost,range,text])})
}
export const SKILL_LEVEL=[1,1,1,3,5]
export const TALENTS=[
 ['Heartwood','+28 maximum health and +4 armor per point.'],
 ['Firebrand','+4 Strength and +4 Intellect per point.'],
 ['Wayfarer','+5% movement speed and +2 mana per second per point.']
]
export const levelCap=18
export const xpFor=l=>400+118*(l-1)+13*(l-1)**2
export const heroicLevel=7
export const heroics=[
 ['Beacon Relay',44,30,18,'Dash to a party member or stand your ground. Give both of you 40% damage reduction for 8s and draw nearby threats.'],
 ['Borrowed Hour',56,25,0,'Save your position, health and mana for 7s. Recast to rewind. A lethal blow triggers the rewind automatically.'],
 ['Seed of Tomorrow',52,30,19,'Plant a seed on a friend for 12s. A killing blow blooms into 35% health instead. Otherwise the seed heals as it expires.'],
 ['Thunderhawk',39,28,25,'Send a hawk after your prey. Three dives each deal 135% physical and 55% to another nearby foe. Catch Tailwind on each dive.']
]
for(const {lessons} of callings){
 const [name,cd,cost,range,,text]=lessons[5]
 heroics.push([name,cd,cost,range,text])
}
// Icons refer to the dedicated 4 × 4 painted heroic and status atlas.
import {sustenance} from './catalog/provisions.mjs'
export const buffs={
 ...sustenance,
 ...Object.fromEntries(Object.entries(newBuffs).map(([id,[icon,name,note]])=>[id,{icon,name,note,sheet:'callings'}])),
 rested:{icon:7,sheet:'heirlooms',name:'Well rested',note:'You earn 25% more experience from defeated enemies. Rest in a tavern for eight seconds.'},
 molten:{icon:2,sheet:'arts',name:'Molten Aegis',note:'35% less damage. Each incoming hit lights a charge.'},
 parallax:{icon:6,sheet:'arts',name:'Parallax',note:'Your next two Starfall Threads echo once.'},
 bark:{icon:10,sheet:'arts',name:'Elderbark',note:'30% less damage. Receive 25% more healing.'},
 ghost:{icon:14,sheet:'arts',name:'Ghostwing',note:'Evade one strike, regain mana and prime a free second shot.'},
 survey:{icon:32,sheet:'items',name:'Surveyor',note:'Resources appear on the map within 85 metres.'},
 frost:{icon:10,sheet:'passes',name:'Snowmelt',note:'New chills and bleeds last half as long.'},
 brine:{icon:11,sheet:'passes',name:'Sweetclaw',note:'Every second harvest yields one extra material.'},
 stew:{icon:14,sheet:'passes',name:'Second breakfast',note:'Killing blows recover 6% health.'},
 honey:{icon:5,sheet:'heirlooms',name:'Orchard honey',note:'Restore 2 extra mana every second.'},
 relay:{icon:0,name:'Beacon Relay',note:'Damage taken reduced by 40%.'},
 borrowed:{icon:1,name:'Borrowed Hour',note:'Recast to return to your anchor. Lethal damage triggers it automatically.'},
 seed:{icon:2,name:'Seed of Tomorrow',note:'Survive the next killing blow with 35% health or heal for 18% when the seed blooms.'},
 hawk:{icon:3,name:'Thunderhawk',note:'Your hawk is following its target.'},
 corona:{icon:4,name:'Crown of Dawn',note:'Damage taken reduced by 18%. Does not stack with Beacon Relay.'},
 refraction:{icon:5,name:'Refraction',note:'Your next Starfall Thread echoes for free.'},
 petals:{icon:6,name:'Lantern petals',note:'Briar Bond heals you for an additional 24% of its damage.'},
 tailwind:{icon:7,name:'Tailwind',note:'Move 15% faster. Empowers Forked Sky and Rescue Kite.'},
 sunrise:{icon:8,name:'Last Sunrise',note:'Pulses of sunlight heal allies within 13 m.'},
 midnight:{icon:9,name:'Second Midnight',note:'Your next three threads repeat before time catches up.'},
 wild:{icon:10,name:'Pack instinct',note:'Your spirit wolf strikes twice as often.'},
 quiver:{icon:11,name:'Endless quiver',note:'Your next Forked Sky or Rescue Kite costs no mana.'},
 bleed:{icon:12,name:'Raking wound',note:'Bleed once per second for 4s.',harmful:true},
 silence:{icon:13,name:'Hushed',note:'Only your basic attack is available.',harmful:true},
 sap:{icon:13,sheet:'outfit',name:'King’s resin',note:'Gain 15% more healing from spells.'},
 chill:{icon:15,name:'Rime',note:'Movement speed reduced by 25%.',harmful:true}
}
export const slots=['head','shirt','chest','pants','feet','weapon','hands','ring','charm','bag']
export const qualities=['Poor','Common','Uncommon','Rare','Epic','Legendary']
export const colors=['#aaa8a1','#f5eee1','#5ce476','#59afff','#c77cff','#ff9e38']
