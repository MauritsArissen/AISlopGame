import {VERSION} from '../../shared/classes.mjs'
import {Replicator,RosterChanges} from './replication.mjs'
import {briefing,moderate} from '../simulation/moderation.mjs'
import {banNotice} from '../storage/staff.mjs'

const parts=v=>typeof v==='string'&&/^(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})$/.test(v)?v.split('.').map(Number):null
export function ahead(v,of=VERSION){
 const a=parts(v),b=parts(of)
 if(!a||!b)return false
 for(let i=0;i<3;i++)if(a[i]!==b[i])return a[i]>b[i]
 return false
}

// QUIC and WebSocket connections are subject to the same trust boundary.
export function sessions(realm,store,cap,closing,everyone=false){
 const clients=new Set(),roster=new RosterChanges()
 function connect(ws,address){
  if(closing()||clients.size>=cap+48)return ws.close(1013)
  clients.add(ws)
  let p=null,budget=60,last=Date.now(),attempts=0,username=null,authenticating=false,ended=false
  ws.opened=last
  ws.send({t:'hello',v:VERSION,online:realm.players.size,utc:last/1000%86400,transport:ws.motion?'QUIC':'WebSocket'})
  ws.message=m=>{
   if(closing()||ended)return
   let now=Date.now()
   budget=Math.min(60,budget+(now-last)*.04)-1;last=now
   if(budget<0)return ws.close(1008)
   if(!p){
    if(!['register','login','resume','enter'].includes(m.t)||authenticating)return
    const reject=reason=>ws.send({t:'rejected',reason})
    if(++attempts>24)return ws.close(1008)
    if(m.v!==VERSION){
     // After a rolled-back deployment a game can be newer than its realm.
     // It keeps its version and retries until the realm catches up.
     const reason=ahead(m.v)?'The realm is still updating to Everchime '+m.v+'. Try again shortly.':'Version mismatch. Update Everchime to '+VERSION+' from https://mmorpg.mauritsa.nl'
     ws.send({t:'rejected',code:'version',required:VERSION,reason})
     ended=true;ws.close(4001);return
    }
    if(m.t!=='enter'){
     if(username)return reject('Already signed in.')
     authenticating=true
     store.accounts.authenticate(m,address).then(result=>{
      if(ended||closing())return
      if(result.error)return reject(result.error)
      const ban=store.staff.sanction(result.username,'ban')
      if(ban){store.accounts.forget(result.username);return reject(banNotice(ban))}
      username=result.username
      ws.send({t:'roster',username,token:result.token,heroes:store.roster(username)})
     }).catch(()=>{if(!closing()&&!ended)reject('Account service unavailable.')}).finally(()=>{authenticating=false})
     return
    }
    if(!username)return reject('Log in before selecting a hero.')
    const ban=store.staff.sanction(username,'ban')
    if(ban)return reject(banNotice(ban))
    if(realm.players.size>=cap)return reject('Realm full. Try again shortly.')
    if([...realm.players.values()].some(q=>q.account===username))return reject('An account character is already online.')
    const {saved,error}=store.owned(username,m)
    if(error)return reject(error)
    if([...realm.players.values()].some(q=>q.name.toLowerCase()===m.name.toLowerCase()))return reject('That hero is already online.')
    const stream=new Replicator(roster)
    p=realm.login(saved,message=>ws.send(stream.encode(message)));p.account=username;ws.entered=true;ws.player=p
    p.muted=store.staff.sanction(username,'mute')?.until||0
    p.master=everyone||store.staff.has(username)
    p.eject=reason=>{ws.send({t:'removed',reason});ended=true;ws.close(4003)}
    // A moment to look around before anything comes running.
    p.settle=5
    ws.send({t:'entered',id:p.id,name:p.name,c:p.c,style:p.style,v:VERSION,...(p.master?{staff:briefing}:{})})
    if(p.relocated)p.tell('The landscape has changed. You arrived on safe ground.','info')
    if(p.crossroads)p.tell('Your old trade is gone. Any trainer in Bellhaven will take you in, once and for free, with your level, your gear and your coins.','level')
    else if(p.renewed)p.tell('The schools have rewritten their books. You know every lesson up to your level, and every talent point is yours to spend again. Press N.','level')
    return
   }
   if(m.t==='staff'){
    // The role is looked up each time, so it ends the moment it is taken away.
    if(everyone||store.staff.has(username))moderate(realm,store,p,m)
    else p.fail('Only game masters can do that.')
    return
   }
   realm.command(p,m)
  }
  ws.end=()=>{
   ended=true;clients.delete(ws)
   if(p){if(!closing())store.persist(p);realm.logout(p)}
  }
 }
 function check(){
  for(const ws of clients){
   if((!ws.motion&&Date.now()-ws.last>45000)||(!ws.entered&&Date.now()-ws.opened>900000))ws.close()
   else ws.ping()
  }
 }
 function motion(tick){
  // Absolute, time-stamped samples can be lost or reordered. A full snapshot
  // on the reliable stream remains sufficient after arbitrarily many losses.
  for(const ws of clients){
   const p=ws.player
   if(!ws.motion||!p)continue
   if(p.dx||p.dz||p.jump||p.lift||ws.seq!==p.seq||ws.warp!==p.warp){
    ws.seq=p.seq;ws.warp=p.warp;ws.until=tick+5
   }
   if(tick>ws.until)continue
   ws.motion({t:'motion',time:Math.round(realm.time*20)/20,seq:p.seq,warp:p.warp,x:p.x,z:p.z,angle:p.angle,dx:p.dx,dz:p.dz,
    jump:p.jump,lift:p.lift||0,vy:p.vy||0})
  }
 }
 function close(required){
  for(const ws of clients){
   ws.send({t:'shutdown',required})
   ws.close(required?4001:1012)
  }
 }
 return {connect,check,motion,close}
}
