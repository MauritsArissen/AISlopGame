import * as sunwarden from './sunwarden.mjs'
import * as riftweaver from './riftweaver.mjs'
import * as thornkeeper from './thornkeeper.mjs'
import * as stormstrider from './stormstrider.mjs'
import * as shadehand from './shadehand.mjs'

const all=[sunwarden,riftweaver,thornkeeper,stormstrider,shadehand]
export const acts=Object.assign({},...all.map(kit=>kit.acts))
export const gifts=Object.assign({},...all.map(kit=>kit.gifts))
// Some buffs answer a strike or a heal by themselves.
const innate={
 1:[['mend',({r,p,t,n,over})=>riftweaver.echoes(r,p,t,n-over)]],
 3:[['hit',stormstrider.thunder]],
 4:[['hit',shadehand.flurry],['struck',shadehand.shadow]]
}
// Connect the talents a hero has chosen to the moments they wait for.
export function hookup(p){
 p.hooks={}
 for(const [event,run] of innate[p.c]||[])(p.hooks[event]??=[]).push({run,v:{}})
 for(const [key,v] of Object.entries(p.gifts))for(const [event,run] of Object.entries(gifts[key]||{}))(p.hooks[event]??=[]).push({run,v})
}
