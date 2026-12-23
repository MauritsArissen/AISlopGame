// Commands of a game master. The client sends the typed line as it is. Rights,
// names and limits are checked here, and every line that did something is kept.
import {items} from '../../shared/content.mjs'
import {levelCap} from '../../shared/classes.mjs'
import {npcs,landmarks,waystones,inside,inVault} from '../../shared/world.mjs'
import {anchors} from '../../shared/world/atlas.mjs'
import {forever,term,banNotice} from '../storage/staff.mjs'
import {openGround} from './character.mjs'
import {normalize} from './loadout.mjs'
import {relocate} from './movement.mjs'
import {add,take} from './inventory.mjs'
import {hit} from './impact.mjs'
import {creature} from './visibility.mjs'
import {descend} from './delve.mjs'

const squash=text=>String(text).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g,'')
const country={candlemine:'Candle Mine',oldyard:'Old Churchyard',farmstead:'Lone Farmstead',burntmill:'Burnt Mill',
 bellwether:'Bellwether Camp',brambleden:'Bramble Den',tattercamp:'Tatter Camp',spoolgrove:'Spool Grove',gillcove:'Gill Cove',
 galleon:'Stranded Galleon',saltlight:'Saltlight',grinpool:'Grin Pool',ogrehall:'Ogre Hall',aqueduct:'Broken Aqueduct',
 vineyard:'Old Vineyard',dolmen:'The Dolmen',hollowoak:'Hollow Oak',lumbercamp:'Lumber Camp',regentshrine:'Regent’s Shrine',
 pyramid:'The Pyramid',buriedtitan:'Buried Titan',bonefield:'Bonefield',ashenroost:'Ashen Roost',frozenspire:'Frozen Spire',
 frostgate:'Frost Gate',garrison:'The Garrison',crucible:'The Crucible',ferry:'Ferry Landing',mill:'Bellhaven Mill'}
// Towns first. When a person shares a name with a place, the place wins.
export const places=new Map()
for(const [kind,spots] of [
 ['Town',waystones],['Landmark',Object.entries(country).map(([id,name])=>({name,...anchors[id]}))],
 ['Landmark',landmarks],['Person',npcs]
])for(const {name,x,z} of spots)if(!places.has(squash(name)))places.set(squash(name),{name,x,z,kind})
const goods=new Map()
for(const [id,item] of Object.entries(items))if(!goods.has(squash(item.name)))goods.set(squash(item.name),id)

const units={m:60e3,h:3600e3,d:86400e3,w:7*86400e3}
function duration(text=''){
 if(/^(forever|permanent)$/i.test(text))return forever
 const [,n,unit='m']=/^(\d{1,5})([mhdw]?)$/i.exec(text)||[]
 return n>0?Date.now()+n*(units[unit.toLowerCase()]||units.m):null
}
class Refusal extends Error{}
const refuse=text=>{throw new Refusal(text)}
const online=(realm,name)=>name&&[...realm.players.values()].find(q=>q.name.toLowerCase()===String(name).toLowerCase())
function hero(realm,p,name,own=false){
 if(!name&&own||/^me$/i.test(name||''))return p
 return online(realm,name)||refuse(name?'No hero called '+name+' is online.':'Name a player.')
}
// The account behind a hero, also when nobody is playing it.
function account(ctx,name){
 const owner=name&&ctx.store.owner.get(name)
 return owner?owner.username:refuse(name?'There is no hero called '+name+'.':'Name a player.')
}
function find(book,query,what){
 const key=squash(query)
 if(!key)refuse('Which '+what+'?')
 if(book.has(key))return book.get(key)
 const near=[...book.keys()].filter(k=>k.startsWith(key))
 if(near.length===1)return book.get(near[0])
 refuse(near.length?'More than one '+what+' starts with that. Type a little more.':'No '+what+' is called '+query+'.')
}
function item(words){
 // A trailing number is an amount, unless it is all there is.
 let n=1
 if(words.length>1&&/^\d+$/.test(words.at(-1)))n=Number(words.pop())
 const text=words.join(' ')
 const id=Object.hasOwn(items,text)?text:find(goods,text,'item')
 if(n<1||n>9999)refuse('Choose an amount from 1 to 9999.')
 return {id,n,name:(n>1?n+' × ':'')+items[id].name}
}
function where(realm,p,words){
 if(words.length===2&&words.every(w=>/^-?\d+(\.\d+)?$/.test(w))){
  const [x,z]=words.map(Number)
  if(!inside(x,z,2)||inVault(x,z))refuse(inVault(x,z)?'Walk through the lych gate to go below.':'That spot lies outside the map.')
  return {name:x+' '+z,x,z}
 }
 const friend=words.length===1&&!places.has(squash(words[0]))&&online(realm,words[0])
 return friend?{name:friend.name,x:friend.x,z:friend.z,hero:friend}:find(places,words.join(' '),'place')
}
function travel(realm,t,spot){
 const {hero}=spot
 const at=hero?{x:hero.x,z:hero.z,lift:hero.jump?0:hero.lift}:openGround(spot.x,spot.z)
 if(!at)refuse('There is no room to stand there.')
 ;(t.delve||realm).fx('home',t,t)
 if(hero?.delve&&hero.delve!==t.delve)descend(realm,t,hero.delve,at)
 else relocate(t,{...at,angle:hero?.angle??t.angle})
 ;(t.delve||realm).fx('home',t,t)
}
function wallet(text,now){
 const [,sign,n]=/^([+-]?)(\d{1,9})$/.exec(text||'')||refuse('Give an amount of copper. +50 adds and -50 takes away.')
 return Math.min(1e9,Math.max(0,sign?now+Number(sign+n):Number(n)))
}
function shield(ctx,username){
 if(username===ctx.p.account)refuse('That is your own account.')
 if(ctx.store.staff.has(username))refuse('That is another game master.')
}
function sentence(ctx,kind,[name,time,...reason]){
 const username=account(ctx,name),until=duration(time)
 if(!until)refuse('How long? Use 30m, 2h, 7d or forever.')
 shield(ctx,username)
 ctx.store.staff.punish(username,kind,until,reason.join(' '),ctx.p.account)
 return {username,until,reason:reason.join(' '),t:[...ctx.realm.players.values()].find(q=>q.account===username)}
}

const list={
 tp:['Travel to a place, a hero or x z',['where'],({realm,p},words)=>{
  const spot=where(realm,p,words)
  if(spot.hero===p)refuse('You are already there.')
  travel(realm,p,spot)
  return 'Travelled to '+spot.name+'.'
 }],
 bring:['Bring a hero to where you stand',['player'],({realm,p},[name])=>{
  const t=hero(realm,p,name)
  if(t===p)refuse('Choose another player.')
  travel(realm,t,{hero:p})
  t.tell(p.name+' brought you here.')
  return t.name+' stands beside you.'
 }],
 send:['Send a hero somewhere else',['player','where'],({realm,p},[name,...rest])=>{
  const t=hero(realm,p,name),spot=where(realm,p,rest)
  if(spot.hero===t)refuse('Choose another place.')
  travel(realm,t,spot)
  if(t!==p)t.tell('A game master sent you to '+spot.name+'.')
  return t.name+' was sent to '+spot.name+'.'
 }],
 give:['Give items to a hero',['player','item','amount?'],({realm,p},[name,...rest])=>{
  const t=hero(realm,p,name),{id,n,name:what}=item(rest)
  if(!add(t,id,n))refuse(t.name+' has no room in their bags.')
  if(t!==p)t.tell('A game master gave you '+what+'.','loot')
  return t.name+' received '+what+'.'
 }],
 take:['Take items away from a hero',['player','item','amount?'],({realm,p},[name,...rest])=>{
  const t=hero(realm,p,name),{id,n,name:what}=item(rest)
  if(!take(t,id,n))refuse(t.name+' does not carry that many.')
  if(t!==p)t.tell('A game master took '+what+'.','loot')
  return 'Took '+what+' from '+t.name+'.'
 }],
 bag:['Look through bags, gear and vault',['player'],({realm,p,store},[name])=>{
  let t=online(realm,/^me$/i.test(name||'')?p.name:name)
  const username=t?.account??account({store},name)
  t??=store.saved(name)
  p.send({t:'dossier',name:t.name,account:username,online:realm.players.has(t.id),level:t.level,c:t.c,spec:t.spec===1?1:0,coins:t.coins,
   capacity:t.capacity||0,inventory:t.inventory,gear:t.gear,bank:t.bank||{}})
 }],
 money:['Set copper. +50 and -50 change it',['player','copper'],({realm,p},[name,n])=>{
  const t=hero(realm,p,name)
  t.coins=wallet(n,t.coins)
  if(t!==p)t.tell('A game master set your purse to '+t.coins+' copper.','loot','coin')
  return t.name+' has '+t.coins+' copper.'
 }],
 level:['Set a hero’s level, from 1 to '+levelCap,['player','level'],({realm,p},[name,n])=>{
  const t=hero(realm,p,name),level=Number(n)
  if(!Number.isInteger(level)||level<1||level>levelCap)refuse('Choose a level from 1 to '+levelCap+'.')
  Object.assign(t,{level,xp:0})
  normalize(t);t.refresh()
  if(t.hp){t.hp=t.maxHp;t.energy=t.maxMana}
  if(t!==p)t.tell('A game master set your level to '+level+'.','level')
  return t.name+' is level '+level+'.'
 }],
 heal:['Restore a hero, also after death',['player?'],({realm,p},[name])=>{
  const t=hero(realm,p,name,true)
  Object.assign(t,{hp:t.maxHp,energy:t.maxMana,dead:0,gcd:0,combat:0,cd:t.cd.map(()=>0),used:t.used.map(()=>0),home:0,rescue:0,waypoint:0,tonic:0,food:0})
  for(const id of ['bleed','silence','chill'])delete t.buffs[id]
  realm.fx('heal',p,t,{n:t.maxHp})
  return t.name+' is whole again.'
 }],
 god:['Switch your protection on or off',[],({p})=>{
  p.immune=!p.immune
  return p.immune?'Nothing can hurt you now.':'You can be hurt again.'
 }],
 speed:['Run faster, from 1 to 5',['factor'],({p},[n])=>{
  const factor=Number(n)
  if(!(factor>=1&&factor<=5))refuse('Choose a number from 1 to 5.')
  p.swift=factor
  return factor>1?'You run '+factor+' times as fast.':'You run at your own pace again.'
 }],
 slay:['Defeat the selected creature',[],({realm,p,target})=>{
  realm=p.delve||realm
  const a=creature(realm,target)
  if(!a?.hp)refuse('Select a living creature first.')
  hit(realm,p,a,a.hp,{raw:true,sure:true,quiet:true})
  return 'It is done.'
 }],
 who:['List everyone who is online',[],({realm})=>{
  const all=[...realm.players.values()]
  return all.length+' online: '+all.map(q=>q.name+' ('+q.level+')').join(', ')
 }],
 announce:['Show a message to everyone',['message'],({realm,p},words)=>{
  const text=words.join(' ')||refuse('Type a message.')
  for(const q of realm.players.values())q.tell(text,'announce','accepted')
 }],
 kick:['Disconnect a hero',['player','reason?'],(ctx,[name,...reason])=>{
  const t=hero(ctx.realm,ctx.p,name)
  if(t===ctx.p)refuse('Choose another player.')
  shield(ctx,t.account)
  t.eject('You were disconnected by a game master.'+(reason.length?' Reason: '+reason.join(' '):''))
  return t.name+' was disconnected.'
 }],
 mute:['Silence a player in all channels',['player','time','reason?'],(ctx,words)=>{
  const {t,until,reason}=sentence(ctx,'mute',words)
  if(t){t.muted=until;t.tell('You are muted '+term(until)+'.'+(reason?' Reason: '+reason:''),'error')}
  return words[0]+' is muted '+term(until)+'.'
 }],
 unmute:['Let a player speak again',['player'],(ctx,[name])=>{
  const username=account(ctx,name),t=[...ctx.realm.players.values()].find(q=>q.account===username)
  if(!ctx.store.staff.pardon(username,'mute'))refuse(name+' is not muted.')
  if(t){t.muted=0;t.tell('You can speak again.')}
  return name+' can speak again.'
 }],
 ban:['Shut out the whole account',['player','time','reason?'],(ctx,words)=>{
  const {username,t,until,reason}=sentence(ctx,'ban',words)
  ctx.store.accounts.forget(username)
  t?.eject(banNotice({until,reason}))
  return words[0]+' is banned '+term(until)+'.'
 }],
 unban:['Let an account back in',['player'],(ctx,[name])=>{
  if(!ctx.store.staff.pardon(account(ctx,name),'ban'))refuse(name+' is not banned.')
  return name+' may return.'
 }]
}
// What the chat box needs to finish a line for a game master.
export const briefing={
 commands:Object.entries(list).map(([name,[note,args]])=>({name,note,args})),
 places:[...places].map(([key,{name,kind}])=>[key,name,kind])
}
export function moderate(realm,store,p,m){
 if(typeof m.text!=='string'||m.text.length>240)return
 const words=m.text.toWellFormed().replace(/[\x00-\x1f]/g,' ').trim().split(/ +/)
 const name=words.shift().replace(/^\//,'').toLowerCase()
 const command=Object.hasOwn(list,name)&&list[name]
 if(!command)return p.fail('There is no command called /'+name+'.')
 try{
  const answer=command[2]({realm,store,p,target:m.target},words)
  store.staff.record(p.account,p.name,m.text.trim())
  if(answer)p.tell(answer)
 }catch(e){
  if(!(e instanceof Refusal))throw e
  p.fail(e.message)
 }
}
