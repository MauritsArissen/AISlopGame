import {markets} from './markets.mjs'
import {guilds} from '../catalog/guilds.mjs'

// A delivery is made in person. Move a market and its vendor, pin and
// delivery check follow the front edge of the awning.
const customers=[
 ['trill','rose-roses','Trill Underbough','Court florist',2,['bud','rose','roseoil','ribbon'],
  'His Grace has a luncheon with his mother. She says he was born under a lucky star. I usually sneak a four-leaf clover in, just in case.'],
 ['chanter','kiln-gems','Chanter Pike','Shift foreman',0,['ore','iron','quartz','wire'],
  'Last canary flew off and took the night shift with her. Bring me one I can wind up at dawn. The song only needs to last a minute.'],
 ['nettle','reed-catch','Nettle Lowtide','Shell collector',3,['fish','shell','trout','feast'],
  'Our band has gone on tour. Will you build me a little box that plays the tune of the tide? My youngest can’t sleep without it.'],
 ['sage','arbor-roots','Sage Acorn','Maker of ballads',2,['lily','curlfern','glowcap','thread'],
  'I promised the heart tree a birthday song. Now I need an instrument that will stay in tune through a downpour. The tree likes to weep.'],
 ['azra','silk-gems','Azra Wideawake','Antiquary',1,['pottery','goldleaf','turquoise','vessel'],
  'We found a jar that keeps the spring cool all summer. Or we did, until the camel sat on it. I have all the pieces here.'],
 ['nim','penny-honey','Nim Pennyworth','Bee wrangler',0,['bud','bread','wax','toffee'],
  'I want a rooster on my roof. A very quiet one that lets me know when the river wind is about to carry my bees away.'],
 ['piers','cross-honey','Piers Tart','Festival judge',3,['bread','bud','lily','rubytart'],
  'I sat on the jubilee cake. Judging begins at six. Don’t worry about the little sugar people. I’ve got those in a bag.'],
 ['rill','moss-dyes','Rill Bluebell','Dyer of shadows',1,['ink','thread','lily','polish'],
  'I promised the moths a dance under the moon. Nobody mentioned the fog. Can you bottle a little moonlight for the occasion?'],
 ['ray','rookery-catch','Ray Gulliver','Lookout',3,['fish','thread','eel','bread'],
  'The gulls have learned my face, my hours and the colour of my lunchbox. Make me a hawk I can keep on a string.'],
 ['tanna','fox-rope','Tanna Trott','Pack master',0,['leather','thread','hawser','saddle'],
  'I ride the mail run in winter. Last year the frost stuck me to my saddle. Let’s see whether a little fur will save us both some trouble.'],
 ['wren','haven-dyes','Wren Little','Toy painter',2,['polish','bud','thread','hide'],
  'My niece asked for a horse. My sister says I can buy one if it fits beside the stove. Can we get away with a rocker?'],
 ['opal','lion-gems','Opal Noon','Wardrobe mistress',1,['quartz','wire','gold','chain'],
  'The lead in The Peacock’s Bride wants the whole audience to see him sparkle in the back row. I have persuaded him to wear a brooch.']
]
export const merchants=customers.map(([id,stall,name,role,c,shop,say],i)=>{
 const {stand,q,town}=markets.find(m=>m.id===stall)
 const {product}=guilds.find(g=>g.npc===id)
 return {id,name,role,...stand,angle:q*Math.PI/2,face:78+i,c,shop,say,guild:product,town}
})
