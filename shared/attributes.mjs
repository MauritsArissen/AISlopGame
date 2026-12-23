// Stable equipment profiles. A weapon specialises, while clothes and
// jewellery allow hybrid builds. All calculations run on the realm.
export function attributes(id,{slot,c,set,power:n=0}){
 if(!n)return {}
 if(slot==='weapon'){
  if(c===1||c===2)return {intellect:n}
  if(c===3||c===4)return {agility:n,strength:Math.ceil(n/2)}
  return {strength:n}
 }
 const main=['robe','jade','voice','seer','moontear','pendant','sprout','eclipse','shellsong','roseheart','obituary','humstone','choircrown'].includes(id)?'intellect':
  ['wing','grips','braid','quillband','ouroband','seventhlink','toothpick','drownedstar'].includes(id)?'agility':
  ['visor','fists','sun','signet','founderanvil','foundersbull','bellanchor'].includes(id)?'strength':
  ({briar:'intellect',night:'intellect',silken:'agility',vale:'agility',cinder:'strength',rosen:'strength'})[set]||
  ({ring:'agility',charm:'intellect',chest:'strength',feet:'agility',shirt:'intellect'})[slot]||'strength'
 const minor=Math.floor(n*.4)
 const other=main==='strength'?'agility':main==='agility'?'intellect':'strength'
 return {[main]:n-minor,[other]:minor}
}
export const manaPool=intellect=>80+4*intellect
// How much comes back in a second. Mana is a share of the whole pool and
// hurries once a fight is over. Focus and Energy never wait for anybody.
export function flow(p,pool='mana'){
 const more=1+(p.mods?.regen||0)/100
 if(pool!=='mana')return (pool==='focus'?6:14)*more
 return p.maxMana*(p.combat>0?.014:.06)*more+(p.buffs.honey?2:0)+(p.buffs.toffee?1:0)
}
// A bow mends as well as it wounds. Classes that fight with their hands heal
// with whichever is stronger, so nobody needs a second set of clothes.
export function derived(strength,agility,intellect,{power=0,crit=0,mana=0,pool=0}={},c,kind='mana'){
 const more=1+power/100
 const physical=Math.round((8+strength+Math.floor(agility/2))*more)
 const mending=Math.round((10+Math.round(intellect*1.25))*more)
 return {
  strength,agility,intellect,physical,
  spellPower:Math.round((10+intellect)*more),
  healingPower:c===1||c===2||c===undefined?mending:Math.max(mending,physical),
  crit:Math.min(.6,.05+agility*.0034+intellect*.0012+crit/100),
  maxMana:kind==='mana'?Math.round(manaPool(intellect)*(1+mana/100)):100+pool
 }
}
