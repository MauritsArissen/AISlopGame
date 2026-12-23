// An attack freezes its ground coordinates when the wind-up begins.
// The same shape goes to every observer. Bosses alternate their signature
// with their family's attack, giving a party a chance to change formation.
import {dist,lineOfSight,inside} from '../../shared/world.mjs'
import {creature} from './visibility.mjs'
import {location,hurt} from './impact.mjs'
import {grant} from './buffs.mjs'

const families={
 12:['Raking rush','bleed',true],13:['Raking rush','bleed',true],
 14:['Silent verse','silence'],15:['Winter toll','chill'],
 16:['Noise complaint','silence'],17:['Pincer sweep','bleed',true],
 18:['Horn avalanche','chill',true],19:['Sleep dust','silence'],
 20:['Bramble stamp','bleed',true],21:['Heel snare','chill',true],
 22:['Warning fan','silence'],23:['Carapace quake','chill',true],
 24:['Fang rain','bleed'],25:['Undertow','chill',true],
 26:['Heavy swing','bleed'],27:['Sticky business','chill'],28:['Mauling','bleed'],
 29:['Pounce','bleed',true],30:['Stampede','chill',true],31:['Death roll','bleed',true],32:['Wing beat','chill']
}
// Upright folk share a skeleton, not a fighting school.
const schools={
 tunnelrat:['Pickaxe party','bleed'],foreman:['Overtime','chill'],
 cutpurse:['Hand in pocket','bleed',true],howler:['Moon chorus','silence'],tatterqueen:['Royal pack','bleed',true],
 gill:['Harpoon cast','bleed'],deepgill:['Cold current','chill',true],brinejaw:['Undercrown tide','chill',true],
 squire:['Rusted lunge','bleed'],oarsman:['Stroke, stroke','chill'],halfgone:['Hopping mad','bleed'],
 cairn:['Rockfall','chill'],clinker:['Hot slag','bleed'],colossus:['Kneel','chill',true],
 mourner:['Wet sleeves','chill'],wick:['Spit and hiss','bleed'],acolyte:['Hush now','silence'],verger:['Halt!','bleed'],bearer:['Mind your backs','chill',true],
 digger:['Overtime','bleed'],votive:['Flicker','bleed'],tallow:['Drip','bleed'],sexton:['Dig','bleed'],unrung:['Hum','silence'],
 rootkin:['Root snare','chill',true],frostbark:['Root snare','chill',true],grandfather:['Deep roots','chill',true]
}
// The radius of a line is its half-width. Rings leave a safe inner circle.
const signatures={
 mourner:['Long embrace','fan','chill',5.4,1.9],
 tollhound:['Fetch','line','bleed',1.2,1.6,true],
 verger:['Out of the aisle','fan','bleed',7.6,2.1],
 bearer:['Set down the coffin','ring','chill',7.4,2.1,true],
 acolyte:['A minute of silence','volley','silence',2.2,2.1],
 ermine:['Mitten thief','line','bleed',1.17,1.71,true],
 boreal:['Ice hoof','ring','chill',6.9,1.83,true],
 brash:['Thin ice','fan','chill',6.1,1.94],
 petrel:['Icicle rain','volley','bleed',1.97,1.75],
 highking:['The crown breaks','ring','chill',11.9,2.1,true],
 whiteout:['Eye of the gale','volley','chill',3.04,2.25],
 sungold:['Burning horizon','fan','silence',14.2,2.14],
 boar:['Bristle charge','line','bleed',1.25,2.1,true],
 dire:['Snapping jaws','fan','bleed',5.7,1.98],
 guard:['Cold front','fan','chill',6.9,1.91],
 honey:['Honey rush','line','chill',1.38,1.85,true],
 warden:['Reed storm','volley','silence',1.87,2.06],
 copperhorn:['Anvil kick','fan','chill',5.3,1.81,true],
 castaway:['Bilge wake','ring','chill',7.3,1.97],
 weaver:['Widow’s web','volley','silence',1.98,2.13],
 ivory:['Salt spray','fan','chill',7.5,1.84],
 lancer:['Lance through','line','bleed',1.95,1.88],
 hart:['Crown sweep','fan','bleed',6.8,1.93,true],
 krait:['Dune venom','volley','bleed',2.24,2.04],
 vespers:['A choir of knives','fan','silence',12,2.24],
 rootsong:['Earth in bloom','ring','chill',12.4,2.12,true],
 hourglass:['The final grain','fan','bleed',14,2.03],
 chough:['Barbed chorus','fan','silence',8.4,1.86],
 lanternhart:['Wax trail','line','bleed',1.9,1.91,true],
 whisk:['Tailspin','ring','chill',6.6,1.93],
 widow:['Egg clutch','volley','bleed',2.1,1.86],
 emberasp:['Sparks in the sand','fan','bleed',10.5,1.87],
 bronzeax:['Rivet shower','line','chill',2.27,1.87,true],
 reeve:['Order in court','volley','silence',2.45,2.25],
 hermit:['Return postage','line','bleed',1.87,2.15,true],
 flue:['Flash boil','volley','chill',2.83,2.18],
 couture:['Bias cut','line','silence',2.51,1.81],
 alpha:['Plough furrow','line','bleed',2.14,1.91,true],
 cantor:['Hollow note','ring','silence',9.4,2.11],
 king:['Last toll','ring','chill',10.4,2.06],
 orchard:['Windfall','volley','bleed',2.36,2.03],
 redmast:['Broadside','volley','bleed',3.08,1.94],
 index:['Redaction','line','silence',2.63,1.85],
 crucible:['Glass furnace','ring','bleed',11.3,2.17],
 wickless:['Snuff out','ring','silence',9.7,2.32],
 surf:['Rip current','line','chill',2.28,1.94,true],
 thorn:['Falling stars','volley','chill',2.98,1.83],
 queen:['King tide','ring','chill',12.1,2.15,true],
 roe:['Hedge of thorns','line','bleed',2.93,1.81,true],
 pretender:['Royal audience','volley','silence',3.24,2.11],
 mayor:['An arresting argument','line','chill',2.45,1.97],
 memoria:['Leaves of the fallen','ring','silence',12.67,2.37],
 bailiff:['Tax collection','volley','bleed',3.74,2.01,true],
 ouro:['Circle of noon','ring','bleed',14.28,2.39],
 lutra:['Ripples in the reeds','line','chill',2.38,1.87,true],
 grizzle:['Salmon slap','fan','bleed',5.6,1.92],
 ashbear:['Cinder breath','fan','bleed',7.2,1.98],
 floe:['Breaking floe','ring','chill',7.8,2.02,true],
 gloam:['Unseen leap','line','bleed',1.72,1.82,true],
 jungle:['Orchard ambush','line','bleed',1.84,1.8,true],
 sabre:['Noon divide','fan','bleed',7.1,1.84],
 bison:['Dust charge','line','chill',1.86,2.02,true],
 muskox:['Bellringing','ring','silence',7,1.98],
 snapper:['Ankle deep','line','bleed',1.52,1.88,true],
 basker:['Sunstroke','fan','bleed',7.4,1.96],
 spinner:['Loose thread','line','chill',1.3,2.04],
 hoarspinner:['Frozen lace','volley','chill',2.06,1.94],
 goldspinner:['Golden snare','ring','chill',7.6,1.95,true],
 howler:['Three-part howl','fan','silence',6.8,1.88],
 gill:['Skewer','line','bleed',1.42,1.86],
 deepgill:['Bubble and squeak','volley','silence',2.02,1.98],
 ogre:['Ground pounder','ring','chill',7.2,2.08,true],
 mireogre:['Second helping','fan','silence',7,2.04],
 frostogre:['Icebox','volley','chill',2.32,2.02],
 oarsman:['All hands','line','chill',1.68,1.9,true],
 cairn:['Loose stones','volley','bleed',1.94,2.06],
 clinker:['Slag spill','line','bleed',1.88,1.94],
 rootkin:['Turning the soil','ring','bleed',7.4,2,true],
 frostbark:['Shedding ice','volley','chill',2.08,1.98],
 slatewing:['Slate gale','fan','chill',9.2,1.9],
 frostwing:['White breath','fan','chill',9.8,1.92],
 emberwing:['Red breath','fan','bleed',10,1.88],
 foreman:['Fire in the hole','volley','bleed',2.14,2.2],
 halfgone:['Losing his head','line','silence',2.06,2.12],
 matriarch:['Not near my cubs','fan','bleed',8.6,2.06],
 thimble:['A stitch in time','volley','chill',2.62,2.04],
 thunder:['Rolling thunder','line','chill',2.74,1.98,true],
 tatterqueen:['Off with their tails','ring','bleed',9.6,2.08],
 ogrelord:['Bring down the lights','volley','bleed',3.02,2.12],
 grin:['Say cheese','line','bleed',2.82,1.9,true],
 brinejaw:['High tide in court','ring','chill',11.6,2.14,true],
 regent:['Crown of claws','fan','bleed',12.4,1.96],
 thaw:['The long night','ring','chill',12.8,2.22,true],
 grandfather:['Hundred-year fall','line','silence',3.24,2.26],
 colossus:['The ground gives in','volley','chill',3.62,2.28,true],
 valdrenoth:['Chorus of ash','fan','bleed',15.2,2.34]
}
const pair=p=>[p.x,p.z]
export function windup(realm,a,target){
 // The choir below looks after its own. A blow that stuns ends the hymn.
 if(a.type==='acolyte'){
  const friend=realm.mobs.filter(b=>b.hp&&b.pack===a.pack&&b.hp<b.maxHp*.8).sort((x,y)=>x.hp/x.maxHp-y.hp/y.maxHp)[0]
  if(friend)return {...location(a),left:2.5,duration:2.5,radius:0,title:'Mending hymn',mend:friend.id}
 }
 // A hound runs after whoever it likes.
 if(a.type==='tollhound'){
  const all=[...realm.players.values()].filter(p=>p.hp&&dist(a,p)<18&&lineOfSight(a,p))
  target=all[Math.floor(Math.random()*all.length)]||target
 }
 const signature=signatures[a.type],d=dist(a,target)
 // A ranged target outside the bell's reach draws a regular attack first.
 if(signature&&!a.followUp&&(!['ring','fan'].includes(signature[1])||d<signature[3])){
  const [title,shape,debuff,radius,duration,jumpable=false]=signature
  const c={...location(a),left:duration,duration,title,radius,debuff,jumpable}
  const angle=d>.001?Math.atan2(target.x-a.x,target.z-a.z):a.angle
  const u=Math.sin(angle),v=Math.cos(angle)
  if(shape==='fan'){
   c.fan=[u,v]
  }else if(shape==='line'){
   const length=Math.max(9,d+4.7)
   c.axis=[u*length,v*length]
  }else if(shape==='ring'){
   c.inner=2.93
  }else{
   Object.assign(c,location(target))
   c.extra=[]
   // Mark other combatants first. A solo player gets two flanking circles.
   for(const id of a.threat.keys()){
    const p=realm.players.get(id)
    if(!p?.hp||p===target||dist(p,a)>24||!lineOfSight(a,p))continue
    c.extra.push(pair(p))
    if(c.extra.length===2)break
   }
   for(const sign of [-1,1]){
    if(c.extra.length===2)break
    const spread=sign*radius*1.76
    const p={x:c.x+spread*v,z:c.z-spread*u}
    if(inside(p.x,p.z)&&lineOfSight(a,p))c.extra.push(pair(p))
   }
  }
  a.followUp=true
  return c
 }
 a.followUp=false
 const [title,debuff,jumpable=false]=schools[a.type]||families[a.face]
 const center=a.boss||[14,18,19,20,22,23,24,25,27,30].includes(a.face)?target:a
 const duration=a.face===18?1.95:1.65
 return {...location(center),left:duration,duration,radius:a.boss?4.7:a.face===16?4:3.2,title,debuff,jumpable}
}

// Check every visible footprint. Overlapping circles can never
// deal the same cast's damage to a player twice.
export function exposed(c,p){
 const dx=p.x-c.x,dz=p.z-c.z
 if(c.axis){
  const [u,v]=c.axis,l2=u*u+v*v
  const along=dx*u+dz*v
  return along>=0&&along<=l2&&(dx*v-dz*u)**2<c.radius*c.radius*l2&&lineOfSight(c,p)
 }
 const d2=dx*dx+dz*dz
 if(c.fan&&dx*c.fan[0]+dz*c.fan[1]<Math.sqrt(d2)*.5)return false
 if(d2>=((c.inner||0)**2)&&d2<c.radius*c.radius&&lineOfSight(c,p))return true
 if(c.extra)for(const [x,z] of c.extra){
  if((x-p.x)**2+(z-p.z)**2<c.radius*c.radius&&lineOfSight({x,z},p))return true
 }
 return false
}

export function resolveAttack(r,a,c){
 if(c.mend){
  // A nettle under the skin keeps wounds from closing.
  const b=creature(r,c.mend),sore=b?.hexes.some(h=>h.key==='nettlearrow')?.75:1
  const n=b?.hp?Math.round(Math.min(b.maxHp-b.hp,b.maxHp*.24*sore)):0
  if(n>0){b.hp+=n;r.fx('heal',a,b,{n})}
  return
 }
 for(const p of r.players.values()){
  if(!p.hp||c.jumpable&&p.lift>.76||!exposed(c,p))continue
  if(hurt(r,a,p,c.force??(a.boss?2.45:1.55))!==false&&c.debuff&&p.hp)grant(r,p,c.debuff,c.debuff==='silence'?2.4:4)
 }
 const {radius,inner,axis,fan}=c
 r.fx('slam',a,c,{radius,inner,axis,fan})
 if(c.extra)for(const [x,z] of c.extra)r.fx('slam',a,{x,z},{radius})
}
