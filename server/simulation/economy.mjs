import {dist,npcs,lineOfSight} from '../../shared/world.mjs'
import {items} from '../../shared/content.mjs'
import {add,take,exchange} from './inventory.mjs'
import {buffs} from '../../shared/classes.mjs'
import {grant} from './buffs.mjs'
import {sip} from './impact.mjs'
import {keepTool} from './guilds.mjs'
import {hail} from './post.mjs'

const close=(p,n)=>n&&dist(p,n)<4.8&&lineOfSight(p,n)
const resale=(item,ordered)=>Math.max(1,Math.floor(item.price*(ordered?80:45)/100))
function changeGear(p,slot,id){
 const prev=p.gear[slot]
 if(prev===id)return
 const capacity=slot==='bag'?16+(items[id]?.slots||0):p.capacity
 const result=exchange(p.inventory,id?{[id]:1}:{},prev?{[prev]:1}:{},capacity)
 if(!result)return p.fail('Make room in your bags first.')
 p.inventory=result
 if(id)p.gear[slot]=id
 else delete p.gear[slot]
 p.refresh()
}
export function economy(p,m,r){
 const {t,id}=m
 const item=typeof id==='string'&&Object.hasOwn(items,id)?items[id]:null
 if(t==='unequip'){
  if(typeof id!=='string'||!Object.hasOwn(p.gear,id))return
  if(p.combat)return p.fail('Leave combat first.')
  return changeGear(p,id,null)
 }
 if(!item&&t!=='sellJunk')return
 if(t==='use'&&p.inventory[id]){
  if(item.tool)return keepTool(p,id)
  if(item.slot){
   if(p.combat)return p.fail('Leave combat first.')
   if(item.c!=null&&item.c!==p.c)return p.fail('Wrong class.')
   if(p.level<(item.level||1))return p.fail('Requires level '+item.level+'.')
   return changeGear(p,item.slot,id)
  }else if(item.buff){
   if(p.combat)return p.fail('Leave combat first.')
   if(item.food&&p.food)return p.fail('Still recovering.')
   take(p,id)
   grant(r,p,item.buff,buffs[item.buff].seconds||300)
   if(item.food){
    p.food=5
    p.hp=Math.min(p.maxHp,p.hp+Math.ceil(p.maxHp*.35))
   }
   p.tell('Used '+item.name,'loot',item.food||['cake','stew'].includes(id)?'loot':'drink')
  }else if(item.heal||item.focus){
   if(item.food&&p.combat)return p.fail('You cannot eat in combat.')
   if(item.food?p.food:p.tonic)return p.fail('Still recovering.')
   if(item.focus&&p.energy>=p.maxMana||item.heal&&p.hp>=p.maxHp&&id!=='feast')return p.fail('Already full.')
   if(item.food)p.food=5
   else p.tonic=14
   if(id==='feast'){p.fed=300;p.refresh()}
   if(item.heal)p.hp=Math.min(p.maxHp,p.hp+Math.ceil(p.maxHp*item.heal))
   if(item.focus)sip(p,item.focus)
   take(p,id);p.tell('Used '+item.name,'loot',item.food?'loot':'drink')
  }else if(item.mount&&!p.horse){
   take(p,id);p.horse=true;p.tell('Chestnut learned • Press R to ride.','level')
  }else p.fail('This item cannot be used directly.')
  return
 }
 if(!['buy','sell','deposit','withdraw','sellJunk'].includes(t))return
 const npc=npcs.find(n=>n.id===m.npc)||hail(r,p,m.npc)
 if(!close(p,npc))return p.fail('Return to the merchant.')
 if(!npc.shop?.length)return
 if(t==='sellJunk'){
  const stacks=Object.entries(p.inventory).filter(([id])=>items[id]?.junk)
  if(!stacks.length)return p.fail('No vendor junk in your bags.')
  const copper=stacks.reduce((sum,[id,n])=>sum+resale(items[id],npc.order===id)*n,0)
  for(const [id] of stacks)delete p.inventory[id]
  p.coins+=copper
  return p.tell('Sold '+stacks.length+' stacks of junk • +'+copper+' copper','loot','coin')
 }
 if(t==='buy'&&npc.shop.includes(id)){
  if(p.coins<item.price)return p.fail('Not enough copper.')
  if(!add(p,id))return p.fail('Your bags are full.')
  p.coins-=item.price
  p.tell('Purchased '+item.name,'loot','coin')
 }else if(t==='sell'&&take(p,id)){
  const price=resale(item,npc.order===id);p.coins+=price
  p.tell('Sold '+item.name+' • +'+price+' copper','loot','coin')
 }else if(npc.id==='ness'){
  if(t==='deposit'&&take(p,id))p.bank[id]=(p.bank[id]||0)+1
  if(t==='withdraw'&&p.bank[id]){
   if(!add(p,id))return p.fail('Your bags are full.')
   if(!--p.bank[id])delete p.bank[id]
  }
 }
}
