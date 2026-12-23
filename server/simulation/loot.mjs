import {creature} from './visibility.mjs'
import {beasts,dist,lineOfSight} from '../../shared/world.mjs'
import {fieldWardrobe} from '../../shared/catalog/vestments.mjs'
import {fieldArm} from '../../shared/catalog/armory.mjs'
import {junkDrops} from '../../shared/catalog/castoffs.mjs'
import {items,questDrops,bonusPrize,guaranteedDrops} from '../../shared/content.mjs'
import {levelCap} from '../../shared/classes.mjs'
import {relics,calling} from '../../shared/catalog/tollgrave.mjs'
import {xp} from './character.mjs'
import {advance,needsFind} from './quests.mjs'
import {add} from './inventory.mjs'

// A find is bound to the current objective, does not fill a bag slot and
// cannot be sold. The client can request a body, never its contents.
// The wardens of Tollgrave keep something for everyone who came along, most
// often a piece that hero can use, and now and then a weapon as well.
const kept={tallow:.6,sexton:.6,unrung:1}
function heirloom(p,a,goods){
 const pieces=relics[a.type],own=pieces[calling(p.c)]
 if(Math.random()<kept[a.type])goods[Math.random()<.8?own:pieces[Math.floor(Math.random()*pieces.length)]]=1
 if(Math.random()<.4)goods[fieldArm(p.c,a.level+2,true,Math.random())]=1
 goods.gravemoney=a.type==='unrung'?2:1
}
export function reward(p,a,now){
 // Whatever a warden calls up belongs to the warden.
 if(a.master)return
 const base=beasts[a.type][5]
 const gap=p.level-a.level
 const exp=p.level===levelCap?0:Math.round(base*(p.buffs.rested?1.25:1)*(p.buffs.solcake?1.1:1)*(p.gear.charm==='compass'?1.1:1)*(gap<=1?1:gap===2?.7:gap===3?.4:gap===4?.15:.04))
 p.kills++;xp(p,exp);advance(p,'kill',a.type)
 const prize=bonusPrize(a.type,Math.random())
 const goods=Object.fromEntries([...guaranteedDrops[a.type],prize].map(id=>[id,1]))
 if(relics[a.type])heirloom(p,a,goods)
 else if(a.level>=3&&Math.random()<(a.boss?.248:.021))goods[fieldArm(p.c,a.level,a.boss,Math.random())]=1
 else if(a.level>=3&&Math.random()<(a.boss?.314:.039))goods[fieldWardrobe(a.level,a.boss)]=1
 const salvage=junkDrops[a.type]
 if(salvage&&Math.random()<.32)goods[salvage[Math.floor(Math.random()*salvage.length)]]=1
 const finds=Object.keys(questDrops).filter(id=>questDrops[id]===a.type&&needsFind(p,id))
 p.loot[a.id]={serial:a.death,expires:now+a.recover,coins:3+a.level*2,items:goods,finds}
 if(p.kills===1)p.tell('Right-click a sparkling body or press F nearby to loot.','quest')
 if(exp)p.tell('+'+exp+' XP  •  '+a.name,'loot')
}

export function claim(r,p,{id,serial}){
 if(typeof id!=='string'||!Object.hasOwn(p.loot,id))return
 const parcel=p.loot[id],a=creature(r,id)
 if(!a||a.hp||parcel.serial!==serial||a.death!==serial)return
 if(dist(p,a)>4.8||!lineOfSight(p,a))return p.fail('Move closer to the body.')
 const received=[]
 if(parcel.coins){
  p.coins+=parcel.coins;received.push(parcel.coins+' copper');parcel.coins=0
 }
 for(const key of parcel.finds)if(needsFind(p,key)){
  advance(p,'collect',key)
  received.push(items[key].name)
 }
 parcel.finds=[]
 for(const [key,n] of Object.entries(parcel.items))if(add(p,key,n)){
  delete parcel.items[key];received.push(items[key].name)
 }
 if(received.length)p.tell(received.join('  •  '),'loot','loot')
 if(!Object.keys(parcel.items).length)delete p.loot[id]
 else p.fail('Your bags are full. The remaining items are still on the body.')
}
