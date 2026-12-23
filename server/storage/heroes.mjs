import {appearance,readAppearance} from '../../shared/appearance.mjs'
import {Accounts} from './accounts.mjs'
import {Staff} from './staff.mjs'
import {DatabaseSync} from 'node:sqlite'
import {mkdirSync} from 'node:fs'
import {dirname} from 'node:path'
import {createHash,randomBytes} from 'node:crypto'
import {CLASSES} from '../../shared/classes.mjs'
import {stats} from '../../shared/content.mjs'
import {pathsByClass} from '../../shared/spellbook.mjs'
import {newCharacter,serialize} from '../simulation/character.mjs'
import {modernize} from '../simulation/heritage.mjs'
const hash=s=>createHash('sha256').update(s).digest('hex')

export class HeroStore{
 constructor(file){
  if(file!==':memory:')mkdirSync(dirname(file),{recursive:true})
  const db=this.db=new DatabaseSync(file)
  db.exec('PRAGMA busy_timeout=4000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS heroes(name TEXT PRIMARY KEY COLLATE NOCASE, secret TEXT NOT NULL, state TEXT NOT NULL, updated INTEGER NOT NULL)')
  this.accounts=new Accounts(db)
  this.staff=new Staff(db)
  this.owner=db.prepare('SELECT username FROM ownership WHERE name=?')
  this.claim=db.prepare('INSERT INTO ownership(name,username) VALUES(?,?)')
  this.list=db.prepare('SELECT h.state FROM heroes h INNER JOIN ownership o ON h.name=o.name WHERE o.username=? ORDER BY h.updated DESC')
  this.get=db.prepare('SELECT * FROM heroes WHERE name=?')
  this.insert=db.prepare('INSERT INTO heroes VALUES(?,?,?,?)')
  this.save=db.prepare('UPDATE heroes SET state=?, updated=? WHERE name=?')
 }
 roster(username){
  return this.list.all(username).map(row=>{
   const {name,c,style,level,gear,spec,appearance:look}=modernize(JSON.parse(row.state))
   return {name,c,style,level,gear,spec:spec||0,appearance:readAppearance(look)||appearance(c,style)}
  })
 }
 // A hero nobody is playing, as last saved.
 saved(name){return modernize(JSON.parse(this.get.get(name).state))}
 // Called only for a server-authenticated account. An unclaimed legacy
 // character can be imported once with its previous private return key.
 owned(username,m){
  if(typeof m.name!=='string')return {error:'Choose a hero.'}
  const owner=this.owner.get(m.name)
  if(owner){
   if(owner.username!==username||m.create)return {error:'This hero name is already in use.'}
   return {saved:JSON.parse(this.get.get(m.name).state)}
  }
  if(this.roster(username).length>=8)return {error:'You already have eight heroes.'}
  this.db.exec('BEGIN IMMEDIATE')
  try{
   const result=this.enter(m)
   if(!result.error)this.claim.run(result.saved.name,username)
   this.db.exec('COMMIT')
   return result.error?result:{saved:result.saved}
  }catch(e){this.db.exec('ROLLBACK');throw e}
 }
 enter(m){
  if(typeof m.name!=='string'||!/^[a-zA-Z][a-zA-Z0-9]{2,15}$/.test(m.name))return {error:'Use 3–16 letters or numbers. Begin with a letter.'}
  let row=this.get.get(m.name)
  if(row){
   if(typeof m.key!=='string'||row.secret!==hash(m.key))return {error:'This hero already exists. Choose another name or enter its return key.'}
   return {saved:JSON.parse(row.state)}
  }
  if(!m.create)return {error:'No hero found with that name.'}
  if(!Number.isInteger(m.c)||m.c<0||m.c>=CLASSES.length||![0,1].includes(m.style))return {error:'Select a class and appearance.'}
  const spec=m.spec??0
  if(!Number.isInteger(spec)||!pathsByClass[m.c][spec])return {error:'Choose a valid specialization.'}
  const token=randomBytes(24).toString('base64url'),saved=newCharacter(m.name,m.c,m.style,spec)
  saved.hp=stats(saved).maxHp
  if(m.appearance!=null){
   const look=readAppearance(m.appearance)
   if(!look)return {error:'Select a valid appearance.'}
   saved.appearance=look
  }
  this.insert.run(saved.name,hash(token),serialize(saved),Date.now())
  return {saved,token}
 }
 persist(p){this.save.run(serialize(p),Date.now(),p.name)}
 flush(players){
  if(!players.size)return
  this.db.exec('BEGIN IMMEDIATE')
  try{for(let p of players.values())this.persist(p);this.db.exec('COMMIT')}
  catch(e){this.db.exec('ROLLBACK');throw e}
 }
 close(){this.accounts.close();this.db.close()}
}
