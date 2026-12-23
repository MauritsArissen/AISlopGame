import {dist} from '../../shared/world.mjs'
import {members} from './impact.mjs'
import {term} from '../storage/staff.mjs'

export function party(p){
 return p.group?members(p).map(v=>v.id):[]
}
// Everybody has a company, if only their own. Whoever is left over when a
// party breaks up keeps it, with everything the two of them had begun.
export const company=p=>p.group||(p.own??=new Set([p]))
function invite(p,t){
 if(p.inviteCd)return
 if(!t||t===p||t.group)return p.fail('Choose a player without a party.')
 if(p.group&&members(p)[0]!==p)return p.fail('Only the leader can invite.')
 if(p.group?.size>=5)return p.fail('Party full.')
 t.invitation={from:p.id,left:30};p.inviteCd=2
 p.tell('Invited '+t.name+'.')
 t.send({t:'invite',name:p.name,from:p.id})
}
function join(realm,p,t){
 if(!t||p.invitation?.from!==t.id||p.group||t.group?.size>=5||t.group&&members(t)[0]!==t)return p.fail('Invitation expired.')
 p.invitation=null
 const group=company(t),runs=[...realm.delves],own=runs.find(d=>d.party===p.own)
 // Whoever went down to Tollgrave alone brings that copy along, unless the
 // party has one already.
 if(own&&!runs.some(d=>d.party===group))own.party=group
 group.add(p);p.group=t.group=group
 for(let f of t.group)f.tell(p.name+' joined the party.','party')
}
export function leave(p){
 if(!p?.group)return
 let g=p.group;p.group=null;g.delete(p)
 if(p.own===g)p.own=null
 p.tell('You left the party.','party')
 for(let f of g){
  f.tell(p.name+' left the party.','party')
  if(g.size===1){f.group=null;f.own=g}
 }
}

export function social(realm,p,m){
 const to=realm.players.get(m.id)
 switch(m.t){
   case 'invite':return invite(p,to)
   case 'join':return join(realm,p,to)
   case 'decline':p.invitation=null;return
   case 'leave':return leave(p)
   case 'kick':if(to&&p.group&&to.group===p.group&&members(p)[0]===p)leave(to);return
   case 'chat':{
    if(typeof m.text!=='string'||p.chatCd>0)return
    const text=Array.from(m.text.toWellFormed().trim().replace(/[\x00-\x1f]/g,' ')).slice(0,200).join('')
    if(!text)return
    if(p.muted>Date.now())return p.fail('You are muted '+term(p.muted)+'.')
    const ch=m.ch
    if(!['party','local','world','whisper'].includes(ch))return p.fail('Choose a chat channel.')
    if(ch==='party'&&!p.group)return p.fail('You are not in a party.')
    if(ch==='whisper'&&!to)return p.fail('Player offline.')
    if(ch==='whisper'&&to===p)return p.fail('Choose another player to whisper.')
    p.chatCd=.65
    for(let f of realm.players.values()){
     if(ch==='party'&&p.group!==f.group||ch==='local'&&(dist(p,f)>38||p.delve!==f.delve)||ch==='whisper'&&f!==p&&f!==to)continue
     const packet={t:'chat',ch,name:p.name,id:p.id,text,...(p.master?{master:true}:{})}
     if(ch==='whisper'){packet.to=to.id;packet.toName=to.name}
     f.send(packet)
    }
    return
   }
 }
}
