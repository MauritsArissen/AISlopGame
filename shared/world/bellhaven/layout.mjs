// Bellhaven grew along the crossing between the inn and the stone quay.
// Plot directions are fractional quarter turns so a facade can follow a
// bend. Local +Z points out the front door. The last two columns identify
// the workshop for its occupants and the house name painted on the map.
export const plots=[
 // Crossing and the upper road
 ['inn',-15.33,-7.8,.61,12.25,9.26,9,'tavern','cup','The Tin Cup'],
 ['belfry',1,-14,-.07,13,9,8,null,'voice','The First Bell'],
 ['house',-25.06,-20.61,.36,8.3,7.2,8,'library','sound','The Sounding House'],
 ['house',17.45,-14.5,-.29,12,10,8,'lapidary','hours','House of Hours'],
 ['gate',-.92,-57,-.04,15,5,8,null,'bow','The Wolf Gate'],
 ['house',-13.6,-46.8,.66,14,10,9,'foundry','watch','Sunwatch Hall'],
 ['house',16.54,-52.73,-.52,12.4,9.8,8,'woodshop','fletchers','Gale & Feather'],
 ['house',45.78,-47.61,-.17,11,9,9,'home','lodge','Rook Lodge'],
 // Tinkers' crescent, where the west ferry road meets the high street
 ['stall',8.55,10.45,-1.62,5.6,3,9,null,'fruit','Reed Provisions'],
 ['stall',12.22,-2.61,-.32,5.4,3,8,null,'paper','The Gilt Map'],
 ['stall',16.41,12.08,-1.8,5.6,3,8,null,'dyes','Little Colours'],
 ['house',9.81,26.8,-1.68,10.5,8.5,8,'tailor','needle','Needle & Knot'],
 ['house',22.4,23.92,-1.76,9,8,9,'lapidary','facet','The Prism'],
 ['house',-15.65,12.44,1.22,9.8,8.1,9,'woodshop','key','The Crooked Key'],
 ['house',-14.2,31.65,1.05,10,9,8,'woodshop','elm','Elm Joinery'],
 ['house',-33.23,34.34,.94,8,7.5,8,'home','boat','Ferry Cottage'],
 // Smoke and ink above the east bank
 ['forge',49.05,-14.58,-.26,14.4,10.4,9,'foundry','kiln','The Red School'],
 ['forge',47.29,20.72,-1.88,12.5,9,8,'foundry','copper','Copperhand & Sons'],
 ['house',31.91,-49.47,.22,9,8,8,'library','print','The Penny Press'],
 ['house',47,37.5,-.87,10,8,9,'tailor','hide','The Waxed Hide'],
 // The lower orchards and common
 ['house',-12.31,49.05,.96,10.7,9.58,8,'apothecary','briar','Briar Conservatory'],
 ['house',-36.61,48.14,.47,10,9,9,'apothecary','wort','Ama’s Physic Garden'],
 ['house',-21.78,64.5,.85,9,7,9,'home','apiary','Honey House'],
 ['house',10.18,62.2,-1.05,10,8,9,'kitchen','flour','The Flour & Flute'],
 ['house',34.22,46.6,-1.19,10.6,9,8,'home','saddle','The Dappled Mare'],
 ['well',-7.73,23.94,.27,2.4,2.4,8,null,'spring','The Penny Well']
]

// Through roads continue beyond the settled ground. Every other road
// starts and finishes on a branch of the same network. Narrow footpaths
// to the actual doorsteps are traced by streets.mjs after furnishing.
export const lanes={
 avenue:[[0,77],[-1.28,64],[-.83,55],[1.3,42],[1.14,36],[.12,28],[0,13],[0,3],[.08,-5],[1,-14],[2,-22],[1.56,-29],[.38,-36],[-1.31,-45],[-1.27,-51],[-.92,-57],[-.43,-62],[1.76,-67],[6,-72],[14,-78],[10,-99],[23,-134]],
 ferry:[[-77,-8],[-62,3],[-26,3],[-15,3.54],[-5,3],[0,3],[7,3],[14,3.88],[22,5.67],[29,6.52],[40,6.8],[51,8],[58,6],[66,0],[84,-21]],
 meadow:[[.38,-36],[10,-35.56],[17,-36.74],[24,-38.34],[32.5,-38.45],[46,-36],[57,-33],[68,-29],[84,-21]],
 quays:[[-26,3],[-26.8,-2.1],[-25.93,-6.8],[-22.85,-11.63],[-19,-16.35],[-13.28,-21.01],[-5.66,-22.3],[2,-22]],
 hours:[[22,5.67],[24.6,1.32],[27.26,-4.23],[29.21,-11.8],[29.32,-19.1],[24.25,-27.34],[21.5,-30.75],[17,-36.74]],
 fire:[[29,6.52],[33.37,3.86],[37.31,-1.87],[38.57,-7],[37.56,-12.48],[34.66,-18.34],[32,-24.76],[31.26,-31.54],[32.5,-38.45]],
 crescent:[[0,13],[6.36,16.51],[12.68,17.41],[18.87,16.6],[23.58,13.93],[26.9,10.34],[29,6.52]],
 mill:[[1.14,36],[7.83,36.57],[15,39],[19.23,43.89],[22.56,50],[24,56],[24,66],[19,87],[0,77]],
 saddlers:[[19.23,43.89],[26.72,38.85],[31.9,32.14],[34.34,25.64],[35.12,19.1],[34.05,12.86],[29,6.52]],
 supper:[[0,77],[-11.46,69.64],[-12.82,64.11],[-13.4,60],[-17.01,57.76],[-23.94,53.42],[-26.31,47.27],[-26.9,38.63],[-26.42,32.3],[-25.63,26.31],[-26.58,16.16],[-26,3]],
 lower:[[-25.63,26.31],[-21.45,22.37],[-15.17,22.5],[-10.19,20.05],[-6.3,16.43],[0,13]],
 shadelane:[[-26.31,47.27],[-22.17,42.38],[-17.21,40.5],[-9.12,39.6],[-4.5,38.54],[1.14,36]]
}

export const address={
 auden:['watch',-1.6,-.8],linnet:['fletchers',1.72,-.83],
 pick:['key',-1.47,-.74],foam:['sound',.97,-.72],
 rowan:['briar',-1.63,-.43],sable:['hours',.87,-1.28],
 rusk:['kiln',1.66,-1.02],tor:['copper',-1.65,-.34],
 hester:['needle',-1.24,-.34],edwin:['elm',-1.66,-.4],
 beauregard:['facet',1.24,-.36],laurel:['hide',-1.36,-.62],
 ama:['wort',-1.27,-.55],pim:['flour',1.47,-.63],sol:['saddle',-1.29,.19],
 hollis:['print',.42,-.8],min:['cup',-2.85,.29]
}
