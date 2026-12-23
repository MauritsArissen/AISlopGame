// Who may moderate, who is silenced or shut out, and what was done about it.
// Everything hangs on the account, so a second hero is no way around it.
export const forever=Number.MAX_SAFE_INTEGER
export class Staff{
 constructor(db){
  db.exec(`CREATE TABLE IF NOT EXISTS staff(
   username TEXT COLLATE NOCASE PRIMARY KEY REFERENCES accounts(username), since INTEGER NOT NULL);
   CREATE TABLE IF NOT EXISTS sanctions(
   username TEXT NOT NULL COLLATE NOCASE REFERENCES accounts(username), kind TEXT NOT NULL,
   until INTEGER NOT NULL, reason TEXT NOT NULL, author TEXT NOT NULL, since INTEGER NOT NULL,
   PRIMARY KEY(username,kind));
   CREATE TABLE IF NOT EXISTS staff_log(
   id INTEGER PRIMARY KEY, at INTEGER NOT NULL, username TEXT NOT NULL, hero TEXT NOT NULL, text TEXT NOT NULL)`)
  this.find=db.prepare('SELECT 1 FROM staff WHERE username=?')
  this.names=db.prepare('SELECT username,since FROM staff ORDER BY username')
  this.known=db.prepare('SELECT username FROM accounts WHERE username=?')
  this.insert=db.prepare('INSERT OR IGNORE INTO staff VALUES(?,?)')
  this.remove=db.prepare('DELETE FROM staff WHERE username=?')
  this.active=db.prepare('SELECT until,reason,author FROM sanctions WHERE username=? AND kind=? AND until>?')
  this.set=db.prepare('INSERT OR REPLACE INTO sanctions VALUES(?,?,?,?,?,?)')
  this.lift=db.prepare('DELETE FROM sanctions WHERE username=? AND kind=?')
  this.note=db.prepare('INSERT INTO staff_log(at,username,hero,text) VALUES(?,?,?,?)')
  this.recent=db.prepare('SELECT at,username,hero,text FROM staff_log ORDER BY id DESC LIMIT ?')
 }
 // Asked again for every command, so taking the role away works at once.
 has(username){return !!username&&!!this.find.get(username)}
 list(){return this.names.all()}
 appoint(username){
  const account=this.known.get(username)
  if(!account)return false
  this.insert.run(account.username,Date.now())
  return true
 }
 dismiss(username){return this.remove.run(username).changes>0}
 sanction(username,kind){return this.active.get(username,kind,Date.now())}
 punish(username,kind,until,reason,author){this.set.run(username,kind,until,reason,author,Date.now())}
 pardon(username,kind){return this.lift.run(username,kind).changes>0}
 record(username,hero,text){this.note.run(Date.now(),username,hero,text)}
 log(n=40){return this.recent.all(n)}
}
const clock=until=>new Date(until).toISOString().slice(0,16).replace('T',' ')+' UTC'
export const term=until=>until>=forever?'for good':'until '+clock(until)
export function banNotice({until,reason}){
 return 'This account is banned '+term(until)+'.'+(reason?' Reason: '+reason:'')
}
