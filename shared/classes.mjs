export const VERSION='0.14.0'
import sunwarden from './kits/sunwarden.mjs'
import weaver from './kits/weaver.mjs'
import thornkeeper from './kits/thornkeeper.mjs'
import fletcher from './kits/fletcher.mjs'
import shadehand from './kits/shadehand.mjs'
import {pictures} from './kits/pictures.mjs'
import {sustenance} from './catalog/provisions.mjs'

export const kits=[sunwarden,weaver,thornkeeper,fletcher,shadehand]
// A picture is a square of a sheet, such as heroics:12, or a painting by name.
export function picture(ref){
 const [sheet,index]=ref.split(':')
 if(index)return {sheet,icon:Number(index)}
 const found=pictures.get(ref)
 if(!found)throw Error('Nobody painted '+ref)
 return found
}
export const slug=name=>name.toLowerCase().replace(/[^a-z]/g,'')
export const CLASSES=kits.map(({name,weapon,color,maxHp,armor,strength,agility,intellect,intro,paths})=>({
 name,weapon,color,maxHp,armor,strength,agility,intellect,intro,role:paths[0].role
}))
// Two callings closed their schools long ago. Their heroes keep every level,
// coin and keepsake and wake up in the nearest living tradition.
export const retired={5:{c:2,spec:[0,1]},6:{c:0,spec:[0,1]}}
export const levelCap=18
export const xpFor=l=>400+118*(l-1)+13*(l-1)**2

export const buffs={
 ...sustenance,
 ...Object.fromEntries(kits.flatMap(kit=>Object.entries(kit.buffs)).map(([id,{icon,...rest}])=>[id,{...picture(icon||id),...rest}])),
 quickstep:{...picture('spells:0'),name:'Quickened step',note:'Run 50% faster while the bell rings.',speed:.5},
 secondpeal:{...picture('spells:3'),name:'Second Peal',hold:true,note:'Each time your whole company falls in Tollgrave, you deal and heal 10% more and take 7% less damage. Up to five times.'},
 rested:{icon:7,sheet:'heirlooms',name:'Well rested',note:'You earn 25% more experience from defeated enemies. Rest in a tavern for eight seconds.'},
 survey:{icon:32,sheet:'items',name:'Surveyor',note:'Resources appear on the map within 85 metres.'},
 frost:{icon:10,sheet:'passes',name:'Snowmelt',note:'New chills and bleeds last half as long.'},
 brine:{icon:11,sheet:'passes',name:'Sweetclaw',note:'Every second harvest yields one extra material.'},
 stew:{icon:14,sheet:'passes',name:'Second breakfast',note:'Killing blows recover 6% health.'},
 honey:{icon:5,sheet:'heirlooms',name:'Orchard honey',note:'Restore 2 extra mana every second.'},
 sap:{icon:13,sheet:'outfit',name:'King’s resin',note:'Gain 15% more healing from spells.'},
 bleed:{icon:12,sheet:'heroics',name:'Raking wound',note:'Bleed once per second for 4s.',harmful:true},
 silence:{icon:13,sheet:'heroics',name:'Hushed',note:'Only your basic attack is available.',harmful:true},
 chill:{icon:15,sheet:'heroics',name:'Rime',note:'Movement speed reduced by 25%.',harmful:true}
}
export const slots=['head','shirt','chest','pants','feet','weapon','hands','ring','charm','bag']
export const qualities=['Poor','Common','Uncommon','Rare','Epic','Legendary']
export const colors=['#aaa8a1','#f5eee1','#5ce476','#59afff','#c77cff','#ff9e38']
// What a hero can leave on a foe for everybody to see. A list on the wire
// names them by their place here.
export const marks=Object.fromEntries([...kits.flatMap(kit=>Object.entries(kit.marks||{})),
 ['enraged',{icon:'rage',name:'Enraged',note:'Deals more damage. The right shot calms it.'}]
].map(([id,{icon,...rest}])=>[id,{...picture(icon||id),...rest}]))
export const markIds=Object.keys(marks)
