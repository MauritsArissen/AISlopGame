// What a creature makes of strangers, and who comes when it calls. Heroes
// see the difference in the colour of a name: yellow is neutral, red is not.
import {vaultBeasts} from './mourners.mjs'

// These mind their own business until somebody hurts them.
const neutral=new Set(('wolf boar tusker crab fiddler ram copperhorn moth lanternfly bison muskox doe stag hart lanternhart boreal '+
 'vixen whisk marten silverfox ermine fisher brash petrel plume chough sunbird silkback dung bronzeax '+
 'roe memoria mayor lutra thunder flue').split(' '))
// Members of a clan answer one another. [members, how far a call carries]
const clans={
 rats:['tunnelrat foreman',9],
 tatterpelts:['cutpurse howler tatterqueen',10],
 mudgills:['gill deepgill brinejaw',13],
 ogres:['ogre mireogre frostogre ogrelord',9],
 thieves:['raider',10],
 hounds:['dire honey fenwolf rime dune dusk alpha surf thorn',10],
 geese:['gander reeve',10],
 court:['lancer pretender',9],
 risen:['shade guard cantor king squire halfgone castaway oarsman wickless redmast echo index weaver choir queen',9],
 sentinels:['warden glass ivory crucible',9],
 herd:['bison muskox thunder',9],
 below:[Object.keys(vaultBeasts).join(' '),8]
}
// The living among them would rather fetch a friend than die.
const cowards=new Set(['tunnelrat','cutpurse','howler','gill','deepgill','raider'])
// These walk a round between the fires of their camp.
const watchmen=new Set(['tunnelrat','cutpurse','raider','squire','guard','castaway','oarsman','warden','ivory','gill','deepgill','ogre','lancer'])
// Metres per second in pursuit. A hero runs 5.7, so only the heavy and the
// short-legged can be left behind on foot.
const heavy=new Set(['cairn','clinker','colossus','rootkin','frostbark','grandfather'])
const gaits={12:6.4,20:6.4,21:6.4,22:6.2,29:6.5,16:5,17:4.7,23:4.7,24:5.2,31:4.8}
const callers=Object.fromEntries(Object.entries(clans).flatMap(([clan,[members,call]])=>members.split(' ').map(type=>[type,{clan,call}])))

export const isNeutral=type=>neutral.has(type)
export function temper(type,family){
 const {clan=type,call=0}=callers[type]||{}
 return {neutral:neutral.has(type),clan,call,coward:cowards.has(type),watchman:watchmen.has(type),run:heavy.has(type)?4.6:gaits[family]||6}
}
export {neutral}
