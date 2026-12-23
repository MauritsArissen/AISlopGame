// The order of these fields is part of the versioned game protocol.
// A player patch is [id, changed bit mask, ...changed values in field order].
export const actorFields='x z angle walk hp energy jump combat mounted barrier level maxHp gear helpers name c style lift vy warp buffs fed casting guard work companion barding appearance maxMana spec delve'.split(' ')
export const peerFields=['id',...actorFields]
export const isFrame=m=>m.t==='delta'||m.t==='state'

