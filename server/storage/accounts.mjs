import {argon2,randomBytes,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'

const derive=promisify(argon2)
const options={parallelism:1,tagLength:32,memory:24576,passes:2}
const loginError={error:'Incorrect account name or password.'}
const busy={error:'Login service busy. Please try again shortly.'}

// Password work runs off the simulation thread. Bound concurrent memory,
// queued work, and attempts per address even when a client reconnects.
export class Accounts{
 constructor(db){
  this.db=db
  db.exec(`CREATE TABLE IF NOT EXISTS accounts(
   username TEXT COLLATE NOCASE PRIMARY KEY, salt BLOB NOT NULL,
   verifier BLOB NOT NULL, created INTEGER NOT NULL);
   CREATE TABLE IF NOT EXISTS ownership(
   name TEXT COLLATE NOCASE PRIMARY KEY REFERENCES heroes(name),
   username TEXT NOT NULL COLLATE NOCASE REFERENCES accounts(username));
   CREATE INDEX IF NOT EXISTS roster ON ownership(username)`)
  this.account=db.prepare('SELECT * FROM accounts WHERE username=?')
  this.add=db.prepare('INSERT OR IGNORE INTO accounts VALUES(?,?,?,?)')
  this.queue=[];this.pending=0;this.closed=false
  this.rate=new Map()
  this.sessions=new Map()
  this.dummy=randomBytes(16)
 }
 prune(){
  const now=Date.now()
  for(const [key,value] of this.sessions)if(value.until<=now)this.sessions.delete(key)
  for(const [key,value] of this.rate)if(value.next<=now)this.rate.delete(key)
 }
 allow(key,n){
  let limit=this.rate.get(key)
  if(!limit||limit.next<=Date.now()){
   limit={hits:0,next:Date.now()+60_000}
   this.rate.set(key,limit)
  }
  return ++limit.hits<=n
 }
 ticket(username){
  this.prune()
  // Keep the latest reconnect token for this account in RAM only.
  for(const [token,s] of this.sessions)if(s.username===username)this.sessions.delete(token)
  const token=randomBytes(32).toString('base64url')
  this.sessions.set(token,{username,until:Date.now()+12*3600_000})
  return {username,token}
 }
 // A banned player cannot come back with the token of an open game.
 forget(username){
  for(const [token,s] of this.sessions)if(s.username.toLowerCase()===username.toLowerCase())this.sessions.delete(token)
 }
 async authenticate(m,address){
  if(this.closed)return busy
  if(m.t==='resume'){
   const session=this.sessions.get(m.token)
   if(!session||session.until<=Date.now())return {error:'Your session ended. Log in again.'}
   return this.ticket(session.username)
  }
  if(m.t!=='register'&&m.t!=='login')return loginError
  if(typeof m.username!=='string'||!/^[a-zA-Z][a-zA-Z0-9_]{2,23}$/.test(m.username)){
   return {error:'Use 3–24 letters, numbers or underscores. Start with a letter.'}
  }
  if(typeof m.password!=='string'||m.password.length<10||m.password.length>128)return {error:'Use a password of 10–128 characters.'}
  if(!this.allow('addr:'+address,90)||!this.allow('name:'+m.username.toLowerCase(),10)){
   return {error:'Too many login attempts. Wait a minute.'}
  }
  if(this.queue.length>=80)return busy
  if(this.pending>=3)await new Promise(resolve=>this.queue.push(resolve))
  if(this.closed)return busy
  this.pending++
  try{
   const create=m.t==='register'
   const row=this.account.get(m.username)
   const salt=create?randomBytes(16):row?.salt||this.dummy
   const verifier=await derive('argon2id',{...options,message:m.password,nonce:salt})
   if(this.closed)return busy
   if(create){
    if(!this.add.run(m.username,salt,verifier,Date.now()).changes)return {error:'Account name unavailable.'}
    return this.ticket(m.username)
   }
   if(!row||!timingSafeEqual(row.verifier,verifier))return loginError
   return this.ticket(row.username)
  }finally{this.pending--;this.queue.shift()?.()}
 }
 close(){
  this.closed=true
  this.sessions.clear()
  for(const finish of this.queue.splice(0))finish()
 }
}

