// Stable equipment profiles. A weapon specialises, while clothes and
// jewellery allow hybrid builds. All calculations run on the realm.
export function attributes(id,{slot,c,set,power:n=0}){
 if(!n)return {}
 if(slot==='weapon'){
  if(c===1||c===2||c===5)return {intellect:n}
  if(c===3||c===4)return {agility:n,strength:Math.ceil(n/2)}
  return {strength:n}
 }
 const main=['robe','jade','voice','seer','moontear','pendant','sprout','eclipse','shellsong','roseheart'].includes(id)?'intellect':
  ['wing','grips','braid','quillband','ouroband'].includes(id)?'agility':
  ['visor','fists','sun','signet'].includes(id)?'strength':
  ({briar:'intellect',night:'intellect',silken:'agility',vale:'agility',cinder:'strength',rosen:'strength'})[set]||
  ({ring:'agility',charm:'intellect',chest:'strength',feet:'agility',shirt:'intellect'})[slot]||'strength'
 const minor=Math.floor(n*.4)
 const other=main==='strength'?'agility':main==='agility'?'intellect':'strength'
 return {[main]:n-minor,[other]:minor}
}
export const manaPool=intellect=>80+4*intellect
export function manaRate(p){
 const extra=p.talents[2]*2+(p.buffs.honey?2:0)+(p.buffs.toffee?1:0)
 return (p.combat>0?3:14)+extra
}
export function derived(strength,agility,intellect){
 return {
  strength,agility,intellect,
  physical:8+strength+Math.floor(agility/2),
  spellPower:10+intellect,
  healingPower:10+Math.round(intellect*1.25),
  crit:Math.min(.5,.05+agility*.0045),
  maxMana:manaPool(intellect)
 }
}
