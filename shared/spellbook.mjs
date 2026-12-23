// Compile the class kits into books, talent trees and one arsenal. A path's
// book is what every path of the class learns, followed by its own lessons
// and the abilities that talents add. A lesson is shared by its place, so
// changing paths never asks anybody to pay twice.
import {kits,picture,slug} from './classes.mjs'

export const rowSlots=12
// The main bar, the one above it, the one beside the screen and the bar that
// takes the place of the first while a hero is in another shape.
export const barSlots=4*rowSlots
export const shapeRow=3*rowSlots
const plain=['cd','cost','cast','channel','every','range','radius','gain','spend','below','charges','mobile','gcd','width','length']
const switches=['aim','reflex','hushproof','all','passive','needs','form','calm','quiet','replaces']
const powered='dha'
const tidy=n=>Math.round(n*100)/100

// Heroes grow two percent stronger with every level, and all they know grows
// with them.
export const growth=level=>1+.02*(level-1)
// Numbers read the same in the spellbook, in the trainer's offer and in the
// realm. Without a hero at hand they appear as a share of their power.
export function phrase(kind,value,power){
 const n=tidy(value)
 if(powered.includes(kind))return power?Math.round(value*power)+(kind==='h'?' health':' damage'):Math.round(value*100)+'% power'
 return kind==='t'?n+'s':kind==='p'||kind==='q'?Math.round(value*10)/10+'%':kind==='m'?n+'m':String(n)
}
const token=/\[(\w+)\]/g
const pools={mana:'mana',focus:'Focus',energy:'Energy'}
// What a lesson costs. The first ones are a gift.
export const price=level=>level>1?level*4:0
function ability(key,{name,icon,text,show,level=1,...row},id,path){
 const spell={id,key,name,...picture(icon||key),level,price:price(level),charges:1,cd:0,cost:0,cast:0,channel:0,every:0,range:0,radius:0,gain:0,spend:0,below:0,mobile:0,gcd:1,width:0,length:0,
  aim:'self',reflex:false,hushproof:false,all:false,passive:false,calm:false,quiet:false,needs:'',form:'',replaces:'',n:{}}
 for(const [field,value] of Object.entries(row)){
  if(plain.includes(field)||switches.includes(field))spell[field]=value
  else if(field==='stat'||field==='tune')spell[field]=value
  else spell.n[field]={kind:value[0],value:Number(value.slice(1))}
 }
 // What it builds is part of every description.
 const {resource}=path
 let words=text
 if(spell.gain&&!text.includes('[gain]')){
  if(!resource)throw Error(key+' builds nothing on '+path.name)
  words+=' +[gain] '+(spell.gain===1?resource.one:resource.name)+'.'
 }
 const order=[...words.matchAll(token)].map(m=>m[1])
 for(const field of order)if(!spell.n[field]&&!plain.includes(field))throw Error(key+' names an unknown number: '+field)
 spell.order=order
 let i=0
 spell.words=words.replace(token,()=>'{'+i+++'}')
 spell.text=words.replace(token,(_,field)=>phrase(kindOf(spell,field),spell.n[field]?spell.n[field].value:spell[field]))
 return spell
}
export const kindOf=(spell,field)=>spell.n[field]?.kind||(['radius','range','length','width'].includes(field)?'m':'n')

// Talents. Three stand side by side in every row, and a row opens once two
// more points lie above it.
function grow(rows,side,offset,abilities,first,path){
 let granted=first
 return rows.flatMap((row,y)=>row.map((def,x)=>{
  const node={id:offset+3*y+x,side,x,y,gate:2*y,max:def.max||1}
  if(def.grants){
   const recipe=abilities[def.grants]
   if(!recipe)throw Error('A talent grants an unknown ability: '+def.grants)
   return {...node,kind:'active',spell:granted++,key:def.grants,name:recipe.name,...picture(recipe.icon||def.grants),words:ability(def.grants,{...recipe,...path.alter?.[def.grants]},0,path).text,values:[]}
  }
  if(def.choice)return {...node,kind:'choice',options:def.choice.map(leaf),key:'',name:def.choice.map(o=>o.name).join(' or '),...picture(slug(def.choice[0].name)),words:'',values:[]}
  return {...node,kind:'passive',...leaf(def)}
 }))
}
const shape=['name','max','text','stat','tune','icon']
function leaf(def){
 const n=Object.fromEntries(Object.entries(def).filter(([k])=>!shape.includes(k)))
 const order=[...def.text.matchAll(token)].map(m=>m[1])
 for(const field of order)if(!(field in n))throw Error(def.name+' names an unknown number: '+field)
 let i=0
 return {key:slug(def.name),name:def.name,...picture(def.icon||slug(def.name)),n,words:def.text.replace(token,()=>'{'+i+++'}'),values:order.map(f=>n[f]),stat:def.stat,tune:def.tune}
}
export const classTalents=12
export const pathTalents=15
const layout=(spells,rows)=>{
 const bar=Array(barSlots).fill('')
 for(const [row,keys] of rows.entries())for(const [i,key] of keys.trim().split(/\s+/).entries()){
  if(key==='-'||!key)continue
  if(i>=rowSlots)throw Error('Too many keys in one row: '+keys)
  const spell=spells.find(s=>s.key===key)
  if(!spell)throw Error('An unknown key on a bar: '+key)
  if(spell.passive)throw Error('A passive ability on a bar: '+key)
  bar[row*rowSlots+i]='s:'+spell.id
 }
 return bar
}
export const pathsByClass=kits.map((kit,c)=>kit.paths.map((path,spec)=>{
 const shared=kit.book.split(/\s+/),own=path.book.split(/\s+/),lessons=shared.length+own.length
 const recipe=key=>{
  if(!kit.abilities[key])throw Error(path.name+' teaches an unknown ability: '+key)
  return {...kit.abilities[key],...path.alter?.[key]}
 }
 const tree=[...grow(kit.tree,0,0,kit.abilities,lessons,path),...grow(path.tree,1,classTalents,kit.abilities,lessons+1,path)]
 if(tree.length!==classTalents+pathTalents)throw Error(path.name+' needs '+(classTalents+pathTalents)+' talents')
 const extra=tree.filter(n=>n.kind==='active')
 if(extra.length!==2)throw Error(path.name+' needs one new ability in either tree')
 const spells=[...[...shared,...own].map((key,id)=>ability(key,recipe(key),id,path)),
  ...extra.map(node=>({...ability(node.key,recipe(node.key),node.spell,path),price:0,talent:node.id}))]
 for(const spell of spells)if(spell.replaces)spells.find(s=>s.key===spell.replaces).hidden=true
 const {name,role,note,pool='mana',resource=null}=path
 return {c,spec,name,role,note,...picture(path.icon),pool,resource:resource&&{max:5,style:'pips',...resource,...picture(resource.icon)},lessons,shared:shared.length,spells,tree,build:path.build,bar:layout(spells,path.bar)}
}))
export const pathFor=p=>pathsByClass[p.c][p.spec]||pathsByClass[p.c][0]
export const lessonsOf=c=>Math.max(...pathsByClass[c].map(p=>p.lessons))
export const poolName=path=>pools[path.pool]

// One entry per ability in the game. Its position travels in every effect
// packet and selects the performance, light and sound on the client.
export const arsenal=kits.flatMap((kit,c)=>Object.entries(kit.abilities).filter(([,a])=>!a.passive).map(([key,{name,icon,show,cast=0,channel=0}])=>{
 const [act,form,tint,flight,sound,pose]=show.split(' ')
 return {key,c,name,...picture(icon||key),act,form,tint,flight:Number(flight),sound,pose,slow:cast>0||channel>0}
}))
const numbers=new Map(arsenal.map((a,k)=>[a.key,k]))
export const kOf=key=>numbers.get(key)??-1
for(const spell of pathsByClass.flat(2).flatMap(path=>path.spells))spell.k=kOf(spell.key)

// A hero knows a lesson once it is paid for and they are old enough for the
// version their path teaches.
export function knows(p,id){
 const spell=pathFor(p).spells[id]
 if(!spell||spell.hidden)return false
 return spell.talent!==undefined?!!p.talents?.[spell.talent]:p.level>=spell.level&&p.learned.includes(id)
}
// The keys that are ready for a new hero. The rest finds its place on the bar
// as it is learned.
export const startingBar=(path,known=s=>s.level<=1&&s.talent===undefined)=>path.bar.map(key=>key&&known(path.spells[Number(key.slice(2))])?key:'')
export const birthright=c=>[...new Set(pathsByClass[c].flatMap(path=>path.spells.filter(s=>s.level<=1&&s.talent===undefined).map(s=>s.id)))].sort((a,b)=>a-b)

// Level 2 grants a path point, level 3 a class point, and so on.
export const allowance=level=>[Math.floor((level-1)/2),Math.ceil((level-1)/2)]
const cost=(node,rank)=>node.kind==='choice'?Number(rank>0):rank
const filled=(node,rank)=>node.kind==='choice'?rank>0:rank>=node.max
export const invested=(tree,ranks,side)=>tree.reduce((n,node)=>n+(node.side===side?cost(node,ranks[node.id]||0):0),0)
// Points in the rows above open the gate of a row.
export function open(tree,ranks,node){
 return tree.reduce((n,o)=>n+(o.side===node.side&&o.y<node.y?cost(o,ranks[o.id]||0):0),0)>=node.gate
}
export function sound(tree,ranks,level){
 const allowed=allowance(level)
 return ranks.length===tree.length&&tree.every(node=>{
  const rank=ranks[node.id]
  return Number.isInteger(rank)&&rank>=0&&rank<=(node.kind==='choice'?2:node.max)&&(!rank||open(tree,ranks,node))
 })&&[0,1].every(side=>invested(tree,ranks,side)<=allowed[side])
}
// The guide's suggestion for a level names talents in the order to take them.
// The second option of a choice goes by its own name.
export function starter(path,level){
 const {tree,build}=path,ranks=tree.map(()=>0)
 for(const [side,order] of build.entries())for(let left=allowance(level)[side];left>0;left--){
  const wish=order.split(/\s+/).map(name=>{
   const node=tree.find(n=>n.side===side&&(n.key===name||n.options?.some(o=>o.key===name)))
   if(!node)throw Error(path.name+' suggests an unknown talent: '+name)
   return [node,node.options?node.options.findIndex(o=>o.key===name)+1:1]
  })
  const next=wish.find(([node])=>!filled(node,ranks[node.id])&&open(tree,ranks,node))
  if(!next)break
  const [node,option]=next
  ranks[node.id]=node.kind==='choice'?option:ranks[node.id]+1
 }
 return ranks
}

const statNames=['hp','armor','power','crit','haste','speed','mana','regen','taken','received','pool','charge']
// Turn lessons and talents into the numbers this hero fights with. Whatever a
// hero always has, from a talent or a passive lesson, is one of their gifts.
export function muster(p){
 const {tree,spells}=pathFor(p),grown=growth(p.level)
 const mods=Object.fromEntries(statNames.map(k=>[k,0])),gifts={},tunes={}
 const take=(def,v)=>{
  gifts[def.key]=v
  for(const [stat,field] of Object.entries(def.stat||{}))mods[stat]+=v[field]
  for(const [key,changes] of Object.entries(def.tune||{}))for(const [field,rule] of Object.entries(changes)){
   const by=v[rule.replace(/[+%-]/g,'')]*(rule[0]==='-'?-1:1)
   ;(tunes[key]??=[]).push([field,rule.endsWith('%'),by])
  }
 }
 for(const node of tree){
  const rank=p.talents[node.id]
  if(!rank||node.kind==='active')continue
  const def=node.kind==='choice'?node.options[rank-1]:node,times=node.kind==='choice'?1:rank
  take(def,Object.fromEntries(Object.entries(def.n).map(([k,n])=>[k,n*times])))
 }
 const kit=spells.map(spell=>{
  const s={...spell},v={},more={}
  for(const [field,{kind,value}] of Object.entries(spell.n))v[field]=powered.includes(kind)?value*grown:value
  for(const [field,relative,by] of tunes[spell.key]||[]){
   const target=field in v?v:s
   if(relative)more[field]=(more[field]||0)+by
   else if(target===v||plain.includes(field))target[field]=Math.max(0,(target[field]||0)+by*(powered.includes(spell.n[field]?.kind)?grown:1))
  }
  for(const [field,by] of Object.entries(more)){
   if(field in v)v[field]*=1+by/100
   else if(plain.includes(field))s[field]*=1+by/100
  }
  s.v=v
  return s
 })
 for(const s of kit)if(s.passive&&knows(p,s.id))take({key:s.key,stat:s.stat,tune:{}},s.v)
 return {mods,gifts,kit}
}
// What the client shows for one lesson: live costs and finished sentences.
export function summary(p,s){
 const power=kind=>kind==='h'||kind==='a'&&s.aim==='ally'?p.healingPower:p.c===1||p.c===2?p.spellPower:p.physical
 return [tidy(s.cd),tidy(s.cost),tidy(s.cast),tidy(s.channel),tidy(s.range),tidy(s.radius),s.charges,s.spend,tidy(s.below),
  s.order.map(field=>{
   const kind=kindOf(s,field)
   return phrase(kind,field in s.v?s.v[field]:s[field],power(kind))
  })]
}
