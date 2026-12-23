// Compile the class kits into lessons, talent trees and one arsenal. A lesson
// keeps its ID and purchased rank across both specializations of a class.
import {kits,picture} from './classes.mjs'

export const lessons=10
export const barSlots=12
const levels=[1,1,1,1,2,3,4,5,7,8]
const upgrades=[[4,9,14],[5,10,15],[6,11,16],[7,12,17],[8,13,18],[9,13,17],[10,14,18],[11,15,18],[12,15,17],[13,16,18]]
const labels=['I','II','III','IV']
const plain=['cd','cost','cast','channel','every','range','radius','gain','spend','below','charges','mobile']
const switches=['aim','reflex','hushproof','all']
const powered='dhaq'
const tidy=n=>Math.round(n*100)/100

// Numbers read the same in the spellbook, in the trainer's offer and in the
// realm. Without a hero at hand they appear as a share of their power.
export function phrase(kind,value,power){
 const n=tidy(value)
 if(kind==='d'||kind==='h'||kind==='a')return power?Math.round(value*power)+(kind==='h'?' health':' damage'):Math.round(value*100)+'% power'
 return kind==='t'?n+'s':kind==='p'||kind==='q'?Math.round(value*10)/10+'%':kind==='m'?n+'m':String(n)
}
const token=/\[(\w+)\]/g
function ability(key,{name,icon,text,show,...row},id,level){
 const spell={id,key,name,...picture(icon),level,charges:1,cd:0,cost:0,cast:0,channel:0,every:0,range:0,radius:0,gain:0,spend:0,below:0,mobile:0,reflex:false,hushproof:false,all:false,n:{}}
 for(const [field,value] of Object.entries(row)){
  if(plain.includes(field)||switches.includes(field))spell[field]=value
  else spell.n[field]={kind:value[0],value:Number(value.slice(1))}
 }
 const order=[...text.matchAll(token)].map(m=>m[1])
 for(const field of order)if(!spell.n[field]&&!plain.includes(field))throw Error(key+' names an unknown number: '+field)
 spell.order=order
 let i=0
 spell.words=text.replace(token,()=>'{'+i+++'}')
 spell.potent=Object.values(spell.n).some(v=>powered.includes(v.kind))
 return spell
}
export const kindOf=(spell,field)=>spell.n[field]?.kind||(field==='radius'?'m':'n')
const read=(spell,field)=>spell.n[field]?spell.n[field].value:spell[field]
function grade(spell){
 const {potent,level,id}=spell
 const steps=id<lessons?[level,...upgrades[id]]:[1,7,12,16]
 const ranks=steps.map((level,i)=>{
  const scale=potent?1+.12*i:1,tempo=potent?1:1-.06*i
  const benefit=!i?'Base effect':potent?'+'+12*i+'% potency':'−'+6*i+'% recovery'
  const values=spell.order.map(field=>{
   const kind=kindOf(spell,field),value=read(spell,field)
   return phrase(kind,powered.includes(kind)?value*scale:value)
  })
  return {label:labels[i],level,price:id>=lessons||steps[0]===1&&!i?0:i?level*(i+1):level*3,scale,tempo,benefit,text:spell.words.replace(/\{(\d+)\}/g,(_,n)=>values[n])}
 })
 return {...spell,text:ranks[0].text,growth:potent?'potency':'recovery',ranks}
}

// Talents. Rows of letters place the nodes. A line joins each node to its
// neighbours in the row above, and a lone node to that whole row.
const gates=[[0,1,2,4,6],[0,1,2,4,5,7]]
function grow(tree,side,offset,abilities,first){
 const spots={},rows=tree.layout.map((line,y)=>[...line].flatMap((letter,x)=>{
  if(letter==='.')return []
  spots[letter]={x,y};return [letter]
 }))
 const letters=Object.keys(spots).sort(),ids=Object.fromEntries(letters.map((l,i)=>[l,offset+i]))
 let granted=first
 return letters.map(letter=>{
  const {x,y}=spots[letter],def=tree[letter],above=rows[y-1]||[]
  const near=d=>above.filter(l=>Math.abs(spots[l].x-x)<=d)
  const from=(rows[y].length===1?above:near(1).length?near(1):near(2)).map(l=>ids[l])
  const node={id:ids[letter],letter,side,x,y,from,gate:gates[side][y],max:def.max||1}
  if(def.grants){
   const spell=abilities[def.grants]
   if(!spell)throw Error('A talent grants an unknown ability: '+def.grants)
   return {...node,kind:'active',spell:granted++,key:def.grants,name:spell.name,...picture(spell.icon),words:'',values:[]}
  }
  if(def.choice)return {...node,kind:'choice',options:def.choice.map(leaf),name:def.choice.map(o=>o.name).join(' or '),...picture(def.choice[0].icon),words:'',values:[]}
  return {...node,kind:'passive',...leaf(def)}
 })
}
const shape=['name','icon','max','text','key','stat','tune']
function leaf(def){
 const n=Object.fromEntries(Object.entries(def).filter(([k])=>!shape.includes(k)))
 const order=[...def.text.matchAll(token)].map(m=>m[1])
 for(const field of order)if(!(field in n))throw Error(def.name+' names an unknown number: '+field)
 let i=0
 return {key:def.key,name:def.name,...picture(def.icon),n,words:def.text.replace(token,()=>'{'+i+++'}'),values:order.map(f=>n[f]),stat:def.stat,tune:def.tune}
}
export const pathsByClass=kits.map((kit,c)=>kit.paths.map((path,spec)=>{
 const book=path.book.split(' ')
 if(book.length!==lessons)throw Error(path.name+' needs ten lessons')
 const tree=[...grow(kit.tree,0,0,kit.abilities,lessons),...grow(path.tree,1,11,kit.abilities,lessons+1)]
 const extra=tree.filter(n=>n.kind==='active')
 const recipe=key=>({...kit.abilities[key],...path.alter?.[key]})
 const spells=[...book.map((key,id)=>ability(key,recipe(key),id,levels[id])),
  ...extra.map(node=>({...ability(node.key,recipe(node.key),node.spell,1),talent:node.id}))].map(grade)
 for(const node of extra)node.words=spells[node.spell].text
 const {icon,...info}={name:path.name,role:path.role,note:path.note,...picture(path.icon)}
 return {c,spec,...info,icon,spells,tree,build:path.build}
}))
export const pathFor=p=>pathsByClass[p.c][p.spec===1?1:0]
export const startingBar=()=>['s:0','s:1',...Array(barSlots-2).fill('')]

// One entry per ability in the game. Its position travels in every effect
// packet and selects the performance, light and sound on the client.
export const arsenal=kits.flatMap((kit,c)=>Object.entries(kit.abilities).map(([key,{name,icon,show,cast=0,channel=0}])=>{
 const [act,form,tint,flight,sound,pose]=show.split(' ')
 return {key,c,name,...picture(icon),act,form,tint,flight:Number(flight),sound,pose,slow:cast>0||channel>0}
}))
const numbers=new Map(arsenal.map((a,k)=>[a.key,k]))
export const kOf=key=>numbers.get(key)
for(const spell of pathsByClass.flat(2).flatMap(path=>path.spells))spell.k=kOf(spell.key)

// Level 2 grants a specialization point, level 3 a class point, and so on.
export const allowance=level=>[Math.floor((level-1)/2),Math.ceil((level-1)/2)]
const cost=(node,rank)=>node.kind==='choice'?Number(rank>0):rank
const filled=(node,rank)=>node.kind==='choice'?rank>0:rank>=node.max
export const invested=(tree,ranks,side)=>tree.reduce((n,node)=>n+(node.side===side?cost(node,ranks[node.id]||0):0),0)
// Points above a row open its gate. A finished neighbour opens the path.
export function open(tree,ranks,node){
 const above=tree.reduce((n,o)=>n+(o.side===node.side&&o.y<node.y?cost(o,ranks[o.id]||0):0),0)
 return above>=node.gate&&(!node.from.length||node.from.some(id=>filled(tree[id],ranks[id]||0)))
}
export function sound(tree,ranks,level){
 const allowed=allowance(level)
 return ranks.length===tree.length&&tree.every(node=>{
  const rank=ranks[node.id]
  return Number.isInteger(rank)&&rank>=0&&rank<=(node.kind==='choice'?2:node.max)&&(!rank||open(tree,ranks,node))
 })&&[0,1].every(side=>invested(tree,ranks,side)<=allowed[side])
}
// The guide's suggestion for a level. Capital letters take the second option.
export function starter(path,level){
 const {tree,build}=path,ranks=tree.map(()=>0)
 for(const [side,order] of build.entries())for(let left=allowance(level)[side];left>0;left--){
  const wish=order.split(' ').map(l=>[tree.find(n=>n.side===side&&n.letter===l.toLowerCase()),l!==l.toLowerCase()?2:1])
  const next=wish.find(([node])=>!filled(node,ranks[node.id])&&open(tree,ranks,node))
  if(!next)break
  const [node,option]=next
  ranks[node.id]=node.kind==='choice'?option:ranks[node.id]+1
 }
 return ranks
}

export function knownRank(p,id){
 const spell=pathFor(p).spells[id]
 if(!spell)return 0
 if(spell.talent!==undefined)return p.talents?.[spell.talent]?spell.ranks.filter(r=>r.level<=p.level).length:0
 return p.learned.includes(id)?p.ranks?.[id]||1:0
}
const statNames=['hp','armor','power','crit','haste','speed','mana','regen','taken','received']
// Resolve ranks and talents into the numbers this hero fights with.
export function muster(p){
 const {tree,spells}=pathFor(p)
 const mods=Object.fromEntries(statNames.map(k=>[k,0])),gifts={},tunes={}
 for(const node of tree){
  const rank=p.talents[node.id]
  if(!rank||node.kind==='active')continue
  const def=node.kind==='choice'?node.options[rank-1]:node,times=node.kind==='choice'?1:rank
  const v=Object.fromEntries(Object.entries(def.n).map(([k,n])=>[k,n*times]))
  if(def.key)gifts[def.key]=v
  for(const [stat,field] of Object.entries(def.stat||{}))mods[stat]+=v[field]
  for(const [key,changes] of Object.entries(def.tune||{}))for(const [field,rule] of Object.entries(changes)){
   const by=v[rule.replace(/[+%-]/g,'')]*(rule[0]==='-'?-1:1)
   ;(tunes[key]??=[]).push([field,rule.endsWith('%'),by])
  }
 }
 const kit=spells.map(spell=>{
  const rank=Math.max(1,knownRank(p,spell.id)),{scale,tempo}=spell.ranks[rank-1]
  const s={...spell,rank,cd:spell.cd*tempo},v={},grown={}
  for(const [field,{kind,value}] of Object.entries(spell.n))v[field]=powered.includes(kind)?value*scale:value
  for(const [field,relative,by] of tunes[spell.key]||[]){
   const target=field in v?v:s
   if(relative)grown[field]=(grown[field]||0)+by
   else if(target===v||plain.includes(field))target[field]=Math.max(0,(target[field]||0)+by)
  }
  for(const [field,by] of Object.entries(grown))if(field in v)v[field]*=1+by/100
  s.v=v
  return s
 })
 return {mods,gifts,kit}
}
// What the client shows for one lesson: live costs and finished sentences.
export function summary(p,s){
 const power=kind=>kind==='h'||kind==='a'&&s.aim==='ally'?p.healingPower:p.c===1||p.c===2?p.spellPower:p.physical
 return [tidy(s.cd),s.cost,tidy(s.cast),tidy(s.channel),tidy(s.range),tidy(s.radius),s.charges,s.spend,s.below,
  s.order.map(field=>{
   const kind=kindOf(s,field)
   return phrase(kind,field in s.v?s.v[field]:s[field],power(kind))
  })]
}
