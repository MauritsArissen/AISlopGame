import {CLASSES,SKILL_LEVEL,heroicLevel,heroics,TALENTS} from './classes.mjs'

// A slot here is a stable spell ID within a class. A player can bind each ID
// to any action key. The effect index stays stable for replay and animation.
import {callings} from './callings.mjs'
import {paths,variants,alternateCapstones} from './specializations.mjs'
import {graded} from './ranks.mjs'
const aims=[
 ['enemy','self','enemy','self','self','ally'],
 ['enemy','enemy','self','enemy','self','self'],
 ['enemy','ally','enemy','enemy','self','ally'],
 ['enemy','enemy','enemy','self','enemy','enemy']
]
const arts=[
 [
  ['Solar Kiln',15,24,16,'Ignite a circle for four pulses of 55% power. Each pulse that hits a foe lights one charge of radiance.'],
  ['Oathbreaker',12,12,16,'Hurl a lance for 120% power. Interrupt a wind-up to gain two charges of radiance and 18 mana.'],
  ['Molten Aegis',24,18,0,'Reduce damage taken by 35% for 6s. Each hit you endure gives a charge of radiance, even without a barrier.'],
  ['Noonfall',19,28,5,'Drop the sun on one foe for 185% power plus up to 280% as its health falls. A kill restores 25% health.']
 ],[
  ['Astral Well',16,26,22,'A well of starlight strikes three times for 55% power, leaving a star on each enemy every second.'],
  ['Glass Needle',13,12,23,'Interrupt a wind-up and deal 115% power. A successful interrupt instantly fills all three stars.'],
  ['Parallax',25,20,0,'Gain a barrier worth 250% power for 6s. Your next two Starfall Threads echo once during that time.'],
  ['Falling Comet',21,30,24,'Call a comet on one foe. After 2s it deals 190% power plus 75% per star at impact. Keeps the stars.']
 ],[
  ['Bramblebed',17,28,20,'Plant a grove for four pulses. Each pulse damages enemies for 35% power and heals allies for 50% power.'],
  ['Mothlight',11,14,20,'Cleanse bleed, hush and chill even while hushed. Heal an ally or yourself for 110% power plus 60% per effect removed.'],
  ['Elderbark',25,19,20,'Shield a friend or yourself for 8s. Reduce damage taken by 30% and increase healing received by 25%.'],
  ['Red Harvest',18,24,19,'Thorns rend a foe for 185% power. Rooted prey suffer double damage. Half the damage heals your most wounded ally.']
 ],[
  ['Stormglass Mine',14,21,24,'Place a mine for 8s. The first enemy inside triggers 205% power, a 3s root and grants Tailwind for 4s.'],
  ['Stillwind',12,10,25,'Fire a pinion for 125% power and interrupt. Breaking a wind-up grants Tailwind and resets Forked Sky.'],
  ['Ghostwing',24,18,0,'Evade the next strike within 5s. A successful dodge restores 20 mana and primes a free Forked Sky.'],
  ['Horizon Pin',16,25,28,'Pierce one target for 125% power plus 8% per metre. Pierce rooted foes for another 100% power.']
 ]
]
const levels=[...SKILL_LEVEL,heroicLevel,1,2,4,8]
const areas=[[0,0,0,8,13,6],[0,5,5,7,0,0],[0,0,0,6,13,0],[0,8,4,0,7,6]]
for(const {lessons} of callings){
 aims.push(lessons.map(row=>row[4]))
 areas.push(lessons.map(row=>row[6]||0))
 arts.push(lessons.slice(6).map(([name,cd,cost,range,,text])=>[name,cd,cost,range,text]))
}
export const spellbooks=CLASSES.map(({skills},c)=>[...skills,heroics[c],...arts[c]].map(([name,cd,cost,range,text],id)=>graded({
 id,name,cd,cost,range,text,level:levels[id],price:levels[id]===1?0:levels[id]*3,
 k:c>=4?40+(c-4)*10+id:id<5?5*c+id:id===5?20+c:24+c*4+id-6,
 aim:aims[c][id]??(id===6?'ground':c===2&&id<9?'ally':id===8?'self':'enemy'),
 radius:c>=4?areas[c][id]:id===6?[4.5,5,5,4][c]:(areas[c][id]||0)
})))

const practices=[
 ['Hearthfire','Receive 7% more healing per rank.'],
 ['Wide Orbit','Ground spells deal 10% more damage and healing per rank.'],
 ['Quick Study','Reduce the cooldowns of your level 2 and 4 spells by 6% per rank.']
]
const capstones=[
 [
  ['Steady Light','Each hit absorbed by Borrowed Dawn restores 8 mana.'],
  ['Emberkeeper','Spend at least two charges on Gilded Verdict to keep one.'],
  ['Iron Tether','Oathchain reduces the remaining cooldown of Borrowed Dawn by 4s.']
 ],[
  ['Phase Veil','Afterimage shields you for 150% power for 5s.'],
  ['Afterglow','Prism Break leaves one star on its primary target.'],
  ['Fold Time','Afterimage also resets Prism Break.']
 ],[
  ['Old Growth','Lantern Lily also gives its target 4s of Elderbark.'],
  ['Blood Blossom','Briar Bond returns twice as much health from rooted foes.'],
  ['Hunting Season','Deep Roots extends your active wolf by 6s.']
 ],[
  ['Wind Wall','Featherstep shields you for 150% power for 5s.'],
  ['Slipstream','Forked Sky in Tailwind cuts 3s off Featherstep.'],
  ['Crosswind','Moving Skyneedle shots bring Stormglass Mine 2s closer to ready.']
 ]
]
capstones.push(...callings.map(row=>row.talents))
const tree=(middle,final)=>[...TALENTS,...middle,...final].map(([name,text],id)=>({
 name,text,max:id<3?5:id<6?3:1,parent:id<3?null:id-3,required:id<3?0:2
}))
export const talentTrees=CLASSES.map((_,c)=>tree(practices,capstones[c]))
export const pathsByClass=paths.map((pair,c)=>pair.map((path,spec)=>{
 const spells=spec?spellbooks[c].map(lesson=>graded({...lesson,...variants[c][lesson.id]})):spellbooks[c]
 const middle=[
  path.role==='Tank'?['Footwork','Take 3% less damage per rank.']:
  path.role==='Healer'?['Tender Care','Heal for 5% more per rank.']:
  ['Finish Line','Deal 6% more damage per rank to foes below 35% health.'],
  [['High Sun','Gilded Verdict'],['Stolen Seconds','Reprise'],['Wicked Barbs','Strangler Lily'],
   ['Wingbeat','Rescue Kite'],['Steel Nerve','Crossed Blades'],['Wave Crest','Breaking Wave'],
   ['Flash Fire','Vent Heat']][c].map((s,i)=>i===0?s:s+' gains 10% potency per rank.'),
  ['Light Touch','Third and fourth spells recover 6% faster per rank.']
 ]
 return {...path,spells,tree:spec?tree(middle,alternateCapstones[c]):talentTrees[c]}
}))
export const pathFor=p=>pathsByClass[p.c][p.spec===1?1:0]
export const startingBar=()=>['s:0','s:1',...Array(7).fill('')]
