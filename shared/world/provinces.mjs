import {local} from './atlas.mjs'

// A marker, its quest trigger and its chart pin use the same local datum.
const landmark=(id,name,form,anchor=id,u=0,v=0)=>[id,name,...local(anchor,u,v),form]
export const frontiers=[
 landmark('choirglass','The Bell Without a Tower','chapel'),
 landmark('weft','Heart of Wrenwood','bark'),
 landmark('diadem','The King’s Footprint','dial'),
 landmark('chapel','The Briar Chapel','chapel'),
 landmark('garrison','The Broken Lance','garrison'),
 landmark('garden','The last rose','garden','rose',28,-34),
 landmark('bark','The oldest knot','bark'),
 landmark('dream','Pool of the Dreamer','dream'),
 landmark('thimble','Stolen sewing basket','thimble','fox',-11,-18),
 landmark('dial','The Sundial of Rain','dial'),
 landmark('dunealtar','The serpent’s stair','dunealtar'),
 landmark('urn','Buried water jar','urn','silk',21,17),
 landmark('beacon','Southwatch beacon','beacon'),
 landmark('iceglass','The Whale Lamp','beacon','northBeacon',2,1),
 landmark('icevault','Westwind Archive','garrison','fort',-1,-3),
 landmark('frostwake','The Lost Choir','chapel','cradle',-5,4),
 landmark('sunshard','The Finger of Noon','dial','islet',-4,-3)
]
