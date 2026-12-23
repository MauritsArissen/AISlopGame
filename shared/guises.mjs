// Bodies nobody meets in the wild: what a hero turns into, and whoever
// answers when a hero calls.
export const wights={
 // How it is built and moves, its size and its height before that.
 thornbear:[28,1.24,1.94],
 thornstag:[20,1.16,2.42],
 spirit:[12,.82,1.68],
 huntwolf:[12,.94,1.68],
 denkin:[28,1.06,1.94],
 sprig:[26,.56,2.05],
 wokenoak:[26,1.34,2.66],
 oldman:[26,2.42,2.66]
}
// The body that goes with a shape.
export const shapes={bear:'thornbear',stag:'thornstag'}
// The body and the name of every helper, and the ability that calls it. A
// copy looks like its hero.
export const callers={
 wolf:['spirit','wolf','kindredwolf'],
 hunter:['huntwolf','hunter','wildhunt'],
 kin:['denkin','den kin','kinoftheden'],
 sprout:['sprig','sprout','sprout'],
 oak:['wokenoak','oak','wakeoak'],
 elder:['oldman','Old Man of the Wood','oldmanofthewood'],
 copy:['','paper double','threeofyou']
}
