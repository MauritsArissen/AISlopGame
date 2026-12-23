// The owner of a realm decides here who is a game master. There is no way to
// do that from inside the game.
//   node server/staff.mjs add <account>      node server/staff.mjs list
//   node server/staff.mjs remove <account>   node server/staff.mjs log [lines]
import {existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {Accounts} from './storage/accounts.mjs'
import {Staff} from './storage/staff.mjs'

const file=process.env.DATABASE||fileURLToPath(new URL('../data/everchime.sqlite',import.meta.url))
const [action,name]=process.argv.slice(2)
function say(text,code=0){console.log(text);process.exitCode=code}
if(!existsSync(file))say('No realm database at '+file+'. Set DATABASE to its path.',1)
else{
 // The realm may be running. Wait for its short writes.
 const db=new DatabaseSync(file)
 db.exec('PRAGMA busy_timeout=4000')
 const accounts=new Accounts(db),staff=new Staff(db)
 try{
  if(action==='add'&&name){
   if(staff.appoint(name))say(name+' is a game master from the next login.')
   else say('No account is called '+name+'. The player has to register first.',1)
  }else if(action==='remove'&&name)say(staff.dismiss(name)?name+' is no longer a game master.':name+' was not a game master.')
  else if(action==='list'){
   const all=staff.list()
   say(all.length?all.map(a=>a.username+'   since '+new Date(a.since).toISOString().slice(0,10)).join('\n'):'There are no game masters yet.')
  }else if(action==='log'){
   const lines=staff.log(Math.min(1000,Math.max(1,Number(name)||40))).reverse()
   say(lines.map(l=>new Date(l.at).toISOString().slice(0,19).replace('T',' ')+'   '+l.username+' ('+l.hero+')   '+l.text).join('\n')||'Nothing has been logged yet.')
  }else say('Use  add <account>,  remove <account>,  list  or  log [lines].',1)
 }finally{accounts.close();db.close()}
}
