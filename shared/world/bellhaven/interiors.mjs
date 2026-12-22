// Furniture envelopes are in the piece's own space. The turn in each
// shop plan is relative to the front door. A clear central aisle allows
// several people to gather between the demonstration and the threshold.
const sizes={
 aegis:[2.76,1.31,3.32],bowstand:[2.28,.92,2.54],tumblers:[2.12,1.14,2.41],
 moonwell:[3.48,1.72,3.54],astrolabe:[2.74,1.1,3.17],votive:[2.92,.86,2.7],
 crucible:[2.62,2.51,2.04],rack:[1.68,.88,2.06],seat:[1.78,1.04,1.59],
 desk:[2.17,1.2,1.74],brazier:[.99,1.02,1.9],lectern:[1.32,.98,1.72],
 bench:[2.19,1.2,1.46],chest:[1.7,1.16,1.04],clock:[.98,.8,2.69],
 shelf:[2.27,.98,2.61],orrery:[1.81,1.76,3.39],elixirs:[2.17,1.2,1.85],
 harp:[1.46,.92,2.35],cask:[1.09,1.37,1.3],topiary:[1.15,1.16,3.25],
 washstand:[1.53,.84,1.13],wheel:[1.41,.87,1.5],anvil:[2.17,1.12,1.28],
 hearth:[2.21,1.33,3.93],bolts:[1.57,.84,1.66],mirror:[1.45,.85,2.58],
 dresser:[1.72,1.13,2.19],board:[2.17,1.21,1.14],loom:[2.1,1.36,2.11],
 saddleTree:[1.89,1.2,2.05],platen:[2.54,1.43,2.88],scale:[2,.96,2.45],
 loaves:[2.24,1.04,2.21],poleLathe:[2.51,1.46,2.78],alembic:[2.27,1.1,2.55],
 tanningFrame:[1.84,1.13,2.09],pantry:[1.57,.84,1.66]
}

const plans={
 print:[
  ['platen',0,-2.671],['desk',-3.286,-.519,1],['shelf',3.371,-.259,3],
  ['chest',-2.773,2.777,2],['lectern',2.94,2.561,2]
 ],
 saddle:[
  ['saddleTree',0,-3.003],['saddleTree',-3.232,-2.97],['tanningFrame',3.474,-2.988],
  ['bench',-3.88,.059,1],['washstand',4.045,-.141,3],
  ['cask',-3.553,3.008],['seat',3.672,3.299,2]
 ],
 flour:[
  ['loaves',-.031,-2.838],['pantry',-2.843,-2.859],
  ['board',-3.67,-.111,1],['hearth',3.688,-.492,-1],
  ['cask',-3.371,2.623],['washstand',3.246,2.984,2]
 ],
 wort:[
  ['alembic',0,-3.313],['washstand',3.552,-3.198],
  ['elixirs',-3.663,-.693,1],['shelf',3.881,-.307,-1],
  ['topiary',-3.786,2.881],['seat',3.369,3.326,2]
 ],
 elm:[
  ['poleLathe',0,-3.117],['rack',3.038,-3.299],['clock',-3.411,-3.481],
  ['bench',-3.69,-.263,1],['seat',3.727,-.104,3],
  ['chest',3.46,3.16,2],['wheel',-3.374,3.181,2]
 ],
 facet:[
  ['scale',0,-2.931],['mirror',-2.796,-2.967],
  ['orrery',-2.846,-.199,1],['desk',3.202,.211,-1],
  ['chest',-2.738,2.723,2],['lectern',2.901,2.887,2]
 ],
 hide:[
  ['tanningFrame',0,-2.809],['cask',3.481,-2.707],
  ['bench',-3.722,-.16,1],['tanningFrame',3.724,-.223,3],
  ['washstand',-3.423,2.778,2],['saddleTree',3.266,2.686,2]
 ],
 copper:[
  ['rack',0,-3.327],['hearth',-3.881,-3.144],['aegis',3.719,-3.184],
  ['anvil',-4.204,.248,1],['bench',4.841,-.042,-1],
  ['chest',-4.343,3.237,2],['washstand',4.384,3.419,2]
 ],
 needle:[
  ['bolts',0,-3.012],['mirror',3.416,-3.051],['bolts',-3.451,-3.06],
  ['loom',-3.84,.151,1],['desk',3.842,.103,-1],
  ['chest',-3.451,2.909,2],['wheel',3.464,2.93,2]
 ],
 // The west wall is a briefing area. Recruits enter past the benches.
 watch:[
  ['aegis',0,-3.69],['brazier',-2.54,-3.67],['brazier',2.54,-3.67],
  ['rack',-4.77,-3.65],['rack',4.77,-3.65],['desk',-5.26,-.59,1],
  ['lectern',5.27,-1.23,3],['seat',-5.48,2.441,1],['seat',5.48,2.441,3]
 ],
 fletchers:[
  ['bowstand',.17,-3.876],['rack',-2.63,-3.68],['chest',2.86,-3.59],
  ['bench',-4.634,-.961,1],['bowstand',4.93,-.33,3],
  ['seat',-4.741,2.416,1],['lectern',3.845,3.421,2]
 ],
 hours:[
  ['astrolabe',.03,-3.869],['shelf',-3.353,-3.924],['clock',3.616,-3.906],
  ['orrery',-3.89,-.683,1],['desk',4.517,-.544,3],
  ['lectern',-3.473,3.641,2],['seat',4.109,3.521,2]
 ],
 sound:[
  ['votive',0,-2.548],['harp',-3.068,-1.251,1],['desk',3.008,-.268,3],
  ['cask',-2.648,1.891],['lectern',2.69,2.213,2]
 ],
 briar:[
  ['moonwell',0,-3.257],['topiary',-3.644,-3.313],['topiary',3.652,-3.294],
  ['elixirs',-4.001,-.287,1],['washstand',4.326,.46,3],
  ['seat',-3.414,3.491,2],['lectern',3.83,3.388,2]
 ],
 key:[
  ['tumblers',.309,-2.827],['dresser',-2.756,-2.811],['clock',3.596,-2.799],
  ['chest',-3.618,.236,1],['desk',3.354,-.038,3],
  ['seat',-3.247,2.73,2],['mirror',3.086,2.988,2]
 ],
 kiln:[
  ['crucible',-.37,-3.259],['hearth',-4.272,-3.924],['rack',3.659,-4.11],
  ['anvil',-3.763,.331],['bench',5.614,-.52,3],
  ['cask',-5.551,2.992],['seat',3.471,3.816,2],['brazier',5.674,3.881]
 ]
}

export function arrange(room,add){
 const objects=plans[room.plot]
 if(!objects)return false
 for(const [name,x,z,turn=0] of objects)add(name,x,z,turn,...sizes[name])
 return true
}
