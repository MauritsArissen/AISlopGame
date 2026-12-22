// Every lesson has four permanent ranks. Stagger upgrades so that even a
// veteran has a reason to return to the trainer throughout the campaign.
const upgrades=[
 [4,9,14],[5,10,15],[6,11,16],[7,12,17],[8,13,18],
 [11,15,18],[4,10,16],[6,12,17],[8,13,18],[11,14,18]
]
const durations=new Set([20,21,22,26,34,38,42,44,48,54,64,68])
const recovery=new Set([7,9,18,63,65])
const labels=['I','II','III','IV']

// The combat code applies rank potency to power coefficients once. Ratios
// of missing health or damage already dealt remain constant. Export prose
// for the actual purchased rank so the book never shows a rank I preview
// over a rank IV action.
function describe({k,text},duration,scale){
 if(duration)return text.replace(/(\d+)s\b/,(_,v)=>(Number(v)+duration)+'s')
 if(scale===1)return text
 return text.replace(/(\d+)%/g,(token,value)=>{
  if(k===27&&token==='25%'||k===10&&token==='30%')return token
  return Math.round(Number(value)*scale*10)/10+'%'
 })
}
export function graded(spell){
 const {id,k,level,price}=spell
 const growth=durations.has(k)?'duration':recovery.has(k)?'recovery':'potency'
 const ranks=[level,...upgrades[id]].map((level,i)=>{
  const bonus=i*12
  const duration=growth==='duration'?i:0
  const scale=growth==='potency'?1+bonus/100:1
  const tempo=growth==='recovery'?1-i*.06:1
  const benefit=!i?'Base effect':duration?'+'+i+'s duration':tempo<1?'-'+(6*i)+'% cooldown':'+'+bonus+'% potency'
  return {label:labels[i],level,price:i?level*(i+1):price,scale,duration,tempo,benefit,text:describe(spell,duration,scale)}
 })
 return {...spell,growth,ranks}
}

export function knownRank(p,id){
 return p.learned.includes(id)?p.ranks?.[id]||1:0
}

export function castValues(spell,p){
 const rank=knownRank(p,spell.id)
 const {scale,duration,tempo}=spell.ranks[Math.max(0,rank-1)]
 const affected=p.spec===1?[2,3]:[7,8]
 const quick=affected.includes(spell.id)?1-.06*p.talents[5]:1
 const refined=p.spec===1&&spell.id===1?1+.1*p.talents[4]:1
 return {...spell,rank,scale:scale*refined,duration,cd:spell.cd*tempo*quick}
}
